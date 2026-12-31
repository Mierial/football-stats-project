import { useEffect, useState } from "react";

const two = (number) => String(number).padStart(2, "0");

const getMessage = (now) => {
    // January: the holiday has already come
    if (now.getMonth() === 0) return `З Новим ${now.getFullYear()} роком!`;

    const newYear = new Date(now.getFullYear() + 1, 0, 1);
    const seconds = Math.floor((newYear - now) / 1000);
    const days = Math.floor(seconds / 86400);
    const time = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
    return `До Нового року ${days > 0 ? `${days} дн. ` : ""}${time.map(two).join(":")}`;
};

const Garland = () => {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const timerId = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(timerId);
    }, []);

    return (
        <div className="garland">
            <div className="garland__lights" aria-hidden="true">
                <div className="garland__bulbs garland__bulbs--odd" />
                <div className="garland__bulbs garland__bulbs--even" />
            </div>
            <p className="garland__text">{getMessage(now)}</p>
        </div>
    );
};

export default Garland;
