import * as T from "three";
import { position, opening, start, length, at } from "./highway-model.js?v=5.1";

const maps = new Map(), images = new Map();
const imageLoader = new T.ImageLoader();
export function surface(name, repeat = 1) {
	const key = `${name}:${repeat}`;
	if (!maps.has(key)) {
		// Different UV repeats still use one decoded image and GPU allocation.
		const tex = new T.Texture();
		let entry = images.get(name);
		if (!entry) {
			entry = { source: tex.source, waiting: [] };
			images.set(name, entry);
			imageLoader.load(name.startsWith("/") ? name : `/plateau-drive/alpine-${name}.webp`, image => {
				entry.source.data = image;
				for (const variant of entry.waiting) variant.needsUpdate = true;
				entry.waiting.length = 0;
			});
		}
		tex.source = entry.source;
		if (entry.source.data) tex.needsUpdate = true;
		else entry.waiting.push(tex);
		if (!name.endsWith("-n") && !name.includes("nor_gl"))
			tex.colorSpace = T.SRGBColorSpace;
		tex.wrapS = tex.wrapT = T.RepeatWrapping;
		tex.repeat.setScalar(repeat);
		tex.anisotropy = window.ride.compact ? (name==="pave"?4:2) : 8;
		maps.set(key, tex);
	}
	return maps.get(key);
}
export function asphalt() {
	const mat = new T.MeshStandardMaterial({
		map: surface("pave"),
		normalMap: surface("pave-n"),
		normalScale: new T.Vector2(0.47, 0.47),
		roughness: 0.72,
	});
	mat.normalMap.repeat.set(2, 4);
	mat.onBeforeCompile = (s) => {
		s.uniforms.salt = { value: surface("salt") };
		s.uniforms.frost = { value: surface("powder") };
		s.fragmentShader =
			"uniform sampler2D salt,frost;\n" +
			s.fragmentShader
				.replace(
					"#include <map_fragment>",
					`
 vec2 m=(vMapUv-vec2(.5,0.))*vec2(8.,16.);
 vec3 stone=texture2D(map,m*.25).rgb;
 vec3 brine=texture2D(salt,m*.28+vec2(.1,.2)).rgb;
 float patches=texture2D(salt,m*vec2(.082,.036)).r;
 float grit=texture2D(frost,m*.67).r;
 float drift=.08*sin(m.y*.17)+.055*sin(m.y*.47)+.095*(patches-.2);
 float x=abs(m.x+drift);
 float tracks=1.-smoothstep(.085,.35+grit*.22,abs(abs(x-1.79)-.78));
 float shoulder=smoothstep(3.21,4.07,x+patches*.47+grit*.22);
 float center=(1.-smoothstep(.0,.68,x))*.42;
 float wet=tracks*(.68+.3*sin(m.y*.087)+.22*patches);
 float slush=clamp(.17+patches*.61+center+shoulder*.81-.32*tracks,0.,1.);
 vec3 base=mix(stone*vec3(.69,.76,.88),brine*vec3(.73,.83,.94),slush);
 diffuseColor.rgb= mix(base*(1.-.41*wet),grit*vec3(.75,.82,.92),shoulder*.89);
 `,
				)
				.replace(
					"#include <roughnessmap_fragment>",
					"#include <roughnessmap_fragment>\nroughnessFactor=clamp(.71-.17*wet+.16*slush,.535,.94);",
				);
	};
	return mat;
}
export function roadside() {
	const snow = new T.MeshStandardMaterial({
		map: surface("powder"),
		color: 0xd9e1eb,
		normalMap: surface("ice-n"),
		normalScale: new T.Vector2(0.84, 0.84),
		vertexColors: true,
		roughness: 0.97,
	});
	const steel = new T.MeshStandardMaterial({
		vertexColors: true,
		color: 0x888d91,
		metalness: 0.39,
		roughness: 0.43,
		side: T.DoubleSide,
		normalMap: surface("/plateau-drive/rw-concrete_nor_gl.jpg", 2),
		normalScale: new T.Vector2(0.09, 0.09),
	});
	const cap = new T.MeshStandardMaterial({
		map: surface("powder"),
		normalMap: surface("powder-n"),
		roughness: 0.93,
		vertexColors: true,
	});
	// Rolled W section, distances measured from the road centre.
	const beam = [
		[4.59, 0.52, 0.33],
		[4.575, 0.536, 0.57],
		[4.52, 0.565, 0.7],
		[4.505, 0.581, 0.9],
		[4.505, 0.626, 0.78],
		[4.52, 0.641, 0.62],
		[4.58, 0.68, 0.44],
		[4.59, 0.7, 0.33],
		[4.58, 0.72, 0.56],
		[4.52, 0.759, 0.77],
		[4.505, 0.774, 0.91],
		[4.505, 0.819, 0.79],
		[4.52, 0.834, 0.65],
		[4.58, 0.865, 0.66],
		[4.605, 0.87, 0.53],
		[4.622, 0.862, 0.48],
	];
	snow.onBeforeCompile = (s) => {
		s.uniforms.gravel = { value: surface("ice") };
		s.fragmentShader =
			"uniform sampler2D gravel;\n" +
			s.fragmentShader.replace(
				"#include <map_fragment>",
				`#include <map_fragment>
 vec3 dirt=texture2D(gravel,vMapUv*1.35).rgb;
 diffuseColor.rgb*=mix(vec3(.77),vec3(1.09),smoothstep(.025,.43,dirt.r));`,
			);
	};
	steel.onBeforeCompile = (s) => {
		s.fragmentShader = s.fragmentShader.replace(
			"#include <color_fragment>",
			`#include <color_fragment>
 float seam=abs(fract((vNormalMapUv.y/1.1 + .21)/4.)-.5);
 float patina=texture2D(normalMap,vNormalMapUv*.54).r;
 diffuseColor.rgb*=(.73+.43*patina)*(.62+.38*smoothstep(.0,.004,seam));`,
		);
	};
	return function decorate(group, rows) {
		const first = rows[0][0],
			last = rows.at(-1)[0];
		function sweep(material, profile, step) {
   if(window.ride.compact)step*=material===steel?1.28:1.52
   const coarse=[]
   function span(a,b,len,side){
    const picks=material===steel?[0,3,8,11,15]:material===snow?[0,2,6,10,13]:[0,2,4]
    for(let j=1;j<picks.length;j++){
     const lo=picks[j-1],hi=picks[j]
     if(hi>=len)throw Error("Road profile changed")
     if(side===1)coarse.push(a+lo,a+hi,b+lo,b+lo,a+hi,b+hi)
     else coarse.push(a+hi,a+lo,b+lo,a+hi,b+lo,b+hi)
    }
   }
			const xyz = [],
				uv = [],
				rgb = [],
				idx = [];
			for (const side of [-1, 1]) {
				let prev = null, anchor=null, width=0;
				const count = Math.ceil((last - first) / step);
				for (let i = 0; i <= count; i++) {
					const s = first + ((last - first) * i) / count,
						p = at(s);
					if (s <= start + 32 || s >= length - 14 || opening(s, side)) {
						if(anchor!==prev)span(anchor,prev,width,side)
      anchor=prev=null
      continue;
					}
					const section = profile(s, side, p[2]),
						n = xyz.length / 3;
					for (let j = 0; j < section.length; j++) {
						const [d, h, t] = section[j];
						xyz.push(...position(p, d * side, h));
						uv.push(material === steel ? j * 0.035 : d * 0.55, s * 0.55);
						rgb.push(0.82 * t, 0.92 * t, t);
						if (prev !== null && j) {
							const a = prev + j,
								b = n + j;
							if (side === 1) idx.push(a - 1, a, b - 1, b - 1, a, b);
							else idx.push(a, a - 1, b - 1, a, b - 1, b);
						}
					}
					width=section.length
     if(anchor===null)anchor=n
     if((n-anchor)/width>=Math.max(2,Math.floor(3.5/step))){
      span(anchor,n,width,side);anchor=n
     }
     prev=n
    }
    if(anchor!==prev)span(anchor,prev,width,side)
			}
			if (!idx.length) return;
			const g = new T.BufferGeometry();
			for (const [k, v, w] of [
				["position", xyz, 3],
				["color", rgb, 3],
				["uv", uv, 2],
			])
				g.setAttribute(k, new T.Float32BufferAttribute(v, w));
			g.setIndex(idx);
			g.computeVertexNormals();
			const mesh = new T.Mesh(g, material);
			const strip=mesh.userData.strip={full:g.index,far:new T.Uint16BufferAttribute(coarse,1),cap:material===cap}
   if(window.ride.compact){
    // A single GPU allocation for the near and far index ranges. Both
    // versions are removed together when their chunk leaves the cache.
    const a=strip.full.array,b=strip.far.array
    const packed=new a.constructor(a.length+b.length)
    packed.set(a);packed.set(b,a.length)
    g.setIndex(new T.BufferAttribute(packed,1))
    g.setDrawRange(0,a.length)
    strip.split=a.length;strip.short=b.length
    strip.full=strip.far=null
    const color=g.attributes.color.array
    // Snow highlights legitimately exceed 1.0 in linear colour space.
    const half=new Uint16Array(color.length)
    for(let i=0;i<half.length;i++)half[i]=T.DataUtils.toHalfFloat(color[i])
    g.setAttribute('color',new T.Float16BufferAttribute(half,3))
   }
   mesh.receiveShadow = true;
			group.add(mesh);
		}
		sweep(steel, () => beam, 1.3);
		sweep(
			cap,
			(s, side) => {
				const h =
					0.886 + 0.016 * Math.sin(s * 3 + side) + 0.011 * Math.cos(s * 1.3);
				return [
					[4.523, 0.83, 0.75],
					[4.54, h - 0.018, 1],
					[4.59, h, 1.16],
					[4.64, h - 0.012, 1],
					[4.656, 0.854, 0.7],
				];
			},
			0.57,
		);
		sweep(
			snow,
			(s, side, y) => {
				const q = s + side * 196.3;
				const wave =
					Math.sin(q * 0.41) +
					0.55 * Math.cos(q * 1.16) +
					0.31 * Math.sin(q * 2.85);
				const H =
					0.39 +
					Math.min(0.43, y * 0.00063) +
					0.166 * wave +
					0.105 * Math.sin(q * 0.066);
				const peak = 5.19 + 0.13 * Math.sin(0.63 * q);
				const toe = 4.18 + 0.073 * wave + 0.038 * Math.cos(q * 4.55);
				const r = [
					[4, -0.003, 0.24],
					[toe, -0.042, 0.42],
				];
				for (let j = 1; j <= 9; j++) {
					const t = j / 9;
					const h =
						-0.042 +
						(Math.max(0.15, H) + 0.042) * (1 - Math.cos(t * Math.PI)) * 0.5;
					const crag =
						Math.sin(4.2 * q + j * 0.84) * 0.034 +
						0.025 * Math.cos(q * 1.93 - j * 1.51);
					r.push([
						toe + (peak - toe) * t,
						h + crag * (0.46 + t),
						0.37 + 0.59 * t + crag * 1.9,
					]);
				}
				return [
					...r,
					[5.59, H * 0.87, 0.96],
					[5.87, H * 0.48, 0.86],
					[6.55, -1.23, 0.64],
				];
			},
			0.39,
		);
	};
}

