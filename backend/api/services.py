from django.db.models.functions import Round
from django.utils import timezone
import requests
from django.utils.dateparse import parse_date
from django.conf import settings
from api.models import News, Team, Country, Tournament, Player, MatchEvent,PlayerStats, Match, Group, TeamStats, MatchResultVote
from django.db import transaction
from api.integrations.api_client import FootballApiClient
from django.db import transaction
from django.db.models import Q, Sum, Avg, Count, Max, F
from collections import Counter
from django.core.cache import cache
from api.integrations.news_parser import get_article_image, get_news_list
from html import unescape

client = FootballApiClient(settings.FOOTBALL_API_KEY)
leagues = ['CL', 'PL', 'ELC', 'PD', 'SA', 'BL1', 'FL1', 'DED', 'PPL']

def home_page_cache_key(date):
    return f"home:{date}"

def standings_cache_key(league_code: str) -> str:
    return f"standings:{league_code}"

def news_cache_key() -> str:
    return f"news-key"


def is_valid_date(value) -> bool:
    if value is None:
        return False
    try:
        parsed_date = parse_date(value)
    except ValueError:
        return False
    if parsed_date is None:
        return False
    return True

def get_coach_name(coach_data: dict | None) -> str | None:
    coach_data = coach_data or {}
    first_name = coach_data.get('firstName')
    last_name = coach_data.get('lastName')

    if not first_name or not last_name:
        return coach_data.get('name') or None

    return f"{first_name} {last_name}"

def parsed_date_to_ISO(date):
    return timezone.localdate(date).isoformat()

def sync_all_competitions():
    data = client.get_all_competitions()
    if not data or not data.get('competitions'):
        return {}

    competitions_data = data.get('competitions')

    tournaments_ids = [c.get('id') for c in competitions_data if c.get('id')]
    actual_tournaments = Tournament.objects.filter(external_id__in=tournaments_ids)
    countries_ids = [(c.get('area') or {}).get('id') 
                     for c in competitions_data 
                     if (c.get('area') or {}).get('id')]
    actual_countries = Country.objects.filter(external_id__in=countries_ids)
    countries_dict = {c.external_id: c for c in actual_countries}
    tournaments_dict = {t.external_id: t for t in actual_tournaments}
    tournaments_to_update  = []

    for tournament_data in competitions_data:
        tournament_obj = tournaments_dict.get(tournament_data.get('id'))
        if tournament_obj:
            area = tournament_data.get('area') or {}
            country_obj = countries_dict.get(area.get('id'))
            if country_obj:
                tournament_obj.country = country_obj
            current_season_data = tournament_data.get('currentSeason') or {}
            current_match_day = current_season_data.get('currentMatchday')
            tournament_obj.matchday = current_match_day
            start_date = current_season_data.get('startDate')
            end_date = current_season_data.get('endDate')

            tournament_obj.start_date = start_date if is_valid_date(start_date) else None
            tournament_obj.end_date = end_date if is_valid_date(end_date) else None

            tournament_obj.image = tournament_data.get('emblem')
            tournament_obj.code = tournament_data.get('code')
            tournament_obj.name = tournament_data.get('name')
            tournaments_to_update.append(tournament_obj)
    if tournaments_to_update:
        Tournament.objects.bulk_update(tournaments_to_update,
                                    fields=['matchday', 'start_date', 'end_date', 'name', 'code', 'image', 'country'])
    return len(tournaments_to_update)

def sync_all_countries():
    data = client.get_areas()
    if not data or 'areas' not in data:
        return 0


    areas_data = data.get('areas', [])
    
    countries_to_save = [
        Country(
            external_id=area.get('id'),
            name=area.get('name'),
            flag=area.get('flag')
        )
        for area in areas_data
    ]

    if countries_to_save:
        Country.objects.bulk_create(
            countries_to_save,
            update_conflicts=True,
            unique_fields=['external_id'], 
            update_fields=['name', 'flag']  
        )

    return len(countries_to_save)

