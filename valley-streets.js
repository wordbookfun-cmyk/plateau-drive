import { approach, rosa } from './rosa-data.js?v=5.1';
export const valleyFronts = {
    3551988: { title: 'RADISSON', plaster: 0xf1d1ac, base: 0xad7761, tile: 0x735747, accent: 0x462b32, rhythm: 3.54, form: 'arcade', balcony: 2 },
    1825850: { title: 'GOLDEN TULIP', plaster: 0xe8d5ba, base: 0x67818a, tile: 0x433f47, accent: 0x33516b, rhythm: 3.16, form: 'lintel', balcony: 4 },
    113049916: { title: 'TULIP INN', plaster: 0xe2c9af, base: 0xb98b69, tile: 0x735745, accent: 0x6d5440, rhythm: 3.35, form: 'lintel', balcony: 3 },
    113049937: { title: 'PARK INN', plaster: 0xe0b5a6, base: 0x956b61, tile: 0x65464c, accent: 0x43514d, rhythm: 3.36, form: 'arcade', balcony: 4 },
    113049949: { title: 'ЭРБЕЛИЯ', plaster: 0xe8c4aa, base: 0x9e6c57, tile: 0x824939, accent: 0x6a4040, rhythm: 3.72, form: 'arcade', balcony: 2 },
    113049896: { title: 'ФРИСТАЙЛ', plaster: 0xe1bb99, base: 0xbb7359, tile: 0x7b4637, accent: 0x633e37, rhythm: 3.31, form: 'arcade', balcony: 2 },
    113049877: { title: 'ДЕЛОВОЙ ЦЕНТР', plaster: 0xc3ced4, base: 0x7a94a1, tile: 0x47535f, accent: 0x404c64, rhythm: 2.81, form: 'office', balcony: 12 },
    6076363: { title: 'ВАЛЬСЕТ 1', plaster: 0xe4c7ab, base: 0xb7846d, tile: 0x81553f, accent: 0x57433a, rhythm: 3.29, form: 'lodge', balcony: 3 },
    3551989: { title: 'ВАЛЬСЕТ 2', plaster: 0xf0d2b4, base: 0xaa664e, tile: 0x7f4940, accent: 0x554743, rhythm: 3.29, form: 'lodge', balcony: 3 },
    6076362: { title: 'ВАЛЬСЕТ 3', plaster: 0xd8bb9c, base: 0xb57961, tile: 0x734a42, accent: 0x5d4a40, rhythm: 3.09, form: 'lodge', balcony: 2 },
    113049930: { title: 'ВАЛЬСЕТ 4', plaster: 0xdec8af, base: 0xb17a63, tile: 0x755648, accent: 0x63463b, rhythm: 3.25, form: 'lodge', balcony: 3 },
    3429952: { title: 'ВАЛЬСЕТ 5', plaster: 0xe7c9ad, base: 0xb2735e, tile: 0x835341, accent: 0x655049, rhythm: 3.11, form: 'lodge', balcony: 2 },
};
function sep(x, z, a, b) {
    const u = b[0] - a[0], v = b[1] - a[1];
    const s = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1)));
    return Math.hypot(x - a[0] - u * s, z - a[1] - v * s);
}
function near(x, z, p, closed) {
    let d = Infinity;
    for (let i = closed ? 0 : 1; i < p.length; i++)
        d = Math.min(d, sep(x, z, p[(i + p.length - 1) % p.length], p[i]));
    return d;
}
function inside(x, z, p) {
    let b = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [a, c] = p[i], [d, e] = p[j];
        if ((c > z) !== (e > z) && x < (d - a) * (z - c) / (e - c) + a)
            b = !b;
    }
    return b;
}
const solids = [...rosa.buildings.map(b => b.outline), ...approach.east.map(b => b.outline), approach.station, approach.alpika, approach.garage];
const water = [...rosa.river[0], ...rosa.river[1].slice().reverse()];
const corridors = [
    ...[...rosa.roads, ...approach.roads].map(p => ({ p, gap: 6.6 })),
    ...approach.service.map(p => ({ p, gap: 4.75 })),
    ...[...rosa.lanes, ...approach.walks].map(p => ({ p, gap: 3.7 })),
    ...approach.rails.map(p => ({ p, gap: 3.8 })),
];
export function safeYard(x, z, r) {
    return ![...solids, water, rosa.lake, approach.bus].some(p => inside(x, z, p) || near(x, z, p, true) < r + .7) &&
        corridors.every(({ p, gap }) => near(x, z, p, false) > r + gap);
}
const source = [...rosa.buildings.filter(b => b.id === 389834742 || b.id === 742171309 || valleyFronts[b.id]).map(b => ({ id: b.id, outline: b.outline })),
    { id: -1, outline: approach.station }, { id: -2, outline: approach.garage }];
