import { kit, mountainLight } from "./plateau-kit.js?v=5.1";
import { curbs, pools } from "./plateau-ground.js?v=5.1";
import { tunnel as buildTunnel } from "./plateau-tunnel.js?v=5.1";
import { guide } from "./plateau-guide.js?v=5.1";
import * as T from "three";
import {
	footpaths,
	buildings,
	roads,
	slots,
	parking,
	pois,
	places,
	frame,
	height,
	region,
	roomAt,
	nearestRoad,
	inside,
	post,
	solid,
	parkingState,
	describe,
	tunnelY,
} from "./plateau-model.js?v=5.1";
import {
	building,
	roofBatches,
	interior,
	batch,
	lighting,
	steel,
	coal,
	snow,
	oak,
	cream,
	glass,
} from "./plateau-art.js?v=5.1";
import { gondola } from "./plateau-lift.js?v=5.1";
const { min, max, hypot, cos, sin } = Math;
const point = (x, z, a) =>
	frame(
		[
			[x, z],
			[x + cos(a), z + sin(a)],
		],
		0,
	);
const at = (s, j) => s.world(j, 0);
function roadsides(group) {
	const a = batch(group),
		lamps = [],
		gates = [];
	const label = (x, z, angle, title, bg, w = 4, h = 0.72, level = 2.2) => {
		const e = point(x, z, angle),
			y = height(x, z),
			put = a.face(e, y);
		put(0, level / 2, 0, 0.095, level + 0.4, 0.095, steel);
		put(0, level, 0, w, h, 0.085, coal);
		a.sign(e, y, 0, level, 0.05, w, h, title, bg);
		post(x, z, 0.09);
	};
	label(1660, 1135, 3.55, "←   ОТЕЛИ     •     РОЗА ПЛАТО", "#245d60", 6.6);
	label(1675, 1128, 0.37, "↓    ДОЛИНА", "#2c4f7e");
	label(1904, 1142, 3.65, "МЕДОВЕЯ    →", "#295862");
	const bore = buildTunnel(group, a.sign, lamps),
		furniture = kit(group);
	for (const r of roads) {
		if (r.tunnel || r.area) continue;
		let next = 10,
			sign = !!r.name;
		for (let j = 0; j < r.p.length - 1; j++) {
			const e = frame(r.p, j);
			if (r.k === "steps") {
				const count = Math.ceil(e.w / 0.42),
					step = e.w / count;
				for (let i = 0; i < count; i++) {
					const [x, z] = at(e, (i + 0.5) * step);
					a.block(
						x,
						height(x, z) - 0.045,
						z,
						step,
						0.16,
						r.w,
						e.angle,
						0xb7babd,
					);
				}
			}
			if (!r.car && r.k !== "pedestrian") continue;
			for (; next <= e.w; next += r.k === "pedestrian" ? 6 : 34) {
				const [x, z] = e.world(next, r.w / 2 + 1.03);
				if (
					solid(x, z, 0.75) ||
					nearestRoad(x, z).d < 0.78 ||
					parking.some((p) => inside(p.p, x, z))
				)
					continue;
				const h = height(x, z),
					put = a.face(point(x, z, e.angle), h);
				if (sign) {
					label(
						x,
						z,
						e.angle + Math.PI,
						r.name.replace("улица ", ""),
						"#24545c",
						3.65,
						0.63,
						2.52,
					);
					sign = false;
				}
				const asset = furniture.side(point(x, z, e.angle), h);
				asset.prop("lantern", 0, 0, 0);
				pools.push([x, z, 12.26, 0.94]);
				if (r.k === "pedestrian")
					put(
						0,
						3.3,
						0.68,
						0.035,
						1.5,
						1.32,
						[0xb54439, 0x275488, 0xd8ab48][j % 3],
					);
				lamps.push([x, h + 4.45, z]);
				post(x, z, 0.13);
				if (j % 2 === 0) {
					asset.prop("seat", 0, 0, 1.08, 1, 1, 1, Math.PI);
					asset.prop("urn", 1.42, 0, 1.06);
					for (const s of [-0.78, 0.78])
						post(...e.world(next + s, r.w / 2 + 2.11), 0.32);
				}
			}
			next -= e.w;
		}
	}
	for (const [_id, x, z, , type] of places) {
		if (type !== "lift_gate") continue;
		const { seg } = nearestRoad(x, z);
		if (!seg) continue;
		const e = point(x, z, seg.angle),
			v = seg.r.w * 0.5 + 0.25,
			h = height(x, z),
			put = a.face(e, h);
		put(0, 0.58, v, 0.42, 1.31, 0.44, 0xd04932);
		post(...e.world(0, v), 0.22);
		const arm = new T.Group(),
			b = batch(arm);
		b.block(0, 0, v, 0.11, 0.14, v * 2, 0, cream);
		for (let i = 0.25; i < 2 * v; i += 0.76)
			b.block(0, 0, i, 0.124, 0.15, 0.34, 0, 0xd43e2f);
		b.finish();
		const [u, w] = e.world(0, v);
		arm.position.set(u, h + 1.12, w);
		arm.rotation.order = "YXZ";
		arm.rotation.y = -e.angle;
		gates.push(arm);
		group.add(arm);
	}
	for (const p of parking) {
		if (p.under) continue;
		const s = p.slots[0];
		if (s) {
			const [x, z] = [s[0] + 3.1 * cos(s[2]), s[1] + 3.1 * sin(s[2])];
			label(x, z, s[2] - Math.PI / 2, "P", "#215290", 0.92, 0.92);
		}
	}
	// Preserve the asphalt under the events deck as a small covered car park.
	const deck = buildings.find((b) => b.id === 7225891);
	for (const e of deck.edges) {
		const put = a.face(e, deck.y);
		for (let i = 1; i < e.w; i += 8) {
			put(i, 1.5, 0, 0.38, 3.6, 0.38, steel);
			post(...e.world(i, 0), 0.26);
		}
		put(e.w / 2, 3.24, 0, e.w, 0.56, 0.45, steel);
	}
	const canopy = new T.Shape(deck.p.map(([x, z]) => new T.Vector2(x, -z)));
	const deckMesh = new T.Mesh(
		new T.ShapeGeometry(canopy)
			.rotateX(-Math.PI / 2)
			.translate(0, deck.y + 3.55, 0),
		new T.MeshLambertMaterial({ color: snow, side: T.DoubleSide }),
	);
	group.add(deckMesh);
	// Recessed portal for the private garage, no access through the roof slab.
	for (const [, x, z, , type] of places)
		if (type === "parking_entrance" && x > 2100) {
			const e = point(x, z, 0.0 - 0.43),
				y = height(x, z),
				put = a.face(e, y);
			put(0, 1.45, 0, 5.2, 3, 0.38, coal);
			put(0, 3.15, 0, 6, 0.36, 1.6, steel);
			for (let i = 0; i < 18; i++)
				put(0, 0.1 + i * 0.144, 0.24, 5, 0.09, 0.06, steel);
			a.sign(e, y, 0, 2.9, 0.82, 4, 0.59, "P    •    СЛУЖЕБНЫЙ");
			for (let i = -2; i <= 2; i++) post(...e.world(i, 0), 0.49);
		}
	for (const e of deck.edges) {
		const p = furniture.side(e, deck.y);
		const n = Math.max(1, Math.ceil(e.w / 3.1));
		for (let i = 0; i < n; i++)
			p.prop("guard", ((i + 0.5) * e.w) / n, 3.555, -0.076, e.w / n / 3);
		for (let i = 1; i < e.w; i += 8) {
			p(i, 0.49, 0, 0.582, 1.356, 0.602, 0x726d68, 5);
			for (const sign of [-1, 1])
				p(
					i + sign * 0.52,
					2.371,
					0,
					0.133,
					1.534,
					0.211,
					steel,
					10,
					0,
					-sign * 0.79,
				);
			p(i, 1.385, 0, 0.434, 0.178, 0.499, 0xdeac43);
		}
	}
	for (const lot of parking) {
		if (lot.under || !lot.slots.length) continue;
		for (const [i, [x, z, ang]] of lot.slots.entries()) {
			if (i % 5 === 1) {
				const loc = point(x, z, ang),
					[u, v] = loc.world(3.025, 0.04);
				if (!solid(u, v, 0.42) && nearestRoad(u, v).d > 1.4) {
					const put = furniture.side(loc, height(u, v));
					put(3.064, 0.476, 0, 0.076, 1.345, 0.077, steel);
					put(3.064, 1.114, 0, 0.123, 0.198, 0.353, 0x346087);
					put(3.064, 1.247, 0, 0.169, 0.075, 0.449, 0xcbd3dc, 12);
				}
			}
			if (i === 0) continue;
			const loc = point(x, z, ang),
				[u, v] = loc.world(2.38, 0);
			const put = furniture.side(loc, height(u, v));
			if (
				Math.abs(
					height(...loc.world(2.38, 0.84)) - height(...loc.world(2.38, -0.84)),
				) > 0.159
			)
				continue;
			put(2.38, 0.049, 0, 0.153, 0.118, 1.763, 0x33363a);
			for (const k of [-1, 0, 1])
				put(2.38, 0.061, 0.586 * k, 0.16, 0.119, 0.267, 0xcf9f42);
		}
	}
	// Hotel approach and shuttle stop.
	const shelter = point(1893, 1101, 0.78),
		bench = a.face(shelter, height(1893, 1101));
	const shelterPut = furniture.side(shelter, height(1893, 1101));
	shelterPut.prop("seat", 0, 0.083, -0.302);
	shelterPut.prop("urn", 1.87, 0.065, -0.25);
	for (let i = 0; i < 13; i++)
		shelterPut(-2.4 + i * 0.4, 2.623, 0.02, 0.104, 0.129, 2.01, oak, 2);
	for (const u of [-2.42, 2.42]) {
		shelterPut(u, 1.355, -0.74, 0.125, 2.83, 0.124, steel);
		shelterPut(u, 0.08, 0, 0.172, 0.275, 1.899, 0x727171, 5);
	}
	for (let j = 0; j < 3; j++)
		shelterPut(0, 0.731 + j * 0.577, -0.725, 4.849, 0.052, 0.072, steel);
	shelterPut(0, 2.547, 0.377, 3.651, 0.048, 0.092, 0xffcf8d, 11);
	bench(0, 2.8, 0, 5.4, 0.22, 1.98, steel);
	bench(0, 2.99, 0, 5.5, 0.18, 2.03, snow);
	bench(0, 1.3, -0.8, 5, 2.6, 0.08, 0x65828e, glass);
	for (const i of [-2.4, 2.4]) {
		bench(i, 1.32, 0, 0.115, 2.8, 0.115, steel);
		post(...shelter.world(i, 0));
	}
	a.sign(
		shelter,
		height(1893, 1101),
		0,
		2.47,
		1,
		5,
		0.54,
		"ШАТТЛ   •   СУЛИМОВКА",
	);
	furniture.finish();
	for (const [x, z] of [
		[1937, 1516],
		[1942, 1512],
		[1931, 1504],
		[1928, 1497],
		[1946, 1548],
		[1866, 1268],
		[1893, 1101],
	]) {
		lamps.push([x, height(x, z) + 3.64, z, 3]);
		pools.push([x, z, 8.78, 0.82]);
	}
	const updateRoad = curbs(group);
	a.finish();
	return { lamps, gates, bore, updateRoad };
}
function dispose(group) {
	group.removeFromParent();
	group.traverse((m) => {
		if (m.isInstancedMesh) {
			m.dispose();
			if (m.geometry.attributes.finish) m.geometry.dispose();
		} else if (m.geometry) m.geometry.dispose();
	});
}
export function plateau(root, quality, assets) {
	const world = new T.Group();
	world.name = "Роза Плато";
	root.add(world);
	const lift = gondola(root, assets.streets),
		lots = parkingState(),
		{ lamps, gates, bore, updateRoad } = roadsides(world);
	// At kilometre distances the bridge can frame the entire village.
	// Keep silhouettes and lit windows. Cull small fittings by their own bounds.
	const signs=world.children.filter(m=>m.isMesh&&!m.isInstancedMesh&&m.geometry.type==='PlaneGeometry')
  const furniture = [];
	for (const m of world.children) {
		if (!["pt:lantern","pt:seat","pt:urn","pt:ski"].includes(m.name)) continue;
		m.computeBoundingSphere();
		furniture.push(m);
	}
	const updateGuide = guide(lots),
		parked = [];
	for (const [i, s] of slots.entries()) {
		if (
			!assets.spawn ||
			s.accessible ||
			i % 6 !== 4 ||
			solid(s.x, s.z, 1.4) ||
			nearestRoad(s.x, s.z).d < 3.5
		)
			continue;
		const car = assets.spawn(i + 29,true);
		lots.occupy(s.id, "guest-" + i);
		const c = cos(s.a),
			v = sin(s.a);
		for (const u of [-1.48, 0, 1.48]) post(s.x + c * u, s.z + v * u, 0.96);
		const pitch = Math.atan(
			(height(s.x + c * 1.4, s.z + v * 1.4) -
				height(s.x - c * 1.4, s.z - v * 1.4)) /
				2.8,
		);
		const roll = Math.atan(
			(height(s.x + v, s.z - c) - height(s.x - v, s.z + c)) * 0.5,
		);
		parked.push({
			car,
			pose: { x: s.x, y: s.y + 0.028, z: s.z, angle: -s.a, pitch, roll },
		});
	}
	const walks = footpaths
		.filter((e) => {
			if (e.w < 9 || e.r.k === "track" || e.r.k === "steps") return false;
			for (let t = 0; t <= e.w; t += 0.5) {
				const [x, z] = e.world(t, 0);
				if (solid(x, z, 0.4) || nearestRoad(x, z).d < 0.8) return false;
			}
			return true;
		})
		.slice(0, 32);
	function people(residents, eye, t, make, active, player) {
		for (const [i, e] of walks.entries()) {
			const near = active && hypot(eye.x - e.x, eye.z - e.z) < 95;
			if (!near) {
				if (e.actor) e.actor.model.visible = false;
				continue;
			}
			if (!residents.length) continue;
			if (!e.actor) {
				const source = residents[i % residents.length];
				e.actor = make(
					{
						...source,
						id: "plateau-guest-" + i,
						appearance: "npc-" + ((i % 5) + 1),
						lookVersion: 5,
					},
					i + 20,
				);
				e.actor.dress(true);
				e.actor.shadow.visible = false;
			}
			const { model, parts } = e.actor;
			const phase = t * 1.27 + i * 7.43,
				dist = phase % (2 * e.w),
				dir = dist < e.w ? 1 : -1;
			const [x, z] = e.world(dir > 0 ? dist : 2 * e.w - dist, 0);
			model.visible = !player || hypot(player.x - x, player.z - z) > 0.86;
			model.position.set(x, height(x, z) + 0.05, z);
			model.rotation.y = Math.atan2(dir * e.c, dir * e.s);
			for (const [k, sign] of [
				["L", 1],
				["R", -1],
			]) {
				const swing = sign * sin(phase * 4.3);
				parts["Arm" + k].rotation.x = 0.12 + swing * 0.28;
				parts["Leg" + k].rotation.x = -swing * 0.37;
				parts["Knee" + k].rotation.x = 0.12 + max(swing, 0) * 0.32;
				parts["Foot" + k].rotation.x =
					-parts["Leg" + k].rotation.x - parts["Knee" + k].rotation.x;
			}
		}
	}
	const roofs = roofBatches(world, buildings);
	const chunks = new Map(),
		rooms = new Map();
	for (const b of buildings) {
		if (b.id === 7225891) continue;
		const x = Math.floor(b.x / 72) * 72 + 36,
			z = Math.floor(b.z / 72) * 72 + 36,
			k = x * 10000 + z;
		if (!chunks.has(k)) chunks.set(k, { x, z, b: [], layers: [] });
		chunks.get(k).b.push(b);
		if (b.open) {
			const [x, z] = b.entry.world(0, 1.27);
			lamps.push([x, b.y + 2.46, z, 1]);
			pools.push([x, z, 5.72, 0.82]);
		}
	}
	const lights = Array.from({ length: window.ride.compact||quality < 0.7 ? 2 : 5 }, () => {
		const l = new T.PointLight(0xffb66e, 0, 15, 1.65);
		root.add(l);
		return l;
	});
	const dev = new URLSearchParams(location.search).has("plateauDebug");
	let panel,
		prev = 0,
		frames = 0,
		debug;
	if (dev) {
		panel = document.createElement("pre");
		panel.style.cssText =
			"position:fixed;left:8px;top:85px;background:#102433dd;color:white;z-index:40;padding:10px;font:13px monospace;pointer-events:none";
		document.body.append(panel);
		debug = new T.Group();
		world.add(debug);
		const a = batch(debug);
		for (const s of slots)
			a.block(s.x, s.y + 0.18, s.z, 5.1, 0.12, 2.4, s.a, 0x24cbb0);
		for (const b of buildings)
			for (const e of b.edges)
				a.face(e, b.y)(e.w / 2, 0.73, 0, e.w, 0.11, 0.14, 0xff4236);
		for (const r of roads)
			for (let j = 0; j < r.p.length - 1; j++) {
				const e = frame(r.p, j);
				for (let k = 0; k < e.w; k += 2) {
					const [x, z] = at(e, k);
					a.block(
						x,
						(r.tunnel ? tunnelY(x) : height(x, z)) + 0.3,
						z,
						1.7,
						0.08,
						0.24,
						e.angle,
						r.car ? 0xff9233 : 0x29bbff,
					);
				}
			}
		a.finish();
	}
	function covered(eye) {
		if (eye.x < 1793 || eye.x > 2054 || Math.abs(eye.y - tunnelY(eye.x)) > 5.27)
			return false;
		return nearestRoad(eye.x, eye.z, "tunnel").d < 0.51;
	}
	let pending = 0;
	function tick(eye, t, night, shade=Number(night)) {
		lift.update(t, eye, night);
		updateGuide(eye, t);
		for (const { car, pose } of parked) car(pose, eye);
		const mobile=window.ride.economy, trimRange=window.ride.reduced?98:mobile?134:window.ride.lean?305:620;const distance = hypot(eye.x - 1870, eye.z - 1260);
		world.visible = distance < 2300-945*shade
   for(const m of signs)m.visible=eye.distanceToSquared(m.position)<(mobile?158:305)**2
		for (const m of furniture) {
			const {center,radius} = m.boundingSphere;
			const d2=eye.distanceToSquared(center)
   m.castShadow=d2<(radius+(mobile?29:58))**2&&m.name!=="pt:urn"
   m.visible = d2 < (radius + (m.name === "pt:lantern" ? (window.ride.reduced?102:mobile?150:window.ride.lean?300:660) : (window.ride.reduced?43:mobile?63:window.ride.lean?142:425)))**2;
		}
		lighting(shade);
		bore(eye);
		updateRoad(eye);
		let visible = 0,
			detail = 0;
		const queue = [];
   const ranges=[Math.min(2050,1820-1080*shade),window.ride.reduced?87:mobile?108:window.ride.lean?185:quality<.7?215:344,window.ride.reduced?42:mobile?55:quality<.7?78:102];
		for (const c of chunks.values()) {
			const d = hypot(c.x - eye.x, c.z - eye.z);
			if (c.trim && c.trimVisible !== (d < trimRange)) {
				c.trimVisible = d < trimRange;
				for (const mesh of c.trim) mesh.visible = c.trimVisible;
			}
			for (let l = 0; l <= 2; l++) {
				const range=ranges[l];
				// Prefetch behind the same visibility threshold, prioritising visible work.
				if(l>0&&c.tasks?.[l]&&d>range+68){dispose(c.tasks[l].layer);c.tasks[l]=null}
    if (!c.layers[l] && d < range + (l&&mobile?32:45))
					queue.push({ c, l, show: d < range + 17, score: d + l * 21 + (d < range ? 0 : 2200) });
				if (c.layers[l]) {
					const show = d < range + 17;
					if (l === 0 && c.layers[l].visible !== show) roofs.show(c.layers[l],show);
					c.layers[l].visible = show;
					if (c.layers[l].visible) {
						if (l === 0) visible++;
						if (l === 2) detail++;
					}
					if (l > 0 && d > range + (mobile?67:99)) {
						dispose(c.layers[l]);
						c.layers[l] = null;
					}
				}
			}
		}
		// Bring up the closest envelopes first. Neighbouring detail streams in
		// incrementally, even when a spectator jumps between districts.
		queue.sort((a, b) => a.score - b.score);
		const deadline = performance.now() + (mobile?1.3:pending > 16 ? 3 : 1.4);
		pending = queue.length;
		for (const { c, l, show } of queue) {
			c.tasks ??= [];
			if (!c.tasks[l]) {
				const layer = new T.Group();
				layer.userData.detailLevel=l; c.tasks[l] = { layer, library: kit(layer), i: 0 };
			}
			const task = c.tasks[l];
			while (task.i < c.b.length) {
				building(task.layer, c.b[task.i++], l, task.library, roofs);
				if (performance.now() > deadline) break;
			}
			if (task.i === c.b.length) {
				task.library.finish();
				if (l === 0) {
					roofs.show(task.layer,show);
					c.trim = task.layer.children.filter(m =>
						m.geometry?.type==="PlaneGeometry"||["pt:doorframe","pt:portico","pt:ski","pt:urn","pt:pull","pt:sconce"].includes(m.name));
					c.trimVisible = hypot(c.x - eye.x, c.z - eye.z) < trimRange;
					for (const mesh of c.trim) mesh.visible = c.trimVisible;
				}
				task.layer.visible = show;
				c.layers[l] = task.layer;
				world.add(task.layer);
				c.tasks[l] = null;
				pending--;
			}
			if (performance.now() > deadline) break;
		}
		for(const c of chunks.values())for(let l=1;l<=2;l++){
    const layer=c.layers[l]
    if(layer?.visible)for(const mesh of layer.children)mesh.userData.refine?.(eye,mobile,window.ride.lean)
   }
   roofs.flush?.();let nextRoom, closest = mobile?45:74;
		for (const b of buildings)
			if (b.open) {
				const d = hypot(eye.x - b.entry.x, eye.z - b.entry.z);
				const room = rooms.get(b);
				if (!room && d < closest) {
					closest = d;
					nextRoom = b;
				}
				if (room) {
					room.visible = d < (mobile?34:62);
					if (room.visible) room.userData.slide?.(eye);
				}
				if (d > (mobile?61:94) && room) {
					dispose(rooms.get(b));
					rooms.delete(b);
				}
			}
		if (nextRoom && (closest < 52 || performance.now() < deadline)) {
			const g = new T.Group();
			interior(g, nextRoom);
			g.userData.slide?.(eye);
			g.visible = closest < (mobile?34:62);
			world.add(g);
			rooms.set(nextRoom, g);
		}
		for (const gate of gates) {
			const target = gate.position.distanceTo(eye) < 32 ? -1.48 : 0;
			gate.rotation.x +=
				(target - gate.rotation.x) *
				(1 - Math.exp(-6 * min(0.2, max(0, t - (gate.userData.last ?? 0)))));
			gate.userData.last = t;
		}
		if (!world.visible||distance>962) {
			for (const light of lights) light.intensity = 0;
		} else {
			const nearest=[]
   for(const p of lamps){
    const d=(p[0]-eye.x)**2+(p[2]-eye.z)**2+((p[1]-eye.y)*1.2)**2
    let i=nearest.length
    if(i===lights.length&&d>=nearest[i-1][0])continue
    while(i>0&&nearest[i-1][0]>d)i--
    nearest.splice(i,0,[d,p])
    if(nearest.length>lights.length)nearest.pop()
   }
   for(const a of nearest)a[0]=Math.sqrt(a[0])
			const room = roomAt(eye.x, eye.z);
			lights.forEach((l, i) => {
				const [dist, p] = nearest[i];
				l.position.set(...p);
				l.color.set(p[3] === 2 ? 0xffe4be : p[3] ? 0xffbd7a : 0xffdda1);
				l.intensity =
					(1 - T.MathUtils.smoothstep(dist, 19, 39)) *
					(p[3] ? 4+11*shade : 36*shade);
				if (p[3] === 3) l.intensity = 5+23*shade;
				if (p[3] === 2)
					l.intensity = 23 * (1 - T.MathUtils.smoothstep(dist, 5, 10));
				if (i === 0 && room) {
					const [x, z] = room.entry.world(0, -room.entry.d / 2);
					l.position.set(x, room.y + 2.58, z);
					l.intensity = 7;
					l.color.set(0xffbd82);
				}
			});
		}
		if (dev && ++frames && t - prev > 0.45) {
			panel.textContent = [
				describe(eye.x, eye.z),
				(43.672 - eye.z / 111120).toFixed(6) +
					"  " +
					(40.295 + eye.x / 80500).toFixed(6),
				eye.toArray().map(Math.round).join(" / ") +
					"   " +
					Math.round(eye.y + 560) +
					" м",
				visible +
					" чанков  •  LOD0 " +
					detail +
					"  •  " +
					rooms.size +
					" залов",
				slots.length + " мест  •  " + Math.round(frames / (t - prev)) + " FPS",
			].join("\n");
			frames = 0;
			prev = t;
		}
	}
	return {
		mountainLight,
  // Include a lobby and a shop before driving. The spawn may face empty highway.
  samples(){
   const g=new T.Group()
   for(const b of [buildings.find(b=>b.open&&b.style==="lodge"),buildings.find(b=>b.open&&b.id===113147798)]){
    if(!b)continue
    const room=new T.Group()
    interior(room,b);g.add(room)
    const library=kit(g)
    building(g,b,1,library,roofs);library.finish()
   }
   return g
  },
  setQuality(value) { quality = value; },
		tick,
		covered,
		get pending() {
			return pending;
		},
		lift,
		lots,
		height,
		people,
		pois,
		slots,
		describe,
		roomAt,
		region,
	};
}
