import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom"; 
import Skeleton from "../components/Skeleton/Skeleton";
import "./UserProfilePage.css";

const BASE_URL = import.meta.env.VITE_API_URL
const UserProfilePage = ({ setIsAuthenticated }) => {
    const [isLoading, setIsLoading] = useState(true)
    const [user, setUser] = useState(null)
    const navigate = useNavigate();
    useEffect(()=>{
        const access_token = localStorage.getItem('access')

        if (!access_token) {
            setIsAuthenticated(false)
            navigate('/auth/login')
            return;
        }

        const refreshToken = async() => {
            try{
                const response = await fetch(`${BASE_URL}/auth/refresh`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ refresh: localStorage.getItem('refresh') }),
                })
                if (response.ok){
                    const data = await response.json()
                    localStorage.setItem('access', data.access)
                    return data.access
                }
                else{
                    localStorage.clear();
                    setIsAuthenticated(false)
                    navigate('/auth/login');
                    return null;
                }
            } catch(error){
                console.log(error)
            }
            
        }

        const getUserProfile = async() => {
            try{
                let response = await fetch(`${BASE_URL}/profile/me`, {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${access_token}`
                        }})

                if(response.status===401){
                    const newToken = await refreshToken();
                    response = await fetch(`${BASE_URL}/profile/me`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${newToken}`
                    },
                })
                }
                if (!response.ok) {
                    throw new Error(`Помилка сервера: ${response.status}`);
                }
                const data = await response.json()
                console.log(data)
                setUser(data)
            
            } catch(error){
                console.log(error)
            }finally{
                setIsLoading(false)
            }
        }
        getUserProfile()
    }, [navigate, setIsAuthenticated])

    return (
        <div className="profile-page">
            <h1 className="profile-page__title">Профіль</h1>

            {isLoading && <Skeleton rows={1} height={112} />}

            {!isLoading && !user && (
                <p className="profile-page__error" role="alert">
                    Не вдалося завантажити профіль. Оновіть сторінку.
                </p>
            )}

            {!isLoading && user && (
                <section className="profile-card fade-in">
                    <span className="profile-card__avatar" aria-hidden="true">
                        {user.username[0].toUpperCase()}
                    </span>
                    <div className="profile-card__info">
                        <h2 className="profile-card__name">{user.username}</h2>
                        <p className="profile-card__email">{user.email || "Пошту не вказано"}</p>
                    </div>
                </section>
            )}
        </div>
    );
}
    
export default UserProfilePage;
