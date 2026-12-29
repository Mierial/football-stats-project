from django.core.cache import cache
from django.utils import timezone
from api.tests.conftest import create_match
from api.services import (
    get_tournament_stats, 
    sync_all_competitions,
    sync_football_news,
    sync_team_standings, 
    sync_live_matches, 
    home_page_cache_key,
    get_team_stats,
    parsed_date_to_ISO,
    sync_team_by_id,
    sync_league_teams,
)
from api.models import Match, Tournament, TeamStats, Team, Group, Player, News
from unittest.mock import patch
from datetime import date
import pytest


@pytest.mark.django_db
def test_stats_for_tournament_with_matches(tournament, home_team, away_team):
    create_match(1, tournament, home_team, away_team, 2, 1, matchday=1)
    create_match(2, tournament, home_team, away_team, 2, 2, matchday=2)
    create_match(3, tournament, away_team, home_team, 2, 1, matchday=3)

    stats = get_tournament_stats(tournament)

    assert stats['matches'] == 3
    assert stats['home_wins_count'] == 2
    assert stats['total_goals'] == 10
    assert stats['draws_count'] == 1 
    assert stats['max_goals_in_match'] == 4


@pytest.mark.django_db
def test_stats_ignore_not_finished_matches(tournament, home_team, away_team):
    create_match(1, tournament, home_team, away_team, 2, 2, matchday=1, status='SCHEDULED')
    create_match(2, tournament, home_team, away_team, 5, 0, matchday=2, status='FINISHED')

    stats = get_tournament_stats(tournament)
    assert stats['matches'] == 1
    assert stats['total_goals'] == 5

@pytest.mark.django_db
def test_top_teams_sum_home_and_away_goals(tournament, home_team, away_team):
    create_match(1, tournament, home_team, away_team, 6, 2, matchday=1, status='FINISHED')
    create_match(2, tournament, away_team, home_team, 2, 3, matchday=2, status='FINISHED')

    stats = get_tournament_stats(tournament)

    assert stats['top_teams_by_goals'][0]['goals'] == 9 and stats['top_teams_by_goals'][0]['team'] == 'Dynamo'
    assert stats['top_teams_by_goals'][1]['goals'] == 4 and stats['top_teams_by_goals'][1]['team'] == 'Shakhtar'
    
@pytest.mark.django_db
def test_stats_in_different_leagues(tournament, help_tournament, home_team, away_team):
    create_match(1, tournament, home_team, away_team, 3, 2, matchday=1, status='FINISHED')
    create_match(2, help_tournament, home_team, away_team, 4, 3, matchday=2, status='FINISHED')
    stats = get_tournament_stats(tournament)


    assert stats['matches'] == 1
    assert stats['total_goals'] == 5
    assert stats['max_goals_in_match'] == 5

@pytest.mark.django_db
def test_sync_skips_tournament_with_invalid_date(country, help_tournament, tournament):
    fake_response = {
    'competitions': [
        {
            'id': 1009,             
            'name': 'UCFL',
            'code': 'ucl',
            'emblem': 'https:/images/?img=ukraine',
            'area': {'id': 1, 'name': 'Ukraine'},  
            'currentSeason': {
                'currentMatchday': 30,
                'startDate': '2026-08-15',  
                'endDate': '2027-05-19',
            },
        },
        {
            'id': 1000,             
            'name': 'UCFLLeague',
            'code': 'ucfl',
            'emblem': 'https:/images/?img=ukraine',
            'area': None,  
            'currentSeason': {
                'currentMatchday': 30,
                'startDate': '202-10-2022',  
                'endDate': '202-05-19',
            },
        }        
    ]
}
    with patch('api.services.client.get_all_competitions') as mock_get:
        mock_get.return_value = fake_response
        result = sync_all_competitions()

    help_tournament.refresh_from_db()
    tournament.refresh_from_db()
    assert result == 2
    assert help_tournament.matchday == 30
    assert help_tournament.end_date == date(2027,5,19)
    assert help_tournament.country == country
    assert Tournament.objects.filter(external_id=1000).exists()
    assert tournament.name == 'UCFLLeague'
    assert tournament.start_date is None

    mock_get.assert_called_once()

