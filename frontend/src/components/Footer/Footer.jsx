import "./Footer.css";

const Footer = () => {
    return (
        <footer className="footer">
            {/* The terms of the API require exactly this text */}
            <a
                className="footer__link"
                href="https://www.football-data.org"
                target="_blank"
                rel="noreferrer"
                lang="en"
            >
                Football data provided by the Football-Data.org API
            </a>
        </footer>
    );
};

export default Footer;
