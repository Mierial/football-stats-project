import { useRef } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, formatDayLabel, isSameDay, parseApiDate, toApiDate } from "../../utils/dates";
import "./DateSwitcher.css";

const DateSwitcher = ({ selectedDate, onDateChange }) => {
    const calendarInputRef = useRef(null);
    const today = new Date();
    const isTodaySelected = isSameDay(selectedDate, today);

    const showPreviousDay = () => onDateChange(addDays(selectedDate, -1));
    const showNextDay = () => onDateChange(addDays(selectedDate, 1));
    const showToday = () => onDateChange(today);


    const openCalendar = () => {
        const calendarInput = calendarInputRef.current;
        if (!calendarInput) return;

        if (typeof calendarInput.showPicker === "function") {
            calendarInput.showPicker();
        } else {
            calendarInput.focus();
        }
    };

    const handleCalendarChange = (event) => {
        const pickedDate = parseApiDate(event.target.value);
        if (pickedDate) onDateChange(pickedDate);
    };

    return (
        <div className="date-switcher">
            <button
                type="button"
                className="date-switcher__arrow"
                onClick={showPreviousDay}
                aria-label="Попередній день"
            >
                <ChevronLeft size={18} aria-hidden="true" />
            </button>

            <div className="date-switcher__current-wrapper">
                <button type="button" className="date-switcher__current" onClick={openCalendar}>
                    <CalendarDays size={16} aria-hidden="true" />
                    <span>{formatDayLabel(selectedDate, today)}</span>
                </button>

                <input
                    ref={calendarInputRef}
                    type="date"
                    className="date-switcher__calendar-input"
                    value={toApiDate(selectedDate)}
                    onChange={handleCalendarChange}
                    tabIndex={-1}
                    aria-hidden="true"
                />
            </div>

            <button
                type="button"
                className="date-switcher__arrow"
                onClick={showNextDay}
                aria-label="Наступний день"
            >
                <ChevronRight size={18} aria-hidden="true" />
            </button>

            {!isTodaySelected && (
                <button type="button" className="date-switcher__today" onClick={showToday}>
                    Сьогодні
                </button>
            )}
        </div>
    );
};

export default DateSwitcher;
