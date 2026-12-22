// Horizontal alignment follows OSM ways 451858278 (Стрела) and
// 451858277 (Тироль), from the clear platform beyond the terminal shell.
// Heights are game terrain fit, not measured engineering elevations.
export const valleyLifts = {
    strela: { title: 'СТРЕЛА', color: 0x356679, shown: 132, anchors: [
            [-109, .22, 107], [-106.64, 58, 202.54], [-114.03, 124, 333.99], [-120.4, 204, 447.41],
            [-129.11, 364, 813.61], [-146.93, 535, 1413.53], [-175.77, 720, 2244.33], [-196.03, 880, 2925.44],
            [-214.61, 1040, 3745.31],
        ] },
    tirol: { title: 'ТИРОЛЬ', color: 0x7e4845, shown: 108, anchors: [
            [-143.58, .22, 95.62], [-186.18, 53, 133.86], [-342.22, 195, 276.91], [-499.23, 306, 420.83],
            [-617.1, 416, 528.88], [-654.52, 453, 563.19],
        ] },
};
export const valleyTerminal = {
    id: 244655958,
    strela: { door: [-114.22, 100.65], base: [-104.94, .36, 84.06], mouth: [-106.02, .75, 98.24], lead: [-108.4, 8.8, 108.8] },
    tirol: { door: [-129.4, 66.8], base: [-109.32, .36, 64.86], mouth: [-125.13, .75, 76.25], lead: [-143.58, 10, 95.62] },
};
export const terminalTrack = (id, integrated = false) => integrated ? [valleyTerminal[id].base, valleyTerminal[id].mouth, valleyTerminal[id].lead, ...valleyLifts[id].anchors.slice(1)] : valleyLifts[id].anchors;
const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const spans = new Map([false, true].flatMap(integrated => Object.keys(valleyLifts).map(id => {
    const anchors = terminalTrack(id, integrated), ends = [0];
    for (let i = 1; i < anchors.length; i++)
        ends.push(ends[i - 1] + length(anchors[i - 1], anchors[i]));
    return [id + integrated, { anchors, ends, meters: ends.at(-1) }];
})));
export function cableSpan(id, progress, side = 0, integrated = false) {
    const { anchors, ends, meters } = spans.get(id + integrated);
    const d = Math.max(0, Math.min(1, progress)) * meters;
    let i = 1;
    while (i < ends.length - 1 && d > ends[i])
        i++;
    const a = anchors[i - 1], b = anchors[i], t = (d - ends[i - 1]) / (ends[i] - ends[i - 1]);
    const x = b[0] - a[0], z = b[2] - a[2], h = Math.hypot(x, z);
    return { x: a[0] + x * t - z / h * side, z: a[2] + z * t + x / h * side, y: a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * Math.min(i === 1 && integrated ? .12 : 3, h * .022), angle: Math.atan2(x, z) };
}
export function cablePassenger(id, progress, integrated = false) {
    const t = Math.max(0, Math.min(1, progress)), p = Math.min(1, Math.max(0, (.46 - Math.abs(t - .5)) / .46));
    return cableSpan(id, p * p * (3 - 2 * p), 0, integrated);
}
export function lowerCorridor(x, z, integrated = false) {
    let floor = Infinity;
    for (const id of Object.keys(valleyLifts)) {
        const points = terminalTrack(id, integrated);
        for (let i = 1; i < points.length; i++) {
            const a = points[i - 1], b = points[i];
            const dx = b[0] - a[0], dz = b[2] - a[2];
            const u = ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz);
            if (u < 0 || u > 1)
                continue;
            const distance = Math.hypot(x - a[0] - dx * u, z - a[2] - dz * u);
            if (distance < 27)
                floor = Math.min(floor, a[1] + (b[1] - a[1]) * u - 13 + Math.max(0, distance - 8) * 3);
        }
    }
    return floor;
}
//# sourceMappingURL=valley-lifts.js.map