function buildYards() {
    const yards = [];
    for (const b of source) {
        const p = b.outline, center = [p.reduce((s, a) => s + a[0], 0) / p.length, p.reduce((s, a) => s + a[1], 0) / p.length];
        const edges = p.map((a, i) => {
            const q = p[(i + 1) % p.length], u = q[0] - a[0], v = q[1] - a[1], length = Math.hypot(u, v);
            const x = (a[0] + q[0]) / 2, z = (a[1] + q[1]) / 2;
            const side = (x - center[0]) * (-v) + (z - center[1]) * u >= 0 ? 1 : -1;
            return { a, u, v, length, side, score: Math.min(...rosa.river.map(p => near(x, z, p, false))) };
        }).filter(e => e.length > 9).sort((a, b) => b.score - a.score);
        let count = 0;
        for (const e of edges)
            for (const along of [.53, .30, .72])
                for (const out of [7.8, 10, 14.6, 18]) {
                    if (count >= 2)
                        continue;
                    const r = count === 0 ? 4.3 : 3.9;
                    const x = e.a[0] + e.u * along - e.side * e.v / e.length * out, z = e.a[1] + e.v * along + e.side * e.u / e.length * out;
                    if (!safeYard(x, z, r) || yards.some(y => Math.hypot(y.x - x, y.z - z) < y.radius + r + 1.5))
                        continue;
                    yards.push({ x, z, angle: -Math.atan2(e.v, e.u), radius: r, kind: count++ === 0 ? 'service' : 'garden', building: b.id });
                }
    }
    return yards;
}
export const valleyYards = buildYards();
export function freeStreetObject(x, z, r) {
    return ![...solids, water, rosa.lake, approach.bus].some(p => inside(x, z, p) || near(x, z, p, true) < r + .32) &&
        [...rosa.roads, ...approach.roads].every(p => near(x, z, p, false) > 4.15 + r) &&
        approach.service.every(p => near(x, z, p, false) > 2.96 + r) &&
        rosa.bridges.every(p => near(x, z, p, false) > 4.3 + r);
}
export const quayParkingRefs = [{ bank: 0, x: -244 }, { bank: 0, x: -30 }, { bank: 0, x: 188 }, { bank: 1, x: -267 }, { bank: 1, x: -59 }, { bank: 1, x: 217 }];
export function quayPoint(bank, x, offset) {
    const line = rosa.river[bank], side = bank ? 1 : -1;
    const i = Math.max(1, line.findIndex(p => p[0] >= x));
    const a = line[i - 1], b = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, z = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    return { p: [x - side * tz * offset, z + side * tx * offset], tx, tz };
}
const quayLampPositions = rosa.river.map((bank, k) => bank.flatMap((b, i) => {
    const a = bank[i - 1];
    if (!a || b[0] < -735 || b[0] > 523)
        return [];
    const dx = b[0] - a[0], dz = b[1] - a[1], w = Math.hypot(dx, dz), steps = Math.ceil(w / 2.5);
    if (w <= 7)
        return [];
    return Array.from({ length: Math.ceil(steps / 6) }, (_, j) => {
        const u = (j * 6 + .5) / steps, side = k ? 1 : -1;
        return [a[0] + u * dx - side * dz / w, a[1] + u * dz + side * dx / w];
    });
}));
function parkingByFence(bank, x) {
    const side = bank ? 1 : -1;
    for (const dx of [0, 2, -2, 4, -4, 6, -6, 8, -8, 11, -11, 14, -14, 18, -18, 22, -22, 27, -27, 35, -35])
        for (const offset of [2.10, 2.28, 2.02, 2.42]) {
            const k = quayPoint(bank, x + dx, offset), [a, b] = k.p;
            const ok = [-2.47, -1.52, -.52, .52, 1.52, 2.47].every(t => [-.59, 0, .68].every(v => {
                const u = a + k.tx * t - side * k.tz * v, z = b + k.tz * t + side * k.tx * v;
                return freeStreetObject(u, z, .27) && quayLampPositions[bank].every(([l, m]) => Math.hypot(l - u, m - z) > .52);
            }));
            if (ok)
                return { p: k.p, tx: k.tx * (bank ? -1 : 1), tz: k.tz * (bank ? -1 : 1), offset, accessX: x + dx, bank };
        }
    throw Error('No clearance beside quay railing ' + bank + '/' + x);
}
export const quayParking = quayParkingRefs.map(r => parkingByFence(r.bank, r.x));
export const furniture = rosa.river.flatMap((bank, i) => {
    const list = [];
    const side = i ? 1 : -1;
    let until = 12;
    for (let j = 1; j < bank.length; j++) {
        const a = bank[j - 1], b = bank[j], dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz);
        if (span < 2)
            continue;
        const tx = dx / span, tz = dz / span;
        for (; until < span - 2.6; until += 27) {
            if (until < 3)
                continue;
            const x = a[0] + until * tx - side * 1.93 * tz, z = a[1] + until * tz + side * 1.93 * tx;
            if (x < -552 || x > 417)
                continue;
            const binX = x + tx * 1.95, bInZ = z + tz * 1.95;
            const clear = [-1.31, 0, 1.31].every(d => freeStreetObject(x + d * tx, z + d * tz, .46));
            if (clear && freeStreetObject(binX, bInZ, .34) && quayParking.every(d => d.bank !== i || Math.min(Math.hypot(d.p[0] - x, d.p[1] - z), Math.hypot(d.p[0] - binX, d.p[1] - bInZ)) > 4.75) && list.every(s => Math.hypot(x - s.x, z - s.z) > 13))
                list.push({ x, z, angle: Math.atan2(-tz, tx) + (i ? 0 : Math.PI), tx, tz, bank: i, binX, binZ: bInZ });
        }
        until = Math.max(2, until - span);
    }
    return list;
});
// Surveyed centerlines remain the reference for schedules and save replay.
// A separate presentation network reserves the width of the actual carriageway.
const rawRoads = [...approach.roads, ...rosa.roads, ...approach.service].map(p => p.map(([x, z]) => [x, z]));
// The supermarket is its expanded, playable footprint, not just the
// surveyed gallery polygon. Keep all street fixtures outside the live shell.
export const marketStreetSite = { x: -441.415, z: -280.535, a: 2.15711873, w: 18.76, d: 16.60 };
export function marketStreetPoint(u, v) {
    const { x, z, a } = marketStreetSite;
    return [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)];
}
const liveMarket = [
    [-19.0, -16.88], [19.0, -16.88], [19.0, 17.20], [-19.0, 17.20],
].map(([u, v]) => marketStreetPoint(u, v));
const [accessA, accessB] = rawRoads[16];
const dxJoin = accessB[0] - accessA[0], dzJoin = accessB[1] - accessA[1], joinL = Math.hypot(dxJoin, dzJoin);
const marketRoadJoin = [accessA[0] + dxJoin * 9.90 / joinL, accessA[1] + dzJoin * 9.90 / joinL];
export const marketServiceRoad = [
    rawRoads[34][0],
    ...[[-14, -29.7], [14, -28.2], [20, -26.0], [25, -20.4], [28.8, -12], [33.2, -9.1], [38.6, -9.0], [45, -14], [51.5, -21.5], [58.2, -26], [64.7, -30.7], [68.5, -37.5]]
        .map(([u, v]) => marketStreetPoint(u, v)),
    marketRoadJoin,
];
export const marketServiceCrossing = { road: 34, leg: 2, along: 14.1 };
export const marketServiceWalk = [
    [0.04, -24.9], [-11.6, -24.1], [-20.65, -22.2], [-20.68, -16.7], [-20.62, 14.4], [-20.55, 18.65], [-19.16, 20.05], [-11.38, 20.10],
].map(([u, v]) => marketStreetPoint(u, v));
const hardRoadEdges = [...solids, ...approach.gallery.slice(1), liveMarket]
    .map(p => ({ p, l: Math.min(...p.map(v => v[0])), r: Math.max(...p.map(v => v[0])),
    t: Math.min(...p.map(v => v[1])), b: Math.max(...p.map(v => v[1])) }));
