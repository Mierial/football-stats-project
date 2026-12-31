// A classic football: 12 black pentagons on a white ball, computed in 3D so it can really roll.

const GOLDEN = (1 + Math.sqrt(5)) / 2;

const normalize = ([x, y, z]) => {
    const length = Math.hypot(x, y, z);
    return [x / length, y / length, z / length];
};

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// Centers of the pentagons
const CENTERS = [-1, 1].flatMap((a) =>
    [-GOLDEN, GOLDEN].flatMap((b) => [[0, a, b], [a, b, 0], [b, 0, a]])
);

const isNeighbour = (a, b) => a !== b && distance(a, b) < 2.1;

// A corner of a pentagon lies on the way to the neighbour, at one third of it
const corner = (from, to) => normalize(from.map((value, i) => value + (to[i] - value) / 3));

// Walk around the pentagon: every next corner is the closest unused one
const sortCorners = (corners) => {
    const rest = [...corners];
    const sorted = [rest.shift()];
    while (rest.length > 0) {
        const last = sorted[sorted.length - 1];
        rest.sort((a, b) => distance(a, last) - distance(b, last));
        sorted.push(rest.shift());
    }
    return sorted;
};

const PENTAGONS = CENTERS.map((center) =>
    sortCorners(CENTERS.filter((other) => isNeighbour(center, other)).map((other) => corner(center, other)))
);

const SEAMS = CENTERS.flatMap((from, i) =>
    CENTERS.slice(i + 1)
        .filter((to) => isNeighbour(from, to))
        .map((to) => [corner(from, to), corner(to, from)])
);

const rotate = ([x, y, z], angleX, angleY) => {
    const y1 = y * Math.cos(angleX) - z * Math.sin(angleX);
    const z1 = y * Math.sin(angleX) + z * Math.cos(angleX);
    return [x * Math.cos(angleY) + z1 * Math.sin(angleY), y1, z1 * Math.cos(angleY) - x * Math.sin(angleY)];
};

export const drawFootball = (ctx, radius, angleX, angleY) => {
    // z > 0 looks at us. A point behind the edge is moved to the edge
    const project = (point) => {
        const [x, y, z] = rotate(point, angleX, angleY);
        const k = z >= 0 ? radius : radius / Math.hypot(x, y);
        return { x: x * k, y: y * k, isVisible: z > 0 };
    };

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#f4f6f9";
    ctx.fill();
    ctx.clip();

    ctx.strokeStyle = "#8d98a8";
    ctx.lineWidth = Math.max(0.7, radius * 0.05);
    ctx.beginPath();
    for (const seam of SEAMS) {
        const [from, to] = seam.map(project);
        if (!from.isVisible && !to.isVisible) continue;
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
    }
    ctx.stroke();

    ctx.fillStyle = "#232b36";
    for (const pentagon of PENTAGONS) {
        const points = pentagon.map(project);
        if (!points.some((point) => point.isVisible)) continue;
        ctx.beginPath();
        points.forEach((point) => ctx.lineTo(point.x, point.y));
        ctx.fill();
    }

    // Light from the top left makes it round
    const shade = ctx.createRadialGradient(-radius * 0.4, -radius * 0.45, radius * 0.1, 0, 0, radius);
    shade.addColorStop(0, "rgba(255, 255, 255, 0.35)");
    shade.addColorStop(0.55, "rgba(20, 30, 45, 0.05)");
    shade.addColorStop(1, "rgba(20, 30, 45, 0.5)");
    ctx.fillStyle = shade;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
};
