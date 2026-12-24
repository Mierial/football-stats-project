import { Link } from "react-router-dom";
import NewsImage from "./NewsImage";
import { formatTime } from "../../utils/dates";
import "./NewsRow.css";

// One line of the feed. The day is in the group heading, so only the time is shown here.
const NewsRow = ({ news }) => {
    return (
        <Link to={`/news/${news.id}`} className="news-row">
            <time className="news-row__time" dateTime={news.published_at}>
                {formatTime(news.published_at)}
            </time>

            <div className="news-row__text">
                <h3 className="news-row__title">{news.title}</h3>
                {news.description && <p className="news-row__description">{news.description}</p>}
            </div>

            <div className="news-row__image">
                <NewsImage src={news.image} loading="lazy" />
            </div>
        </Link>
    );
};

export default NewsRow;