@pytest.mark.django_db
def test_sync_team_standings_updates_and_creates(tournament, home_team, away_team):
    fake_response = {
        "standings": [
            {
                "table": [
                    {
                        "position": 1,
                        "team": {"id": 1},
                        "playedGames": 10,
                        "won": 8,
                        "draw": 1,
                        "lost": 1,
                        "points": 25,
                        "goalsFor": 22,
                        "goalsAgainst": 8,
                        "goalDifference": 14,
                    },
                    {
                        "position": 2,
                        "team": {"id": 999},  #there is no team with this id
                        "playedGames": 10,
                        "won": 7,
                        "draw": 2,
                        "lost": 1,
                        "points": 23,
                        "goalsFor": 20,
                        "goalsAgainst": 9,
                        "goalDifference": 11,
                    },
                ]
            }
        ]
    }

    with patch('api.services.client.get_team_standings') as mock_get:
        mock_get.return_value=fake_response
        result = sync_team_standings('ucfl')

        assert TeamStats.objects.filter(team=home_team).exists()
        stats = TeamStats.objects.get(team=home_team)
        assert TeamStats.objects.count() == 1
        assert stats.place == 1
        assert stats.wins == 8

        assert Group.objects.filter(tournament=tournament, group_name="Regular Season")
        mock_get.return_value['standings'][0]['table'][0]['draw'] = 0
        sync_team_standings('ucfl')

    stats.refresh_from_db()

    assert stats.draws == 0
    assert TeamStats.objects.count() == 1

@pytest.mark.django_db
def test_sync_team_standings_return_zero_when_no_data(tournament):
    fake_response = {
        'standings': []
    }

    with patch('api.services.client.get_team_standings') as mock_get:
        mock_get.return_value = fake_response
        result = sync_team_standings('ucfl')

        assert result == 0
        assert TeamStats.objects.count() == 0
def sync_live_matches_fake_response():
    return {
            "matches": [
                {
                    "id": 1,
                    "status": "FINISHED",
                    "minute": None,
                    "score": {"fullTime": {"home": 0, "away": 1}},
                    "competition": {"code": "ucfl"},
                },
                {
                    "id": 2,
                    "status": "FINISHED",
                    "minute": None,
                    "score": {"fullTime": {"home": 3, "away": 1}},
                    "competition": {"code": "ucfl"},
                },
            ]
        }
@pytest.mark.django_db
def test_sync_live_matches_updates(tournament, home_team, away_team, settings):
    first_match = create_match(1, tournament, home_team, away_team, 0, 0, matchday=1, status='IN_PLAY', date="2026-12-14T18:00:00Z")
    second_match = create_match(2, tournament, away_team, home_team, 2, 0, matchday=2, status='IN_PLAY', date="2026-12-15T20:00:00Z")

    fake_response = sync_live_matches_fake_response()

    with patch('api.services.client.get_live_matches') as mock_get:
        mock_get.return_value = fake_response
        result = sync_live_matches()

    first_match.refresh_from_db()
    second_match.refresh_from_db()
    

    assert Match.objects.filter(tournament__code='ucfl').count() == 2
    assert first_match.home_goals ==0
    assert first_match.away_goals == 1
    assert first_match.tournament == tournament
    assert first_match.status == 'FINISHED'

    assert second_match.status == 'FINISHED'
    assert second_match.away_goals == 1
    assert second_match.home_goals == 3

    assert first_match.current_minute is None
    assert second_match.current_minute is None

    assert result == ['ucfl']

@pytest.mark.django_db
def test_sync_live_matches_delete_cache(home_team, away_team, tournament):
    second_match = create_match(2, tournament, away_team, home_team, 2, 0, matchday=2, status='IN_PLAY', date="2026-12-15T20:00:00Z")
    second_match.refresh_from_db()

    cache_key_second = home_page_cache_key(parsed_date_to_ISO(second_match.date))
    cache.set(cache_key_second, {})

    with patch('api.services.client.get_live_matches') as mock_get:
        mock_get.return_value = sync_live_matches_fake_response()
        sync_live_matches()
    assert cache.get(cache_key_second) is None


@pytest.mark.django_db
def test_team_stats_info(tournament, group, home_team, away_team, team_stats):
    create_match(1, tournament, home_team, away_team, 3, 0, matchday=1, status='FINISHED', date="2026-12-14T18:00:00Z")
    create_match(2, tournament, away_team, home_team, 2, 0, matchday=2, status='FINISHED', date="2026-12-16T20:00:00Z")
    create_match(4, tournament, away_team, home_team, 0, 0, matchday=4, status='FINISHED', date="2026-12-18T20:00:00Z")

    create_match(3, tournament, home_team, away_team, 0, 2, matchday=3, status='FINISHED', date="2026-12-17T18:00:00Z")
    stats = get_team_stats(team_id=home_team.id, tournament_code=tournament.code)


    assert stats.get('games_played') == 4
    assert stats.get('home_wins') == 1
    assert stats.get('away_wins') == 0 

    assert stats.get('home_goals_against') == 1
    assert stats.get('home_goals_for') == 3
    assert stats.get('away_goals_for') == 0
    assert stats.get('away_goals_against') == 2

    assert stats.get('clean_sheet_matches_count') == 2
    assert stats.get('failed_to_score') == 3
    assert stats.get('over_2_5_count') == 1
    assert stats['biggest_win_match']['opponent']['id'] == away_team.id
    assert stats['biggest_win_match']['goals_for'] == 3
    
