import { Link } from "react-router-dom";
import { getStatus } from "./matchStatuses";

const TeamLine = ({ team, goals, showScore, isWinner, isLoser }) => (
    <div className={`fixture__team ${isWinner ? "fixture__team--winner" : ""} ${isLoser ? "fixture__team--loser" : ""}`}>
        <img className="fixture__logo" src={team?.logo} alt="" loading="lazy" />
        <span className="fixture__name">{team?.name}</span>
        {showScore && <span className="fixture__goals">{goals ?? 0}</span>}
    </div>
);

const Match = ({ match }) => {
    const status = getStatus(match);
    const showScore = status.kind === "live" || status.kind === "finished";
    const finished = status.kind === "finished";
    const homeWon = finished && match.home_goals > match.away_goals;
    const awayWon = finished && match.away_goals > match.home_goals;

    return (
        <Link className={`fixture fixture--${status.kind}`} to={`/matches/${match.external_id}`}>
            <span className="fixture__status">
                {status.kind === "live" && <span className="fixture__live-label">Live</span>}
                {status.text}
            </span>
            <div className="fixture__teams">
                <TeamLine
                    team={match.home_team}
                    goals={match.home_goals}
                    showScore={showScore}
                    isWinner={homeWon}
                    isLoser={awayWon}
                />
                <TeamLine
                    team={match.away_team}
                    goals={match.away_goals}
                    showScore={showScore}
                    isWinner={awayWon}
                    isLoser={homeWon}
                />
            </div>
        </Link>
    );
};

export default Match;
