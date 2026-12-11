import { useId } from "react";
import { ChevronDown } from "lucide-react";
import Match from "./Match";

const LeagueGroup = ({ tournament, matches, isCollapsed, onToggle }) => {
    const matchListId = useId();
    const countryName = tournament.country?.name;

    return (
        <section className={`league-group ${isCollapsed ? "is-collapsed" : ""}`}>
            <button
                type="button"
                className="league-group__header"
                onClick={onToggle}
                aria-expanded={!isCollapsed}
                aria-controls={matchListId}
            >
                {tournament.image && (
                    <img className="league-group__logo" src={tournament.image} alt="" loading="lazy" />
                )}

                <span className="league-group__titles">
                    {countryName && <span className="league-group__country">{countryName}</span>}
                    <span className="league-group__name">{tournament.name}</span>
                </span>

                <span className="league-group__count">{matches.length}</span>
                <ChevronDown className="league-group__chevron" size={18} aria-hidden="true" />
            </button>

            {!isCollapsed && (
                <div className="league-group__matches" id={matchListId}>
                    {matches.map((match) => (
                        <Match match={match} key={match.id} />
                    ))}
                </div>
            )}
        </section>
    );
};

export default LeagueGroup;
