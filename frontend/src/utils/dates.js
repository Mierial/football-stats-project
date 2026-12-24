
export const toApiDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

// "YYYY-MM-DD" -> Date, or null if the string is not a real date.
export const parseApiDate = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? "")) return null;

    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);

    // new Date(2026, 1, 31) silently becomes March 3, so compare back.
    return toApiDate(date) === value ? date : null;
};

export const addDays = (date, days) => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
};

export const isSameDay = (firstDate, secondDate) => toApiDate(firstDate) === toApiDate(secondDate);

// "Сьогодні" / "Вчора" / "Завтра", otherwise "пт, 12 грудня".
export const formatDayLabel = (date, today = new Date()) => {
    if (isSameDay(date, today)) return "Сьогодні";
    if (isSameDay(date, addDays(today, -1))) return "Вчора";
    if (isSameDay(date, addDays(today, 1))) return "Завтра";

    return date.toLocaleDateString("uk-UA", {
        weekday: "short",
        day: "numeric",
        month: "long",
    });
};

// "2026-12-24T12:30:00Z" -> "14:30" in the user's time zone
export const formatTime = (value) =>
    new Date(value).toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" });

// "2026-12-24T10:04:05Z" -> "14:30" today, "Вчора, 14:30", otherwise "22 грудня, 14:30".
// The browser converts UTC to the user's time zone by itself.
export const formatNewsDate = (value, now = new Date()) => {
    const date = new Date(value);
    const time = formatTime(value);

    if (isSameDay(date, now)) return time;
    if (isSameDay(date, addDays(now, -1))) return `Вчора, ${time}`;

    const day = date.toLocaleDateString("uk-UA", { day: "numeric", month: "long" });
    return `${day}, ${time}`;
};
