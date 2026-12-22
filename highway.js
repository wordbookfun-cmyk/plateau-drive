import { zones, bay, milling } from "./road-control.js?v=5.1";
import * as T from "/plateau-drive/three/build/three.module.js";
import { rosa } from "/plateau-drive/rosa-data.js?v=5.1";
import { mergeGeometries } from "/plateau-drive/three/examples/jsm/utils/BufferGeometryUtils.js";
import { landscape } from "./highway-terrain.js?v=5.1";
import {
	points,
	length,
	start,
	at,
	position,
	wall,
	spanDepth,
	opening,
	turns,
	contact,
} from "./highway-model.js?v=5.1";

import { asphalt, roadside, surface } from "./alpine.js?v=5.1";
import {plateau} from './plateau.js?v=5.1';
function citySilhouette() {
	const blocks = rosa.buildings.map((b) => {
		const shape = new T.Shape(b.outline.map(([x, z]) => new T.Vector2(x, -z)));
		return new T.ExtrudeGeometry(shape, {
			bevelEnabled: false,
			depth: (b.levels || 4) * 3.3,
		}).rotateX(-Math.PI / 2);
	});
	return new T.Mesh(
		mergeGeometries(blocks),
		new T.MeshLambertMaterial({ color: 0xb4aa9d }),
	);
}

