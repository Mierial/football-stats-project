import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getTeamStats } from '../../services/footballApi'
import Skeleton from '../Skeleton/Skeleton'
import './TeamStats.css'

const formatPercent = (value) => `${Math.round(value)}%`

const formatDiff = (value) => (value > 0 ? `+${value}` : `${value}`)

const formatDate = (isoDate) =>
    new Date(isoDate).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' })

const StatCard = ({ label, value, accent }) => (
    <div className={`team-stats__card ${accent ? 'team-stats__card--accent' : ''}`}>
        <span className="team-stats__label">{label}</span>
        <span className="team-stats__value">{value}</span>
    </div>
)

const ResultsBar = ({ wins, draws, losses }) => {
    const total = wins + draws + losses
    if (total === 0) return null

    return (
        <div className="team-stats__results">
            <div className="team-stats__bar">
                <span className="team-stats__segment team-stats__segment--win" style={{ width: `${(wins / total) * 100}%` }} />
                <span className="team-stats__segment team-stats__segment--draw" style={{ width: `${(draws / total) * 100}%` }} />
                <span className="team-stats__segment team-stats__segment--loss" style={{ width: `${(losses / total) * 100}%` }} />
            </div>
            <ul className="team-stats__legend">
                <li className="team-stats__legend-item"><span className="team-stats__dot team-stats__dot--win" />Перемоги {wins}</li>
                <li className="team-stats__legend-item"><span className="team-stats__dot team-stats__dot--draw" />Нічиї {draws}</li>
                <li className="team-stats__legend-item"><span className="team-stats__dot team-stats__dot--loss" />Поразки {losses}</li>
            </ul>
        </div>
    )
}

const VenueColumn = ({ title, wins, draws, losses, goalsFor, goalsAgainst }) => (
    <div className="team-stats__venue">
        <h4 className="team-stats__venue-title">{title}</h4>
        <div className="team-stats__venue-row">
            <span>В / Н / П</span>
            <strong>{wins} / {draws} / {losses}</strong>
        </div>
        <div className="team-stats__venue-row">
            <span>Голи</span>
            <strong>{goalsFor} : {goalsAgainst}</strong>
        </div>
    </div>
)

const PercentRow = ({ label, count, percent }) => (
    <div className="team-stats__percent">
        <div className="team-stats__percent-head">
            <span>{label}</span>
            <span className="team-stats__percent-value">
                {formatPercent(percent)} <span className="team-stats__percent-count">({count})</span>
            </span>
        </div>
        <div className="team-stats__track">
            <span className="team-stats__fill" style={{ width: `${percent}%` }} />
        </div>
    </div>
)

const RecordCard = ({ title, match, type }) => {
    if (!match) {
        return (
            <div className={`team-stats__record team-stats__record--${type} team-stats__record--empty`}>
                <span className="team-stats__label">{title}</span>
                <span className="team-stats__record-score">—</span>
                <span className="team-stats__record-meta">Немає даних</span>
            </div>
        )
    }

    return (
        <Link to={`/matches/${match.match_id}`} className={`team-stats__record team-stats__record--${type}`}>
            <span className="team-stats__label">{title}</span>
            <div className="team-stats__record-main">
                <img className="team-stats__record-logo" src={match.opponent.logo} alt="" loading="lazy" />
                <span className="team-stats__record-name">{match.opponent.name}</span>
                <span className="team-stats__record-score">{match.goals_for} : {match.goals_against}</span>
            </div>
            <span className="team-stats__record-meta">
                {formatDate(match.date)} · {match.is_home ? 'Вдома' : 'В гостях'}
            </span>
        </Link>
    )
}