def sync_league_teams(league_code: str):
    data = client.get_teams(league_code=league_code)
    if not data:
        return None
    teams_list = data.get('teams', [])
    comp_data = data.get('competition', {})

    teams_to_update = []
    teams_to_create = []

    with transaction.atomic():
        tournament_obj, _ = Tournament.objects.update_or_create(
            external_id=comp_data.get('id'),
            defaults={
                'name': comp_data.get('name', ''),
                'code': comp_data.get('code', league_code),
                'image': comp_data.get('emblem', ''),
            }
        )
        external_ids = [t.get('id') for t in teams_list]
        teams = Team.objects.filter(external_id__in=external_ids)
        teams_map = {t.external_id: t for t in teams if t.external_id}
        for team_data in teams_list:
            external_id = team_data.get('id')  
            obj = teams_map.get(external_id)
            coach_data = team_data.get('coach')
            coach_name = get_coach_name(coach_data)
            if obj:
                obj.name = team_data.get('name', '')
                obj.short_name= team_data.get('tla', '') or team_data.get('shortName', '')
                obj.image= team_data.get('crest', '')
                obj.stadium= team_data.get('venue', '')
                obj.website = team_data.get('website') or ''
                obj.coach = coach_name
                teams_to_update.append(obj)
            else:
                new_obj = Team(
                    external_id=external_id,
                    name=team_data.get('name', ''),
                    short_name=team_data.get('tla', '') or team_data.get('shortName', ''),
                    image=team_data.get('crest', ''),
                    website = team_data.get('website') or '',
                    stadium = team_data.get('venue') or '',
                    coach = coach_name,
                )
                teams_to_create.append(new_obj)
        if teams_to_create:
            Team.objects.bulk_create(teams_to_create, batch_size=100)

        if teams_to_update:
            Team.objects.bulk_update(
                teams_to_update, 
                ['name', 'short_name', 'image', 'website', 'stadium', 'coach'], 
                batch_size=100
                )
        

        return data

def create_players_list(players_list: list, team_obj: Team) -> list[Player]:
    nationality_ids = [p.get('nationality') for p in players_list if p.get('nationality')]
    existing_countries = {c.name: c for c in Country.objects.filter(name__in=nationality_ids)}
    players_to_upsert = []
    for player in players_list:
        player_nationality = player.get('nationality')
        player_country = existing_countries.get(player_nationality)
        raw_name = player.get('name', '').strip()
        name_parts = raw_name.split()
        first_name = name_parts[0] if name_parts else ''
        last_name = ' '.join(name_parts[1:]) if len(name_parts) > 1 else ''

        players_to_upsert.append(
            Player(
                external_id=player.get('id'),
                name=first_name,
                surname=last_name,
                position=player.get('position'),
                birth_date=player.get('dateOfBirth') or None,
                game_number=player.get('shirtNumber') or 0,
                country=player_country,
                team=team_obj,
            )
        )
    return players_to_upsert

def sync_team_by_id(team_id: int):
    data = client.get_team(team_id=team_id)
    if not data:
        return None

    with transaction.atomic():
        area_data = data.get('area') or {}
        main_competition_obj = None
        coach_name = ''
        coach_data = data.get('coach', '')
        if coach_data:
            coach_name = get_coach_name(coach_data)

        country_obj = Country.objects.filter(name=area_data.get('name')).first()
        tournament_ids = [t.get('id') for t in data.get('runningCompetitions', []) if t.get('type') == 'LEAGUE']
        other_tour_ids = [t.get('id') for t in data.get('runningCompetitions', []) if t.get('type') != 'LEAGUE']

        main_competition_obj = (
            Tournament.objects.filter(external_id__in=tournament_ids).first()
            or Tournament.objects.filter(external_id__in=other_tour_ids).first()
        )   

        defaults = {
            'name': data.get('name', ''),
            'short_name': data.get('tla', ''),
            'image': data.get('crest', ''),
            'website': data.get('website', ''),
            'coach': coach_name,
            'stadium': data.get('venue', ''),
            'country': country_obj,
            'details_synced_at': timezone.now(),
        }
        if main_competition_obj:
            defaults['main_league'] = main_competition_obj

        team_obj, _ = Team.objects.update_or_create(
            external_id=team_id,
            defaults=defaults,
        )

        
        squad_data = data.get('squad') or []
        if len(squad_data)>0:
            players_to_save = create_players_list(squad_data, team_obj)

            if players_to_save:
                Player.objects.bulk_create(
                    players_to_save,
                    update_conflicts=True,
                    unique_fields=['external_id'],
                    update_fields=[
                    'name',
                    'surname',
                    'position',
                    'birth_date',
                    'game_number',
                    'country',
                    'team',
            ]
        )
        return team_obj


