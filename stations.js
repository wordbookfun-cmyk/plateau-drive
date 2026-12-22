import * as T from "/plateau-drive/three/build/three.module.js";
import { RoundedBoxGeometry } from "/plateau-drive/three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { stations, apron } from "./highway-model.js?v=6";
import { fuels } from "./fuel.js?v=6";
import { kit, dusk, shopLighting, forecourtLighting } from "./plateau-kit.js?v=6";
import { surface } from "./alpine.js?v=6";
const graphite = 0x313336;
const brand = "РОСНЕФТЬ",
	yellow = 0xffbb02,
	black = 0x202327,
	steel = 0x899197,
	white = 0xeceeed;
const V = T.Vector3,
	pi = Math.PI,
	materials = new Map(),
	labels = new Map();
const cube = new T.BoxGeometry(),
	rod = new T.CylinderGeometry(0.5, 0.5, 1, 12),
	plane = new T.PlaneGeometry();
function mat(c) {
	if (c?.isMaterial) return c;
	if (!materials.has(c))
		materials.set(
			c,
			new T.MeshStandardMaterial({
				color: c,
				roughness: c === steel ? 0.32 : 0.68,
				metalness: c === steel ? 0.48 : 0.06,
			}),
		);
	return materials.get(c);
}
const glow = (c) => new T.MeshBasicMaterial({ color: c, toneMapped: false });
const light = glow(0xfff8de),
	amber = glow(yellow),
	snow = mat(0xe0ecf4);