export function highway(parent, bank, assets, preset = "HIGH") {
	const root = new T.Group();
	root.name = "RosaHighway";
	parent.add(root);
	const skyline = citySilhouette();
	skyline.visible = false;
	root.add(skyline);
	let quality =
		{ LOW: 0.46, MEDIUM: 0.72, HIGH: 1, ULTRA: 1.35 }[preset] ?? 1;
	const terrain = landscape(root, bank, assets, quality);
	const district=plateau(root,quality,assets);
	const decorate = roadside();
	const concrete = surface("/plateau-drive/rw-concrete_diff.jpg");
	const pavement = asphalt(),
		paint = new T.MeshLambertMaterial({
			vertexColors: true,
			side: T.DoubleSide,
		});
	const masonry = new T.MeshStandardMaterial({
		map: concrete,
		color: 0xbbc5d0,
		normalMap: surface("/plateau-drive/rw-concrete_nor_gl.jpg"),
		roughness: 0.92,
		side: T.DoubleSide,
	});
	const stripe = new T.MeshStandardMaterial({
		map: surface("powder", 4),
		color: 0xfff9ea,
		roughness: 0.72,
		side: T.DoubleSide,
	});
	const steel = new T.MeshStandardMaterial({
		roughness: 0.63,
		metalness: 0.23,
	});
	const lamp = new T.MeshBasicMaterial({ color: 0xffe3ac });
	const cube = new T.BoxGeometry();
	const bolt = new T.CylinderGeometry(0.025, 0.025, 0.038, 6).rotateX(
		Math.PI / 2,
	);
	const post = new T.CylinderGeometry(0.066, 0.084, 1, 12);

	const chunks = [];
	// Shared reflector faces for both approaches to each hairpin.
	const signCanvas = document.createElement("canvas");
	signCanvas.width = 256;
	signCanvas.height = 256;
	const ctx = signCanvas.getContext("2d");
	ctx.lineJoin = "round";
	ctx.beginPath();
	ctx.moveTo(128, 18);
	ctx.lineTo(237, 222);
	ctx.lineTo(19, 222);
	ctx.closePath();
	ctx.fillStyle = "#fffdf2";
	ctx.fill();
	ctx.strokeStyle = "#c52921";
	ctx.lineWidth = 19;
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(106, 193);
	ctx.lineTo(106, 153);
	ctx.lineTo(149, 120);
	ctx.lineTo(149, 103);
	ctx.strokeStyle = "#1b2025";
	ctx.lineWidth = 20;
	ctx.stroke();
	const warning = new T.CanvasTexture(signCanvas);
	warning.colorSpace = T.SRGBColorSpace;
	const signFace = new T.MeshBasicMaterial({
		map: warning,
		alphaTest: 0.4,
		side: T.DoubleSide,
	});
	const signs = [],
		poles = [];
	for (const [s, angle] of turns) {
		if (Math.abs(angle) < 125) continue;
		for (const dir of [-1, 1]) {
			const p = at(s - dir * 53);
			if (opening(p[0], dir)) continue;
			const face = new T.PlaneGeometry(1.15, 1.15);
			face.scale(Math.sign(angle) * dir, 1, 1);
			face.rotateY(-Math.PI / 2 - p[4] + (dir < 0 ? Math.PI : 0));
			face.translate(...position(p, dir * 4.87, 2.64));
			signs.push(face);
			poles.push(
				new T.BoxGeometry(0.085, 2.68, 0.085).translate(
					...position(p, dir * 4.92, 1.3),
				),
			);
		}
	}
	root.add(
		new T.Mesh(mergeGeometries(signs), signFace),
		new T.Mesh(mergeGeometries(poles), steel),
	);
	function build(rows) {
		const group = new T.Group();
		root.add(group);
		function strips(paths, material) {
			const xyz = [],
				uv = [],
				indices = [],
				colors = [];
			for (const [color, path] of paths) {
				const tint = new T.Color(color);
				let prev = null;
				for (const p of rows) {
					const pair = path(p);
					if (!pair) {
						prev = null;
						continue;
					}
					const n = xyz.length / 3;
					for (const [i, [d, h]] of pair.entries()) {
						xyz.push(...position(p, d, h));
						if (material === masonry) uv.push(i, p[0] / 3.6);
						else if (material === stripe) uv.push(i * 0.035, p[0] / 13);
						else uv.push(i, p[0] / 16);
						colors.push(tint.r, tint.g, tint.b);
					}
					if (prev !== null)
						indices.push(prev, prev + 1, n, n, prev + 1, n + 1);
					prev = n;
				}
			}
			const geo = new T.BufferGeometry();
			geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
			geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
			geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
			geo.setIndex(indices);
			geo.computeVertexNormals();
			const mesh = new T.Mesh(geo, material);mesh.userData.roadSurface=true
			mesh.receiveShadow = true;
			group.add(mesh);
			return mesh;
		}
		const road = strips(
			[
				[
					0xffffff,
					() => [
						[-4, 0],
						[0, 0],
					],
				],
				[
					0xffffff,
					(p) => [
						[0, milling(p[0], 1)],
						[4, milling(p[0], 1)],
					],
				],
			],
			pavement,
		);
		const uv = road.geometry.attributes.uv;
		for (let i = 0; i < uv.count; i++)
			uv.setX(i, (uv.getX(i) + (i >= uv.count / 2 ? 1 : 0)) * 0.5);
		const walls = [];
		const work = (p) => Math.abs(p[0] - zones[0].s) < zones[0].half + 35;
		const lip = (p, d) => [
			[d, 0],
			[d, milling(p[0], 1)],
		];
		strips(
			[
				[0x474440, (p) => lip(p, 0)],
				[0x373737, (p) => lip(p, 4)],
			],
			paint,
		);
		const paths = [];
		const markings = [
			[
				0xe6e2d4,
				(p) =>
					work(p) || Math.abs(p[0] - zones[1].s) < 88
						? null
						: [
								[-0.07, 0.017],
								[0.07, 0.017],
							],
			],
		];
		for (const side of [-1, 1]) {
			const strip = (color, a, h, b, k, test = () => true) =>
				(color === 0xe6e3db ? markings : paths).push([
					color,
					(p) =>
						test(p)
							? [
									[a * side, typeof h === "function" ? h(p) : h],
									[b * side, typeof k === "function" ? k(p) : k],
								]
							: null,
				]);
			strip(0xe6e3db, 3.49, 0.018, 3.62, 0.018, (p) => side < 0 || !work(p));
			strip(
				0x777f89,
				4,
				0,
				4.28,
				-0.06,
				(p) => opening(p[0], side) || p[0] <= start + 32 || p[0] >= length - 14,
			);
			const active = (p) =>
				p[0] > start + 32 && p[0] < length - 14 && !opening(p[0], side);
			strip(
				0x93979a,
				4.28,
				-0.05,
				6.4,
				-0.09,
				(p) => opening(p[0], side) && !(side === 1 && bay(p[0])),
			);
			if (side === 1) {
				const widened = (a, h, b, k) => (p) =>
					bay(p[0])
						? [
								[4.28 + a * bay(p[0]), h],
								[4.28 + b * bay(p[0]), k],
							]
						: null;
				paths.push(
					[0xbbbbba, widened(0, -0.045, 1, 0.005)],
					[0xd8dfe3, widened(1, 0.005, 3.27, 0.04)],
					[0xf0f6ff, widened(3.27, 0.04, 3.7, 0.29)],
					[0xc4d1db, widened(3.7, 0.29, 4, -0.82)],
				);
			}
			strip(
				0x787d81,
				6.4,
				-0.09,
				7,
				-0.77,
				(p) => opening(p[0], side) && !(side === 1 && bay(p[0])),
			);
			strip(0x7b8082, 4.58, 0.06, 4.58, -1.25);
			strip(0x848a8b, 0, -1.24, 4.58, -1.24);
			const cut = (p) => active(p) && wall(p, side);
			walls.push([
				0xa9a49e,
				(p) =>
					cut(p)
						? [
								[side * 5.36, -0.45],
								[side * 6, 3.15],
							]
						: null,
			]);
			strip(0xe2ebef, 6, 3.15, 6.53, 3.15, cut);
			strip(0x747b7f, 6.53, 3.15, 6.53, -0.93, cut);
		}
		strips(paths, paint);
		strips(markings, stripe);
		decorate(group, rows);
		if (rows.some((p) => wall(p, -1) || wall(p, 1))) strips(walls, masonry);
		const sphere = new T.Box3()
			.setFromObject(group)
			.getBoundingSphere(new T.Sphere());
		chunks.push({ bands:group.children.filter(m=>m.userData.strip), group, sphere, from: rows[0][0], to: rows.at(-1)[0] });
	}
	let rows = [at(start)];
	for (const p of points) {
		if (p[0] <= start) continue;
		rows.push(p);
		if (p[0] - rows[0][0] >= 155 || p === points.at(-1)) {
			build(rows);
			rows = [p];
		}
	}
	function detail(chunk) {
		const items = [],
			bulbs = [],
			bolts = [],
			posts = [];
		function box(p, d, h, w, height, depth, color, lit = false, tilt = 0) {
			const o = new T.Object3D();
			o.position.set(...position(p, d, h));
			o.rotation.set(tilt, -p[4], 0, "YXZ");
			o.scale.set(w, height, depth);
			o.updateMatrix();
			(lit ? bulbs : items).push([o.matrix, color]);
		}
		for (let s = Math.ceil(chunk.from / 4) * 4; s < chunk.to; s += 4) {
			if (s < start + 32 || s > length - 14) continue;
			const p = at(s);
			for (const side of [-1, 1]) {
				if (opening(s, side)) continue;
				// Galvanized channel, offset block and hex fasteners
				box(p, side * 4.74, 0.36, 0.15, 1, 0.028, 0x384551);
				for (const x of [4.67, 4.81])
					box(p, side * x, 0.36, 0.018, 1, 0.15, 0x505b65);
				box(p, side * 4.633, 0.69, 0.095, 0.185, 0.135, 0x616668);
				for (const h of [0.602, 0.797]) {
					const obj = new T.Object3D();
					obj.position.set(...position(p, side * 4.499, h));
					obj.rotation.y = -p[4];
					obj.updateMatrix();
					bolts.push([obj.matrix, 0x4d565d]);
				}
				if (s % 12 === 0)
					box(p, side * 4.503, 0.704, 0.155, 0.184, 0.073, 0x404545);

				if (s % 12 === 0)
					box(
						p,
						side * 4.46,
						0.704,
						0.12,
						0.15,
						0.045,
						side === 1 ? 0xff5333 : 0xfffaf0,
					);
				if (wall(p, side)) {
					for (const h of [1.32, 2.58]) {
						const d = 5.36 + ((h + 0.45) * 0.64) / 3.6;
						box(p, side * d, h, 0.089, 0.235, 0.235, 0x41494f);
						box(p, side * (d - 0.048), h, 0.069, 0.093, 0.093, 0x7d7772);
					}
					box(p, side * 5.41, 0.73, 0.15, 0.16, 0.32, 0x484b4f);
				}
			}
			const depth = spanDepth(s);
			if (depth && s % 24 === 0) {
				// The deck underside is at -1.24 m. Embed the pier cap inside it.
				const top = -0.95,
					bottom = -depth - 0.98;
				box(p, 0, (top + bottom) / 2, 2.1, top - bottom, 5.3, 0x939699);
			}
			if (s % 40 === 0 && !opening(s, 1)) {
				const pole = new T.Object3D();
				pole.position.set(...position(p, 4.99, 3.9));
				pole.scale.y = 8;
				pole.updateMatrix();
				posts.push([pole.matrix, 0x68717b]);
				box(p, 4.99, 0.53, 0.23, 0.74, 0.23, 0x515c64);
				box(p, 4.99, 0.915, 0.25, 0.045, 0.25, 0xaab3b9);
				box(p, 2.94, 7.89, 0.57, 0.13, 1.13, 0x41494e);

				box(p, 3.96, 7.86, 0.12, 0.12, 2.19, 0x69757c);
				box(p, 2.94, 7.8, 0.52, 0.14, 1.06, 0xffedcc, true);
			}
			if (Math.abs(p[5]) > 0.03 && s % 12 === 0) {
				const side = -Math.sign(p[5]);
				if (opening(s, side)) continue;
				box(p, side * 4.94, 1.55, 0.09, 1.72, 0.1, 0x595b5b);
				box(p, side * 4.94, 2.13, 0.13, 0.67, 1.27, 0xe84027);
				for (const sign of [-1, 1]) {
					box(
						p,
						side * 4.94,
						2.13 + sign * 0.126,
						0.16,
						0.135,
						0.52,
						0xffffff,
						false,
						-side * sign * 0.58,
					);
				}
			}
		}
		const group = new T.Group();
		for (const [list, mat, geo = cube] of [
			[items, steel],
			[bolts, steel, bolt],
			[posts, steel, post],
			[bulbs, lamp],
		]) {
			if (!list.length) continue;
			const m = new T.InstancedMesh(geo, mat, list.length);
			list.forEach(([matrix, color], i) => {
				m.setMatrixAt(i, matrix);
				m.setColorAt(i, new T.Color(color));
			});
			group.add(m);
		}
		chunk.group.add(group);
		chunk.detail = group;
	}
	return {
		root,
		skyline,
		chunks,
		contact,
		obstacle: terrain.obstacle,
		district,
		setQuality(value) {
			quality=value;
			district.setQuality(value);
		},
		tick(eye,t=performance.now()/1000,night=false,shade=Number(night)) {
			district.tick(eye,t,night,shade);
			terrain.update(eye,quality);
			for (const c of chunks) {
				const d = c.sphere.distanceToPoint(eye);
				const phone=window.ride.economy
    c.group.visible=d<Math.min(2200,1800-1080*shade)
    if(window.ride.compact){
     if(c.group.visible)c.resident=true
     else if(c.resident&&d>Math.max(1100,2000-1080*shade)){
      c.resident=false
      for(const m of c.group.children)if(m.userData.roadSurface||m.userData.strip)m.geometry.dispose()
     }
    }
    if(c.group.visible){
     const far=d>(phone?79:174)
     for(const m of c.bands){
      const s=m.userData.strip
      m.visible=d<(s.cap?(phone?115:240):(phone?395:760))
      if(s.split){
       m.geometry.setDrawRange(far?s.split:0,far?s.short:s.split)
       continue
      }
      const index=far?s.far:s.full
      if(m.geometry.index!==index)m.geometry.setIndex(index)
     }
    }
				if (!c.detail && d < (phone?142:quality * 420)) detail(c);
				if (c.detail && d > (phone?224:quality * 580)) {
					c.group.remove(c.detail);
					for (const m of c.detail.children) m.dispose();
					c.detail = null;
				}
			}
		},
	};
}
