import { landmarks } from "./sites.js?v=5.1";
export const zones = [
	{ id: "ROADWORK_A", s: landmarks.repair1, half: 40, stop: 78, side: 1 },
	{ id: "ROADWORK_B", s: landmarks.repair2, half: 53, stop: 92, side: -1 },
];
export const stranded = {
	id: "mountain_stranded_vaz_01",
	s: landmarks.stall.s,
	d: 5.25,
	persistent: true,
	engineRunning: false,
	headlights: false,
	hazardLights: true,
	fuel: 0,
	driverPresent: false,
	parkingBrake: true,
	autonomousDriving: false,
	snowAccumulation: 0.35,
	dirtIntensity: 0.55,
};
export const timing = {
	request: 1.55,
	prepare: 1.5,
	min: 9,
	group: 18,
	max: 32,
	yellow: 3,
	clear: 2.8,
	blocked: 32,
	detect: 66,
};
export const assigned = [2, 5, 8, 11];
const { abs, min, max } = Math;
export function offset(s, dir) {
	for (const z of zones) {
		const f = min(
			1,
			max(0, (z.stop - abs(s - z.s) - 3) / (z.stop - z.half - 8)),
		);
		if (f > 0) return 1.78 * (dir - (dir + z.side) * f * f * (3 - 2 * f));
	}
	return dir * 1.78;
}
export function bay(s) {
	return min(1, max(0, (38 - abs(s - stranded.s + 6)) / 13));
}
export function milling(s, d) {
	return d > 0
		? -0.052 * min(1, max(0, zones[0].half - abs(s - zones[0].s)))
		: 0;
}
export function fixture(s, d, r) {
	if (abs(s - stranded.s) < 2.13 + r && abs(d - stranded.d) < 0.86 + r)
		return true;
	for (const z of zones) {
		const t = abs(s - z.s);
		if (t < z.half + r && d * z.side > 0.31 - r) return true;
		for (const dir of [1, -1]) {
			const u = (s - z.s) * dir + z.stop;
			if (abs(u - 1) < 0.64 + r && abs(d - dir * 3.86) < 0.34 + r) return true;
			if (
				abs(d - dir * 3.99) < r + 0.13 &&
				[-184, -119, -77, -40, 2 * z.stop + 24].some(
					(x) => abs(u - x) < 0.18 + r,
				)
			)
				return true;
		}
	}
	return false;
}
export class Controller {
	constructor(zone, config = timing) {
		this.zone = zone;
		this.config = config;
		this.last = -1;
		this.phase = "IDLE";
		this.dir = 0;
		this.elapsed = 0;
		this.empty = 0;
		this.still = 0;
		this.wait = new Map();
		this.inside = [];
		this.queue = [[], []];
	}
	set(phase, dir = 0) {
		this.phase = phase;
		this.dir = dir;
		this.elapsed = 0;
	}
	green(dir) {
		return this.phase === "GREEN" && this.dir === dir;
	}
	tick(dt, actors) {
		const z = this.zone,
			c = this.config;
		this.elapsed += dt;
		const wait = new Map(),
			inside = [],
			q = [[], []];
		for (const a of actors) {
			const delta = (z.s - a.s) * a.dir,
				head = delta - a.length / 2 - z.stop;
			if (abs(a.s - z.s) < z.stop + a.length / 2) {
				inside.push(a);
				continue;
			}
			if (head < 0 || head > c.detect || a.away) continue;
			const age = (this.wait.get(a.id) ?? 0) + dt;
			wait.set(a.id, age);
			q[a.dir === 1 ? 0 : 1].push({ id: a.id, age, head });
		}
		this.wait = wait;
		this.inside = inside.map((a) => a.id);
		this.queue = q;
		for (const line of q) line.sort((a, b) => a.head - b.head);
		this.empty = inside.length ? 0 : this.empty + dt;
		this.still = inside.some((a) => abs(a.speed) < 0.13) ? this.still + dt : 0;
		if (this.still >= c.blocked) {
			if (this.phase !== "BLOCKED") this.set("BLOCKED");
			return;
		}
		if (
			this.phase === "BLOCKED" ||
			(inside.some((a) => a.dir !== this.dir) && this.phase !== "CLEARANCE")
		) {
			this.set("CLEARANCE");
			return;
		}
		if (this.phase === "CLEARANCE") {
			if (this.empty < c.clear || this.elapsed < c.clear) return;
			this.set("IDLE");
		}
		if (this.phase === "IDLE") {
			const [a, b] = q.map((l) => Math.max(0, ...l.map((v) => v.age)));
			if (!inside.length && max(a, b) >= c.request)
				this.set("RED_YELLOW", a === b ? -this.last : a > b ? 1 : -1);
			return;
		}
		const own = q[this.dir === 1 ? 0 : 1],
			other = q[this.dir === 1 ? 1 : 0];
		if (this.phase === "RED_YELLOW") {
			if (!own.length) {
				this.set("CLEARANCE");
				return;
			}
			if (this.elapsed >= c.prepare) {
				this.last = this.dir;
				this.set("GREEN", this.dir);
			}
		} else if (this.phase === "GREEN") {
			if (
				this.elapsed >= c.min &&
				(!own.length ||
					(other.length &&
						this.elapsed >= min(c.max, c.group + own.length * 2)))
			)
				this.set("YELLOW", this.dir);
		} else if (this.phase === "YELLOW" && this.elapsed >= c.yellow)
			this.set("CLEARANCE");
	}
	snapshot() {
		const { phase, dir, elapsed, inside, queue, empty, still, last } = this;
		return { phase, dir, elapsed, inside, queue, empty, still, last };
	}
	restore(state) {
		Object.assign(this, state);
		this.wait = new Map(this.queue.flat().map((a) => [a.id, a.age]));
	}
}
// Full-route trips use existing valley fleet identifiers. Visibility never advances the clock.
export class MountainTrips {
	constructor(road, saved) {
		this.road = road;
		this.controllers = zones.map((z) => new Controller(z));
		this.cars = assigned.map((id, i) => ({
			id,
			dir: i % 2 ? -1 : 1,
			s: [1120, 4080, 5800, 8180][i],
			length: 4.9,
			speed: 9,
			delay: 0.55 + (id % 5) * 0.28,
		}));
		if (saved?.version === 1) {
			this.cars = saved.cars;
			for (const [i, v] of saved.zones.entries())
				this.controllers[i].restore(v);
		}
	}
	snapshot() {
		return {
			version: 1,
			zones: this.controllers.map((c) => c.snapshot()),
			cars: this.cars.map((a) => ({ ...a })),
		};
	}
	step(h, players = []) {
		const all = [...this.cars, ...players];
		for (const c of this.controllers) c.tick(h, all);
		for (const a of this.cars) {
			if (a.arc !== undefined) {
				a.arc += h / 5;
				if (a.arc >= 1) {
					delete a.arc;
					a.dir *= -1;
				}
				continue;
			}
			let limit = 13,
				hard = Infinity;
			const stop = (space) => {
				space = max(0, space);
				hard = min(hard, space);
				limit = min(limit, Math.sqrt(4 * space));
			};
			for (const k of [0, 12, 24, 36]) {
				const p = this.road.at(a.s + k * a.dir);
				limit = min(limit, Math.sqrt(1.7 / (abs(p[5]) + 0.002)));
			}
			const end = a.dir === 1 ? this.road.length - 9 : 10;
			stop((end - a.s) * a.dir);
			for (const c of this.controllers) {
				const z = c.zone,
					t = (z.s - a.s) * a.dir,
					head = t - z.stop - a.length / 2;
				if (t < -z.stop - 5 || head > 110) continue;
				limit = min(
					limit,
					Math.sqrt((20 / 3.6) ** 2 + max(0, head - 12) * 3.2),
				);
				if (head >= 0) {
					if (!c.green(a.dir) || c.elapsed < a.delay) stop(head - 1.6);
				}
			}
			for (const v of all) {
				if (v === a) continue;
				const gap = (v.s - a.s) * a.dir;
				if (gap <= 0 || gap > 90) continue;
				const lateral = v.d ?? offset(v.s, v.dir);
				if (v.dir === a.dir || abs(lateral - offset(v.s, a.dir)) < 2.1) {
					stop(gap - (v.length + a.length) * 0.5 - 2.2);
				}
			}
			a.brake = limit < a.speed - 0.12 || limit < 0.2;
			a.speed = min(
				hard / h,
				max(a.speed - h * 3.4, min(limit, a.speed + h * 1.65)),
			);
			a.s += a.dir * a.speed * h;
			if (abs(end - a.s) < 0.015) {
				a.arc = 0;
				a.speed = 0;
			}
		}
	}
}
