import { useState, memo, useCallback } from 'react';
import './header.css'
import { Sun, Moon, User, LogInIcon, Menu, X, Snowflake } from 'lucide-react';
import { Modal } from '../Auth/Modal'
import AuthPage from '../../pages/AuthPage';
import { Link } from 'react-router-dom';

const GithubIcon = () => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.02c3.18-.35 6.5-1.59 6.5-7a4.6 4.6 0 0 0-1.39-3.23 4 4 0 0 0-.14-3.19s-1.14-.36-3.75 1.4A12 12 0 0 0 12 3c-1.2.05-2.4.2-3.5.55-2.6-1.76-3.75-1.4-3.75-1.4a4 4 0 0 0-.14 3.19 4.6 4.6 0 0 0-1.39 3.23c0 5.4 3.32 6.65 6.5 7A4.8 4.8 0 0 0 8 18v4"></path>
        <path d="M5 20c-1.5 0-3-1-3-3"></path>
    </svg>
)

const Header = (props) => {
    const [isAuthOpen, setIsAuthOpen] = useState(false);
    const closeAuth = useCallback(() => setIsAuthOpen(false), []);
    const { toggleTheme, isDarkTheme, toggleNewYear, isNewYear, isMenuOpen, toggleMenu, isAuthenticated, setIsAuthenticated } = props

    const themeLabel = isDarkTheme ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'
    const newYearLabel = isNewYear ? 'Вимкнути новорічну тему' : 'Увімкнути новорічну тему'

    return (
        <header className="header">
            <div className="header__container">
                <div className="header__start">
                    <button
                        type="button"
                        className="header__icon-btn header__menu-btn"
                        onClick={toggleMenu}
                        aria-label={isMenuOpen ? 'Закрити меню' : 'Відкрити меню'}
                        aria-expanded={isMenuOpen}
                        aria-controls="side-panel"
                    >
                        {isMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
                    </button>
                    <Link to="/" className="header__brand">SportUA</Link>
                </div>

                <div className="header__actions">
                    <button
                        type="button"
                        className="header__icon-btn"
                        onClick={toggleTheme}
                        aria-label={themeLabel}
                        title={themeLabel}
                    >
                        {isDarkTheme ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
                    </button>

                    <button
                        type="button"
                        className="header__icon-btn"
                        onClick={toggleNewYear}
                        aria-pressed={isNewYear}
                        aria-label={newYearLabel}
                        title={newYearLabel}
                    >
                        <Snowflake size={18} aria-hidden="true" />
                    </button>

                    <a
                        href="https://github.com/mierial"
                        className="header__icon-btn"
                        target="_blank"
                        rel="noreferrer"
                        aria-label="GitHub"
                        title="GitHub"
                    >
                        <GithubIcon />
                    </a>

                    <span className="header__divider" aria-hidden="true" />

                    {!isAuthenticated ? (
                        <button
                            type="button"
                            className="header__auth-btn"
                            onClick={() => setIsAuthOpen(true)}
                            aria-label="Увійти"
                        >
                            <LogInIcon className="header__auth-icon" size={16} aria-hidden="true" />
                            <span className="header__auth-label">Увійти</span>
                        </button>
                    ) : (
                        <Link
                            to="/profile/me"
                            className="header__auth-btn header__auth-btn--ghost"
                            aria-label="Профіль"
                        >
                            <User className="header__auth-icon" size={16} aria-hidden="true" />
                            <span className="header__auth-label">Профіль</span>
                        </Link>
                    )}
                </div>

                <Modal isOpen={isAuthOpen} onClose={closeAuth} label="Log in or sign up">
                    <AuthPage
                        setIsAuthenticated={setIsAuthenticated}
                        onSuccess={() => setIsAuthOpen(false)}
                    />
                </Modal>
            </div>
        </header>
    )
}

export default memo(Header)
