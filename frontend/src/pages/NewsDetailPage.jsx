import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { getNewsById } from "../services/footballApi";
import { formatNewsDate } from "../utils/dates";
import NewsImage from "../components/News/NewsImage";
import Skeleton from "../components/Skeleton/Skeleton";
import "./NewsDetailPage.css";

const NewsDetailPage = () => {
    const { newsId } = useParams();

    const [news, setNews] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    // null, "notFound" or "failed"
    const [error, setError] = useState(null);
    // Changing this number runs the effect again
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let isActive = true;
        setIsLoading(true);
        setError(null);

        getNewsById(newsId)
            .then((data) => {
                if (isActive) setNews(data);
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
    }, [newsId, attempt]);

    return (
        <div className="news-detail">
            <Link to="/news" className="btn btn--secondary news-detail__back">
                <ArrowLeft size={18} aria-hidden="true" />
                Усі новини
            </Link>

            {isLoading && <Skeleton rows={3} height={120} />}

            {!isLoading && error === "notFound" && (
                <p className="news-detail__message">Новину не знайдено.</p>
            )}

            {!isLoading && error === "failed" && (
                <div className="news-detail__message" role="alert">
                    <p>Не вдалося завантажити новину.</p>
                    <button type="button" className="btn btn--primary" onClick={() => setAttempt(attempt + 1)}>
                        Спробувати ще раз
                    </button>
                </div>
            )}

            {!isLoading && !error && (
                <article className="news-detail__article fade-in">
                    <h1 className="news-detail__title">{news.title}</h1>
                    <time className="news-detail__date" dateTime={news.published_at}>
                        {formatNewsDate(news.published_at)}
                    </time>

                    <div className="news-detail__image">
                        <NewsImage src={news.image} />
                    </div>

                    {news.description && <p className="news-detail__description">{news.description}</p>}

                    <a className="btn btn--primary" href={news.link} target="_blank" rel="noopener noreferrer">
                        Читати на football.ua
                        <ExternalLink size={18} aria-hidden="true" />
                    </a>
                </article>
            )}
        </div>
    );
};

export default NewsDetailPage;
