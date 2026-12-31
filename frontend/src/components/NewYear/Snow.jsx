import { useEffect, useRef } from "react";

const random = (min, max) => min + Math.random() * (max - min);

const createItem = (type, width, height) => {
    const size = { dot: random(1, 3), flake: random(6, 11), ball: random(9, 13) }[type];
    return {
        type,
        size,
        x: random(0, width),
        y: random(-height, height),
        speed: random(22, 40) + size * 2.5, // pixels per second, big ones fall faster
        sway: random(8, 26),
        phase: random(0, Math.PI * 2),
        angle: random(0, Math.PI * 2),
        spin: random(-0.9, 0.9),
        opacity: random(0.45, 0.9),
    };
};

const createItems = (width, height) => {
    // Fewer snowflakes on a phone
    const dots = Math.min(150, Math.round((width * height) / 8000));
    const count = { dot: dots, flake: Math.round(dots / 6), ball: width < 600 ? 2 : 5 };
    return Object.keys(count).flatMap((type) =>
        Array.from({ length: count[type] }, () => createItem(type, width, height))
    );
};

const drawDot = (ctx, size) => {
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();
};

const drawFlake = (ctx, size) => {
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -size);
        ctx.moveTo(-size * 0.28, -size * 0.85);
        ctx.lineTo(0, -size * 0.55);
        ctx.lineTo(size * 0.28, -size * 0.85);
        ctx.rotate(Math.PI / 3);
    }
    ctx.stroke();
};

const drawBall = (ctx, size) => {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#1b2430";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Black pentagon in the middle and seams to the edge
    const point = (i, radius) => {
        const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
        return [Math.cos(a) * radius, Math.sin(a) * radius];
    };
    ctx.fillStyle = "#1b2430";
    ctx.beginPath();
    for (let i = 0; i < 5; i++) ctx.lineTo(...point(i, size * 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
        ctx.moveTo(...point(i, size * 0.42));
        ctx.lineTo(...point(i, size));
    }
    ctx.stroke();
};

const DRAW = { dot: drawDot, flake: drawFlake, ball: drawBall };

// Falling snow with a few footballs. It never catches clicks (see pointer-events in the CSS)
const Snow = ({ isDarkTheme }) => {
    const canvasRef = useRef(null);
    const color = isDarkTheme ? "#ffffff" : "#7fa6d6";

    useEffect(() => {
        // Some people turn motion off in their system settings
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        let width, height, items, frameId;
        let lastTime = performance.now();

        const resize = () => {
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width * ratio;
            canvas.height = height * ratio;
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            items = createItems(width, height);
        };

        const frame = (time) => {
            // After a hidden tab the pause is long, so limit the step
            const seconds = Math.min((time - lastTime) / 1000, 0.05);
            lastTime = time;
            ctx.clearRect(0, 0, width, height);

            for (const item of items) {
                item.y += item.speed * seconds;
                item.phase += seconds;
                item.angle += item.spin * seconds;
                if (item.y > height + 20) {
                    item.y = -20;
                    item.x = random(0, width);
                }
                ctx.save();
                ctx.translate(item.x + Math.sin(item.phase) * item.sway, item.y);
                ctx.rotate(item.angle);
                ctx.globalAlpha = item.opacity;
                ctx.fillStyle = color;
                ctx.strokeStyle = color;
                DRAW[item.type](ctx, item.size);
                ctx.restore();
            }
            frameId = requestAnimationFrame(frame);
        };

        resize();
        window.addEventListener("resize", resize);
        frameId = requestAnimationFrame(frame);

        return () => {
            window.removeEventListener("resize", resize);
            cancelAnimationFrame(frameId);
        };
    }, [color]);

    return <canvas ref={canvasRef} className="snow" aria-hidden="true" />;
};

export default Snow;
