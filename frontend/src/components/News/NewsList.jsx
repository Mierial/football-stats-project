import NewsLead from "./NewsLead";
import NewsCard from "./NewsCard";
import NewsRow from "./NewsRow";
import { formatDayLabel } from "../../utils/dates";
import "./NewsList.css";

// [news, news, ...] -> [{ label: "Сьогодні", items: [...] }, { label: "Вчора", items: [...] }]
// The backend already sorts by date, so news of one day always go one after another.
const groupByDay = (news) => {
    const groups = [];

    news.forEach((item) => {
        const label = formatDayLabel(new Date(item.published_at));
        const lastGroup = groups[groups.length - 1];

        if (lastGroup && lastGroup.label === label) {
            lastGroup.items.push(item);
        } else {
            groups.push({ label, items: [item] });
        }
    });

    return groups;
};

// showLead: the big story and three cards make sense only on the first page
const NewsList = ({ news, showLead }) => {
    const leadNews = showLead ? news[0] : null;
    const topNews = showLead ? news.slice(1, 4) : [];
    const dayGroups = groupByDay(showLead ? news.slice(4) : news);

    return (
        <div className="news-list">
            {leadNews && <NewsLead news={leadNews} />}

            {topNews.length > 0 && (
                <div className="news-list__top">
                    {topNews.map((item) => (
                        <NewsCard key={item.id} news={item} />
                    ))}
                </div>
            )}

            {dayGroups.map((group) => (
                <section key={group.label} className="news-list__day">
                    <h2 className="news-list__day-title">{group.label}</h2>
                    {group.items.map((item) => (
                        <NewsRow key={item.id} news={item} />
                    ))}
                </section>
            ))}
        </div>
    );
};

export default NewsList;
