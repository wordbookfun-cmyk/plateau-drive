import * as T from "/plateau-drive/three/build/three.module.js";
import { GLTFLoader } from "/plateau-drive/three/examples/jsm/loaders/GLTFLoader.js";
import {
	materials,
	driverHands,
	draw,
	mesh,
	group,
	block,
	line,
} from "./e34.js?v=5.1";
import { headRig } from "./e34-view.js?v=5.1";
import { drawMirrors } from "./drive-cabin.js?v=5.1";
import { windscreen } from "./cockpit-glass.js?v=5.1";
import { instruments } from "./cockpit-dials.js?v=5.1";
const V = T.Vector3,
	{ PI, exp, abs } = Math,
	{ clamp, smoothstep } = T.MathUtils;
function settings(p, name) {
	const key = `lolztown.cabin.${p.id}`;
	const cfg = {
		ex: 0,
		ey: 0,
		ez: 0,
		pitch: p.pitch,
		lens: p.lens,
		lower: 0.078,
		zoom: 1.6,
		inertia: 0.83,
		lead: 0.72,
		bank: 0.9,
		heave: 1,
		slip: 0.95,
		warp: 0,
		grime: 1,
		auxTach: 0,
	};
	const box = document.createElement("aside");
	box.hidden = true;
	box.style.cssText =
		"position:fixed;top:75px;right:20px;z-index:151;background:#101419f5;color:white;padding:16px;font:14px/2 system-ui;border-radius:10px";
	box.textContent = `${name}　·　Посадка　 K`;
	document.body.append(box);
	let saved = {};
	try {
		saved = JSON.parse(localStorage.getItem(key)) || {};
	} catch {}
	const inputs = {};
	function refresh() {
		for (const k in inputs) inputs[k].value = cfg[k];
		try {
			localStorage.setItem(key, JSON.stringify(cfg));
		} catch {}
	}
	for (const [k, text, min, max, step] of [
		["ex", "Вправо", -0.045, 0.045, 0.002],
		["ey", "Высота", -0.055, 0.06, 0.002],
		["ez", "Назад", -0.068, 0.046, 0.002],
		["pitch", "Взгляд вниз", 0, 17, 0.5],
		["lens", "Фокус, мм", 13, 38, 0.25],
		["grime", "Стекло", 0.3, 1, 0.05],
		...(p.id === "vaz-2105" ? [["auxTach", "Тахометр", 0, 1, 1]] : []),
	]) {
		const label = document.createElement("label"),
			a = document.createElement("input");
		label.style.cssText = "display:grid;grid-template-columns:115px 134px";
		label.textContent = text;
		if (Number.isFinite(saved[k])) cfg[k] = clamp(saved[k], min, max);
		Object.assign(a, { min, max, step, type: "range", value: cfg[k] });
		a.oninput = () => {
			cfg[k] = Number(a.value);
			refresh();
		};
		a.onchange = () => a.blur();
		inputs[k] = a;
		label.append(a);
		box.append(label);
	}
	box.append(
		document.createElement("br"),
		"P · дворники　O · авто　Z · взмах",
		document.createElement("br"),
		"0 · сброс пробега　Y · ночь",
		document.createElement("br"),
		"Осмотр · удерживайте 7, 8 или 9",
	);
	const head = headRig(cfg),
		apply = head.apply;
	head.apply = (camera, root, target, look, tilt, held, dt) => {
		const yaw = clamp(look, -0.95, 1.07);
		apply(camera, root, target, yaw, tilt, held, dt);
		const lean = smoothstep(-tilt, 0.36, 1.12);
		const offset = new V(
			0.18 * smoothstep(look, 0.18, 0.72) * lean,
			-0.124 * lean,
			-0.147 * lean,
		).applyQuaternion(root.getWorldQuaternion(new T.Quaternion()));
		camera.position.add(offset);
		target.add(offset);
		if (yaw !== look)
			target
				.sub(camera.position)
				.applyAxisAngle(camera.up, yaw - look)
				.add(camera.position);
	};
	return { cfg, head, box, refresh };
}
function mirrorSet(frame, parts, m, p) {
	const items = [];
	for (const [name, s] of [
		["Center", 0],
		["Left", -1],
		["Right", 1],
	]) {
		let face = parts[name]?.children[0];
		if (!face) {
			if (s) throw Error(`Missing mirror glass: ${p.id} ${name}`);
			const g = group(frame, 0, 1.36, -0.305);
			g.rotation.y = -0.23;
			const w = 0.199,
				h = 0.052;
			block(g, m.trim, 0, 0, -0.013, w + 0.015, h + 0.014, 0.021, 0.009);
			line(g, m.seal, 0.009, [
				[0, 0, -0.02],
				[0, 0.04, -0.015],
				[0, 0.128, 0.013],
			]);
			const outline = new T.Shape();
			const x = w / 2,
				y = h / 2,
				r = 0.007;
			outline.moveTo(-x + r, -y);
			outline.lineTo(x - r, -y);
			outline.quadraticCurveTo(x, -y, x, -y + r);
			outline.lineTo(x, y - r);
			outline.quadraticCurveTo(x, y, x - r, y);
			outline.lineTo(-x + r, y);
			outline.quadraticCurveTo(-x, y, -x, y - r);
			outline.lineTo(-x, -y + r);
			outline.quadraticCurveTo(-x, -y, -x + r, -y);
			face = mesh(g, new T.ShapeGeometry(outline), m.trim, 0, 0, -0.0015);
		}
		const target = new T.WebGLRenderTarget(s ? 320 : 576, 144);
		const geo = face.geometry,
			attr = geo.attributes.position;
		geo.computeBoundingBox();
		const bounds = geo.boundingBox,
			span = bounds.getSize(new V());
		const uv = new T.BufferAttribute(new Float32Array(attr.count * 2), 2);
		for (let i = 0; i < attr.count; i++)
			uv.setXY(
				i,
				1 - (attr.getX(i) - bounds.min.x) / span.x,
				(attr.getY(i) - bounds.min.y) / span.y,
			);
		geo.setAttribute("uv", uv);
		face.material = new T.MeshBasicMaterial({
			map: target.texture,
			side: T.DoubleSide,
			polygonOffset: true,
			polygonOffsetFactor: -1,
			polygonOffsetUnits: -2,
		});
		if (p.id === "lada-niva" && s) {
			// Place the reflection camera at the centre of the actual glass.
			face.position.copy(bounds.getCenter(new V()));
			// Account for the different pitch and roll of the two stamped housings.
			const eye = new V(...p.eye),
				axis = face.position.clone().sub(eye).normalize();
			const across = axis
				.clone()
				.cross(new V(0, 1, 0))
				.normalize();
			const up = across.clone().cross(axis),
				projected = new T.Box2();
			const vertex = new V(),
				point = new T.Vector2();
			for (let i = 0; i < attr.count; i++) {
				vertex.fromBufferAttribute(attr, i).sub(eye);
				const depth = vertex.dot(axis);
				point.set(-vertex.dot(across) / depth, vertex.dot(up) / depth);
				projected.expandByPoint(point);
				uv.setXY(i, point.x, point.y);
			}
			for (let i = 0; i < attr.count; i++) {
				projected.getParameter(point.fromBufferAttribute(uv, i), point);
				uv.setXY(i, point.x, point.y);
			}
			projected.getSize(point);
			span.x = (span.y * point.x) / point.y;
			geo.center();
		} else if (p.id !== "lada-niva") face.position.z += 0.002;
		items.push({
			target,
			mirror: face,
			cam: new T.PerspectiveCamera(s ? 29 : 16, span.x / span.y, 0.08, 360),
			aim: new V(s * 2.7, 0.45, 10),
		});
	}
	return {
		draw(root, renderer, scene, camera) {
			drawMirrors(root, items, camera, renderer, scene);
		},
		dispose() {
			for (const a of items) a.target.dispose();
		},
	};
}
function controls(frame, parts, p, m, c) {
	const [x, y, z, tilt, radius, ratio] = p.wheel,
		eye = new V(...p.eye);
	const col = group(frame, x, y, z);
	col.rotation.x = tilt;
	const wheel = group(col);
	function pivot(obj, parent) {
		parent.updateWorldMatrix(true, false);
		parent.attach(obj);
	}
	pivot(parts.Wheel, wheel);
	if (parts.Horn) pivot(parts.Horn, wheel);
	if (parts.Badge) pivot(parts.Badge, wheel);
	col.position.y += p.raise || 0;
	const gripCol = new T.Group();
	gripCol.position.copy(col.position).sub(eye);
	gripCol.rotation.x = tilt;
	gripCol.scale.set(radius / 0.184, radius / 0.184, 1);
	let lever,
		knob,
		old = 1,
		next = 1,
		shift = 0,
		lastSteer = 0;
	if (p.lever) {
		const [kx, ky, kz, by, bz] = p.lever;
		lever = group(frame, kx, by, bz);
		pivot(parts.Shifter, lever);
		knob = group(lever, 0, ky - by, kz - bz);
		const map = draw(256, 256, (g) => {
			g.fillStyle = "#222327";
			g.fillRect(0, 0, 256, 256);
			g.strokeStyle = g.fillStyle = "#f1e7d5";
			g.lineWidth = 7;
			g.textAlign = "center";
			g.font = "bold 44px Arial";
			for (let i = 0; i < 3; i++) {
				const x = 60 + i * 68;
				g.fillText(["1", "3", c.gears.length === 5 ? "5" : ""][i], x, 79);
				g.fillText(["2", "4", "R"][i], x, 208);
				g.beginPath();
				g.moveTo(x, i === 2 && c.gears.length === 4 ? 128 : 91);
				g.lineTo(x, 161);
				g.stroke();
			}
			g.fillRect(57, 124, 141, 7);
		});
		const cap = mesh(
			knob,
			new T.CylinderGeometry(0.015, 0.018, 0.006, 40),
			[m.trim, new T.MeshStandardMaterial({ map, roughness: 0.5 }), m.trim],
			0,
			0.007,
			0,
		);
		cap.rotation.x = 0.21;
	} else {
		lever = group(frame, x + 0.039, y - 0.012, z - 0.101);
		line(lever, m.trim, 0.009, [
			[0, 0, 0],
			[0.052, 0, 0.002],
			[0.11, 0.013, 0.012],
		]);
		block(lever, m.black, 0.127, 0.013, 0.012, 0.06, 0.023, 0.024, 0.01);
	}
	const grip = new V();
	function gate(g) {
		return !g
			? [0, 0]
			: g < 0
				? [1, 1]
				: [Math.floor((g - 1) / 2) - 1, g % 2 ? -1 : 1];
	}
	function shifter(gear, phase) {
		if (p.auto) {
			lever.rotation.x = gear < 0 ? -0.31 : gear === 0 ? 0 : 0.18;
			lever.rotation.z = gear < 0 ? 0.18 : gear > 0 ? -0.165 : 0;
			return grip;
		}
		const a = gate(old),
			b = gate(gear);
		lever.rotation.z =
			-0.157 * T.MathUtils.lerp(a[0], b[0], smoothstep(phase, 0.39, 0.61));
		lever.rotation.x =
			0.16 *
			(a[1] * (1 - smoothstep(phase, 0.24, 0.42)) +
				b[1] * smoothstep(phase, 0.6, 0.77));
		return grip
			.copy(knob.position)
			.applyQuaternion(lever.quaternion)
			.add(lever.position)
			.sub(eye);
	}
	const floor = p.floor;
	if (p.id === "lada-niva") {
		// Lower the nose of the original shroud with the rim, keeping its mount still.
		const shell = parts.Cabin.children.find(
			(o) => o.userData.sourceMaterial === "Material.005",
		);
		const a = shell.geometry.attributes.position;
		for (let j = 0; j < a.count; j++) {
			const u = a.getX(j),
				v = a.getY(j),
				d = a.getZ(j);
			if (
				u < -0.29 &&
				u > -0.41 &&
				v > 0.76 &&
				v < 0.956 &&
				d > -0.541 &&
				d < -0.26
			) {
				const k = smoothstep(d, -0.535, -0.275);
				a.setXYZ(j, u, v + p.raise * k, d - 0.033 * k);
			}
		}
		shell.geometry.computeVertexNormals();
	}
	if (p.raise && p.id !== "lada-niva" && p.id !== "vaz-2105") {
		const collar = mesh(
			frame,
			new T.CylinderGeometry(0.032, 0.039, 0.127, 24),
			m.trim,
			x,
			y + p.raise * 0.45,
			z - 0.047,
		);
		collar.rotation.x = PI / 2 + tilt;
	}
	if (p.id === "lada-priora") {
		for (const side of [-1, 1]) {
			const g = group(frame, x + side * 0.06, y - 0.02, z - 0.108);
			line(g, m.seal, 0.01, [
				[0, 0, 0],
				[side * 0.068, 0.017, 0.007],
				[side * 0.104, 0.027, 0.02],
			]);
			block(g, m.trim, 0.105 * side, 0.027, 0.02, 0.055, 0.023, 0.024, 0.009);
		}
	}

	for (const side of [-1, 1]) {
		const cx = abs(x) * side,
			cz = z - 0.037;
		block(frame, m.felt, cx, floor - 0.015, cz, 0.49, 0.028, 0.79, 0.012);
		block(frame, m.seal, cx, floor + 0.004, cz, 0.412, 0.009, 0.62, 0.004);
		for (let i = -9; i <= 9; i++)
			block(
				frame,
				m.edge,
				cx + i * 0.0205,
				floor + 0.009,
				cz,
				0.004,
				0.004,
				0.538,
				0.001,
			);
	}
	for (const s of [-1, 1]) {
		if (!p.auto) continue;
		const edge = 0.735;
		block(
			frame,
			m.trim,
			s * edge,
			floor + 0.148,
			z - 0.347,
			0.054,
			0.352,
			0.55,
			0.027,
		);
	}
	const pedals = [];
	const pedalFinish =
		p.id === "vaz-2105" ? m.surface(0x656462, 0.67, 1.4) : m.edge;
	if (p.id === "vaz-2105") {
		const coat = pedalFinish.onBeforeCompile;
		pedalFinish.customProgramCacheKey = () => "2105-pedal";
		pedalFinish.onBeforeCompile = (shader) => {
			coat(shader);
			shader.fragmentShader = shader.fragmentShader.replace(
				"#include <opaque_fragment>",
				`
 float rib=(grainP.y-.45)*155.;
 float valley=1.-smoothstep(.07,.24,abs(fract(rib)-.5));
 float closeup=1.-smoothstep(.32,.72,fwidth(rib));
 outgoingLight*=1.+closeup*(.22*sin(6.283*rib)-.69*valley);
 #include <opaque_fragment>`,
			);
		};
	}
	const [px, py, pz] = p.pedal;
	if (p.id === "lada-niva")
		block(frame, m.trim, -0.54, 0.614, -0.752, 0.247, 0.288, 0.054, 0.023);
	if (!p.auto)
		block(frame, m.seal, px, py + 0.021, pz - 0.023, 0.42, 0.072, 0.118, 0.013);
	for (const [name, i] of [
		["Brake", 0],
		["Accelerator", 1],
		["Clutch", -1],
	]) {
		if (i < 0 && p.auto) continue;
		const anchor = group(frame, px + i * 0.108, py, pz);
		const pedal = parts[name];
		pivot(pedal, anchor);
		if (p.id === "lada-priora") {
			pedal.position.z += 0.233;
			pedal.position.y += 0.028;
			pedal.position.x -= 0.056;
			line(anchor, m.metal, 0.008, [
				[0, 0, 0],
				[0, -0.08, 0.008],
				[i === 1 ? 0.022 : 0, -0.17, 0.016],
			]);
		}
		for (const o of pedal.children)
			o.material =
				o.userData.sourceMaterial === "detali" ? pedalFinish : m.edge;
		if (p.auto) {
			if (!i) {
				for (let j = -2; j <= 2; j++)
					block(
						pedal,
						m.trim,
						-0.402,
						0.377 + 0.01 * j,
						-0.998,
						0.094,
						0.005,
						0.006,
						0.001,
					);
			} else {
				for (let j = -1; j <= 1; j++) {
					const strip = block(
						pedal,
						m.trim,
						-0.228 + j * 0.011,
						0.413,
						-0.963,
						0.004,
						0.133,
						0.004,
						0.001,
					);
					strip.rotation.x = -0.27;
				}
			}
		}
		pedals.push([anchor, i]);
	}
	if (parts.Parking) pivot(parts.Parking, group(frame, -0.66, 0.56, -1.06));
	let parking;
	if (parts.Handbrake) {
		parking = group(frame, 0.025, 0.409, -0.034);
		pivot(parts.Handbrake, parking);
	} else if (!p.auto) {
		parking = group(frame, -0.068, floor + 0.115, z + 0.335);
		block(
			frame,
			m.trim,
			-0.068,
			floor + 0.067,
			z + 0.335,
			0.074,
			0.15,
			0.112,
			0.017,
		);
		line(parking, m.seal, 0.014, [
			[0, 0, 0],
			[0, 0.036, -0.08],
			[0, 0.046, -0.2],
		]);
		block(parking, m.trim, 0, 0.047, -0.173, 0.037, 0.035, 0.126, 0.015);
	}
	return (root) => {
		const hands = driverHands(root, m, gripCol, shifter);
		return (b, dt, hand) => {
			if (b.gear !== next) {
				old = next;
				next = b.gear;
				shift = p.auto ? 0 : 0.5;
			}
			shift = Math.max(0, shift - dt);
			const rate = (b.steer - lastSteer) / Math.max(0.001, dt);
			lastSteer = b.steer;
			wheel.rotation.z = -b.steer * ratio;
			hands({ gear: b.gear, steerRate: rate, shift }, wheel.rotation.z, dt);
			for (const [g, i] of pedals)
				g.rotation.x =
					0.29 *
					(i === 0
						? b.brake
						: i > 0
							? b.gas
							: smoothstep(shift, 0, 0.13) *
								(1 - smoothstep(shift, 0.34, 0.5)));
			if (parking)
				parking.rotation.x +=
					(Number(hand) * 0.56 - parking.rotation.x) * (1 - exp(-dt * 12));
			if (parts.Parking) parts.Parking.parent.rotation.x = hand ? 0.28 : 0;
		};
	};
}
// Individually moulded parts on the 2105 share flat exterior materials.
// All coordinates here are GLB-local metres; the grain moves with the part.
function classicTrim(m) {
	const surfaces = {
		DashPad: [0x333333, 0.67, 1.32],
		Glovebox: [0x332f2c, 0.55, 1.75],
		DoorCap: [0x242322, 0.51, 1.46],
		Shelf: [0x1e1e1d, 0.89, 1.6],
		Vent: [0x101112, 0.53, 0.0],
		Switch: [0x191b1c, 0.42, 2.1],
		Console: [0x211f1e, 0.73, 1.6],
		Cluster: [0x1b1d1e, 0.7, 1.83],
		Louvre: [0x61605a, 0.38, 0, 0.31],
		Rim: [0xaaa9a1, 0.28, 0, 0.74],
		Badge: [0xb0aba1, 0.3, 0, 0.58],
		Horn: [0x19191b, 0.48, 1.75],
		Wheel: [0x171819, 0.4, 1.68],
		Stalk: [0x161718, 0.45, 0],
		Crank: [0x959491, 0.33, 0, 0.65],
		Matte__FF242424: [0x4e3b2e, 0.68, 1.33],
		Matte__FF232323: [0x272726, 0.63, 1.54],
		Matte__FF282828: [0x222324, 0.54, 1.73],
		Matte__FF333333: [0x282522, 0.45, 1.45],
		Matte__FF141414_11: [0x141617, 0.84, 1.9],
		mat2__spec: [0x58554e, 0.84, 1.22],
		tkan_122__spec: [0x493d34, 0.92, 2.24],
		carp__spec: [0x333130, 0.98, 1.21],
	};
	const cache = new Map();
	return (part, source, o) => {
		const spec = surfaces[part] ?? (part === "Cabin" ? surfaces[source] : null);
		if (!spec) return;
		if (!cache.has(spec)) {
			const mat = m.surface(...spec);
			mat.vertexColors = !!o.geometry.attributes.color;
			// Soft daylight from the windscreen and side glass. Use the same
			// occlusion as the base coat so recesses stay dark in direct sun.
			const compile = mat.onBeforeCompile;
			mat.customProgramCacheKey = () => `2105-trim-${spec[2]}`;
			mat.onBeforeCompile = (shader) => {
				compile(shader);
				shader.fragmentShader =
					"uniform mat4 cabinLocal;\n" + shader.fragmentShader;
				shader.fragmentShader = shader.fragmentShader.replace(
					"#include <opaque_fragment>",
					`
 vec3 nLocal=mat3(cabinLocal)*transformDirectionByInverseViewMatrix(normal,viewMatrix);
 float topLight=smoothstep(.04,.94,nLocal.y);
 float sideLight=smoothstep(.38,.69,abs(grainP.x));
 float upperLight=smoothstep(.55,.9,grainP.y);
 float fresnelRim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
 float exposure=upperLight*(.32+.68*topLight+.4*sideLight);
 float occlusion=1.;
 #ifdef USE_COLOR
 occlusion=vColor.r;
 #endif
 outgoingLight*=mix(.67,1.12,topLight)*mix(.6,1.,occlusion);
 vec3 cold=vec3(.62,.80,1.);
 outgoingLight+=cold*exposure*occlusion*(.009+.052*fresnelRim+.017*topLight)*(1.-.94*dusk);
 outgoingLight+=dusk*diffuseColor.rgb*(.06+.13*upperLight)*cold;
 #include <opaque_fragment>`,
				);
			};
			cache.set(spec, mat);
		}
		o.material = cache.get(spec);
	};
}

