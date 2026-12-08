import { useState, useEffect } from "react";
import { getHomePage } from "../services/footballApi";
import Matches from "../components/Matches/Matches";
import "./HomePage.css";

const HomePage = () => {
    const [matches, setMatches] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [dayOfMatch] = useState("today");

    useEffect(() => {
        let isActive = true;

        getHomePage()
            .then((data) => isActive && setMatches(data.matches ?? {}))
            .catch(() => isActive && setError("Не вдалося завантажити матчі. Спробуйте оновити сторінку."))
            .finally(() => isActive && setIsLoading(false));

        return () => {
            isActive = false;
        };
    }, []);

    if (isLoading) return <p className="fixtures__empty">Завантаження матчів…</p>;
    if (error) return <p className="fixtures__empty fixtures__empty--error">{error}</p>;

    return (
        <div className="home-page__container fixtures-page">
            <Matches matches={matches[dayOfMatch] ?? []} />
        </div>
    );
};

export default HomePage;
