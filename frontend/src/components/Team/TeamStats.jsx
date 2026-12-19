import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getTeamStats } from '../../services/footballApi'
import Skeleton from '../Skeleton/Skeleton'
import './TeamStats.css'

const RING_RADIUS = 52
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

const formatPercent = (value) => `${Math.round(value)}%`

const formatDiff = (value) => (value > 0 ? `+${value}` : `${value}`)

const formatDate = (isoDate) =>
    new Date(isoDate).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' })

const share = (part, total) => (total > 0 ? (part / total) * 100 : 0)

const LeagueSwitcher = ({ leagues, activeCode, onChange }) => {
    if (leagues.length < 2) return null

    return (
        <div className="team-stats__leagues" role="tablist" aria-label="Турнір">
            {leagues.map(league => (
                <button
                    key={league.code}
                    type="button"
                    role="tab"
                    aria-selected={league.code === activeCode}
                    className={`team-stats__league ${league.code === activeCode ? 'team-stats__league--active' : ''}`}
                    onClick={() => onChange(league.code)}
                >
                    <img className="team-stats__league-logo" src={league.image} alt="" />
                    {league.name}
                </button>
            ))}
        </div>
    )
}

const WinRateRing = ({ value }) => (
    <div className="team-stats__ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle className="team-stats__ring-track" cx="60" cy="60" r={RING_RADIUS} />
            <circle
                className="team-stats__ring-fill"
                cx="60"
                cy="60"
                r={RING_RADIUS}
                strokeDasharray={RING_LENGTH}
                strokeDashoffset={RING_LENGTH * (1 - value / 100)}
            />
        </svg>
        <div className="team-stats__ring-text">
            <span className="team-stats__ring-value">{formatPercent(value)}</span>
            <span className="team-stats__ring-label">перемог</span>
        </div>
    </div>
)

const Overview = ({ stats }) => {
    const total = stats.wins + stats.draws + stats.losses

    return (
        <section className="team-stats__hero">
            <WinRateRing value={stats.win_rate} />

            <div className="team-stats__hero-body">
                <div className="team-stats__hero-numbers">
                    <div>
                        <span className="team-stats__label">Очки</span>
                        <span className="team-stats__hero-points">{stats.points}</span>
                    </div>
                    <div>
                        <span className="team-stats__label">Ігри</span>
                        <span className="team-stats__hero-value">{stats.games_played}</span>
                    </div>
                    <div>
                        <span className="team-stats__label">Очки за матч</span>
                        <span className="team-stats__hero-value">{stats.points_per_match}</span>
                    </div>
                </div>

                <div className="team-stats__bar" aria-hidden="true">
                    <span className="team-stats__segment team-stats__segment--win" style={{ width: `${share(stats.wins, total)}%` }} />
                    <span className="team-stats__segment team-stats__segment--draw" style={{ width: `${share(stats.draws, total)}%` }} />
                    <span className="team-stats__segment team-stats__segment--loss" style={{ width: `${share(stats.losses, total)}%` }} />
                </div>

                <ul className="team-stats__legend">
                    <li><span className="team-stats__dot team-stats__dot--win" />Перемоги <strong>{stats.wins}</strong></li>
                    <li><span className="team-stats__dot team-stats__dot--draw" />Нічиї <strong>{stats.draws}</strong></li>
                    <li><span className="team-stats__dot team-stats__dot--loss" />Поразки <strong>{stats.losses}</strong></li>
                </ul>
            </div>
        </section>
    )
}

const Metric = ({ label, value, tone }) => (
    <div className="team-stats__metric">
        <span className="team-stats__label">{label}</span>
        <span className={`team-stats__metric-value ${tone ? `team-stats__metric-value--${tone}` : ''}`}>{value}</span>
    </div>
)

const CompareRow = ({ label, home, away }) => {
    const total = home + away

    return (
        <div className="team-stats__compare-row">
            <span className="team-stats__compare-value">{home}</span>
            <div className="team-stats__compare-middle">
                <span className="team-stats__compare-label">{label}</span>
                <div className="team-stats__compare-bars" aria-hidden="true">
                    <span className="team-stats__compare-track team-stats__compare-track--home">
                        <span className="team-stats__compare-fill" style={{ width: `${share(home, total)}%` }} />
                    </span>
                    <span className="team-stats__compare-track">
                        <span className="team-stats__compare-fill team-stats__compare-fill--away" style={{ width: `${share(away, total)}%` }} />
                    </span>
                </div>
            </div>
            <span className="team-stats__compare-value">{away}</span>
        </div>
    )
}

const PercentRow = ({ label, count, percent }) => (
    <div className="team-stats__percent">
        <div className="team-stats__percent-head">
            <span>{label}</span>
            <span className="team-stats__percent-value">
                {formatPercent(percent)}
                <span className="team-stats__percent-count">{count} матчів</span>
            </span>
        </div>
        <div className="team-stats__track" aria-hidden="true">
            <span className="team-stats__fill" style={{ width: `${percent}%` }} />
        </div>
    </div>
)

