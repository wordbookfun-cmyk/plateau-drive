import * as T from "three";
import { roads, tunnelY, frame, height, nearestRoad } from "./plateau-model.js?v=6";
import { surface, crowns } from "./alpine.js?v=6";
import { kit, dusk, concrete, alloy, frost } from "./plateau-kit.js?v=6";
const { sin, cos, min, max, PI, hypot } = Math;
const raw = roads.find((r) => r.tunnel).p;
const path = [raw[0]];
// Circular-looking quadratic easements around the OSM survey marks.
// Limit the rounding length so that collision and visible edges stay together.
for (let j = 1; j < raw.length - 1; j++) {
	const p = raw[j],
		a = frame(raw, j - 1),
		b = frame(raw, j),
		r = min(3.7, a.w * 0.23, b.w * 0.23);
	const u = a.world(a.w - r, 0),
		v = b.world(r, 0);
	for (let i = 0; i <= 8; i++) {
		const t = i / 8;
		path.push(
			p.map((k, d) => (1 - t) ** 2 * u[d] + 2 * t * (1 - t) * k + t * t * v[d]),
		);
	}
}
path.push(raw.at(-1));
let distance = 0;
const stations = path.map((p, i) => {
	const a = frame(path, max(0, i - 1)),
		b = frame(path, min(i, path.length - 2));
	if (i) distance += a.w;
	return {
		x: p[0],
		z: p[1],
		d: distance,
		angle: Math.atan2(a.s + b.s, a.c + b.c),
	};
});
function sample(d) {
	const i = stations.findIndex((q, j) => j && q.d >= d);
	const a = stations[i - 1],
		b = stations[i],
		f = (d - a.d) / (b.d - a.d);
	const x = T.MathUtils.lerp(a.x, b.x, f),
		z = T.MathUtils.lerp(a.z, b.z, f),
		angle = T.MathUtils.lerp(a.angle, b.angle, f);
	return {
		x,
		z,
		angle,
		d,
		world: (u, v) => [
			x + cos(angle) * u + sin(angle) * v,
			z + sin(angle) * u - cos(angle) * v,
		],
	};
}
const start = 22.72,
	end = distance - 29.17;
