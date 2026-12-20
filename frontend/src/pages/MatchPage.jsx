import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getMatchById } from '../services/footballApi'
import { getStatus } from '../components/Matches/matchStatuses'
import Skeleton from '../components/Skeleton/Skeleton'
import MatchVote from '../components/MatchVote/MatchVote'
import './MatchPage.css'

const RETRY_DELAY = 2000
const MAX_ATTEMPTS = 15

const formatDate = (dateString) =>
    new Date(dateString).toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

const formatTime = (dateString) =>
    new Date(dateString).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })

const TeamSide = ({ team, isWinner, isLoser }) => {
    const className = `match-page__team ${isWinner ? 'match-page__team--winner' : ''} ${isLoser ? 'match-page__team--loser' : ''}`

    return (
        <Link to={`/team/${team?.id}`} className={className}>
            <img className="match-page__team-logo" src={team?.logo} alt="" />
            <span className="match-page__team-name">{team?.name}</span>
        </Link>
    )
}

const MatchPage = () => {
    const { matchId } = useParams()
    const [result, setResult] = useState(null)

    useEffect(() => {
        let isActive = true
        let timerId = null
        let attempts = 0

        const loadMatch = () => {
            getMatchById(matchId)
                .then(data => {
                    if (!isActive) return

                    if (data.status === 'pending') {
                        attempts += 1
                        if (attempts >= MAX_ATTEMPTS) {
                            setResult({ key: matchId, match: null, error: 'Дані матчу ще завантажуються, спробуйте пізніше' })
                            return
                        }
                        timerId = setTimeout(loadMatch, RETRY_DELAY)
                        return
                    }

                    setResult({ key: matchId, match: data, error: null })
                })
                .catch(() => isActive && setResult({ key: matchId, match: null, error: 'Не вдалося завантажити матч' }))
        }

        loadMatch()

        return () => {
            isActive = false
            if (timerId) clearTimeout(timerId)
        }
    }, [matchId])

    if (!result || result.key !== matchId) {
        return <div className="match-page"><Skeleton rows={3} height={96} /></div>
    }
    if (result.error || !result.match) {
        return <p className="match-page__message">{result.error || 'Матч не знайдено'}</p>
    }

    const match = result.match
    const status = getStatus(match)
    const showScore = status.kind === 'live' || status.kind === 'finished'
    const finished = status.kind === 'finished'
    const homeWon = finished && match.home_goals > match.away_goals
    const awayWon = finished && match.away_goals > match.home_goals
    const isVotingOpen = ['SCHEDULED', 'TIMED'].includes(match.status) && new Date(match.date) > new Date()

    return (
        <div className="match-page">
            <section className="match-page__card">
                <div className="match-page__meta">
                    {match.tournament?.name && (
                        <Link className="match-page__tournament" to={`/tournament/${match.tournament.code}`}>
                            {match.tournament.image && (
                                <img className="match-page__tournament-logo" src={match.tournament.image} alt="" />
                            )}
                            {match.tournament.name}
                        </Link>
                        
                    )}
                    {match.matchday && <span className="match-page__matchday">Тур {match.matchday}</span>}
                </div>

                <div className="match-page__scoreboard">
                    <TeamSide team={match.home_team} isWinner={homeWon} isLoser={awayWon} />

                    <div className="match-page__center">
                        {showScore ? (
                            <span className="match-page__score">
                                {match.home_goals ?? 0}
                                <span className="match-page__score-divider">:</span>
                                {match.away_goals ?? 0}
                            </span>
                        ) : (
                            <span className="match-page__time">{formatTime(match.date)}</span>
                        )}

                        <span className={`match-page__status match-page__status--${status.kind}`}>
                            {status.kind === 'live' && <span className="match-page__live-dot" aria-hidden="true" />}
                            {status.kind === 'scheduled' ? 'Не розпочався' : status.text || 'Live'}
                        </span>
                    </div>

                    <TeamSide team={match.away_team} isWinner={awayWon} isLoser={homeWon} />
                </div>

                <p className="match-page__date">{formatDate(match.date)}</p>
            </section>

            <MatchVote
                matchId={matchId}
                homeName={match.home_team?.name}
                awayName={match.away_team?.name}
                isOpen={isVotingOpen}
            />
        </div>
    )
}

export default MatchPage