def register_match_event(match, player, event_type: str, minute: int) -> MatchEvent:
    event_obj, created = MatchEvent.objects.get_or_create(
        match=match,
        player=player,
        type=event_type,
        minute=minute
    )
    if created and event_type == 'GOAL':
        stats, stats_created = PlayerStats.objects.select_for_update().get_or_create(
            player=player,
            tournament=match.tournament,
            defaults={'goals': 1}
        )
        if not stats_created:
            stats.goals = F('goals') + 1
            stats.save(update_fields=['goals'])
        
    return event_obj


def sync_match_info_by_id(match_id: int) -> dict | None:
    data = client.get_match(match_id)
    print(data)

    if data is None:
        return {}

    with transaction.atomic():
        match_obj = Match.objects.get(external_id=match_id)
        for event_goal in data.get('goals', []):
            minute = event_goal.get('minute')
            scorer = event_goal.get('scorer', None)
            assist_player = event_goal.get('assist', None)

            player_obj, _ = Player.objects.get_or_create(
                external_id=scorer.get('id', None),
                defaults={'name': scorer.get('name', 'Unkown Player')}
            )

            if assist_player:
                Player.objects.get_or_create(
                    external_id=assist_player.get('id'),
                    defaults={'name': assist_player.get('name', 'Unkown player')}
                )

            register_match_event(match_obj, player_obj, 'GOAL', minute)
        return data

def sync_league_data(league):
    data = client.get_matches(league_code=league)
    with transaction.atomic():
        tournament_obj, _ = Tournament.objects.get_or_create(
            external_id = data.get('competition').get('id')
        )

        teams_to_load_map = {}

        for match_data in data['matches']:
            for side in ('homeTeam', 'awayTeam'):
                team_item = match_data[side]
                teams_to_load_map[team_item['id']] = Team(
                    external_id=team_item['id'],
                    name=team_item['name'],
                    short_name=team_item.get('shortName'),
                    tla=team_item.get('tla'),
                    image=team_item.get('crest'),
                )

        Team.objects.bulk_create(
            teams_to_load_map.values(),
            update_conflicts=True,
            unique_fields=['external_id'],
            update_fields=['name', 'short_name', 'tla', 'image']
        )        

        actual_teams = Team.objects.in_bulk(
        teams_to_load_map.keys(), 
        field_name='external_id'
        )

        matches_to_upsert = []

        raw_groups = {m.get('group') for m in data['matches'] if m.get('group')}

        groups_objects = {}

        for group_name in raw_groups:
            group_object, _ = Group.objects.get_or_create(
                group_name=group_name,
                tournament=tournament_obj,
            )
            groups_objects[group_name]= group_object


        default_group, _ = Group.objects.get_or_create(
            tournament=tournament_obj,
            group_name=None,
        )

        for match_data in data['matches']:
            stage = match_data.get('stage')
            group_obj = groups_objects.get(match_data.get('group')) or default_group
            if group_obj == None:
                group_obj = default_group

            score_data = (match_data.get('score') or {}).get('fullTime') or {}

            home_team_id = int(match_data['homeTeam']['id'])
            away_team_id = int(match_data['awayTeam']['id'])


            matches_to_upsert.append(
                Match(
                external_id=match_data.get('id'),
                home_team=actual_teams[home_team_id],
                away_team=actual_teams[away_team_id],
                stage = stage if stage!='REGULAR SEASON' else None,
                group=group_obj,
                tournament=tournament_obj,
                matchday= match_data.get('matchday'),
                date= match_data['utcDate'],
                home_goals=score_data.get('home'),
                away_goals=score_data.get('away'),
                status=match_data['status'],
                current_minute=match_data.get('minute'),
            ))

        Match.objects.bulk_create(
            matches_to_upsert,
            update_conflicts=True, 
            unique_fields=['external_id'],
            update_fields=[
            'home_team',
            'away_team',
            'group',
            'tournament',
            'stage',
            'matchday',
            'date',
            'home_goals',
            'away_goals',
            'status',
            'current_minute',
            ]
        )