function roadClearance(x, z, limit = 20) {
    let d = limit;
    for (const { p, l, r, t, b } of hardRoadEdges) {
        if (x < l - d || x > r + d || z < t - d || z > b + d)
            continue;
        if (inside(x, z, p))
            return -near(x, z, p, true);
        d = Math.min(d, near(x, z, p, true));
    }
    return d;
}
function roadClosest(p, target) {
    let result = p[0], best = Infinity;
    for (let i = 1; i < p.length; i++) {
        const [x, z] = p[i - 1], [a, b] = p[i], dx = a - x, dz = b - z;
        const t = Math.max(0, Math.min(1, ((target[0] - x) * dx + (target[1] - z) * dz) / (dx * dx + dz * dz || 1)));
        const px = x + t * dx, pz = z + t * dz, d = Math.hypot(px - target[0], pz - target[1]);
        if (d < best) {
            best = d;
            result = [px, pz];
        }
    }
    return { p: result, d: best };
}
const linkedEnds = {
    18: [24, 1], 19: [9, 1], 23: [9, 1], 31: [14, 1],
};
const turnoutRoads = new Set([13, 22, 26, 27, 29, 30, 32]);
function roadSamples(p) {
    const src = [];
    let along = 0;
    for (let j = 1; j < p.length; j++) {
        const [x, z] = p[j - 1], [a, b] = p[j], d = Math.hypot(a - x, b - z);
        if (d < .02)
            continue;
        const n = Math.max(1, Math.ceil(d / 1.42));
        for (let i = 0; i < n; i++)
            src.push({ x: x + (a - x) * i / n, z: z + (b - z) * i / n, along: along + i * d / n });
        along += d;
    }
    src.push({ x: p.at(-1)[0], z: p.at(-1)[1], along });
    return src.map((q, i) => {
        const a = src[Math.max(0, i - 1)], b = src[Math.min(src.length - 1, i + 1)], d = Math.hypot(a.x - b.x, a.z - b.z) || 1;
        return { ...q, nx: (a.z - b.z) / d, nz: (b.x - a.x) / d, need: 0 };
    });
}
const gapFor = (id) => (id < 18 ? 3.85 : 2.725) + .42;
function connectorSafe(a, b, id) {
    return Array.from({ length: 22 }, (_, i) => {
        const t = i / 21;
        return roadClearance(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) >= gapFor(id);
    }).every(Boolean);
}
export const auditedRoads = rawRoads.map((raw, id) => {
    const p = id === 34 ? marketServiceRoad.slice() : raw.slice(), link = linkedEnds[id], radius = gapFor(id);
    // Service carriageways end at the property boundary. The final metres are
    // the loading apron, not another road underneath the property.
    if (id === 22) {
        const [x, z] = p.at(-1), [a, b] = p.at(-2), d = Math.hypot(x - a, z - b);
        p[p.length - 1] = [x + (a - x) * 6.4 / d, z + (b - z) * 6.4 / d];
    }
    if (id === 23) {
        const [x, z] = p[0], [a, b] = p[1], d = Math.hypot(x - a, z - b);
        p[0] = [x + (a - x) * 5.9 / d, z + (b - z) * 5.9 / d];
    }
    let end = id === 34 ? 'linked' : turnoutRoads.has(id) ? 'access' : 'junction';
    if ([0, 1, 4].includes(id))
        end = 'beyond-map';
    if (link) {
        const [other, side] = link, a = side ? p.at(-1) : p[0], q = roadClosest(rawRoads[other], a);
        if (q.d > 1.1 && q.d < 23 && connectorSafe(a, q.p, id)) {
            if (side)
                p.push(q.p);
            else
                p.unshift(q.p);
            end = 'linked';
        }
    }
    const samples = roadSamples(p);
    let before = 0, after = 0;
    for (const q of samples) {
        if (roadClearance(q.x, q.z) >= radius)
            continue;
        before++;
        for (let i = 1; i <= 31 && !q.need; i++) {
            for (const sign of [-1, 1]) {
                const delta = i * .29 * sign;
                if (roadClearance(q.x + q.nx * delta, q.z + q.nz * delta) >= radius + .25) {
                    q.need = delta;
                    break;
                }
            }
        }
    }
    const needs = samples.filter(q => q.need);
    const points = samples.map(q => {
        let offset = q.need;
        for (const v of needs) {
            const t = Math.abs(q.along - v.along) / (20 + Math.abs(v.need) * 1.65);
            if (t >= 1)
                continue;
            const gain = v.need * (1 - t * t * (3 - 2 * t));
            if (Math.abs(gain) > Math.abs(offset))
                offset = gain;
        }
        const point = (s) => [q.x + q.nx * s, q.z + q.nz * s];
        if (roadClearance(...point(offset)) < radius) {
            const s = Math.sign(offset) || 1;
            for (let j = 1; j <= 31; j++) {
                if (roadClearance(...point(offset + s * j * .27)) >= radius + .17) {
                    offset += s * j * .27;
                    break;
                }
                if (!q.need && roadClearance(...point(offset - s * j * .27)) >= radius + .17) {
                    offset -= s * j * .27;
                    break;
                }
            }
        }
        const out = point(offset);
        if (roadClearance(...out) < radius)
            after++;
        return out;
    });
    return { id, main: id < 18, width: id < 18 ? 7.7 : 5.45, points, source: samples.map(q => [q.x, q.z]), end, before, after };
});
export function roadSurfaceClear(x, z, r = .14) { return roadClearance(x, z) > r; }
export function auditedRoadPlot(x, z, r, except = -1) {
    for (const g of auditedRoads) {
        if (g.id === except)
            continue;
        const range = r + g.width / 2;
        for (let j = 1; j < g.points.length; j++) {
            const a = g.points[j - 1], b = g.points[j];
            if ((x < Math.min(a[0], b[0]) - range || x > Math.max(a[0], b[0]) + range || z < Math.min(a[1], b[1]) - range || z > Math.max(a[1], b[1]) + range))
                continue;
            if (sep(x, z, a, b) < range)
                return false;
        }
    }
    return true;
}
const warped = auditedRoads.flatMap(g => g.points.slice(1).map((b, i) => ({ a: g.source[i], b: g.source[i + 1], p: g.points[i], q: b, id: g.id })))
    .filter(p => Math.hypot(p.a[0] - p.p[0], p.a[1] - p.p[1]) + Math.hypot(p.b[0] - p.q[0], p.b[1] - p.q[1]) > .055);
export function auditedRoadOffset(x, z, roadId) {
    let d = 5.10, dx = 0, dz = 0;
    for (const item of warped) {
        if (roadId !== undefined && roadId !== item.id)
            continue;
        const { a, b, p, q } = item;
        const u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1)));
        const gap = Math.hypot(x - a[0] - t * u, z - a[1] - t * v);
        if (gap >= d)
            continue;
        d = gap;
        dx = p[0] - a[0] + t * (q[0] - p[0] - u);
        dz = p[1] - a[1] + t * (q[1] - p[1] - v);
    }
    return { x: x + dx, z: z + dz, dx, dz };
}
export const stationPlatform = { x: -1018.62, z: -972.70, angle: .583, busX: -1012.29, busZ: -967.73 };
//# sourceMappingURL=valley-streets.js.map