import './SidePanel.css';
import { sidebarLinks } from './sidePanelLinks'
import { memo, useEffect } from 'react';
import { NavLink } from 'react-router-dom';

const SidePanel = ({ isOpen, onClose }) => {
    // Close the mobile menu with the Escape key
    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (event) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    return (
        <>
            {isOpen && <div className="side-panel__overlay" onClick={onClose} aria-hidden="true" />}
            <aside id="side-panel" className={`side-panel ${isOpen ? 'side-panel--open' : ''}`}>
                <h3 className="side-panel__title">SportUA</h3>
                <nav className="side-panel__navigation">
                    {sidebarLinks.map((link) => (
                        <NavLink
                            key={`g-${link.id}`}
                            className="side-panel__btn"
                            to={link.path}
                            end={link.path === '/'}
                            onClick={onClose}
                        >
                            {link.labelKey}
                        </NavLink>
                    ))}
                </nav>
            </aside>
        </>
    );
};

export default memo(SidePanel);
