import { useEffect, useRef } from "react";
import { drawFootball } from "./football";

// This colour is visible on both light and dark pages, so snow does not depend on the theme
const SNOW_COLOR = "#9fb8d6";

const random = (min, max) => min + Math.random() * (max - min);

const drawDot = (ctx, { size }) => {
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();
};

const drawFlake = (ctx, { size, angle }) => {
    ctx.rotate(angle);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -size);
        ctx.moveTo(-size * 0.26, -size * 0.88);
        ctx.lineTo(0, -size * 0.6);
        ctx.lineTo(size * 0.26, -size * 0.88);
        ctx.rotate(Math.PI / 3);
    }
    ctx.stroke();
};

const drawBall = (ctx, { size, angle }) => drawFootball(ctx, size, angle, angle * 0.6);

// size in pixels, speed in pixels per second
const TYPES = {
    dot: { draw: drawDot, size: [1, 2.6], speed: [18, 45], opacity: [0.35, 0.8] },
    flake: { draw: drawFlake, size: [6, 10], speed: [30, 48], opacity: [0.5, 0.85] },
    ball: { draw: drawBall, size: [13, 19], speed: [45, 65], opacity: [1, 1] },
};

const createItem = (type, width, height) => ({
    draw: TYPES[type].draw,
    size: random(...TYPES[type].size),
    speed: random(...TYPES[type].speed),
    opacity: random(...TYPES[type].opacity),
    x: random(0, width),
    y: random(-height * 0.3, height),
    sway: random(6, 20),
    phase: random(0, Math.PI * 2),
    angle: random(0, Math.PI * 2),
    spin: random(0.3, 0.9) * (Math.random() < 0.5 ? -1 : 1),
});

const createItems = (width, height) => {
    const dots = Math.min(120, Math.round((width * height) / 9000));
    const counts = { dot: dots, flake: Math.round(dots / 6), ball: width < 600 ? 2 : 4 };
    return Object.entries(counts).flatMap(([type, count]) =>
        Array.from({ length: count }, () => createItem(type, width, height))
    );
};

const Snow = () => {
    const canvasRef = useRef(null);

    useEffect(() => {
        // Some people turn motion off in their system settings
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        let width = 0;
        let height = 0;
        let items = [];
        let frameId;
        let lastTime = performance.now();

        const resize = () => {
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            const isNewWidth = canvas.clientWidth !== width;
            width = canvas.clientWidth;
            height = canvas.clientHeight;
            canvas.width = width * ratio;
            canvas.height = height * ratio;
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            // On phones only the height changes while scrolling: keep the same snow then
            if (isNewWidth) items = createItems(width, height);
        };

        const frame = (time) => {
            // After a hidden tab the pause is long, so limit the step
            const seconds = Math.min((time - lastTime) / 1000, 0.05);
            lastTime = time;
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = SNOW_COLOR;
            ctx.strokeStyle = SNOW_COLOR;

            for (const item of items) {
                item.y += item.speed * seconds;
                item.phase += seconds * 0.8;
                item.angle += item.spin * seconds;
                if (item.y > height + 25) {
                    item.y = -25;
                    item.x = random(0, width);
                }
                ctx.save();
                ctx.globalAlpha = item.opacity;
                ctx.translate(item.x + Math.sin(item.phase) * item.sway, item.y);
                item.draw(ctx, item);
                ctx.restore();
            }
            frameId = requestAnimationFrame(frame);
        };

        const observer = new ResizeObserver(resize);
        observer.observe(canvas);
        frameId = requestAnimationFrame(frame);

        return () => {
            observer.disconnect();
            cancelAnimationFrame(frameId);
        };
    }, []);

    return (
        <div className="snow" aria-hidden="true">
            <canvas ref={canvasRef} className="snow__canvas" />
        </div>
    );
};

export default Snow;
