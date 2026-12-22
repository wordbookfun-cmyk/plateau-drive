import { winterFinish } from "./winter-finish.js";
import * as T from "/plateau-drive/three/build/three.module.js";
import { GLTFLoader } from "/plateau-drive/three/examples/jsm/loaders/GLTFLoader.js";
const V = T.Vector3;
// Separate connected islands by their full bounds. Never slice body triangles at the arch.
function split(o, pivots, c) {
	const g = o.geometry,
		pos = g.attributes.position,
		idx =
			g.index?.array ?? Uint32Array.from({ length: pos.count }, (_, i) => i);
	const tree = Int32Array.from({ length: pos.count }, (_, i) => i);
	function find(i) {
		while (i !== tree[i]) i = tree[i] = tree[tree[i]];
		return i;
	}
	const weld = new Map(),
		v = new V(),
		points = [];
	for (let i = 0; i < pos.count; i++) {
		v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
		const key = [v.x, v.y, v.z].map((x) => Math.round(x * 10000)).join(",");
		if (weld.has(key)) tree[i] = weld.get(key);
		else weld.set(key, i);
		points.push(v.clone());
	}
	for (let i = 0; i < idx.length; i += 3) {
		const a = find(idx[i]);
		tree[find(idx[i + 1])] = a;
		tree[find(idx[i + 2])] = a;
	}
	const parts = new Map();
	for (let i = 0; i < pos.count; i++) {
		const k = find(i);
		if (!parts.has(k)) parts.set(k, new T.Box3());
		parts.get(k).expandByPoint(points[i]);
	}
	const slots = new Map();
	for (const [k, box] of parts) {
		const mid = box.getCenter(new V());
		const j = (mid.x > 0 ? 0 : 2) + (mid.z > 0 ? 1 : 0),
			p = pivots[j].position,
			r = c.axles[2] + 0.016;
		if (
			Math.abs(mid.z - p.z) < 0.154 &&
			Math.abs(mid.x - p.x) < 0.093 &&
			Math.abs(mid.y - p.y) < 0.094 &&
			box.max.y < p.y + r &&
			box.min.x > p.x - r &&
			box.max.x < p.x + r
		)
			slots.set(k, j);
	}
	if (!slots.size) return;
	const buckets = [[], [], [], [], []];
	for (let i = 0; i < idx.length; i++)
		buckets[slots.get(find(idx[i])) ?? 4].push(idx[i]);
	for (let j = 0; j < 4; j++) {
		if (!buckets[j].length) continue;
		const geo = new T.BufferGeometry();
		for (const [name, attr] of Object.entries(g.attributes))
			geo.setAttribute(name, attr);
		geo.setIndex(buckets[j]);
		const part = new T.Mesh(geo, o.material);
		part.applyMatrix4(o.matrixWorld);
		part.position.sub(pivots[j].position);
		pivots[j].children[0].add(part);
	}
	g.setIndex(buckets[4]);
	if (!buckets[4].length) o.visible = false;
}
export async function exterior(c, { staticSnow = false } = {}) {
	const res=await fetch("/plateau-drive/"+c.id+".model");if(!res.ok)throw Error(c.id);const bytes=await res.arrayBuffer();const decoded=typeof DecompressionStream!=="undefined"?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer():(await import("/plateau-drive/three/examples/jsm/libs/fflate.module.js")).gunzipSync(new Uint8Array(bytes)).buffer; const shell=(await new GLTFLoader().parseAsync(decoded,"/")).scene;
	const box = new T.Box3().setFromObject(shell, true),
		center = box.getCenter(new V());
	shell.position.set(-center.x, -box.min.y, -center.z);
	shell.updateMatrixWorld(true);
	const root = new T.Group(),
		length = box.max.x - center.x;
	const pivots = [0, 1, 2, 3].map((j) => {
		const p = new T.Group();
		p.position.set(
			c.axles[j >> 1],
			c.axles[2] + (j < 2 && c.drive === "FWD" ? 0.022 : 0),
			(j % 2 ? 1 : -1) * c.axles[3],
		);
		p.add(new T.Group());
		root.add(p);
		return p;
	});
	const lamps = [],
		tails = [],
		turns = [];
	shell.traverse((o) => {
		if (!o.isMesh) return;
		const role = o.material.userData.role;
		if (c.id === "bmw-e34") {
			if (o.material.name === "Fog_lights") o.material.emissive.set(0);
			if (o.material.name === "Tail_lights") tails.push(o.material);
			if (o.material.name === "Orange_plastic") {
				const m = o.material.clone();
				o.material = m;
				m.emissive.set(0);
				const blink = { value: 0 };
				const toCar = { value: o.matrixWorld.clone() };
				m.onBeforeCompile = (shader) => {
					Object.assign(shader.uniforms, { blink, toCar });
					shader.vertexShader =
						"uniform mat4 toCar; varying float lampSide;\n" +
						shader.vertexShader.replace(
							"#include <begin_vertex>",
							"#include <begin_vertex>\nlampSide=(toCar*vec4(position,1.)).z;",
						);
					shader.fragmentShader =
						"uniform float blink; varying float lampSide;\n" +
						shader.fragmentShader.replace(
							"#include <emissivemap_fragment>",
							"#include <emissivemap_fragment>\nif(blink==2. || lampSide*blink>0.) totalEmissiveRadiance+=vec3(3.,.75,.015);",
						);
				};
				turns.push(blink);
			}
		}
		if (role === "paint") o.material.color.set(c.color);
		if (role === "glass") o.material.depthWrite = false;
		if (role === "lamp" || (role === "lens" && o.name.includes("scheinwerfer")))
			lamps.push(o.material);
		split(o, pivots, c);
	});
	root.add(shell);
	// The stranded car uses baked frost and has no tank or wheel deposits.
	const finish = staticSnow ? null : winterFinish(root, shell, pivots, c, length);
	const lights = [],
		signals = [];
	const glass = document.createElement("canvas");
	glass.width = glass.height = 64;
	const ctx = glass.getContext("2d"),
		grad = ctx.createRadialGradient(32, 32, 3, 32, 32, 32);
	grad.addColorStop(0, "white");
	grad.addColorStop(0.42, "#ffffff95");
	grad.addColorStop(1, "#ffffff00");
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, 64, 64);
	const glow = new T.CanvasTexture(glass);
	for (const side of [-1, 1]) {
		const light = new T.SpotLight(
			c.torque < 120 ? 0xffdeb0 : 0xebf6ff,
			0,
			86,
			0.46,
			0.66,
			0.98,
		);
		light.position.set(length, 0.63, side * 0.57);
		light.target.position.set(15, -0.56, side * 1.44);
		root.add(light, light.target);
		lights.push(light);
		for (const front of [-1, 1]) {
			// E34 has actual emissive headlamp lenses. Billboard halos were
			// visible in mid-air at oblique angles and through the other wing.
			if (c.id === "bmw-e34") continue;
			const mat = new T.SpriteMaterial({
				map: glow,
				color: front > 0 ? 0xfff6da : 0xff2010,
				blending: T.AdditiveBlending,
				transparent: true,
				depthWrite: false,
			});
			const spot = new T.Sprite(mat);
			spot.position.set(
				front * (length - (front < 0 ? 0.13 : 0.05)),
				c.drive === "AWD" ? 0.83 : front < 0 ? 0.86 : 0.66,
				side * (c.torque > 200 ? 0.73 : 0.61),
			);
			spot.scale.set(0.32, 0.17, 1);
			root.add(spot);
			signals.push({ spot, front, side });
		}
	}
	const shadow = new T.Group();
	const patch = new T.PlaneGeometry(1, 1);
	const dark = new T.MeshBasicMaterial({
		map: glow,
		color: 0x000000,
		transparent: true,
		opacity: 0.82,
		depthWrite: false,
		polygonOffset: true,
		polygonOffsetFactor: -1,
	});
	function contactShade(x, z, w, d) {
		const blob = new T.Mesh(patch, dark);
		blob.position.set(x, 0.037, z);
		blob.rotation.x = -Math.PI / 2;
		blob.scale.set(w, d, 1);
		shadow.add(blob);
		return blob;
	}
	for (const f of [-0.48, 0, 0.48])
		contactShade(length * f, 0, length * 1.61, 2.53);
	const feet = pivots.map((p) =>
		contactShade(p.position.x, p.position.z, 1.17, 0.69),
	);
	root.add(shadow);
	return {
		root,
		shell,
		pivots,
		update(b, mode, signal, time, inside, distance = 0) {
			finish?.(b.tank?.winter, distance, inside);
			shell.visible = shadow.visible = !inside;
			pivots.forEach((p, i) => {
				const q = b.wheels[i];
				p.visible = !inside;
				feet[i].position.y = 0.035 + clampTravel(q.travel);
				p.position.y = c.axles[2] + clampTravel(q.travel);
				p.rotation.y = -q.angle;
				p.children[0].rotation.z = -q.spin;
			});
			for (const blink of turns) blink.value = time % 1 < 0.49 ? signal : 0;
			for (const m of tails)
				m.emissive.setRGB(b.brake > 0.05 ? 1.9 : mode ? 0.32 : 0, 0.002, 0);
			for (const m of lamps)
				if (m.emissive) m.emissive.set(mode ? 0xffefcf : 0);
			for (const light of lights) {
				light.intensity = mode * (c.id === "bmw-e34" ? 39 : 64);
				light.target.position.y = mode === 2 ? 0.24 : -0.56;
			}
			for (const { spot, front, side } of signals) {
				const flash = (signal === side || signal === 2) && time % 1 < 0.49;
				spot.visible =
					!inside &&
					(flash || !!mode || (front < 0 && (b.brake > 0.05 || b.gear < 0)));
				spot.material.color.set(
					flash ? 0xff940a : front > 0 || b.gear < 0 ? 0xfff3ce : 0xff2312,
				);
				spot.material.opacity =
					front < 0 && !flash && b.brake < 0.05 ? 0.46 : 1;
			}
		},
	};
}
const clampTravel = (t) => Math.max(-0.11, Math.min(0.11, t));
