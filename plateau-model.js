// Shared, deterministic physics and navigation. Does not depend on WebGL or active LOD.
import data from "./plateau-data.js?v=5.1";
export const { B: buildings, P: parking, R: roads, L: lifts, Q: places } = data;
const { hypot, abs, min, max, floor, cos, sin } = Math;

const decoded = atob(data.dem),
	grid = new Uint16Array(decoded.length / 2);
for (let i = 0; i < grid.length; i++)
	grid[i] = decoded.charCodeAt(i * 2) + 256 * decoded.charCodeAt(i * 2 + 1);
export const region = (x, z) => x >= 1440 && x < 2304 && z >= 720 && z < 1872;
export function height(x, z) {
	const u = max(0, min(335.999, (x - 1296) / 3)),
		v = max(0, min(383.999, (z - 720) / 3));
	const a = floor(u),
		b = floor(v),
		i = b * 337 + a,
		f = u - a,
		g = v - b;
	return (
		300 +
		0.02 *
			(f + g <= 1
				? grid[i] * (1 - f - g) + grid[i + 1] * f + grid[i + 337] * g
				: grid[i + 338] * (f + g - 1) +
					grid[i + 337] * (1 - f) +
					grid[i + 1] * (1 - g))
	);
}
export function inside(p, x, z) {
	let odd = false;
	for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
		const [a, b] = p[i],
			[c, d] = p[j];
		if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd;
	}
	return odd;
}
export function frame(p, j) {
	const [x, z] = p[j],
		[a, b] = p[(j + 1) % p.length],
		w = hypot(a - x, b - z),
		c = (a - x) / w,
		s = (b - z) / w;
	return {
		x,
		z,
		w,
		c,
		s,
		angle: Math.atan2(s, c),
		world: (u, v) => [x + c * u + s * v, z + s * u - c * v],
		local: (a, b) => [(a - x) * c + (b - z) * s, (a - x) * s - (b - z) * c],
	};
}
const cells = new Map(),
	key = (x, z) => floor(x / 24) * 2048 + floor(z / 24);
function insert(p, field, item, margin = 4) {
	const xs = p.map((a) => a[0]),
		zs = p.map((a) => a[1]);
	for (
		let i = floor((min(...xs) - margin) / 24);
		i <= floor((max(...xs) + margin) / 24);
		i++
	)
		for (
			let j = floor((min(...zs) - margin) / 24);
			j <= floor((max(...zs) + margin) / 24);
			j++
		) {
			const k = i * 2048 + j;
			if (!cells.has(k))
				cells.set(k, { walls: [], roads: [], lots: [], props: [] });
			cells.get(k)[field].push(item);
		}
}
export const slots = [],
	pois = [],
	lanes = [],
	footpaths = [];
