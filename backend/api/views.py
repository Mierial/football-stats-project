from datetime import timedelta

from django.shortcuts import get_object_or_404
from rest_framework.exceptions import ValidationError
from django.utils.dateparse import parse_date
from rest_framework.views import APIView
from rest_framework import viewsets

from api.pagination import NewsPagination
from .models import Match, News, Tournament, Group, Team, TeamStats, Player, PlayerStats, MatchResultVote
from .serializers import (MatchSerializer, 
                          TournamentSerializer, 
                          GroupSerializer, 
                          TeamBaseSerializer, 
                          TeamStatsSerializer, 
                          PlayerSerializer, 
                          PlayerStatsSerializer, 
                          TeamListSerializer, 
                          TeamOverviewSerializer, 
                          HomePageSerializer, 
                          CompactTeamStandingsSerializer, 
                          UserSerializer, 
                          LeagueMatchesSerializer,
                          MatchResultVoteSerializerVote,
                          NewsSerializer
                          )
from .services import (
    get_tournament_stats, 
    standings_cache_key, 
    home_page_cache_key, 
    is_valid_date, 
    get_team_stats,
    calculate_votes_count,
    news_cache_key
)
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.filters import OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.response import Response
from rest_framework import status
from rest_framework.decorators import action
from .filters import MatchFilter
from django.utils import timezone
from .tasks import sync_team_task, sync_match_info_task
from django.core.cache import cache

from django.utils.decorators import method_decorator
from django.views.decorators.cache import cache_page
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAuthenticatedOrReadOnly
from rest_framework.decorators import api_view, permission_classes

TEAM_DETAILS_TTL = timedelta(days=7)

