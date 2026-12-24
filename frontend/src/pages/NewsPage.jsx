import { useEffect, useState } from "react";
import { getNews } from "../services/footballApi";
import NewsList from "../components/News/NewsList";
import Skeleton from "../components/Skeleton/Skeleton";
import "./NewsPage.css";

const NewsPage = () => {
    const [news, setNews] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);
    // Changing this number runs the effect again
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let isActive = true;
        setIsLoading(true);
        setHasError(false);

        getNews()
            .then((data) => {
                if (isActive) setNews(data);
            })
            .catch(() => {
                if (isActive) setHasError(true);
            })
            .finally(() => {
                if (isActive) setIsLoading(false);
            });

        return () => {
            isActive = false;
        };
    }, [attempt]);

    return (
        <div className="news-page">
            <h1 className="news-page__title">Новини</h1>

            {isLoading && <Skeleton rows={4} height={160} />}

            {!isLoading && hasError && (
                <div className="news-page__message" role="alert">
                    <p>Не вдалося завантажити новини.</p>
                    <button type="button" className="btn btn--primary" onClick={() => setAttempt(attempt + 1)}>
                        Спробувати ще раз
                    </button>
                </div>
            )}

            {!isLoading && !hasError && news.length === 0 && (
                <p className="news-page__message">Новин поки немає.</p>
            )}

            {!isLoading && !hasError && news.length > 0 && (
                <div className="news-page__content fade-in">
                    <NewsList news={news} />
                </div>
            )}
        </div>
    );
};

export default NewsPage;
