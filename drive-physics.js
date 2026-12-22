import { bay, zones } from "./road-control.js?v=5.1";
import { Tank } from "./fuel.js?v=5.1";
import {
	contact,
	lane,
	at,
	start,
	length,
	railOffset,
} from "./highway-model.js?v=5.1";
const { sin, cos, abs, min, max, sign, hypot, tanh } = Math;
export const clamp = (x, a, b) => min(b, max(a, x));
export const step = 1 / 120;
// SI units. Axle offsets in the scanned mesh are independent of drivetrain tuning.
function spec(
	id,
	name,
	drive,
	mass,
	torque,
	base,
	track,
	radius,
	clearance,
	final,
	gears,
	axles,
	color,
	eye,
	spring,
	drag,
	absBrake = false,
) {
	return {
		id,
		name,
		drive,
		mass,
		torque,
		base,
		track,
		radius,
		clearance,
		final,
		gears,
		axles,
		color,
		eye,
		spring,
		drag,
		absBrake,
	};
}
export const fleet = [
	spec(
		"lada-niva",
		"Нива 1600",
		"AWD",
		1150,
		118,
		2.2,
		1.43,
		0.335,
		0.22,
		5.04,
		[3.24, 1.99, 1.29, 1],
		[1.2, -0.99, 0.334, 0.72],
		"#31513e",
		1.39,
		74,
		0.69,
	),
	spec(
		"mercedes-w212",
		"Mercedes E 350",
		"RWD",
		1685,
		370,
		2.874,
		1.6,
		0.33,
		0.14,
		2.82,
		[4.38, 2.86, 1.92, 1.37, 1, 0.82, 0.73],
		[1.572, -1.292, 0.33, 0.802],
		"#222a32",
		1.18,
		92,
		0.36,
		true,
	),
	spec(
		"vaz-2105",
		"ВАЗ-2105",
		"RWD",
		995,
		94,
		2.424,
		1.34,
		0.288,
		0.17,
		4.1,
		[3.67, 2.1, 1.36, 1],
		[1.47, -0.856, 0.269, 0.66],
		"#681f2b",
		1.23,
		78,
		0.5,
	),
	spec(
		"lada-priora",
		"Lada Priora",
		"FWD",
		1088,
		145,
		2.492,
		1.41,
		0.29,
		0.165,
		3.7,
		[3.64, 1.95, 1.36, 0.94, 0.78],
		[1.285, -1.33, 0.321, 0.71],
		"#a5a9b0",
		1.2,
		106,
		0.41,
		true,
	),
	spec(
		"bmw-e34",
		"BMW 525i",
		"RWD",
		1480,
		245,
		2.761,
		1.47,
		0.316,
		0.14,
		3.23,
		[4.23, 2.52, 1.66, 1.22, 1],
		[1.522, -1.245, 0.324, 0.73],
		"#19324b",
		1.17,
		128,
		0.39,
		true,
	),
];
export function surface(x, y, z) {
	const q = contact(x, y, z);
	if (!q) return { height: 0.035, mu: 0.45, depth: 0.055, type: "снег" };
	const d = abs(q.d ?? 0),
		s = q.s ?? length;
	const depth =
		q.depth ??
		(q.d > 0 && bay(s) > 0
			? 0.045
			: q.id === "plateau"
				? 0.055
				: max(0, d - 3.48) * (0.21 + 0.1 * sin(s * 0.31)));
	const ice =
		q.id === "plateau"
			? !q.depth && !q.tunnel && sin(x * 0.043 + z * 0.061) > 0.975
			: s > start && sin(s * 0.029 + d * 0.08) > 0.985 && sin(s * 0.013) > 0.2;
	return {
		...q,
		cover: q.type,
		depth,
		mu: depth > 0.12 ? 0.23 : depth > 0.025 ? 0.36 : ice ? 0.17 : 0.69,
		type:
			depth > 0.12
				? "сугроб"
				: depth > 0.025
					? "снег"
					: ice
						? "лёд"
						: "асфальт",
	};
}
// The city query exposes occupancy only. Find the first boundary on this
// step, then bisect the two edges of its free semicircle for the normal.
function boundary(x, z, px, pz, clear) {
	const dx = x - px,
		dz = z - pz;
	if (!clear(px, pz)) return null;
	let lo = 0,
		hi = 1;
	for (let i = 0; i < 9; i++) {
		const t = (lo + hi) * 0.5;
		if (clear(px + t * dx, pz + t * dz)) lo = t;
		else hi = t;
	}
	const bx = px + lo * dx,
		bz = pz + lo * dz;
	const open = (a) => clear(bx + 0.045 * cos(a), bz + 0.045 * sin(a));
	let center = Math.atan2(-dz, -dx);
	if (!open(center)) {
		for (let i = 0; i < 8 && !open(center); i++) center += Math.PI / 4;
		if (!open(center)) return null;
	}
	function edge(dir) {
		let a = 0,
			b = Math.PI;
		for (let i = 0; i < 8; i++) {
			const mid = (a + b) / 2;
			if (open(center + dir * mid)) a = mid;
			else b = mid;
		}
		return a;
	}
	const angle = center + (edge(1) - edge(-1)) / 2;
	const nx = cos(angle),
		nz = sin(angle);
	return { nx, nz, depth: max(0, (bx - x) * nx + (bz - z) * nz) };
}