@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    serializer = UserSerializer(data=request.data)

    if serializer.is_valid():
        user = serializer.save()
        refresh = RefreshToken.for_user(user=user)

        return Response({
            'user': serializer.data,
                'access': str(refresh.access_token),
                'refresh': str(refresh),
        }, 
        status=status.HTTP_201_CREATED
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_profile(request):
    user_serializer = UserSerializer(request.user)
    return Response(user_serializer.data, status=status.HTTP_200_OK)

    

class MatchViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = MatchSerializer

    filter_backends = [DjangoFilterBackend]
    filterset_class = MatchFilter
    lookup_field = 'external_id'
    ordering_fields = ['date']
    ordering = 'date'
    def get_queryset(self):
        return Match.objects.select_related('home_team', 'away_team', 'tournament').order_by('-date')
    
    @method_decorator(cache_page(60*5))
    def retrieve(self, request, *args, **kwargs):
        external_id = self.kwargs.get('external_id')
        if not external_id:
            return Response({"detail": 'Team id is required'}, status=status.HTTP_400_BAD_REQUEST)
        match_obj = self.get_queryset().filter(external_id=external_id).first()
        if not match_obj:
            lock_key = f"sync_match_info{external_id}"
            if cache.add(lock_key, True, timeout=60):
                sync_match_info_task.delay(external_id)
        if match_obj:
            serializer = MatchSerializer(match_obj)
            return Response(serializer.data)

        return Response(
            {"status": "pending", "message": "Дані матчу завантажуються"},
                status=status.HTTP_202_ACCEPTED
            )

    
class TournamentViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Tournament.objects.all()
    serializer_class = TournamentSerializer

class GroupViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Group.objects.all()
    serializer_class = GroupSerializer

    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['tournament']

class TeamViewSet(viewsets.ReadOnlyModelViewSet):
    lookup_field = 'external_id'

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return TeamListSerializer
        return TeamBaseSerializer

    def get_queryset(self):
        queryset = Team.objects.all()
        if self.action == 'list':
            queryset = queryset.select_related('country')            
            league_code = self.request.query_params.get('league_code') or self.request.query_params.get('group__tournament__code')
            if league_code:
                queryset = queryset.filter(main_league__code=league_code)
        elif self.action == 'retrieve':
            queryset = queryset.select_related('country', 'main_league').prefetch_related('players')
        return queryset

    @action(detail=True, methods=['get'], url_path='overview')
    def overview(self, request, external_id=None):
        obj = self.get_object()
        serializer = TeamOverviewSerializer(obj, context={'request': request})
        return Response(serializer.data)
    
    @method_decorator(cache_page(60*60*24))
    def retrieve(self, request, *args, **kwargs):
        team_id = self.kwargs.get(self.lookup_field)
        if not team_id:
            return Response(
                {'detail': 'team id is required'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        team = get_object_or_404(self.get_queryset() ,external_id=team_id)
        synced_at = team.details_synced_at
        is_stale = synced_at is None or synced_at + TEAM_DETAILS_TTL <= timezone.now()
        if not is_stale:
            serializer = self.get_serializer(team)
            return Response(serializer.data)

        lock_key=f"syncing_team_{team_id}"
        if cache.add(lock_key, True, timeout=30):
            sync_team_task.delay(team_id=team_id)

        return Response(
            {"status": "pending", "message": "Дані команди завантажуються"},
            status=status.HTTP_202_ACCEPTED
        )


    def list(self, request, *args, **kwargs):
        serilaizer = self.get_serializer(self.get_queryset(), many=True)
        return Response(serilaizer.data, status=status.HTTP_202_ACCEPTED)

        
class TeamStatsViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = TeamStats.objects.all()
    serializer_class = TeamStatsSerializer
    
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['group__tournament__code', 'group', 'group__tournament__external_id']

    def list(self, request, *args, **kwargs):
        league_code = request.query_params.get('group__tournament__code')
        if not league_code:
            return Response(
                {'detail': 'group__tournament__code is required'},
                status=status.HTTP_400_BAD_REQUEST,
                )
   
        redis_key = standings_cache_key(league_code)
        redis_data = cache.get(redis_key)

        if redis_data is None:
            standings = TeamStats.objects.filter(
                    group__tournament__code=league_code
                ).select_related('team', 'group')
            standings_data = TeamStatsSerializer(standings, many=True).data
            tournament = Tournament.objects.filter(code=league_code).first()
            tournament_data = TournamentSerializer(tournament).data
            
            redis_data = {
                'tournament': tournament_data,
                'standings': standings_data
            }
            cache.set(redis_key, redis_data, 3600)

        return Response(redis_data)

class PlayerViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Player.objects.all().select_related('team')
    serializer_class = PlayerSerializer
    lookup_field = 'external_id'

    filter_backends = [DjangoFilterBackend]
    
    filterset_fields = ['team__external_id', 'position']


class PlayerStatsViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = PlayerStats.objects.all().select_related('tournament', 'player', 'player__team')
    serializer_class = PlayerStatsSerializer

    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['tournament__code', 'player__team__external_id']
    ordering_fields = ['goals', 'assists']

    ordering = ['-goals']


class HomePageAPIView(APIView):
    def get(self, request):
        date_param = request.query_params.get('date')
        today = timezone.localdate()
        if date_param is None:
            date_param = today.isoformat()
        elif not is_valid_date(date_param):
            return Response({'detail': 'date must be YYYY-MM-DD'}, status=400)

        redis_key = home_page_cache_key(date_param)
        redis_data = cache.get(redis_key)
        selected_date = parse_date(date_param)
        if redis_data is None:
            if selected_date < today:
                ttl = 60 * 60 * 24      # past: results are final
            elif selected_date == today:
                ttl = 60 * 5               # today: live matches change every minute
            else:
                ttl = 60 * 60 #future: user can open in the noon
            top_leagues_code = ['PL', 'PD', 'SA', 'BL1', 'FL1']
            all_matches = list(
                Match.objects.select_related('home_team', 'away_team', 'tournament')
                .filter(date__date=selected_date)
                .order_by('date')
            )
            matches = [m for m in all_matches]

            top_tournament_matches = {code: [] for code in top_leagues_code}
            for m in matches:
                if m.tournament.code in top_leagues_code:
                    top_tournament_matches[m.tournament.code].append(m)

            top_tournaments = Tournament.objects.filter(code__in=top_leagues_code)
            top_tournaments_dict = {t.code: t for t in top_tournaments}

            top_league_matches = [
                {'tournament': tournament, 'matches': top_tournament_matches[code]} for code, tournament in top_tournaments_dict.items()
            ]

            top_league_matches_data = LeagueMatchesSerializer(top_league_matches, many=True).data

            response_data = { 
                'leagues': top_league_matches_data
            }
            
            cache.set(redis_key, response_data, ttl)
            return Response(response_data, status=status.HTTP_200_OK)

        return Response(redis_data, status=200)

class TournamentStatisticAPIView(APIView): 
    def get(self, request, external_id):
        tournament = get_object_or_404(Tournament, external_id=external_id)
        return Response(get_tournament_stats(tournament), status=status.HTTP_200_OK)   

class TeamStatisticAPIView(APIView):
    def get(self, request, external_id):
        team = get_object_or_404(Team, external_id=external_id)
        team_tournaments = Tournament.objects.filter(groups__team_stats__team=team).distinct()
        tournament_code = request.query_params.get('tournament_code')

        if tournament_code:
            tournament = Tournament.objects.filter(code=tournament_code).first()
        else:
            tournament = team_tournaments.first()
        if not tournament:
            return Response({'stats': None}, status=200)

        stats = get_team_stats(
            team_id=team.id, 
            tournament_code=tournament.code
        )

        stats_data = {
            "stats": stats,
            'team_leagues': TournamentSerializer(team_tournaments, many=True).data
        }
        return Response(stats_data)

class MatchResulVoteAPIView(APIView):
    permission_classes=[IsAuthenticatedOrReadOnly]
    def get(self, request, external_id):
        match_obj = get_object_or_404(Match, external_id=external_id)
        votes_data = calculate_votes_count(match=match_obj)
        user = request.user
        if not user.is_authenticated:
            user_choice=None
        else:
            user_choice = MatchResultVote.objects.filter(match=match_obj, user=user).values_list('choice', flat=True).first()
        return Response({'votes': votes_data, 'user_choice': user_choice}, status=status.HTTP_200_OK)

    def post(self, request, external_id):
        match_obj = get_object_or_404(Match, external_id=external_id)
        serializer = MatchResultVoteSerializerVote(
            data=request.data, 
            context={'request': request, 'match': match_obj}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save(match=match_obj, user=request.user) 
        votes_data = calculate_votes_count(match_obj)

        return Response(
            {'votes': votes_data}, status=status.HTTP_201_CREATED
        )

class NewsViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = News.objects.all()
    serializer_class = NewsSerializer
    pagination_class = NewsPagination

    def list(self, request, *args, **kwargs):
        if request.query_params.get('page', '1') != '1':
            return super().list(request, *args, **kwargs)

        cache_key = news_cache_key()
        cache_data = cache.get(cache_key)
        if cache_data:
            return Response(cache_data, status=200)

        response = super().list(request, *args, **kwargs)
        cache.set(cache_key, response.data, 60*20)

        return response


