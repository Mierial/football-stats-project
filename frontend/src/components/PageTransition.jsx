import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// Plays a short "fade in and rise" animation every time the address changes.
const PageTransition = ({ children }) => {
    const pageRef = useRef(null);
    const { pathname } = useLocation();
    // "PUSH" - a click on a link, "POP" - the Back button or a page refresh
    const navigationType = useNavigationType();

    // useLayoutEffect runs before the browser paints, so the new page does not flash first
    useLayoutEffect(() => {
        if (navigationType !== "POP") window.scrollTo(0, 0);

        // Some people turn motion off in their system settings
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const animation = pageRef.current.animate(
            [
                { opacity: 0, transform: "translateY(10px)" },
                { opacity: 1, transform: "none" },
            ],
            { duration: 260, easing: "ease-out" }
        );

        return () => animation.cancel();
    }, [pathname, navigationType]);

    return <div ref={pageRef}>{children}</div>;
};

export default PageTransition;
