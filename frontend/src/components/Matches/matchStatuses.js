export const LIVE_STATUSES = ["IN_PLAY", "PAUSED"];
export const FINISHED_STATUSES = ["FINISHED", "AWARDED"];
export const SCHEDULED_STATUSES = ["TIMED", "SCHEDULED"];

export const STATUS_TABS = [
    { value: "ALL", label: "Всі", statuses: null },
    { value: "LIVE", label: "Лайв", statuses: LIVE_STATUSES },
    { value: "FINISHED", label: "Завершені", statuses: FINISHED_STATUSES },
    { value: "SCHEDULED", label: "Заплановані", statuses: SCHEDULED_STATUSES },
];

export const filterMatchesByStatus = (matches, statuses) =>
    statuses ? matches.filter((match) => statuses.includes(match.status)) : matches;

const formatTime = (dateString) =>
    dateString
        ? new Date(dateString).toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" })
        : "—";
export const getStatus = (match) => {
    if (match.status === "PAUSED") return { text: "Перерва", kind: "live" };
    if (LIVE_STATUSES.includes(match.status)) {
        // Minute only if the API sent it; otherwise just the "Live" badge, no guessing
        return { text: match.current_minute ? `${match.current_minute}′` : "", kind: "live" };
    }
    if (FINISHED_STATUSES.includes(match.status)) return { text: "Кінець", kind: "finished" };
    if (match.status === "POSTPONED") return { text: "Перенесено", kind: "off" };
    if (match.status === "CANCELLED") return { text: "Скасовано", kind: "off" };
    return { text: formatTime(match.date), kind: "scheduled" };
};
