import {
	region,
	solid,
	nearestRoad,
	inside,
	parking,
	post,
} from "./plateau-model.js?v=6";
import { mountainHaze } from "./plateau-kit.js?v=6";
import { groundMaterial } from "./plateau-ground.js?v=6";
import { surface, crowns, winterCrown } from "./alpine.js?v=6";
import * as T from "/plateau-drive/three/build/three.module.js";
import {
	points,
	nearest,
	lotAt,
	ground,
	relief,
	start,
} from "./highway-model.js?v=6";

export function landscape(root, bank, { twigs, card }, quality) {
	const needles = new T.MeshLambertMaterial({
		map: surface("fir"),
		side: T.DoubleSide,
		alphaTest: 0.28,
	});
	const species = [crowns(), winterCrown()];
  window.ride.treeExamples=species.flat().map(([g,m])=>{
   const sample=new T.InstancedMesh(g,m,1)
   sample.setColorAt(0,new T.Color(1,1,1))
   return sample
  })
	const material = new T.MeshLambertMaterial({
		map: surface("powder", 9),
		vertexColors: true,
		side: T.DoubleSide,
	});
	// Preserve distant DEM ridges against the alpine environment. Terrain
	// beyond the street haze keeps losing contrast out to the horizon.
	material.onBeforeCompile = (shader) => {
		shader.uniforms.mountainHaze = mountainHaze;
		shader.fragmentShader =
			"uniform bool mountainHaze;\n" +
			shader.fragmentShader.replace(
				"#include <fog_fragment>",
				`#ifdef USE_FOG
           float distanceHaze = smoothstep(fogNear, fogFar, vFogDepth);
           if (mountainHaze) {
             distanceHaze = .69*smoothstep(fogNear, fogFar*1.22, vFogDepth)
               + .31*smoothstep(fogFar*.69, fogFar*4.85, vFogDepth);
           }
           gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, distanceHaze);
         #endif`,
			);
	};
	const dense = new Set();
	for (const [s, x, , z] of points) {
		if (s < start) continue;
		for (const dx of [-24, 0, 24])
			for (const dz of [-24, 0, 24])
				dense.add(
					Math.floor((x + dx) / 144) * 100 + Math.floor((z + dz) / 144),
				);
	}
	for (let i = 10; i < 16; i++)
		for (let j = 5; j < 13; j++) dense.add(i * 100 + j);
	const tiles = [];
	const obstacles = new Map();
	const rock = new T.IcosahedronGeometry(1, 5);
	const midRock=new T.IcosahedronGeometry(1,2);const distantRock = new T.IcosahedronGeometry(1, 1);
	for (const shape of [rock, midRock, distantRock]) {
		const vertices = shape.attributes.position;
		for (let i = 0; i < vertices.count; i++) {
			const x = vertices.getX(i),
				y = vertices.getY(i),
				z = vertices.getZ(i);
			const r =
				1 +
				0.12 * Math.sin(5 * x + 3 * z) * Math.cos(6 * y) +
				0.055 * Math.cos(9 * z - 7 * y);
			vertices.setXYZ(i, x * r, y * r, z * r);
		}
		shape.computeVertexNormals();
	}
	const granite = new T.MeshStandardMaterial({
		map: surface("/plateau-drive/rw-rock_face_diff.jpg", 2),
		normalMap: surface("/plateau-drive/rw-rock_face_nor_gl.jpg", 2),
		color: 0xb8c3ce,
		roughness: 0.91,
	});
	granite.onBeforeCompile = (s) => {
		s.fragmentShader = s.fragmentShader.replace(
			"#include <normal_fragment_maps>",
			`float frost=smoothstep(.33,.86,(vec4(normal,0.)*viewMatrix).y+diffuseColor.r*.5);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.45,.5),frost);
 #include <normal_fragment_maps>`,
		);
	};
	function register(x, y, z, r, h, type) {
		const k = Math.floor(x / 16) * 4096 + Math.floor(z / 16);
		if (!obstacles.has(k)) obstacles.set(k, []);
		obstacles.get(k).push({ x, y, z, r, h, type });
	}
	function obstacle(x, y, z, radius = 0.3) {
		const k = Math.floor(x / 16) * 4096 + Math.floor(z / 16);
		for (let i = -1; i <= 1; i++)
			for (let j = -1; j <= 1; j++) {
				const hit = obstacles
					.get(k + i * 4096 + j)
					?.find(
						(o) =>
							y >= o.y &&
							y < o.y + o.h &&
							Math.hypot(x - o.x, z - o.z) < radius + o.r,
					);
				if (hit) return hit;
			}
		return null;
	}
	const edge = (x) =>
		bank(Math.max(-1499, Math.min(1499, x)), 1) -
		Math.max(0, Math.abs(x) - 1499) * 2;
	// The village is a 48x48 grid per tile. Use a coarser interior at long
	// range but retain all edge vertices, even beside a full resolution tile.
	const distantIndex = [];
	for (let j = 0; j < 48; j += 4)
		for (let i = 0; i < 48; i += 4) {
			const v = j * 49 + i,
				center = v + 100;
			for (const [a, delta, border] of [
				[v, 49, i === 0],
				[v + 196, 1, j === 44],
				[v + 200, -49, i === 44],
				[v + 4, -1, j === 0],
			]) {
				const step = border ? 1 : 4;
				for (let k = 0; k < 4; k += step)
					distantIndex.push(center, a + delta * k, a + delta * (k + step));
			}
		}
	const coarseIndex = new T.Uint16BufferAttribute(distantIndex, 1);
	function tile(x, z, size, step, outer) {
		const village = !outer && region(x + 72, z + 72);
		const n = size / step;
		const g = new T.PlaneGeometry(size, size, n, n).rotateX(-Math.PI / 2);
		const { position, uv } = g.attributes,
			colors = [];
		let seed = (x * 371 + z * 29 + 17) >>> 0;
		function rnd() {
			seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
			return seed / 4294967296;
		}
		const trees = [[], [], []];
		for (let i = 0; i < position.count; i++) {
			const a = position.getX(i) + x + size / 2,
				b = position.getZ(i) + z + size / 2;
			const gap = b - edge(a);
			let h = outer ? relief(a, b) : ground(a, b, edge(a));
			if (outer && Math.max(Math.abs(a), Math.abs(b)) === 2304)
				h = ground(a, b, edge(a));
			// Coarse neighbours share 12 m edge samples.
			if (step === 3) {
				const ix = x / 144,
					iz = z / 144;
				const vertical =
					(a === x && !dense.has((ix - 1) * 100 + iz)) ||
					(a === x + size && (a === 2304 || !dense.has((ix + 1) * 100 + iz)));
				const horizontal =
					(b === z && !dense.has(ix * 100 + iz - 1)) ||
					(b === z + size && !dense.has(ix * 100 + iz + 1));
				if (vertical || horizontal) {
					const coord = vertical ? b : a,
						base = Math.floor(coord / 12) * 12;
					const sample = (t) =>
						vertical ? ground(a, t, edge(a)) : ground(t, b, edge(t));
					h = T.MathUtils.lerp(
						sample(base),
						sample(base + 12),
						(coord - base) / 12,
					);
				}
			}
			position.setXYZ(i, a, h, b);
			if (!village) uv.setXY(i, a / 112, b / 112);
			const q = step === 3 ? nearest(a, b) : null;
			const alpine = h > 1250 || (a > 1660 && b > 1030);
			const tint = alpine || q?.distance < 13 ? 0.97 : 0.44 + rnd() * 0.27;
			colors.push(tint * 0.89, tint, tint * 1.09);
			if (
				outer ||
				gap < 45 ||
				(alpine && !village) ||
				h < 4 ||
				rnd() > (village ? 0.052 : step === 3 ? 0.15 : 0.89)
			)
				continue;
			const tx = a + (rnd() - 0.5) * step,
				tz = b + (rnd() - 0.5) * step;
			if (lotAt(tx, tz, 3) || (nearest(tx, tz)?.distance ?? 100) < 10) continue;
			if (village) {
				if (
					(tx > 1820 && tz > 1420 && tx < 2180) ||
					(tx > 1750 && tz > 1150 && tz < 1218) ||
					Math.abs(tz - 104 - (tx - 84) * 0.757) < 15 ||
					nearestRoad(tx, tz, "all").d < 4.3 ||
					solid(tx, tz, 3.8) ||
					parking.some((p) => inside(p.p, tx, tz))
				)
					continue;
				post(tx, tz, 0.21);
			}
			const height = village ? 4 + rnd() * 6 : 5 + rnd() * 11;
			const y = ground(tx, tz, edge(tx)) - 0.75;
			const kind = rnd() < 0.69 ? 0 : 1;
			if (q && rnd() < 0.19) {
				const r = 1.1 + rnd() * 1.8;
				trees[2].push([tx, y, tz, r, rnd() * Math.PI]);
				register(tx, y, tz, r, r * 1.4, "ROCK");
			} else {
				trees[kind].push([tx, y, tz, height, rnd() * Math.PI]);
				if (q) register(tx, y, tz, height * 0.022, height, "TREE");
			}
		}
		// Ground contact shading baked once into the terrain grid.
		if (step === 3)
			for (const rows of trees)
				for (const [tx, , tz, h] of rows) {
					const u = (tx - x) / step,
						v = (tz - z) / step;
					for (
						let i = Math.max(1, Math.floor(u) - 1);
						i <= Math.min(n - 1, Math.ceil(u) + 1);
						i++
					)
						for (
							let j = Math.max(1, Math.floor(v) - 1);
							j <= Math.min(n - 1, Math.ceil(v) + 1);
							j++
						) {
							const shade =
								1 -
								0.59 *
									Math.exp(
										(-((u - i) ** 2 + (v - j) ** 2) * step * step) / (h * 0.63),
									);
							for (let c = 0; c < 3; c++)
								colors[3 * (j * (n + 1) + i) + c] *= shade;
						}
				}
		g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
		// Split boundary triangles of the 96 m grid at the exact vertices of
		// the 12 m grid. Keep the other three edges of each outer tile intact.
		if (
			outer &&
			Math.max(Math.abs(x + 1152), Math.abs(z + 1152)) === 3456 &&
			Math.min(Math.abs(x + 1152), Math.abs(z + 1152)) === 1152
		) {
			const coords = Array.from(position.array),
				tex = Array.from(uv.array);
			const index = [],
				source = g.index.array;
			const border = (i) =>
				Math.max(Math.abs(position.getX(i)), Math.abs(position.getZ(i))) ===
				2304;
			for (let i = 0; i < source.length; i += 3) {
				let split = false;
				for (let j = 0; j < 3; j++) {
					const a = source[i + j],
						b = source[i + ((j + 1) % 3)],
						c = source[i + ((j + 2) % 3)];
					if (!border(a) || !border(b)) continue;
					let prev = a;
					for (let k = 1; k < 8; k++) {
						const u = T.MathUtils.lerp(
							position.getX(a),
							position.getX(b),
							k / 8,
						);
						const v = T.MathUtils.lerp(
							position.getZ(a),
							position.getZ(b),
							k / 8,
						);
						const id = coords.length / 3;
						coords.push(u, ground(u, v, edge(u)), v);
						tex.push(u / 112, v / 112);
						for (let l = 0; l < 3; l++)
							colors.push(
								T.MathUtils.lerp(colors[3 * a + l], colors[3 * b + l], k / 8),
							);
						index.push(prev, id, c);
						prev = id;
					}
					index.push(prev, b, c);
					split = true;
					break;
				}
				if (!split) index.push(source[i], source[i + 1], source[i + 2]);
			}
			g.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
			g.setAttribute("uv", new T.Float32BufferAttribute(tex, 2));
			g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
			g.setIndex(index);
		}
		g.computeVertexNormals();
		const mesh = new T.Mesh(
			g,
			village ? groundMaterial(x, z, material.map, quality) : material,
		);
		mesh.receiveShadow = true;
		if (village) {
			mesh.name = "plateau.land";
			mesh.userData.fullIndex = g.index;
		}
		root.add(mesh);
		g.computeBoundingSphere();
		const center = g.boundingSphere;
		const item = {
			mesh,
			center: center.center,
			trees: [],
			close: [],
			rows: trees,
			outer,
		};
		tiles.push(item);
	}
	// Reuse instance buffers while trees cross between detailed and card LOD.
	// The mirror sees the same trees via the complete card buffer.
	const canopy = new T.Group();
	const reflections = new T.LOD();
	const nearbyCards = new Set();
	reflections.update = (camera) => {
		const mirror = camera.userData.reflection === true;
		canopy.visible = !mirror;
		for (const m of nearbyCards)
			m.count = mirror ? m.instanceMatrix.count : m.userData.total;
	};
	root.add(reflections);
	reflections.add(canopy);
	function batch(item, k, geo, mat, capacity, near, cell = null) {
		let m = item.trees.find(
			(o) =>
				o.geometry === geo &&
				o.userData.species === k &&
				o.userData.cell === cell,
		);
		if (!m) {
			m = new T.InstancedMesh(geo, mat, capacity);
			m.userData.species = k;
			m.userData.near = near;
			m.userData.cell = cell;
			m.castShadow = m.receiveShadow = near;
			m.instanceMatrix.setUsage(T.DynamicDrawUsage);
			m.setColorAt(0, new T.Color());
			m.instanceColor.setUsage(T.DynamicDrawUsage);
			(near ? canopy : reflections).add(m);
			item.trees.push(m);
		}
		m.boundingSphere = null;
		m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
		return m;
	}
	function populate(item, eye) {
		item.eye ??= new T.Vector3();
		item.eye.copy(eye);
		// Retain GPU buffers for unchanged tiles. Rock positions never change,
		// and only trees crossing the near radius need a new representation.
		const close = [[], []];

		item.rows.forEach((rows, k) => {
			if (k === 2 && item.rocks) return;
			if (k < 2) {
				const far = [];
				for (const row of rows) {
					const [x, y, z] = row;
					const limit = window.ride.economy ? (window.ride.reduced?19:27) : quality * 68 + 12;
					if (
						(eye.x - x) ** 2 + (eye.y - y) ** 2 + (eye.z - z) ** 2 <
						limit * limit
					)
						close[k].push(row);
					else far.push(row);
				}
				const old = item.close[k];
				if (
					old &&
					old.length === close[k].length &&
					old.every((row, i) => row === close[k][i])
				) {
					close[k] = [];
					return;
				}
				item.close[k] = close[k];
				for (const mesh of item.trees) {
					if (mesh.userData.species !== k) continue;
					nearbyCards.delete(mesh);
					mesh.userData.total = 0;
				}
				rows = far.concat(close[k]);
			}
			if (!rows.length) return;
			const m = batch(
				item,
				k,
				k === 2 ? rock : card,
				k === 2 ? granite : k ? twigs : needles,
				rows.length * (k === 2 ? 1 : 2),
				false,
			);
			const nearCount = close[k]?.length ?? 0;
			m.userData.total = k === 2 ? rows.length : (rows.length - nearCount) * 2;
			if (nearCount) nearbyCards.add(m);
			const dummy = new T.Object3D();
			for (let i = 0; i < rows.length; i++) {
				const [a, h, b, height, angle] = rows[i];
				dummy.position.set(a, h + height / 2, b);
				dummy.scale.set(height * (k ? 0.86 : 0.59), height, 1);
				if (k === 2) {
					dummy.scale.set(height, height * 0.83, height * 1.12);
					dummy.position.y = h;
				}
				for (let j = 0; j < (k === 2 ? 1 : 2); j++) {
					dummy.rotation.y = angle + (j * Math.PI) / 2;
					dummy.updateMatrix();
					const index =
						i < rows.length - nearCount
							? i + j * (rows.length - nearCount)
							: i + rows.length - nearCount + j * nearCount;
					m.setMatrixAt(index, dummy.matrix);
					m.setColorAt(
						index,
						new T.Color().setScalar((k === 1 ? 0.36 : 0.59) + angle * 0.09),
					);
				}
			}
			if (nearCount) {
				m.count = m.instanceMatrix.count;
				m.computeBoundingSphere();
			}
			if (k === 2) item.rocks = true;
		});
		// Smaller groups allow both the sun and the camera to cull crowns
		// behind the player. No change to the near radius or tree meshes.
		const cellOf = ([x, , z]) => Math.floor(x / 36) * 1024 + Math.floor(z / 36);
		for (const [kind, detailed] of close.entries()) {
			if (!detailed.length) continue;
			const cells = new Map();
			for (const row of detailed) {
				const cell = cellOf(row);
				if (!cells.has(cell)) cells.set(cell, []);
				cells.get(cell).push(row);
			}
			for (const [cell, rows] of cells) {
				const capacity = item.rows[kind].reduce(
					(n, row) => n + Number(cellOf(row) === cell),
					0,
				);
				const meshes = species[kind].map(([geo, mat]) => {
					const m = batch(item, kind, geo, mat, capacity, true, cell);
					m.userData.total = rows.length;
					return m;
				});
				const tmp = new T.Object3D(),
					color = new T.Color();
				rows.forEach(([x, y, z, h, a], i) => {
					tmp.position.set(x, y, z);
					tmp.rotation.set(0.04 * Math.sin(x), a, 0.047 * Math.sin(z));
					const width = h * (0.85 + 0.125 * a);
					tmp.scale.set(width, h, width);
					tmp.updateMatrix();
					color.setScalar(0.65 + 0.11 * a);
					for (const m of meshes) {
						m.setMatrixAt(i, tmp.matrix);
						m.setColorAt(i, color);
					}
				});
			}
		}
	}
	for (let i = -16; i < 16; i++)
		for (let j = -16; j < 16; j++) {
			const x = i * 144,
				z = j * 144;
			if (
				z + 144 < Math.min(edge(x), edge(x + 144)) - 50 &&
				x >= -1440 &&
				x < 1440
			)
				continue;
			tile(x, z, 144, dense.has(i * 100 + j) ? 3 : 12, false);
		}
	for (let i = -6; i < 6; i++)
		for (let j = -6; j < 6; j++) {
			if (i >= -1 && i < 1 && j >= -1 && j < 1) continue;
			tile(i * 2304, j * 2304, 2304, 96, true);
		}
	// The outer hills and mountain grid share a single material. Preserve every
	// vertex through the horizon. Let the camera frustum cull whole tiles.
	// Village tiles keep their individual road and lamp masks.
	const slopes = tiles.filter((t) => t.mesh.material === material);
	function compactSlopes(root,slopes,material,distantIndex){
 const view=new T.LOD(),frustum=new T.Frustum(),pv=new T.Matrix4()
 const groups=[],bins=new Map(),patterns=new Map()
 function coarse(n){
  if(patterns.has(n))return patterns.get(n)
  const a=[],w=n+1
  for(let j=0;j<n;j+=4)for(let i=0;i<n;i+=4){
   const v=j*w+i,center=v+2*w+2
   for(const [start,step,edge] of [[v,w,i===0],[v+4*w,1,j+4===n],[v+4*w+4,-w,i+4===n],[v+4,-1,j===0]]){
    const jump=edge?1:4
    for(let k=0;k<4;k+=jump)a.push(center,start+k*step,start+(k+jump)*step)
   }
  }
  const index=new Uint16Array(a);patterns.set(n,index);return index
 }
 root.add(view)
 for(const t of slopes){
  const step=t.outer?13824:1152
  const id=(t.outer?10000:0)+Math.floor(t.center.x/step)*64+Math.floor(t.center.z/step)
  let bin=bins.get(id)
  const src=t.mesh.geometry,n=src.attributes.position.count
  if(!bin||bin.n+n>65534){
   bin={rows:[],n:0,count:0}
   bins.set(id,bin);groups.push(bin)
  }
  const row={t,sphere:src.boundingSphere,base:bin.n,src,full:src.index.array}
  if(n===2401&&!t.outer){t.low=true;t.coarse=false;row.low=distantIndex}
  // Leave the eight stitched outer tiles and neighbouring borders untouched.
  if(n===169||n===625)row.far=coarse(n===169?12:24)
  bin.rows.push(row);bin.n+=n;bin.count+=row.full.length
  t.mesh.removeFromParent();t.mesh=null
 }
 for(const group of groups){
  const {n,count,rows}=group,g=new T.BufferGeometry()
  const xyz=new Float32Array(n*3),uv=new Float32Array(n*2)
  const normals=new Int16Array(n*3),tint=new Uint16Array(n*3)
  for(const row of rows){
   const {base,src}=row,a=src.attributes
   xyz.set(a.position.array,base*3);uv.set(a.uv.array,base*2)
   for(let i=0;i<a.normal.array.length;i++){
    normals[base*3+i]=Math.round(a.normal.array[i]*32767)
    tint[base*3+i]=T.DataUtils.toHalfFloat(a.color.array[i])
   }
   row.src=null
  }
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setAttribute('normal',new T.BufferAttribute(normals,3,true))
  g.setAttribute('color',new T.Float16BufferAttribute(tint,3))
  const index=new T.BufferAttribute(new Uint16Array(count),1)
  index.setUsage(T.DynamicDrawUsage);g.setIndex(index)
  g.boundingSphere=rows.reduce((s,r)=>s.union(r.sphere),new T.Sphere())
  const m=group.mesh=new T.Mesh(g,material)
  m.name='ridge';m.visible=false;m.frustumCulled=false;m.receiveShadow=true
  view.add(m)
 }
 view.update=cam=>{
  frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(const {rows,mesh} of groups){
   const g=mesh.geometry
   if(!frustum.intersectsSphere(g.boundingSphere)){mesh.visible=false;continue}
   let dirty=false
   for(const r of rows){
    const far=r.far&&window.ride.economy&&cam.position.distanceToSquared(r.sphere.center)>(r.t.outer?7500:1120)**2
    const next=frustum.intersectsSphere(r.sphere)?(far?r.far:r.t.coarse?r.low:r.full):null
    if(r.draw!==next){dirty=true;r.draw=next}
   }
   if(!dirty){mesh.visible=g.drawRange.count>0&&g.drawRange.count!==Infinity;continue}
   const index=g.index
   let n=0
   for(const {draw,base} of rows)if(draw)for(let i=0;i<draw.length;i++)index.array[n++]=draw[i]+base
   mesh.visible=n>0;g.setDrawRange(0,n)
   if(n){index.clearUpdateRanges();index.addUpdateRange(0,n);index.needsUpdate=true}
  }
 }
}
 let groundBatch; if(window.ride.compact){compactSlopes(root,slopes,material,coarseIndex.array)}else{
const used=[...new Set(distantIndex)]
 const remap=new Map(used.map((v,i)=>[v,i]))
 const lowIndex=distantIndex.map(i=>remap.get(i))
 function compact(src){
  const dst=new T.BufferGeometry()
  dst.setIndex(lowIndex)
  for(const [name,attr] of Object.entries(src.attributes)){
   const n=attr.itemSize,values=new Float32Array(used.length*n)
   for(let i=0;i<used.length;i++)
    for(let j=0;j<n;j++)values[i*n+j]=attr.array[used[i]*n+j]
   dst.setAttribute(name,new T.BufferAttribute(values,n))
  }
  return dst
 }
 const lodTiles=slopes.filter(t=>!t.outer&&t.mesh.geometry.attributes.position.count===2401)
 groundBatch = new T.BatchedMesh(
		slopes.length+lodTiles.length,
		lodTiles.length*used.length+slopes.reduce((n, t) => n + t.mesh.geometry.attributes.position.count, 0),
		lodTiles.length*coarseIndex.count+slopes.reduce((n, t) => n + t.mesh.geometry.index.count, 0),
		material,
	);
	groundBatch.receiveShadow = true;
	groundBatch.frustumCulled = false; // BatchedMesh tests the individual bounds.
	groundBatch.sortObjects = false;
	root.add(groundBatch);
	for (const tile of slopes) {
		tile.id = groundBatch.addInstance(
			groundBatch.addGeometry(tile.mesh.geometry),
		);
		if(!tile.outer&&tile.mesh.geometry.attributes.position.count===2401){
    tile.full=groundBatch.getGeometryIdAt(tile.id)
    tile.low=groundBatch.addGeometry(compact(tile.mesh.geometry))
    tile.coarse=false
   }
   tile.mesh.removeFromParent();
		tile.mesh = null;
	}
	if(window.ride.singleTerrain){
   root.remove(groundBatch)
   const view=new T.LOD(),frustum=new T.Frustum(),pv=new T.Matrix4()
   root.add(view)
   const sectors=new Map(),source=groundBatch.geometry
   function range(id){
    const r=groundBatch.getGeometryRangeAt(id)
    return source.index.array.subarray(r.indexStart,r.indexStart+r.indexCount)
   }
   for(const t of slopes){
    const key=(t.outer?10000:0)+Math.floor(t.center.x/(t.outer?7000:960))*64+Math.floor(t.center.z/(t.outer?7000:960))
    if(!sectors.has(key))sectors.set(key,[])
    const id=groundBatch.getGeometryIdAt(t.id)
    sectors.get(key).push({t,sphere:groundBatch.getBoundingSphereAt(id,new T.Sphere()),full:range(id),low:t.low===undefined?null:range(t.low)})
   }
   const groups=[]
   for(const rows of sectors.values()){
    const geometry=new T.BufferGeometry()
    for(const [name,attr] of Object.entries(source.attributes))geometry.setAttribute(name,attr)
    const index=new T.BufferAttribute(new Uint32Array(rows.reduce((n,r)=>n+r.full.length,0)),1)
    index.setUsage(T.DynamicDrawUsage);geometry.setIndex(index)
    geometry.boundingSphere=rows.reduce((s,r)=>s.union(r.sphere),new T.Sphere())
    const mesh=new T.Mesh(geometry,material)
    mesh.frustumCulled=false;mesh.receiveShadow=true;view.add(mesh)
    groups.push({rows,mesh,index})
   }
   view.update=cam=>{
    frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    for(const {rows,mesh,index} of groups){
     let dirty=false
     for(const r of rows){
      const next=frustum.intersectsSphere(r.sphere)?(r.t.coarse?r.low:r.full):null
      if(r.draw!==next){dirty=true;r.draw=next}
     }
     if(!dirty)continue
     let count=0
     for(const r of rows)if(r.draw){index.array.set(r.draw,count);count+=r.draw.length}
     mesh.visible=count>0
     if(count){
      mesh.geometry.setDrawRange(0,count)
      index.clearUpdateRanges();index.addUpdateRange(0,count);index.needsUpdate=true
     }
    }
   }
  }
  }
 const lastEye = new T.Vector3(Infinity, Infinity, Infinity);
	let pendingMask = false;
	function update(eye, scale = quality) {
		const changed = scale !== quality;
		quality = scale;
		if (!changed && !pendingMask && eye.distanceToSquared(lastEye) < 9) return;
		lastEye.copy(eye);
		const budget = { distance: Infinity };
		for (const t of tiles) {
			if (t.outer) continue;
			const d = eye.distanceTo(t.center);
			if(t.low!==undefined){
    const far=d>(window.ride.economy?(t.coarse?226:278):(t.coarse?490:570))
    if(far!==t.coarse){
     groundBatch?.setGeometryIdAt(t.id,far?t.low:t.full)
     t.coarse=far
    }
   }
   if (t.mesh) {
    const original=t.fullMaterial??=t.mesh.material
    if(window.ride.compact&&!window.ride.groundExample)window.ride.groundExample=new T.Mesh(t.mesh.geometry,original)
    t.mesh.material=window.ride.economy&&d>760?material:original
    original.userData.update(eye, quality, budget);
				const g = t.mesh.geometry;
				const threshold = window.ride.economy ? (g.index===coarseIndex?320:390) : g.index === coarseIndex ? 750 : 835;
				g.setIndex(d > threshold ? coarseIndex : t.mesh.userData.fullIndex);
			}
			if (
				d < quality * 940 &&
				(!t.eye ||
					(changed && (d < 230 || t.hasNear)) ||
					((d < 230 || t.hasNear) && eye.distanceToSquared(t.eye) > 144))
			) {
				populate(t, eye);
				t.hasNear = t.close.some((rows) => rows.length);
			}
			if (d > quality * 1100 && t.eye) {
				for (const m of t.trees) {
					nearbyCards.delete(m);
					m.removeFromParent();
					m.dispose();
				}
				t.trees.length = 0;
				t.eye = null;
				t.close.length = 0;
				t.rocks = t.hasNear = false;
			}
			for (const m of t.trees) {
				if (m.userData.species === 2) m.geometry = window.ride.economy ? (d>98?distantRock:d>49?midRock:rock) : d > 235 ? distantRock : d>135?midRock:rock;
				m.visible =
					d < quality * 900 && (m.userData.total > 0 || nearbyCards.has(m));
				if (m.visible)
					m.count = Math.floor(
						m.userData.total *
							(m.userData.near || m.userData.species === 2 || d < quality * 290
								? 1
								: 0.5),
					);
			}
		}
		pendingMask = !!budget.promote;
		budget.promote?.(budget.n);
	}
	return { update, obstacle };
}
