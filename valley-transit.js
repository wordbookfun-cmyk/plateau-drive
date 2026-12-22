import { approach, rosa } from './rosa-data.js?v=5.1';
const points = (a) => a.map(p => [p[0], p[1]]);
const roads = [...approach.roads, ...rosa.roads].map(points);
export const valleyDay = 3600;
export const busStops = [
    { id: 'rail', title: 'Ж/д вокзал', waiting: [-1013.8, -967.5] },
    { id: 'hub', title: 'Роза Холл · BUS HUB', waiting: [326.24, 35.4] },
];
const service = (id) => points(approach.service[id]);
const road = (id) => roads[id];
const dedupe = (points) => points.filter((p, i) => !i || p[0] !== points[i - 1][0] || p[1] !== points[i - 1][1]);
const access = service(2).slice(0, 5);
const trunk = road(0);
const shared = trunk.findIndex(p => p[0] === access[0][0] && p[1] === access[0][1]);
export const busRoad = dedupe([
    ...access.reverse(), ...trunk.slice(shared),
    ...[2, 6, 17, 16, 10, 14, 9].flatMap(id => road(id).slice().reverse()),
    ...service(10), ...service(1).slice(0, 3),
]);
function lengthTable(points) {
    const length = [0];
    for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        length.push(length[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    return length;
}
export function lane(points, offset) {
    return points.map(([x, z], i) => {
        const a = points[Math.max(i - 1, 0)], b = points[Math.min(i + 1, points.length - 1)];
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [x - (b[1] - a[1]) * offset / d, z + (b[0] - a[0]) * offset / d];
    });
}
function makeLane(points, offset) {
    const line = lane(points, offset), distance = lengthTable(line);
    return { line, distance, meters: distance.at(-1) };
}
function at(route, progress) {
    const d = Math.max(0, Math.min(1, progress)) * route.meters;
    const { line, distance } = route;
    let first = 1, last = distance.length - 1;
    while (first < last) {
        const next = (first + last) >> 1;
        if (distance[next] < d)
            first = next + 1;
        else
            last = next;
    }
    const i = first, p = line[i - 1], q = line[i], beg = distance[i - 1], end = distance[i];
    const t = (d - beg) / (end - beg || 1);
    return { x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, angle: -Math.atan2(q[1] - p[1], q[0] - p[0]) };
}
const busLanes = [makeLane(busRoad, -1.32), makeLane(busRoad.slice().reverse(), -1.32)];
export const busRideSeconds = 260;
export const busDwell = 17;
export const busHeadway = 600;
export const busFirst = [1180, 1480];
export const busLast = [2980, 3280];
export function nextBus(tick, direction) {
    const start = tick - tick % valleyDay, first = busFirst[direction];
    const t = first + Math.max(0, Math.ceil((tick - start - first) / busHeadway)) * busHeadway;
    return t <= busLast[direction] ? start + t : undefined;
}
export function busAt(tick, direction) {
    const local = tick % valleyDay, first = busFirst[direction], last = busLast[direction];
    const depart = Math.min(last, first + Math.floor((local - first + busDwell) / busHeadway) * busHeadway);
    const elapsed = local - depart;
    if (depart < first || elapsed < -busDwell || elapsed > busRideSeconds + busDwell)
        return;
    const state = elapsed < 0 ? 'boarding' : elapsed >= busRideSeconds ? 'arrival' : 'moving';
    return { ...at(busLanes[direction], elapsed / busRideSeconds), state, departure: tick - local + depart };
}
export function busPassengerAt(tick, direction, seat) {
    const s = busAt(tick, direction);
    if (!s)
        return;
    const forward = 2.88 - Math.floor(seat / 2) * 1.24, aside = (seat % 2 ? 1 : -1) * .72;
    return { ...s, x: s.x + Math.cos(s.angle) * forward + Math.sin(s.angle) * aside,
        z: s.z - Math.sin(s.angle) * forward + Math.cos(s.angle) * aside };
}
const carSections = [
    road(12), road(4),
].flatMap(points => [makeLane(points, -2.03), makeLane(points.slice().reverse(), -2.03)]);
export function carsAt(tick) {
    return carSections.flatMap((l, j) => {
        const count = j < 4 ? 3 : 2;
        return Array.from({ length: count }, (_, i) => {
            const u = ((tick * 9.1 / l.meters + j * .213 + i / count) % 1 + 1) % 1;
            return { id: j * 3 + i, ...at(l, u), fade: Math.min(1, u * 32, (1 - u) * 32) };
        });
    });
}
//# sourceMappingURL=valley-transit.js.map