import { Link } from "react-router-dom";
import NewsImage from "./NewsImage";
import { formatNewsDate } from "../../utils/dates";
import "./NewsCard.css";

const NewsCard = ({ news }) => {
    return (
        <Link to={`/news/${news.id}`} className="news-card">
            <div className="news-card__image">
                <NewsImage src={news.image} loading="lazy" />
            </div>

            <div className="news-card__body">
                <time className="news-card__time" dateTime={news.published_at}>
                    {formatNewsDate(news.published_at)}
                </time>
                <h2 className="news-card__title">{news.title}</h2>
            </div>
        </Link>
    );
};

export default NewsCard;