function group(p, x = 0, y = 0, z = 0) {
	const g = new T.Group();
	p.add(g);
	g.position.set(x, y, z);
	return g;
}
function obj(p, g, m, x, y, z, w = 1, h = 1, d = 1) {
	const o = new T.Mesh(g, mat(m));
	p.add(o);
	o.position.set(x, y, z);
	o.scale.set(w, h, d);
	return o;
}
const box = (p, m, ...a) => obj(p, cube, m, ...a);
function tex(w, h, draw) {
	const c = document.createElement("canvas");
	const k=window.ride.compact?Math.min(1,512/Math.max(w,h)):1
 c.width=Math.round(w*k);c.height=Math.round(h*k)
 const ctx=c.getContext("2d");ctx.scale(c.width/w,c.height/h);draw(ctx)
	const t = new T.CanvasTexture(c);
	t.colorSpace = T.SRGBColorSpace;
	t.anisotropy = 4;
	return t;
}
function panel(map) {
	return new T.MeshBasicMaterial({ map, toneMapped: false });
}
function sign(
	p,
	str,
	x,
	y,
	z,
	w,
	h,
	a = 0,
	bg = "#16191d",
	ink = "#ffbf05",
	square = false,
) {
	const k = [str, bg, ink, square].join();
	if (!labels.has(k))
		labels.set(
			k,
			panel(
				tex(square ? 128 : 512, 128, (c) => {
					c.fillStyle = bg;
					c.fillRect(0, 0, 512, 128);
					c.fillStyle = ink;
					c.textAlign = "center";
					c.font = "900 93px Arial";
					c.fillText(str, square ? 64 : 256, 96, square ? 120 : 483);
				}),
			),
		);
	const o = obj(p, plane, labels.get(k), x, y, z, w, h);
	o.rotation.y = a;
	return o;
}
function batch(p) {
	const bins = new Map();
	for (const o of p.children.slice()) {
		if (o.geometry !== cube && o.geometry !== rod && o.geometry !== unit)
			continue;
		const id = o.material.uuid + o.geometry.uuid;
		if (!bins.has(id)) bins.set(id, []);
		bins.get(id).push(o);
	}
	for (const list of bins.values()) {
		if (list.length < 3) continue;
		const m = new T.InstancedMesh(
			list[0].geometry,
			list[0].material,
			list.length,
		);
		list.forEach((o, i) => {
			o.updateMatrix();
			m.setMatrixAt(i, o.matrix);
			p.remove(o);
		});
		p.add(m);
	}
}
// Local coordinates are shared with the fuel simulation and the road contact mesh.
const pavement = new T.MeshStandardMaterial({
	map: surface("pave", 1.01),
	normalMap: surface("pave-n", 1.01),
	normalScale: new T.Vector2(0.34, 0.34),
	roughness: 0.59,
});
pavement.onBeforeCompile = (shader) => {
	Object.assign(shader.uniforms, {
		brine: { value: surface("salt") },
		powder: { value: surface("powder") },
		night: dusk,
	});
	shader.vertexShader =
		"attribute float lastRow;varying vec3 lot;varying float rowEnd;\n" +
		shader.vertexShader.replace(
			"#include <begin_vertex>",
			"#include <begin_vertex>\nlot=position;rowEnd=lastRow;",
		);
	shader.fragmentShader =
		"varying vec3 lot;varying float rowEnd;uniform sampler2D brine,powder;uniform float night;\n" +
		shader.fragmentShader
			.replace(
				"#include <map_fragment>",
				`
   vec2 m=lot.xz;
   vec3 grain=texture2D(map,m*.165).rgb;
   float salt=texture2D(brine,m*.082).r;
   float water=texture2D(brine,m*.165+vec2(.27,.3)).r;
   float island=round((m.y-14.)/7.5);
   float row=min(rowEnd,14.+7.5*max(island,0.));
   float side=abs(m.y-row);
   float x=abs(m.x);
   float drift=(salt-.36)*.37+.071*sin(m.x*.38);
   float track=1.-smoothstep(.087,.31,abs(abs(side-2.31+drift)-.77));
   float strip=1.-smoothstep(6.,13.,x);
   float shelter=strip*(1.-smoothstep(3.05,5.,side));
   float wet=clamp((.56-water)*2.9+track*.39-.18*shelter,0.,1.);
   vec2 edge=abs(m-vec2(0.,row))-vec2(2.97,.665);
   float ao=1.-.76*exp(-length(max(edge,vec2(0.)))*3.86);
   float ice=smoothstep(.55,.94,salt+.37*(1.-strip))*(1.-.8*track);
   float seam=1.-smoothstep(.008,.026,min(abs(fract(m.x/3.7)-.5),abs(fract(m.y/3.75)-.5))*3.7);
   vec3 base=mix(grain*vec3(.604,.675,.765),texture2D(powder,m*.28).rgb*.73,ice*.59);
   diffuseColor.rgb=mix(grain*vec3(.72,.83,.94)+texture2D(brine,m*.245).rgb*.177,base,smoothstep(3.32,8.3,m.y+.74*salt))*(1.-.36*wet)*(1.-.44*seam*strip)*ao;
  `,
			)
			.replace(
				"#include <roughnessmap_fragment>",
				"float roughnessFactor=.72-.39*wet;",
			)
			.replace(
				"#include <opaque_fragment>",
				`
   float beam=exp(-.18*(x-2.8)*(x-2.8)-.28*(side-2.21)*(side-2.21));
   outgoingLight+=night*diffuseColor.rgb*vec3(1.,.888,.743)*(.43*shelter+1.47*beam)*ao;
   #include <opaque_fragment>
  `,
			);
};
function mark(ctx, x, y, size, fg = "#181a1e") {
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(size / 100, size / 100);
	for (let i = 0; i < 5; i++) {
		const h = 51 - 8 * Math.abs(i - 2);
		ctx.fillStyle = fg;
		ctx.fillRect(1 + i * 20, 53 - h, 17, h);
		ctx.fillStyle = "#ffbf00";
		ctx.fillRect(1 + i * 20, 56, 17, 30 - 6 * Math.abs(i - 2));
	}
	ctx.restore();
}
function badge(p, x, y, z, w, h, angle, style) {
	if (!labels.has(style)) {
		const face = tex(1536, 256, (c) => {
			c.textAlign = "center";
			c.fillStyle = style === "coffee" ? "#392c22" : "#1f2225";
			c.fillRect(0, 0, 1536, 256);
			if (style === "coffee") {
				c.fillStyle = "#ffca42";
				for (let i = 0; i < 3; i++)
					for (const k of [-1, 1]) {
						c.beginPath();
						c.ellipse(394 + k * 28, 165 - i * 42, 13, 34, k * 0.77, 0, pi * 2);
						c.fill();
					}
				c.fillStyle = "#fff1cf";
				c.font = "900 166px Arial";
				c.fillText("ЗЕРНО", 804, 165);
				c.font = "bold 39px Arial";
				c.fillText("Д Л Я   Т Е Х ,   К Т О   В   П У Т И", 805, 224);
			} else {
				mark(c, 43, 29, 224, "#fafaf8");
				c.fillStyle = "#fffef6";
				c.font = "900 179px Arial";
				c.fillText(brand, 886, 193, 1197);
			}
		});
		labels.set(style, panel(face));
	}
	obj(p, plane, labels.get(style), x, y, z, w, h).rotation.y = angle;
}
function canopy(p, q, s) {
	const z = (s.rows.at(-1) + 14) / 2,
		d = s.rows.at(-1) - 14 + 8.1,
		w = 14 + (s.rows.length - 2) * 2;
	const library = kit(p, forecourtLighting),
		ornament = kit(q, forecourtLighting);
	library.add("panel", 0, 5.42, z, w, 0.971, d, 0, 0x22252a);
	library.add("panel", 0, 4.938, z, w - 0.04, 0.118, d - 0.04, 0, 0xc9c9c2);
	library.add("panel", 0, 6.135, z, w + 0.27, 0.14, d + 0.25, 0, 0xecf2fc, 12);
	for (const [height, thick, lip, tint, layer] of [
		[5.02, 0.06, 0.105, 0xffbe00, 11],
		[5.1, 0.052, 0.059, 0x57595d, 10],
		[5.844, 0.051, 0.12, 0xffda65, 11],
		[5.973, 0.232, 0.165, 0xffba00, 11],
		[6.087, 0.045, 0.197, 0x595755, 10],
	])
		library.add("panel", 0, height, z, w + lip, thick, d + lip, 0, tint, layer);
	for (const k of [-1, 1]) {
		badge(
			p,
			0,
			5.467,
			z + k * (d / 2 + 0.025),
			5.55,
			0.736,
			k > 0 ? 0 : pi,
			"oil",
		);
		badge(p, k * (w / 2 + 0.025), 5.467, z, 5.55, 0.736, (k * pi) / 2, "oil");
		for (let i = 1; i < Math.floor(d / 1.32); i++) {
			const offset = d * (i / Math.floor(d / 1.32) - 0.5);
			if (Math.abs(offset) > 2.48)
				box(
					q,
					0x121519,
					k * (w / 2 + 0.003),
					5.48,
					z + offset,
					0.012,
					0.68,
					0.021,
				);
		}
		for (let i = 0; i < 4; i++)
			box(
				q,
				steel,
				k * (w / 2 - 0.37),
				4.835,
				z + (d * (i - 1.5)) / 4,
				0.084,
				0.089,
				d / 4 - 0.035,
			);
	}
	for (let i = -w / 2 + 0.35; i < w / 2; i += 0.446)
		box(q, 0x898a89, i, 4.869, z, 0.017, 0.016, d - 0.08);
	for (const [i, v] of s.rows.entries()) {
		library.add("forecourtIsland", 0, 0, v, 1, 1, 1, 0, 0xffffff);
		library.add("pumpHousing", 0, 0, v, 1, 1, 1, 0, 0xffffff);
		for (const k of [-1, 1]) {
			for (const f of [-1, 1]) {
				ornament.add(
					"stationLamp",
					k * 2.7,
					4.812,
					v + f * 2.26,
					1,
					1,
					1,
					0,
					0xffffff,
				);
				box(q, graphite, k * 1.673, 3.69, v + f * 0.334, 0.824, 1.05, 0.065);
				sign(
					q,
					String(i + 1),
					k * 1.673,
					3.762,
					v + f * 0.369,
					0.767,
					0.735,
					f === 1 ? 0 : pi,
					"#ffbf00",
					"#16191a",
					true,
				);
				sign(
					q,
					"PULSAR",
					k * 1.673,
					3.31,
					v + f * 0.369,
					0.765,
					0.147,
					f === 1 ? 0 : pi,
					"#191b1c",
					"#fff3cb",
				);
			}
			box(q, black, k * 1.932, 4.41, v, 0.676, 0.066, 1.42);
			box(q, graphite, k * 2.153, 3.883, v, 0.101, 0.879, 1.288);
			sign(
				q,
				"92    95",
				k * 2.211,
				4.106,
				v,
				1.272,
				0.366,
				(k * pi) / 2,
				"#252627",
				"#ffffff",
			);
			sign(
				q,
				"PULSAR   95   100",
				k * 2.211,
				3.691,
				v,
				1.272,
				0.294,
				(k * pi) / 2,
				"#ffbf00",
				"#181b1d",
			);
		}
	}
	library.finish();
	ornament.finish();
}

