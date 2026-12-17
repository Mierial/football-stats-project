import './Skeleton.css'

const Skeleton = ({ rows = 5, height = 48 }) => {
    return (
        <div className="skeleton" aria-busy="true" aria-label="Завантаження">
            {Array.from({ length: rows }).map((_, index) => (
                <div key={index} className="skeleton__row" style={{ height }} />
            ))}
        </div>
    )
}

export default Skeleton
