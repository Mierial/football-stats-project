import { useState, useEffect } from "react";
import { getHomePage } from "../services/footballApi";
import MatchList from "../components/Matches/MatchList";
import MatchStatusFilter from "../components/Matches/MatchStatusFilter";
import { filterMatchesByStatus } from "../components/Matches/matchFilters";
import "./HomePage.css";

const HomePage = () => {
    const [matches, setMatches] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [status, setStatus] = useState("ALL");
    const [dayOfMatch, setDayOfMatch] = useState("today");

    useEffect(() => {
        let isActive = true;

        getHomePage()
            .then((data) => isActive && setMatches(data.matches ?? {}))
            .catch(() => isActive && setError("Не вдалося завантажити матчі"))
            .finally(() => isActive && setIsLoading(false));

        return () => {
            isActive = false;
        };
    }, []);

    if (isLoading) return <div className="loading">Завантаження...</div>;
    if (error) return <div className="loading">{error}</div>;

    const dayMatches = matches[dayOfMatch] ?? [];

    return (
        <div className="home-page__container">
            <MatchStatusFilter value={status} onChange={setStatus} />
            <MatchList matches={filterMatchesByStatus(dayMatches, status)} />
        </div>
    );
};

export default HomePage;
