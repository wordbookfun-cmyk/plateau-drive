import {
	landscape,
	kit,
	dusk,
	boards as siding,
	timber,
	slate,
	plaster as render,
	masonry,
	concrete,
	paving,
	brick,
	cedar,
	upholstery,
	alloy,
	lamp,
	frost,
} from "./plateau-kit.js?v=5.1";
import { crowns } from "./alpine.js?v=5.1";
import * as T from "three";
import { frame, height } from "./plateau-model.js?v=5.1";
const oak = 0x84533a,
	steel = 0x39434e,
	coal = 0x252a31,
	brass = 0xc49860,
	snow = 0xf0f4ff,
	cream = 0xf2e5cf;
const cube = new T.BoxGeometry(),
	obj = new T.Object3D();
const trim = new T.MeshStandardMaterial({ roughness: 0.77 });
const glass = new T.MeshStandardMaterial({ metalness: 0.52, roughness: 0.26 });
const glow = new T.MeshBasicMaterial({ color: 0xffdfae });
const warm = new T.MeshBasicMaterial({ color: 0xffe2bc });
const boards = new Map();
const winterGlow=new T.Color(0xffce87), winterWarm=new T.Color(0xffc576);
export function lighting(night) {
	dusk.value = Number(night);
	glow.color.set(0xffefcf).lerp(winterGlow, dusk.value);
	warm.color.set(0x6d8291).lerp(winterWarm, dusk.value);
}
export function batch(parent) {
	const groups = new Map();
	function block(x, y, z, w, h, d, a, color, mat = trim, tilt = 0, roll = 0) {
		if (!(w > 0 && h > 0 && d > 0)) return;
		obj.rotation.set(tilt, -a, roll, "YXZ");
		obj.position.set(x, y, z);
		obj.scale.set(w, h, d);
		obj.updateMatrix();
		if (!groups.has(mat)) groups.set(mat, []);
		groups.get(mat).push([obj.matrix.clone(), color]);
	}
	function face(e, y) {
		return (u, h, v, w, t, d, color, mat, tilt, roll) => {
			const [x, z] = e.world(u, v);
			block(x, y + h, z, w, t, d, e.angle, color, mat, tilt, roll);
		};
	}
	function sign(e, y, u, h, v, w, t, label, bg = "#26323b", fg = "#ffeaca") {
		const key = [label, bg, fg, w / t].join();
		if (!boards.has(key)) {
			const c = document.createElement("canvas");
			const width = Math.max(128, Math.min(1280, Math.round((160 * w) / t)));
			c.width = width;
			c.height = 160;
			const ctx = c.getContext("2d");
			ctx.fillStyle = bg;
			ctx.fillRect(0, 0, width, 160);
			ctx.lineWidth = 1.5;
			ctx.strokeStyle = fg;
			if (label.length > 1) ctx.strokeRect(8, 8, width - 16, 144);
			ctx.font = "600 77px Segoe UI";
			ctx.fillStyle = fg;
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillText(label, width / 2, 79, width - 36);
			if (t > 3 * w) {
				c.width = 256;
				c.height = Math.round((256 * t) / w);
				ctx.fillStyle = bg;
				ctx.fillRect(0, 0, c.width, c.height);
				ctx.lineWidth = 3;
				ctx.strokeStyle = fg;
				ctx.beginPath();
				ctx.roundRect(12, 12, c.width - 24, c.height - 24, 11);
				ctx.stroke();
				ctx.fillStyle = fg;
				ctx.textAlign = "center";
				ctx.textBaseline = "middle";
				const text = [...label.replaceAll(" ", "")],
					step = Math.min((c.height - 122) / text.length, 208);
				ctx.font = "600 " + Math.floor(step * 0.716) + "px Segoe UI";
				text.forEach((ch, i) => {
					ctx.fillText(
						ch,
						128,
						c.height * 0.49 + (i - (text.length - 1) * 0.5) * step,
						187,
					);
				});
				for (const y of [40, c.height - 40]) {
					ctx.beginPath();
					ctx.arc(128, y, 6, 0, 2 * Math.PI);
					ctx.fill();
				}
			}
			let board=c
   if(window.ride.compact&&Math.max(c.width,c.height)>512){
    board=document.createElement('canvas')
    const scale=512/Math.max(c.width,c.height)
    board.width=Math.round(c.width*scale);board.height=Math.round(c.height*scale)
    board.getContext('2d').drawImage(c,0,0,board.width,board.height)
    c.width=c.height=1
   }
   const map = new T.CanvasTexture(board);
			map.colorSpace = T.SRGBColorSpace;
			map.anisotropy = 4;
			boards.set(
				key,
				new T.MeshStandardMaterial({
					map,
					roughness: 0.47,
					emissiveMap: map,
					emissive: 0x999999,
				}),
			);
		}
		const [x, z] = e.world(u, v);
		const m = new T.Mesh(new T.PlaneGeometry(w, t), boards.get(key));
		m.rotation.y = Math.PI - e.angle;
		m.position.set(x, y + h, z);
		parent.add(m);
	}
	function finish() {
		for (const [mat, arr] of groups) {
			const mesh = new T.InstancedMesh(cube, mat, arr.length);
			arr.forEach(([matrix, color], i) => {
				mesh.setMatrixAt(i, matrix);
				mesh.setColorAt(i, new T.Color(color));
			});
			mesh.receiveShadow = true;
			mesh.castShadow = mat === trim;
			parent.add(mesh);
		}
	}
	return { block, face, sign, finish };
}
// The permanent envelopes are streamed once. Both surfaces use non-indexed
// triangles, with up to two triangles per clipped half per original triangle.
export function roofBatches(world, buildings) {
	const capacity = buildings.reduce((count,b) => count + b.p.length +
		b.holes.reduce((sum,hole) => sum+hole.length+2,0), 0) * 12;
	if(window.ride.singleTerrain){
   function roofBuffer(mat){
    const geometry=new T.BufferGeometry(),parts=[]
    for(const key of ['position','normal']){
     const a=new T.BufferAttribute(new Float32Array(capacity*3),3)
     a.setUsage(T.DynamicDrawUsage);geometry.setAttribute(key,a)
    }
    const index=new T.BufferAttribute(new Uint32Array(capacity),1)
    index.setUsage(T.DynamicDrawUsage);geometry.setIndex(index)
    const mesh=new T.Mesh(geometry,mat)
    mesh.visible=false;mesh.frustumCulled=false
    mesh.castShadow=mesh.receiveShadow=true;world.add(mesh)
    let offset=0,dirty=false
    return {
     add(group,g){
      const n=g.attributes.position.count
      if(offset+n>capacity)throw Error('Roof capacity exceeded')
      for(const key of ['position','normal']){
       const dst=geometry.attributes[key]
       dst.array.set(g.attributes[key].array,offset*3)
       dst.addUpdateRange(offset*3,n*3);dst.needsUpdate=true
      }
      parts.push({group,start:offset,end:offset+n})
      offset+=n;dirty=true
     },
     show(){dirty=true},
     flush(){
      if(!dirty)return
      dirty=false
      let n=0
      for(const part of parts)if(part.group.userData.roofOn)
       for(let i=part.start;i<part.end;i++)index.array[n++]=i
      mesh.visible=n>0;geometry.setDrawRange(0,n)
      if(n){index.clearUpdateRanges();index.addUpdateRange(0,n);index.needsUpdate=true}
     }
    }
   }
   const top=roofBuffer(snowRoof),side=roofBuffer(gableMat)
   return {
    add(group,a,b){top.add(group,a);side.add(group,b)},
    show(group,on){group.userData.roofOn=on;top.show();side.show()},
    flush(){top.flush();side.flush()}
   }
  }
  function batch(mat){
		const mesh = new T.BatchedMesh(buildings.length,capacity,0,mat);
		mesh.visible = false;
		mesh.frustumCulled = false;
		mesh.castShadow = mesh.receiveShadow = true;
		mesh.sortObjects = false;
		world.add(mesh);
		return mesh;
	}
	const snow = batch(snowRoof), sides = batch(gableMat);
	return {
		add(group, top, ends) {
			const id = snow.addInstance(snow.addGeometry(top));
			const edge = sides.addInstance(sides.addGeometry(ends));
			snow.setVisibleAt(id,false);
			sides.setVisibleAt(edge,false);
			group.userData.roofs ??= [];
			group.userData.roofs.push([id,edge]);
		},
		show(group, visible) {
			snow.visible = sides.visible = true;
			for (const [id,edge] of group.userData.roofs ?? []) {
				snow.setVisibleAt(id,visible);
				sides.setVisibleAt(edge,visible);
			}
		}
	};
}
function roof(group, b, y, lift, roofs) {
	const { p, holes } = b,
		shape = (ring) => ring.map(([x, z]) => new T.Vector2(x, z));
	const tris = T.ShapeUtils.triangulateShape(shape(p), holes.map(shape));
	const vertices = [p, ...holes].flat();
	const longest = b.edges.reduce((a, e) => (a.w > e.w ? a : e));
	const local = vertices.map(([x, z]) => longest.local(x, z)[1]);
	const lo = Math.min(...local),
		hi = Math.max(...local),
		mid = (lo + hi) / 2;
	// Clip every roof triangle against the ridge, including holes in courtyard roofs.
	const positions = [],
		gables = [];
	for (const tri of tris) {
		const pts = tri.map((i) => [...vertices[i], local[i] - mid]);
		for (const s of [-1, 1]) {
			const poly = [];
			for (let i = 0; i < 3; i++) {
				const a = pts[i],
					d = pts[(i + 1) % 3];
				if (s * a[2] >= 0) poly.push(a);
				if (a[2] * d[2] < 0) {
					const t = a[2] / (a[2] - d[2]);
					poly.push([a[0] + (d[0] - a[0]) * t, a[1] + (d[1] - a[1]) * t, 0]);
				}
			}
			for (let j = 2; j < poly.length; j++)
				for (const [x, z, v] of [poly[0], poly[j - 1], poly[j]])
					positions.push(x, y + lift * (1 - (2 * Math.abs(v)) / (hi - lo)), z);
		}
	}
	for (const ring of [p, ...holes])
		for (let i = 0; i < ring.length; i++) {
			const a = ring[i],
				d = ring[(i + 1) % ring.length];
			const delta = (p) => longest.local(...p)[1] - mid;
			const pts = [a, d];
			if (delta(a) * delta(d) < 0) {
				const t = delta(a) / (delta(a) - delta(d));
				pts.splice(
					1,
					0,
					a.map((v, j) => v + (d[j] - v) * t),
				);
			}
			for (let j = 1; j < pts.length; j++) {
				const low = ([x, z]) => [x, y - 0.18, z],
					high = ([x, z]) => [
						x,
						y + lift * (1 - (2 * Math.abs(delta([x, z]))) / (hi - lo)),
						z,
					];
				const c = pts[j - 1],
					k = pts[j];
				gables.push(
					...low(c),
					...low(k),
					...high(c),
					...high(c),
					...low(k),
					...high(k),
				);
			}
		}
	const g = new T.BufferGeometry();
	g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
	g.computeVertexNormals();
	const sides = new T.BufferGeometry();
	sides.setAttribute("position", new T.Float32BufferAttribute(gables, 3));
	sides.computeVertexNormals();
	roofs.add(group,g,sides);
}
const gableMat = new T.MeshStandardMaterial({
	color: 0x634330,
	side: T.DoubleSide,
	roughness: 0.88,
});
const snowRoof = new T.MeshLambertMaterial({
	color: 0xe1eaf4,
	side: T.DoubleSide,
});
const styles = {
	113147804: [0xebe1ca, 0x977757, 0x62473a, "springs"],
	113147777: [0xf5f0e7, 0x644231, 0x303844, "ski"],
	7689043: [0xe1dfd5, 0x3e4346, 0xbc5333, "riders"],
	7689032: [0xdcdcd2, 0x555a4e, 0x667356, "garden"],
	7689054: [0xf7d6b1, 0x864833, 0x623b2e, "shelter"],
	7689029: [0xece0d3, 0x714b3c, 0xd06a37, "28"],
	7689026: [0xf6efe7, 0x744530, 0x267999, "ays"],
	113147798: [0xc66c45, 0x53352c, 0xf4bd55, "bar"],
	7706373: [0xf0e5d9, 0x736455, 0x38575a, "spa"],
};
const doorGlass = new T.MeshPhysicalMaterial({
	color: 0x8ca9bb,
	transparent: true,
	opacity: 0.21,
	side: T.DoubleSide,
	depthWrite: false,
	roughness: 0.24,
});
export { glow, warm, steel, oak, coal, snow, brass, cream, glass };