const dim = { value: 0 };
function lining(road = false) {
	const m = new T.MeshStandardMaterial({
		map: surface(road ? "pave" : "/plateau-drive/pt-d5.webp"),
		normalMap: surface(road ? "pave-n" : "/plateau-drive/rw-concrete_nor_gl.jpg"),
		normalScale: new T.Vector2(0.39, 0.39),
		side: T.DoubleSide,
		roughness: 0.73,
		envMapIntensity: 0.08,
	});
	m.customProgramCacheKey = () => (road ? "boreRoad" : "boreLining");
	m.onBeforeCompile = (s) => {
		s.uniforms.dark = dusk;
		s.uniforms.ptAdapt = dim;
		s.vertexShader =
			"varying vec3 station;\nattribute vec3 section;\n" +
			s.vertexShader.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nstation=section;",
			);
		s.fragmentShader =
			"varying vec3 station;uniform float dark,ptAdapt;\n" +
			s.fragmentShader
				.replace(
					"#include <map_fragment>",
					`
   #include <map_fragment>
   float u=station.x,v=abs(station.y),h=station.z;
   float portal=min(u-${start.toFixed(3)},${end.toFixed(3)}-u);
   float depth=smoothstep(-1.8,9.5,portal);
   float interval=abs(mod(u-1.,8.)-4.);
   float falloff=exp(-interval*interval*.135);
   float groove=abs(fract(u/4.)-.5)*4.;
   float wallShade=.67+.33*smoothstep(.0,.65,h);
   float band=smoothstep(.83,.85,h)*(1.-smoothstep(.998,1.014,h));
   float lamps=.032+.044*falloff;
   float track=1.-smoothstep(.01,.61,abs(abs(v-1.8)-.83));
   float dx=max(.003,min(.076,fwidth(station.y)));
   ${
			road
				? `
    float line=1.-smoothstep(.059-dx,.076+dx,v);
    float border=1.-smoothstep(.042-dx,.066+dx,abs(v-3.43));
    float paint=max(line,border);
    diffuseColor.rgb*=.65-.22*track+.09*sin(u*.57);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.73,.64),paint*.88);
    diffuseColor.rgb*=1.-.48*smoothstep(3.54,4.25,v);
    `
				: `
    float seams=1.-smoothstep(.004,.028,groove);
    float rail=1.-smoothstep(.024,.041,abs(h-2.75));
    float tile=1.-smoothstep(.003,.019,abs(fract(h*2.)-.5));
    vec3 finish=mix(vec3(.44,.49,.51),vec3(1.83,1.97,1.99),smoothstep(.58,.61,h));
    finish=mix(finish,vec3(.39,.43,.49),smoothstep(3.3,4.22,h));
    finish=mix(finish,vec3(3.8,1.61,.25),band);
    diffuseColor.rgb*=finish*wallShade*(1.-.39*seams-.22*rail-.18*tile);
    `
		}
   `,
				)
				.replace(
					"#include <roughnessmap_fragment>",
					road
						? "float roughnessFactor=.53-.216*track;"
						: "float roughnessFactor=.57;",
				)
				.replace(
					"#include <opaque_fragment>",
					`
    vec3 wash=vec3(1.,.904,.751)*(.25+.45*falloff);
    wash+=vec3(.113,.153,.184);
    ${
			road
				? `
     float reflected=exp(-pow(abs(v-2.15)*1.64,2.))*(.032+.067*falloff);
     vec3 ray=normalize((vec4(normalize(vViewPosition),0.)*viewMatrix).xyz);
     float grazing=pow(1.-abs(ray.y),4.);
     wash*=.47;
     outgoingLight=mix(outgoingLight,diffuseColor.rgb*wash+vec3(1.,.824,.609)*reflected*grazing*(.52+track)*(.63+.62*normal.x),depth*.88);
     `
				: `
     float spot=1.+1.65*exp(-abs(3.12-h))*falloff;
     outgoingLight=mix(outgoingLight,diffuseColor.rgb*wash*spot,depth*.957);
     `
		}
    outgoingLight*=1.+ptAdapt*.21;
    #include <opaque_fragment>
   `,
				);
	};
	return m;
}
// Each wing follows the tunnel grade. Stop the western left wall short
// of the service road into the fuel station.
function approach(root, details, e, east, forest) {
	const trees = [];
	let state = east ? 123 : 741;
	function random() {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		return state / 4294967296;
	}
	for (const side of [-1, 1]) {
		const length = east ? 8 : side === 1 ? 3 : 7;
		for (let j = 0; j < length; j++) {
			const u = side * 6.74,
				v = 8.02 + 2.39 * j;
			const [x] = e.world(u, v);
			const y = tunnelY(x);
			const put = details.side(e, y);
			const top =
				4.91 - (3.84 * Math.floor(j / 2)) / Math.ceil((length - 1) / 2);
			put(u, top * 0.5 - 0.53, v, 0.719, top + 1.06, 2.37, 0x908e88, concrete);
			put(u, top - 0.015, v, 0.818, 0.17, 2.387, 0x464747, alloy);
			put(u, top + 0.119, v, 0.863, 0.145, 2.394, 0xe6edf3, frost);
			put(side * 6.284, 0.325, v, 0.238, 0.778, 2.396, 0x55595b, concrete);
			put(side * 6.272, 0.737, v, 0.289, 0.098, 2.392, 0xdbdee2, frost);
			for (let h = 1.145; h < top - 0.25; h += 1.06) {
				for (const offset of [-0.76, 0.76]) {
					put(side * 6.368, h, v + offset, 0.06, 0.156, 0.156, 0x444546, alloy);
					put(side * 6.324, h, v + offset, 0.06, 0.066, 0.066, 0x999994, alloy);
				}
			}
			if (j % 2 === 0)
				put(side * 6.151, 0.522, v, 0.028, 0.13, 0.31, 0xffbe62, 11);
		}
		for (let j = 0; j < 7; j++) {
			const [x, z] = e.world(
				side * (14.3 + random() * 2.53),
				1.8 + j * 2.84 + random(),
			);
			const y = height(x, z);
			if (y < tunnelY(x) + 4.1 || nearestRoad(x, z).d < 1.7) continue;
			trees.push([x, y - 0.76, z, 3.12 + random() * 3.39, random() * PI]);
		}
	}
	if (!trees.length) return;
	const tmp = new T.Object3D();
	const geo=new T.Group()
 root.add(geo)
 if(window.ride.compact){
  const mat=new T.MeshLambertMaterial({map:surface('fir'),alphaTest:.28,side:T.DoubleSide})
  const cards=new T.InstancedMesh(new T.PlaneGeometry(),mat,trees.length*2)
  trees.forEach(([x,y,z,h,a],i)=>{
   tmp.position.set(x,y+h*.5,z);tmp.scale.set(.59*h,h,1)
   for(let j=0;j<2;j++){
    tmp.rotation.y=a+j*Math.PI/2;tmp.updateMatrix();cards.setMatrixAt(2*i+j,tmp.matrix)
   }
  })
  root.add(cards);forest.push({x:e.x,z:e.z,geo,cards})
 }
 for (const [shape, material] of crowns()) {
		const conifers = new T.InstancedMesh(shape, material, trees.length);
		trees.forEach(([x, y, z, h, yaw], i) => {
			tmp.position.set(x, y, z);
			tmp.rotation.set(0, yaw, 0);
			tmp.scale.set(0.81 * h, h, 0.81 * h);
			tmp.updateMatrix();
			conifers.setMatrixAt(i, tmp.matrix);
		});
		conifers.castShadow = conifers.receiveShadow = true;
		geo.add(conifers);
	}
}