def sync_team_standings(league_code: str) -> int:
    data = client.get_team_standings(league_code)
    if not data or not data.get('standings'):
        return 0

    tournament = Tournament.objects.get(code=league_code)
    table = data['standings'][0]['table']

    teams_ids = [row['team']['id'] for row in table]
    teams_dict = {team.external_id: team for team in Team.objects.filter(external_id__in=teams_ids)}

    group, _ = Group.objects.get_or_create(tournament=tournament, group_name='Regular Season')

    team_standings = []
    for row in table:
        team = teams_dict.get(row['team']['id'])
        if not team:
            continue

        team_standings.append(TeamStats(
            team=team,
            group=group,
            place=row['position'],
            games_played=row['playedGames'],
            wins=row['won'],
            draws=row['draw'],
            losses=row['lost'],
            points=row['points'],
            goals_for=row['goalsFor'],
            goals_against=row['goalsAgainst'],
            goal_difference=row['goalDifference'],
        ))

    if team_standings:
        TeamStats.objects.bulk_create(
            team_standings,
            update_conflicts=True,
            unique_fields=['team', 'group'],
            update_fields=['place', 'games_played', 'wins', 'draws', 'losses',
                           'points', 'goals_for', 'goals_against', 'goal_difference'],
        )

    cache.delete(standings_cache_key(league_code))
    return len(team_standings)

def sync_live_matches() -> list | None:
    data = client.get_live_matches()
    if not data or not data.get('matches'):
        return None

    external_ids = [match['id'] for match in data.get('matches')]
    existing_matches = list(Match.objects.filter(external_id__in=external_ids))
    matches_dict = {m.external_id: m for m in existing_matches}
    matches_to_update=[]
    league_to_update_standings = set()
    dates_to_invalidate = []
    for match_data in data['matches']:
        match_obj = matches_dict.get(match_data['id'])
        if match_obj:
            api_home_goals = match_data['score']['fullTime']['home']
            api_away_goals = match_data['score']['fullTime']['away']
            if match_obj.home_goals != api_home_goals or match_obj.away_goals != api_away_goals:
                dates_to_invalidate.append(match_obj.date)
            match_obj.home_goals = api_home_goals
            match_obj.away_goals = api_away_goals
            match_obj.current_minute = match_data.get('minute')
            if match_data.get('status') == 'FINISHED' and match_obj.status != 'FINISHED':
                league_code = match_data['competition'].get('code')
                league_to_update_standings.add(league_code)
            match_obj.status = match_data.get('status')
        
            matches_to_update.append(match_obj)
   
    if matches_to_update:
        Match.objects.bulk_update( 
            matches_to_update, 
            ['home_goals', 'away_goals', 'current_minute', 'status']
        )
    for date in dates_to_invalidate:
        cache.delete(home_page_cache_key(parsed_date_to_ISO(date)))
    return list(league_to_update_standings)


def finish_match_and_update_standings(match_id: int, home_score: int, away_score: int) -> bool:
    with transaction.atomic():
        try:
            match, _ = Match.objects.update_or_create(external_id=match_id)
        except Match.DoesNotExist:
            return None
        
        if match.status == 'FINISHED':
            return None
        match.home_goals = home_score
        match.away_goals = away_score
        match.status = 'FINISHED'
        match.save()
        
        teamStandings = TeamStats.objects.filter(
            team__id__in=[match.home_team.id, match.away_team.id], 
            tournament=match.tournament
            ).select_for_update().order_by('team_id')

        if not teamStandings:
            return None
        
        team_standings_dict = {s.team.id: s for s in teamStandings}

        home_team_standings = team_standings_dict[match.home_team.id]
        away_team_standings = team_standings_dict[match.away_team.id]

        home_team_standings.games_played = F('games_played')+1
        away_team_standings.games_played = F('games_played')+1

        home_team_standings.goals_for = F('goals_for')+home_score
        home_team_standings.goals_against = F('goals_against')+away_score

        away_team_standings.goals_for = F('goals_for')+away_score
        away_team_standings.goals_against = F('goals_against')+home_score

        home_team_gd = home_score-away_score
        away_team_gd = away_score-home_score


        home_team_standings.goal_difference = F('goals_difference') + home_team_gd
        away_team_standings.goal_difference = F('goals_difference') + away_team_gd
                
        if home_score > away_score:
            home_team_standings.wins = F('wins') + 1
            home_team_standings.points = F('points') + 3
            
            away_team_standings.losses = F('losses') + 1
        elif away_score > home_score:
            away_team_standings.wins = F('wins') + 1
            away_team_standings.points = F('points') + 3
            
            home_team_standings.losses = F('losses') + 1
        else:
            home_team_standings.draws = F('draws') + 1
            home_team_standings.points = F('points') + 1
            
            away_team_standings.draws = F('draws') + 1
            away_team_standings.points = F('points') + 1

        home_team_standings.save()
        away_team_standings.save()

        return True 

