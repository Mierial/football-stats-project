import { useState} from 'react'
import Header from './components/Header/Header'
import SidePanel from './components/SidePanel/SidePanel'

import TournamentPage from './pages/TournamentPage'
import TeamPage from './pages/TeamPage'
import HomePage from './pages/HomePage'

import { Route, Routes } from 'react-router-dom'
import UserProfilePage from './pages/UserProfilePage'
import NewsPage from './pages/NewsPage'
import NewsDetailPage from './pages/NewsDetailPage'
import TeamsPage from './pages/TeamsPage'
import StatsPage from './pages/StatsPage'
import MatchPage from './pages/MatchPage'
import PageTransition from './components/PageTransition'
import NotFoundPage from './pages/NotFoundPage'
import AuthPage from './pages/AuthPage'

function App() {
    const [isDarkTheme, setDarkTheme] = useState(true)
    
    const toggleTheme = () => {
      setDarkTheme(!isDarkTheme);
    };

    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(localStorage.getItem('access')))

    const toggleMenu = () => {
      setIsMenuOpen(prev => !prev);
    };

    const closeMenu = () => {
      setIsMenuOpen(false);
    };

  return (
      <div className="app-grid" data-theme={isDarkTheme ? 'dark' : 'light'}>
        <Header toggleTheme={toggleTheme} isDarkTheme={isDarkTheme} isMenuOpen={isMenuOpen} toggleMenu={toggleMenu} isAuthenticated={isAuthenticated} setIsAuthenticated={setIsAuthenticated} />
        <SidePanel isOpen={isMenuOpen} onClose={closeMenu} />
        <div className="main-content">
          <PageTransition>
            <Routes>
              <Route path='/tournament/:leagueCode' element={<TournamentPage/>}></Route>
              <Route path='team/:teamId' element={<TeamPage />}></Route>
              <Route path='/' element={<HomePage />}></Route>
              <Route path='/profile/me' element={<UserProfilePage setIsAuthenticated={setIsAuthenticated} />}></Route>
              <Route path='/auth/login' element={<AuthPage setIsAuthenticated={setIsAuthenticated} />}></Route>
              <Route path='/matches/:matchId' element={<MatchPage />}></Route>
              <Route path='/news' element={<NewsPage />}></Route>
              <Route path='/news/:newsId' element={<NewsDetailPage />}></Route>
              <Route path='/teams' element={<TeamsPage />}></Route>
              <Route path='/stats' element={<StatsPage />}></Route>
              <Route path='*' element={<NotFoundPage />} />
            </Routes>
          </PageTransition>
        </div>
      </div>
  )
}

export default App