const RecordCard = ({ title, match, type }) => {
    if (!match) {
        return (
            <div className="team-stats__record team-stats__record--empty">
                <span className="team-stats__label">{title}</span>
                <span className="team-stats__record-empty">Немає даних</span>
            </div>
        )
    }

    return (
        <Link to={`/matches/${match.match_id}`} className={`team-stats__record team-stats__record--${type}`}>
            <span className="team-stats__label">{title}</span>
            <div className="team-stats__record-main">
                <img className="team-stats__record-logo" src={match.opponent.logo} alt="" loading="lazy" />
                <div className="team-stats__record-info">
                    <span className="team-stats__record-name">{match.opponent.name}</span>
                    <span className="team-stats__record-meta">
                        {formatDate(match.date)} · {match.is_home ? 'Вдома' : 'В гостях'}
                    </span>
                </div>
                <span className="team-stats__record-score">{match.goals_for}:{match.goals_against}</span>
            </div>
        </Link>
    )
}

const TeamStats = ({ teamId, tournamentCode }) => {
    const [selection, setSelection] = useState({ teamId, code: tournamentCode })
    const [result, setResult] = useState(null)
    const [leagues, setLeagues] = useState({ teamId: null, list: [] })

    const activeCode = selection.teamId === teamId ? selection.code : tournamentCode
    const requestKey = `${teamId}-${activeCode}`

    useEffect(() => {
        if (!activeCode) return
        let isActive = true
        getTeamStats(teamId, activeCode)
            .then(data => {
                if (!isActive) return
                setResult({ key: requestKey, stats: data.stats, error: null })
                setLeagues({ teamId, list: data.team_leagues || [] })
            })
            .catch(() => isActive && setResult({ key: requestKey, stats: null, error: 'Не вдалося завантажити статистику' }))
        return () => {
            isActive = false
        }
    }, [teamId, activeCode, requestKey])

    const isLoading = !result || result.key !== requestKey
    const leagueList = leagues.teamId === teamId ? leagues.list : []
    const changeLeague = (code) => setSelection({ teamId, code })

    const renderContent = () => {
        if (!activeCode) {
            return <p className="team-stats__message">Для цієї команди немає статистики турніру</p>
        }
        if (isLoading) return <Skeleton rows={5} height={72} />
        if (result.error) return <p className="team-stats__message team-stats__message--error">{result.error}</p>

        const stats = result.stats
        if (!stats || stats.games_played === 0) {
            return <p className="team-stats__me ssage">Команда ще не зіграла жодного матчу в цьому турнірі</p>
        }

        const diffTone = stats.goal_difference > 0 ? 'positive' : stats.goal_difference < 0 ? 'negative' : null

        return (
            <>
                <Overview stats={stats} />

                <section className="team-stats__section">
                    <h3 className="team-stats__title">Атака і оборона</h3>
                    <div className="team-stats__metrics">
                        <Metric label="Забито" value={stats.goals_for} />
                        <Metric label="Пропущено" value={stats.goals_against} />
                        <Metric label="Різниця" value={formatDiff(stats.goal_difference)} tone={diffTone} />
                        <Metric label="Сухі матчі" value={stats.clean_sheet_matches_count} />
                        <Metric label="Забито за матч" value={stats.avg_goals_scored_per_match} />
                        <Metric label="Пропущено за матч" value={stats.avg_goals_missed_per_match} />
                        <Metric label="Без забитих" value={stats.failed_to_score} />
                    </div>
                </section>

                <div className="team-stats__columns">
                    <section className="team-stats__section">
                        <div className="team-stats__compare-head">
                            <span>Вдома</span>
                            <h3 className="team-stats__title">Вдома і в гостях</h3>
                            <span>В гостях</span>
                        </div>
                        <CompareRow label="Перемоги" home={stats.home_wins} away={stats.away_wins} />
                        <CompareRow label="Нічиї" home={stats.home_draws} away={stats.away_draws} />
                        <CompareRow label="Поразки" home={stats.home_losses} away={stats.away_losses} />
                        <CompareRow label="Забито" home={stats.home_goals_for} away={stats.away_goals_for} />
                        <CompareRow label="Пропущено" home={stats.home_goals_against} away={stats.away_goals_against} />
                    </section>

                    <section className="team-stats__section">
                        <h3 className="team-stats__title">Характер матчів</h3>
                        <PercentRow label="Обидві команди забили" count={stats.both_team_scored} percent={stats.both_team_scored_percent} />
                        <PercentRow label="Тотал більше 2,5" count={stats.over_2_5_count} percent={stats.over_2_5_percent} />
                    </section>
                </div>

                <section className="team-stats__section">
                    <h3 className="team-stats__title">Рекорди сезону</h3>
                    <div className="team-stats__records">
                        <RecordCard title="Найбільша перемога" match={stats.biggest_win_match} type="win" />
                        <RecordCard title="Найбільша поразка" match={stats.biggest_lost_match} type="loss" />
                    </div>
                </section>
            </>
        )
    }

    return (
        <div className="team-stats">
            <LeagueSwitcher leagues={leagueList} activeCode={activeCode} onChange={changeLeague} />
            {renderContent()}
        </div>
    )
}

export default TeamStats
