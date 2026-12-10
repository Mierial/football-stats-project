from django.utils import timezone
from api.services import get_tournament_stats, sync_all_competitions
from api.models import Match, Tournament
from unittest.mock import patch
from datetime import date
import pytest
from api.tests.conftest import create_match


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
    