import pytest
from django.conf import settings
from rest_framework.test import APIClient
from api.tests.conftest import create_match
from api.services import standings_cache_key
from django.core.cache import cache
from api.models import MatchResultVote

@pytest.fixture
def client():
    return APIClient()

@pytest.mark.django_db
def test_exist_tournament_stats(client, tournament):
    response = client.get('/tournaments/1000/stats')

    assert response.status_code == 200
    assert 'goals_by_matchday' in response.data

@pytest.mark.django_db
def test_unexist_tournament_stats(client):
    response = client.get('/tournaments/1001/stats')

    assert response.status_code == 404

@pytest.mark.django_db
@pytest.mark.parametrize(
    'match_lookup',
    [
        'abc',
        '2'
    ]
)
def test_get_match_returns_404_when_match_does_not_exist(client, tournament, home_team, away_team, match_lookup):
    create_match(1, tournament, home_team, away_team, 2, 2, matchday=1, status='SCHEDULED')
    response = client.get(f'/matches/{match_lookup}/')
    assert response.status_code == 404 


@pytest.mark.django_db
def test_request_count_in_mathces(client, home_team, away_team, tournament, django_assert_num_queries):
    create_match(1, tournament, home_team, away_team, 2, 2, matchday=1, status='SCHEDULED')
    create_match(2, tournament, home_team, away_team, 2, 2, matchday=1, status='SCHEDULED')
    create_match(3, tournament, home_team, away_team, 2, 2, matchday=1, status='SCHEDULED')

    with django_assert_num_queries(1):
        response = client.get(f'/matches/')
    assert response.status_code == 200

@pytest.mark.django_db
def test_standings_second_request_uses_cache(client, home_team, django_assert_num_queries, group, team_stats, tournament, settings):
    response = client.get('/tables/?group__tournament__code=ucfl')

    cache_key = standings_cache_key('ucfl')
    cached_response = cache.get(cache_key)
    with django_assert_num_queries(0):
        response = client.get('/tables/?group__tournament__code=ucfl')
    assert cached_response == response.json()




@pytest.mark.django_db
def test_standings_request_uses_db_while_uncached(client, home_team, django_assert_num_queries, group, team_stats, tournament, settings):
    response = client.get('/tables/?group__tournament__code=ucfl')
    cache_key = standings_cache_key('ucfl')

    cache.delete(cache_key)
    with django_assert_num_queries(2):
        response = client.get('/tables/?group__tournament__code=ucfl')

@pytest.mark.django_db
def test_unexist_tournament_standings(client):
    response = client.get('/tables/')

    assert response.status_code == 400

@pytest.mark.django_db
def test_zero_requests_team_while_cached(client, team, tournament, django_assert_num_queries):
    response = client.get('/teams/10/')
    with django_assert_num_queries(0):
        response = client.get('/teams/10/')


@pytest.mark.django_db()
def test_home_page_requests_count(client, tournament, django_assert_num_queries, home_team, away_team):
    create_match(1, tournament, home_team, away_team, 2, 2, matchday=1, status='FINISHED')
    create_match(2, tournament, home_team, away_team, 2, 2, matchday=1, status='LIVE')
    with django_assert_num_queries(2):
        response = client.get('/home/?date=2026-12-11')
    assert response.status_code == 200

@pytest.mark.django_db()
def test_home_page_requests_count_cached(client, tournament, django_assert_num_queries, home_team, away_team):
    create_match(1, tournament, home_team, away_team, 2, 2, matchday=1, status='FINISHED')
    create_match(2, tournament, home_team, away_team, 2, 2, matchday=1, status='LIVE')
    response = client.get('/home/?date=2026-12-11')
    with django_assert_num_queries(0):
        response = client.get('/home/?date=2026-12-11')
    assert response.status_code == 200

@pytest.mark.django_db
def test_home_page_with_invalid_date(client, tournament, home_team, away_team):
    create_match(1, tournament, home_team, away_team, 2, 2, matchday=1, status='FINISHED', date="2026-12-16")
    create_match(2, tournament, home_team, away_team, 2, 2, matchday=1, status='LIVE', date="2026-12-17")
    response = client.get('/home/?date=2026-35')
    assert response.status_code == 400      

    response = client.get('/home/')
    assert response.status_code == 200

    response = client.get('/home/?date=2026-12-17')
    assert response.status_code == 200
    
@pytest.mark.django_db
def test_match_vote_save_without_duplicates(client, tournament, home_team, away_team, django_user_model):
    second_match = create_match(2, tournament, home_team, away_team, 2, 2, matchday=1, status='SCHEDULED', date="2028-12-23")
    user = django_user_model.objects.create_user(username='artem', password='12345')

    client.force_authenticate(user=user)
    response = client.post('/matches/2/vote', data={'choice': 'X'}, format='json')
    assert response.status_code == 201
    assert MatchResultVote.objects.filter(match=second_match, user=user).exists()
    response = client.post('/matches/2/vote', data={'choice': 'X'}, format='json')
    assert response.status_code == 400
    assert MatchResultVote.objects.filter(match=second_match).count() == 1

@pytest.mark.django_db 
@pytest.mark.parametrize(
    'match_status, expected_status, expected_count', 
    [
        ('LIVE', 400, 0),
        ('FINISHED', 400, 0),
    ]
)
def test_cannot_vote_on_finished_or_live_matches(
    client, tournament, home_team, away_team, expected_count,
    django_user_model, match_status, expected_status
):
    match = create_match(2, tournament, home_team, away_team, 2, 2, matchday=1, status=match_status, date="2026-12-21")

    user = django_user_model.objects.create_user(username='artem', password='12345')

    client.force_authenticate(user=user)
    response = client.post(f'/matches/{match.external_id}/vote', data={'choice': '1'}, format='json')

    assert response.status_code == expected_status
    assert MatchResultVote.objects.count() == expected_count

@pytest.mark.django_db
def test_match_vote_on_valid_status_codes(client, tournament, home_team, away_team):
    match = create_match(2, tournament, home_team, away_team, 2, 2, matchday=1, status='FINISHED', date="2026-12-24")

    response = client.post(f"/matches/{match.external_id}/vote")
    assert response.status_code == 401
    
    response = client.get(f"/matches/{match.external_id}/vote")
    assert response.data['user_choice'] == None

    response = client.post(f"/matches/1/vote")
    assert response.status_code == 401

    assert not MatchResultVote.objects.filter(match_id=match.external_id).exists()


@pytest.mark.django_db
@pytest.mark.parametrize('team_lookup', ['abc', '999'])
def test_get_team_returns_404_when_team_does_not_exist(client, team_lookup):
    response = client.get(f'/teams/{team_lookup}/')

    assert response.status_code == 404


@pytest.mark.django_db
def test_get_team_returns_existing_team(client, team):
    response = client.get('/teams/10/')

    assert response.status_code == 200
    assert response.data['external_id'] == 10
    assert response.data['name'] == 'Dynamo Kyiv'