def build_team_form(team_id, match):
    is_home_team = match.home_team_id == team_id
    goals_for = match.home_goals if is_home_team else match.away_goals
    goals_against = match.away_goals if is_home_team else match.home_goals
    if goals_for > goals_against:
        result = 'W'
    elif goals_for < goals_against:
        result = 'L'
    else:
        result = 'D'
    return result   

def get_recent_form_for_teams(team_ids: list[int]):
    matches = Match.objects.filter(Q(home_team_id__in=team_ids) | Q(away_team_id__in=team_ids), status='FINISHED').order_by('-date')

    matches_map = {id: [] for id in team_ids}

    for match in matches:
        if len(matches_map[match.home_team_id])<5:
            matches_map[match.home_team_id].append(match)
        if len(matches_map[match.away_team_id])<5:
            matches_map[match.away_team_id].append(match)
    teams_form_dict = {}
    
    for team_id, team_matches in matches_map.items():
        teams_form_dict[team_id] = [
            build_team_form(team_id, m) for m in team_matches
        ]

    return teams_form_dict

def get_tournament_stats(tournament):
    matches = Match.objects.filter(tournament=tournament, status = 'FINISHED').select_related('home_team', 'away_team')

    overall = matches.aggregate(
        matches=Count('id'),
        total_goals=Sum(F('home_goals') + F('away_goals'), default=0),
        avg_goals=Round(Avg(F('home_goals') + F('away_goals'), default=0), 2),
        max_goals_in_match=Max(F('home_goals')+F('away_goals'), default=0), 
        home_wins_count=Count('id', filter=Q(home_goals__gt=F('away_goals'))),
        draws_count = Count('id', filter=Q(home_goals=F('away_goals'))), 
        away_wins_count=Count('id', filter=Q(home_goals__lt=F('away_goals')))
    )

    home_scorers = matches.values('home_team__name').annotate(goals=Sum('home_goals'))
    away_scorers = matches.values('away_team__name').annotate(goals=Sum('away_goals'))
    goals_by_team = Counter()
    for team in home_scorers:
        goals_by_team[team['home_team__name']] += team['goals']
    for team in away_scorers:
        goals_by_team[team['away_team__name']] += team['goals']

    top_scorers = goals_by_team.most_common(5)
    top_scorers = [{'team': name, 'goals': goals} for name, goals in top_scorers]
    
    goals_by_matchday = (
        matches.values('matchday')
        .annotate(
            matches=Count('id'),
            goals=Sum(F('home_goals')+F('away_goals'))
            ).order_by('matchday')
        )
    return {
        **overall,
        'top_teams_by_goals': top_scorers,
        'goals_by_matchday': list(goals_by_matchday),
    }

def get_team_stats(team_id, tournament_code):
    matches = Match.objects.filter(Q(home_team_id=team_id)| Q(away_team_id=team_id), status='FINISHED', tournament__code=tournament_code)
    teamStats = TeamStats.objects.filter(team_id=team_id, group__tournament__code=tournament_code).first()

    if not teamStats or matches is None or teamStats.games_played == 0:
        return None

    count_of_matches = teamStats.games_played
    win_rate = round((teamStats.wins / count_of_matches) *100, 2)
    points_per_match = round(teamStats.points / count_of_matches, 2)
    goals_for = teamStats.goals_for
    goals_against = teamStats.goals_against

    agr_stats = matches.annotate(
        total_goals=F('home_goals') + F('away_goals')
    ).aggregate(
        games_played = Count('id'),
        home_wins = Count('id', filter=Q(home_goals__gt=F('away_goals'), home_team_id=team_id)),
        home_draws = Count('id', filter=Q(home_goals=F('away_goals'), home_team_id=team_id)),
        home_losses = Count('id', filter=Q(home_goals__lt=F('away_goals'), home_team_id=team_id)),
        away_wins = Count('id', filter=Q(home_goals__lt=F('away_goals'), away_team_id=team_id)),
        away_draws = Count('id', filter=Q(home_goals=F('away_goals'), away_team_id=team_id)),
        away_losses = Count('id', filter=Q(home_goals__gt=F('away_goals'), away_team_id=team_id)),
        home_goals_for = Sum(F('home_goals'), filter=Q(home_team_id=team_id), default=0),
        home_goals_against = Sum(F('away_goals'), filter=Q(home_team_id=team_id), default=0),
        away_goals_for = Sum(F('away_goals'), filter=Q(away_team_id=team_id), default=0),
        away_goals_against = Sum(F('home_goals'), filter=Q(away_team_id=team_id), default=0),
        clean_sheet_matches_count = Count('id', filter=Q(away_goals=0, home_team_id=team_id)) + Count('id', filter=Q(home_goals=0, away_team_id=team_id)),
        failed_to_score=Count('id', filter=Q(home_team_id=team_id, home_goals=0) | Q(away_team=team_id, away_goals=0)),
        both_team_scored = Count('id', filter=Q(home_goals__gt=0, away_goals__gt=0)),
        over_2_5_count = Count('id', filter=Q(total_goals__gt=2)),
    )

    stats = {
        'wins': teamStats.wins,
        'draws': teamStats.draws,
        'losses': teamStats.losses,
        'win_rate': win_rate,
        'points': teamStats.points,
        'points_per_match': points_per_match,
        'goals_for': goals_for,
        'goals_against': goals_against,
        'goal_difference': teamStats.goal_difference,
        'avg_goals_scored_per_match': round(goals_for / count_of_matches, 2),
        'avg_goals_missed_per_match': round(goals_against / count_of_matches, 2),
        'both_team_scored_percent': round(agr_stats['both_team_scored'] / count_of_matches, 2) * 100,
        'over_2_5_percent': round(agr_stats['over_2_5_count'] / count_of_matches, 2) *100
    }
    return {
        **stats, 
        **agr_stats,
        **calculate_biggest_loss_and_win(matches, team_id),
    }

