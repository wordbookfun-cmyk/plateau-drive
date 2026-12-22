import { kit, alloy, paving, lamp } from "./plateau-kit.js?v=5.1";
import * as T from "three";
import { height, frame, lifts } from "./plateau-model.js?v=5.1";
import { batch, glow, steel, coal, snow } from "./plateau-art.js?v=5.1";
import { relief } from "./highway-model.js?v=5.1";
const { sin, cos, PI, hypot, min, max } = Math;
const span = 122,
	dwell = 14,
	half = span + dwell,
	cycle = half * 2;
const start = [84, 104],
	end = [1942, 1511],
	line = frame([start, end], 0),
	radius = 2.12;
const top = height(...end) + 0.2;
const levels = [
	0.26,
	61,
	136,
	197,
	250,
	269,
	286,
	302,
	319,
	338,
	356,
	374,
	393,
	425,
	448,
	470,
	491,
	509,
	526,
	547,
	570,
	598,
	623,
	630,
	top,
];
function sample(t, lane = 1) {
	const n = Math.min(23, Math.floor(t * 24)),
		q = t * 24 - n;
	const [x, z] = line.world(t * line.w, lane * radius);
	return [
		x,
		levels[n] + (levels[n + 1] - levels[n]) * q - 1.65 * sin(q * PI),
		z,
	];
}
export function phase(time, id = 0) {
	const s = (((time + (id * cycle) / 16) % cycle) + cycle) % cycle,
		down = s >= half,
		v = s % half;
	const k = down ? -1 : 1;
	if (v < span) {
		const h = v / span,
			f = h * h * (3 - 2 * h);
		return {
			p: sample(down ? 1 - f : f, k),
			angle: line.angle + (down ? PI : 0),
			open: 0,
			down,
		};
	}
	const u = (v - span) / dwell,
		theta = PI * min(1, max(0, (u - 0.3) / 0.4));
	const [x, z] = line.world(
		(down ? 0 : line.w) + k * radius * sin(theta),
		k * radius * cos(theta),
	);
	return {
		p: [x, down ? 0.26 : top, z],
		angle: line.angle + (down ? PI : 0) + theta,
		open: min(1, max(0, (Math.abs(u - 0.5) - 0.23) * 24), u * 30, (1 - u) * 30),
		down,
		terminal: down ? 0 : 1,
		u,
	};
}
function chair(root, id, platter) {
	const g = new T.Group(),
		a = batch(g);
	root.add(g);
	const put = (x, y, z, w, h, d, c) => a.block(x, y, z, w, h, d, 0, c);
	put(0, 3.8, 0, 0.46, 0.14, 0.22, coal);
	if (platter) {
		put(0, 2.22, 0, 0.052, 3.1, 0.052, steel);
		put(0, 0.7, 0, 0.34, 0.085, 0.34, 0xe77e37);
	} else {
		put(0, 3.21, 0, 0.11, 1.24, 0.1, steel);
		put(0, 2.62, 0, 0.11, 0.11, 2.54, steel);
		for (const side of [-1, 1]) {
			put(0, 1.55, side * 1.22, 0.084, 2.12, 0.084, steel);
			put(0.13, 1.08, side * 1.22, 0.84, 0.07, 0.07, coal);
		}
		for (let i = 0; i < 4; i++) {
			put(0, 0.58, (i - 1.5) * 0.6, 0.69, 0.15, 0.562, 0x344052);
			put(-0.29, 0.97, (i - 1.5) * 0.6, 0.11, 0.74, 0.563, 0x974237);
		}
		put(0.51, 1.08, 0, 0.085, 0.09, 2.49, steel);
	}
	a.finish();
	return { g, id };
}
function cabin(root, id) {
	const g = new T.Group(),
		a = kit(g),
		doors = [];
	root.add(g);
	g.name = "OLY-" + id;
	for (const name of ["gondola", "glazing"])
		a.add(name, 0, 0, 0, 1, 1, 1, 0, 0xffffff);
	// Four door leaves share a mesh and a glass pass. Only their translations
	// change at the terminals. Bound the assembly at its widest position.
	const doorKit = kit(g);
	for (const s of [-1, 1])
		for (const k of [-1, 1])
			for (const name of ["leaf", "leafglass"])
				doorKit.add(name, s * 0.9, 1.22, k * 1.155, 1, 1, 1, 0, 0xffffff);
	doorKit.finish();
	for (const mesh of g.children) {
		mesh.computeBoundingSphere();
		doors.push(mesh.instanceMatrix);
	}
	const idPlate = batch(g);
	for (const s of [-1, 1]) {
		const e = frame(
			[
				[s * 1.5, 0],
				[s * 1.5, s],
			],
			0,
		);
		idPlate.sign(
			e,
			0,
			0,
			0.578,
			0.011,
			1.17,
			0.236,
			"ОЛИМПИЯ   " + String(id + 1).padStart(2, "0"),
			"#222d36",
		);
	}
	a.finish();
	return { g, doors, id };
}
function wire(group, pts) {
	const geo = new T.BufferGeometry().setFromPoints(
		pts.map((a) => new T.Vector3(...a)),
	);
	group.add(new T.Line(geo, new T.LineBasicMaterial({ color: 0x1b2835 })));
}
export function gondola(root, enabled) {
	const group = new T.Group();
	root.add(group);
	group.visible = enabled;
	const hardware = kit(group);
	const a = batch(group),
		fleet = Array.from({ length: 16 }, (_, i) => cabin(group, i)),
		others = [];
	for (const side of [-1, 1])
		wire(
			group,
			Array.from({ length: 241 }, (_, i) => {
				const [x, y, z] = sample(i / 240, side);
				return [x, y + 3.89, z];
			}),
		);
	for (let i = 1; i < 24; i++) {
		const [x, y, z] = sample(i / 24, 0),
			base = (x >= 1440 ? height(x, z) : relief(x, z)) - 8,
			h = y + 3.6 - base;
		a.block(x, base + h / 2, z, 0.91, h, 0.98, line.angle, steel);
		a.block(x, y + 3.61, z, 1.23, 0.27, 5.8, line.angle, steel);
		for (const s of [-1, 1])
			for (let j = -1; j <= 1; j++)
				a.face(line, y)(
					(line.w * i) / 24 + j * 0.46,
					3.75,
					s * radius,
					0.37,
					0.21,
					0.38,
					coal,
				);
	}
	// Galvanised roller trains and crosshead bracing, on the same support datum.
	const rollers = [];
	for (let j = 1; j < 24; j++) {
		const [, y] = sample(j / 24, 0),
			p = hardware.side(line, y),
			u = (line.w * j) / 24;
		for (const side of [-1, 1]) {
			p(
				u,
				2.58,
				1.38 * side,
				0.178,
				0.172,
				3.17,
				0x383d41,
				alloy,
				-side * 0.619,
			);
			for (let k = -1; k <= 1; k++) {
				const [a, b] = line.world(u + k * 0.423, side * radius);
				rollers.push([a, y + 3.677, b]);
			}
		}
	}
	const rotating = new T.InstancedMesh(
		new T.CylinderGeometry(0.213, 0.213, 0.399, 18).rotateX(Math.PI / 2),
		new T.MeshStandardMaterial({
			color: 0x2c2d2f,
			metalness: 0.38,
			roughness: 0.54,
		}),
		rollers.length,
	);
	rollers.forEach(([x, y, z], i) => {
		rotating.setMatrixAt(
			i,
			new T.Matrix4().makeRotationY(-line.angle).setPosition(x, y, z),
		);
	});
	rotating.castShadow = rotating.receiveShadow = true;
	group.add(rotating);
	const base = a.face(line, 0.04);
	base(0, 5.1, 0, 17, 0.61, 11.1, steel);
	base(0, 5.5, 0, 17.1, 0.2, 11.2, snow);
	for (const s of [-1, 1])
		for (const j of [-7, 7]) base(j, 2.55, s * 5, 0.33, 5.1, 0.33, steel);
	for (const [i, d] of [0, line.w].entries()) {
		const y = i ? top : 0.26,
			put = a.face(line, y),
			detail = hardware.side(line, y);
		for (const side of [-1, 1]) {
			detail(
				d - 1.29,
				-0.245,
				4.395 * side,
				15.06,
				0.389,
				1.774,
				0x817871,
				paving,
			);
			for (let j = 0; j < 58; j++)
				detail(
					d - 8.61 + 0.256 * j,
					-0.029,
					side * 3.705,
					0.218,
					0.028,
					0.287,
					0xe7ad49,
				);
			for (let j = 0; j < 3; j++) {
				const x = d - 6.417 + j * 0.985;
				detail(x, 0.596, side * 4.46, 0.233, 1.238, 0.712, 0x657079);
				detail(x, 0.926, side * 4.46, 0.282, 0.559, 0.738, 0x292d32);
				detail(x, 1.209, side * 4.46, 0.183, 0.083, 0.389, 0x55c4a8, lamp);
				for (let h = 0; h < 3; h++)
					detail(
						x - 0.198,
						0.837,
						side * (4.253 + 0.203 * h),
						0.41,
						0.023,
						0.036,
						0x999da2,
					);
			}
			for (let j = 0; j < 9; j++) {
				const x = d - 7.426 + j * 1.192;
				detail(x, 4.132, side * 2.36, 0.665, 0.329, 0.54, 0x45484a);
				detail(x, 4.161, side * 2.664, 0.416, 0.091, 0.055, 0xc19a54);
			}
			detail.prop("guard", d - 8.402, 0.003, side * 5.321, 1.14);
			detail.prop("guard", d + 3.729, 0.003, side * 5.321, 0.936);
		}
		for (const side of [-1, 1]) {
			put(d, -0.18, side * 4.42, 11, 0.24, 2.08, 0x827771);
			put(d, -0.046, side * 3.47, 11, 0.035, 0.16, 0xffbb39);
			put(d, 4.26, side * 2.2, 11, 0.18, 0.25, steel);
		}
		for (const side of [-1, 1]) {
			for (let j = -4; j <= 4; j += 0.65)
				put(d + j, 3.94, 2.15 * side, 0.36, 0.24, 0.6, steel);
			put(d - 1, 4.68, side * 3.25, 12, 0.4, 0.25, steel);
			for (let j = -5; j <= 4; j += 3)
				put(d + j, 4.43, side * 3.24, 1.84, 0.07, 0.2, 0xffffff, glow);
			put(d - 1, 0.04, side * 4.8, 11, 0.1, 0.12, 0xe3b258);
			for (let j = -5; j <= 4; j += 2.3)
				put(d + j, 0.53, side * 5.18, 0.07, 1.1, 0.07, steel);
			for (const j of [-4, 3])
				put(d + j, 0.92, side * 5.18, 2.25, 0.1, 0.06, 0xa43f28);
		}
		put(d, 4.04, 0, 6, 0.32, 1.7, coal);
		put(d, 3.86, 0, 4, 0.06, 0.26, 0xffffff, glow);
		put(d - 3, 1, 5, 0.72, 2, 0.55, 0x303b42);
		put(d - 3, 1.44, 4.7, 0.56, 0.52, 0.08, 0x55d6ae, glow);
		for (let k = 0; k < 4; k++)
			put(d - 3.24 + 0.15 * k, 1.03, 4.7, 0.07, 0.07, 0.06, 0xffb345, glow);
		a.sign(
			line,
			y,
			d,
			3.13,
			5.28,
			6,
			0.84,
			i ? "ОЛИМПИЯ   •   В ДОЛИНУ" : "ОЛИМПИЯ   •   НА ПЛАТО",
			"#762e31",
		);
	}
	for (const [id, _name, pts] of lifts) {
		if (
			![
				451913369, 452286120, 401232917, 329346703, 404919878, 404919881,
			].includes(id)
		)
			continue;
		const l = frame([pts[0], pts.at(-1)], 0),
			length = min(670, l.w);
		if ([329346703, 404919878, 404919881].includes(id)) {
			for (let i = 0; i < length; i += 1.1) {
				const [x, z] = l.world(i, 0),
					[u, v] = l.world(i + 1.1, 0),
					h = height(x, z),
					d = height(u, v) - h;
				a.face(l, h)(
					i + 0.55,
					0.1 + d / 2,
					0,
					Math.hypot(1.1, d) + 0.02,
					0.16,
					1.67,
					steel,
					undefined,
					0,
					Math.atan2(d, 1.1),
				);
				if (i % 5 < 1.1)
					for (const side of [-1, 1])
						a.face(l, h)(i, 0.44, side * 0.98, 0.085, 0.92, 0.09, 0xd87833);
			}
			continue;
		}
		const get = (t, side) => {
			const [x, z] = l.world(t * length, side * 1.6);
			const y = z > 1868 ? relief(x, z) : height(x, z);
			return [x, y + min(9, 1 + t * 70), z];
		};
		for (const side of [-1, 1]) {
			wire(
				group,
				Array.from({ length: 101 }, (_, i) => {
					const [x, y, z] = get(i / 100, side);
					return [x, y + 3.9, z];
				}),
			);
			for (let k = 0; k < 5; k++)
				others.push({
					get,
					side,
					k,
					angle: l.angle,
					...(id === 451913369
						? cabin(group, others.length + 16)
						: chair(group, others.length + 16, id === 401232917)),
				});
		}
	}
	a.finish();
	hardware.finish();
	const status = document.createElement("div");
	status.style.cssText =
		"position:fixed;bottom:13%;left:50%;transform:translateX(-50%);background:#152c3bef;color:#fff;padding:10px 17px;border-radius:8px;font:15px system-ui;pointer-events:none;z-index:20";
	status.hidden = true;
	document.body.append(status);
	let rider = null,
		clock = 0,
		last = 0,
		mode = new URLSearchParams(location.search).has("plateauQuest")
			? "DISABLED"
			: "RUNNING",
		mask = 0;
	const dev = new URLSearchParams(location.search).has("plateauDebug");
	function inspect(i) {
		if (i !== 0 && i !== 1) return;
		mask |= 1 << i;
		mode =
			mask === 3 ? "READY" : mask === 1 ? "INSPECTED_BOTTOM" : "INSPECTED_TOP";
	}
	function update(time, eye) {
		if (!enabled) return;
		if (mode === "RUNNING") clock += Math.max(0, time - last);
		last = time;
		for (const c of fleet) {
			const q = phase(clock, c.id);
			c.g.position.set(...q.p);
			c.g.rotation.y = -q.angle;
			c.g.visible = c.g.position.distanceTo(eye) < (window.ride.economy?428:890);
   for(const mesh of c.g.children)if(mesh.geometry?.type==='PlaneGeometry')mesh.visible=c.g.position.distanceToSquared(eye)<110*110
			if (c.open !== q.open) {
				c.open = q.open;
				for (const attr of c.doors) {
					for (let j = 0; j < 4; j++)
						attr.array[16 * j + 12] = (j < 2 ? -1 : 1) * (0.31 + 0.59 * q.open);
					attr.needsUpdate = true;
				}
			}
		}
		for (const c of others) {
			const f = (clock / 115 + c.k / 5) % 1;
			c.g.position.set(...c.get(c.side > 0 ? f : 1 - f, c.side));
			c.g.rotation.y = -c.angle;
			c.g.visible = c.g.position.distanceTo(eye) < (window.ride.economy?248:580);
		}
	}
	function ride(p, cam, pressed = false) {
		status.hidden = true;
		if (!enabled) return false;
		if (!rider) {
			const station =
				hypot(p.x - 1942, p.z - 1511) < 11
					? 1
					: hypot(p.x - 84, p.z - 104) < 11
						? 0
						: -1;
			if (station < 0) return false;
			const arriving = fleet.find((c) => {
				const q = phase(clock, c.id);
				return q.terminal === station && q.open > 0.8 && q.u > 0.7;
			});
			status.hidden = false;
			status.textContent =
				mode !== "RUNNING"
					? mode === "READY"
						? "E   Запуск · обе метки собраны"
						: mode === "STOPPED"
							? "Олимпия · остановка"
							: "E   Осмотр · " +
								(mask === 0
									? "две метки"
									: mask === 1
										? "осталась верхняя"
										: "осталась нижняя")
					: arriving
						? "E　Сесть в кабину · " + (station ? "в Долину" : "на Плато")
						: "Олимпия · ожидание кабины";
			if (pressed && mode !== "RUNNING" && mode !== "STOPPED") {
				if (mode === "READY") mode = "RUNNING";
				else inspect(station);
				return false;
			}
			if (!pressed || !arriving || mode !== "RUNNING") return false;
			rider = { station, id: arriving.id, from: p.clone(), time: clock };
		}
		const q = phase(clock, rider.id),
			next = 1 - rider.station;
		if (q.terminal === next && q.open > 0.72 && q.u < 0.3 && !rider.exit) {
			rider.exit = clock;
			rider.alight = p.clone();
		}
		const dest = new T.Vector3(...q.p),
			atTop = next === 1;
		if (rider.exit !== undefined) {
			const u = min(1, (clock - rider.exit) / 2.7);
			dest.set(...(atTop ? [1937, height(1937, 1516), 1516] : [78, 0.04, 107]));
			p.lerpVectors(rider.alight, dest, u * u * (3 - 2 * u));
			if (u === 1) {
				rider = null;
				return false;
			}
		} else {
			const u = min(1, (clock - rider.time) / 3);
			p.lerpVectors(rider.from, dest, u * u * (3 - 2 * u));
		}
		const dir = rider.station ? -1 : 1;
		const view = 1 - Math.min(1, Math.abs(p.y - top) / 16, p.y / 16);
		const lateral = dir * (1 - view) * 4.05;
		cam.position.set(
			p.x - line.c * dir * (6.6 - view * 2.4) + line.s * lateral,
			p.y + 3.8 - view * 1.8,
			p.z - line.s * dir * (6.6 - view * 2.4) - line.c * lateral,
		);
		cam.lookAt(p.x, p.y + 1.1, p.z);
		status.hidden = false;
		status.textContent =
			"Олимпия   /   " +
			(rider.station ? "Роза Долина" : "Роза Плато") +
			"   •   " +
			Math.round(p.y + 560) +
			" м";
		return true;
	}
	if (dev)
		window.plateauLift = {
			inspect,
			set(v) {
				if (["DISABLED", "RUNNING", "STOPPED"].includes(v)) mode = v;
				if (v === "DISABLED") mask = 0;
			},
			get state() {
				return mode;
			},
		};
	return {
		update,
		ride,
		inspect,
		get riding() {
			return !!rider;
		},
		hide() {
			status.hidden = true;
		},
	};
}
