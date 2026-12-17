import { useState, useEffect } from "react";
import { getTeamMatches } from "../../services/footballApi";
import Matches from "./Matches";
import "./Matches.css";
import Skeleton from '../Skeleton/Skeleton'

const TeamMatches = ({ teamId }) => {
    const [matches, setMatches] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!teamId) {
            setIsLoading(false);
            return;
        }

        let isActive = true;
        setIsLoading(true);
        setError(null);

        getTeamMatches(teamId)
            .then((data) => isActive && setMatches(data))
            .catch(() => isActive && setError("Не вдалося завантажити матчі команди. Спробуйте оновити сторінку."))
            .finally(() => isActive && setIsLoading(false));

        return () => {
            isActive = false;
        };
    }, [teamId]);

    if (isLoading) return <Skeleton rows={6} height={56} />;
    if (error) return <p className="fixtures__empty fixtures__empty--error">{error}</p>;

    return (
        <div className="fixtures-page">
            <Matches matches={matches} defaultTab="FINISHED" />
        </div>
    );
};

export default TeamMatches;