function ground(p, s) {
	const g = new T.PlaneGeometry(s.w * 2, s.end - 1, 70, 38);
	g.rotateX(-pi / 2);
	g.translate(0, 0, (s.end + 5) / 2);
	const pos = g.attributes.position;
	g.setAttribute(
		"lastRow",
		new T.BufferAttribute(new Float32Array(pos.count).fill(s.rows.at(-1)), 1),
	);
	for (let i = 0; i < pos.count; i++)
		g.attributes.uv.setXY(i, pos.getX(i) * 0.28, -pos.getZ(i) * 0.28);
	for (let i = 0; i < pos.count; i++)
		pos.setY(i, apron(s, pos.getX(i), pos.getZ(i)) - s.Y);
	g.computeVertexNormals();
	obj(p, g, pavement, 0, 0, 0).receiveShadow = true;
	box(p, 0x666768, 0, -3.6, (s.end + 12) / 2, s.w * 2, 5.8, s.end - 8);
	// Stepped retaining wall, granite facing and snow cap.
	for (let i = -s.w + 1; i < s.w; i += 2) {
		box(p, 0x545c63, i, 0, s.end + 0.99, 1.96, 3.21, 0.2);
		box(p, 0xb8b8b0, i, 1.61, s.end + 0.99, 1.96, 0.11, 0.25);
	}
	for (const k of [-1, 1]) {
		const u = k * (s.w - 2);
		for (let j = 0; j < 2; j++) {
			const z = 15 + j * (s.end - 18);
			obj(p, rod, steel, u, 3.15, z, 0.14, 6.3, 0.14);
			box(p, black, u - k * 0.5, 6.3, z, 1.1, 0.12, 0.32);
			box(p, light, u - k * 0.7, 6.22, z, 0.75, 0.07, 0.29);
		}
	}
	for (const k of [-1, 1]) {
		box(
			p,
			steel,
			k * (s.w - 0.15),
			0.4,
			(s.end + 14) / 2,
			0.29,
			0.8,
			s.end - 10,
		);
		box(
			p,
			snow,
			k * (s.w - 0.5),
			0.35,
			(s.end + 14) / 2,
			1.15,
			0.89,
			s.end - 10,
		).rotation.z = k * 0.42;
		for (let i = 0; i < 5; i++)
			box(p, snow, k * (s.w - 1), 0.18, 15 + i * 4, 1.7, 0.47, 3.8).rotation.z =
				k * 0.21;
		const x = k * (s.w - 7);
		box(p, white, x, 0.045, 15, 0.16, 0.012, 3);
		for (const f of [-1, 1])
			box(
				p,
				white,
				x + f * 0.32,
				0.047,
				15 - k * 1.25,
				0.15,
				0.012,
				1,
			).rotation.y = f * k * 0.76;
	}
	if (s.name === "Серпантин") {
		for (let i = 0; i < 13; i++) {
			const h = 3 + Math.sin(i * 7.7);
			box(p, 0x5d6060, -s.w + 2 + i * 4, 0.2, s.end + 2.5, 4, h, 2);
			box(p, snow, -s.w + 2 + i * 4, h / 2 + 0.26, s.end + 2.5, 4, 0.25, 2.1);
		}
	}
	box(p, 0x757676, 0, 0, s.end + 1.5, s.w * 2, 3.4, 0.86);
	box(p, snow, 0, 1.74, s.end + 1.5, s.w * 2, 0.19, 1);
	for (let i = 0; i <= s.parking; i++)
		box(p, white, 3 + i * 2.84, 0.044, s.end - 3, 0.1, 0.012, 5.3);
	for (let i = 0; i < s.parking; i++)
		box(p, 0xb3aca2, 4.4 + i * 2.84, 0.12, s.end - 1, 1.6, 0.2, 0.22);
	sign(p, "P", 4, 1.2, s.end + 0.866, 1, 1, pi, "#125997", "white", true);
	for (const v of s.rows)
		for (const k of [-1, 1]) {
			box(p, white, 0, 0.043, v + k * 3.55, 14, 0.01, 0.09);
		}
}
function board(p, s) {
	const x = -s.w + 4,
		z = 9;
	const y = apron(s, x, z) - s.Y;
	box(p, black, x, y + 3.9, z, 0.74, 7.8, 2.55);
	for (const k of [-1, 1]) {
		box(p, amber, x, y + 4.26, z + k * 1.282, 0.76, 6.999, 0.064);
		box(p, steel, x, y + 0.62, z + k * 1.346, 0.928, 0.324, 0.122);
	}
	box(p, amber, x, y + 7.739, z, 0.79, 0.091, 2.603);
	box(p, snow, x, y + 7.84, z, 0.81, 0.14, 2.63);
	box(p, graphite, x, y + 0.36, z, 1.12, 0.78, 2.8);
	for (const k of [-1, 1]) {
		box(p, black, x + k * 0.55, y + 0.186, z, 0.087, 0.234, 2.865);
		box(p, amber, x + k * 0.552, y + 0.611, z, 0.042, 0.058, 2.824);
		for (let n = 0; n < 5; n++)
			obj(
				p,
				rod,
				steel,
				x + k * 0.57,
				y + 0.793,
				z + (n - 2) * 0.59,
				0.076,
				0.049,
				0.076,
			);
	}
	const map = tex(384, 1024, () => {});
	for (const k of [-1, 1])
		obj(
			p,
			plane,
			panel(map),
			x + k * 0.38,
			y + 4.23,
			z,
			2.54,
			6.94,
		).rotation.y = (k * pi) / 2;
	let last;
	return () => {
		const entries = Object.values(fuels),
			key = entries.map((f) => f.price).join();
		if (last === key) return;
		last = key;
		const c = map.image.getContext("2d");
		c.fillStyle = "#161b1e";
		c.fillRect(0, 0, 384, 1024);
		c.fillStyle = "#ffbd00";
		c.fillRect(0, 0, 384, 264);
		c.fillStyle = "#fffdf4";
		c.fillRect(5, 5, 374, 236);
		mark(c, 115, 14, 154);
		c.fillStyle = "#ffd238";
		c.font = "italic 900 49px Arial";
		c.fillText("PULSAR", 90, 848, 227);
		c.fillRect(0, 865, 384, 9);
		c.fillStyle = "#151515";
		c.font = "900 52px Arial";
		c.fillText(brand, 19, 211, 346);
		entries.forEach((f, i) => {
			c.fillStyle = f.color;
			c.font = "bold 56px Arial";
			c.fillText(["92", "95", "95P", "100"][i], 20, 359 + i * 139, 110);
			c.fillStyle = "#fff9dc";
			c.font = "bold 74px monospace";
			c.fillText(f.price.toFixed(2), 145, 359 + i * 139, 220);
		});
		c.fillStyle = "#ffffff";
		c.font = "bold 54px Arial";
		c.fillText("ЗЕРНО", 94, 940, 208);
		c.font = "bold 30px Arial";
		c.fillText("КАФЕ    •    24 ЧАСА", 52, 994, 280);
		map.needsUpdate = true;
	};
}
function shop(p, q, s) {
	const { shopX: x, shopZ: z, width: w, depth: d } = s;
	const base = kit(p, shopLighting),
		details = kit(q, shopLighting);
	const oak = 0x98633f,
		beam = 0x342920;
	function part(x0, y, z0, a, b, c, color, finish = 10, near = false) {
		(near ? details : base).add(
			"panel",
			x + x0,
			y,
			z + z0,
			a,
			b,
			c,
			0,
			color,
			finish,
		);
	}
	part(0, 2.04, d - 0.225, w, 4.08, 0.385, oak, 2);
	part(0, 0.064, d / 2 - 0.75, w + 0.46, 0.104, d + 1.6, 0xbeb1a2, 6);
	part(0, 4.07, d / 2 - 0.6, w + 0.86, 0.574, d + 1.6, 0x29292a);
	part(0, 4.424, d / 2 - 0.6, w + 0.947, 0.181, d + 1.676, 0xe9eef5, 12);
	part(0, 4.148, d / 2 - 0.6, w + 0.923, 0.25, d + 1.663, 0xffbc05, 11);
	part(0, 3.775, -1.386, w + 0.78, 0.045, 0.098, 0xffc12b, 11);
	part(0, 3.41, 0, w, 0.805, 0.28, beam, 2);
	part(0, 3.489, -0.247, w - 0.22, 0.98, 0.265, beam, 2);
	for (let j = 0; j < 6; j++)
		part(
			0,
			3.047 + j * 0.169,
			-0.39,
			w - 0.24,
			0.012,
			0.016,
			0x352518,
			10,
			true,
		);
	badge(p, x, 3.495, z - 0.411, 5.6, 0.985, pi, "coffee");
	const pane = new T.MeshStandardMaterial({
		color: 0x60849a,
		metalness: 0.42,
		roughness: 0.122,
		transparent: true,
		opacity: 0.35,
		depthWrite: false,
	});
	for (const k of [-1, 1]) {
		part((k * w) / 2, 2.07, d * 0.5, 0.36, 4.14, d, beam, 2);
		for (let j = 0; j < 20; j++)
			part(
				k * (w * 0.5 + 0.19),
				0.201 + j * 0.187,
				d * 0.5,
				0.129,
				0.174,
				d,
				oak,
				2,
				true,
			);
		part(k * (w / 2 + 0.204), 0.331, d * 0.5, 0.166, 0.439, d, 0x50545a, 5);
		part(k * (w / 2 - 0.288), 1.55, -0.122, 0.611, 3.089, 0.58, 0x493c32, 2);
		for (let j = 0; j < 6; j++)
			part(
				k * (w / 2 - 0.538 + j * 0.098),
				1.559,
				-0.42,
				0.062,
				2.914,
				0.061,
				oak,
				2,
				true,
			);
		const len = w / 2 - 1.6;
		box(p, pane, x + k * (1.06 + len / 2), 1.569, z - 0.023, len, 2.89, 0.035);
		for (let j = 0; j <= 4; j++) {
			part(
				k * (1.06 + (j * len) / 4),
				1.583,
				-0.043,
				0.079,
				2.941,
				0.13,
				black,
			);
		}
		for (const h of [0.199, 2.56, 2.964])
			part(k * (1.06 + len / 2), h, -0.055, len, 0.066, 0.14, black);
		part(k * (1.06 + len / 2), 0.307, -0.11, len, 0.283, 0.155, 0x4a4640, 5);
		part(k * (1.06 + len / 2), 1.12, -0.104, len, 0.025, 0.024, 0xefcc78);
		for (let j = 0; j < 4; j++)
			part(
				k * (1.06 + (len * (j + 0.5)) / 4),
				2.811,
				-0.147,
				0.678,
				0.025,
				0.041,
				0xffdeaa,
				11,
				true,
			);
		const u = k * w * 0.261;
		for (let i = -1; i <= 1; i++) {
			details.add(
				"drinksBay",
				x + u + i * 1.15,
				0.126,
				z + 4.73,
				1,
				1,
				1,
				0,
				0xffffff,
			);
		}
		sign(
			q,
			k > 0 ? "НАПИТКИ" : "ВОДА   •   СОКИ",
			x + u,
			2.275,
			z + 4.23,
			3.369,
			0.208,
			pi,
			"#252628",
			"#ffefce",
		);
		details.add("cafeBar", x + u, 0.128, z + 1.919, 1, 1, 1, 0, 0xffffff);
		for (let j = -1; j <= 1; j++) {
			details.add(
				"pendant",
				x + u + j * 0.959,
				2.659,
				z + 1.792,
				1,
				1,
				1,
				0,
				0xffffff,
			);
			part(u + j * 0.959, 3.317, 1.792, 0.016, 1.05, 0.016, black, 10, true);
		}
		for (let j = 0; j < 3; j++)
			part(
				k * (2.27 + j * 1.413),
				3.756,
				d / 2,
				0.085,
				0.058,
				d - 1,
				0xffe7bc,
				11,
				true,
			);
		details.add(
			"urn",
			x + k * (w / 2 - 0.469),
			0.126,
			z - 0.865,
			1,
			1,
			1,
			0,
			0xffffff,
		);
		details.add(
			"sconce",
			x + k * (w / 2 - 0.331),
			2.15,
			z - 0.449,
			1,
			1,
			1,
			0,
			0xffffff,
		);
		part(k * (w / 2 - 1), 0.177, -1.527, 1.65, 0.124, 0.175, 0xe4dcbe, 6, true);
	}
	// Staff counter and menu at the rear, behind the clear path through the entrance.
	const rear = d - 0.937;
	details.add("cafeBar", x, 0.127, z + rear, 1.24, 1, 1, 0, 0xffffff);
	part(0, 2.25, d - 0.469, 4.22, 1.133, 0.106, 0x24201d);
	part(0, 2.97, d - 0.561, 4.395, 0.133, 0.514, oak, 2);
	part(0, 2.888, d - 0.729, 4.009, 0.031, 0.053, 0xffd185, 11);
	const menuKey = "station-coffee-menu";
	if (!labels.has(menuKey)) {
		const menu = tex(1536, 384, (c) => {
			c.fillStyle = "#221f1c";
			c.fillRect(0, 0, 1536, 384);
			for (const [i, rows] of [
				["КОФЕ", "Эспрессо", "Американо", "Флэт уайт", "Капучино"],
				[
					"ВЫПЕЧКА",
					"Круассан",
					"Слойка с вишней",
					"Сырная улитка",
					"Кекс шоколадный",
				],
				[
					"НАПИТКИ",
					"Облепиховый чай",
					"Какао",
					"Чай с чабрецом",
					"Горячий шоколад",
				],
			].entries()) {
				const u = 512 * i + 40;
				c.fillStyle = "#ffcb55";
				c.font = "bold 45px Arial";
				c.fillText(rows[0], u, 69);
				c.fillRect(u, 93, 425, 3);
				c.font = "35px Arial";
				c.fillStyle = "#f7f2dd";
				rows.slice(1).forEach((item, j) => { c.fillText(item, u, 154 + 61 * j); });
			}
		});
		labels.set(menuKey, panel(menu));
	}
	obj(
		q,
		plane,
		labels.get(menuKey),
		x,
		2.25,
		z + d - 0.536,
		4.12,
		1.03,
	).rotation.y = pi;
	for (const k of [-1, 1]) {
		const offset = k * (w / 2 - 1.394);
		part(offset, 1.85, d - 0.595, 1.899, 3.434, 0.298, beam, 2, true);
		for (let j = 0; j < 4; j++) {
			const h = 0.63 + 0.557 * j;
			part(offset, h, d - 0.89, 1.796, 0.042, 0.442, oak, 2, true);
			part(
				offset,
				h - 0.033,
				d - 1.079,
				1.76,
				0.018,
				0.021,
				0xffca86,
				11,
				true,
			);
			for (let l = 0; l < 7; l++) {
				const u = offset + 0.232 * (l - 3);
				part(
					u,
					h + 0.205,
					d - 0.902,
					0.177,
					0.36,
					0.157,
					[0x865534, 0x334444, 0x94472e, 0xac8143][(j + Math.floor(l / 3)) % 4],
					10,
					true,
				);
				part(u, h + 0.209, d - 0.989, 0.137, 0.121, 0.019, 0xd3b47e, 10, true);
			}
		}
		for (let i = 0; i < 12; i++)
			part(
				k * (2.246 + i * 0.109),
				1.898,
				d - 0.525,
				0.052,
				3.499,
				0.088,
				oak,
				2,
				true,
			);
		const facing = (k * pi) / 2;
		box(
			q,
			black,
			x + k * (w * 0.5 + 0.322),
			2.146,
			z + d * 0.493,
			0.085,
			1.28,
			4.89,
		);
		badge(
			q,
			x + k * (w * 0.5 + 0.37),
			2.167,
			z + d * 0.493,
			4.846,
			1.23,
			facing,
			"coffee",
		);
		part(
			k * (w / 2 + 0.373),
			2.988,
			d * 0.493,
			0.112,
			0.054,
			5.115,
			0xffcb64,
			11,
			true,
		);
	}

	part(0, 0.128, 0.273, 1.974, 0.022, 1.614, 0x33353a, 9, true);
	part(0, 2.916, -0.181, 2.289, 0.194, 0.195, black);
	part(0, 3.725, -0.87, 4.465, 0.049, 0.07, 0xffdfaa, 11, true);
	const door = group(q, x, 0, z - 0.16);
	box(door, pane, 0, 1.528, 0, 2.066, 2.79, 0.045);
	for (const k of [-1, 1]) {
		box(door, black, k * 1.036, 1.506, 0, 0.061, 2.819, 0.093);
		box(door, black, 0, 1.512 + k * 1.333, 0, 2.129, 0.077, 0.118);
	}
	box(door, amber, 0, 1.131, 0, 2.056, 0.04, 0.073);
	sign(
		door,
		"24 ЧАСА",
		0,
		1.606,
		-0.047,
		0.857,
		0.207,
		pi,
		"#1f2225",
		"#ffe3a4",
	);
	if (s.name === "Долина") {
		part(25 - x, 0.876, 0, 1, 1.7, 0.68, yellow);
		sign(p, "ВОЗДУХ", 25, 1.35, z - 0.35, 1, 0.36, pi);
	}
	base.finish();
	details.finish();
	return door;
}

