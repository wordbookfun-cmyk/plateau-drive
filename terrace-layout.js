// One shared set of anchors for Recast approaches and the 3D terrace furniture.
const x = -17.4, z = 83.5;
const angle = Math.atan2(83.5 - 81.29, -30.36 + 17.4);
const cos = Math.cos(angle), sin = Math.sin(angle);
function point(u, v) {
    return [x + cos * u + sin * v, z - sin * u + cos * v];
}
const centers = [3.35, 9.45];
export const terraceTables = centers.map(u => point(u, .73));
export const deckEntry = point(.5, 5.85);
export function chairAt(seat) {
    const u = centers[Math.floor(seat / 2)] ?? centers[0];
    const side = seat % 2 === 0 ? -1 : 1;
    const chair = u + side * .94;
    return { seat, point: point(chair, .73), back: point(chair + side * .25, .73),
        aisle: point(chair, 2.72), table: point(u, .73) };
}
export function terraceFloor(a, b) {
    const dx = a - x, dz = b - z;
    const u = cos * dx - sin * dz, v = sin * dx + cos * dz;
    const ramp = (d) => { const f = Math.max(0, Math.min(1, d / .36)); return f * f * (3 - 2 * f); };
    return .16 * ramp(u + .25) * ramp(13.45 - u) * ramp(5.58 - Math.abs(v));
}
//# sourceMappingURL=terrace.js.map