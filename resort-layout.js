// World coordinates shared by navigation and the signs visible to a player.
export const olympiaOffice = [1450, 2480];
export const olympiaBoardSeconds = 14;
export const olympiaFlight = 122;
export const olympiaSuspension = 3.83;
export const olympiaReturnDelay = 278;
export const olympiaSpan = [
    [84, .16, 104], [94, 21, 133], [124, 42, 168], [169.88, 80, 249.52], [249.67, 125, 408.94],
    [260.9, 137, 431.12], [469.42, 266, 836.6], [573.41, 329, 1040.08],
    [656.34, 399, 1205.64], [784.01, 493, 1459.52], [899.67, 535, 1684.53],
    [983.63, 571, 1848.52], [1037.58, 590, 1951.74], [1115.7, 610, 2103.09],
];
const spanMeters = [0];
for (let i = 1; i < olympiaSpan.length; i++) {
    const a = olympiaSpan[i - 1], b = olympiaSpan[i];
    spanMeters.push(spanMeters.at(-1) + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
}
const limit = (p) => Math.max(0, Math.min(1, p));
export const olympiaBounds = { halfWidth: 1.38, depth: 2.88, height: 2.65, doorWidth: 1.58, personRadius: .29, personHeight: 1.91 };
export const olympiaTerminalSolid = [
    { p: [-2.92, 1.62, -3.82], size: [.20, 3.24, .20] }, { p: [2.92, 1.62, -3.82], size: [.20, 3.24, .20] },
    { p: [-3.12, 1.26, -.15], size: [.14, 2.52, 5.3] }, { p: [3.12, 1.26, -.15], size: [.14, 2.52, 5.3] },
    { p: [0, 4.72, -.89], size: [6.85, .25, 6.84] },
];
export function olympiaSample(phase, lane = 0) {
    let d = limit(phase) * spanMeters.at(-1);
    let i = 1;
    while (i < spanMeters.length - 1 && d > spanMeters[i])
        i++;
    d -= spanMeters[i - 1];
    const a = olympiaSpan[i - 1], b = olympiaSpan[i], t = d / (spanMeters[i] - spanMeters[i - 1]);
    const dx = b[0] - a[0], dz = b[2] - a[2];
    const yaw = Math.atan2(dx, dz);
    return { x: a[0] + dx * t + Math.cos(yaw) * lane, y: a[1] + (b[1] - a[1]) * t - 1.6 * Math.sin(Math.PI * t),
        z: a[2] + dz * t - Math.sin(yaw) * lane, yaw };
}
export const olympiaTop = olympiaSample(1);
export const olympiaBase = olympiaSample(0);
export function olympiaLocal(top, x, y, z) {
    const t = top ? olympiaTop : olympiaBase, c = Math.cos(t.yaw), s = Math.sin(t.yaw);
    return { x: t.x + x * c + z * s, y: t.y + y, z: t.z - x * s + z * c, yaw: t.yaw };
}
export const olympiaQueue = (seat) => [(seat % 2 ? 1 : -1) * (seat < 2 ? .49 : 1.44), 0, -3.66];
export const olympiaSeat = (seat) => [seat % 2 ? .82 : -.82, 0, seat < 2 ? .71 : -.52];
const blend = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export function olympiaGate(seat, time) {
    const t = limit(time), queue = olympiaQueue(seat), destination = olympiaSeat(seat);
    const outside = [seat % 2 ? .32 : -.32, 0, -1.95], threshold = [outside[0], 0, -.93];
    const offset = seat < 2 ? 0 : .46, p = limit((t - offset) / .47);
    if (p === 0)
        return queue;
    if (p === 1)
        return destination;
    return p < .42 ? blend(queue, outside, p / .42) : p < .76 ? blend(outside, threshold, (p - .42) / .34) : blend(threshold, destination, (p - .76) / .24);
}
export const olympiaTrees = [[-12, -11.1], [-8, -5.1], [2.1, -12.1], [6.1, -13.1], [10.1, -17.2]];
export const olympiaStair = { x: 6.5, length: 3.85, z: -6.55, width: 4.10, drop: .74, railOffset: 2.28 };
export const olympiaWalk = (seat) => {
    const q = olympiaQueue(seat)[0];
    return [olympiaQueue(seat), [q, 0, -5.18], [2.3 + .68 * q, 0, -6.55 + .68 * q], [olympiaStair.x, 0, olympiaStair.z + q],
        [olympiaStair.x + olympiaStair.length, -olympiaStair.drop, olympiaStair.z + q], [12.1, -.74, -6.55 + q], [14.1, -.74, -9.6 + q], [15.3, -.74, -13 + q]];
};
export function olympiaWalkAt(seat, t) {
    const points = olympiaWalk(seat);
    let total = 0;
    const segments = points.slice(1).map((b, i) => {
        const a = points[i];
        const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        total += d;
        return { a, b, d };
    });
    let remaining = limit(t) * total;
    for (const s of segments) {
        if (remaining <= s.d)
            return olympiaLocal(true, ...blend(s.a, s.b, remaining / s.d));
        remaining -= s.d;
    }
    return olympiaLocal(true, ...points.at(-1));
}
export function olympiaActor(action, seat, t) {
    if (action === 'olympiaUp' || action === 'olympiaDown') {
        const s = olympiaSample(action === 'olympiaUp' ? t : 1 - t), [x, y, z] = olympiaSeat(seat);
        return { x: s.x + x * Math.cos(s.yaw) + z * Math.sin(s.yaw), y: s.y + y, z: s.z - x * Math.sin(s.yaw) + z * Math.cos(s.yaw), yaw: s.yaw };
    }
    if (action === 'olympiaWalkTop' || action === 'olympiaBackTop' || action === 'olympiaVisit')
        return olympiaWalkAt(seat, action === 'olympiaWalkTop' ? t : action === 'olympiaBackTop' ? 1 - t : 1);
    const top = action === 'olympiaAlight' || action === 'olympiaWaitTop' || action === 'olympiaBoardTop';
    if (action === 'olympiaWait' || action === 'olympiaWaitTop')
        return olympiaLocal(top, ...olympiaQueue(seat));
    if (action === 'olympiaBoard' || action === 'olympiaBoardTop')
        return olympiaLocal(top, ...olympiaGate(seat, t));
    if (action === 'olympiaAlight' || action === 'olympiaAlightBase')
        return olympiaLocal(top, ...olympiaGate(seat, 1 - t));
    return undefined;
}
export function olympiaCap(x, z) {
    let cap = Infinity;
    for (let i = 1; i < olympiaSpan.length; i++) {
        const a = olympiaSpan[i - 1], b = olympiaSpan[i], ux = b[0] - a[0], uz = b[2] - a[2];
        const t = ((x - a[0]) * ux + (z - a[2]) * uz) / (ux * ux + uz * uz);
        if (t < 0 || t > 1)
            continue;
        const d = Math.hypot(x - a[0] - ux * t, z - a[2] - uz * t);
        if (d < 27)
            cap = Math.min(cap, a[1] + (b[1] - a[1]) * t - 10 + Math.max(0, d - 9) * 2.6);
    }
    return cap;
}
export const resortSites = {
    hotel: { place: 'cafe', stop: [32, -6], look: [43, -10], board: [34, -7.3], angle: .18, sign: 'ГОСТИНИЧНАЯ НАБЕРЕЖНАЯ',
        title: 'Отдыхает у гостиничной набережной', approach: 40, rest: 29 },
    lift: { place: 'hill', stop: [74, 90], look: [76, 95], board: [77, 87], angle: -2.74, sign: 'ОЛИМПИЯ · МАРШРУТЫ',
        title: 'Едет на подъёмнике к смотровой площадке', approach: 34, rest: 25 },
    park: { place: 'park', stop: [220, -45], look: [245, -48], board: [222, -46.5], angle: 0, sign: 'ПАРК · ВИД НА ОЗЕРО',
        title: 'Смотрит на озеро из парка', approach: 17, rest: 37 },
};
export const hotelLobby = { scene: 'resort-lobby', path: [[0, 2.52], [0, -1.62]], counter: [.23, -2.31], walkSeconds: 5 };
export const hotelRooms = [
    { number: 101, price: 22, color: 0x2e645c },
    { number: 102, price: 25, color: 0x694448 },
    { number: 103, price: 28, color: 0x344b71 },
];
export const hotelBedroom = { entry: [0, 2.18], step: [0, .10], stand: [.62, -.13], sleep: [1.47, -.24], bedY: .59 };
export const liftLine = {
    start: [resortSites.lift.stop[0], .06, resortSites.lift.stop[1]],
    top: [101.9, 23, 158],
};
// Cabin floor. The same span is sampled for the suspension cable and rider.
export function liftSpan(u) {
    const [x, y, z] = liftLine.start;
    const [a, b, c] = liftLine.top;
    if (u <= 0)
        return [x, y, z];
    if (u >= 1)
        return [a, b, c];
    return [x + (a - x) * u, y + (b - y) * u - 1.45 * Math.sin(Math.PI * u), z + (c - z) * u];
}
// The doors are open while the rider approaches and leaves the same station.
export function liftAt(phase) {
    const time = Math.max(0, Math.min(1, phase));
    const p = Math.max(0, Math.min(1, (.36 - Math.abs(time - .5)) / .36));
    const u = p * p * (3 - 2 * p);
    return liftSpan(u);
}
//# sourceMappingURL=resort-layout.js.map