import { useEffect, useState } from 'react'
import { getMatchVotes, sendMatchVote } from '../../services/footballApi'
import { isLoggedIn } from '../../services/authFetch'
import Skeleton from '../Skeleton/Skeleton'
import './MatchVote.css'

const OPTIONS = [
    { choice: '1', countKey: 'home_win', percentKey: 'home_win_percent' },
    { choice: 'X', countKey: 'draw', percentKey: 'draw_percent' },
    { choice: '2', countKey: 'away_win', percentKey: 'away_win_percent' },
]

const getErrorText = (data) => {
    if (data?.detail) return data.detail
    const firstValue = data && Object.values(data)[0]
    if (Array.isArray(firstValue)) return firstValue[0]
    return 'Не вдалося зберегти голос'
}

const MatchVote = ({ matchId, homeName, awayName, isOpen }) => {
    const [result, setResult] = useState(null)
    const [isSending, setIsSending] = useState(false)
    const [sendError, setSendError] = useState(null)

    useEffect(() => {
        let isActive = true
        getMatchVotes(matchId)
            .then(data => {
                if (isActive) setResult({ key: matchId, votes: data.votes, userChoice: data.user_choice, error: null })
            })
            .catch(() => {
                if (isActive) setResult({ key: matchId, votes: null, userChoice: null, error: 'Не вдалося завантажити голосування' })
            })
        return () => { isActive = false }
    }, [matchId])

    if (!result || result.key !== matchId) {
        return <section className="match-vote"><Skeleton rows={3} height={44} /></section>
    }

    if (result.error) {
        return (
            <section className="match-vote">
                <p className="match-vote__note">{result.error}</p>
            </section>
        )
    }

    const { votes, userChoice } = result
    const showResults = Boolean(userChoice) || !isOpen
    const loggedIn = isLoggedIn()
    const names = { '1': homeName, 'X': 'Нічия', '2': awayName }

    const handleVote = async (choice) => {
        setIsSending(true)
        setSendError(null)
        try {
            const { ok, status, data } = await sendMatchVote(matchId, choice)
            if (ok) {
                setResult({ ...result, votes: data.votes, userChoice: choice })
            } else if (status === 401) {
                setSendError('Увійдіть в акаунт, щоб проголосувати')
            } else {
                setSendError(getErrorText(data))
            }
        } catch {
            setSendError('Не вдалося зберегти голос')
        } finally {
            setIsSending(false)
        }
    }

    return (
        <section className="match-vote">
            <div className="match-vote__header">
                <h3 className="match-vote__title">Хто переможе?</h3>
                <span className="match-vote__total">Голосів: {votes.total}</span>
            </div>

            {showResults ? (
                <ul className="match-vote__results">
                    {OPTIONS.map(option => {
                        const isMine = userChoice === option.choice
                        return (
                            <li key={option.choice} className={`match-vote__row ${isMine ? 'match-vote__row--mine' : ''}`}>
                                <div className="match-vote__row-top">
                                    <span className="match-vote__label">
                                        <span className="match-vote__mark">{option.choice}</span>
                                        {names[option.choice]}
                                        {isMine && <span className="match-vote__badge">Ваш вибір</span>}
                                    </span>
                                    <span className="match-vote__percent">{votes[option.percentKey]}%</span>
                                </div>
                                <div className="match-vote__bar">
                                    <div className="match-vote__fill" style={{ width: `${votes[option.percentKey]}%` }} />
                                </div>
                            </li>
                        )
                    })}
                </ul>
            ) : (
                <div className="match-vote__options">
                    {OPTIONS.map(option => (
                        <button
                            key={option.choice}
                            type="button"
                            className="match-vote__option"
                            disabled={!loggedIn || isSending}
                            onClick={() => handleVote(option.choice)}
                        >
                            <span className="match-vote__mark">{option.choice}</span>
                            <span className="match-vote__option-name">{names[option.choice]}</span>
                        </button>
                    ))}
                </div>
            )}

            {!isOpen && !userChoice && <p className="match-vote__note">Голосування закрите: матч уже почався</p>}
            {isOpen && !userChoice && !loggedIn && <p className="match-vote__note">Увійдіть в акаунт, щоб проголосувати</p>}
            {sendError && <p className="match-vote__error">{sendError}</p>}
        </section>
    )
}

export default MatchVote