const TeamStats = ({ teamId, tournamentCode }) => {
    const [result, setResult] = useState(null)
    const requestKey = `${teamId}-${tournamentCode}`

    useEffect(() => {
        let isActive = true
        getTeamStats(teamId, tournamentCode)
            .then(data => isActive && setResult({ key: requestKey, stats: data, error: null }))
            .catch(() => isActive && setResult({ key: requestKey, stats: null, error: 'Не вдалося завантажити статистику' }))
        return () => {
            isActive = false
        }
    }, [teamId, tournamentCode, requestKey])

    const isLoading = !result || result.key !== requestKey

    if (isLoading) return <div className="team-stats"><Skeleton rows={6} height={56} /></div>
    if (result.error) return <p className="team-stats__message team-stats__message--error">{result.error}</p>

    const stats = result.stats
    if (!stats || stats.games_played === 0) {
        return <p className="team-stats__message">Команда ще не зіграла жодного матчу</p>
    }

    const diffClass = stats.goal_difference > 0
        ? 'team-stats__value--positive'
        : stats.goal_difference < 0 ? 'team-stats__value--negative' : ''

    return (
        <div className="team-stats">
            <section className="team-stats__section">
                <h3 className="team-stats__title">Загальне</h3>
                <div className="team-stats__grid">
                    <StatCard label="Ігри" value={stats.games_played} />
                    <StatCard label="Перемоги" value={stats.wins} />
                    <StatCard label="Нічиї" value={stats.draws} />
                    <StatCard label="Поразки" value={stats.losses} />
                    <StatCard label="Очки" value={stats.points} accent />
                    <StatCard label="Win rate" value={formatPercent(stats.win_rate)} accent />
                </div>
                <ResultsBar wins={stats.wins} draws={stats.draws} losses={stats.losses} />
            </section>

            <section className="team-stats__section">
                <h3 className="team-stats__title">Атака і оборона</h3>
                <div className="team-stats__grid">
                    <StatCard label="Забито" value={stats.goals_for} />
                    <StatCard label="Пропущено" value={stats.goals_against} />
                    <div className="team-stats__card">
                        <span className="team-stats__label">Різниця</span>
                        <span className={`team-stats__value ${diffClass}`}>{formatDiff(stats.goal_difference)}</span>
                    </div>
                    <StatCard label="Забито за матч" value={stats.avg_goals_scored_per_match} />
                    <StatCard label="Пропущено за матч" value={stats.avg_goals_missed_per_match} />
                    <StatCard label="Очки за матч" value={stats.points_per_match} />
                    <StatCard label="Сухі матчі" value={stats.clean_sheet_matches_count} />
                    <StatCard label="Без забитих" value={stats.failed_to_score} />
                </div>
            </section>

            <section className="team-stats__section">
                <h3 className="team-stats__title">Вдома і в гостях</h3>
                <div className="team-stats__venues">
                    <VenueColumn
                        title="Вдома"
                        wins={stats.home_wins}
                        draws={stats.home_draws}
                        losses={stats.home_losses}
                        goalsFor={stats.home_goals_for}
                        goalsAgainst={stats.home_goals_against}
                    />
                    <VenueColumn
                        title="В гостях"
                        wins={stats.away_wins}
                        draws={stats.away_draws}
                        losses={stats.away_losses}
                        goalsFor={stats.away_goals_for}
                        goalsAgainst={stats.away_goals_against}
                    />
                </div>
            </section>

            <section className="team-stats__section">
                <h3 className="team-stats__title">Характер матчів</h3>
                <PercentRow label="Обидві забили" count={stats.both_team_scored} percent={stats.both_team_scored_percent} />
                <PercentRow label="Тотал більше 2,5" count={stats.over_2_5_count} percent={stats.over_2_5_percent} />
            </section>

            <section className="team-stats__section">
                <h3 className="team-stats__title">Рекорди сезону</h3>
                <div className="team-stats__records">
                    <RecordCard title="Найбільша перемога" match={stats.biggest_win_match} type="win" />
                    <RecordCard title="Найбільша поразка" match={stats.biggest_lost_match} type="loss" />
                </div>
            </section>
        </div>
    )
}

export default TeamStats
