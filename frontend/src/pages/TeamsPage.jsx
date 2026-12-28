import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getTeamsByLeague, getTournaments } from "../services/footballApi";
import { sidebarLinks } from "../components/SidePanel/sidePanelLinks";
import ClubCard from "../components/Clubs/ClubCard";
import Skeleton from "../components/Skeleton/Skeleton";
import "./TeamsPage.css";

// Only leagues from the side menu are shown, with the same order and Ukrainian names
const MENU_LEAGUES = sidebarLinks.filter((link) => link.code);

const getMenuPosition = (tournament) =>
    MENU_LEAGUES.findIndex((link) => link.code === tournament.code);

// "Іспанія | Ла Ліга" -> "Ла Ліга"
const getLeagueName = (tournament) =>
    MENU_LEAGUES[getMenuPosition(tournament)].labelKey.split("|").pop().trim();

const TeamsPage = () => {
    // The league lives in the address (?league=PL), so refresh and the Back button work
    const [searchParams, setSearchParams] = useSearchParams();
    const [tournaments, setTournaments] = useState(null);
    const [isTournamentsFailed, setIsTournamentsFailed] = useState(false);
    // Loaded leagues: { PL: [...], CL: [...] }. A second click makes no new request
    const [teamsByLeague, setTeamsByLeague] = useState({});
    const [failedLeague, setFailedLeague] = useState(null);
    const [search, setSearch] = useState("");
    // Changing this number runs the requests again
    const [attempt, setAttempt] = useState(0);

    const leagueFromUrl = searchParams.get("league");
    const activeLeague =
        tournaments?.find((tournament) => tournament.code === leagueFromUrl) ?? tournaments?.[0];
    const activeCode = activeLeague?.code;
    const teams = teamsByLeague[activeCode];
    const isLeagueLoaded = Boolean(teams);

    useEffect(() => {
        getTournaments()
            .then((data) => {
                const leagues = data
                    .filter((tournament) => getMenuPosition(tournament) !== -1)
                    .sort((a, b) => getMenuPosition(a) - getMenuPosition(b));
                setTournaments(leagues);
            })
            .catch(() => setIsTournamentsFailed(true));
    }, [attempt]);

    useEffect(() => {
        if (!activeCode || isLeagueLoaded) return;

        getTeamsByLeague(activeCode)
            .then((data) => {
                const sorted = [...data].sort((a, b) => a.name.localeCompare(b.name));
                setTeamsByLeague((previous) => ({ ...previous, [activeCode]: sorted }));
            })
            .catch(() => setFailedLeague(activeCode));
    }, [activeCode, isLeagueLoaded, attempt]);

    const selectLeague = (code) => {
        setSearch("");
        setFailedLeague(null);
        setSearchParams({ league: code });
    };

    const retry = () => {
        setIsTournamentsFailed(false);
        setFailedLeague(null);
        setAttempt(attempt + 1);
    };

    const isFailed = isTournamentsFailed || (!teams && activeCode && failedLeague === activeCode);
    const isEmpty = tournaments?.length === 0;
    const isLoading = !isFailed && !isEmpty && !teams;

    const query = search.trim().toLowerCase();
    const visibleTeams = (teams ?? []).filter((team) =>
        [team.name, team.short_name, team.tla].some((value) => value?.toLowerCase().includes(query))
    );

    return (
        <div className="teams-page">
            <h1 className="teams-page__title">Клуби</h1>

            {tournaments?.length > 0 && (
                <div className="teams-page__leagues" role="group" aria-label="Ліга">
                    {tournaments.map((tournament) => (
                        <button
                            key={tournament.code}
                            type="button"
                            className="teams-page__league"
                            aria-pressed={tournament.code === activeCode}
                            onClick={() => selectLeague(tournament.code)}
                        >
                            {getLeagueName(tournament)}
                        </button>
                    ))}
                </div>
            )}

            {isFailed && (
                <div className="teams-page__message" role="alert">
                    <p>Не вдалося завантажити клуби.</p>
                    <button type="button" className="btn btn--primary" onClick={retry}>
                        Спробувати ще раз
                    </button>
                </div>
            )}

            {isEmpty && <p className="teams-page__message">Ліг поки немає.</p>}

            {isLoading && <Skeleton rows={4} height={140} />}

            {teams?.length === 0 && (
                <p className="teams-page__message">Клубів цієї ліги поки немає.</p>
            )}

            {teams?.length > 0 && (
                <div className="fade-in" key={activeCode}>
                    <div className="teams-page__toolbar">
                        <input
                            type="search"
                            className="teams-page__search"
                            placeholder="Знайти клуб"
                            aria-label="Знайти клуб у цій лізі"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                        <Link to={`/tournament/${activeCode}`} className="btn btn--secondary">
                            Турнірна таблиця
                        </Link>
                    </div>

                    {visibleTeams.length > 0 ? (
                        <ul className="teams-page__grid">
                            {visibleTeams.map((team) => (
                                <li key={team.external_id}>
                                    <ClubCard team={team} />
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="teams-page__message">
                            У цій лізі немає клубу «{search.trim()}».
                        </p>
                    )}
                </div>
            )}
        </div>
    );
};

export default TeamsPage;
