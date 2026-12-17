import { useState } from "react";
import { useNavigate } from "react-router-dom";
import './AuthPage.css'

const getErrorMessage = (data) => {
    if (!data) return 'Something went wrong'
    if (data.detail) return data.detail
    const firstValue = Object.values(data)[0]
    return Array.isArray(firstValue) ? firstValue[0] : String(firstValue)
}

const AuthPage = ({ setIsAuthenticated, onSuccess }) => {
    const AUTH_URL = import.meta.env.VITE_API_URL;
    const [isLogin, setIsLogin] = useState(true)
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [email, setEmail] = useState('')
    const [error, setError] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const navigate = useNavigate()

    const switchMode = (loginMode) => {
        setIsLogin(loginMode)
        setError('')
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setIsLoading(true)

        const endpoint = isLogin ? 'login' : 'register'
        const payload = { username, password }
        if (!isLogin) {
            payload.email = email
        }

        try {
            const response = await fetch(`${AUTH_URL}/auth/${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            })
            const data = await response.json().catch(() => null)

            if (response.ok && data) {
                localStorage.setItem('access', data.access)
                localStorage.setItem('refresh', data.refresh)
                setIsAuthenticated(true)
                if (onSuccess) onSuccess()
                navigate('/profile/me')
            } else {
                setError(getErrorMessage(data))
            }
        } catch (err) {
            console.error(err)
            setError('Server is not responding. Check your connection.')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <form className="auth" onSubmit={handleSubmit} noValidate>
            <div className="auth__header">
                <h2 className="auth__title">{isLogin ? 'Welcome back' : 'Create account'}</h2>
                <p className="auth__subtitle">
                    {isLogin
                        ? 'Log in to follow your teams and leagues.'
                        : 'Sign up to save your favourite teams.'}
                </p>
            </div>

            <div className="auth__tabs" role="tablist">
                <button
                    type="button"
                    role="tab"
                    aria-selected={isLogin}
                    className={`auth__tab ${isLogin ? 'is-active' : ''}`}
                    onClick={() => switchMode(true)}
                >
                    Log in
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={!isLogin}
                    className={`auth__tab ${!isLogin ? 'is-active' : ''}`}
                    onClick={() => switchMode(false)}
                >
                    Sign up
                </button>
            </div>

            <div className="auth__fields">
                <div className="auth__field">
                    <label className="auth__label" htmlFor="user-username">Username</label>
                    <input
                        className="auth__input"
                        id="user-username"
                        type="text"
                        name="username"
                        autoComplete="username"
                        placeholder="Your username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                    />
                </div>

                {!isLogin && (
                    <div className="auth__field">
                        <label className="auth__label" htmlFor="user-email">Email</label>
                        <input
                            className="auth__input"
                            id="user-email"
                            type="email"
                            name="email"
                            autoComplete="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                )}

                <div className="auth__field">
                    <label className="auth__label" htmlFor="user-password">Password</label>
                    <input
                        className="auth__input"
                        id="user-password"
                        type="password"
                        name="password"
                        autoComplete={isLogin ? 'current-password' : 'new-password'}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </div>
            </div>

            {error && <p className="auth__error" role="alert">{error}</p>}

            <button className="auth__submit" type="submit" disabled={isLoading}>
                {isLoading ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}
            </button>

            <p className="auth__switch">
                {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
                <button type="button" className="auth__switch-link" onClick={() => switchMode(!isLogin)}>
                    {isLogin ? 'Sign up' : 'Log in'}
                </button>
            </p>
        </form>
    )
}

export default AuthPage;
