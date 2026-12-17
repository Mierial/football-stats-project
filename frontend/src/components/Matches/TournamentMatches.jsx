import { useState, useEffect } from "react";
import { getLeagueMatchesByMatchday } from "../../services/footballApi";
import Matches from "./Matches";
import "./Matches.css";
import Skeleton from '../Skeleton/Skeleton'

const VISIBLE_AROUND = 4;

const TournamentMatches = ({ tournamentCode, currentMatchday }) => {
    const [matchday, setMatchday] = useState(currentMatchday || 1);
    const [matches, setMatches] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let isActive = true;
        setIsLoading(true);
        setError(null);

        getLeagueMatchesByMatchday(tournamentCode, matchday)
            .then((data) => isActive && setMatches(data))
            .catch(() => isActive && setError("Не вдалося завантажити матчі. Спробуйте оновити сторінку."))
            .finally(() => isActive && setIsLoading(false));

        return () => {
            isActive = false;
        };
    }, [tournamentCode, matchday]);

    const first = Math.max(1, matchday - VISIBLE_AROUND);
    const rounds = Array.from({ length: VISIBLE_AROUND * 2 + 1 }, (_, i) => first + i);

    return (
        <div className="fixtures-page">
            <nav className="rounds" aria-label="Вибір туру">
                <span className="rounds__label">Тур</span>
                <button
                    type="button"
                    className="rounds__arrow"
                    onClick={() => setMatchday((day) => day - 1)}
                    disabled={matchday <= 1}
                    aria-label="Попередній тур"
                >
                    ‹
                </button>
                <div className="rounds__list">
                    {rounds.map((round) => (
                        <button
                            key={round}
                            type="button"
                            className={`rounds__item ${round === matchday ? "is-active" : ""} ${round === currentMatchday ? "is-current" : ""}`}
                            onClick={() => setMatchday(round)}
                            aria-current={round === matchday ? "true" : undefined}
                            title={round === currentMatchday ? "Поточний тур" : undefined}
                        >
                            {round}
                        </button>
                    ))}
                </div>
                <button
                    type="button"
                    className="rounds__arrow"
                    onClick={() => setMatchday((day) => day + 1)}
                    aria-label="Наступний тур"
                >
                    ›
                </button>
            </nav>

            {isLoading && <Skeleton rows={6} height={56} />}
            {!isLoading && error && <p className="fixtures__empty fixtures__empty--error">{error}</p>}
            {!isLoading && !error && <Matches matches={matches} />}
        </div>
    );
};

export default TournamentMatches;