export function tunnel(root, sign, lightSources) {
	const g = new T.Group();
	g.name = "plateau.bore";
	root.add(g);
	const forest=[];const details = kit(g),
		wall = lining(),
		floor = lining(true);
	const metal = new T.MeshStandardMaterial({
		color: 0x4f5459,
		roughness: 0.56,
		metalness: 0.47,
		side: T.DoubleSide,
	});
	const edge = new T.MeshStandardMaterial({
		color: 0x616263,
		roughness: 0.81,
		side: T.DoubleSide,
	});
	const led = new T.MeshBasicMaterial({ color: 0xf9d79c, side: T.DoubleSide });
	function sweep(profile, mat, lo = start, hi = end) {
		const pos = [],
			idx = [],
			uv = [],
			section = [];
		const seq = [
			lo,
			...stations.filter((a) => a.d > lo && a.d < hi).map((a) => a.d),
			hi,
		];
		let row = 0;
		for (const [i, d] of seq.entries()) {
			const a = sample(d);
			let s = 0;
			for (const [j, [v, h]] of profile.entries()) {
				const [x, z] = a.world(0, v);
				pos.push(x, tunnelY(x) + h, z);
				section.push(d, v, h);
				if (j) s += hypot(v - profile[j - 1][0], h - profile[j - 1][1]);
				uv.push(d * 0.251, s * 0.251);
				if (i && j) {
					const n = row + j,
						b = n - profile.length;
					idx.push(b - 1, n - 1, n, b - 1, n, b);
				}
			}
			row += profile.length;
		}
		const geo = new T.BufferGeometry();
		for (const [key, b, k] of [
			["position", pos, 3],
			["uv", uv, 2],
			["section", section, 3],
		])
			geo.setAttribute(key, new T.Float32BufferAttribute(b, k));
		geo.setIndex(idx);
		geo.computeVertexNormals();
		const mesh = new T.Mesh(geo, mat);
		mesh.receiveShadow = true;
		mesh.name = mat === floor ? "plateau.tunnelFloor" : "plateau.lining";
		g.add(mesh);
	}
	sweep(
		[
			[-4.23, 0],
			[4.23, 0],
		],
		floor,
		0,
		distance,
	);
	sweep(
		[
			[-4.16, -0.38],
			[-4.16, 3.68],
			[-4.09, 3.91],
			[-3.32, 4.88],
			[-3.01, 5.09],
			[-2.67, 5.18],
			[2.67, 5.18],
			[3.01, 5.09],
			[3.32, 4.88],
			[4.09, 3.91],
			[4.16, 3.68],
			[4.16, -0.38],
		],
		wall,
	);
	for (const side of [-1, 1]) {
		const strip = (p, m, l, h) =>
			sweep(
				p.map(([v, y]) => [v * side, y]),
				m,
				l,
				h,
			);
		strip(
			[
				[3.71, -0.08],
				[3.71, 0.134],
				[3.746, 0.169],
				[4.24, 0.169],
			],
			edge,
			0,
			distance,
		);
		strip(
			[
				[3.909, 0.167],
				[3.909, 0.473],
				[3.965, 0.548],
				[4.18, 0.548],
			],
			wall,
			start - 1,
			end + 1,
		);
		strip(
			[
				[3.704, 0.062],
				[3.704, 0.104],
			],
			led,
		);
		strip(
			[
				[3.715, -1.43],
				[3.715, 0],
			],
			wall,
			0,
			distance,
		);
		for (const [u, y, r] of [
			[3.95, 3.48, 0.073],
			[3.97, 3.26, 0.05],
			[2.21, 4.99, 0.053],
			[2.58, 4.99, 0.051],
			[4.001, 0.652, 0.033],
		]) {
			strip(
				Array.from({ length: 9 }, (_, j) => [
					u + cos((j * PI) / 4) * r,
					y + sin((j * PI) / 4) * r,
				]),
				metal,
			);
		}
		strip(
			[
				[2.19, 5.2],
				[2.19, 5.048],
				[2.59, 5.048],
				[2.59, 5.2],
			],
			metal,
		);
		for (let d = 29; d < end - 1; d += 8) {
			const a = sample(d),
				put = details.side(a, tunnelY(a.x));
			put.prop("luminaire", 0, 4.867, 2.39 * side);
			const [x, z] = a.world(0, 2.21 * side);
			lightSources.push([x, tunnelY(x) + 4.518, z, 2]);
			put(0, 3.346, 4 * side, 0.056, 0.397, 0.28, 0x393d44);
			put(0, 0.345, side * 3.894, 0.22, 0.109, 0.058, 0xffcb6d, 11);
			if (((d - 29) / 8) % 6 === 2)
				put.prop(
					"firepoint",
					0,
					1.65,
					4.046 * side,
					1,
					1,
					1,
					side === 1 ? PI : 0,
				);
		}
	}
	for (const [i, d] of [start, end].entries()) {
		const a = sample(d),
			angle = a.angle + (i ? -PI / 2 : PI / 2);
		const e = frame(
			[
				[a.x, a.z],
				[a.x + cos(angle), a.z + sin(angle)],
			],
			0,
		);
		// For the west portal, the front normal points along negative X.
		e.angle += PI;
		e.c = -e.c;
		e.s = -e.s;
		e.world = (u, v) => [a.x + e.c * u + e.s * v, a.z + e.s * u - e.c * v];
		approach(g, details, e, i === 1,forest);
		const y = tunnelY(a.x),
			p = details.side(e, y);
		for (const s of [-1, 1]) {
			p(s * 7.52, 3.18, -0.9, 6.73, 8.76, 2.36, 0x9a9a92, concrete);
			p(s * 4.56, 2.27, 0.361, 0.764, 6.142, 0.32, 0x595d61, alloy);
			p(s * 4.56, 0.755, 0.531, 0.725, 1.56, 0.055, 0xe8dfc4);
			for (let j = 0; j < 3; j++)
				p(
					s * 4.56,
					0.226 + j * 0.483,
					0.575,
					0.794,
					0.232,
					0.03,
					0x28282a,
					alloy,
					0,
					s * 0.341,
				);
			for (let j = 0; j < 5; j++)
				p(s * (5.36 + 1.12 * j), 3.45, 0.312, 0.041, 7.4, 0.251, 0x494746);
			for (let h = 0.6; h < 7; h += 1.47)
				p(s * 7.84, h, 0.322, 5.86, 0.025, 0.168, 0x56585a);
			p(s * 8.01, 7.546, -0.9, 7.72, 0.231, 2.69, 0xd3d9dd, frost);
			p(s * 4.48, 3.123, 0.551, 0.35, 0.395, 0.13, 0x1d252d);
			p(s * 4.48, 3.123, 0.636, 0.187, 0.187, 0.05, 0x63ffb2, 11);
			p(
				s * 3.78,
				4.686,
				-0.15,
				0.42,
				1.598,
				1.253,
				0x525456,
				alloy,
				0,
				s * 0.71,
			);
			p(s * 6.74, 1.948, 2.5, 0.66, 6.98, 8.6, 0x858584, concrete);
			p(s * 6.74, 5.425, 2.5, 0.79, 0.17, 8.73, 0xd4d9e3, frost);
		}
		p(0, 6.334, -0.966, 21.842, 2.53, 2.4, 0x7b8286, concrete);
		p(0, 5.434, 0.243, 9.902, 0.67, 0.646, 0x4f565c);
		p(0, 7.53, -0.582, 22.3, 0.35, 3.6, 0x444c56);
		p(0, 7.77, -0.56, 22.41, 0.18, 3.67, 0xd9e3e9, frost);
		for (let j = -3; j <= 3; j++)
			p(j * 2.88, 8.35, -0.7, 0.09, 1.4, 0.09, 0x393f42);
		for (let j = 0; j < 3; j++)
			p(0, 8 + j * 0.476, -0.7, 20.93, 0.054, 0.056, 0x535659);
		p(0, 6.355, 0.346, 7.326, 0.951, 0.23, 0x222b32);
		sign(
			e,
			y,
			0,
			6.355,
			0.474,
			7.19,
			0.805,
			"ТОННЕЛЬ   № 1     /     РОЗА ХУТОР",
			"#1b3239",
		);
		for (const s of [-1, 1]) {
			p(1.927 * s, 5.387, 0.6, 0.77, 0.524, 0.09, 0x1e2429);
			sign(
				e,
				y,
				s * 1.927,
				5.387,
				0.668,
				0.633,
				0.367,
				s > 0 ? "✕" : "▼",
				"#121c23",
				s > 0 ? "#ef6445" : "#62f0a4",
			);
		}
	}
	details.finish();
 const fittings=g.children.filter(m=>m.name==="pt:luminaire"||m.name==="pt:firepoint"||m.material===metal)
  for(const m of fittings)m.castShadow=false
	return (eye) => {
		const inside=Math.abs(eye.y-tunnelY(eye.x))<13&&Math.abs(eye.z-1179)<62
  const approachView=eye.x<1810||eye.x>2030
  for(const f of forest){
   f.geo.visible=!window.ride.economy||hypot(f.x-eye.x,f.z-eye.z)<54
   f.cards.visible=!f.geo.visible
  }
  const lateral=Math.abs(eye.z-1179)
  for(const m of fittings)m.visible=inside||(approachView&&lateral<(window.ride.economy?24:123))
  g.visible = hypot(eye.x - 1920, eye.z - 1180) < 780;
		dim.value =
			T.MathUtils.smoothstep(min(eye.x - 1794, 2052 - eye.x), 0, 14) *
			(1 - T.MathUtils.smoothstep(Math.abs(eye.y - tunnelY(eye.x)), 4, 8));
	};
}