export async function cockpitFor(c, shell) {
	const url = `/plateau-drive/${c.id}.cockpit.`;
	const [p, { scene: asset }] = await Promise.all([
		fetch(`${url}json`).then((r) => r.json()),
		new GLTFLoader().loadAsync(`${url}glb`),
	]);
	const root = new T.Group(),
		frame = new T.Group(),
		parts = {},
		sources = new Map(),
		clones = new Map();
	const ui = settings(p, c.name),
		{ cfg, head } = ui,
		m = materials();
	shell.traverse((o) => {
		if (o.isMesh) sources.set(o.material.name, o.material);
	});
	const finish = p.id === "vaz-2105" ? classicTrim(m) : null;
	asset.updateMatrixWorld(true);
	for (const o of [...asset.children]) {
		const { sourceMaterial: name, part } = o.userData;
		if (!clones.has(name)) {
			const base = sources.get(name);
			if (!base) throw Error(`Missing material ${name}`);
			const mat = base.clone();
			mat.side = T.DoubleSide;
			mat.envMapIntensity = 0.26;
			if (mat.emissive) mat.emissive.set(0);
			mat.transparent = false;
			mat.opacity = 1;
			mat.depthWrite = true;
			if (!mat.map && base.userData.role !== "paint")
				mat.roughness = Math.max(0.46, mat.roughness);
			if (p.auto && name === "mat_inside_gauges") {
				mat.emissiveMap = mat.map;
				mat.emissive.set(0xffffff);
			}
			if (!mat.map && !p.auto && mat.color.r > 0.25)
				mat.color.multiplyScalar(0.57);
			if (name === "Material.001" && p.id === "lada-niva") {
				mat.metalness = 0.19;
				mat.roughness = 0.68;
			}
			clones.set(name, mat);
			m.list.push([mat, mat.color.clone()]);
		}
		o.material = clones.get(name);
		if (part === "Underlay") o.material = m.black;
		if (part === "Seats") o.material = m.seat;
		if (part === "Mat") o.material = m.seal;
		if (p.id === "lada-priora") {
			if (name === "Material.007") o.material = m.black;
			if (name === "Material.006")
				o.material = part === "Wheel" ? m.hub : m.skin;
			if (name === "Material.010") o.material = m.top;
		}
		finish?.(part, name, o);
		if (part === "MirrorSeal") o.material = m.trim;
		if (p.id === "lada-niva" && part === "Wheel") o.material.roughness = 0.77;
		if (p.id === "vaz-2105" && name === "Matte__FFFFFFFF_44")
			o.material.envMapIntensity = 0.08;
		parts[part] ??= group(frame);
		parts[part].add(o);
	}
	if (p.id === "vaz-2105") {
		// Close the open backs of both outer ventilation channels.
		for (const x of [-0.6, 0.586])
			block(frame, m.black, x, 0.848, -0.903, 0.084, 0.039, 0.005);
		block(frame, m.black, 0.071, 0.847, -0.902, 0.096, 0.041, 0.005);
	}
	const mirrors = mirrorSet(frame, parts, m, p);
	const glass = windscreen(frame, parts, p, m, cfg);
	const hands = controls(frame, parts, p, m, c)(root);
	const dials = instruments(frame, parts, p, m, cfg);
	frame.position.set(...p.eye).negate();
	root.rotation.y = -PI / 2;
	root.position.set(-p.eye[2], p.eye[1], p.eye[0]);
	root.add(frame);
	let heat = 12,
		trip = 0;
	return {
		root,
		profile: p,
		...ui,
		glass,
		toggle: (auto) => glass.toggle(auto),
		trip: (b) => {
			trip = b.odo;
		},
		reset() {
			trip = 0;
			heat = 12;
		},
		inspect(camera, target, kind) {
			// Stationary detail views, measured in vehicle coordinates.
			const [x, , z] = p.pedal;
			let a, b;
			if (kind === 7) {
				const d = p.auto ? 0.09 : p.id === "lada-niva" ? 0.074 : 0.044;
				a = [x + 0.02, p.floor + 0.253, z + 0.497];
				b = [x + d, p.floor + 0.121, z + 0.081];
			} else if (kind === 8 && p.lever) {
				const [kx, ky, kz] = p.lever;
				a = [kx + 0.165, ky + 0.246, kz + 0.294];
				b = [kx, ky - 0.071, kz];
			} else if (kind === 8) {
				a = [0.247, 0.98, -0.266];
				b = [-0.226, 0.85, -0.62];
			} else {
				const [cx, cy, cz] = p.wheel;
				const cluster = p.cluster;
				a = [cx, cy + 0.132, cz - 0.036];
				b = cluster;
			}
			camera.clearViewOffset();
			camera.fov = kind === 9 ? 62 : 53;
			camera.position.copy(frame.localToWorld(new V(...a)));
			target.copy(frame.localToWorld(new V(...b)));
		},
		step(b, h, shake) {
			head.step(b, h, shake);
			heat +=
				((b.on ? 89 + 7 * b.gas : -9) - heat) *
				(1 - exp(-h / (b.on ? 85 : 360)));
		},
		update(b, renderer, scene, _body, dt, state) {
			const n = state.night;
			m.local.copy(root.matrixWorld).invert();
			m.dusk.value = n;
			m.amber.value = 0;
			m.wash.value =
				n * Math.exp(-(((b.s - Math.round(b.s / 40) * 40) / 5) ** 2));
			for (const [mat, base] of m.list) {
				mat.color
					.copy(base)
					.multiplyScalar((mat.map?.isTexture ? 0.83 : 0.82) * (1 - 0.55 * n));
				mat.envMapIntensity = 0.27 * (1 - 0.64 * n);
				if (mat.emissiveMap)
					mat.emissiveIntensity = b.ignition ? 0.12 + n * 0.5 : 0;
			}
			hands(b, dt, state.hand);
			dials(b, dt, state, heat, trip);
			mirrors.draw(root, renderer, scene, state.camera);
		},
		dispose(model) {
			ui.box.remove();
			glass.dispose();
			mirrors.dispose();
			const resources = new Set(m.list.map(([mat]) => mat));
			model.traverse((o) => {
				if (o.geometry) resources.add(o.geometry);
				for (const mat of [o.material].flat())
					if (mat) {
						resources.add(mat);
						for (const tex of Object.values(mat))
							if (tex?.isTexture) resources.add(tex);
					}
			});
			for (const r of resources) r.dispose();
		},
	};
}
