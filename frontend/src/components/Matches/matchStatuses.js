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