// Each spray bends down under the load, then curls up at its tip.
export function crowns() {
	const pos = [],
		uv = [],
		tint = [],
		index = [];
	let seed = 365;
	function rand() {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296;
	}
	for (let i = 0; i < 24; i++) {
		const y = 0.18 + i * 0.035;
		for (let k = 0; k < 8; k++) {
			const angle = k * 0.7854 + i * 2.42 + rand() * 0.41,
				c = Math.cos(angle),
				s = Math.sin(angle);
			const radius = (0.032 + 0.238 * (1 - y)) * (0.76 + rand() * 0.52);
			const shade = (0.53 + 0.46 * rand()) * (0.78 + y * 0.36);
			const base = pos.length / 3;
			for (let j = 0; j <= 3; j++)
				for (let a = 0; a < 3; a++) {
					const f = j / 3,
						l = (a - 1) * radius * 0.45,
						d = f * radius;
					pos.push(
						c * d - s * l,
						y -
							radius * (0.39 * Math.sin(f * 2.2) + 0.18 * Math.abs(a - 1)) +
							0.083 * f * y ** 6,
						s * d + c * l,
					);
					uv.push(a / 2, f);
					const b = shade * (0.51 + 0.64 * f);
					tint.push(b, b, b);
					if (j && a) {
						const n = base + j * 3 + a;
						index.push(n - 4, n - 1, n - 3, n - 3, n - 1, n);
					}
				}
		}
	}
	const g = new T.BufferGeometry();
	for (const [k, v, w] of [
		["position", pos, 3],
		["color", tint, 3],
		["uv", uv, 2],
	])
		g.setAttribute(k, new T.Float32BufferAttribute(v, w));
	g.setIndex(index);
	g.computeVertexNormals();
	const branches = new T.MeshLambertMaterial({
		map: surface("spray"),
		alphaTest: 0.32,
		side: T.DoubleSide,
		vertexColors: true,
	});
	const trunk = new T.CylinderGeometry(0.003, 0.019, 1.08, 9).translate(
		0,
		0.45,
		0,
	);
	const bark = new T.MeshLambertMaterial({
		map: surface("bark", 3),
		color: 0x938a82,
	});
	return [
		[g, branches],
		[trunk, bark],
	];
}

