import * as T from "three";
import {
	roads,
	parking,
	buildings,
	nearestRoad,
	height,
	inside,
	frame,
	solid,
} from "./plateau-model.js?v=6";
import { surface } from "./alpine.js?v=6";
import { dusk, kit } from "./plateau-kit.js?v=6";
const { min, max, hypot, ceil, sin, cos } = Math;
const ways = roads.filter((r) => !r.tunnel),
	lots = parking.filter((p) => !p.under);
const rows = [...ways, ...lots, ...buildings].map((r) => {
	const x = r.p.map((a) => a[0]),
		z = r.p.map((a) => a[1]);
	return {
		r,
		left: min(...x) - 12,
		right: max(...x) + 12,
		top: min(...z) - 12,
		bottom: max(...z) + 12,
	};
});
export const pools = [];const lightScratch=document.createElement("canvas");
function make(x, z, n, lights) {
	// A continuous coverage field across intersections, evaluated on the exact
	// indexed triangles used by height(). Only broad masks are rasterised.
	const canvas = lights ? lightScratch : document.createElement("canvas");
	canvas.width = canvas.height = n;
	const g = canvas.getContext("2d");
	const k = (n - 4) / 144;
	g.fillStyle = "#000";
	g.fillRect(0, 0, n, n);
	g.setTransform(k, 0, 0, k, 2 - x * k, 2 - z * k);
	g.lineCap = g.lineJoin = "round";
	const list = rows
		.filter(
			(b) => b.right > x && b.left < x + 144 && b.bottom > z && b.top < z + 144,
		)
		.map((o) => o.r);
	const lanes = list.filter((r) => r.car);
	function trace(p) {
		g.beginPath();
		for (const a of p) g.lineTo(...a);
	}
	function stroke(p, w, c) {
		trace(p);
		g.lineWidth = w;
		g.strokeStyle = c;
		g.stroke();
	}
	if (lights) {
		g.globalCompositeOperation = "lighter";
		for (const [u, v, r, amp] of pools) {
			if (u < x - r - 4 || u > x + 148 + r || v < z - r - 4 || v > z + 148 + r)
				continue;
			const grad = g.createRadialGradient(u, v, 0, u, v, r);
			for (const [d, t] of [
				[0, 1],
				[0.29, 0.68],
				[0.63, 0.19],
				[1, 0],
			])
				grad.addColorStop(d, "rgba(255,255,255," + amp * t + ")");
			g.fillStyle = grad;
			g.fillRect(u - r, v - r, r * 2, r * 2);
		}
	} else {
		for (const r of list)
			if (r.k && !r.car) {
				stroke(r.p, r.w, "#0000ca");
				if (r.area) {
					g.fillStyle = "#0000cf";
					g.fill();
				}
			}
		for (const b of list)
			if (b.entry) {
				const e = b.entry;
				stroke([e.world(0, 0), e.world(0, 5)], min(e.w, 3.5), "#0000ff");
			}
		for (const r of lanes) stroke(r.p, r.w + 3.55, "#0000e5");
		for (const r of list)
			if (r.slots) {
				trace(r.p);
				g.fillStyle = "#ff8410";
				g.fill();
			}
		for (let i = 0; i <= 14; i++) {
			const t = 1 - i / 15;
			for (const r of lanes)
				stroke(r.p, r.w * t, "rgb(255," + Math.round(255 * t) + ",0)");
		}
		for (const b of list)
			if (b.style && b.style !== "station") {
				const p = b.p.concat([b.p[0]]);
				for (const [w, a] of [
					[4, 0.14],
					[1.7, 0.22],
					[0.74, 0.35],
				])
					stroke(p, w, "rgba(0,0,60," + a + ")");
			}
	}
	if(lights){
   const rgba=g.getImageData(0,0,n,n).data
   const channel=new Uint8Array(n*n)
   for(let i=0;i<channel.length;i++)channel[i]=rgba[(channel.length-n-(i-i%n)+i%n)*4]
   const field=new T.DataTexture(channel,n,n,T.RedFormat)
   field.minFilter=field.magFilter=T.LinearFilter;field.needsUpdate=true
   return field
  }
  const t = new T.CanvasTexture(canvas);
	t.anisotropy = 4;
	t.offset.setScalar(2 / n);
	t.repeat.setScalar(1 - 4 / n);
	return t;
}
export function groundMaterial(x, z, _powder, quality) {
	const m = new T.MeshStandardMaterial({
		map: make(x, z, window.ride.compact?96:128, false),
		roughness: 0.76,
		side: T.DoubleSide,
		vertexColors: true,
	});
	const light = { value: null };
	m.onBeforeCompile = (s) => {
		Object.assign(s.uniforms, {
			ptIce: { value: surface("ice") },
			ptPowder: { value: surface("powder") },
			ptPave: { value: surface("pave") },
			ptPaveN: { value: surface("pave-n") },
			ptFaults: { value: surface("/plateau-drive/rw-rock_face_nor_gl.jpg") },
			ptRock: { value: surface("/plateau-drive/rw-rock_face_diff.jpg") },
			ptFoot: { value: surface("/plateau-drive/pt-d6.webp") },
			ptNight: dusk,
			ptLight: light,
		});
		s.vertexShader =
			"varying vec3 ptP;\n" +
			s.vertexShader.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nptP=position;",
			);
		s.fragmentShader =
			"varying vec3 ptP;uniform sampler2D ptIce,ptPowder,ptPave,ptPaveN,ptRock,ptFaults,ptFoot,ptLight;uniform float ptNight;\n" +
			s.fragmentShader
				.replace(
					"#include <map_fragment>",
					`
   float floorY=536.36263+(ptP.x-1771.42)*.034;
   float dz=ptP.x<1900.?abs(ptP.z-1193.61-(ptP.x-1794.77)*.173):abs(ptP.z-1164.25);
   if(dz<4.32&&ptP.y<floorY+5.64&&((ptP.x>1786.&&ptP.x<1815.)||(ptP.x>2028.&&ptP.x<2061.)))discard;
   vec2 p=ptP.xz;
   vec3 field=texture2D(map,vMapUv).rgb;
   vec3 a=texture2D(ptPave,p*.26).rgb;
   vec3 ice=texture2D(ptIce,p*.273).rgb;
   float big=texture2D(ptIce,p*.044).r;
   float grit=texture2D(ptPowder,p*.48).r;
   float broadPatch=texture2D(ptPave,p*.066).r;
   float tire=field.g+(big-.36)*.065+.014*sin(p.x*.64+p.y*.32);
   float wet=1.-smoothstep(.013,.158,abs(abs(tire-.548)-.235)+.031*(grit-.45));
   wet*=clamp(.43+big*.81+broadPatch,.1,1.);
   float snowEdge=smoothstep(.823,1.11,field.g+ice.r*.125+(big-.45)*.158);
   float asphalt=smoothstep(.245,.78,field.r);
   float foot=smoothstep(.02,.81,field.b)*(1.-asphalt);
   float detritus=clamp(snowEdge*.76+(.035+.095*big)*(1.-wet),0.,.82);
   vec3 blacktop=mix(a*(.49+.31*big+.24*broadPatch)*(1.-.31*wet),ice,detritus);
   vec3 flakes=texture2D(ptPowder,p*.127).rgb*(.874+grit*.31+.131*big);
   vec3 walk=texture2D(ptFoot,p*.5).rgb*(.78+grit*.38);
   vec3 roadColor=mix(mix(flakes,walk,foot),blacktop,asphalt);
   float ao=mix(1.,.56,step(.18,field.b)*(1.-smoothstep(.235,.76,field.b))*(1.-asphalt));
   vec3 faceN=abs((vec4(normalize(vNormal),0.)*viewMatrix).xyz);
   float cliff=(1.-smoothstep(.465,.835,faceN.y+.245*(big-.39)+.163*(grit-.25)))*(1.-asphalt);
   vec3 rock=vec3(0.),crags=vec3(0.);
   if (cliff>0.) {
    vec2 flow=vec2(ice.r,big)*.051;
    float side=smoothstep(-.34,.34,faceN.x-faceN.z);
    rock=mix(texture2D(ptRock,ptP.xy*.165+flow).rgb,texture2D(ptRock,ptP.zy*.167+flow).rgb,side);
    // Project fracture normals from the actual steep face rather than from the road UVs.
    vec2 X=ptP.xy*.164+flow,Y=ptP.zy*.167+flow;
    vec3 relief=mix(texture2D(ptFaults,X).xyz,texture2D(ptFaults,Y).xyz,side)*2.-1.;
    crags=vec3(relief.x*(1.-side),relief.y,relief.x*side);
    rock=mix(rock,vec3(dot(rock,vec3(.234,.569,.197))),.74)*(.52+.78*grit);
    float dust=smoothstep(.42,.77,faceN.y+relief.y*.47+big*.14);
    rock=mix(rock,flakes*.93,dust);
    // Anchored rockfall mesh on the steep cuts above the two portals.
    vec2 center=ptP.x<1900.?vec2(1794.,1193.45):vec2(2052.,1164.25);
    float extent=(1.-smoothstep(15.,24.,length(ptP.xz-center)))*(1.-smoothstep(.38,.66,faceN.y));
    vec2 grid=vec2(mix(ptP.x,ptP.z,step(.5,side)),ptP.y)*.41;
    vec2 offset=abs(fract(grid+.5)-.5);
    vec2 aa=max(fwidth(grid),vec2(.0001));
    vec2 ropes=(1.-smoothstep(vec2(.003),.007+aa,offset))*min(vec2(1.),.012/aa);
    float bolt=1.-smoothstep(.034,.046+length(aa),max(offset.x,offset.y));
    rock*=1.-extent*(.55*max(ropes.x,ropes.y)+.51*bolt);
    
   }
   diffuseColor.rgb=mix(roadColor*ao,rock*vec3(.71,.784,.835),cliff);
   float lit=texture2D(ptLight,uvLight).r*ptNight;
   `.replace(
						"uvLight",
						"(ptP.xz-tileStart)/vec2(144.,-144.)*0.984375+vec2(.0078125,.9921875)",
					),
				)
				.replace(
					"#include <roughnessmap_fragment>",
					"float roughnessFactor=mix(.9,clamp(.57-.226*wet-.13*big+detritus,.26,.87),asphalt);",
				)
				.replace(
					"#include <normal_fragment_maps>",
					`
    vec3 rockN=texture2D(ptPaveN,p*.26).xyz*2.-1.;
    vec3 perturbed=mat3(viewMatrix)*vec3(rockN.x,0.,rockN.y);
    normal=normalize(normal+mix(perturbed*mix(.13,.56-wet*.35,asphalt),mat3(viewMatrix)*crags*.88,cliff));
    `,
				)
				.replace(
					"#include <opaque_fragment>",
					`
    float angle=1.-abs(dot(normal,normalize(vViewPosition)));
    float sheen=pow(clamp(angle,0.,1.),4.)*(.48+.52*wet);
    outgoingLight+=lit*(diffuseColor.rgb*vec3(1.51,.96,.53)+vec3(.021,.013,.007));
    outgoingLight+=asphalt*sheen*(vec3(.034,.047,.062)*(1.-ptNight)+lit*vec3(.149,.087,.041));
    #include <opaque_fragment>
    `,
				);
		s.uniforms.tileStart = { value: new T.Vector2(x, z) };
		s.fragmentShader = "uniform vec2 tileStart;\n" + s.fragmentShader;
	};
	// Retain the inexpensive overview mask while the high-resolution one is
	// resident. Queue at most one non-urgent upload per simulation frame.
	const overview = m.map;
	m.userData.update = (eye, scale=quality, budget) => {
		if (!light.value) light.value = make(x, z, window.ride.compact?128:256, true);
		const d = hypot(x + 72 - eye.x, z + 72 - eye.z) / max(.76,scale);
		const high = m.map !== overview;
		const n = window.ride.saver&&scale<.8?320:window.ride.touch ? (scale < .8 ? 384 : 512) : scale < .8 ? 512 : window.ride.lean ? 768 : 1024;
		if (d >= (high ? 301 : 252)) {
			if (high) {
				m.map.dispose();m.map.image.width=m.map.image.height=1;
    m.map = overview;
			}
			return;
		}
		if (high && m.map.image.width === n) return;
		if (!budget) promote(n);
		else if (d < budget.distance) {
			budget.distance = d;
			budget.n = n;
			budget.promote = promote;
		}
	};
	function promote(n) {
		if (m.map !== overview){m.map.dispose();m.map.image.width=m.map.image.height=1}
		m.map = make(x, z, n, false);
	}
	return m;
}
// Vector paint follows grid edges and the diagonal of every 3 m DEM cell.
// Offset depth, never world height, so the paint stays on the physical surface.
function drape(a, b, c, d, out) {
	let polys = [[a, b, c, d]];
	for (const project of [(p) => p[0], (p) => p[1], (p) => p[0] + p[1]]) {
		const values = [a, b, c, d].map(project);
		for (
			let k = 3 * ceil(min(...values) / 3);
			k < max(...values) - 1e-6;
			k += 3
		) {
			const next = [];
			for (const row of polys) {
				const l = [],
					r = [];
				for (let j = 0; j < row.length; j++) {
					const p = row[j],
						q = row[(j + 1) % row.length],
						u = project(p) - k,
						v = project(q) - k;
					if (u <= 0) l.push(p);
					if (u >= 0) r.push(p);
					if (u * v < 0) {
						const s = u / (u - v),
							t = [p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])];
						l.push(t);
						r.push(t);
					}
				}
				if (l.length > 2) next.push(l);
				if (r.length > 2) next.push(r);
			}
			polys = next;
		}
	}
	for (const row of polys)
		for (let j = 2; j < row.length; j++)
			for (const [x, z] of [row[0], row[j - 1], row[j]])
				out.push(x, height(x, z), z);
}
function ribbon(pts, index, t, v) {
	const e = pts[index],
		p = pts[max(0, index - 1)],
		n = pts[min(index + 1, pts.length - 1)];
	const m = (a, b) => 1 / max(0.91, 1 + a.c * b.c + a.s * b.s);
	const start = m(p, e) * (1 - t),
		end = m(e, n) * t;
	return [
		e.x + e.c * t * e.w + v * ((p.s + e.s) * start + (n.s + e.s) * end),
		e.z + e.s * t * e.w - v * ((p.c + e.c) * start + (n.c + e.c) * end),
	];
}
export function curbs(parent) {
	const districts = new Map();
	function group(x, z) {
		const id = Math.floor(x / 96) * 100 + Math.floor(z / 96);
		if (!districts.has(id)) {
			const node = new T.Group();
			parent.add(node);
			districts.set(id, {
				node,
				paint: [],
				kerb: [],
				bank: [],
				fixture: kit(node),
			});
		}
		return districts.get(id);
	}
	const points = ways.filter((r) => r.car).flatMap((r) => [r.p[0], r.p.at(-1)]);
	for (const r of ways) {
		if (!r.car || r.w < 5 || r.area) continue;
		const pts = r.p
			.slice(1)
			.map((_, j) => frame(r.p, j))
			.filter((e) => e.w > 0.01);
		let length = 0,
			lastDrain = 0;
		for (const [j, e] of pts.entries()) {
			const here = (t, v) => ribbon(pts, j, t / e.w, v);
			const count = ceil(e.w / 0.76);
			const section = group(e.x, e.z);
			for (
				let start = Math.floor(length / 7) * 7;
				start < length + e.w;
				start += 7
			) {
				const a = max(0, start - length),
					b = min(e.w, start + 2.74 - length);
				if (a >= b) continue;
				const [x, z] = here((a + b) * 0.5, 0);
				if (points.some(([u, v]) => hypot(x - u, z - v) < 4.9)) continue;
				drape(
					here(a, -0.075),
					here(a, 0.075),
					here(b, 0.075),
					here(b, -0.075),
					section.paint,
				);
			}
			for (const s of [-1, 1]) {
				const v = r.w * 0.5;
				let last = null;
				for (let i = 0; i <= count; i++) {
					const t = (e.w * i) / count,
						[x, z] = here(t, s * (v + 0.32));
					const d = nearestRoad(x, z, "all").d;
					const gap =
						d < 0.04 ||
						solid(x, z, 0.18) ||
						lots.some((p) => inside(p.p, x, z)) ||
						buildings.some(
							(b) => b.open && hypot(b.entry.x - x, b.entry.z - z) < 2.3,
						);
					const curb = gap ? 0.013 : 0.131;
					const deep = gap
						? 0
						: max(
								0,
								0.21 +
									0.155 * sin(x * 0.38 + z * 0.25) +
									0.16 * sin(x * 0.69 - z * 0.19) +
									0.063 * cos(9 * x + z),
							);
					const strip = (u, h) => {
						const [a, b] = here(t, (v + u) * s);
						return [a, height(a, b) + h, b];
					};
					const now = [
						[
							strip(0.047, -0.089),
							strip(0.047, curb * 0.81),
							strip(0.083, curb),
							strip(0.278, curb),
							strip(0.303, curb * 0.86),
							strip(0.303, -0.05),
						],
						[
							strip(1.33, -0.075),
							strip(1.63, deep * 0.67 - 0.04),
							strip(1.87, deep * 1.058 - 0.032),
							strip(2.2, deep * 0.88 - 0.03),
							strip(2.72, -0.088),
						],
					];
					if (last)
						for (let k = 0; k < 2; k++) {
							const out = k ? section.bank : section.kerb;
							for (let a = 1; a < now[k].length; a++)
								out.push(
									...last[k][a - 1],
									...now[k][a - 1],
									...now[k][a],
									...last[k][a - 1],
									...now[k][a],
									...last[k][a],
								);
						}
					if (!gap && length + t > lastDrain + 27 && t > 1 && t < e.w - 1) {
						const [u, w] = here(t, (v - 0.235) * s),
							y = height(u, w);
						const slope = Math.atan2(
							height(...here(t + 0.5, (v - 0.235) * s)) -
								height(...here(t - 0.5, (v - 0.235) * s)),
							1,
						);
						section.fixture.add(
							"drain",
							u,
							y - 0.015,
							w,
							1,
							1,
							1,
							e.angle,
							0xffffff,
							10,
							0,
							slope,
						);
						lastDrain = length + t;
					}
					last = now;
				}
			}
			length += e.w;
		}
	}
	for (const lot of lots)
		for (const [x, z, ang] of lot.slots) {
			const p = (u, v) => [
					x + cos(ang) * u - sin(ang) * v,
					z + sin(ang) * u + cos(ang) * v,
				],
				arr = group(x, z).paint;
			for (const s of [-1, 1])
				drape(
					p(-2.55, s * 1.38),
					p(-2.55, s * 1.49),
					p(2.55, s * 1.49),
					p(2.55, s * 1.38),
					arr,
				);
			drape(p(2.5, -1.38), p(2.5, 1.38), p(2.61, 1.38), p(2.61, -1.38), arr);
		}
	const paint = new T.MeshStandardMaterial({
		color: 0xd0cbbb,
		roughness: 0.75,
		polygonOffset: true,
		polygonOffsetFactor: -1.7,
		polygonOffsetUnits: -2,
		side: T.DoubleSide,
	});
	const kerb = new T.MeshStandardMaterial({
		color: 0xb6b6b0,
		map: surface("/plateau-drive/pt-d0.webp"),
		roughness: 0.87,
		side: T.DoubleSide,
	});
	const bank = new T.MeshStandardMaterial({
		color: 0xc7d3e4,
		map: surface("powder"),
		roughness: 0.94,
		side: T.DoubleSide,
	});
	for (const g of districts.values()) {
		g.fixture.finish();g.fixture=null;
		for (const [verts, mat] of [
			[g.paint, paint],
			[g.kerb, kerb],
			[g.bank, bank],
		]) {
			if (!verts.length) continue;
			const geo = new T.BufferGeometry(),
				uv = [];
			for (let i = 0; i < verts.length; i += 3)
				uv.push(verts[i] * 0.57 + verts[i + 1] * 0.39, verts[i + 2] * 0.57);
			geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
			geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
			geo.computeVertexNormals();
			const mesh = new T.Mesh(geo, mat);
			mesh.receiveShadow = true;
			mesh.castShadow = mat !== paint;
			g.node.add(mesh);verts.length=0;
		}
	}
	return (eye) => {
		for (const [key, g] of districts)
			g.node.visible =
				hypot(
					eye.x - (Math.floor(key / 100) + 0.5) * 96,
					eye.z - ((key % 100) + 0.5) * 96,
				) < (window.ride.economy?(window.ride.reduced?130:174):335);
	};
}
