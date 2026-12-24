import { Link } from "react-router-dom";
import NewsImage from "./NewsImage";
import { formatNewsDate } from "../../utils/dates";
import "./NewsLead.css";

// The newest story, shown large at the top of the page
const NewsLead = ({ news }) => {
    return (
        <Link to={`/news/${news.id}`} className="news-lead">
            <div className="news-lead__image">
                <NewsImage src={news.image} />
            </div>

            <div className="news-lead__body">
                <time className="news-lead__time" dateTime={news.published_at}>
                    {formatNewsDate(news.published_at)}
                </time>
                <h2 className="news-lead__title">{news.title}</h2>
                {news.description && <p className="news-lead__description">{news.description}</p>}
            </div>
        </Link>
    );
};

export default NewsLead;
