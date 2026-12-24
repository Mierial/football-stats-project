import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import "./NewsPagination.css";

const scrollToTop = () => window.scrollTo(0, 0);

// The backend sends next / previous = null when there is no such page
const NewsPagination = ({ page, hasPrevious, hasNext }) => {
    if (!hasPrevious && !hasNext) return null;

    return (
        <nav className="news-pagination" aria-label="Сторінки новин">
            {hasPrevious && (
                <Link
                    to={`/news?page=${page - 1}`}
                    className="btn btn--secondary news-pagination__previous"
                    onClick={scrollToTop}
                >
                    <ArrowLeft size={18} aria-hidden="true" />
                    Новіші
                </Link>
            )}

            <span className="news-pagination__current">Сторінка {page}</span>

            {hasNext && (
                <Link
                    to={`/news?page=${page + 1}`}
                    className="btn btn--secondary news-pagination__next"
                    onClick={scrollToTop}
                >
                    Старіші
                    <ArrowRight size={18} aria-hidden="true" />
                </Link>
            )}
        </nav>
    );
};

export default NewsPagination;
