import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getNews } from "../services/footballApi";
import NewsList from "../components/News/NewsList";
import NewsPagination from "../components/News/NewsPagination";
import Skeleton from "../components/Skeleton/Skeleton";
import "./NewsPage.css";

const NewsPage = () => {
    // The page number lives in the address (?page=2), so refresh and the Back button work
    const [searchParams] = useSearchParams();
    const pageFromUrl = Number(searchParams.get("page"));
    const page = Number.isInteger(pageFromUrl) && pageFromUrl > 0 ? pageFromUrl : 1;

    // { count, next, previous, results }
    const [data, setData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    // null, "notFound" or "failed"
    const [error, setError] = useState(null);
    // Changing this number runs the effect again
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let isActive = true;
        setIsLoading(true);
        setError(null);

        getNews(page)
            .then((response) => {
                if (isActive) setData(response);
            })
            .catch((requestError) => {
                if (isActive) setError(requestError.status === 404 ? "notFound" : "failed");
            })
            .finally(() => {
                if (isActive) setIsLoading(false);
            });

        return () => {
            isActive = false;
        };
    }, [page, attempt]);

    return (
        <div className="news-page">
            <h1 className="news-page__title">Новини</h1>

            {isLoading && <Skeleton rows={4} height={160} />}

            {!isLoading && error === "failed" && (
                <div className="news-page__message" role="alert">
                    <p>Не вдалося завантажити новини.</p>
                    <button type="button" className="btn btn--primary" onClick={() => setAttempt(attempt + 1)}>
                        Спробувати ще раз
                    </button>
                </div>
            )}

            {!isLoading && error === "notFound" && (
                <div className="news-page__message">
                    <p>Такої сторінки новин немає.</p>
                    <Link to="/news" className="btn btn--secondary">
                        До останніх новин
                    </Link>
                </div>
            )}

            {!isLoading && !error && data.results.length === 0 && (
                <p className="news-page__message">Новин поки немає.</p>
            )}

            {!isLoading && !error && data.results.length > 0 && (
                <div className="news-page__content fade-in">
                    <NewsList news={data.results} showLead={page === 1} />
                    <NewsPagination
                        page={page}
                        hasPrevious={data.previous !== null}
                        hasNext={data.next !== null}
                    />
                </div>
            )}
        </div>
    );
};

export default NewsPage;
