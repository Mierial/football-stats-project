import { useState } from "react";
import { Shield } from "lucide-react";
import { Link } from "react-router-dom";
import "./ClubCard.css";

const ClubCard = ({ team }) => {
    const [isImageBroken, setIsImageBroken] = useState(false);

    return (
        <Link to={`/team/${team.external_id}`} className="club-card">
            {team.image && !isImageBroken ? (
                <img
                    className="club-card__logo"
                    src={team.image}
                    alt=""
                    loading="lazy"
                    onError={() => setIsImageBroken(true)}
                />
            ) : (
                <Shield className="club-card__logo club-card__logo--empty" aria-hidden="true" />
            )}
            <span className="club-card__name">{team.name}</span>
        </Link>
    );
};

export default ClubCard;
