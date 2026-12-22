import * as T from "/plateau-drive/three/build/three.module.js";
import { GLTFLoader } from "/plateau-drive/three/examples/jsm/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "/plateau-drive/three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { at, position } from "./highway-model.js?v=5.1";
import { stranded, milling, bay } from "./road-control.js?v=5.1";
import { exterior } from "./drive-model.js?v=5.1";
import { fleet } from "./drive-physics.js?v=5.1";
const { PI, sin, cos, abs } = Math;
const black = 0x202328,
	steel = 0x777e84,
	snow = 0xd4e1eb,
	red = 0xd02c19,
	white = 0xe6e1d7,
	orange = 0xf77613;
const cube = new T.BoxGeometry(),
	round = new RoundedBoxGeometry(1, 1, 1, window.ride.compact?1:2, 0.095),
	rod = new T.CylinderGeometry(0.5, 0.5, 1, 12),
	plane = new T.PlaneGeometry(),
	cone = new T.CylinderGeometry(0.045, 0.5, 1, 14),
	stone = new T.IcosahedronGeometry(0.5, window.ride.compact?1:3),
	wheel = new T.TorusGeometry(0.117, 0.033, 6, 16);
const visor = new T.CylinderGeometry(
	0.165,
	0.165,
	0.22,
	20,
	1,
	true,
	-1.34,
	2.68,
);
const rockPos = stone.attributes.position;
for (let i = 0; i < rockPos.count; i++) {
	const point = new T.Vector3().fromBufferAttribute(rockPos, i);
	point.multiplyScalar(
		0.96 +
			0.12 * sin(point.x * 15 + point.y * 7) +
			0.1 * cos(point.y * 17 + point.z * 9) +
			0.064 * sin(point.z * 35),
	);
	rockPos.setXYZ(i, point.x, point.y, point.z);
}
stone.computeVertexNormals();
const surfaces = new Map();
function finish(name) {
	if (!surfaces.has(name)) {
		const fetchMap = (m) => {
			const tex = new T.TextureLoader().load("/plateau-drive/rw-" + name + "_" + m + ".jpg");
			tex.wrapS = tex.wrapT = T.RepeatWrapping;
			tex.anisotropy = 6;
			if (m === "diff") tex.colorSpace = T.SRGBColorSpace;
			return tex;
		};
		surfaces.set(
			name,
			new T.MeshStandardMaterial({
				map: name === "gravelly_sand" ? null : fetchMap("diff"),
				normalMap: fetchMap("nor_gl"),
				roughness: 0.89,
				side: T.DoubleSide,
				color: name === "rock_face" ? 0x9babbf : 0xaaa79f,
			}),
		);
	}
	return surfaces.get(name);
}
const materials = new Map(),
	plates = new Map();
