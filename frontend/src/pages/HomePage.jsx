import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getHomePage } from "../services/footballApi";
import { parseApiDate, toApiDate } from "../utils/dates";
import LeagueMatchesList from "../components/Matches/LeagueMatchesList";
import DateSwitcher from "../components/DateSwitcher/DateSwitcher";
import "./HomePage.css";
import Skeleton from '../components/Skeleton/Skeleton'

const HomePage = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    // Exactly what is in the address bar: "2026-12-11", "abc" or null. Checked by the backend, not here.
    const dateFromUrl = searchParams.get("date");

    const [leagues, setLeagues] = useState([]);
    const [shownDate, setShownDate] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    const changeSelectedDate = (newDate) => {
        setSearchParams({ date: toApiDate(newDate) }, { replace: true });
    };

    useEffect(() => {
        let isActive = true;
        setIsLoading(true);
        setError(null);

        getHomePage(dateFromUrl)
            .then((data) => {
                if (!isActive) return;
                setLeagues(data.leagues ?? []);
                // The backend accepted the date, so now it is safe to turn it into a Date.
                // No date in the URL -> the backend showed today.
                setShownDate(parseApiDate(dateFromUrl) ?? new Date());
            })
            .catch(() => {
                if (isActive) setError("Не вдалося завантажити матчі. Перевірте дату або оновіть сторінку.");
            })
            .finally(() => {
                if (isActive) setIsLoading(false);
            });

        return () => {
            isActive = false;
        };
    }, [dateFromUrl]);

    return (
        <div className="home-page__container fixtures-page">
            {shownDate && <DateSwitcher selectedDate={shownDate} onDateChange={changeSelectedDate} />}

            {isLoading && <Skeleton rows={6} height={56} />}
            {!isLoading && error && <p className="fixtures__empty fixtures__empty--error">{error}</p>}
            {!isLoading && !error && <LeagueMatchesList leagues={leagues} />}
        </div>
    );
};

export default HomePage;
