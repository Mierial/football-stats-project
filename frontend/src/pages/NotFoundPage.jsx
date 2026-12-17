import { Link } from 'react-router-dom'

const NotFoundPage = () => {
    return (
        <div className="in-progress">
            <h2 className="in-progress__title">Сторінку не знайдено</h2>
            <p className="in-progress__text">
                Такої сторінки не існує. <Link to="/">Повернутися на головну</Link>
            </p>
        </div>
    )
}

export default NotFoundPage