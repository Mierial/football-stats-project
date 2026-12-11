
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
