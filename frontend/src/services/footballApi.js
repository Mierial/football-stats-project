import { authFetch } from "./authFetch";
const BASE_URL = import.meta.env.VITE_API_URL

const request = async (endpoint) => {
    try {
        const response = await fetch(`${BASE_URL}${endpoint}`);

        if (!response.ok) {
            const error = new Error('Помилка сервера або проблема з CORS!');
            error.status = response.status;
            throw error;
        }
        const data = await response.json();

        return data;

    } catch (error) {
        console.error("❌ Помилка в api.js:", error);
        throw error;
    }
}

export const getLeagueTable = (leagueCode) => {
    return request(`/tables/?group__tournament__code=${leagueCode}`);
};

export const getTournaments = () => {
    return request('/tournaments/');
};

export const getTeamsByLeague = (leagueCode) => {
    return request(`/teams/?league_code=${leagueCode}`);
};

export const getTeamDetails = (teamId) => {
    return request(`/teams/${teamId}/`);
};

export const getLeagueMatchesByMatchday = (leagueCode, matchday) => {
    return request(`/matches/?tournament__code=${leagueCode}&matchday=${matchday}`)
}

export const getMatchById = (matchId) => {
    return request(`/matches/${matchId}`)
}

export const getTeamMatches = (teamId) => {
    return request(`/matches/?team=${teamId}`)
}

export const getPlayersStatsByTeam = (teamId) => {
    return request(`player_stats/team=${teamId}`)
}

export const getPlayersStatsByTournament = (tournamentCode, filter) => {
    return request(`/player_stats/?tournament__code=${tournamentCode}&ordering=${filter}`)
}
export const getTeamOverview = (teamId) => {
    return request(`/teams/${teamId}/overview`)
}

export const getTournamentStats = (tournamentId) => {
    return request(`/tournaments/${tournamentId}/stats`)
}

// Returns { count, next, previous, results }
export const getNews = (page = 1) => {
    return request(`/news/?page=${page}`)
}

export const getNewsById = (newsId) => {
    return request(`/news/${newsId}/`)
}

// date: string from the URL as is, or null (then the backend uses today)
export const getHomePage = (date) => {
    return request(date ? `/home/?date=${date}` : '/home/')
}

export const getTeamStats = (teamId, tournamentCode) => {
    return request(`/teams/${teamId}/stats/?tournament_code=${tournamentCode}`)
}

export const getMatchVotes = async (matchId) => {
    const response = await authFetch(`/matches/${matchId}/vote`)
    if (!response.ok) {
        throw new Error(`Помилка сервера: ${response.status}`)
    }
    return response.json()
}

export const sendMatchVote = async (matchId, choice) => {
    const response = await authFetch(`/matches/${matchId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ choice }),
    })
    const data = await response.json().catch(() => ({}))
    return { ok: response.ok, status: response.status, data }
}
