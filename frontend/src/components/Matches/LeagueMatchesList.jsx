import { useState } from "react";
import LeagueGroup from "./LeagueGroup";
import { STATUS_TABS, filterMatchesByStatus } from "./matchStatuses";
import "./LeagueMatchesList.css";

// newestFirst = true for finished matches: the latest result should be on top
const sortMatchesByDate = (matches, newestFirst) =>
    [...matches].sort((a, b) =>
        newestFirst ? new Date(b.date) - new Date(a.date) : new Date(a.date) - new Date(b.date)
    );


const LeagueMatchesList = ({ leagues = [] }) => {
    const [activeTab, setActiveTab] = useState("ALL");
    const [collapsedLeagueCodes, setCollapsedLeagueCodes] = useState(() => new Set());

    const allMatches = leagues.flatMap((league) => league.matches);
    const activeStatuses = STATUS_TABS.find((tab) => tab.value === activeTab).statuses;


    const visibleLeagues = leagues
        .map((league) => ({
            ...league,
            matches: sortMatchesByDate(
                filterMatchesByStatus(league.matches, activeStatuses),
                activeTab === "FINISHED"
            ),
        }))
        .filter((league) => league.matches.length > 0);

    const toggleLeague = (leagueCode) => {
        setCollapsedLeagueCodes((previousCodes) => {
            const nextCodes = new Set(previousCodes);
            if (nextCodes.has(leagueCode)) {
                nextCodes.delete(leagueCode);
            } else {
                nextCodes.add(leagueCode);
            }
            return nextCodes;
        });
    };

    const areAllCollapsed =
        visibleLeagues.length > 0 &&
        visibleLeagues.every((league) => collapsedLeagueCodes.has(league.tournament.code));

    const toggleAllLeagues = () => {
        setCollapsedLeagueCodes(
            areAllCollapsed ? new Set() : new Set(visibleLeagues.map((league) => league.tournament.code))
        );
    };

    if (leagues.length === 0) {
        return <p className="fixtures__empty">У цей день матчів немає.</p>;
    }

    return (
        <section className="fixtures">
            <div className="league-list__toolbar">
                <div className="fixtures__tabs" role="tablist" aria-label="Статус матчів">
                    {STATUS_TABS.map(({ value, label, statuses }) => {
                        const matchCount = filterMatchesByStatus(allMatches, statuses).length;
                        const isActive = activeTab === value;

                        return (
                            <button
                                key={value}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                className={`fixtures__tab ${isActive ? "is-active" : ""}`}
                                onClick={() => setActiveTab(value)}
                            >
                                {value === "LIVE" && matchCount > 0 && <span className="fixtures__live-dot" />}
                                {label}
                                <span className="fixtures__count">{matchCount}</span>
                            </button>
                        );
                    })}
                </div>

                {visibleLeagues.length > 1 && (
                    <button type="button" className="league-list__toggle-all" onClick={toggleAllLeagues}>
                        {areAllCollapsed ? "Розгорнути всі" : "Згорнути всі"}
                    </button>
                )}
            </div>

            {visibleLeagues.length > 0 ? (
                <div className="league-list">
                    {visibleLeagues.map(({ tournament, matches }) => (
                        <LeagueGroup
                            key={tournament.code}
                            tournament={tournament}
                            matches={matches}
                            isCollapsed={collapsedLeagueCodes.has(tournament.code)}
                            onToggle={() => toggleLeague(tournament.code)}
                        />
                    ))}
                </div>
            ) : (
                <p className="fixtures__empty">У цій вкладці матчів немає.</p>
            )}
        </section>
    );
};

export default LeagueMatchesList;
