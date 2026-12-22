import {offset,fixture,bay,milling,zones} from "./road-control.js?v=5.1"
import { sites } from "./sites.js?v=5.1";
import {plateauContact,region,height as villageHeight} from "./plateau-model.js?v=5.1";
import data from "./highway-data.js?v=5.1";

export const { points, start, bridges, turns, junctions } = data;
export const length = points.at(-1)[0];
export const surfaces = [
	"ASPHALT_DRY",
	"ASPHALT_WET",
	"ASPHALT_SNOW",
	"PACKED_SNOW",
	"DEEP_SNOW",
	"ICE",
	"GRAVEL",
	"CONCRETE",
	"GRASS",
	"ROCK",
];
const { sin, cos, hypot, floor, min, max } = Math;
const clamp = (t) => max(0, min(1, t));
const cells = new Map();
const key = (x, z) => floor(x / 32) * 65536 + floor(z / 32);
for (let i = 0; i < points.length - 1; i++) {
	const [, x, , z] = points[i];
	const k = key(x, z);
	if (!cells.has(k)) cells.set(k, []);
	cells.get(k).push(i);
}
export function at(s) {
	let lo = 0,
		hi = points.length - 1;
	while (hi - lo > 1) {
		const mid = (lo + hi) >> 1;
		if (points[mid][0] > s) hi = mid;
		else lo = mid;
	}
	const a = points[lo],
		b = points[hi],
		f = clamp((s - a[0]) / (b[0] - a[0]));
	return a.map((v, i) => v + (b[i] - v) * f);
}
export const stations = sites(at);
export function lotAt(x, z, margin = 0) {
	for (const site of stations) {
		if (
			Math.abs(x - site.X) > 80 + margin * 2 ||
			Math.abs(z - site.Z) > 80 + margin * 2
		)
			continue;
		const [u, v] = site.local(x, z);
		if (
			Math.abs(u) <= site.w + margin &&
			v >= 3 + margin * -1 &&
			v <= site.end + 2 + margin
		)
			return { site, u, v };
	}
}
export function apron(site, u, v) {
	const p = at(site.s + site.side * u);
	const [x, , z] = site.world(u, v);
	const lateral = Math.cos(p[4]) * (z - p[3]) - Math.sin(p[4]) * (x - p[1]);
	const t = clamp((v - 5) / 6);
	return position(p, lateral)[1] * (1 - t) + site.Y * t + 0.024;
}
export function position([s, x, y, z, a, , _grade, bank], d = 0, h = 0) {
	const crown = clamp((s - start) / 24) * clamp((length - s - 16) / 18);
	return [
		x - sin(a) * d,
		y + h + crown * (bank * d - 0.016 * Math.abs(d)),
		z + cos(a) * d,
	];
}
export function nearest(x, z, y) {
	let best = Infinity,
		id = -1,
		t = 0;
	const k = key(x, z);
	for (let i = -1; i <= 1; i++)
		for (let j = -1; j <= 1; j++) {
			const list = cells.get(k + i * 65536 + j);
			if (!list) continue;
			for (const n of list) {
				const a = points[n],
					b = points[n + 1],
					u = b[1] - a[1],
					v = b[3] - a[3];
				const f = clamp(((x - a[1]) * u + (z - a[3]) * v) / (u * u + v * v));
				const dy = y === undefined ? 0 : y - a[2] - (b[2] - a[2]) * f;
				const r = (x - a[1] - u * f) ** 2 + (z - a[3] - v * f) ** 2 + dy * dy;
				if (r < best) {
					best = r;
					id = n;
					t = f;
				}
			}
		}
	if (id < 0 || best > 1024) return null;
	const a = points[id],
		b = points[id + 1],
		p = a.map((v, i) => v + (b[i] - v) * t);
	const d = cos(p[4]) * (z - p[3]) - sin(p[4]) * (x - p[1]);
	return { p, d, id, distance: Math.sqrt(best) };
}
export function spanDepth(s) {
	for (const [a, b] of bridges)
		if (s > a && s < b) return Math.min(12, (s - a) * 0.42, (b - s) * 0.42);
	return 0;
}
export function relief(x, z) {
	const local = max(Math.abs(x), Math.abs(z)) < 2620;
	const grid = local ? data.local : data.far,
		step = local ? 20 : 150;
	const u = x / step + (grid.length - 1) / 2,
		v = z / step + (grid.length - 1) / 2;
	const i = floor(u),
		j = floor(v);
	const row = (r) => r[i] + (r[i + 1] - r[i]) * (u - i);
	return row(grid[j]) * (1 - v + j) + row(grid[j + 1]) * (v - j);
}
export function ground(x, z, bankEdge) {
	if(region(x,z)){
 // Keep the last 8 m of roadway in the exact DEM. Blend beyond the last wheel track.
 const margin=Math.min(x-1440,(2304-x)*9.67,z-720,1872-z);
 const blend=clamp(margin/29);
 const h=villageHeight(x,z);
 return blend*h+(1-blend)*relief(x,z);
 }
 const lot = lotAt(x, z, 36);
	const gap = z - bankEdge;
	let h = relief(x, z);
	const weight = clamp((gap - 8) / 135);
	h = -0.55 + (h + 0.55) * weight * weight * (3 - 2 * weight);
	const q = nearest(x, z);
	if (q && q.p[0] > start - 20) {
		if(Math.abs(q.p[0]-zones[1].s)<58&&q.d< -6){
 const f=clamp((Math.abs(q.d)-6)/9)*clamp((58-Math.abs(q.p[0]-zones[1].s))/9)
 h=Math.max(h,q.p[2]+f*6-.7)
 }
 const r = q.distance,
			base = q.p[2] - 0.48 - spanDepth(q.p[0]);
		const blend = clamp((r - 8) / 23);
		h = base + (h - base) * blend * blend * (3 - 2 * blend);
	}
	if (lot && lot.v > 2) {
		const { site, u, v } = lot;
		const gap = Math.max(0, Math.abs(u) - site.w - 6, v - site.end - 8);
		const weight = clamp(gap / 27);
		const floor = apron(site, u, v) - 0.53;
		if (!gap) return floor;
		h = floor + (h - floor) * weight * weight * (3 - 2 * weight);
	}
	return h;
}
export function opening(s, side) {
	return (
		(side===1&&bay(s)>0)||stations.some((l) => side === l.side && Math.abs(s - l.s) < l.w + 1) ||
		junctions.some((j) => j.side === side && Math.abs(s - j.s) < 7)
	);
}
export function wall(p, side) {
	const [x, y, z] = position(p, side * 14);
	return !(side===-1&&Math.abs(p[0]-zones[1].s)<57)&&!opening(p[0], side) && !spanDepth(p[0]) && relief(x, z) > y + 4;
}
export const railOffset = 4.52;
export function contact(x, y, z, radius = 0) {
	const lot = lotAt(x, z);
	if (lot && lot.v >= 3.6) {
		const { site, u, v } = lot,
			height = apron(site, u, v);
		if (Math.abs(height - y) < 4)
			return {
				id: site.id,
				s: site.s + site.side * u,
				d: 0,
				height,
				blocked: site.blocked(u, v, radius),
				obstacle: "fixture",
				type: "ASPHALT_WET",
			};
	}
	const q = nearest(x, z, y);
 if (region(x,z) && y>290) {
 const end=points.at(-1), beyond=(x-end[1])*Math.cos(end[4])+(z-end[3])*Math.sin(end[4]);
 const branch=q&&Math.abs(q.p[0]-8252)<7&&q.d<0;
 if(!q||q.distance>(branch?4.2:5.3)||q.p[0]>length-.1&&beyond>.01){
 const v=plateauContact(x,y,z,radius);
 if(v)return v;
 }
 }
	if (!q) return null;
	const { p, d, id } = q,
		lateral = Math.abs(d),
		height = position(p, d)[1]+milling(p[0],d);
	if (Math.abs(height - y) > 4 || hypot(x - p[1], z - p[3]) > 6 + radius+bay(p[0])*2)
		return null;
	const solid=fixture(p[0],d,radius)||(d>0&&bay(p[0])>0&&d+radius>railOffset+bay(p[0])*2.92)
 const blocked = solid||
 p[0] > start + 32 &&
		p[0] < length - 14 &&
		lateral + radius >= railOffset &&
		!opening(p[0], Math.sign(d));
	return {
		id,
		s: p[0],
		d,
		height,
		grade: p[6],
		bank: p[7],
		blocked,
		obstacle: solid?"fixture":blocked ? (wall(p, Math.sign(d)) ? "wall" : "rail") : null,
		type:
			lateral < 3.55
				? "ASPHALT_WET"
				: lateral < 4.1
					? "ASPHALT_SNOW"
					: "PACKED_SNOW",
	};
}

export function lane(s, direction) {
	const p = at(s);
	return {
		position: position(p,offset(s,direction)),
		heading: p[4]+Math.atan((offset(s+.4,direction)-offset(s-.4,direction))/.8) + (direction < 0 ? Math.PI : 0),
		width: 3.55,
		grade: p[6] * direction,
		curvature: p[5] * direction,
		distance: p[0],
	};
}
