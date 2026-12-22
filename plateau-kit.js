import * as T from "three";
import { GLTFLoader } from "/plateau-drive/three/examples/jsm/loaders/GLTFLoader.js";

// Shared GPU library. One draw per repeated module, per streamable group.
// No per-façade material instances. UV0 is metric and UV1 encodes the finish.
export const plaster = 0,
	boards = 1,
	timber = 2,
	slate = 3,
	masonry = 4,
	concrete = 5,
	paving = 6,
	brick = 7,
	cedar = 8,
	upholstery = 9,
	alloy = 10,
	lamp = 11,
	frost = 12;
export const dusk = { value: 0 };
export const mountainHaze = { value: false };
const loader = new T.TextureLoader();

async function layers() {
	const n = window.ride.saver ? 192 : window.ride.compact ? 288 : window.ride.touch ? 512 : new URLSearchParams(location.search).get("quality")==="AUTO"?768:1024,
		count = 10;
	const canvas = document.createElement("canvas");
	canvas.width = canvas.height = n;
	const ctx = canvas.getContext("2d", { willReadFrequently: true });
	const size = n * n * 4;
	const array = () =>
		new T.DataArrayTexture(new Uint8Array(size * count), n, n, count);
	const albedo = array(),
		normal = array();
	albedo.colorSpace = T.SRGBColorSpace;
	function pixels(im) {
		ctx.drawImage(im, 0, 0, n, n);
		im.close();
		return ctx.getImageData(0, 0, n, n).data;
	}
	const read = async (name) => {
		const r = await fetch(window.ride.asset("/plateau-drive/pt-" + name + ".webp"));
		if (!r.ok) throw Error(name);
		return createImageBitmap(await r.blob(), {
			imageOrientation: "flipY",
			colorSpaceConversion: "none",
		});
	};
	let next=0
  async function loadLayer(){
   while(next<count){
    const i=next++
			const [d, v, r] = await Promise.all(
				["d", "n", "r"].map((k) => read(k + i)),
			);
			albedo.image.data.set(pixels(d), i * size);
			const p = pixels(v),
				q = pixels(r);
			for (let j = 0; j < size; j += 4) p[j + 3] = q[j];
			normal.image.data.set(p, i * size)
   }
  }
  await Promise.all(Array.from({length:window.ride.touch?2:5},loadLayer))
  canvas.width=canvas.height=1
	for (const a of [albedo, normal]) {
		a.wrapS = a.wrapT = T.RepeatWrapping;
		a.magFilter = T.LinearFilter;
		a.minFilter = T.LinearMipmapLinearFilter;
		a.generateMipmaps = true;
		a.anisotropy = 4;
		a.needsUpdate = true;
	}
	return { albedo, normal };
}
const [source, atlas, rooms, sky, storefronts] = await Promise.all([
	new GLTFLoader().loadAsync("/plateau-drive/plateau-kit.glb"),
	layers(),
	loader.loadAsync("/plateau-drive/pt-rooms.png"),
	loader.loadAsync(window.ride.touch?"/plateau-drive/pt-mobile.jpg":"/plateau-drive/pt-sky.jpg"),
	loader.loadAsync("/plateau-drive/pt-store.png"),
]);
storefronts.colorSpace = rooms.colorSpace = sky.colorSpace = T.SRGBColorSpace;
sky.wrapS = T.RepeatWrapping;
export const landscape = sky; window.ride.glazing=[rooms,sky,storefronts];
const solids = {},
	plane = new T.PlaneGeometry(),
	cube = new T.BoxGeometry();