def match_card(match, team_id):
    is_home = match.home_team_id == team_id
    opponent = match.away_team if is_home else match.home_team
    return {
        'match_id': match.external_id,
        'date': match.date,
        'is_home': is_home,
        'opponent': {
            'id': opponent.id,
            'name': opponent.name,
            'logo': opponent.image,
        },
        'goals_for': match.home_goals if is_home else match.away_goals,
        'goals_against': match.away_goals if is_home else match.home_goals,
    }

def calculate_biggest_loss_and_win(matches, team_id):
    best_diff = 0
    worst_diff = 0
    biggest_win = None
    biggest_lost = None
    for match in matches:
        if match.home_team_id == team_id:
            current_diff = match.home_goals - match.away_goals
        else:
            current_diff = match.away_goals - match.home_goals
        if current_diff > best_diff:
            best_diff = current_diff
            biggest_win = match
        elif current_diff < worst_diff:
            worst_diff = current_diff
            biggest_lost = match

    return {
        'biggest_win_match': match_card(biggest_win, team_id) if biggest_win is not None else None,
        'biggest_lost_match': match_card(biggest_lost, team_id) if biggest_lost is not None else None,
    }

def calculate_votes_count(match):
    votes_info = MatchResultVote.objects.filter(match=match).aggregate(
        total=Count('id'),
        home_win=Count('id', filter=Q(choice='1')),
        draw=Count('id', filter=Q(choice='X')),
        away_win=Count('id', filter=Q(choice='2')),
    )

    total = votes_info['total']

    if total == 0:
        return {
            **votes_info,
            'home_win_percent': 0,
            'draw_percent': 0,
            'away_win_percent': 0,
        }

    return {
        **votes_info,
        'home_win_percent': round((votes_info['home_win'] / total) * 100),
        'draw_percent': round((votes_info['draw'] / total) * 100),
        'away_win_percent': round((votes_info['away_win'] / total) * 100),
    }


def sync_football_news():
    data = get_news_list()
    exists_links = [news.get('link') for news in data]
    exist_news = News.objects.filter(link__in=exists_links)
    news_dict = {news.link: news for news in exist_news}

    news_to_update = []
    news_to_create = []

    for item in data:   
        news_obj = news_dict.get(item.get('link'))
        news_title = unescape(item.get('title'))
        if news_obj:
            if news_obj.title != news_title:
                news_obj.title = news_title
                news_to_update.append(news_obj)
            continue
        try:
            item['image'] = get_article_image(item.get('link'))
        except requests.exceptions.RequestException:
            item['image'] = ''

        item['title'] = news_title
        item['description']=unescape(item.get('description'))

        news_to_create.append(News(**item))


    if news_to_update:
        News.objects.bulk_update(news_to_update, fields=['title'])
    if news_to_create:
        News.objects.bulk_create(news_to_create, ignore_conflicts=True)

    if news_to_update or news_to_create:
        cache.delete(news_cache_key())


