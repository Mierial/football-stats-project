const BASE_URL = import.meta.env.VITE_API_URL

const refreshAccessToken = async () => {
    const refresh = localStorage.getItem('refresh')
    if (!refresh) return null

    const response = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
    })
    if (!response.ok) {
        localStorage.removeItem('access')
        localStorage.removeItem('refresh')
        return null
    }
    const data = await response.json()
    localStorage.setItem('access', data.access)
    return data.access
}

const sendRequest = (endpoint, options, token) => {
    const headers = { ...options.headers }
    if (token) {
        headers.Authorization = `Bearer ${token}`
    }
    return fetch(`${BASE_URL}${endpoint}`, { ...options, headers })
}

export const authFetch = async (endpoint, options = {}) => {
    const token = localStorage.getItem('access')
    let response = await sendRequest(endpoint, options, token)

    if (response.status === 401 && token) {
        const newToken = await refreshAccessToken()
        response = await sendRequest(endpoint, options, newToken)
    }
    return response
}

export const isLoggedIn = () => Boolean(localStorage.getItem('access'))
