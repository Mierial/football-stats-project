import { useState } from "react";
import { Newspaper } from "lucide-react";
import "./NewsImage.css";

const NewsImage = ({ src, loading = "eager" }) => {
    // Remember which address failed, so a new src gets its own attempt
    const [failedSrc, setFailedSrc] = useState(null);
    const canShowImage = src && src !== failedSrc;

    return (
        <div className="news-image">
            {canShowImage ? (
                <img
                    className="news-image__img"
                    src={src}
                    alt=""
                    loading={loading}
                    onError={() => setFailedSrc(src)}
                />
            ) : (
                <Newspaper className="news-image__icon" aria-hidden="true" />
            )}
        </div>
    );
};

export default NewsImage;