const hoses = new Map();
const unit = new RoundedBoxGeometry(1, 1, 1, window.ride.compact?1:2, 0.12);
function hose(points) {
	return new T.TubeGeometry(
		new T.CatmullRomCurve3(points),
		28,
		0.024,
		6,
		false,
	);
}
let readout,reading; function dispenser(p, slot) {
	const g = group(p, 0, 0, slot.z);
	g.rotation.y = slot.face === 1 ? 0 : pi;
	const cap = group(g);
	cap.visible = false;
	obj(cap, rod, black, 0, 0, 0, 0.142, 0.065, 0.142).rotation.x = pi / 2;
	box(cap, steel, 0.09, 0, -0.074, 0.023, 0.15, 0.166);
	readout??=panel(tex(512,320,()=>{})); const map=readout.map;
	obj(g, plane, readout, 0, 1.855, 0.396, 1.027, 0.627);
	sign(
		g,
		String(slot.i + 1),
		0,
		2.47,
		0.437,
		0.202,
		0.19,
		0,
		"#ffbe00",
		"#191919",
		true,
	);
	sign(g, "ЗАГЛУШИТЕ ДВИГАТЕЛЬ", 0, 1.093, 0.403, 0.941, 0.141);
	badge(g, 0, 0.831, 0.407, 0.853, 0.149, 0, "oil");
	box(g, steel, 0, 1.37, 0.402, 0.71, 0.21, 0.07);
	for (let j = 0; j < 8; j++)
		box(
			g,
			j === 7 ? 0xba2518 : black,
			-0.293 + j * 0.083,
			1.39,
			0.449,
			0.062,
			0.066,
			0.04,
		);
	const guns = Object.entries(fuels).map(([k, f], i) => {
		const x = [-0.88, -0.642, 0.642, 0.88][i];
		const color = new T.Color(f.color).getHex();
		sign(
			g,
			["92", "95", "95P", "100"][i],
			x,
			2.194,
			0.408,
			0.226,
			0.168,
			0,
			f.color,
			"black",
			true,
		);
		obj(g, unit, steel, x, 1.69, 0.404, 0.2, 0.78, 0.079);
		obj(g, unit, black, x, 1.69, 0.449, 0.17, 0.67, 0.046);
		const gun = group(g, x, 1.7, 0.536);
		const handle = kit(gun, forecourtLighting);
		handle.add("nozzle", 0, 0, 0, 1, 1, 1, 0, color);
		handle.finish();
		const base = [
			new V(x, 1.26, 0.42),
			new V(x, 0.51, 0.59),
			new V(x + 0.1, 0.36, 0.73),
		];
		if (!hoses.has(x))
			hoses.set(
				x,
				hose([...base, new V(x + 0.11, 0.76, 0.83), new V(x, 1.43, 0.603)]),
			);
		const parked = hoses.get(x);
		const line = obj(g, parked, black, 0, 0, 0);

		return { gun, k, line, parked, base, x };
	});
	// Static signs and brackets are batched across all pumps after assembly.
	let last = "",
		connected = false;
	return (tx, port) => {
		const key = [
			tx?.delivered,
			tx?.type,
			tx?.price,
			tx?.paid,
			fuels.AI95.price,
		].join();
		if (key !== reading) {reading = key;
			const c = map.image.getContext("2d");
			c.fillStyle = "#c0d0ba";
			c.fillRect(0, 0, 512, 320);
			const n = tx?.delivered ?? 0,
				price = tx?.price ?? fuels.AI95.price;
			["РУБ", "ЛИТРЫ", "₽ / Л"].forEach((label, i) => {
				c.fillStyle = "#182423";
				c.font = "bold 35px Arial";
				c.textAlign = "left";
				c.fillText(label, 13, 74 + i * 101);
				c.font = "bold 74px monospace";
				c.textAlign = "right";
				c.fillText(
					[tx?.paid != null ? tx.paid / 100 : n * price, n, price][i].toFixed(
						2,
					),
					496,
					83 + i * 101,
					323,
				);
			});
			map.needsUpdate = true;
		}
		if (connected === !!port) return;
		connected = !!port;
		cap.visible = connected;
		if (port)
			cap.position.set(
				port[0] * slot.face,
				port[1],
				(port[2] - slot.z) * slot.face - 0.02,
			);
		for (const { gun, k, line, parked, base, x } of guns) {
			if (line.geometry !== parked) {
				line.geometry.dispose();
				line.geometry = parked;
			}
			gun.position.set(x, 1.7, 0.536);
			gun.rotation.set(0, 0, 0);
			if (port && k === tx.type) {
				const v = new V(
					port[0] * slot.face,
					port[1] + 0.06,
					(port[2] - slot.z) * slot.face - 0.145,
				);
				gun.position.copy(v);
				gun.rotation.x = pi * 0.68;
				line.geometry = hose([
					...base,
					new V(v.x * 0.55, 0.28, v.z * 0.67),
					v.clone().add(new V(0, -0.1, -0.29)),
				]);
			}
		}
	};
}
function rackHandles(group){
 const all=[]
 for(const pump of group.children){
  pump.updateMatrix()
  for(const gun of pump.children){
   const part=gun.children.find(m=>m.name==='pt:nozzle')
   if(!part)continue
   gun.updateMatrix();part.updateMatrix()
   all.push({gun,pump,part})
  }
 }
 if(!all.length)return
 const {geometry,material}=all[0].part
 const rack=new T.InstancedMesh(geometry,material,all.length)
 const mat=new T.Matrix4(),v=new T.Matrix4(),rgb=new T.Color()
 for(let i=0;i<all.length;i++){
  const {part,pump,gun}=all[i]
  part.getMatrixAt(0,v)
  rack.setMatrixAt(i,mat.multiplyMatrices(pump.matrix,gun.matrix).multiply(part.matrix).multiply(v))
  part.getColorAt(0,rgb);rack.setColorAt(i,rgb)
  gun.remove(part)
 }
 rack.name='pt:nozzle';rack.receiveShadow=true;group.add(rack)
}
function batchPumps(group) {
	const bins = new Map();
	for (const pump of group.children) {
		pump.updateMatrix();
		for (const part of pump.children) {
			// The nozzle, cap and deformable hose stay independent.
			if (!part.isMesh || part.geometry.type === "TubeGeometry"&&!window.ride.compact) continue;
			const key = part.geometry.id + "/" + part.material.id;
			if (!bins.has(key)) bins.set(key, []);
			bins.get(key).push(part);
		}
	}
	const transform = new T.Matrix4();
	for (const parts of bins.values()) {
		if (parts.length < 2) continue;
		const mesh = new T.InstancedMesh(
			parts[0].geometry,
			parts[0].material,
			parts.length,
		);
		for (const [i, part] of parts.entries()) {
			part.updateMatrix();
			mesh.setMatrixAt(
				i,
				transform.multiplyMatrices(part.parent.matrix, part.matrix),
			);
			part.removeFromParent();
		}
		group.add(mesh);
	}
}
export function createStations(root) {
	const list = stations.map((s) => {
		const g = group(root, ...s.world(0, 0));
		g.rotation.y = -s.a;
		g.name = s.id;
		const main = group(g);
		ground(main, s);
		const update = board(g, s),
			detail = group(g),
			door = shop(main, detail, s);
		canopy(g, detail, s);
		batch(main);
		batch(detail);
		batch(g);
		return { s, g, main, detail, update, door };
	});
	const lamp = new T.PointLight(0xffdfb1, 0, 8, 1.72);
	root.add(lamp);
	// Preserve the last total on each pump after the hose is returned.
	const readings = new Map();
	let active = null;
	return {
		connect(tx, port) {
			if (tx) readings.set(tx.pump, tx);
			active = tx ? { tx, port } : null;
		},
		tick(eye, night) {
			lamp.intensity = 0;
			for (const entry of list) {
				const { s, g, main, detail, update, door } = entry;
				const dist = Math.hypot(eye.x - s.X, eye.z - s.Z);
				g.visible = dist < (window.ride.economy?335:650);
				main.visible = dist < (window.ride.economy?162:410);
				detail.visible = dist < (window.ride.economy?42:150);
				update();
				if (entry.pumpGroup && dist > 150) {
					entry.pumpGroup.traverse((o) => {
						if (o.isInstancedMesh) o.dispose();
						if (
							o.geometry?.type === "TubeGeometry" &&
							![...hoses.values()].includes(o.geometry)
						)
							o.geometry.dispose();
						if (
							o.material!==readout && o.material?.map?.image?.width === 512 &&
							o.material.map.image.height === 320
						) {
							o.material.map.dispose();
							o.material.dispose();
						}
					});
					g.remove(entry.pumpGroup);
					entry.pumpGroup = entry.screens = null;
				}
				if (dist > (window.ride.economy?64:126)) {
					if (entry.pumpGroup) entry.pumpGroup.visible = false;
					continue;
				}
				if (!entry.pumpGroup) {
					entry.pumpGroup = group(g);
					entry.screens = s.pumps.map((slot) =>
						dispenser(entry.pumpGroup, slot),
					);
					batchPumps(entry.pumpGroup);if(window.ride.compact)rackHandles(entry.pumpGroup);
				}
				entry.pumpGroup.visible = dist <= (window.ride.economy?39:100);
				if (!entry.pumpGroup.visible) continue;
				const screens = entry.screens;
				const [u, v] = s.local(eye.x, eye.z);
				door.position.x =
					s.shopX + (Math.hypot(u - s.shopX, v - s.shopZ) < 2.4 ? 2 : 0);
				lamp.position.set(...s.world(s.shopX, s.shopZ + 2.1, 2.91));
				lamp.intensity =
					(night ? 15 : 4) * Math.max(0, Math.min(1, (65 - dist) / 20));
				s.pumps.forEach((p, i) => {
					const port = active?.tx.pump === p.id ? active.port : null;
					screens[i](readings.get(p.id), port);
				});
			}
		},
	};
}
