from datetime import date, datetime
import pytest
from django.core.cache import cache
from api.models import News, Team, Tournament, TeamStats, Match, Group, Country
import pytest
from django.utils import timezone

@pytest.fixture(autouse=True)
def change_cache_path(settings):
    settings.CACHES = {
        'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache'}
    }
    cache.clear()

@pytest.fixture
def home_team():
    return Team.objects.create(external_id=1, name='Dynamo')


@pytest.fixture
def away_team():
    return Team.objects.create(external_id=2, name='Shakhtar')


@pytest.fixture 
def tournament():
    return Tournament.objects.create(
        external_id=1000,
        name='Ukrainian champpions football', 
        season='2026/2027', 
        image='https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRSqT7bv126qhmsVIaT-AAz-iGgh5sQauwmxgQvsIVfiw&s',
        code='ucfl',
        start_date=date(2026, 8, 1),
        end_date=date(2027, 5, 31),
        matchday=12
        )


@pytest.fixture 
def help_tournament():
    return Tournament.objects.create(
        external_id=1009,
        name='Ukrainian champ', 
        season='2026/2027', 
        image='https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRSqT7bv126qhmsVIaT-AAz-iGgh5sQauwmxgQvsIVfiw&s',
        code='ucfl',
        )

def create_match(external_id, tournament, home_team, away_team, home_goals, away_goals, matchday, date=timezone.now(), status='FINISHED'):
    return Match.objects.create(
        external_id=external_id,
        tournament=tournament,
        home_team=home_team,
        away_team=away_team,
        home_goals=home_goals,
        away_goals=away_goals,
        matchday=matchday,
        status=status,
        date=date,
    )



@pytest.fixture
def group(tournament):
    return Group.objects.create(tournament=tournament)

@pytest.fixture
def team_stats(group, home_team):
    return TeamStats.objects.create(
        team=home_team,
        group=group,
        place=1,
        games_played=1,
        wins=1,
        goals_for=2,
        goals_against=0,
        goal_difference=2,
        points=3,
    )


@pytest.fixture
def team(tournament):
    return Team.objects.create(
        external_id=10,
        name='Dynamo Kyiv',
        stadium='Olimpiyskiy',
        coach=None,
        main_league=tournament,
        details_synced_at=timezone.now()
    )

@pytest.fixture
def country():
    return Country.objects.create(
        external_id=1,
        name="Ukraine",
    )

@pytest.fixture
def news_item():
    return {
        'title': 'Челсі планує трансфери',
        'link': 'https://football.ua/news/1.html',
        'description': 'Короткий опис',
        'published_at': timezone.now(),
    }

@pytest.fixture
def existing_news(news_item):
    return News.objects.create(
        **news_item,
        image='https://images.football.ua/old.jpg',
    )