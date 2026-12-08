import { useState, useEffect } from "react";
import Match from "./Match";
import "./Matches.css";

const STATUS_TABS = [
    { value: "ALL", label: "Всі", statuses: null },
    { value: "LIVE", label: "Лайв", statuses: ["IN_PLAY", "PAUSED"] },
    { value: "FINISHED", label: "Завершені", statuses: ["FINISHED", "AWARDED"] },
    { value: "SCHEDULED", label: "Заплановані", statuses: ["TIMED", "SCHEDULED"] },
];

const dayKey = (dateString) => (dateString ? new Date(dateString).toDateString() : "unknown");

const dayTitle = (dateString) => {
    if (!dateString) return "Дата невідома";
    const text = new Date(dateString).toLocaleDateString("uk-UA", {
        weekday: "long",
        day: "numeric",
        month: "long",
    });
    return text.charAt(0).toUpperCase() + text.slice(1);
};

const groupByDay = (matches) => {
    const groups = [];
    const byKey = {};
    [...matches]
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .forEach((match) => {
            const key = dayKey(match.date);
            if (!byKey[key]) {
                byKey[key] = { key, title: dayTitle(match.date), matches: [] };
                groups.push(byKey[key]);
            }
            byKey[key].matches.push(match);
        });
    return groups;
};

const LIVE_STATUSES = ["IN_PLAY", "PAUSED"];

const Matches = ({ matches = [], defaultTab = "ALL" }) => {
    const [activeTab, setActiveTab] = useState(defaultTab);
    const [now, setNow] = useState(Date.now());

    // Поки є матчі в лайві, раз на 30 секунд оновлюємо час, щоб хвилина йшла.
    const hasLive = matches.some((m) => LIVE_STATUSES.includes(m.status));
    useEffect(() => {
        if (!hasLive) return;
        const timer = setInterval(() => setNow(Date.now()), 30000);
        return () => clearInterval(timer);
    }, [hasLive]);

    const filterBy = (statuses) =>
        statuses ? matches.filter((m) => statuses.includes(m.status)) : matches;

    const { statuses } = STATUS_TABS.find((tab) => tab.value === activeTab);
    const groups = groupByDay(filterBy(statuses));

    return (
        <section className="fixtures">
            <div className="fixtures__tabs" role="tablist" aria-label="Статус матчів">
                {STATUS_TABS.map(({ value, label, statuses: tabStatuses }) => {
                    const count = filterBy(tabStatuses).length;
                    return (
                        <button
                            key={value}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === value}
                            className={`fixtures__tab ${activeTab === value ? "is-active" : ""}`}
                            onClick={() => setActiveTab(value)}
                        >
                            {value === "LIVE" && count > 0 && <span className="fixtures__live-dot" />}
                            {label}
                            <span className="fixtures__count">{count}</span>
                        </button>
                    );
                })}
            </div>

            {groups.length ? (
                groups.map((group) => (
                    <div className="fixtures__day" key={group.key}>
                        <h3 className="fixtures__day-title">{group.title}</h3>
                        <div className="fixtures__list">
                            {group.matches.map((match) => (
                                <Match match={match} now={now} key={match.id} />
                            ))}
                        </div>
                    </div>
                ))
            ) : (
                <p className="fixtures__empty">У цій вкладці матчів немає.</p>
            )}
        </section>
    );
};

export default Matches;