const { ceil, sin, min, max, abs, hypot, PI } = Math;
const palettes = [
	[0xe6e0d3, 0x875034, 0x533729],
	[0xd6cdbb, 0x684433, 0x423733],
	[0xe3d3b9, 0x9e643a, 0x624431],
	[0xcbb69e, 0x643622, 0x42332b],
];
const variants = {
	113147806: [0xe3dace, 0x814e2c, 0x4f3629, "veranda"],
	113147802: [0xf0e6ce, 0x9e6641, 0x583422, "gable"],
	113147763: [0xddd3be, 0x68432d, 0x42322a, "loggia"],
	113147817: [0xebe3d7, 0x7e4f37, 0x4c3531, "alpine"],
	7689037: [0xe7e2d5, 0x6a4b39, 0x35373a, "ski"],
	7689047: [0xebd8b9, 0x784629, 0x354843, "bistro"],
	7689050: [0xdfd5bd, 0x624632, 0x394647, "market"],
	244700692: [0xeae2d4, 0x845335, 0x52382f, "chalet"],
	7689035: [0xe4d6be, 0x604634, 0x47322a, "ski"],
	7689036: [0xd8ceb7, 0x67462c, 0x594537, "spa"],
};
const soot = 0x25272a,
	iron = 0x37383a,
	bronze = 0xab8651,
	ivory = 0xcfc8ba;