// Inward unit normal in world space. Use the contact point velocity,
// including yaw. Friction is bounded by the normal impulse, so a sustained
// scrape cannot drain a fixed fraction of forward speed every 1/120 s.
function resolve(b, dx, nx, nz, C, S) {
	const x = C * nx + S * nz,
		z = C * nz - S * nx;
	const arm = dx * z,
		inertia = 0.27 * b.c.base ** 2;
	const approach = -(b.u * x + b.v * z + arm * b.w);
	if (approach <= 0) return;
	const rebound = 0.09 * max(0, approach - 0.6);
	const impulse = (approach + rebound) / (1 + (arm * arm) / inertia);
	// Bound the yaw kick from a high-speed glancing blow.
	const dw = clamp((arm * impulse) / inertia, -1.35, 1.35);
	const normal = approach + rebound - arm * dw;
	const friction = clamp(b.u * z - b.v * x, -0.18 * normal, 0.18 * normal);
	b.u += x * normal - z * friction;
	b.v += z * normal + x * friction;
	b.w += dw;
	if (approach > 0.35) {
		b.impact = 0.28;
		b.impactScale = clamp(approach / 7, 0.06, 1);
	}
}
export class Car {
	constructor(c, s = 400) {
		const {
			position: [x, y, z],
			heading: a,
		} = lane(s, 1);
		Object.assign(this, {
			c,
			x,
			y,
			z,
			a,
			u: 0,
			v: 0,
			w: 0,
			steer: 0,
			steerRate: 0,
			gas: 0,
			brake: 0,
			rpm: 850,
			gear: 1,
			manual: false,
			on: true,
			shift: 0,
			odo: 0,
			tank: new Tank(c.id, c.id),
			ignition: true,
			roll: 0,
			pitch: 0,
			lift: 0,
			dy: 0,
			dp: 0,
			dr: 0,
			ax: 0,
			az: 0,
			s,
			impact: 0,
		});
		this.wheels = [1, -1].flatMap((end) =>
			[-1, 1].map((side) => ({
				x: (end * c.base) / 2,
				z: (side * c.track) / 2,
				front: end > 0,
				spin: 0,
				omega: 0,
				travel: 0,
			})),
		);
	}
	get fuel() {
		return this.tank.liters;
	}
	change(g) {
		if (g === this.gear || g < -1 || g > this.c.gears.length || g * this.u < -1)
			return;
		this.gear = g;
		this.shift = this.c.id === "bmw-e34" ? 0.5 : 0.23;
	}
	tick(input, free = () => true) {
		const h = step,
			{ c, u, v, w, a, wheels } = this,
			m = c.mass,
			C = cos(a),
			S = sin(a);
		const approach = (x, t, k) => x + clamp(t - x, -k * h, k * h);
		if (c.id === "bmw-e34") {
			// Rate-limited critically damped steering rack, integrated at 120 Hz.
			// Keep extra lock available when countersteering at speed.
			const slide = clamp((abs(v) - 0.45) / max(2, abs(u) * 0.22), 0, 1);
			const target =
				input.turn * min(0.59, 0.58 / (1 + 0.006 * u * u) + slide * 0.29);
			const restoring = !input.turn || this.steer * input.turn < 0;
			const rate = restoring ? 2.95 : 1.88;
			const response = restoring ? 33 : 24;
			const error = target - this.steer;
			const desiredRate = clamp(
				this.steerRate + h * response * (response * error - 2 * this.steerRate),
				-rate,
				rate,
			);
			this.steerRate = approach(
				this.steerRate,
				desiredRate,
				restoring ? 36 : 24,
			);
			this.steer += h * this.steerRate;
			if (abs(error) < 0.00008 && abs(this.steerRate) < 0.001) {
				this.steer = target;
				this.steerRate = 0;
			}
		} else
			this.steer = approach(
				this.steer,
				(input.turn * 0.58) / (1 + 0.006 * u * u),
				input.turn ? 1.65 : 2.5,
			);
		const idleOffset = this.tank.prepare(this, h);
		this.gas = approach(this.gas, this.on ? input.gas : 0, 4);
		this.brake = approach(this.brake, input.brake, 6);
		this.shift = max(0, this.shift - h);
		const gear = this.gear,
			ratio = (gear < 0 ? -3.45 : gear ? c.gears[gear - 1] : 0) * c.final;
		const driven = (q) => c.drive === "AWD" || q.front === (c.drive === "FWD");
		const count = c.drive === "AWD" ? 4 : 2;
		const rev =
			abs(
				wheels.reduce((r, q) => r + (driven(q) ? q.omega / count : 0), 0) *
					ratio,
			) * 9.55;
		const limit = c.torque < 120 ? 5800 : 6600;
		const six = c.id === "bmw-e34";
		this.cutTime = Math.max(0, (this.cutTime ?? 0) - h);
		if (
			six &&
			this.on &&
			!this.shift &&
			this.gas > 0.15 &&
			this.rpm >= limit - 1 &&
			!this.cutTime
		)
			this.cutTime = 0.065;
		this.rpm = approach(
			this.rpm,
			this.on
				? min(
						six && this.cutTime ? limit - 255 : limit + 200,
						max(820 + idleOffset + this.gas * (gear ? 850 : limit - 820), rev),
					)
				: 0,
			six && !gear ? (this.gas > 0.1 ? 5400 : 3800) : 8000,
		);
		if (!this.manual && gear > 0 && !this.shift && this.on && six) {
			// Use road speed for downshifts. A spinning axle must not command
			// five gears on ice, nor hold the engine on the limiter.
			const road = (abs(u * ratio) * 9.55) / c.radius;
			const up = 3250 + 3040 * this.gas;
			const over = rev > up && road > up * 0.52;
			this.spinTime = over ? (this.spinTime || 0) + h : 0;
			if (
				gear < c.gears.length &&
				(road >= up * 0.936 || this.spinTime > 0.16)
			) {
				this.change(gear + 1);
				this.spinTime = 0;
			} else if (gear > 1 && road < 1150 + this.gas * 720 && rev < 2900)
				this.change(gear - 1);
		} else if (!six && !this.manual && gear > 0 && !this.shift && this.on) {
			if (
				rev > limit * (0.54 + 0.38 * this.gas) &&
				(abs(u * ratio) * 9.55) / c.radius > limit * (0.47 + 0.32 * this.gas)
			)
				this.change(gear + 1);
			else if (gear > 1 && rev < 1300 + this.gas * 1050) this.change(gear - 1);
		}
		// M50B25, 245 Nm peak, ~228 Nm at 5900 rpm.
		const curve = six
			? this.rpm < 4200
				? 1 - 0.23 * ((4200 - this.rpm) / 3400) ** 2
				: 1 - 0.071 * ((this.rpm - 4200) / 1700) ** 2
			: max(0.38, 1 - 0.65 * ((this.rpm / limit) * 1.7 - 1) ** 2);
		const crank =
			this.shift || !this.on || !ratio || this.rpm > limit || this.cutTime
				? 0
				: c.torque *
					this.gas *
					curve *
					this.tank.power() *
					(1 - this.tank.miss * (0.06 + 0.18 * this.gas));
		const torque = (this.tank.step(this, h, crank) * ratio * 0.87) / count;
		let ground = 0,
			pitch = 0,
			roll = 0;
		for (const q of wheels) {
			const t = surface(
				this.x + C * q.x - S * q.z,
				this.y,
				this.z + S * q.x + C * q.z,
			);
			q.t = t;
			ground += t.height / 4;
			pitch += (sign(q.x) * t.height) / (2 * c.base);
			roll += (sign(q.z) * t.height) / (2 * c.track);
		}
		let fx = -c.drag * u * abs(u) - m * 9.81 * pitch,
			fz = -m * 9.81 * roll,
			moment = 0,
			vertical = -9.81,
			mp = 0,
			mr = 0;
		this.abs = false;
		this.tc = false;
		for (const q of wheels) {
			const { x, z, t, front } = q;
			q.angle = front
				? Math.atan(
						Math.tan(this.steer) / (1 - (z * Math.tan(this.steer)) / c.base),
					)
				: 0;
			const cs = cos(q.angle),
				sn = sin(q.angle);
			const long = (u - z * w) * cs + (v + x * w) * sn,
				lat = (v + x * w) * cs - (u - z * w) * sn;
			const compression =
				t.height - ground - this.lift - x * this.pitch - z * this.roll;
			const rate = clamp((compression - q.travel) / h, -1.5, 1.5);
			q.travel = compression;
			const load = clamp(
				m * (9.81 / 4 + c.spring * compression + 7 * rate),
				0,
				m * 7,
			);
			q.load = load;
			vertical += load / m;
			mp += load * x;
			mr += load * z;
			const snowDepth = t.depth;
			const grip =
				!six || t.type === "лёд"
					? t.mu
					: 0.92 -
						0.48 * clamp(snowDepth / 0.04, 0, 1) -
						0.19 * clamp((snowDepth - 0.06) / 0.16, 0, 1);
			const cap = load * grip;
			const slip = (q.omega * c.radius - long) / max(2, abs(long));
			q.slip = slip;
			let thrust = driven(q) ? torque : 0;
			if (six && !front && thrust) {
				// Progressive throttle modulation in assisted shifts, independent
				// per tyre. Retain power oversteer under lock and in manual.
				const spin = abs(q.omega * c.radius - long);
				const sideways = clamp(abs(lat) / 3 + abs(this.steer) * 2, 0, 1);
				const allowed =
					0.42 + abs(long) * 0.09 + sideways * 4 + (this.manual ? 3 : 0);
				const trim = clamp((spin - allowed) * 0.34, 0, 1);
				const ceiling =
					cap * c.radius * clamp(1.02 - 0.3 * (spin - allowed), 0.1, 1.4);
				thrust =
					sign(thrust) * min(abs(thrust), ceiling + (1 - trim) * abs(thrust));
			}
			if (
				c.id === "mercedes-w212" &&
				abs(slip) > 0.18 &&
				input.assist !== false
			) {
				thrust *= 0.26;
				this.tc = true;
			}
			const locked = input.hand && !front;
			let braking = this.brake * m * 3.35 * (front ? 1.19 : 0.81) * c.radius;
			if (c.absBrake && abs(long) > 2 && slip * long < -0.16 * abs(long)) {
				braking *= 0.13;
				this.abs = true;
			}
			if (driven(q) && gear && this.on)
				braking += (abs(ratio) * c.torque * 0.09 * (1 - this.gas)) / count;
			// Implicit longitudinal compliance keeps wheel speed stable near rest.
			const inertia = m * 0.0013,
				stiffness = (cap * 9) / max(2, abs(long));
			const freeOmega = q.omega + (h * thrust) / inertia;
			const brake = locked ? 1e6 : (h * braking) / inertia;
			const demand =
				((freeOmega * c.radius - long) * stiffness) /
				(1 + (h * c.radius ** 2 * stiffness) / inertia);
			const bx = clamp(demand, -cap, cap);
			const omega = approach(
				freeOmega - (h * bx * c.radius) / inertia,
				0,
				brake / h,
			);
			let tx = clamp((omega * c.radius - long) * stiffness, -cap, cap);
			let tz = -cap * tanh((9 * lat) / max(2, abs(long)));
			if (six && !front) {
				// Lateral bite falls progressively as the driven tyres break loose.
				const broken = clamp((abs(slip) - 0.11) * 1.9, 0, 1);
				tz *= 1 - 0.57 * broken;
			}
			const scale = min(1, cap / max(0.01, hypot(tx, tz)));
			tx *= scale;
			tz *= scale;
			q.omega = clamp(
				approach(freeOmega - (h * tx * c.radius) / inertia, 0, brake / h),
				-240,
				240,
			);
			q.spin += q.omega * h;
			tx -=
				tanh(long * 3) *
				load *
				(six
					? 0.014 + snowDepth * 0.44 + max(0, snowDepth - c.clearance) * 1.65
					: 0.015 + t.depth * 0.86 + max(0, t.depth - c.clearance) * 4);
			const X = tx * cs - tz * sn,
				Z = tx * sn + tz * cs;
			fx += X;
			fz += Z;
			moment += x * Z - z * X;
			mp += X * (c.clearance + 0.37);
			mr += Z * (c.clearance + 0.37);
		}
		this.dy += vertical * h;
		this.lift = clamp(this.lift + this.dy * h, -0.18, 0.35);
		this.dp += (mp / (m * c.base ** 2 * 0.31)) * h;
		this.dr += (mr / (m * c.track ** 2 * 0.36)) * h;
		this.pitch = clamp(this.pitch + this.dp * h, -0.4, 0.4);
		this.roll = clamp(this.roll + this.dr * h, -0.32, 0.32);
		this.ax = fx / m;
		this.az = fz / m;
		this.u += (this.ax + w * v) * h;
		this.v += (this.az - w * u) * h;
		this.w += (moment / (m * c.base ** 2 * 0.27)) * h;
		if (c.id === "mercedes-w212" && input.assist !== false)
			this.w += ((this.steer * u) / c.base - this.w) * h * 1.6;
		if (
			(input.hand || this.brake > 0.3) &&
			hypot(u, v) < 0.11 &&
			abs(pitch) < 0.3
		) {
			this.u = this.v = this.w = 0;
			for (const q of wheels) q.omega = 0;
		}
		let nx = this.x + h * (C * this.u - S * this.v),
			nz = this.z + h * (S * this.u + C * this.v);
		const na = a + h * this.w,
			ca = cos(na),
			sa = sin(na);
		let mid = contact(nx, ground, nz);
		this.impact = max(0, this.impact - h);
		if (mid?.s)
			for (const z of zones) {
				const t = Math.abs(mid.s - z.s) - z.half;
				if (
					t > 0 &&
					t < 24 &&
					mid.d * z.side > 1 + Math.floor(t / 6) * 0.68 &&
					Math.abs((t % 6) - 3) < 0.52
				)
					this.u *= Math.exp(-h * 0.33);
			}
		const mount = ground > 0.35 || mid?.s > start - 1;
		const r = c.track * 0.54,
			extent = c.base * 0.55;
		const clear = (x, z) => {
			const t = contact(x, ground, z, r);
			return t ? !t.blocked : !mount && free(x, z, r);
		};
		let touched = false;
		for (const dx of [extent, -extent, 0]) {
			const x = nx + ca * dx,
				z = nz + sa * dx;
			const road = contact(x, ground, z, r);
			let hit;
			if (road?.blocked && road.obstacle !== "fixture") {
				const heading = at(road.s)[4],
					side = sign(road.d);
				hit = {
					nx: side * sin(heading),
					nz: -side * cos(heading),
					depth: abs(road.d) + r - railOffset,
				};
			} else if (road?.blocked || (!road && (mount || !free(x, z, r)))) {
				hit = boundary(x, z, this.x + C * dx, this.z + S * dx, clear);
				if (!hit) {
					// Already overlapping a city fixture. Allow the driver to back out.
					continue;
				}
			} else continue;
			touched = true;
			nx += hit.nx * (hit.depth + 0.002);
			nz += hit.nz * (hit.depth + 0.002);
			resolve(this, dx, hit.nx, hit.nz, C, S);
		}
		// At a tight corner the last correction can push another probe into
		// a second obstacle. Never accept an invalid corrected pose.
		if (
			touched &&
			[extent, -extent, 0].some((dx) => !clear(nx + ca * dx, nz + sa * dx))
		) {
			nx = this.x;
			nz = this.z;
		} else {
			this.a = na;
		}
		this.odo += hypot(nx - this.x, nz - this.z);
		this.x = nx;
		this.z = nz;
		if (touched) mid = contact(nx, ground, nz);
		this.y = ground;
		if (mid?.s != null) this.s = mid.s;
		else if (mid?.id === "plateau") {
			const [, ex, , ez, a] = at(length);
			this.s = length + (nx - ex) * cos(a) + (nz - ez) * sin(a);
		}
	}
}