// Bare winter crown. Top-facing facets carry hoarfrost.
export function winterCrown() {
	const xyz = [],
		rgb = [],
		idx = [];
	let seed = 931;
	function random() {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296;
	}
	function limb(from, to, r1, r2, level) {
		const dir = to.clone().sub(from).normalize();
		const right = new T.Vector3(dir.z, 0, -dir.x).normalize();
		const up = new T.Vector3().crossVectors(right, dir).normalize();
		const n = xyz.length / 3,
			sides = level > 1 ? 4 : 7;
		for (let j = 0; j < sides; j++) {
			const angle = (Math.PI * 2 * j) / sides;
			const normal = up
				.clone()
				.multiplyScalar(Math.cos(angle))
				.addScaledVector(right, Math.sin(angle));
			const b =
				normal.y > 0.23 || level >= 3
					? 0.29 + 0.19 * random()
					: 0.038 + 0.043 * random();
			for (const [p, r] of [
				[from, r1],
				[to, r2],
			]) {
				xyz.push(...p.clone().addScaledVector(normal, r));
				rgb.push(b, b * 0.96, b * 0.93);
			}
			const a = n + j * 2,
				c = n + ((j + 1) % sides) * 2;
			idx.push(a, a + 1, c, c, a + 1, c + 1);
		}
	}
	function fork(base, angle, reach, rise, r, level) {
		const next = base
			.clone()
			.add(
				new T.Vector3(Math.cos(angle) * reach, rise, Math.sin(angle) * reach),
			);
		limb(base, next, r, r * 0.61, level);
		if (level === 3) {
			// Thin, frost-lined lateral shoots along each terminal branch.
			for (let j = 0; j < 7; j++) {
				const startPoint = base.clone().lerp(next, 0.16 + 0.14 * j);
				const bearing = angle + (j % 2 ? 1 : -1) * (0.49 + random());
				const span = 0.012 + 0.038 * random();
				const end = startPoint
					.clone()
					.add(
						new T.Vector3(
							Math.cos(bearing) * span,
							0.018 + 0.058 * random(),
							Math.sin(bearing) * span,
						),
					);
				const n = xyz.length / 3;
				const dx = 0.0035 * Math.sin(bearing),
					dz = -0.0035 * Math.cos(bearing);
				xyz.push(
					startPoint.x + dx,
					startPoint.y,
					startPoint.z + dz,
					startPoint.x - dx,
					startPoint.y,
					startPoint.z - dz,
					...end,
				);
				rgb.push(0.15, 0.16, 0.17, 0.48, 0.56, 0.64, 0.59, 0.65, 0.71);
				idx.push(n, n + 1, n + 2);
			}
			return;
		}
		for (let i = 0; i < 3; i++) {
			const a = angle + (i - 1) * (0.64 + random()) + 0.45 * (random() - 0.5);
			fork(
				next,
				a,
				reach * (0.32 + 0.62 * random()),
				rise * (0.42 + 0.54 * random()),
				r * 0.56,
				level + 1,
			);
		}
	}
	let last = new T.Vector3(0, -0.09, 0);
	for (let i = 0; i < 16; i++) {
		const y = 0.23 + i * 0.046;
		const next = new T.Vector3(0.025 * Math.sin(y * 5), y, 0.042 * y * y);
		limb(last, next, 0.022 - i * 0.00127, 0.022 - (i + 1) * 0.00127, 0);
		fork(
			next,
			i * 2.4,
			0.155 * (1 - y) ** 0.47 * (0.7 + random() * 0.56),
			0.162 * (1 - y) ** 0.44,
			0.009 - i * 0.00039,
			1,
		);
		last = next;
	}
	const g = new T.BufferGeometry();
	g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
	g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	return [
		[g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })],
	];
}
