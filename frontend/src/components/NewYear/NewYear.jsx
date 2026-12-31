import Snow from "./Snow";
import "./NewYear.css";

// All the New Year decorations. The rest of the site knows nothing about them
const NewYear = () => {
    return (
        <>
            <Snow />
            <div className="garland" aria-hidden="true">
                <div className="garland__lights garland__lights--gold" />
                <div className="garland__lights garland__lights--red" />
            </div>
        </>
    );
};

export default NewYear;