source.scene.traverse((o) => {
	if (o.isMesh) {
		solids[o.name] = o.geometry;
		o.geometry.userData.shared = true;
	}
});
const standard = new T.MeshStandardMaterial({
	roughness: 0.75,
	vertexColors: true,
});
const detail = new T.MeshStandardMaterial({ roughness: 0.76 });
export const glassMat = new T.MeshStandardMaterial({
	color: 0x82aabf,
	roughness: 0.13,
	metalness: 0.36,
	transparent: true,
	opacity: 0.31,
	side: T.DoubleSide,
	depthWrite: false,
});
const coordinate = `
varying vec4 ptEdge;
varying vec2 ptUV;
flat PACKED_IO float ptLayer;
varying vec3 ptPosition;
`;
function decorate(m, kit, lighting = "") {
	m.customProgramCacheKey = () =>
		(kit ? "plateauGLB" : "plateauPanel") + lighting;
	m.onBeforeCompile = (s) => {
		Object.assign(s.uniforms, {
			ptAlb: { value: atlas.albedo },
			ptNorm: { value: atlas.normal },
			ptNight: dusk,
		});
		s.vertexShader =
			coordinate.replace("PACKED_IO", "out") +
			(kit ? "attribute vec2 uv1;\n" : "attribute float finish;\n") +
			s.vertexShader.replace(
				"#include <begin_vertex>",
				`
   #include <begin_vertex>
   ptEdge=vec4(1.);ptPosition=(instanceMatrix*vec4(position,1.)).xyz;
   ${
			kit
				? "ptLayer=floor(uv1.x*16.+.5);ptUV=uv;"
				: `
   ptLayer=finish;
   vec3 dim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   vec3 N=abs(normal);
   vec3 center=instanceMatrix[3].xyz;
   vec2 wh=N.z>.65?dim.xy:(N.x>.65?dim.zy:dim.xz);
   float angle=atan(instanceMatrix[0].z,instanceMatrix[0].x);
   vec2 axis=vec2(cos(angle),sin(angle));
   if(N.x>.65)axis=vec2(-axis.y,axis.x);
   ptEdge=vec4(uv*wh,(1.-uv)*wh);
   ptUV=(uv-.5)*wh+vec2(dot(center.xz,axis),N.y>.65?dot(center.xz,vec2(-axis.y,axis.x)):center.y);
   if((ptLayer==2.||ptLayer==1.)&&wh.y>wh.x*1.45)ptUV=ptUV.yx;
   `
		}
  `,
			);
		s.fragmentShader =
			coordinate.replace("PACKED_IO", "in") +
			`
   uniform highp sampler2DArray ptAlb,ptNorm;
   uniform float ptNight;
   const float scale[10]=float[10](.72,.67,.55,.41,.44,.32,.5,.47,.72,1.55);
   // Inverse average reflectance. Instance colour is the finished tint.
   const vec3 response[10]=vec3[10](vec3(2.3,2.45,2.8),vec3(10.,16.,19.),vec3(4.,8.,13.),vec3(4.,5.6,7.4),vec3(4.,4.3,4.75),vec3(5.,5.4,6.2),vec3(3.8,4.1,4.6),vec3(2.5,3.6,4.6),vec3(2.1,4.9,13.),vec3(3.,7.,13.));
  ` +
			s.fragmentShader
				.replace(
					"#include <map_fragment>",
					`
    int ix=ptLayer>13.?0:int(min(9.,ptLayer));
    vec2 uvM=ptUV*scale[ix];
    vec3 uvLayer=vec3(uvM,float(ix));
    vec4 nm=texture(ptNorm,uvLayer);
    vec3 texel=texture(ptAlb,uvLayer).rgb*response[ix];
    if(ptLayer<9.5||ptLayer>13.)diffuseColor.rgb*=min(texel,vec3(2.25));
    if(ptLayer==12.)diffuseColor.rgb*=.91+.09*nm.b;
   `,
				)
				.replace(
					"#include <roughnessmap_fragment>",
					`
    float roughnessFactor=ptLayer<9.5?clamp(.2+.73*nm.a,.37,.96):(ptLayer==10.?.39:.82);
   `,
				)
				.replace(
					"#include <metalnessmap_fragment>",
					"float metalnessFactor=ptLayer==10.?.37:0.;",
				)
				.replace(
					"#include <normal_fragment_maps>",
					`
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec2 tx=dFdx(uvM),ty=dFdy(uvM);
    vec3 px=cross(dy,normal),py=cross(normal,dx);
    vec3 X=px*tx.x+py*ty.x,Y=px*tx.y+py*ty.y;
    float strength=ptLayer<9.5?(ix==3||ix==4?.94:.5):.028;
    float inv=inversesqrt(max(max(dot(X,X),dot(Y,Y)),1.e-20));
    normal=normalize(normal+((nm.x*2.-1.)*X+(nm.y*2.-1.)*Y)*inv*strength);
   `,
				)
				.replace(
					"#include <opaque_fragment>",
					`
    // Backing walls remain in the far LOD after the frames and balconies stream out.
    if(ptLayer>13.&&ptEdge.x+ptEdge.z>2.54){
      vec2 ratio=vec2(floor((ptEdge.x+ptEdge.z)/3.29+.5),ptLayer-13.);
      vec2 cell=ptEdge.xy/(ptEdge.xy+ptEdge.zw)*ratio;
      vec2 edge=abs(fract(cell)-.5);
      float frame=1.-smoothstep(.21,.302,max(edge.x,edge.y));
      float room=step(.647,fract(sin(dot(floor(cell),vec2(46.353,95.195)))*5474.707));
      vec3 panel=outgoingLight*.123+vec3(.028,.037,.044)*(1.-.97*ptNight);
      panel+=ptNight*room*vec3(.68,.392,.148);
      outgoingLight=mix(outgoingLight,panel,frame)*(1.-.35*smoothstep(.4,.49,edge.y));
    }
    ${lighting}
    if(ptLayer==11.)outgoingLight=diffuseColor.rgb*(1.15+ptNight*.53);
    if(ptLayer<9.5){
      float edge=min(min(ptEdge.x,ptEdge.z),min(ptEdge.y,ptEdge.w));
      float mask=smoothstep(.155,.876,min(ptEdge.x+ptEdge.z,ptEdge.w+ptEdge.y));
      float cavity=mix(.58,1.,smoothstep(.0,.18,edge))*(.72+.28*smoothstep(.0,.56,ptEdge.w));
      outgoingLight*=mix(.94,cavity,mask);
      if(ptLayer==3.||ptLayer==4.||ptLayer==7.){
       float beam=exp(-abs(ptEdge.y-1.94)*1.36)*exp(-abs(ptEdge.z-.22)*3.43);
       outgoingLight+=ptNight*diffuseColor.rgb*beam*vec3(2.73,1.12,.33);
      }
    }
    #include <opaque_fragment>
   `,
				);
	};
}
// Light pools are locked to the built fixtures. Only station materials carry
// the extra arithmetic, without adding permanent point lights to the highway.
function litPair(light) {
	const solid = standard.clone(),
		panel = detail.clone();
	decorate(solid, true, light);
	decorate(panel, false, light);
	return { solid, panel };
}
export const forecourtLighting = litPair(`
 vec3 q=ptPosition;
 float dist=abs(mod(q.z-14.+3.75,7.5)-3.75);
 float beam=exp(-.23*pow(abs(abs(q.x)-2.7),2.)-.42*pow(abs(dist-2.26),2.));
 float canopy=1.-smoothstep(4.85,5.04,q.y);
 float indirect=(.43+beam*.87)*canopy;
 outgoingLight+=diffuseColor.rgb*vec3(1.,.923,.823)*indirect*(.163+ptNight*.86);
`);
export const shopLighting = litPair(`
 vec3 q=ptPosition;
 float pool=.5+.5*cos(q.x*3.82);
 float falloff=.4+.6*smoothstep(0.,2.9,q.y);
 vec3 fill=vec3(1.,.773,.527)*falloff*(.68+.4*pool);
 outgoingLight+=diffuseColor.rgb*fill*(.24+ptNight*.88);
`);
decorate(standard, true);
decorate(detail, false);
const panes = new T.MeshBasicMaterial({ side: T.DoubleSide });
panes.onBeforeCompile = (s) => {
	Object.assign(s.uniforms, {
		ptRooms: { value: rooms },
		ptStore: { value: storefronts },
		ptSky: { value: sky },
		ptNight: dusk,
	});
	const vary = "varying vec2 ptUV; varying vec3 ptEye,ptN,ptLocal;\n";
	s.vertexShader =
		vary +
		s.vertexShader.replace(
			"#include <begin_vertex>",
			`
  #include <begin_vertex>
  mat4 tm=modelMatrix*instanceMatrix;
  ptUV=uv;
  ptEye=cameraPosition-(tm*vec4(position,1.)).xyz;
  ptN=normalize(tm[2].xyz);
  ptLocal=vec3(dot(ptEye,normalize(tm[0].xyz)),ptEye.y,dot(ptEye,ptN));
 `,
		);
	s.fragmentShader =
		vary +
		"uniform sampler2D ptRooms,ptStore,ptSky;uniform float ptNight;\n" +
		s.fragmentShader.replace(
			"#include <opaque_fragment>",
			`
  vec3 d=normalize(ptEye);
  vec3 r=reflect(-d,ptN);
  vec2 coords=vec2(atan(r.z,r.x)*.15915494+.5,asin(clamp(r.y,-.999,.999))*.31831+.5);
  vec3 reflection=texture2D(ptSky,coords).rgb;
  float facing=clamp(abs(dot(d,ptN)),.0,1.);
  float seed=fract(vColor.r);bool storefront=vColor.r>1.;
  float lightOn=vColor.g;
  vec2 index=vec2(mod(floor(seed*8.99),3.),floor(seed*2.998));
  vec2 slide=ptLocal.xy/max(.65,abs(ptLocal.z));
  vec2 u=(ptUV-.5)*.70+.5-clamp(slide,-1.4,1.4)*.161;
  u=clamp(u,.035,.965);
  vec3 room=storefront?texture2D(ptStore,(index+u)/3.).rgb:texture2D(ptRooms,(index+u)/3.).rgb;
  float fold=sin(ptUV.x*98.+seed*15.+ptUV.y*1.4);
  float inset=min(ptUV.x,1.-ptUV.x);
  float curtain=1.-smoothstep(.026,.048,inset-.185*vColor.b+.009*fold);
  vec3 cloth=vec3(.68,.45,.29)*(.39+.19*fold+.14*sin(ptUV.x*66.))*(1.-.53*ptUV.y);
  room=mix(room,cloth,curtain*(storefront?.04:.91));
  float shade=.23+.77*smoothstep(.0,.072,min(inset,min(ptUV.y,1.-ptUV.y)));
  float fresnel=.105+.56*pow(1.-facing,3.);
  vec3 blue=vec3(.57,.77,1.);
  vec3 inside=mix(room*(storefront?.45:.195),room*(.83+seed*1.42),ptNight*lightOn);
  inside*=mix(vec3(1.),mix(vec3(.073,.14,.25),vec3(1.),lightOn),ptNight);
  outgoingLight=(inside*(1.-fresnel)+reflection*blue*fresnel*mix(1.15,.086,ptNight)+vec3(.007,.011,.016)*(1.-ptNight))*shade;
  #include <opaque_fragment>
 `,
		);
};
const obj = new T.Object3D();
const railCache=new Map()
function railGeometry(name){
 if(railCache.has(name))return railCache.get(name)
 const iron=name==='pt:ironrail',pos=[],norm=[],uv=[],uv1=[],color=[],idx=[]
 const dark=[779,1175,1663],wood=[36321,18928,8175],cap=[21919,8175,3131]
 function bar(x,y,w,h,d,c){
  const off=pos.length/3,g=cube.attributes
  for(let i=0;i<g.position.count;i++){
   const nx=g.normal.getX(i),ny=g.normal.getY(i),nz=g.normal.getZ(i)
   pos.push(x+w*g.position.getX(i),y+h*g.position.getY(i),d*g.position.getZ(i))
   norm.push(nx,ny,nz)
   uv.push(g.uv.getX(i)*(nx?d:w),g.uv.getY(i)*(ny?d:h))
   uv1.push((c===dark?10:2)/16,.75)
   color.push(c[0]/65535,c[1]/65535,c[2]/65535,1)
  }
  for(const i of cube.index.array)idx.push(off+i)
 }
 const count=iron?19:13
 for(let i=0;i<count;i++)bar((i-(count-1)/2)*(iron?.163:.243),.54,iron?.029:.11,.94,iron?.045:.074,iron?dark:wood)
 bar(0,.166,3,.064,.079,iron?dark:cap)
 bar(0,1.04,3,.104,.146,iron?wood:cap)
 if(iron)bar(0,.75,3,.061,.045,dark)
 const g=new T.BufferGeometry()
 for(const [key,data,n] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['uv1',uv1,2],['color',color,4]])g.setAttribute(key,new T.Float32BufferAttribute(data,n))
 g.setIndex(idx);railCache.set(name,g);return g
}
function filterWalls(mesh, rows, level) {
 const attributes=[mesh.instanceMatrix,mesh.instanceColor]
 if(mesh.geometry.attributes.finish)attributes.push(mesh.geometry.attributes.finish)
 const faces=[],ids=new Uint16Array(rows.length)
 let prev
 for(let i=0;i<rows.length;i++){
  const e=rows.edges[i]
  if(!i||prev!==e){faces.push({e});prev=e}
  ids[i]=faces.length-1
 }
 const seen=new Uint8Array(faces.length)
 seen.fill(1)
 mesh.computeBoundingSphere()
 for(const a of attributes)a.setUsage(T.DynamicDrawUsage)
 function swap(i,j){
  const t=ids[i];ids[i]=ids[j];ids[j]=t
  for(const attr of attributes){
   const a=attr.array,n=attr.itemSize
   for(let k=0;k<n;k++){
    const v=a[i*n+k];a[i*n+k]=a[j*n+k];a[j*n+k]=v
   }
  }
 }
 const rail=['pt:balustrade','pt:ironrail'].includes(mesh.name)
 const full=mesh.geometry
 const light=rail?railGeometry(mesh.name):null
 let x=Infinity,z=Infinity,last,ax=0,az=0,fov
 mesh.userData.refine=function(eye,phone,lean){
  const mode=window.ride.reduced?-1:phone?0:lean?1:2
  const dir=window.ride.aim,cone=window.ride.cone??1
  if(mode===last&&(x-eye.x)**2+(z-eye.z)**2<3&&fov===cone&&(cone===1||dir.x*ax+dir.z*az>.997))return
  fov=cone;ax=dir?.x??0;az=dir?.z??0
  x=eye.x;z=eye.z;last=mode
  let change=false,nearest=Infinity
  const radius=mode===-1?(level===2?25:56):level===2?(phone?34:lean?68:112):(phone?79:lean?158:360)
  for(let j=0;j<faces.length;j++){
   const {e}=faces[j]
   if(!e){nearest=0;continue}
   const a=x-e.x,b=z-e.z
   const v=a*e.s-b*e.c,u=a*e.c+b*e.s
   const d=v*v+Math.max(0,-u,u-e.w)**2
   // Preserve projecting balconies, corners and the view in both mirrors.
   let active=v>-(level===2?6:9)&&d<(radius+seen[j]*6)**2
   // A wall disappears only if both endpoints lie outside the same
   // side plane. Keep an allowance for shadows, balconies and camera motion.
   if(active&&cone<1&&d>289){
    const dx=-a,dz=-b,ux=dx+e.w*e.c,uz=dz+e.w*e.s
    const lo=dx*ax+dz*az,hi=ux*ax+uz*az
    const sl=Math.sqrt(1-cone*cone)
    const l=(dx*az-dz*ax)*sl,h=(ux*az-uz*ax)*sl
    const margin=seen[j]?13:10
    if(Math.max(lo*cone+l,hi*cone+h)<-margin||Math.max(lo*cone-l,hi*cone-h)<-margin)active=false
   }
   if(active)nearest=Math.min(nearest,d)
   if(!!seen[j]!==active){seen[j]=+active;change=true}
  }
  if(rail)mesh.geometry=nearest<(phone?11:lean?28:60)**2?full:light
  mesh.castShadow=level===1&&nearest<(phone?26:56)**2&&mesh.name==='pt:panel'
  if(!change)return
  let left=0,right=ids.length-1
  while(left<=right){
   if(seen[ids[left]]){left++;continue}
   if(!seen[ids[right]]){right--;continue}
   swap(left++,right--)
  }
  mesh.count=left;mesh.visible=left>0
  if(left)for(const a of attributes){
   a.clearUpdateRanges();a.addUpdateRange(0,left*a.itemSize);a.needsUpdate=true
  }
 }
}
class WallRows{
 constructor(){
  this.length=0;this.edges=[];this.rgb=new T.Color()
  this.matrices=new Float32Array(1024)
  this.colors=new Float32Array(192)
  this.layers=new Uint8Array(64)
 }
 add(matrix,c,layer,wall){
  const i=this.length++
  if(i===this.layers.length){
   for(const k of ['matrices','colors','layers']){
    const old=this[k];this[k]=new old.constructor(old.length*2);this[k].set(old)
   }
  }
  matrix.toArray(this.matrices,i*16)
  this.rgb.set(c).toArray(this.colors,i*3)
  this.edges.push(wall)
  this.layers[i]=layer
 }
}
export function kit(parent, lighting) {
 let wall
	const groups = new Map();
	function add(
		type,
		x,
		y,
		z,
		w,
		h,
		d,
		angle,
		c,
		layer = 10,
		pitch = 0,
		roll = 0,
	) {
		if (!(w > 0 && h > 0 && d > 0)) return;
		obj.position.set(x, y, z);
		obj.scale.set(w, h, d);
		obj.rotation.set(pitch, -angle, roll, "YXZ");
		obj.updateMatrix();
		if(parent.userData.detailLevel){
    let rows=groups.get(type)
    if(!rows)groups.set(type,rows=new WallRows())
    rows.add(obj.matrix,c,layer,wall);return
   }
   if (!groups.has(type)) groups.set(type, []);
		groups.get(type).push([obj.matrix.clone(), c, layer]);
	}
	function side(e, base) {
 wall=e
		const put = (u, h, v, w, t, d, c, layer = 10, tilt = 0, roll = 0) => {
			const [x, z] = e.world(u, v);
			add("panel", x, base + h, z, w, t, d, e.angle, c, layer, tilt, roll);
		};
		put.prop = (
			name,
			u,
			h,
			v,
			w = 1,
			t = 1,
			d = 1,
			turn = 0,
			colour = 0xffffff,
		) => {
			const [x, z] = e.world(u, v);
			add(name, x, base + h, z, w, t, d, e.angle + turn, colour);
		};
		put.window = (u, h, v, w, t, seed, on, curtain) => {
			const [x, z] = e.world(u, v);
			add(
				"pane",
				x,
				base + h,
				z,
				w,
				t,
				1,
				e.angle + Math.PI,
				new T.Color(seed, on, curtain),
			);
		};
		return put;
	}
	function finish() {
		for (const [type, all] of groups) {
			// Street furniture spans the entire plateau. Split only large batches so
			// the camera, mirrors and shadow frustum reject offscreen neighbourhoods.
			if (!(all instanceof WallRows)&&["lantern", "seat", "urn"].includes(type) && all.length > 32) {
				const cells = new Map();
				for (const row of all) {
					const e = row[0].elements;
					const key = Math.floor(e[12] / 128) * 1024 + Math.floor(e[14] / 128);
					if (!cells.has(key)) cells.set(key, []);
					cells.get(key).push(row);
				}
				for (const rows of cells.values()) emit(type, rows);
			} else emit(type, all);
		}
		function emit(type, rows) {
			let geo = solids[type],
				mat = lighting?.solid ?? standard;
			if (type === "panel") {
				geo = cube.clone();
				mat = lighting?.panel ?? detail;
				geo.setAttribute(
					"finish",
					new T.InstancedBufferAttribute(
						rows instanceof WallRows ? rows.layers.slice(0,rows.length) : Float32Array.from(rows, (r) => r[2]),
						1,
					),
				);
			} else if (type === "pane") {
				geo = plane;
				mat = panes;
				geo.userData.shared = true;
			} else if (type === "glazing" || type === "leafglass") mat = glassMat;
			if (!geo) throw Error(type);
			const mesh = new T.InstancedMesh(geo, mat, rows.length);
   if(rows instanceof WallRows){
    mesh.instanceMatrix.array.set(rows.matrices.subarray(0,rows.length*16))
    mesh.instanceColor=new T.InstancedBufferAttribute(rows.colors.slice(0,rows.length*3),3)
   }else
			for (let i = 0; i < rows.length; i++) {
				mesh.setMatrixAt(i, rows[i][0]);
				mesh.setColorAt(i, new T.Color(rows[i][1]));
			}
			mesh.name = "pt:" + type;
			mesh.castShadow =
				mat !== glassMat &&
				![
					"pane",
					"sconce",
					"drain",
					"ironrail",
					"pull",
					"urn",
					"ski",
					"pendant",
					"cafe",
				].includes(type);
			mesh.receiveShadow = type !== "pane";
   if(parent.userData.detailLevel)filterWalls(mesh,rows,parent.userData.detailLevel)
			parent.add(mesh);
		}
	}
	return { side, finish, add };
}
// Standalone client and outdoor street client use the same reference exposure.
// The environment panorama has nearby trees. Keep its radiance for reflections
// only. The visible sky uses world directions, including at the zenith.
function winterDome() {
	const size = 256;
	const noise = new Uint8Array(size * size);
	let seed = 91479;
	for (let i = 0; i < noise.length; i++) {
		seed ^= seed << 13;
		seed ^= seed >>> 17;
		seed ^= seed << 5;
		noise[i] = seed >>> 24;
	}
	const field = new T.DataTexture(noise, size, size, T.RedFormat);
	field.wrapS = field.wrapT = T.RepeatWrapping;
	field.magFilter = T.LinearFilter;
	field.generateMipmaps = true;
	field.minFilter = T.LinearMipmapLinearFilter;
	field.needsUpdate = true;
	const material = new T.ShaderMaterial({
		uniforms: { cloudField: { value: field }, night: { value: 0 },
      sunDir:{value:new T.Vector3()}, zenith:{value:new T.Color()}, horizon:{value:new T.Color()},
      cloudLight:{value:new T.Color()}, cloudShade:{value:new T.Color()},
      warmth:{value:0}, clock:{value:0} },
		side: T.BackSide,
		depthWrite: false,
		toneMapped: false,
		vertexShader: `
   varying vec3 direction;
   void main(){
    direction=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_Position.z=gl_Position.w;
   }`,
		fragmentShader: `
   varying vec3 direction;
   uniform sampler2D cloudField;
   uniform float night,warmth,clock;
   uniform vec3 sunDir,zenith,horizon,cloudLight,cloudShade;
   float cloud(vec2 p){
    mat2 turn=mat2(1.61,1.33,-1.33,1.61);
    float result=0.,weight=.51;
    for(int i=0;i<6;++i){
     result+=texture2D(cloudField,p).r*weight;
     weight*=.51;
     p=turn*p+.33;
    }
    return result;
   }
   void main(){
    vec3 ray=normalize(direction);
    vec3 sun=sunDir;
    float mu=max(dot(sun,ray),0.);
    float elevation=max(0.,ray.y);
    vec3 base=mix(horizon,zenith,1.-exp(-3.85*elevation));
    float face=pow(mu,9.);
    base+=vec3(.51,.18,.035)*face*warmth;
    vec2 plane=ray.xz/(.19+elevation)+vec2(clock,-clock*.29)*.18;
    vec2 distortion=vec2(texture2D(cloudField,plane*.0064).r,texture2D(cloudField,plane*.0064+.24).r);
    plane+=.235*(distortion-.5);
    float stratus=cloud(plane*vec2(.0104,.0148)+.534);
    float cirrus=cloud(plane*vec2(.023,.036)+.247);
    float cover=smoothstep(.474,.796,stratus+.13*(cirrus-.5));
    float wisp=smoothstep(.49,.78,cirrus)*.225;
    vec3 lit=mix(cloudShade,cloudLight,clamp(.77-.53*cover+.36*face+.42*(cirrus-.5),0.,1.));
    float mask=smoothstep(.023,.32,elevation);
    float opacity=(cover*.86+wisp*(1.-cover))*mask;
    base=mix(base,lit,opacity);
    float glow=.19*face+.56*pow(mu,175.)+1.9*pow(mu,1800.);
    float disk=1.-smoothstep(.004,.006,length(ray-sun));
    base+=mix(vec3(1.,.915,.81),vec3(1.,.47,.16),warmth)*(glow+4.*disk)*(1.-opacity)*(1.-smoothstep(.37,.58,night));
    if(night>.8 && elevation>.025){
      vec3 moon=normalize(vec3(-.56,.30,-.79));
      float d=length(ray-moon);
      float halo=.014*exp(-d*27.)+.085*exp(-d*140.);
      vec2 cell=vec2(atan(ray.x,ray.z),asin(min(ray.y,1.)))*101.;
      vec2 uv=(floor(cell)+.5)/256.;
      float seed=texture2D(cloudField,uv, -10.).r;
      float star=step(.985,seed)*(1.-smoothstep(.025,.13,length(fract(cell)-.5)))*.145*smoothstep(.11,.34,elevation);
      base+=vec3(.7,.81,1.)*(halo+.92*(1.-smoothstep(.004,.006,d))+star)*smoothstep(.8,1.,night)*(1.-opacity);
    }
    gl_FragColor=vec4(base,1.);
    #include <colorspace_fragment>
   }`,
	});
	const dome = new T.Mesh(new T.SphereGeometry(1, 48, 24), material);
	dome.renderOrder = 999;
	dome.frustumCulled = false;
	return dome;
}