function mat(m) {
	if (m?.isMaterial) return m;
	if (!materials.has(m))
		materials.set(
			m,
			new T.MeshStandardMaterial({
				color: m,
				roughness: m === steel ? 0.42 : 0.76,
				metalness: m === steel ? 0.52 : 0,
			}),
		);
	return materials.get(m);
}
function obj(p, g, m, x, y, z, w = 1, h = 1, d = 1) {
	const o = new T.Mesh(g, mat(m));
	o.position.set(x, y, z);
	o.scale.set(w, h, d);
	p.add(o);
	return o;
}
const box = (p, m, ...a) => obj(p, cube, m, ...a);
const bar = (p, m, ...a) => obj(p, rod, m, ...a);
function group(p, x = 0, y = 0, z = 0) {
	const g = new T.Group();
	p.add(g);
	g.position.set(x, y, z);
	return g;
}
export function place(p, s, d, h = 0, reverse = false) {
	const v = at(s),
		g = group(p, ...position(v, d, h + milling(s, d)));
	g.rotation.set(0, -v[4], 0, "YZX");
	if (reverse) g.rotateY(PI);
	return g;
}
function bed(p, s, d, h = 0) {
	const g = place(p, s, d, h),
		v = at(s);
	g.rotation.z = Math.atan(v[6]);
	g.rotation.x = -v[7] + Math.sign(d) * 0.016;
	return g;
}
function pack(root) {
	root.updateWorldMatrix(true, true);
	const bins = new Map(),
		inv = root.matrixWorld.clone().invert();
	root.traverse((o) => {
		if (!o.isMesh || o.userData.dynamic) return;
		const k = o.geometry.uuid + o.material.uuid;
		if (!bins.has(k)) bins.set(k, []);
		bins.get(k).push(o);
	});
	for (const list of bins.values()) {
		if (list.length < 2) continue;
		const m = new T.InstancedMesh(
			list[0].geometry,
			list[0].material,
			list.length,
		);
		list.forEach((o, i) => {
			m.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
			o.removeFromParent();
		});
		root.add(m);
	}
}
function canvas(n, draw) {
	const c = document.createElement("canvas");
	c.width = c.height = n;
	draw(c.getContext("2d"));
	const map = new T.CanvasTexture(c);
	map.colorSpace = T.SRGBColorSpace;
	map.anisotropy = 4;
	return map;
}
const halo = canvas(128, (c) => {
	const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
	g.addColorStop(0, "#fff");
	g.addColorStop(0.24, "#ffffff76");
	g.addColorStop(1, "#ffffff00");
	c.fillStyle = g;
	c.fillRect(0, 0, 128, 128);
});
const shade = new T.MeshBasicMaterial({
	map: halo,
	color: 0x100c0b,
	transparent: true,
	opacity: 0.83,
	depthWrite: false,
});
function shadow(p, w, d) {
	obj(p, plane, shade, 0, 0.026, 0, w, d).rotation.x = -PI / 2;
}
function plate(kind) {
	if (plates.has(kind)) return plates.get(kind);
	const map = canvas(256, (c) => {
		const line = (pts, w, color = "#151718") => {
			c.strokeStyle = color;
			c.lineWidth = w;
			c.lineCap = "round";
			c.beginPath();
			for (const [x, y] of pts) c.lineTo(x, y);
			c.stroke();
		};
		const circle = (x, y, r, color) => {
			c.fillStyle = color;
			c.beginPath();
			c.arc(x, y, r, 0, 7);
			c.fill();
		};
		if (["20", "40", "end", "left", "right"].includes(kind)) {
			const arrow = kind === "left" || kind === "right";
			circle(128, 128, 126, kind === "end" ? "#555" : "#fff");
			circle(
				128,
				128,
				121,
				arrow ? "#1453af" : kind === "end" ? "#fff" : "#d82418",
			);
			if (arrow) {
				c.translate(128, 128);
				c.scale(kind === "left" ? 1 : -1, 1);
				line(
					[
						[52, -52],
						[-51, 51],
						[-51, -20],
					],
					19,
					"white",
				);
				line(
					[
						[-51, 51],
						[20, 51],
					],
					19,
					"white",
				);
			} else if (kind === "end") {
				for (let j = -2; j <= 2; j++)
					line(
						[
							[42 + j * 17, 189 + j * 17],
							[183 + j * 17, 48 + j * 17],
						],
						8,
					);
			} else {
				circle(128, 128, 101, "#ffdf23");
				c.font = "bold 133px Arial";
				c.textAlign = "center";
				c.fillStyle = "black";
				c.fillText(kind, 128, 174);
			}
		} else {
			c.beginPath();
			c.moveTo(128, 18);
			c.lineTo(244, 224);
			c.lineTo(12, 224);
			c.closePath();
			c.fillStyle = "#ffdc22";
			c.fill();
			c.strokeStyle = "#df2019";
			c.lineWidth = 18;
			c.lineJoin = "round";
			c.stroke();
			if (kind === "lights") {
				for (const [i, color] of ["#e22412", "#ffc005", "#0c9942"].entries()) {
					circle(128, 92 + 44 * i, 22, "#161616");
					circle(128, 92 + 44 * i, 17, color);
				}
			} else if (kind === "rock") {
				c.fillStyle = "#191716";
				c.beginPath();
				c.moveTo(76, 201);
				c.lineTo(142, 90);
				c.lineTo(123, 158);
				c.lineTo(106, 202);
				c.fill();
				for (const [x, y] of [
					[145, 143],
					[139, 182],
					[172, 192],
					[160, 166],
				])
					circle(x, y, 9, "black");
			} else if (kind.startsWith("merge")) {
				if (kind.endsWith("L")) {
					c.translate(256, 0);
					c.scale(-1, 1);
				}
				line(
					[
						[98, 193],
						[98, 99],
					],
					14,
				);
				line(
					[
						[173, 193],
						[173, 161],
						[142, 127],
						[142, 99],
					],
					14,
				);
			} else {
				circle(146, 102, 13, "black");
				line(
					[
						[117, 193],
						[132, 159],
						[118, 126],
						[140, 120],
						[152, 150],
					],
					16,
				);
				line(
					[
						[116, 127],
						[91, 191],
					],
					13,
				);
				line(
					[
						[104, 132],
						[180, 188],
					],
					7,
				);
				line(
					[
						[145, 196],
						[186, 196],
						[174, 181],
					],
					13,
				);
			}
		}
	});
	const m = new T.MeshStandardMaterial({
		map,
		emissiveMap: map,
		emissive: 0xffffff,
		emissiveIntensity: 0.29,
		roughness: 0.48,
		alphaTest: 0.45,
		side: T.DoubleSide,
	});
	plates.set(kind, m);
	return m;
}
function sign(root, s, dir, kind, d = 3.98, y = 2.03) {
	const p = place(root, s, d * dir, 0, dir < 0);
	shadow(p, 1.45, 0.95);
	for (const k of [-1, 1]) {
		box(p, black, k * 0.376, 0.054, 0, 0.115, 0.098, 0.53);
		box(p, steel, 0.017, y + 0.138 * k, 0, 0.036, 0.043, 0.48);
		bar(p, black, 0, y + 0.138 * k, 0, 0.082, 0.062, 0.082);
	}
	bar(p, steel, 0, 0.253, 0, 0.098, 0.249, 0.098);
	box(p, steel, 0, 0.085, 0, 0.92, 0.11, 0.44);
	box(p, snow, 0, 0.148, 0, 0.85, 0.025, 0.39);
	bar(p, steel, 0, y / 2, 0, 0.064, y, 0.064);
	const rear = mat(steel);
	if (["20", "40", "end", "left", "right"].includes(kind)) {
		bar(p, rear, -0.036, y, 0, 0.91, 0.026, 0.91).rotation.z = PI / 2;
	}
	obj(p, plane, plate(kind), -0.053, y, 0, 0.91, 0.91).rotation.y = -PI / 2;
}
const amber = new T.MeshBasicMaterial({ color: 0xffad15 });
const lensMap = canvas(128, (c) => {
	c.fillStyle = "#8b8b8b";
	c.fillRect(0, 0, 128, 128);
	c.fillStyle = "#fff";
	for (let i = 0; i < 128; i += 8)
		for (let j = 0; j < 128; j += 8) {
			c.beginPath();
			c.arc(i, j, 3, 0, 7);
			c.fill();
		}
});
function signal(root, z, dir) {
	const s = z.s - dir * z.stop,
		p = place(root, s + dir, dir * 3.86, 0, dir < 0);
	obj(p, round, 0xe69715, 0, 0.36, 0, 0.89, 0.45, 0.57);
	box(p, snow, 0, 0.592, 0, 0.84, 0.026, 0.55);
	shadow(p, 1.9, 1.25);
	for (const side of [-1, 1]) {
		box(p, 0xc78111, 0, 0.36, side * 0.286, 0.68, 0.34, 0.018);
		for (let j = 0; j < 8; j++)
			box(p, black, -0.24 + j * 0.05, 0.37, side * 0.299, 0.023, 0.13, 0.009);
		bar(p, steel, 0.25, 0.16, side * 0.294, 0.17, 0.074, 0.17).rotation.x =
			PI / 2;
		bar(p, black, 0.25, 0.16, side * 0.335, 0.075, 0.023, 0.075).rotation.x =
			PI / 2;
		for (let j = 0; j < 4; j++)
			box(
				p,
				j % 2 ? white : red,
				-0.35 + j * 0.21,
				0.515,
				side * 0.299,
				0.206,
				0.063,
				0.01,
			);
	}
	for (let j = 0; j < 3; j++)
		bar(p, black, 0, 0.76 + j * 0.36, 0, 0.109, 0.047, 0.109);
	box(p, black, -0.45, 0.37, 0, 0.018, 0.27, 0.39);
	for (const i of [-1, 1]) {
		obj(p, wheel, black, 0.25, 0.16, i * 0.29);
		bar(p, steel, -0.34, 0.1, i * 0.21, 0.045, 0.2, 0.045);
		box(p, steel, -0.34, 0.026, i * 0.21, 0.19, 0.04, 0.13);
	}
	for (const side of [-1, 1]) {
		obj(p, wheel, black, 0.25, 0.16, side * 0.322);
		box(p, steel, 0.29, 0.097, side * 0.219, 0.59, 0.056, 0.079);
		for (let j = 0; j < 3; j++)
			box(p, black, 0.16, 2.12 + j * 0.42, side * 0.18, 0.046, 0.23, 0.033);
	}
	for (let j = 0; j < 5; j++)
		box(p, steel, -0.466, 0.285 + j * 0.042, 0, 0.016, 0.014, 0.28);
	for (const side of [-1, 1])
		bar(p, steel, -0.454, 0.374, 0.168 * side, 0.019, 0.258, 0.019);
	bar(p, steel, 0, 1.31, 0, 0.082, 1.55, 0.082);
	obj(p, round, black, 0, 2.55, 0, 0.31, 1.37, 0.49);
	box(p, snow, 0, 3.246, 0, 0.29, 0.037, 0.46);
	const lens = [0xff2208, 0xffac05, 0x24ff72].map((color, i) => {
		const y = 2.97 - i * 0.42;
		for (const k of [-1, 1])
			bar(
				p,
				steel,
				-0.159,
				y + 0.162,
				k * 0.202,
				0.022,
				0.03,
				0.022,
			).rotation.z = PI / 2;
		bar(p, 0x101419, -0.16, y, 0, 0.37, 0.09, 0.37).rotation.z = PI / 2;
		const m = new T.MeshBasicMaterial({
			color,
			map: lensMap,
			toneMapped: false,
		});
		bar(p, m, -0.215, y, 0, 0.304, 0.03, 0.304).rotation.z = PI / 2;
		obj(p, visor, black, -0.266, y, 0).rotation.set(-PI / 2, 0, PI / 2);
		const sprite = new T.Sprite(
			new T.SpriteMaterial({
				map: halo,
				color,
				transparent: true,
				depthWrite: false,
				blending: T.AdditiveBlending,
			}),
		);
		sprite.position.set(-0.31, y, 0);
		sprite.scale.setScalar(0.91);
		p.add(sprite);
		return { m, color, sprite };
	});
	const sm = new T.MeshBasicMaterial({
		map: halo,
		transparent: true,
		depthWrite: false,
		blending: T.AdditiveBlending,
	});
	obj(bed(root, s, dir * 3.27), plane, sm, 0, 0.044, 0, 3, 1.35).rotation.x =
		-PI / 2;
	box(bed(root, s, dir * 1.78), 0xffbd36, 0, 0.031, 0, 0.38, 0.018, 3.45);
	return (state, night) => {
		const phase = state.dir === dir ? state.phase : "RED";
		lens.forEach(({ m, color, sprite }, i) => {
			const enabled =
				i === 0
					? !["GREEN", "YELLOW"].includes(phase)
					: i === 1
						? phase.endsWith("YELLOW")
						: phase === "GREEN";
			m.color.set(enabled ? color : 0x2a2927);
			sprite.visible = enabled;
			sprite.material.opacity = night ? 0.52 : 0.29;
			if (enabled) sm.color.set(color);
		});
		sm.opacity = night ? 0.23 : 0.046;
	};
}
let kit;
async function fittings(root, locations) {
	kit ??= new GLTFLoader().loadAsync("/plateau-drive/roadkit.glb");
	const { scene } = await kit;
	const batch = group(root);
	for (const [p, key, color] of locations) {
		const src = scene.getObjectByName(key);
		const part = obj(batch, src.geometry, color || src.material, 0, 0, 0);
		part.applyMatrix4(p.matrixWorld);
		part.applyMatrix4(root.matrixWorld.clone().invert());
	}
	pack(batch);
}
const skins = new Map();
function plastic(color) {
	if (!skins.has(color)) {
		const m = new T.MeshStandardMaterial({ color, roughness: 0.53 });
		m.onBeforeCompile = (shader) => {
			shader.vertexShader =
				"varying vec3 mold;\n" +
				shader.vertexShader.replace(
					"#include <begin_vertex>",
					"#include <begin_vertex>\nmold=position;",
				);
			shader.fragmentShader =
				"varying vec3 mold;\n" +
				shader.fragmentShader.replace(
					"#include <color_fragment>",
					`#include <color_fragment>
 float grit=fract(sin(dot(floor(mold.xy*410.),vec2(12.9898,78.233)))*43758.54);
 float mud=1.-smoothstep(.0,.32,mold.y+grit*.115+.04*sin(mold.x*19.));
 diffuseColor.rgb*=.79+.2*grit;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.078,.066,.054),mud*.82);
 diffuseColor.rgb*=.54+.46*smoothstep(.096,.15,abs(mold.z));
 `,
				);
		};
		skins.set(color, m);
	}
	return skins.get(color);
}
function rock(p, x, y, z, r, i) {
	const o = obj(p, stone, finish("rock_face"), x, y, z, 1.2 * r, r, 0.86 * r);
	o.rotation.set(i * 0.3, i * 0.7, i * 0.4);
	if (r > 0.5)
		obj(p, stone, snow, x, y + r * 0.37, z, r * 0.77, r * 0.23, r * 0.68);
}
function ribbon(root, rows, m) {
	const pos = [],
		uv = [],
		idx = [];
	rows.forEach((pair, j) => {
		for (const [i, v] of pair.entries()) {
			pos.push(...v);
			uv.push(i, j * 0.33);
		}
		const k = j * 2;
		if (j) idx.push(k - 2, k - 1, k, k, k - 1, k + 1);
	});
	const g = new T.BufferGeometry();
	g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
	g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
	g.setIndex(idx);
	g.computeVertexNormals();
	obj(root, g, m, 0, 0, 0);
}
function asphalt(root, z) {
	const map = canvas(512, (c) => {
		c.fillStyle = "#474441";
		c.fillRect(0, 0, 512, 512);
		for (let i = 0; i < 512; i += 4) {
			c.fillStyle = "rgba(15,13,12," + (0.3 + 0.23 * sin(i)) + ")";
			c.fillRect(i, 0, 2, 512);
		}
		for (let i = 0; i < 10000; i++) {
			c.fillStyle = i % 2 ? "#958e8063" : "#12152263";
			c.fillRect((i * 71) % 512, 256 + 256 * sin(i * 1.32), 2, 3);
		}
		for (const x of [115, 331])
			for (let i = 0; i < 32; i++) {
				c.fillStyle = "#12121752";
				c.fillRect(x, i * 16, 56, 8);
			}
	});
	map.wrapT = T.RepeatWrapping;
	ribbon(
		root,
		Array.from({ length: 77 }, (_, i) => [
			position(at(z.s + i - 38), 0.036 + 0.023 * sin(i), -0.041),
			position(at(z.s + i - 38), 3.93 + 0.04 * sin(8 * i), -0.041),
		]),
		new T.MeshStandardMaterial({
			map,
			normalMap: finish("gravelly_sand").normalMap,
			bumpMap: map,
			bumpScale: 0.025,
			roughness: 0.55,
			side: T.DoubleSide,
		}),
	);
	for (let i = 0; i < 220; i++) {
		const p = bed(
			root,
			z.s + 18 + sin(i * 3.672) * 3,
			2.6 + 0.65 * cos(i * 67),
		);
		rock(
			p,
			0,
			0.034 + 0.23 * abs(sin(i * 0.62)),
			0,
			0.067 + 0.101 * (1 + sin(i * 6.4)),
			i,
		);
		if (i % 3 === 0) shadow(p, 0.78, 0.62);
	}
	for (let i = 0; i < 6; i++)
		obj(
			bed(root, z.s - 28 + i * 8, 1.62 + sin(i)),
			rod,
			0x35373b,
			0,
			0.023,
			0,
			1.15,
			0.009,
			0.46,
		);
}
function cliff(root, z, light) {
	for (let i = 0; i < 54; i++) {
		const s = z.s - 53 + 2 * i,
			p = bed(root, s, -5.27);
		const h = 3.12 + 0.12 * Math.floor(i / 6);
		if (i < 14 || i > 31) {
			box(p, finish("concrete"), 0, h / 2 - 0.16, 0, 1.98, h + 0.32, 0.64);
			for (const a of [-0.68, 0.68])
				for (const b of [0.8, 2.4]) {
					box(p, 0x59554a, a, b, 0.327, 0.215, 0.218, 0.019);
					bar(p, steel, a, b, 0.357, 0.076, 0.064, 0.076).rotation.x = PI / 2;
				}
			box(p, snow, 0, h + 0.053, 0, 2, 0.096, 0.68);
			bar(p, steel, 0, 0.47, 0.36, 0.19, 0.3, 0.19).rotation.x = PI / 2;
			bar(p, black, 0, 0.47, 0.517, 0.142, 0.03, 0.142).rotation.x = PI / 2;
		} else {
			box(p, finish("concrete"), 0, 0.34, 0, 1.98, 0.92, 0.72);
			for (let j = 0; j < 4; j++)
				bar(p, 0x65483c, j * 0.44 - 0.71, 1.28, 0, 0.041, 1.2, 0.041);
		}
		if (i % 3 === 0) rock(p, sin(i), 0.52, -0.96, 2.1 + 0.71 * cos(i * 63), i);
		if (i >= 14 && i < 32 && abs(s - z.s - 6) > 4) {
			for (let k = 0; k < 8; k++)
				rock(
					p,
					sin(k * 51 + i),
					0.04,
					0.5 + abs(cos(i * 51 + k * 9)) * 0.97,
					0.09 + 0.49 * abs(sin(k * 9.7 + i)),
					i + k,
				);
		}
	}
	const cut = finish("rock_face").clone();
	cut.color.setHex(0x899fc0);
	cut.onBeforeCompile = (shader) => {
		shader.vertexShader =
			"varying float ledge;\n" +
			shader.vertexShader.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nledge=abs(normal.y);",
			);
		shader.fragmentShader =
			"varying float ledge;\n" +
			shader.fragmentShader.replace(
				"#include <color_fragment>",
				`#include <color_fragment>
 float detail=dot(diffuseColor.rgb,vec3(.3,.57,.13));
 float cap=smoothstep(1.63,1.94,vMapUv.y+detail*.32);
 float dust=smoothstep(.72,1.03,ledge+detail*.36);
 diffuseColor.rgb=mix(mix(vec3(detail),diffuseColor.rgb,.45),vec3(.65,.73,.81),max(cap,dust*.81));`,
			);
	};
	const pos = [],
		uv = [],
		idx = [];
	for (let j = 0; j <= 32; j++)
		for (let i = 0; i <= 132; i++) {
			const back = Math.max(0, j - 23);
			const h = Math.min(j, 23) * 0.364 - 0.77 - back * back * 0.13,
				noise =
					(sin(i * 42 + j * 89) * 0.115 + cos(i * 0.87 + j * 3) * 0.16) *
					Math.min(1, abs(j - 23) / 4);
			const u = i * 0.8 - 53;
			const d =
				-5.85 -
				j * 0.177 -
				back * 0.63 +
				Math.sin(j * 0.5 + i * 0.12) * 0.41 +
				noise;
			const y =
				h +
				(1.13 * sin(u * 0.18) + sin(i * 0.46) * 0.26) * Math.min(j / 23, 1) +
				noise -
				5.8 * Math.pow(abs(u) / 53, 7);
			pos.push(...position(at(z.s + u), d, y));
			uv.push(i / 8 + noise * 0.04, j / 12 + 0.07 * sin(i * 0.27));
			const k = pos.length / 3 - 1;
			if (i && j) idx.push(k - 134, k - 133, k, k - 134, k, k - 1);
		}
	const geo = new T.BufferGeometry();
	geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
	geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
	geo.setIndex(idx);
	geo.computeVertexNormals();
	obj(root, geo, cut, 0, 0, 0);
	for (let i = 0; i <= 11; i++) {
		const post = place(root, z.s - 25 + i * 3, -5.22, 1);
		const pole = bar(post, 0x4b4945, 0, 2.24, -0.76, 0.083, 4.76, 0.083);
		pole.rotation.x = -0.328;
		for (const y of [0.36, 2.39, 4.41]) {
			bar(post, steel, 0, y, -0.34 * y, 0.155, 0.106, 0.155).rotation.x =
				PI / 2;
			if (i < 11)
				bar(post, steel, 1.5, y, -0.34 * y, 0.033, 3.04, 0.033).rotation.z =
					PI / 2;
		}
	}
	const net = canvas(128, (c) => {
		c.strokeStyle = "#474640";
		c.lineWidth = 1.4;
		for (let i = -128; i <= 256; i += 32) {
			c.beginPath();
			c.moveTo(i, 0);
			c.lineTo(i - 128, 128);
			c.moveTo(i, 0);
			c.lineTo(i + 128, 128);
			c.stroke();
		}
	});
	net.wrapS = net.wrapT = T.RepeatWrapping;
	net.repeat.set(6, 2.7);
	ribbon(
		root,
		Array.from({ length: 34 }, (_, i) => [
			position(at(z.s + i - 25), -5.22, 1),
			position(at(z.s + i - 25), -6.75, 5.48),
		]),
		new T.MeshStandardMaterial({
			map: net,
			alphaTest: 0.3,
			side: T.DoubleSide,
		}),
	);
	const p = bed(root, z.s - 17, -2.14);
	shadow(p, 2, 2);
	box(p, 0x4a4b41, 0, 3.56, 0, 1.35, 0.067, 0.068);
	for (const i of [-1, 1]) {
		for (let j = 0; j < 7; j++)
			box(
				p,
				steel,
				0.33 * i + (j - 3) * 0.065,
				3.78,
				0.106,
				0.016,
				0.32,
				0.067,
			);
		for (const k of [-1, 1])
			bar(p, steel, 0.33 * i + k * 0.249, 3.78, -0.125, 0.024, 0.36, 0.024);
	}
	for (const i of [0, 2, 4])
		bar(
			p,
			steel,
			0.31 * cos(i),
			0.55,
			0.31 * sin(i),
			0.057,
			1.18,
			0.057,
		).rotation.z = 0.46 * cos(i);
	bar(p, steel, 0, 1.92, 0, 0.073, 3.7, 0.073);
	for (const i of [-1, 1]) {
		box(p, black, 0.33 * i, 3.78, 0, 0.59, 0.39, 0.2);
		box(
			p,
			new T.MeshBasicMaterial({ color: 0xe6f4ff }),
			0.33 * i,
			3.78,
			-0.108,
			0.54,
			0.34,
			0.023,
		);
	}
	light.position.set(1, 3.64, -0.42);
	p.localToWorld(light.position);
	light.parent.worldToLocal(light.position);
	return light;
}
function winter(o, roof, base = 0) {
	o.onBeforeCompile = (shader) => {
		shader.vertexShader =
			"varying vec3 roadV; varying float upV;\n" +
			shader.vertexShader.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nroadV=(modelMatrix*vec4(position,1.)).xyz;upV=normalize(mat3(modelMatrix)*normal).y;",
			);
		shader.fragmentShader =
			"varying vec3 roadV; varying float upV;\n" +
			shader.fragmentShader.replace(
				"#include <color_fragment>",
				`#include <color_fragment>
 float speck=fract(sin(dot(floor(roadV.xz*82.),vec2(12.9898,78.233)))*43758.54);
 float level=roadV.y-${base.toFixed(5)};
 float frost=smoothstep(.57,.91,upV+speck*.18)*smoothstep(.48,.8,level);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.69,.76),frost*${roof ? ".93" : ".62"});
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.135,.11),.6*(1.-smoothstep(.08,.47,level+speck*.12)));`,
			);
	};
	o.customProgramCacheKey = () => String(base) + roof;
	o.needsUpdate = true;
}
async function machine(root, z) {
	const dig = z.side < 0;
	const g = bed(root, z.s + (dig ? 6 : -9), z.side * 2.15, 0.016);
	const model = (
		await new GLTFLoader().loadAsync(dig ? "/plateau-drive/hyundai.glb" : "/plateau-drive/roller.glb")
	).scene;
	model.name = dig ? "Hyundai" : "Bomag";
	model.rotation.y = PI / 2;
	model.updateMatrixWorld(true);
	const bounds = new T.Box3();
	model.traverse((o) => {
		if (!o.isMesh) return;
		const geo = o.geometry,
			pos = geo.attributes.position,
			vec = new T.Vector3();
		for (let i = 0; i < pos.count; i++)
			bounds.expandByPoint(
				vec.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld),
			);
		winter(o.material, false, g.position.y);
	});
	const f = (dig ? 3.02 : 2.81) / (bounds.max.y - bounds.min.y),
		mid = bounds.getCenter(new T.Vector3());
	model.scale.setScalar(f);
	model.position.set(-mid.x * f, -bounds.min.y * f, -mid.z * f);
	g.add(model);
	shadow(g, dig ? 9 : 5, dig ? 3.4 : 2.38);
	return model;
}
export function equipment(root, z, lamp) {
	const g = group(root),
		fine = group(g),
		signals = [],
		locations = [];
	const flood = z.side < 0 ? cliff(g, z, lamp) : null;
	if (!flood) asphalt(g, z);
	for (const dir of [-1, 1]) {
		signals.push(signal(g, z, dir));
		const s = z.s - dir * z.stop;
		for (const [delta, k] of [
			[-184, "work"],
			[-119, "40"],
			[-77, z.side === dir ? "mergeR" : "mergeL"],
			[-62, "lights"],
			[-40, "20"],
			[z.stop * 2 + 24, "end"],
		])
			sign(g, s + delta * dir, dir, k);
		if (flood) sign(g, s - 151 * dir, dir, "rock");
		sign(
			g,
			z.s - dir * z.half,
			dir,
			z.side === dir ? "left" : "right",
			dir * z.side * 1.38,
			1.14,
		);
		for (let i = 0; i < 4; i++) {
			const p = bed(
				fine,
				z.s - dir * (z.half + 3 + 6 * i),
				z.side * (1 + 0.68 * i),
			);
			p.rotation.y += 0.21 * sin(i * 81);
			locations.push([p, "TrafficCone"]);
			shadow(p, 0.84, 0.83);
		}
	}
	for (let i = 0; i < z.half * 2; i += 2) {
		const p = bed(g, z.s - z.half + i + 1, z.side * 0.64);
		const m = flood ? 0x908e88 : i % 4 ? red : white;
		locations.push([
			p,
			flood ? (i % 6 ? "Jersey" : "Painted") : "Ballast",
			flood ? null : plastic(m === red ? 0xb52611 : 0xc9cdca),
		]);
		if (!flood) {
			bar(p, black, 0.66, 0.792, 0, 0.126, 0.024, 0.126);
			for (const k of [-1, 1])
				box(
					p,
					white,
					k * 0.28,
					0.54,
					-z.side * 0.154,
					0.11,
					0.21,
					0.012,
				).rotation.x = -0.077 * z.side;
		}
		for (let j = 0; j < 5; j++)
			obj(
				p,
				stone,
				snow,
				-0.74 + 0.37 * j,
				0.787 + (flood ? 0.027 : 0),
				0.036 * sin(i + j),
				0.58,
				0.054 + 0.042 * cos(i + j),
				0.23,
			);
		if (i % 8 === 0) {
			bar(p, black, 0, 0.877, 0, 0.089, 0.16, 0.089);
			bar(p, black, 0, 0.96, 0, 0.174, 0.035, 0.174);
			bar(p, amber, 0, 1.05, 0, 0.154, 0.155, 0.154);
			for (let j = 0; j < 5; j++)
				bar(p, 0xc26c0c, 0, 0.997 + j * 0.025, 0, 0.162, 0.006, 0.162);
			bar(p, black, 0, 1.134, 0, 0.16, 0.014, 0.16);
		}
		shadow(p, 3, 1);
	}
	for (const i of [0, 1]) {
		const p = bed(fine, z.s + z.half - 9 - i * 2, z.side * 2.34);
		for (let j = -2; j <= 2; j++)
			box(p, 0x9a7043, j * 0.23, 0.17, 0, 0.19, 0.078, 1);
		for (const k of [-1, 0, 1])
			box(p, 0x715235, 0, 0.082, k * 0.414, 1.16, 0.135, 0.14);
		for (let j = 0; j < 3; j++)
			obj(p, round, finish("concrete"), 0, 0.32 + j * 0.21, 0, 1.08, 0.2, 0.91);
		for (const k of [-1, 1])
			box(p, 0x364238, k * 0.34, 0.535, 0, 0.036, 0.68, 0.93);
		box(p, snow, 0, 0.879, 0, 1.08, 0.086, 0.92);
	}
	pack(g);
	const signsReady = fittings(g, locations).catch(console.error);
	let model;
	const modelReady = machine(g, z)
		.then((m) => (model = m))
		.catch(console.error);
	const tick = (state, night, d) => {
		fine.visible = d < 154;
		if (model) model.visible = d < 275;
		for (const update of signals) update(state, night);
		if (flood) flood.intensity = night ? 124 : 0;
	};
	tick.ready = Promise.all([signsReady, modelReady]);
	return tick;
}
export function abandoned(root) {
	const s = stranded.s,
		p = bed(root, s, stranded.d, 0.022);
	p.rotateY(-0.066);
	let v;
	const ready = exterior({ ...fleet[2], color: "#8c2430" }, { staticSnow: true })
		.then((car) => {
			v = car;
			car.root.name = stranded.id;
			car.root.userData.story = stranded;
			p.add(car.root);
			car.root.traverse((o) => {
				if (o.isSpotLight) o.visible = false;
				if (o.isMesh && o.material.isMeshStandardMaterial) {
					const m = o.material;
					if (m.userData.role === "glass") {
						m.opacity = 0.82;
						m.color.setHex(0x99a9b5);
						m.roughness = 0.63;
					}
					winter(m, true, p.position.y);
				}
			});
		})
		.catch(console.error);
	const b = {
		gear: 0,
		brake: 0,
		wheels: [0, 1, 2, 3].map((i) => ({
			angle: i < 2 ? 0.13 : 0,
			travel: 0,
			spin: 0,
		})),
	};
	const props = group(root);
	const can = bed(props, s - 2.67, 4.84, 0.027);
	obj(can, round, 0x4b5934, 0, 0.24, 0, 0.22, 0.46, 0.36);
	for (const k of [-1, 1]) {
		box(can, 0x344327, k * 0.113, 0.247, 0, 0.018, 0.3, 0.024).rotation.x =
			0.64;
		box(can, 0x344327, k * 0.113, 0.247, 0, 0.018, 0.3, 0.024).rotation.x =
			-0.64;
		box(can, 0x39402c, 0, 0.492, k * 0.076, 0.14, 0.08, 0.037);
	}
	obj(can, round, 0x3f4c2c, 0, 0.541, 0, 0.15, 0.044, 0.202);
	bar(can, black, 0, 0.496, -0.135, 0.083, 0.061, 0.083);
	shadow(can, 0.6, 0.7);
	const t = place(props, s - 34, 4.47, 0.02);
	for (const k of [-1, 1])
		box(t, steel, 0, 0.047, 0.155 * k, 0.45, 0.038, 0.045);
	box(t, red, 0, 0.106, 0, 0.035, 0.064, 0.544);
	for (const k of [-1, 1])
		box(t, red, 0, 0.307, k * 0.126, 0.034, 0.51, 0.063).rotation.x =
			-k * 0.525;
	for (let i = 0; i < 68; i++) {
		const dist = 0.47 * i + 0.08 * sin(i * 8);
		const d = dist < 3 ? 4.23 + 0.14 * dist : 4.56 + 0.18 * sin(i * 0.27);
		const shoe = bed(props, s + 0.42 - dist, d + (i % 2 ? 0.13 : -0.13), 0.022);
		const m = i < 22 ? 0x62615e : i < 41 ? 0x75797c : 0x9ca3aa;
		obj(shoe, rod, m, 0, 0.004, 0, 0.174, 0.009, 0.102).rotation.y =
			0.15 * sin(i);
		obj(shoe, rod, m, 0.13, 0.004, 0, 0.085, 0.008, 0.081);
	}
	for (const side of [-1, 1])
		ribbon(
			props,
			Array.from({ length: 25 }, (_, j) => {
				const a = s - 23 + j,
					d = 5.25 + side * 0.67 - 2.75 * (1 - j / 24) ** 2;
				return [
					position(at(a), d - 0.083, 0.021),
					position(at(a), d + 0.083, 0.021),
				];
			}),
			new T.MeshStandardMaterial({ color: 0x858484, side: T.DoubleSide }),
		);
	for (let j = 0; j < 67; j++) {
		const u = s - 40 + j,
			w = bay(u);
		if (w < 0.3) continue;
		const q = bed(props, u, 4.28 + 3.46 * w, 0.12 + 0.14 * sin(j * 4));
		obj(q, stone, snow, 0, 0.015, 0, 2.56, 0.62 + 0.29 * cos(j * 2.7), 1.27);
	}
	pack(props);
	const tick = (time) => v?.update(b, 0, 2, time * 1.38, false);
	tick.ready = ready;
	return tick;
}