function random(i) {
	const q = sin(i * 73.86 + 24.196) * 31414.1739;
	return q - Math.floor(q);
}
let flora;
function spruce(group, x, y, z, h, angle) {
	flora ??= crowns();
	for (const [geo, material] of flora) {
		geo.userData.shared = true;
		const tree = new T.InstancedMesh(geo, material, 1);
		tree.setMatrixAt(
			0,
			new T.Matrix4()
				.makeRotationY(angle)
				.scale(new T.Vector3(h * 0.85, h, h * 0.85))
				.setPosition(x, y - 0.19, z),
		);
		tree.castShadow = tree.receiveShadow = true;
		group.add(tree);
	}
}
function portal(group, b, p, style, tone, col) {
	const e = b.entry,
		home = b.style === "lodge",
		hotel = b.style === "hotel";
	p.prop("doorframe", 0, 0, 0);
	const brands = {
		springs: [
			3.675,
			2.75,
			0xd2c6ac,
			0x9f7747,
			"#42352c",
			"ROSA  SPRINGS",
			"SPA   •   WELLNESS",
		],
		riders: [
			2.871,
			2.18,
			0x383b40,
			0xc45a36,
			"#632c22",
			"RIDERS LODGE",
			"SKI   /   BIKE   /   HIKЕ",
		],
		garden: [
			3.185,
			2.566,
			0x3c4b42,
			0xc5ac7c,
			"#263830",
			"THE  GARDEN",
			"MOUNTAIN   HOTEL",
		],
		ski: [
			3.417,
			2.473,
			0x49362d,
			0xc08b59,
			"#352e29",
			"SKI  INN  SPA",
			"ТЕРМЫ   /   СПА",
		],
		ays: [
			2.572,
			1.98,
			0x344656,
			0x219cb8,
			"#174352",
			"AYS   DESIGN",
			"HOTEL   •   BAR",
		],
		28: [2.693, 2.26, 0x444341, 0xd77531, "#75351c", "ОТЕЛЬ   28", "СУЛИМОВКА"],
		spa: [
			3.193,
			2.472,
			0x493632,
			0x699596,
			"#283e43",
			"ФИЛОСОФИЯ ГОР",
			"КОРПУС   А",
		],
		bistro: [
			2.784,
			2.33,
			0x37453a,
			0x9a7243,
			"#303d31",
			"Г Р У Ш А",
			"КАФЕ     /     БАР",
		],
		market: [
			2.976,
			2.19,
			0x293632,
			0x6e8563,
			"#313a31",
			"М А Р К Е Т",
			"ПРОДУКТЫ",
		],
		shelter: [
			3.784,
			2.697,
			0x6c4230,
			0xac4741,
			"#732e22",
			"РОЗА  ПРИЮТ",
			"ПРОКАТ   /   КАССЫ",
		],
	};
	const custom = hotel && brands[style];
	if (custom) {
		const [r, v, base, trim, bg, title, sub] = custom,
			sign = batch(group).sign;
		const prom = style === "springs" || style === "garden" || style === "spa";
		const retail = style === "bistro" || style === "market";
		p(
			0,
			3.174,
			v * 0.469,
			2 * r,
			0.298,
			v * 1.14,
			base,
			prom ? concrete : alloy,
		);
		p(0, 3.377, v * 0.47, 2 * r + 0.124, 0.134, v * 1.16, snow, frost);
		p(0, 3.102, v + 0.099, 2 * r + 0.103, 0.436, 0.117, base);
		p(0, 2.876, v + 0.114, 2 * r + 0.19, 0.043, 0.205, trim);
		p(0, 2.859, v + 0.122, 2 * r - 0.26, 0.02, 0.13, 0xffcc87, lamp);
		const count = Math.round(r * 9);
		for (let i = 0; i < count; i++)
			p(
				((i + 0.5) / count - 0.5) * r * 2,
				2.982,
				v * 0.475,
				(r * 1.6) / count,
				0.098,
				v * 0.936,
				tone,
				timber,
			);
		for (const s of [-1, 1]) {
			const x = s * (r - 0.362);
			p(x, 1.45, v * 0.727, 0.236, 3.027, 0.303, base, prom ? masonry : alloy);
			p(x, 0.329, v * 0.727, 0.403, 0.784, 0.459, 0x554d44, slate);
			p(x, 1.731, v * 0.727 + 0.155, 0.074, 2.378, 0.05, trim);
			p(
				x + s * 0.107,
				1.754,
				v * 0.727 + 0.151,
				0.029,
				2.36,
				0.033,
				0xffdda4,
				lamp,
			);
			p(x, 3.4, v * 0.5, 0.051, 1.632, 0.047, iron, alloy, 0.91);
			if (prom) {
				for (let j = 1; j <= 5; j++)
					p(
						x - s * j * 0.124,
						1.745,
						v * 0.727,
						0.052,
						2.603,
						0.135,
						tone,
						timber,
					);
				p(
					x - s * 0.347,
					0.483,
					v * 0.727,
					0.861,
					0.977,
					0.428,
					0x8e8375,
					masonry,
				);
			}
			p(s * 1.423, 2.923, v * 0.54, 0.194, 0.052, 0.274, 0xffd4a5, lamp);
			if (retail)
				for (let i = 1; i < 12; i++)
					p(s * i * 0.229, 2.842, v - 0.09, 0.063, 0.087, 0.06, 0xffbc71, lamp);
		}
		const sw = min(2 * r - 0.54, max(2.84, title.length * 0.291));
		p(0, 3.135, v + 0.267, sw + 0.114, 0.623, 0.177, base);
		sign(e, b.y, 0, 3.135, v + 0.363, sw, 0.539, title, bg, "#ffe8bc");
		sign(e, b.y, 0, 2.823, 0.263, 1.964, 0.153, sub, bg, "#efd3a2");
	} else p.prop("portico", 0, 0, 0, hotel ? 1.19 : 1, 1, hotel ? 1.18 : 1);
	for (const s of [-1, 1]) {
		p.prop("sconce", s * 1.578, 1.974, 0.215);
		p(s * 1.584, 1.406, 0.119, 0.386, 2.807, 0.196, tone, timber);
		p(s * 1.56, 0.228, 0.23, 0.467, 0.467, 0.215, 0x796e62, slate);
	}
	const a = batch(group);
	if (home) {
		p(-1.695, 1.638, 1.601, 0.36, 0.453, 0.096, 0x302820);
		a.sign(
			e,
			b.y,
			-1.695,
			1.639,
			1.66,
			0.325,
			0.415,
			String(b.number || b.name.split(" ").at(-1)).padStart(2, "0"),
			"#25221d",
			"#ebcc91",
		);
		a.sign(
			e,
			b.y,
			0,
			2.945,
			1.632,
			2.37,
			0.213,
			"Р О З А    Ш А Л Е",
			"#3c291e",
			"#f3dcb0",
		);
	} else if (!custom) {
		const w = min(hotel ? 4.85 : 4.12, max(2.16, b.name.length * 0.253));
		const bg =
			style === "riders"
				? "#803829"
				: style === "garden"
					? "#23382a"
					: "#262525";
		p(0, 3.128, hotel ? 2.406 : 2.047, w + 0.11, 0.537, 0.114, col);
		a.sign(
			e,
			b.y,
			0,
			3.128,
			hotel ? 2.472 : 2.119,
			w,
			0.472,
			b.name.toUpperCase(),
			bg,
			"#f8e3c2",
		);
	}
	if (e.w > 7) {
		if (home || style === "ski" || style === "riders" || style === "shelter")
			p.prop("ski", 2.153, 0, 0.59, 1, 0.99, 0.91, 0.14);
		if (!home) p.prop("urn", -2.09, 0, 1.15);
	}
}
export function building(group, b, level, library, roofs) {
	const small = b.style === "utility" || b.h < 2.6,
		station = b.style === "station",
		home = b.style === "lodge",
		alpine = home || b.style === "villa";
	const [wall, wood, accent, style] = variants[b.id] ??
		styles[b.id] ?? [
			...palettes[b.id % 4],
			home ? "chalet" : alpine ? "alpine" : "hotel",
		];
	const H = b.h,
		f = b.f,
		y = b.y,
		t = H / f,
		modern = [
			"riders",
			"ski",
			"ays",
			"spa",
			"springs",
			"garden",
			"28",
		].includes(style);
	const masonryLayer =
		style === "riders" || style === "bistro"
			? brick
			: b.id % 2
				? slate
				: masonry;
	const longest = b.edges.reduce((a, e) => (a.w > e.w ? a : e));
	const vn = b.p.map((p) => longest.local(...p)[1]),
		span = max(...vn) - min(...vn),
		centerV = (max(...vn) + min(...vn)) * 0.5;
	const pitch = station
		? 0.065
		: small
			? 0.093
			: home
				? 0.408
				: alpine
					? 0.305
					: style === "shelter"
						? 0.34
						: modern
							? 0.12
							: 0.178;
	const lift = min(
		span * pitch * 0.5,
		home ? 4.29 : alpine ? 3.94 : station ? 0.85 : 3.15,
	);
	if (!level) roof(group, b, y + H + 0.178, lift, roofs);
	if (level === 1 && alpine && !small) {
		for (const t of [0.24, 0.78]) {
			if (t > 0.5 && b.id % 2) continue;
			const u = t * longest.w;
			const chimney = library.side(longest, y + H + lift);
			const a = centerV + span * 0.083;
			chimney(u, 0.202, a, 0.891, 1.99, 0.723, 0x78665a, masonryLayer);
			chimney(u, 1.162, a, 1.002, 0.114, 0.843, soot);
			for (const s of [-1, 1])
				chimney(u + s * 0.188, 1.347, a, 0.248, 0.43, 0.245, iron);
			chimney(u, 1.575, a, 1.032, 0.095, 0.866, soot);
			chimney(u, 1.665, a, 1.057, 0.093, 0.894, snow, frost);
		}
	}
	const edges = [
		...b.edges,
		...b.holes.flatMap((r) => r.map((_, i) => frame(r, i))),
	];
	for (const [j, e] of edges.entries()) {
		const w = e.w,
			p = library.side(e, y),
			door = b.open && b.door?.[0] === j;
		const c = door ? e.local(b.entry.x, b.entry.z)[0] : 0;
		const front = w > 6,
			seed = b.id * 0.005117 + j * 58;
		if (station) {
			if (level === 0) {
				if (front && w > 13) {
					const col = b.id === 113150964 ? 0x883428 : 0x27516a;
					const W = Math.min(w - 1, 18);
					p(w * 0.5, H - 0.824, 0.167, W, 0.635, 0.698, col);
					p(w * 0.5, H - 1.169, 0.134, W + 0.124, 0.066, 0.805, iron);
					p(w * 0.5, H - 1.225, 0.324, W - 0.18, 0.043, 0.058, 0xffdda0, lamp);
					for (let k = 0; k < 27; k++) {
						const x = w * 0.5 - W / 2 + ((k + 0.5) * W) / 27;
						p(x, H - 0.843, 0.52, 0.311, 0.401, 0.043, iron);
						for (const s of [-1, 1])
							p(x, H - 0.844 + 0.081 * s, 0.555, 0.318, 0.054, 0.091, 0x5a5c5c);
					}
					for (let k = 1; k <= 5; k++) {
						const x = (w * k) / 6;
						p(x, H - 0.463, -2.231, 0.177, 0.394, 4.474, 0x343739);
						p(x, H - 1.218, -2.612, 0.145, 0.167, 4.011, iron);
						for (const s of [-1, 1])
							p(
								x,
								H - 0.925,
								-1.515 + s * 0.491,
								0.105,
								0.116,
								1.306,
								iron,
								alloy,
								s * 0.591,
							);
					}
					for (const x of [1.743, w - 1.743]) {
						p(x, 1.899, -0.371, 0.436, 3.835, 0.509, col, alloy);
						p(x, 0.428, -0.371, 0.692, 1.017, 0.682, 0x716f6a, concrete);
						p(x, 1.925, -0.084, 0.231, 1.73, 0.041, iron);
						p(x, 1.916, -0.053, 0.089, 1.613, 0.055, 0xffda9b, lamp);
						p.prop("guard", x, 0, -0.256, 0.79, 1, 1);
					}
					const a = batch(group);
					a.sign(
						e,
						y,
						w * 0.5,
						H - 0.672,
						0.641,
						min(4.8, w * 0.55),
						0.66,
						b.name.toUpperCase(),
						"#812e25",
						"#fff6e1",
					);
				}
				p(w * 0.5, H - 0.29, 0, w + 0.65, 0.756, 1.13, 0x323841);
				p(w * 0.5, H + 0.089, 0, w + 0.752, 0.193, 1.42, snow, frost);
				p(
					w * 0.5,
					H - 0.609,
					0.35,
					w,
					0.159,
					0.55,
					b.id === 113150964 ? 0x984033 : 0x244351,
				);
				if (front) {
					for (let x = 1; x < w - 0.46; x += 6.77) {
						p(x, H * 0.45, -0.388, 0.327, H + 0.6, 0.427, iron);
						p(x, 0.575, -0.388, 0.634, 1.568, 0.681, 0x787a79, concrete);
						for (const s of [-1, 1])
							p(
								x + s * 0.51,
								H - 1.053,
								-0.388,
								0.156,
								1.57,
								0.21,
								iron,
								alloy,
								0,
								-s * 0.81,
							);
					}
					if (w <= 13)
						batch(group).sign(
							e,
							y,
							w / 2,
							H - 0.343,
							0.589,
							min(w * 0.78, 6.1),
							0.582,
							b.name.toUpperCase(),
							"#2b353e",
							"#f5dec2",
						);
				}
			} else if (level === 1) {
				for (let x = 0.23; x < w; x += 0.37)
					p(x, H - 0.088, 0.037, 0.136, 0.188, 1.732, wood, timber);
				for (let x = 0.68; x < w; x += 3.07) {
					p(x, H - 0.817, -0.19, 1.429, 0.086, 0.248, iron);
					p(x, H - 0.873, -0.19, 1.293, 0.042, 0.14, 0xffeecb, lamp);
				}
			}
			continue;
		}
		if (!level) {
			const bottom =
				min(
					0,
					...[0, 0.2, 0.4, 0.6, 0.8, 1].map(
						(k) => height(...e.world(w * k, 0)) - y,
					),
				) - 0.79;
			p(
				w * 0.5,
				bottom * 0.5 - 0.012,
				-0.122,
				w + 0.06,
				-bottom + 0.09,
				0.27,
				0x81776d,
				masonryLayer,
			);
			// An inset, closed envelope is retained behind the window reveals at every LOD.
			if (door) {
				p(
					(c - 1.254) / 2,
					1.44,
					-0.317,
					c - 1.254,
					2.88,
					0.217,
					0x463c34,
					timber,
				);
				p(
					(c + w + 1.254) / 2,
					1.44,
					-0.317,
					w - c - 1.254,
					2.88,
					0.217,
					0x463c34,
					timber,
				);
				p(
					w * 0.5,
					(H + 2.83) / 2,
					-0.317,
					w + 0.028,
					H - 2.83,
					0.218,
					wall,
					13 + Math.max(f - 1, 1),
				);
				portal(group, b, library.side(b.entry, y), style, wood, accent);
			} else
				p(
					w * 0.5,
					H * 0.5,
					-0.319,
					w + 0.036,
					H,
					0.218,
					small ? 0x8f877d : wall,
					small ? concrete : 13 + f,
				);
			p(0.028, H * 0.5, -0.132, 0.275, H + 0.05, 0.306, wood, timber);
			p(w - 0.028, H * 0.5, -0.132, 0.275, H + 0.05, 0.306, wood, timber);
			const extent = station ? 0.54 : alpine ? 0.91 : 0.577;
			// Multi-piece fascia follows each clipped gable and roof edge.
			const delta = (u) => longest.local(...e.world(u, 0))[1] - centerV;
			const a = delta(0),
				d = delta(w),
				knots = [0, w];
			if (a * d < 0) knots.splice(1, 0, (w * a) / (a - d));
			const top = (u) => H + lift * (1 - (2 * abs(delta(u))) / span);
			for (let i = 1; i < knots.length; i++) {
				const x = knots[i - 1],
					z = knots[i],
					h = top(x),
					k = top(z),
					l = hypot(k - h, z - x),
					angle = Math.atan2(k - h, z - x);
				const mid = (x + z) / 2,
					v = (h + k) * 0.5;
				p(
					mid,
					v - 0.014,
					extent * 0.46,
					l + 0.61,
					0.295,
					extent * 1.16,
					wood,
					timber,
					0,
					angle,
				);
				p(
					mid,
					v + 0.193,
					extent * 0.46,
					l + 0.645,
					0.161,
					extent * 1.29,
					0xd1dce5,
					frost,
					0,
					angle,
				);
				p(
					mid,
					v + 0.054,
					extent * 1.083,
					l + 0.64,
					0.118,
					0.103,
					soot,
					alloy,
					0,
					angle,
				);
			}
			if (small) {
				p(
					w * 0.5,
					H * 0.49,
					-0.069,
					w,
					H,
					0.198,
					0xb1a695,
					b.id % 3 ? concrete : brick,
				);
				if (w > 3 && H > 2) {
					p(w * 0.43, 1.089, 0.057, 2.386, 2.197, 0.118, iron);
					for (let k = 0; k < 20; k++)
						p(
							w * 0.43,
							0.111 + k * 0.102,
							0.115,
							2.294,
							0.085,
							0.033,
							0x52595c,
						);
					p(w * 0.43, 2.26, 0.111, 2.642, 0.102, 0.613, soot);
					p(w * 0.43, 0.926, 0.15, 0.061, 1.812, 0.053, soot);
				}
			}
			continue;
		}
		if (small) continue;
		const n = max(
				1,
				Math.round(
					w /
						(home
							? 3.64
							: style === "springs"
								? 3.82
								: style === "riders"
									? 2.78
									: alpine
										? 3.312
										: 3.156),
				),
			),
			pitchX = w / n;
		const gable = abs(e.c * longest.c + e.s * longest.s) < 0.312;
		if (level === 1) {
			if (front && modern) {
				// Projecting bays, grouped window stacks and stepped crowns.
				const g = style === "garden",
					r = style === "riders",
					s = style === "springs";
				const repeat = s ? 3 : g ? 4 : r ? 5 : style === "ays" ? 3 : 4;
				const upper = H - t;
				for (let i = 1; i < n; i++) {
					const u = i * pitchX;
					if (i % repeat === (r ? 2 : 1)) {
						p(
							u,
							t + upper * 0.5,
							0.243,
							0.436,
							upper,
							0.572,
							s ? 0xc5b8a2 : g ? 0x565c48 : r ? soot : wood,
							s ? concrete : g ? cedar : alloy,
						);
						for (const sign of [-1, 1]) {
							p(
								u + 0.222 * sign,
								t + upper * 0.5,
								0.553,
								0.067,
								upper,
								0.089,
								accent,
							);
							p(
								u + 0.282 * sign,
								t + 0.4,
								0.428,
								0.068,
								0.817,
								0.048,
								0xffdb9e,
								lamp,
							);
						}
						if (r || g)
							p(
								u,
								H + 0.41,
								0.13,
								0.73,
								1.416,
								0.891,
								r ? 0x3c3935 : accent,
								alloy,
							);
					}
				}
				if (s || g || style === "28") {
					p(
						w / 2,
						H - 0.42,
						0.264,
						w + 0.861,
						0.233,
						0.926,
						s ? 0xc7b89f : wood,
						timber,
					);
					p(w / 2, H - 0.621, 0.659, w + 0.981, 0.097, 0.159, accent);
					for (let x = 0.67; x < w - 0.192; x += 1.63)
						p(x, H - 0.609, 0.46, 0.123, 0.437, 0.561, wood, timber);
				}
				if (door) {
					const anchor = c + (w - c > c ? 1 : -1) * min(4.386, w * 0.417);
					const caption = {
						riders: "RIDERS",
						ays: "A Y S",
						garden: "GARDEN",
						springs: "SPRINGS",
						ski: "SKI INN",
						28: "28",
						spa: "ГОРЫ",
					}[style];
					if (caption) {
						const out = 1.495,
							U = style === "28" ? 1.628 : 1.132;
						for (let i = 0; i < 2; i++)
							p(anchor, t + 1.247 + i * 4.87, 0.729, 0.158, 0.128, 1.503, iron);
						p(anchor, t + 3.679, out, U, 5.744, 0.146, accent);
						batch(group).sign(
							e,
							y,
							anchor,
							t + 3.679,
							out + 0.079,
							U * 0.952,
							5.653,
							caption,
							r ? "#963622" : g ? "#294239" : s ? "#315562" : "#212e36",
							"#fff0cf",
						);
					}
				}
			}
			if (front) {
				for (const u of [0.165, w - 0.165]) {
					p(u, H * 0.5, 0.082, 0.211, H, 0.251, wood, timber);
					p(u, 0.442, 0.097, 0.39, 0.912, 0.325, 0x766861, masonryLayer);
				}
				if (door && w > 9) {
					for (const s of [-1, 1]) {
						const offset = c + 3.138 * s;
						if (offset < 0.43 || offset > w - 0.43) continue;
						const [x, z] = e.world(offset, 1.119);
						spruce(
							group,
							x,
							height(x, z),
							z,
							2.648 + 0.62 * random(seed + s),
							seed * 0.03,
						);
					}
				}
			}
			for (let k = 1; k <= f; k++) {
				const band = k === 1 || alpine ? 0.225 : 0.143;
				p(
					w * 0.5,
					t * k - 0.052,
					0.014,
					w + 0.12,
					band,
					0.318,
					k === 1 || alpine ? wood : accent,
					timber,
				);
				if (k === 1)
					p(w * 0.5, t * k - 0.176, 0.022, w + 0.17, 0.074, 0.371, 0x332a25);
			}
		} else if (front) {
			const steps = ceil(w / 0.858);
			for (let i = 0; i < steps; i++) {
				const x = ((i + 0.5) * w) / steps;
				const h =
					H +
					lift *
						(1 -
							(abs(longest.local(...e.world(x, 0))[1] - centerV) * 2) / span);
				p(
					x,
					h - 0.243,
					0.348,
					0.125,
					0.188,
					alpine ? 1.273 : 0.83,
					wood,
					timber,
					0.105,
				);
			}
			if (alpine && gable && w > 5) {
				p(
					w * 0.5,
					H + lift * 0.44,
					0.084,
					0.212,
					lift * 0.9,
					0.22,
					wood,
					timber,
				);
				for (const s of [-1, 1])
					p(
						w * 0.5 + s * w * 0.154,
						H + lift * 0.348,
						0.073,
						0.161,
						hypot(w * 0.255, lift * 0.597),
						0.206,
						wood,
						timber,
						0,
						-s * 0.957,
					);
				p(w / 2, H + 0.05, 0.136, w, 0.171, 0.3, wood, timber);
			}
			for (const x of [0.389, w - 0.389]) {
				p(x, H * 0.491, 0.227, 0.083, H * 0.99, 0.099, iron);
				for (let h = 0.71; h < H; h += 2.31)
					p(x, h, 0.225, 0.113, 0.056, 0.156, 0x716962);
				p(x, 0.244, 0.351, 0.087, 0.084, 0.281, iron, alloy, 0.39);
			}
		}
		for (let k = 0; k < f; k++) {
			const base = t * k;
			const top = k === f - 1;
			const finish =
				k === 0
					? alpine || style === "bistro"
						? masonryLayer
						: style === "riders"
							? brick
							: slate
					: (alpine && (top || (home && k > 0))) || (style === "shelter" && top)
						? siding
						: style === "garden" && top
							? cedar
							: render;
			const color =
				k === 0
					? alpine
						? b.id % 2
							? 0x918476
							: 0xa39787
						: 0x877d72
					: finish === render
						? wall
						: wood;
			const openings = [];
			if (!k && door)
				openings.push({
					u: c,
					w: 2.567,
					bottom: -0.035,
					h: 2.894,
					entry: true,
				});
			for (let i = 0; i < n; i++) {
				const x = pitchX * (i + 0.5),
					idx = seed + i * 36 + k * 12.145,
					choice = random(idx);
				const bal =
					k > 0 &&
					w > 4.73 &&
					pitchX > 2.016 &&
					(home
						? !gable || w > 9
						: style === "riders"
							? i % 4 === 1
							: style === "springs"
								? i % 3 === 1 || k === f - 1
								: style === "veranda" || style === "garden"
									? i % 4 !== 0
									: style === "gable"
										? gable
										: style === "loggia"
											? i % 3 !== 1
											: style === "ays" || style === "ski"
												? i % 3 !== 2
												: alpine
													? !gable || j % 2 === 0
													: i % 3 === 1);
				const ww = min(
					pitchX - 0.682,
					pitchX * (!k ? 0.725 : bal ? 0.659 : modern ? 0.58 : 0.508),
				);
				const low = !k ? 0.452 : bal ? 0.241 : 0.868;
				const hh = min(t - low - 0.51, !k ? 2.243 : bal ? 2.224 : 1.596);
				if (
					ww < 0.58 ||
					hh < 0.696 ||
					(!k && door && abs(c - x) < 1.53 + ww / 2)
				)
					continue;
				openings.push({ u: x, w: ww, bottom: low, h: hh, bal, i, choice, idx });
			}
			let from = 0;
			function panel(lo, hi, bot = 0, cap = t) {
				if (hi - lo < 0.004 || cap - bot < 0.006) return;
				p(
					(lo + hi) * 0.5,
					base + (bot + cap) * 0.5,
					-0.096,
					hi - lo + 0.007,
					cap - bot + 0.003,
					0.224,
					color,
					finish,
				);
			}
			for (const o of openings.sort((a, b) => a.u - b.u)) {
				const { u: x, w: ww, bottom: low, h: hh, i, idx, bal, choice } = o;
				const h = base + low + hh * 0.5;
				if (level === 1) {
					panel(from, x - ww * 0.5);
					panel(x - ww * 0.5, x + ww * 0.5, 0, low);
					panel(x - ww * 0.5, x + ww * 0.5, low + hh, t);
					from = x + ww * 0.5;
				}
				if (o.entry) continue;
				const balconyDepth = home ? 1.259 : modern ? 0.884 : 1.063;
				if (level === 1) {
					const retail = !k && !home && (b.style === "hotel" || b.h > 9.75);
					const row = [
						7689047, 7689054, 113147798, 491667273, 7225893,
					].includes(b.id)
						? 2
						: [7689050, 7689062, 7689058, 7689068, 745646429].includes(b.id)
							? 0
							: 1;
					const display = 1 + (row * 3 + ((i + j) % 3) + 0.5) / 9;
					p.window(
						x,
						h,
						-0.124,
						ww - 0.064,
						hh - 0.078,
						retail ? display : random(idx * 1.19),
						retail ? 0.718 : choice < 0.43 ? choice * 0.73 + 0.67 : 0.004,
						random(idx * 2.56),
					);
					for (const s of [-1, 1]) {
						p(x + s * (ww * 0.5 - 0.037), h, -0.073, 0.086, hh, 0.177, soot);
						p(x, h + s * (hh * 0.5 - 0.035), -0.076, ww, 0.082, 0.164, soot);
					}
					p(
						x + (bal ? -0.081 : 0) * ww,
						h,
						-0.067,
						0.071,
						hh,
						0.088,
						modern ? iron : wood,
						timber,
					);
					p(x, base + low - 0.046, 0.057, ww + 0.278, 0.097, 0.346, iron);
					if (!bal && k > 0)
						p(
							x,
							base + low + 0.016,
							0.124,
							ww + 0.145,
							0.057,
							0.215,
							0xd5dce2,
							frost,
						);
					if (bal) {
						const r = balconyDepth;
						p(
							x,
							base - 0.049,
							r * 0.488,
							pitchX - 0.021,
							0.198,
							r + 0.13,
							wood,
							timber,
						);
						p(
							x,
							base + 0.066,
							r * 0.529,
							pitchX - 0.086,
							0.056,
							r - 0.045,
							0xb7b3ae,
							concrete,
						);
						p(
							x,
							base + 0.089,
							r - 0.047,
							pitchX - 0.012,
							0.063,
							0.254,
							0xdce3eb,
							frost,
						);
						p(
							x,
							base + 1.168,
							r,
							pitchX,
							0.092,
							0.142,
							modern ? soot : wood,
							timber,
						);
						p(x, base + 1.235, r, pitchX - 0.08, 0.056, 0.132, 0xd7dde4, frost);
						for (const s of [-1, 1]) {
							const u = x + s * (pitchX * 0.5 - 0.074);
							p(u, base + 0.634, r, 0.102, 1.129, 0.115, wood, timber);
							p(u, base + 1.182, r * 0.5, 0.086, 0.097, r, iron);
						}
					}
				} else {
					const trim = modern ? iron : wood;
					p(x, h + 0.238 * hh, -0.035, ww - 0.033, 0.054, 0.047, trim);
					for (const s of [-1, 1]) {
						p(
							x + s * (ww * 0.5 + 0.041),
							h,
							0.07,
							0.093,
							hh + 0.198,
							0.137,
							trim,
							timber,
						);
						p(x + s * (ww * 0.5 - 0.073), h, -0.05, 0.019, hh, 0.036, 0x191817);
					}
					p(
						x,
						h + hh * 0.5 + 0.078,
						0.069,
						ww + 0.293,
						0.145,
						0.175,
						trim,
						timber,
					);
					if (!k && front && i % 2 === 0 && (!door || abs(c - x) > 2.77)) {
						p.prop(
							"sconce",
							x - ww * 0.5 - 0.228,
							1.937,
							0.088,
							0.83,
							0.89,
							0.87,
						);
					}
					if (bal) {
						const r = balconyDepth;
						p.prop(
							modern ? "ironrail" : "balustrade",
							x,
							base + 0.079,
							r,
							pitchX / 3,
							1,
							1,
						);
						for (const s of [-1, 1]) {
							const u = x + s * pitchX * 0.354;
							p(
								u,
								base - 0.25,
								r * 0.49,
								0.145,
								0.192,
								r * 1.254,
								wood,
								timber,
							);
							if (alpine)
								p(
									u,
									base - 0.511,
									r * 0.296,
									0.109,
									0.125,
									r * 0.903,
									wood,
									timber,
									0.68,
								);
							for (let l = 1; l <= 4; l++)
								p(
									x + s * (pitchX * 0.5 - 0.074),
									base + 0.626,
									(l * r) / 5,
									0.04,
									1.02,
									0.04,
									iron,
								);
						}
					}
					if (modern && (i + 1) % 3 === 0 && k) {
						const u = x + ww * 0.5 + 0.239;
						p(
							u,
							h,
							0.119,
							0.176,
							hh + 0.752,
							0.253,
							accent,
							style === "garden" ? cedar : alloy,
						);
					}
				}
			}
			if (level === 1) panel(from, w);
		}
	}
}
const framed = new T.MeshStandardMaterial({
	map: landscape,
	roughness: 0.74,
	emissiveMap: landscape,
	emissive: 0x777777,
});
export function interior(group, b) {
	const e = b.entry,
		w = e.w,
		d = e.d,
		home = b.style === "lodge" || b.name.startsWith("Шале "),
		y = b.y;
	const cafe = [7689047, 7689054, 113147798, 7225893, 491667273].includes(b.id);
	const shop = [7689050, 7689062, 7689058, 7689068, 745646429].includes(b.id);
	const a = kit(group),
		p = a.side(e, y),
		theme = variants[b.id] ?? styles[b.id] ?? palettes[b.id % 4],
		wood = theme[1];
	const sign = batch(group).sign;
	const slides = [];
	for (const s of [-1, 1]) {
		const panel = new T.Group(),
			lib = kit(panel);
		const b0 = batch(panel);
		b0.block(0, 1.367, 0, 1.199, 2.608, 0.033, 0, 0xa6b3b5, doorGlass);
		b0.finish();
		for (const k of [-1, 1]) {
			lib.add("panel", k * 0.601, 1.379, 0, 0.063, 2.688, 0.093, 0, iron);
			lib.add("panel", 0, 1.382 + k * 1.302, 0, 1.213, 0.085, 0.095, 0, iron);
			lib.add("panel", 0, 1.067 + k * 0.028, 0, 1.159, 0.019, 0.046, 0, ivory);
		}
		lib.add("panel", 0, 0.182, 0, 1.18, 0.159, 0.066, 0, bronze);
		lib.add("pull", -s * 0.449, 0, 0, 1, 1, 1, 0, 0xffffff);
		lib.finish();
		group.add(panel);
		panel.rotation.y = -e.angle;
		slides.push([s, panel]);
	}
	group.userData.slide = (eye) => {
		const [u, v] = e.local(eye.x, eye.z),
			op = 1 - T.MathUtils.smoothstep(hypot(u, v), 1.42, 3.3);
		for (const [s, m] of slides) {
			const [x, z] = e.world(s * (0.629 + 1.243 * op), -0.023);
			m.position.set(x, y, z);
		}
	};
	p(
		0,
		0.01,
		-d * 0.5,
		w,
		0.072,
		d,
		home ? 0xbd956f : 0x9d9385,
		home ? siding : paving,
	);
	p(0, 3.018, -d * 0.5, w, 0.143, d, 0xb6916c, siding);
	p(
		0,
		1.516,
		-d,
		w,
		3.04,
		0.162,
		home ? 0x987b61 : 0x968881,
		home ? siding : slate,
	);
	p(0, 0.057, -0.883, 2.514, 0.02, 1.624, 0x413a33, upholstery);
	for (let j = 0; j < 27; j++)
		p(0, 0.072, -0.13 - j * 0.056, 2.45, 0.01, 0.017, 0x2c2928);
	for (const s of [-1, 1]) {
		p((s * w) / 2, 1.45, -d / 2, 0.176, 3, d, 0xbcae9b, render);
		p(s * (w / 2 - 0.088), 0.152, -d / 2, 0.064, 0.21, d, wood, timber);
		p(s * (w / 2 - 0.088), 2.76, -d / 2, 0.13, 0.36, d, wood, timber);
		p(
			s * (w / 2 - 0.189),
			2.692,
			-d / 2,
			0.084,
			0.071,
			d - 0.165,
			0xffd19a,
			lamp,
		);
		p(
			s * (w * 0.25 + 0.621),
			1.495,
			-0.281,
			w * 0.5 - 1.237,
			3.011,
			0.105,
			0x765033,
			siding,
		);
		for (let j = 1.23; j < d - 0.5; j += 1.987) {
			const x = s * (w / 2 - 1.156);
			p.prop("pendant", x, 2.349, -j);
			if (shop || (s < 0 && cafe)) {
				p(x + s * 0.491, 1.21, -j, 0.415, 2.366, 1.801, wood, timber);
				for (let i = 0; i < 4; i++) {
					const h = 0.27 + i * 0.481;
					p(x + s * 0.352, h, -j, 0.681, 0.061, 1.863, 0xb3956e, timber);
					p(x + s * 0.036, h - 0.037, -j, 0.038, 0.034, 1.709, 0xffd69b, lamp);
					for (let k = 0; k < 8; k++) {
						const z = -j - 0.741 + k * 0.21,
							col = [0xad5a45, 0x9c7844, 0x526663, 0x42464e, ivory][
								(k + i) % 5
							];
						p(x + s * 0.212, h + 0.18, z, 0.135, 0.286, 0.167, col);
						p(x + s * 0.207, h + 0.171, z, 0.151, 0.102, 0.178, ivory);
						p(x + s * 0.212, h + 0.343, z, 0.077, 0.047, 0.077, soot);
					}
				}
			} else if (home && s < 0 && j < 3.3) {
				for (let k = -2; k <= 2; k++) {
					p(x + s * 0.971, 1.498, -j + k * 0.304, 0.17, 0.091, 0.071, bronze);
					p(x + s * 0.916, 1.559, -j + k * 0.304, 0.047, 0.138, 0.048, bronze);
				}
				p.prop(
					"seat",
					x + s * 0.665,
					0.052,
					-j,
					0.833,
					1,
					0.913,
					(-s * PI) / 2,
				);
				if (j > 2.5)
					p.prop(
						"ski",
						x + s * 0.349,
						0.052,
						-j - 0.23,
						1,
						1,
						1,
						(-s * PI) / 2,
					);
			} else {
				p.prop(
					"sofa",
					x + s * 0.537,
					0.052,
					-j,
					0.93,
					0.939,
					0.832,
					(-s * PI) / 2,
				);
				if (!home || j > 2)
					p.prop("cafe", x - s * 0.354, 0.052, -j, 0.858, 1, 0.858);
				p(x + s * 0.987, 1.829, -j, 0.069, 0.921, 1.401, 0x422e20, timber);
				p(x + s * 0.947, 1.829, -j, 0.018, 0.797, 1.281, 0xafa089, slate);
			}
		}
	}
	if (home) {
		p(0, 1.19, -d + 0.117, 1.202, 2.29, 0.114, soot);
		p(0, 1.182, -d + 0.189, 1.077, 2.226, 0.108, wood, cedar);
		for (let j = 0; j < 5; j++)
			p(0, 0.44 + j * 0.413, -d + 0.248, 1.076, 0.023, 0.021, iron);
		p(-0.391, 1.119, -d + 0.304, 0.172, 0.044, 0.09, bronze);
		for (const s of [-1, 1]) {
			p.prop("sconce", s * 0.896, 1.791, -d + 0.142);
			p(s * 1.852, 0.353, -d + 0.544, 1.516, 0.527, 0.844, wood, timber);
			p(s * 1.852, 0.68, -d + 0.544, 1.55, 0.171, 0.848, 0xb29e83, upholstery);
			p(s * 1.852, 1.67, -d + 0.147, 1.179, 1.506, 0.118, iron);
			p(s * 1.852, 1.671, -d + 0.215, 1.086, 1.415, 0.037, 0xd6c9af);
			const painting = new T.PlaneGeometry(0.951, 1.276),
				uv = painting.attributes.uv;
			const start = (s < 0 ? 0.127 : 0.638) + (b.id % 5) * 0.017;
			for (let j = 0; j < uv.count; j++)
				uv.setXY(j, start + 0.078 * uv.getX(j), 0.392 + 0.212 * uv.getY(j));
			const print = new T.Mesh(painting, framed);
			print.rotation.y = Math.PI - e.angle;
			const [x, z] = e.world(s * 1.852, -d + 0.239);
			print.position.set(x, y + 1.671, z);
			group.add(print);
		}
		p(
			0,
			0.058,
			-d * 0.56,
			2.881,
			0.019,
			min(2.672, d * 0.45),
			0x7c4439,
			upholstery,
		);
		for (const s of [-1, 1])
			p(1.318 * s, 0.073, -d * 0.56, 0.031, 0.014, min(2.55, d * 0.43), ivory);
	} else {
		const accent = theme[2];
		p(0, 0.586, -d + 1, 3.073, 1.043, 0.812, accent, siding);
		p(0, 1.139, -d + 1, 3.242, 0.118, 0.966, 0x3a3734, slate);
		for (let i = -13; i <= 13; i++)
			p(i * 0.111, 0.567, -d + 1.426, 0.062, 0.932, 0.056, 0xc89a68, timber);
		p(0, 1.031, -d + 1.464, 3.04, 0.027, 0.029, 0xffd597, lamp);
		p(-0.748, 1.427, -d + 1, 0.594, 0.36, 0.054, soot);
		p(-0.748, 1.304, -d + 1, 0.081, 0.29, 0.091, iron);
		for (const s of [-1, 1]) p.prop("pendant", s * 0.87, 2.305, -d + 1);
		const title = shop ? "МАГАЗИН   /   КАССА" : b.name.toUpperCase();
		sign(
			e,
			y,
			0,
			2.075,
			-d + 0.17,
			min(3.425, w * 0.68),
			0.435,
			title,
			"#2b2825",
			"#ffdfaa",
		);
		if (cafe)
			sign(
				e,
				y,
				-2.434,
				1.746,
				-d + 0.214,
				1.277,
				0.453,
				"КОФЕ    •    ЧАЙ",
				"#242728",
			);
	}
	a.finish();
}