const environments = new WeakMap();
export function mountainLight(
	renderer,
	world,
	camera,
	sun,
	hemi,
	night,
	standalone = false,
	previousSky = null,
) {
	const eye = camera.position;
	const active =
		standalone || (eye.y > 350 && eye.x > 1310 && eye.z > 670 && eye.z < 1910);
	let state = environments.get(world);
	mountainHaze.value = active;
	if (!active) {
		if (state?.on) {
			world.environment = state.old;
			world.environmentIntensity = state.intensity;
			state.dome.visible = false;
			state.on = false;
			if (previousSky) previousSky.visible = true;
			Object.assign(sun.shadow.camera, state.shadow);
			sun.shadow.camera.updateProjectionMatrix();
			sun.shadow.autoUpdate = state.shadowAuto;
			sun.shadow.needsUpdate = true;
			state.center = null;
			sun.shadow.bias = state.bias;
			sun.shadow.normalBias = state.normalBias;
		}
		return false;
	}
	if (state && state.generation !== window.ride.generation) {world.remove(state.dome);state.env.dispose();state=null}
	if (!state) {
		const probe = sky.clone()
  if(window.ride.compact){
   const small=document.createElement('canvas')
   small.width=512;small.height=256
   small.getContext('2d').drawImage(sky.image,0,0,512,256)
   probe.source=new T.Source(small)
  }
		probe.mapping = T.EquirectangularReflectionMapping;
		probe.needsUpdate = true;
		const gen = new T.PMREMGenerator(renderer);
		const env = gen.fromEquirectangular(probe).texture;
		gen.dispose();
		probe.dispose();if(window.ride.compact)probe.image.width=probe.image.height=1;
		const dome = winterDome();
		world.add(dome);
		const { left, right, top, bottom, near, far } = sun.shadow.camera;
		state = {
			generation:window.ride.generation,dome,
			env,
			old: world.environment,
			intensity: world.environmentIntensity,
			shadow: { left, right, top, bottom, near, far },
			shadowAuto: sun.shadow.autoUpdate,
			bias: sun.shadow.bias,
			normalBias: sun.shadow.normalBias,
		};
		environments.set(world, state);
	}
	state.on = true;
	if (previousSky) previousSky.visible = false;
	const climate = world.userData.plateauClimate;
	const dark = climate?.night ?? Number(night);
	const u = state.dome.material.uniforms;
	const direction = u.sunDir.value;
	if (climate) {
		for (const key of ["horizon","zenith","cloudLight","cloudShade"]) u[key].value.copy(climate.skyColors[key]);
		direction.copy(climate.offset).normalize();
		u.warmth.value=climate.warmth;
		u.clock.value=climate.clock;
		world.fog.color.copy(climate.fog);
	} else {
		u.horizon.value.set(night?0x0b101a:0xc0d6e9);
		u.zenith.value.set(night?0x03050c:0x3478b9);
		u.cloudLight.value.set(night?0x141c29:0xf6f9ff);
		u.cloudShade.value.set(night?0x080d16:0x99b3cf);
		direction.set(...(night?[-.56,.30,-.79]:[0,.57,1])).normalize();
		u.warmth.value=0;
		world.fog.color.copy(u.horizon.value);
		hemi.color.set(night?0x92b0df:0xc4dcff);
		hemi.groundColor.set(night?0x657595:0xd0c9c3);
		hemi.intensity=night?.106:1.19;
		sun.color.set(night?0xb2caff:0xffedd6);
		sun.intensity=night?.051:3.16;
	}
	world.environment = state.env;
	world.environmentIntensity = .012 + .53*(1-dark)**2*(1-.46*u.warmth.value);
	state.dome.visible = true;
	state.dome.position.copy(eye);
	state.dome.scale.setScalar(camera.far * 0.85);
	u.night.value = dark;
	world.fog.near = 16;
	world.fog.far = 1680 - dark*1020 + Math.max(0, eye.y - 665) * 3.6;
	sun.castShadow = true;
	const r = standalone ? 49 : 43;
	if (standalone) {
		const size = window.ride.saver&&world.userData.fastGraphics?512:window.ride.touch ? (world.userData.fastGraphics ? 768 : 1024) : world.userData.fastGraphics ? 1024 : 2048;
		if (sun.shadow.mapSize.x !== size) {
			sun.shadow.mapSize.set(size, size);
			sun.shadow.map?.dispose();
			sun.shadow.map = null;
			sun.shadow.needsUpdate = true;
		}
		renderer.shadowMap.type = T.PCFShadowMap;
	}
	renderer.shadowMap.enabled = true;
	Object.assign(sun.shadow.camera, {
		left: -r,
		right: r,
		bottom: -r,
		top: r,
		near: 1,
		far: 235,
	});
	sun.shadow.camera.updateProjectionMatrix();
	sun.shadow.normalBias = 0.021;
	sun.shadow.bias = -0.00011;
	sun.shadow.radius = 2.3;
	const center = camera
		.getWorldDirection(new T.Vector3())
		.multiplyScalar(19)
		.add(eye);
	center.y = eye.y + 3;
	const shade = sun.shadow;
	if (
		!state.center ||
		state.center.distanceToSquared(center) > (window.ride.economy?(window.ride.reduced?9:7):3.2)**2 ||
		Math.abs(state.night-dark) > .025 ||
		state.direction.distanceToSquared(direction) > .000004 ||
		state.age < 6 ||
		performance.now() - (state.refresh ?? 0) > (standalone ? 650 : 80)
	) {
		state.refresh = performance.now();
		state.center = center;
		state.night = dark;
		state.direction = direction.clone();
		state.age = (state.age ?? 0) + 1;
		shade.needsUpdate = true;
	}
	shade.autoUpdate = !standalone && !world.userData.driving;
	sun.target.position.copy(state.center);
	sun.position.copy(state.center).addScaledVector(direction,118);
	return true;
}