export const tunnelY = (x) => 536.36263 + (x - 1771.42) * 0.034;
export const fixtures = [];
export function post(x, z, r = 0.16) {
	if (
		buildings.some(
			(b) => b.open && hypot(x - b.entry.x, z - b.entry.z) < 3.2 + r,
		)
	)
		return;
	const a = { x, z, r };
	fixtures.push(a);
	insert([[x, z]], "props", a, r + 2);
}
for (const lot of parking) {
	if (!lot.under) insert(lot.p, "lots", lot);
	for (const [i, [x, z, a]] of lot.slots.entries()) {
		slots.push({
			id: "P" + lot.id + "-" + i,
			x,
			z,
			a,
			accessible: i === 0,
			y: height(x, z),
			door: [x + 1.53 * sin(a), z - 1.53 * cos(a)],
		});
	}
}
export function parkingState() {
	const owners = new Map();
	function reserve(id, owner) {
		if (
			!owner ||
			!slots.some((s) => s.id === id) ||
			(owners.has(id) && owners.get(id).owner !== owner)
		)
			return false;
		owners.set(id, { owner, status: "reserved" });
		return true;
	}
	return {
		reserve,
		occupy(id, owner) {
			if (!reserve(id, owner)) return false;
			owners.get(id).status = "occupied";
			return true;
		},
		release(id, owner) {
			return owners.get(id)?.owner === owner && owners.delete(id);
		},
		state: (id) => owners.get(id)?.status ?? "free",
		find: (x, z) => slots.find((s) => hypot(x - s.x, z - s.z) < 1.55),
	};
}
for (const r of roads) {
	for (let j = 0; j < r.p.length - 1; j++) {
		const a = frame(r.p, j);
		if (!a.w) continue;
		const seg = { ...a, r, id: r.id + "-" + j, end: r.p[j + 1] };
		insert([r.p[j], r.p[j + 1]], "roads", seg, 14);
		(r.car ? lanes : footpaths).push(seg);
	}
}
export function nearestRoad(x, z, mode = "car") {
	let best = 1e6,
		a = null;
	for (const s of cells.get(key(x, z))?.roads ?? []) {
		if (
			mode === "tunnel"
				? !s.r.tunnel
				: s.r.tunnel || (mode === "car" && !s.r.car)
		)
			continue;
		const u = (x - s.x) * s.c + (z - s.z) * s.s,
			v = (x - s.x) * s.s - (z - s.z) * s.c;
		const d = hypot(v, max(-u, u - s.w, 0)) - s.r.w * 0.5;
		if (d < best) {
			best = d;
			a = s;
		}
	}
	return { d: best, seg: a };
}
for (const b of buildings) {
	b.edges = b.p.map((_, i) => frame(b.p, i));
	b.y = b.floor ?? height(b.x, b.z);
	if (b.id === 7225891) b.open = false;
	if (b.door) {
		const [i, x, z, w, d] = b.door,
			e = b.edges[i];
		b.entry = {
			...e,
			x,
			z,
			w,
			d,
			world: (u, v) => [x + e.c * u + e.s * v, z + e.s * u - e.c * v],
			local: (a, h) => [
				(a - x) * e.c + (h - z) * e.s,
				(a - x) * e.s - (h - z) * e.c,
			],
		};
		const [a, h] = b.entry.world(0, 1.8);
		pois.push({
			id: "plateau-" + b.id,
			name: b.name,
			type: b.style,
			position: [x, b.y, z],
			entrance: [a, height(a, h), h],
			locked: !b.open,
			policy: b.open ? "always" : "closed",
			interactions: b.open ? ["enter", "leave"] : [],
			navNode: nearestRoad(a, h, "all").seg?.id,
			parkingSlots: slots
				.filter((s) => hypot(s.x - x, s.z - z) < 100)
				.map((s) => s.id),
		});
	}
	if (b.style !== "station" && b.id !== 7225891) insert(b.p, "walls", b);
}
export function roomAt(x, z) {
	for (const b of cells.get(key(x, z))?.walls ?? []) {
		if (!b.open) continue;
		const [u, v] = b.entry.local(x, z);
		if (abs(u) < b.entry.w / 2 && v < 0 && v > -b.entry.d) return b;
	}
}
export function solid(x, z, r = 0.32, car = false) {
	const cell = cells.get(key(x, z));
	if (!cell) return false;
	for (const a of cell.props)
		if ((x - a.x) ** 2 + (z - a.z) ** 2 < (r + a.r) ** 2) return true;
	for (const b of cell.walls) {
		if (b.open && !car) {
			const [u, v] = b.entry.local(x, z),
				a = abs(u);
			if (
				a < b.entry.w / 2 - r - 0.08 &&
				v > -b.entry.d + r + 0.12 &&
				v <= r + 0.2
			) {
				if (v > -r - 0.18) {
					if (a < 1.22 - r) continue;
				} else {
					if (
						a > b.entry.w * 0.5 - 1.52 - r ||
						(v < -b.entry.d + 1.7 + r && a < 1.75 + r)
					)
						return true;
					continue;
				}
			}
		}
		if (inside(b.p, x, z) && !b.holes.some((p) => inside(p, x, z))) return true;
		for (const e of b.edges) {
			const u = (x - e.x) * e.c + (z - e.z) * e.s,
				v = (x - e.x) * e.s - (z - e.z) * e.c;
			if (max(-u, u - e.w, 0) ** 2 + v * v < (r + 0.095) ** 2) return true;
		}
	}
	return false;
}
export function plateauContact(x, y, z, r = 0) {
	if (!region(x, z) || y < 290) return null;
	const ground = height(x, z),
		ty = tunnelY(x);
	if (x >= 1769 && x < 2090 && z > 1150 && z < 1210 && abs(y - ty) < 3.6) {
		const { d, seg } = nearestRoad(x, z, "tunnel");
		if (
			seg &&
			x <= 2082.25 &&
			d < 2.5 &&
			(x < 1803 || x > 2048 || y < ground - 3)
		) {
			return {
				id: "plateau",
				street: seg.r.name,
				type: "ASPHALT_WET",
				height: ty,
				depth: 0,
				blocked: d + r > -0.06 && x > 1775 && x < 2079,
				obstacle: "fixture",
				tunnel: true,
			};
		}
	}
	const { d, seg } = nearestRoad(x, z),
		cell = cells.get(key(x, z));
	const lot = cell?.lots.find((l) => inside(l.p, x, z));
	const car = r > 0.52;
	const building = !car && roomAt(x, z);
	const paved = lot || d <= 0 || building || nearestRoad(x, z, "all").d <= 0;
	const depth = paved ? 0 : min(0.26, 0.025 + max(0, d) * 0.055);
	const h = building ? building.y + 0.045 : ground;
	return {
		id: "plateau",
		street: building?.name || seg?.r.name || "",
		height: h,
		type: paved ? "ASPHALT_WET" : depth > 0.12 ? "DEEP_SNOW" : "PACKED_SNOW",
		depth,
		blocked:
			solid(x, z, r, car) || (car && !lot && d > 3.65 - r) || abs(y - h) > 4,
		obstacle: "fixture",
		lot: lot?.id,
	};
}
export function describe(x, z) {
	const room = roomAt(x, z);
	if (room) return room.name + " · зал";
	const a = nearestRoad(x, z, "all");
	return (a.d < 8 && a.seg?.r.name) || "Роза Плато";
}
