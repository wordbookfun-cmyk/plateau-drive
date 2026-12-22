import * as T from "/plateau-drive/three/build/three.module.js";

// A tileable field: coarse clumps, fine grains, vertical runoff and normal detail.
let field;
function noiseMap() {
	if (field) return field;
	const n = 512,
		data = new Uint8Array(n * n * 4);
	let seed = 7821;
	const random = () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296;
	};
	const grid = Float32Array.from({ length: n * n }, random);
	function noise(x, y, k) {
		const a = Math.floor((x * k) / n),
			b = Math.floor((y * k) / n);
		const u = (x * k) / n - a,
			v = (y * k) / n - b;
		const at = (i, j) => grid[((b + j) % k) * n + ((a + i) % k)];
		return (
			(at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) +
			(at(0, 1) * (1 - u) + at(1, 1) * u) * v
		);
	}
	for (let y = 0; y < n; y++)
		for (let x = 0; x < n; x++) {
			const i = (y * n + x) * 4;
			data[i] =
				noise(x, y, 8) * 84 +
				noise(x, y, 32) * 81 +
				noise(x, y, 128) * 59 +
				random() * 31;
			data[i + 1] = random() * 255;
			data[i + 2] = noise(x, y / 12, 256) * 180 + noise(x, y / 7, 64) * 75;
			data[i + 3] = random() * 255;
		}
	field = new T.DataTexture(data, n, n);
	field.wrapS = field.wrapT = T.RepeatWrapping;
	field.generateMipmaps = true;
	field.minFilter = T.LinearMipMapLinearFilter;
	field.magFilter = T.LinearFilter;
	field.needsUpdate = true;
	return field;
}
const coat = `
vec3 p=wPosition;
float dy=p.y;
float wheel=wShape.w;
float flank=abs(p.z);
float dx=min(abs(p.x-wShape.x),abs(p.x-wShape.y));
float radius=wShape.z;
float edge=length(vec2(dx,p.y-radius))-radius;
float endPanel=smoothstep(wSize.x-.35,wSize.x-.07,abs(p.x));
float sill=1.-smoothstep(.20,.77,p.y);
float outside=max(endPanel,smoothstep(wSize.y*.71,wSize.y+.04,flank));
float top=wWet.z*smoothstep(.72,.96,wUp)*smoothstep(.52,.9,p.y);
float trailing=max(wShape.x-p.x,wShape.y-p.x);
if(p.x<wShape.y+.22)trailing=wShape.y-p.x;
float behind=smoothstep(.1,.35,trailing)*(1.-smoothstep(.37,1.52,trailing));
float arch=(1.-smoothstep(.018,.135,abs(edge)))*outside;
float wash=max(sill*(.64+.5*behind),arch*.94);
wash=max(wash,endPanel*(p.x<0.?.88:.47)*(1.-smoothstep(.36,1.03,p.y)))*outside;
vec2 uv=vec2(p.x+p.z*.67,p.y+p.z*.26);
if(wheel>.5){
 float r=length(p.xy)/radius;
 float grooves=smoothstep(.89,1.,r)*(.65+.35*cos(205.*p.z));
 wash=.235+.43*(1.-smoothstep(.024,.096,abs(r-.63)))+.19*grooves;
 uv=p.xy+p.z*vec2(.47,.81);
 if(r>.90)uv=vec2(atan(p.x,p.y)*.32,p.z);
 top=0.;
}
float snow=wheel>.5?wSnow.y:max(wSnow.x,arch*wSnow.z);
float grime=wSnow.w;
float salt=wWet.x;
float wet=wWet.y;
vec3 grit=vec3(.5);
float mud=wash*grime*.5;
float powder=(wash*snow+top)*.67;
float residue=wash*salt*.24;
if(wWet.w<100.){
 vec4 a=texture2D(wMap,uv*.75+wSize.zz);
 float grain=a.g;
 float drip=a.b;
 float clump=a.r;
 if(wWet.w<50.){
  vec4 f=texture2D(wMap,uv*2.91);
  clump=.74*clump+.26*f.r;
  grain=.6*grain+.4*f.g;
 }
 grit=vec3(a.g,a.a,clump);
 float film=clamp(wash*(.47+clump+.72*max(0.,drip-.48)),0.,1.);
 float dots=smoothstep(.66,.84,grain+.2*clump);
 float runs=smoothstep(.64,.83,drip);
 mud=grime*min(1.,film*(.49+.52*dots+.26*runs)+dots*wash*.26);
 residue=salt*film*(.18+.38*runs+.45*(1.-smoothstep(.01,.064,abs(clump-.51))));
 float deposits=snow*wash+top;
 powder=smoothstep(.70,1.12,clump*.82+grain*.26+deposits*.68)*min(1.,deposits*3.4);
 wet*=min(1.,film*(.58+.71*runs+.4*clump));
}else wet*=wash;
float coating=clamp(mud+residue+powder,0.,1.);
diffuseColor.rgb*=1.-.22*wet;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.103,.073)*(.68+grit.z*.65),mud);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.431,.38),residue);
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.79,.85,.91),vec3(.32,.28,.23),grime*.68),powder);
roughnessFactor=mix(mix(roughnessFactor,.15,wet),.84,coating);
metalnessFactor*=1.-coating;
normal=normalize(normal+(grit-.5)*(.13*mud+.33*powder));
`;
export function winterFinish(root, shell, pivots, c, length) {
	root.updateMatrixWorld(true);
	const snow = { value: new T.Vector4() },
		wet = { value: new T.Vector4() };
	const [front, rear, radius, track] = c.axles;
	function apply(o, index) {
		if (!o.isMesh || !o.visible || !o.material.isMeshStandardMaterial) return;
		const src = o.material;
		if (
			["glass", "lamp", "lens"].includes(src.userData.role) ||
			/interior|seat|orange_plastic|tail_light|headlight|fog_light|emblem|^plate$/i.test(
				src.name,
			)
		)
			return;
		const m = src.clone();
		o.material = m;
		const mat = o.matrixWorld.clone();
		if (index >= 0)
			mat.premultiply(
				new T.Matrix4().makeTranslation(
					...pivots[index].position.clone().negate().toArray(),
				),
			);
		m.customProgramCacheKey = () => "winter3";
		m.onBeforeCompile = (shader) => {
			Object.assign(shader.uniforms, {
				wMap: { value: noiseMap() },
				wLocal: { value: mat },
				wNormal: { value: new T.Matrix3().getNormalMatrix(mat) },
				wSnow: snow,
				wWet: wet,
				wShape: {
					value: new T.Vector4(front, rear, radius, index >= 0 ? 1 : 0),
				},
				wSize: { value: new T.Vector3(length, track, front * 2.7) },
			});
			const vary = "varying vec3 wPosition; varying float wUp;\n";
			shader.vertexShader =
				vary +
				"uniform mat4 wLocal; uniform mat3 wNormal;\n" +
				shader.vertexShader.replace(
					"#include <begin_vertex>",
					"#include <begin_vertex>\nwPosition=(wLocal*vec4(position,1.)).xyz;wUp=normalize(wNormal*normal).y;",
				);
			shader.fragmentShader =
				vary +
				"uniform sampler2D wMap;uniform vec4 wSnow,wWet,wShape;uniform vec3 wSize;\n" +
				shader.fragmentShader.replace(
					"#include <normal_fragment_maps>",
					"#include <normal_fragment_maps>\n" + coat,
				);
		};
	}
	shell.traverse((o) => apply(o, -1));
	pivots.forEach((p, i) => {
		p.traverse((o) => apply(o, i));
	});
	const crust = new T.IcosahedronGeometry(1, 3);
	const vertex = crust.attributes.position,
		tone = [];
	for (let i = 0; i < vertex.count; i++) {
		const x = vertex.getX(i),
			y = vertex.getY(i),
			z = vertex.getZ(i);
		const f =
			0.82 +
			0.19 * Math.sin(x * 9 + y * 7) * Math.cos(z * 11 - y * 6) +
			0.13 * Math.sin(y * 23 + x * 17 + z * 15);
		vertex.setXYZ(i, x * f, y * f, z * f);
		const l = 0.48 + 0.31 * f + 0.12 * y;
		tone.push(l, l * 0.985, l * 0.95);
	}
	crust.computeVertexNormals();
	crust.setAttribute("color", new T.Float32BufferAttribute(tone, 3));
	const pieces = new T.InstancedMesh(
		crust,
		new T.MeshStandardMaterial({
			color: 0xaaa398,
			vertexColors: true,
			roughness: 0.94,
			bumpMap: noiseMap(),
			bumpScale: 0.004,
		}),
		4 * 32,
	);
	pieces.frustumCulled = false;
	pieces.receiveShadow = true;
	root.add(pieces);
	const tmp = new T.Object3D();
	return (state, distance, inside) => {
		const s = state;
		if (!s) return;
		snow.value.set(
			s.snowAccumulation,
			s.wheelSnow,
			s.archSnow,
			s.dirtAccumulation,
		);
		wet.value.set(s.saltResidue, s.wetness, s.roofSnow, distance);
		pieces.visible = !inside && distance < 20 && s.archSnow > 0.06;
		if (!pieces.visible) return;
		pieces.material.color
			.set(0xdbe1e3)
			.lerp(new T.Color(0x766758), s.dirtAccumulation * 0.8);
		let n = 0;
		for (const x of [front, rear])
			for (const sign of [-1, 1])
				for (let j = 0; j < 32; j++) {
					const seed = Math.sin(j * 34.1 + x * 39 + sign) * 0.5 + 0.5;
					const size =
						Math.min(1, Math.max(0, s.archSnow * 1.3 - seed * 0.82)) *
						(0.54 + 0.46 * Math.cos(j * 0.48) ** 2);
					if (size < 0.05) continue;
					const a = (j / 31) * 3.68 - 0.28;
					const r = radius + 0.025 + seed * 0.014;
					tmp.position.set(
						x + r * Math.cos(a),
						radius + r * Math.sin(a),
						sign * (track + 0.065 + seed * 0.023),
					);
					tmp.rotation.set(seed * 0.41, seed * 0.27, a);
					tmp.scale.set(
						0.029 * size,
						(0.073 + 0.052 * seed) * size,
						0.068 * size,
					);
					tmp.updateMatrix();
					pieces.setMatrixAt(n++, tmp.matrix);
				}
		pieces.count = n;
		pieces.instanceMatrix.needsUpdate = true;
	};
}