def sync_team_return_value(**update_fields):
    return_value = {
            'id': 10,
            'name': 'Dynamo Kyiv',
            'shortName': 'Dynamo',
            'tla': 'DYN',
            'crest': 'https://crests.football-data.org/1.png',
            'website': 'https://fcdynamo.com',
            'venue': 'Olimpiyskiy',
            'area': {'id': 1, 'name': 'Ukraine'},
            'runningCompetitions': [
                {'id': 999, 'name': 'Ukrainian league', 'code': 'ucfl', 'type': 'LEAGUE'},
            ],
            'coach': {'id': 50, 'firstName': None, 'lastName': None, 'name': 'Test Coach'},
            'squad': [
                {
                    'id': 100,
                    'name': 'Ivan Petrenko',
                    'position': 'Goalkeeper',
                    'dateOfBirth': '2000-05-10',
                    'nationality': 'Ukraine',
                    'shirtNumber': 1,
                },
            ],
        }
    
    return_value.update(update_fields)
    return return_value

@pytest.mark.django_db
def test_sync_team_by_id_without_league(tournament, team, country):
    with patch('api.services.client.get_team') as mock_get:
        mock_get.return_value = sync_team_return_value()
        sync_team_by_id(team.external_id)

        team.refresh_from_db()
   
        assert team.main_league.external_id==1000

def league_teams_response(**team_fields):
    team_data = {
        'id': 10,
        'name': 'Dynamo Kyiv',
        'shortName': 'Dynamo',
        'tla': 'DYN',
        'crest': 'https://crests.football-data.org/10.png',
        'website': 'https://fcdynamo.com',
        'venue': 'Olimpiyskiy',
        'coach': {'firstName': 'Ivan', 'lastName': 'Petrenko', 'name': 'Ivan Petrenko'},
    }
    team_data.update(team_fields)
    return {
        'competition': {'id': 1000, 'name': 'Ukrainian league', 'code': 'ucfl', 'emblem': ''},
        'teams': [team_data],
    }


@pytest.mark.django_db
def test_sync_league_teams_updates_existing_team(tournament, team):
    with patch('api.services.client.get_teams') as mock_get:
        mock_get.return_value = league_teams_response(
            website='https://new-site.com',
            venue='New Stadium',
        )
        sync_league_teams('ucfl')

    assert Team.objects.filter(external_id=10).count() == 1
    team.refresh_from_db()
    assert team.website == 'https://new-site.com'
    assert team.stadium == 'New Stadium'
    assert team.coach == 'Ivan Petrenko'
    assert team.main_league == tournament


@pytest.mark.django_db
def test_sync_league_teams_creates_new_team(tournament):
    assert not Team.objects.filter(external_id=77).exists()

    with patch('api.services.client.get_teams') as mock_get:
        mock_get.return_value = league_teams_response(id=77, name='New Team')
        sync_league_teams('ucfl')

    new_team = Team.objects.get(external_id=77)
    assert new_team.name == 'New Team'
    assert new_team.website == 'https://fcdynamo.com'
    assert new_team.stadium == 'Olimpiyskiy'
    assert new_team.coach == 'Ivan Petrenko'


@pytest.mark.django_db
@pytest.mark.parametrize('coach_data', [
    None,
    {},
    {'firstName': None, 'lastName': None, 'name': None},
    {'firstName': 'Ivan', 'lastName': None, 'name': None},
])

def test_sync_league_teams_without_coach_name(tournament, team, coach_data):
    with patch('api.services.client.get_teams') as mock_get:
        mock_get.return_value = league_teams_response(coach=coach_data)
        sync_league_teams('ucfl')

    team.refresh_from_db()
    assert team.coach is None

@pytest.mark.django_db
def test_sync_football_news_creates_news(news_item):
    with (
        patch('api.services.get_news_list') as mock_list,
        patch('api.services.get_article_image') as mock_image,
    ):
        mock_list.return_value = [news_item]
        mock_image.return_value = 'https://images.football.ua/1.jpg'
        sync_football_news()

    news = News.objects.get(link=news_item['link'])
    assert news.title == 'Челсі планує трансфери'
    assert news.image == 'https://images.football.ua/1.jpg'

@pytest.mark.django_db
def test_sync_football_news_update_news(news_item, existing_news):
    with patch('api.services.get_news_list') as mock_list:
        news_item['title'] = 'Челсі планує витратити..'
        mock_list.return_value = [news_item]
        sync_football_news()

    
    existing_news.refresh_from_db()
    assert existing_news.title == "Челсі планує витратити.."
    assert News.objects.filter(link=news_item['link']).exists()
    assert News.objects.filter(title='Челсі планує витратити..')
    assert News.objects.count() == 1
    




    
    
        