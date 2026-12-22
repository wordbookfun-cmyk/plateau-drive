import {roadworks} from "./roadworks.js?v=5.1"
import {assigned} from "./road-control.js?v=5.1"
import {createStations} from "./stations.js?v=5.1"
import {lotAt,contact as lotContact} from "./highway-model.js?v=5.1"
import {highway} from './highway.js?v=5.1'
import {nearest} from './highway-model.js?v=5.1'
import {mergeGeometries} from '/plateau-drive/three/examples/jsm/utils/BufferGeometryUtils.js';
import {alpinePrint} from './resort-brand.js?v=5.1';
import { alpineGlass, alpineWater, quayLights, surface, cinemaRequested } from './lighting.js?v=5.1';
import {makeResortFront,resortWalkway,hubFloor,hubSidewalkOwned,serviceIds} from './resort-front.js?v=5.1';
import {advertising,adTreeClear} from './valley-ads.js?v=5.1';
import {bistro,wayfinding,cityRestaurants,quickCatalog,marketSite} from './valley-rooms.js?v=5.1';
import { chairAt, terraceTables, terraceFloor } from './terrace-layout.js?v=5.1';
import * as T from 'three';
import { RoundedBoxGeometry } from '/plateau-drive/three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { resortSites, liftLine, olympiaCap } from '/plateau-drive/resort-layout.js?v=5.1';
import { rosa, approach } from '/plateau-drive/rosa-data.js?v=5.1';
import {busAt,busStops,carsAt} from '/plateau-drive/valley-transit.js?v=5.1';
import {lowerCorridor,valleyTerminal,terminalTrack} from '/plateau-drive/valley-lifts-data.js?v=5.1';
import {valleyFronts,valleyYards,furniture,freeStreetObject,auditedRoads,auditedRoadPlot,roadSurfaceClear,auditedRoadOffset,stationPlatform,marketServiceRoad,marketServiceCrossing,marketServiceWalk} from '/plateau-drive/valley-streets.js?v=5.1';
const { sin, cos, PI, atan2, hypot } = Math;

const [trackA,trackB]=approach.rails[0],trackLength=hypot(trackB[0]-trackA[0],trackB[1]-trackA[1]);
const rx=(trackB[0]-trackA[0])/trackLength,rz=(trackB[1]-trackA[1])/trackLength;
const stationXY=(u,v)=>[trackA[0]+u*rx+v*rz,trackA[1]+u*rz-v*rx];
const stationUV=(x,z)=>[(x-trackA[0])*rx+(z-trackA[1])*rz,(x-trackA[0])*rz-(z-trackA[1])*rx];
const bridgeA=approach.crossing[0],bridgeB=approach.crossing[1];
const bridgeLength=hypot(bridgeB[0]-bridgeA[0],bridgeB[1]-bridgeA[1]);
const bx=(bridgeB[0]-bridgeA[0])/bridgeLength,bz=(bridgeB[1]-bridgeA[1])/bridgeLength;
const bridgeXY=(u,v)=>[bridgeA[0]+u*bx-v*bz,bridgeA[1]+u*bz+v*bx];
const bridgeUV=(x,z)=>[(x-bridgeA[0])*bx+(z-bridgeA[1])*bz,-(x-bridgeA[0])*bz+(z-bridgeA[1])*bx];
const bridgeLandings=[3.75,bridgeLength-4.1], deckY=7.735;
const eastConnector=[bridgeXY(bridgeLandings[1],20),[-721,-960],[-706,-949],[-687,-940],[-671,-934],[-660,-929]];
const westConnector=[bridgeXY(bridgeLandings[0],20),[-799.7,-887.3],[-797.8,-881.2]];
const arrivalAprons=[[-908,-1013,10.7],[440,151,6.55],[-1011,-974,3.9],[-922.35,-1031.98,7.6],[-907.9,-1056.49,8.6]];
const apronTree=(x,z)=>adTreeClear(x,z)||arrivalAprons.some(([a,b,r])=>hypot(x-a,z-b)<r+.74);
const railClear=(x,z)=>{
  const [u,v]=stationUV(x,z);
  return u>-435&&u<186&&v> -41&&v<17 || Math.abs(u)<49&&v>9&&v<127;
};
const stationHall=(x,z)=>{
  const [u,v]=stationUV(x,z);
  return u>-27.7&&u<32.6&&v>10.5&&v<102 && (Math.abs(v-58)<5||Math.abs(u)<4.0);
};
export const railDepartures=Object.freeze([
  {from:'Сочи',n:'6012',arr:122,wait:37},{from:'Адлер',n:'6044',arr:684,wait:29},
  {from:'Аэропорт Сочи',n:'6028',arr:1330,wait:42},{from:'Сочи',n:'6016',arr:2104,wait:34},
  {from:'Адлер',n:'6052',arr:2942,wait:45},
]);
const railStart=-410,railStop=79,railApproach=73,railClearSeconds=78;
const smoothRail=q=>q*q*(3-2*q);
export function lastochkaAt(tick){
  const time=((tick%3600)+3600)%3600;
  for(const [index,run] of railDepartures.entries()){
    const elapsed=time-run.arr;
    if(elapsed < -railApproach || elapsed > run.wait+railClearSeconds)continue;
    let phase='Посадка',u=railStop;
    if(elapsed<0){phase='Прибывает';const q=(elapsed+railApproach)/railApproach;u=railStart+(railStop-railStart)*smoothRail(q);}
    else if(elapsed>=run.wait){phase='Отправился';u=railStop+(railStart-railStop)*smoothRail((elapsed-run.wait)/railClearSeconds);}
    return {index,run,u,phase,time};
  }
  return null;
}
function stationFloor(x,z){
	const [u,v]=stationUV(x,z);
	if(Math.abs(u)<3.1&&v>=4.19&&v<11.3)return Math.max(.12,Math.min(1.055,.12+(11.2-v)*.135));
	if(u>=-15.5&&u<=151.5&&v>=1.98&&v<=9.23)return 1.055;
	return null;
}
function bridgeFloor(x,z,y){
  const [u,v]=bridgeUV(x,z);
  if(v>=2.23&&v<=20.15&&bridgeLandings.some(a=>Math.abs(u-a)<1.51))return .075+(deckY-.075)*Math.max(0,Math.min(1,(19.6-v)/17.25));
  if(y>6.9&&u>1.63&&u<bridgeLength-1.9&&Math.abs(v)<2.54)return deckY;
  return null;
}

export function valley(root, glow, olympia=false, streets=false, alpine) {
	const streetCourts=[],garageStops=[],crossingStops=[],marketKiosks=[],fairStalls=[];
	let resortFront=null;
	const roadInfo={audit:{roads:auditedRoads.length,links:auditedRoads.filter(r=>r.end==='linked').length,before:auditedRoads.reduce((a,r)=>a+r.before,0),after:auditedRoads.reduce((a,r)=>a+r.after,0)},garages:0,garageOpen:0,arrival:0,departure:0,inside:0,signals:0,crossings:0,red:0,trees:0,facades:0,yielding:0,staticParked:0,garageTravel:{},garageAccess:{}};
	const courtClearance=[
		{x:-118.4083,z:-69.0299,a:1.17,l:10,w:4.01},
		{x:-66.3429,z:-36.0244,a:2.08,l:15,w:3.38}, {x:432.113,z:106.091,a:.4,l:13,w:5.22},
	];
	function unplannedInCourt(x,z){
		return streets&&([marketSite,...quickCatalog].some(d=>{
			const u=(x-d.x)*cos(d.a)-(z-d.z)*sin(d.a),v=(x-d.x)*sin(d.a)+(z-d.z)*cos(d.a);
			return Math.abs(u)<(d.w??19.0)+.65&&v> -(d.d??14.27)-.65&&v<(d.road??d.d+1.6)+.80;
		})||garageStops.some(g=>walkGap(x,z,[g.x,g.z],[g.roadX,g.roadZ])<17)||courtClearance.some(({x:a,z:b,a:t,l,w})=>
			Math.abs((x-a)*cos(t)+(z-b)*sin(t))<l&&Math.abs((z-b)*cos(t)-(x-a)*sin(t))<w));
	}

	const walkFixtures=new Map(), districtFixtures=new Map(), visualTrees=new Map(), cellSize=10;
	function logStreetTree(x,z,r){const k=walkKey(x,z);if(!visualTrees.has(k))visualTrees.set(k,[]);visualTrees.get(k).push([x,z,r]);}
	function clearOfCrown(x,z){for(const u of [-cellSize,0,cellSize])for(const v of [-cellSize,0,cellSize])for(const [a,b,r] of visualTrees.get(walkKey(x+u,z+v))??[])if((x-a)**2+(z-b)**2<r*r)return false;return true;}
	const walkKey=(x,z)=>Math.floor(x/cellSize)+','+Math.floor(z/cellSize);
	function courtSolid(x,z,r){
		if(!streets)return;
		const key=walkKey(x,z);
		if(!walkFixtures.has(key))walkFixtures.set(key,[]);
		walkFixtures.get(key).push([x,z,r]);
	}
	function reserveDistrictWalk(x,z,r){
		const key=walkKey(x,z);
		if(!districtFixtures.has(key))districtFixtures.set(key,[]);
		districtFixtures.get(key).push([x,z,r]);
	}
	const riverWater=streets?[...approach.river[0],...rosa.river[0],...rosa.river[1].slice().reverse(),...approach.river[1].slice().reverse()]:[...rosa.river[0],...rosa.river[1].slice().reverse()];
	const walkPolys=[...rosa.buildings.filter(b=>!streets||b.id!==742171309&&b.id!==3429951&&!serviceIds.has(b.id)).map(b=>b.outline),...approach.east.map(b=>b.outline),
		...(streets?[]:[approach.station]),approach.garage,approach.alpika,rosa.lake,riverWater,
		[[-12,75],[12,77],[12,85],[-12,83]],[[29,67],[45,65],[47,73],[29,75]],...(streets?[]:[[[-33,74],[-16,76],[-16,89],[-33,88]]]),
		...(streets?[]:[[[-20,-25],[20,-25],[20,-18],[-20,-18]]])]
		.map(p=>({p,l:Math.min(...p.map(([x])=>x)),r:Math.max(...p.map(([x])=>x)),
			t:Math.min(...p.map(([,z])=>z)),b:Math.max(...p.map(([,z])=>z))}));
	function walkGap(x,z,a,b){
		const dx=b[0]-a[0],dz=b[1]-a[1];
		const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
		return (x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2;
	}
	function hitPoly(x,z,r,{p,l,r:rr,t,b}){
		if(x<l-r||x>rr+r||z<t-r||z>b+r)return false;
		let inside=false;
		for(let i=0,j=p.length-1;i<p.length;j=i++){
			const a=p[j],b=p[i];
			if(r&&walkGap(x,z,a,b)<r*r)return true;
			if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
		}
		return inside;
	}
	const walkLinks=[...rosa.lanes,...rosa.roads,...approach.roads,...approach.service,...approach.walks,...(streets?[marketServiceRoad,marketServiceWalk,eastConnector,westConnector,[stationXY(0,3.3),stationXY(137,3.3)]]:[])]
		.flatMap(p=>p.slice(1).map((b,i)=>[p[i],b]));
	function kioskFloor(x,z){
		for(const h of fairStalls){
			const [u,v]=h.local(x,z);
			if(Math.abs(u)<2.57&&v> -1.85&&v<1.78)return .315;
			if(Math.abs(u-h.du)<.74&&v>=-2.29&&v<=-1.85)return .135;
		}
		for(const k of marketKiosks){
			const dx=x-k.x,dz=z-k.z,u=dx*cos(k.a)-dz*sin(k.a),v=dx*sin(k.a)+dz*cos(k.a);
			if(Math.abs(u)<2.07&&Math.abs(v)<1.63)return .324;
			if(Math.abs(u-k.door)<.57&&v>=-2.40&&v<=-1.63)return .224;
		}
		return null;
	}
	function walkFree(x,z,r=.32,eye=false,y=0){
 if(y>290){const h=lotContact(x,y,z,r);if(h)return !h.blocked}
 if(lotAt(x,z)){const t=lotContact(x,y,z,r);if(t)return !t.blocked}
        // The quay bends around a fir here. Only the eye needs crown clearance.
        if(eye&&streets&&x>212&&x<239&&z< -38&&z> -80&&!clearOfCrown(x,z))return false;
		for(const u of [-cellSize,0,cellSize])for(const v of [-cellSize,0,cellSize])for(const [a,b,c] of districtFixtures.get(walkKey(x+u,z+v))??[])if((x-a)**2+(z-b)**2<(c+r)**2)return false;
		const room=resortFront?.collision(x,z,r,eye);if(room!=null)return room;
		if(streets){const stair=bridgeFloor(x,z,y);if(stair!==null)return eye||Math.abs(stair-y)<1.15;}
		if(streets&&!eye){
			const [u,v]=stationUV(x,z),margin=r+.09;
			if(u>137-margin&&u<169+margin&&Math.abs(v+11.55)<margin ||
				u>149-margin&&u<169+margin&&Math.abs(v-10.64)<margin ||
				Math.abs(u-169)<margin&&v>-11.55-margin&&v<10.64+margin ||
				Math.abs(u-151.55)<margin&&v>2.23-margin&&v<9.26+margin)return false;
		}
		if(streets&&stationHall(x,z))return true;
		if(streets&&stationFloor(x,z)!==null){
			if(eye)return true;
			const [u,v]=stationUV(x,z);
			if(v>6.8&&v<8.1&&u>=-11-r&&u<=101+r&&hypot(u+11-8*Math.round((u+11)/8),v-7.47)<r+.19)return false;
			return !(Math.abs(v-8.29)<r+.34&&[25,49,81,102].some(q=>u>q-1.31-r&&u<q+2.1+r));
		}
		if(streets){const [u,v]=stationUV(x,z);if(u>=29&&u<61&&Math.abs(v-58)<7.35)return true;}
		if(streets){const [u,v]=stationUV(x,z);if(u> -30&&u<30&&v>11.2&&v<103.8)return false;if(!eye&&u> -143&&u<169&&(Math.abs(v)<2.15||Math.abs(v+8.15)<2.15))return false;}
		if(!Number.isFinite(x+z)||x< -1140||x>541||z<hillside(x,-1)+.5||z>hillside(x,1)-.5)return false;
		for(const h of fairStalls){
			const [u,v]=h.local(x,z),margin=r+(eye?.075:.10);
			if(Math.abs(u)>2.58+margin||v< -3.28-margin||v>2.04+margin)continue;
			const side=Math.abs(Math.abs(u)-2.40)<margin&&v>-1.67-margin&&v<1.66+margin;
			if(side&&!(h.index===0&&u>0&&Math.abs(v)<.57-r))return false;
			if(Math.abs(v+1.63)<margin&&(Math.abs(u-h.du)>.66-r||h.open<.64))return false;
			if(h.open>.01){
				const turn=h.open*1.58,hinge=h.du-.68;
				if(walkGap(u,v,[hinge,-1.72],[hinge+1.34*cos(turn),-1.72-1.34*sin(turn)])<(r+.064)**2)return false;
			}
			if(Math.abs(u)<2.55+margin&&v>1.17-margin&&v<1.88+margin)return false;
			if(u>-2.25-r&&u<.22+r&&v> -1.53-r&&v< -1.14+r)return false;
			// This shell owns its footprint: legacy plaza obstacle proxies must not seal its door.
			if(Math.abs(u)<2.36-margin&&v> -1.63+margin&&v<1.17-margin)return true;
			if(Math.abs(u-h.du)<.66-r&&v>=-3.20&&v<-.95&&(v< -1.63-margin||h.open>=.64))return true;
		}
		for(const k of marketKiosks){
			const u=(x-k.x)*cos(k.a)-(z-k.z)*sin(k.a),v=(x-k.x)*sin(k.a)+(z-k.z)*cos(k.a);
			if(Math.abs(u)>2.28+r||Math.abs(v)>1.71+r)continue;
			if(Math.abs(u)>2.05-r||v>.88-r)return false;
			if(v< -1.50+r&&(Math.abs(u-k.door)>.52-r||k.open<.55))return false;
			if(v> -1.35-r&&v< -.54+r&&Math.abs(u-(k.door>0?-1.25:1.33))<.61+r)return false;
		}
		if(!eye&&!(marketKiosks.some(k=>hypot(x-k.x,z-k.z)<7.5)||(x>-128&&x<80&&z>-45&&z<112)||streetCourts.some(k=>hypot(x-k.x,z-k.z)<16)||
			(x>181&&x<244&&z> -70&&z< -18)||walkLinks.some(([a,b])=>walkGap(x,z,a,b)<28**2)))return false;
		if(x*x+z*z<(2.35+r)**2)return false;
		const crossed=rosa.bridges.some(([a,b],i)=>walkGap(x,z,a,b)<((i===2?8.5:3.13)-r)**2);
		for(const p of walkPolys)if((p.p!==riverWater||!crossed)&&hitPoly(x,z,r,p))return false;
		if(eye)return true;
		for(const u of [-cellSize,0,cellSize])for(const v of [-cellSize,0,cellSize])
			for(const [a,b,c] of walkFixtures.get(walkKey(x+u,z+v))??[])if((x-a)**2+(z-b)**2<(c+r)**2)return false;
		return true;
	}

	let seed = 736;
	function rnd() {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296;
	}
	function painted(w, h, paint) {
		const c = document.createElement('canvas');
		c.width = w;
		c.height = h;
		paint(c.getContext('2d'));
		let surfaceCanvas=c;
		const cap=window.ride.compact?256:window.ride.touch?512:768; if(Math.max(w,h)>cap){
			const small=document.createElement('canvas'), k=cap/Math.max(w,h);
			small.width=Math.max(1,Math.round(w*k));small.height=Math.max(1,Math.round(h*k));
			small.getContext('2d').drawImage(c,0,0,small.width,small.height);
			surfaceCanvas=small;c.width=c.height=1;
		}
		const t = new T.CanvasTexture(surfaceCanvas);
		t.colorSpace = T.SRGBColorSpace;
		t.anisotropy = 4;
		t.wrapS = t.wrapT = T.RepeatWrapping;
		return t;
	}
	const stone = painted(1024, 1024, (c) => {
		c.fillStyle = '#827975';
		c.fillRect(0, 0, 1024, 1024);
		for (let j = 0; j < 32; j++)
			for (let i = -1; i < 16; i++) {
				const x = i * 64 + (j % 2) * 32,
					y = j * 32;
				c.fillStyle = 'hsl(' + (15 + rnd() * 14) + ' 14% ' + (58 + rnd() * 16) + '%)';
				c.fillRect(x + 1, y + 1, 62, 30);
				c.fillStyle = '#ffffff44';
				c.fillRect(x + 2, y + 2, 61, 1);
			}
		for (let i = 0; i < 120000; i++) {
			c.fillStyle = rnd() > 0.5 ? '#ffffff25' : '#19132423';
			c.fillRect(rnd() * 1024, rnd() * 1024, 2, 2);
		}
	});
	const paving = surface('pavers',{map:stone,color:streets?0xd4b2a1:0xe6b8a8},alpine,streets);
	const lit = new T.MeshBasicMaterial({ color: 0xffffff });
	const walls=[surface('plaster'),surface('masonry'),surface('wood')];
	const stucco = new T.MeshStandardMaterial({ roughness: 0.87 });
	const glass = new T.MeshStandardMaterial({ roughness: 0.19, metalness: 0.18 });
	if(alpine)alpineGlass(glass,alpine);
	const holidayLight=new T.MeshBasicMaterial({color:0xffffff});
	const cedar=new T.MeshLambertMaterial({color:0xffffff});
	const holidayHalo=new T.MeshBasicMaterial({map:glow,color:0xffb55d,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
	const bauble=new T.SphereGeometry(1,7,5);
	const wreathShape=new T.TorusGeometry(.71,.225,5,15);
	const holiday={bulbs:0,wreaths:0,strings:0};
	const metal = 0x323845,
		ivory = 0xffeed3,
		roof = 0x934135,
		snow = 0xe6edf8;
	const boxGeo = new T.BoxGeometry(),
		poleGeo = new T.CylinderGeometry(1, 1, 1, 10),
		firGeo = new T.ConeGeometry(1, 1, 7);
	const batches = new Map(),
		tmp = new T.Object3D(),
		lights = [],
		bulbs = [],
		ornaments=[];
	function put(x, y, z, w, h, d, color, angle = 0, geo = boxGeo, mat = stucco, tilt = 0, roll = 0,priority = false) {
 		const scale=Math.max(w,h,d),thin=Math.min(w,h,d),cross=w+h+d-scale-thin;
		// Keep the main panes and their surrounds with the building shell while
		// the smaller mullions and balcony rails stream in.
		const facade=geo===boxGeo&&h>=1.38&&w>=.62&&d<=.45&&y>1.3;
		const tier=facade?0:scale<.65||geo===boxGeo&&thin<.12&&cross<.42?1:scale<2.35||geo===boxGeo&&thin<.19&&cross<3.05?2:0;
		const grid=geo.name.startsWith("winter-fir-")?40:tier?64:192,cx=Math.floor(x/grid),cz=Math.floor(z/grid);
		const key = [geo.id,mat.id,cx,cz,tier,priority?1:0].join();
		if (!batches.has(key)) batches.set(key, { geo, mat, items: [],tier,priority,cx:(cx+.5)*grid,cz:(cz+.5)*grid });
		tmp.rotation.set(tilt, angle, roll, 'YXZ');
		tmp.position.set(x, y, z);
		tmp.scale.set(w, h, d);
		tmp.updateMatrix();
		batches.get(key).items.push([tmp.matrix.clone(), new T.Color(color)]);
	}
	function mesh(g, m, x = 0, y = 0, z = 0) {
		const o = new T.Mesh(g, m);
		o.position.set(x, y, z);
		root.add(o);
		o.receiveShadow = true;
		return o;
	}
	function slab(points, y, mat, repeat = 9) {
		const g = new T.ShapeGeometry(new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z))));
		const uv = g.attributes.uv;
		for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / repeat, uv.getY(i) / repeat);
		g.rotateX(-PI / 2);
		return mesh(g, mat, 0, y, 0);
	}
	function segment([x, z], [a, b]) {
		const w = hypot(a - x, b - z),
			angle = atan2(z - b, a - x);
		return {
			w,
			angle,
			at: (u, t = 0) => [x + cos(angle) * u + sin(angle) * t, z - sin(angle) * u + cos(angle) * t],
			block(u, y, t, dx, dy, dz, col, mat = stucco, tilt = 0) {
				put(
					x + cos(angle) * u + sin(angle) * t,
					y,
					z - sin(angle) * u + cos(angle) * t,
					dx,
					dy,
					dz,
					col,
					angle,
					boxGeo,
					mat,
					tilt,
				);
			},
		};
	}
	function strip(points, width, y, mat) {
		const pos = [],
			uv = [],
			idx = [];
		let len = 0;
		points.forEach(([x, z], i) => {
			const a = points[Math.max(0, i - 1)],
				b = points[Math.min(i + 1, points.length - 1)];
			const angle = atan2(b[1] - a[1], b[0] - a[0]);
			if (i) len += hypot(x - a[0], z - a[1]);
			for (const s of [-width / 2, width / 2]) {
				pos.push(x - s * sin(angle), y, z + s * cos(angle));
				uv.push(len / 9, s / 9);
			}
			if (i) {
				const k = i * 2;
				idx.push(k - 2, k - 1, k, k, k - 1, k + 1);
			}
		});
		const g = new T.BufferGeometry();
		g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
		g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
		g.setIndex(idx);
		g.computeVertexNormals();
		mesh(g, mat);
	}
	function sign(text, x, y, z, w, h, angle = 0, bg = '#213449', fg = '#ffe4a9') {
		const map = painted(1024, Math.round(1024*h/w), c=>wayfinding(c,w,h,text,'',bg,fg,'town'));
		const obj = mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }), x, y, z);
		obj.rotation.y = angle;
	}
	const display = painted(512, 512, (c) => {
		const g = c.createLinearGradient(0, 0, 0, 512);
		for (const [u, col] of [
			[0, '#633935'],
			[0.18, '#e88c55'],
			[0.4, '#ffd98f'],
			[0.89, '#a06449'],
			[1, '#563832'],
		])
			g.addColorStop(u, col);
		c.fillStyle = g;
		c.fillRect(0, 0, 512, 512);
		for (let j = 0; j < 4; j++) {
			const y = 275 + j * 53;
			for (let x = 0; x < 512; x += 13) {
				const h = rnd() * 30 + 10;
				c.fillStyle = ['#7b3737', '#835735', '#4a4435', '#c48555', '#47323a'][Math.floor(rnd() * 5)];
				c.fillRect(x, y - h, 11, h);
				c.fillStyle = '#ffda9544';
				c.fillRect(x + 2, y - h + 4, 7, 3);
			}
			c.fillStyle = '#493430';
			c.fillRect(0, y, 512, 8);
		}
		for (const x of [115, 395]) {
			c.fillStyle = '#4b3432';
			c.fillRect(x, 0, 4, 125);
			const light = c.createRadialGradient(x, 148, 5, x, 148, 105);
			light.addColorStop(0, '#fffadd');
			light.addColorStop(1, '#ffb03d00');
			c.fillStyle = light;
			c.fillRect(x - 105, 43, 210, 210);
			c.fillStyle = '#513331';
			c.beginPath();
			c.arc(x, 140, 38, PI, 2 * PI);
			c.fill();
		}
		c.fillStyle = '#e3f2ff24';
		c.beginPath();
		c.moveTo(0, 390);
		c.lineTo(470, 0);
		c.lineTo(512, 0);
		c.lineTo(512, 96);
		c.lineTo(0, 447);
		c.fill();
	});
	const curtain = painted(256, 256, (c) => {
		const g = c.createRadialGradient(113, 124, 20, 110, 110, 186);
		g.addColorStop(0, '#fff8ca');
		g.addColorStop(1, '#7b523d');
		c.fillStyle = g;
		c.fillRect(0, 0, 256, 256);
		for (let i = 0; i < 256; i++) {
			c.fillStyle =
				'rgba(56,26,21,' + (i < 54 || i > 195 ? 0.49 : 0.1) * (0.66 + 0.34 * sin(i * 0.36)) + ')';
			c.fillRect(i, 0, 1, 256);
		}
	});
	const boutique = new T.MeshBasicMaterial({ map: display }),
		drape = new T.MeshBasicMaterial({ map: curtain });
	const pine = painted(512, 1024, (c) => {
		c.fillStyle = '#463933';
		c.fillRect(246, 140, 20, 884);
		for (let j = 0; j < 440; j++) {
			const t = (440 - j) / 440,
				y = 21 + 835 * t;
			const w = (13 + 202 * t) * (0.44 + 0.6 * rnd()) * (j % 2 ? 1 : -1);
			const dy = 22 + t * 108 * rnd();
			for (let k = 0; k < 23; k++) {
				const u = k / 23,
					px = 256 + u * w,
					py = y + dy * (u - 0.41 * u * u);
				c.strokeStyle = ['#193739', '#294745', '#496456', '#2c4c49'][j % 4];
				c.lineWidth = 5 + 7 * t;
				c.beginPath();
				c.moveTo(px, py);
				c.lineTo(px + w * 0.13, py + 13 + t * rnd() * 44);
				c.stroke();
				if (rnd() < 0.64) {
					c.strokeStyle = ['#dae0e5', '#a5b6c8', '#f4f3ef'][j % 3];
					c.lineWidth = 2 + 5 * t;
					c.beginPath();
					c.moveTo(px, py - 4);
					c.lineTo(px + w * 0.098, py + 5 * t);
					c.stroke();
				}
			}
		}
	});
	const winterBark=painted(512,768,c=>{
		let state=595;
		function branch(x,y,len,a,level){
			const t=hash(state++,91),b=a+.29*(t-.5);
			const u=x+len*sin(b),v=y-len*cos(b);
			c.beginPath();
			c.moveTo(x,y);
			c.quadraticCurveTo(x+len*.43*sin(a),y-len*.47*cos(a),u,v);
			c.lineCap='round';
			c.lineWidth=.83+level*level*.22;
			c.strokeStyle=level>4?'#514945':'#756960';
			c.stroke();
			if(level<4 || Math.abs(a)>.3){
				c.strokeStyle=t>.42?'#e0e3eb':'#b2b9c3';
				c.lineWidth=.87+level*.5;
				c.stroke();
			}
			if(level===0)return;
			branch(u,v,len*(.68+t*.16),b*.82,level-1);
			branch(u,v,len*(.53+t*.24),b+.63-t*.27,level-1);
			if(level>1)branch(u,v,len*(.74-t*.23),b-.31-t*.47,level-1);
		}
		branch(255,767,180,0,8);
	});
	const twigs=new T.MeshLambertMaterial({map:winterBark,alphaTest:.29,side:T.DoubleSide});
	const needles = new T.MeshLambertMaterial({ map: pine, side: T.DoubleSide, alphaTest: 0.46 });
	const card = new T.PlaneGeometry();
	const contact = new T.MeshBasicMaterial({
		map: glow,
		transparent: true,
		opacity: 0.61,
		color: 0x1b2338,
		depthWrite: false,
	});
	function shadow(x, z, w, d, a = 0) {
		put(x, 0.034, z, w, d, 1, 0xffffff, a, card, contact, -PI / 2);
	}
	function bench(x, z, a, pairedBin, floor=0) {
		if(streets&&!pairedBin){
			if(!freeStreetObject(x,z,1.50))return;
			pairedBin=[2.02,-2.02,2.48,-2.48].map(d=>[x+d*cos(a),z-d*sin(a)]).find(([u,v])=>freeStreetObject(u,v,.34));
			if(!pairedBin)return;
		}
		for(const d of [-1.0,-.5,0,.5,1.0])courtSolid(x+d*cos(a),z-d*sin(a),.35);
		const frame = segment(
			[x - 1.3 * cos(a), z + 1.3 * sin(a)],
			[x + 1.3 * cos(a), z - 1.3 * sin(a)],
		);
		const block=(u,y,...args)=>frame.block(u,floor+y,...args);
		for (const u of [0.24, 2.36]) {
			block(u, 0.27, 0, 0.1, 0.54, 0.67, metal);
			block(u, 0.77, -0.32, 0.08, 0.72, 0.08, metal);
		}
		for (let j = 0; j < 4; j++) {
			block(1.3, 0.55, -0.24 + j * 0.16, 2.6, 0.09, 0.13, 0x904933);
			block(1.3, 0.68 + j * 0.14, -0.27, 2.6, 0.11, 0.08, 0x904933);
		}
		put(x,floor+.034,z,4.4,1.9,1,0xffffff,a,card,contact,-PI/2);
		if(streets){
			const [bx,bz]=pairedBin??[x+2.02*cos(a),z-2.02*sin(a)];
			if(freeStreetObject(bx,bz,.34)){
				courtSolid(bx,bz,.29);
				put(bx,floor+.405,bz,.269,.78,.269,0x3e4848,a,poleGeo);
				put(bx,floor+.81,bz,.288,.096,.288,0x66695d,a,poleGeo);
				put(bx,floor+.866,bz,.196,.014,.196,0x21282c,a,poleGeo);
				put(bx,floor+.101,bz,.285,.124,.285,0x534c42,a,poleGeo);
				for(let j=0;j<9;j++){const t=j*PI*2/9;put(bx+cos(t)*.268,floor+.42,bz+sin(t)*.268,.028,.61,.039,0x8a735c,-t);}
				put(bx,floor+.034,bz,1.15,1.2,1,0xffffff,a,card,contact,-PI/2);
			}
		}
	}
	if(streets)for(const b of furniture)bench(b.x,b.z,b.angle,[b.binX,b.binZ]);
	if(!streets)for (const [x, z, a] of [
		[-13, 19, 3.14],
		[19, 19, 3.14],
		[34, 14, 2.95],
		[59, 10, 2.85],
		[70, 6, 2.85],
		[-17, -10, 0],
		[24, -9, 0.14],
		[200, -47, 0],
		[210, -46, 0],
	])
		bench(x, z, a);

	function festive(e,a,b,y,off=0,drop=.17,trim=false){
		if(!streets||b-a<.65)return;
		const len=b-a,steps=Math.min(70,Math.max(4,Math.ceil(len/(trim?.29:.42))));
		const line=t=>y-drop*Math.sin(PI*t);
		for(let j=0;j<steps;j++){
			const t=(j+.5)/steps,h=line(t),u=a+t*len,[x,z]=e.at(u,off);
			const rot=(line((j+1)/steps)-line(j/steps))/(len/steps);
			put(x,h+.033,z,len/steps+.032,trim?.075:.023,trim?.088:.027,trim?(j%3===0?0x45553a:0x30483a):0x4a4038,e.angle,boxGeo,cedar,0,Math.atan(rot));
			if(j%2===0||!trim){
				const col=j%7===0?0xf6bc77:j%5===0?0xffe9ba:0xfbd49b;
				put(x,h-.037,z,.098,.109,.100,col,e.angle,bauble,holidayLight);
				if(j%2===0)put(x,h-.045,z,.35,.35,1,0xffffff,e.angle,card,holidayHalo);
				holiday.bulbs++;
			}
			if(trim&&j%9===1)put(x,h-.081,z,.102,.117,.102,j%3===0?0xb68c54:0x95433d,e.angle,bauble,stucco);
		}
		holiday.strings++;
	}
	function wreath(x,y,z,r,angle=0){
		if(!streets)return;
		put(x,y,z,r,r,r*.44,0x334e39,angle,wreathShape,cedar);
		for(let i=0;i<10;i++){
			const t=2*PI*i/10,u=.71*r*cos(t);
			put(x+u*cos(angle)+.075*sin(angle),y+.71*r*sin(t),z-u*sin(angle)+.075*cos(angle),.052,.061,.058,i%3===0?0xb64f42:0xeccc8a,angle,bauble,i%4===0?holidayLight:stucco);
		}
		holiday.wreaths++;
	}
 	function lantern(x, z) {
		courtSolid(x,z,.30);
		shadow(x, z, 2, 2);
		lights.push([x, 3.8, z]);
		put(x, 1.92, z, 0.063, 3.84, 0.063, metal, 0, poleGeo);
		for (const [h, r, l] of [
			[0.43, 0.16, 0.86],
			[0.1, 0.29, 0.2],
			[1, 0.19, 0.075],
			[3.56, 0.23, 0.11],
			[4.19, 0.33, 0.09],
			[4.5, 0.05, 0.22],
		])
			put(x, h, z, r, l, r, metal, 0, poleGeo);
		put(x, 3.87, z, 0.21, 0.56, 0.21, 0xffd185, 0, poleGeo, lit);
		put(x, 4.32, z, 0.4, 0.32, 0.4, metal, 0, firGeo);
		for (let i = 0; i < 4; i++)
			put(x + 0.21 * sin(i * 1.57), 3.88, z + 0.21 * cos(i * 1.57), 0.028, 0.64, 0.028, metal);
	}
	const tiles = surface('pavers',{map:stone,color:0xd1a18c},alpine,streets);
	slab(
		[
			[-1500, -1500],
			[1500, -1500],
			[1500, 1500],
			[-1500, 1500],
		],
		-5,
		new T.MeshLambertMaterial({ color: 0xd9e4f2 }),
	);
	// The quays end at the banks. Water sits four metres below the deck.
	const [n,s]=rosa.river.map((bank,i)=>[...approach.river[i],...bank]);
	n.push(...approach.bend[0],[1240,499],[1650,522]);
	s.push(...approach.bend[1],[1231,549],[1650,580]);
	n.unshift([-1700,-1620],[-1300,-1492]);
	s.unshift([-1700,-1550]);
	const powder=painted(512,512,c=>{
		const img=c.createImageData(512,512);
		for(let i=0;i<512*512;i++){
			const v=229+hash(i,3)*15+noise(i%512/21,Math.floor(i/512)/21)*10;
			img.data.set([v-12,v-5,v,255],4*i);
		}
		c.putImageData(img,0,0);
	});
	const land = alpine
		? new T.MeshStandardMaterial({map:powder,bumpMap:powder,bumpScale:.08,roughness:.91})
		: new T.MeshLambertMaterial({map:powder});
	if(alpine){
		const sparkle=painted(512,512,c=>{
			const img=c.createImageData(512,512);
			for(let i=0;i<512*512;i++){
				const x=i%512,y=Math.floor(i/512),grain=hash(i,3);
				const drift=noise(x/26,y/26);
				const edge=Math.sin(Math.PI*x/511)**2*Math.sin(Math.PI*y/511)**2;
				const relief=128+edge*((drift-.5)*.58+(grain-.5)*.18)*255;
				img.data.set([relief,relief,relief,255],i*4);
			}
			c.putImageData(img,0,0);
		});
		sparkle.colorSpace=T.NoColorSpace;sparkle.repeat.set(5,5);
		land.bumpMap=sparkle;land.bumpScale=.067;
	}
	slab([...n,[1700,-1900],[-1700,-1900]],-.08,land,22);
	slab([...s,[1650,1400],[-1700,1400]],-.08,land,22);
	// Paved courtyards, cleared walks and snow on the outside of each block.
	const courtyard=surface('pavers',{color:0xd2bdb1,map:stone},alpine,streets);
	for(const b of rosa.buildings){
		strip([...b.outline,b.outline[0]],streets?6.8:9,-.049,courtyard);
	}
	// The white lines were uncovered ground between the paving meshes.
	const winterWalk={quays:[],market:[],patches:0,maxDrift:0};
	const winterFlora={fir:0,beds:0,plantClusters:0,planterSnow:0,tubs:0,garlands:0,treeLights:0,fullCrowns:0};
	const bankOffset=(bank,j,t)=>{
		const p=bank[j],a=bank[Math.max(0,j-1)],b=bank[Math.min(bank.length-1,j+1)];
		return segment(a,b).at(hypot(p[0]-a[0],p[1]-a[1]),t);
	};
	for(const [i,bank] of rosa.river.entries()){
		const side=i?1:-1;
		strip(bank.map((_,j)=>bankOffset(bank,j,side*3.6)),7.5,-.038,paving);
		if(streets){
			const inland=bank.map((_,j)=>bankOffset(bank,j,side*8.15));
			strip(inland,7.05,-.044,paving);
			winterWalk.quays.push({side,nodes:inland.length,width:11.82});
		}
	}
	if(streets){
		const {x,z,a,w,d}=marketSite,c=cos(a),ss=sin(a);
		const at=(u,v)=>[x+u*c+v*ss,z-u*ss+v*c];
		const start=[at(-w-3.05,d+4.30),at(w+2.6,d+4.30)];
		const target=start.map(([x,z])=>{
			let gap=Infinity,point;
			for(const bank of rosa.river)for(let k=1;k<bank.length;k++){
				const [u,v]=bank[k-1],[a,b]=bank[k],dx=a-u,dz=b-v;
				const q=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));
				const px=u+dx*q,pz=v+dz*q,l=hypot(x-px,z-pz);
				if(l<gap){gap=l;point=[px+(x-px)*5.5/l,pz+(z-pz)*5.5/l];}
			}
			return point;
		});
		const plaza=[at(-w-2.85,d+1.15),at(w+2.45,d+1.15),start[1],target[1],target[0],start[0]];
		slab(plaza,-.052,paving,9).name='winter-market-plaza';
		winterWalk.market=plaza;
		const vertices=[],uvs=[],colors=[],triangles=[];
		const snow=new T.MeshStandardMaterial({map:powder,bumpMap:land.bumpMap??powder,bumpScale:.038,roughness:.96,vertexColors:true});
		const shadeA=new T.Color(0xa6a7a5),shadeB=new T.Color(0xffffff);
		const bridges=rosa.bridges.flatMap(p=>p.slice(1).map((b,j)=>[p[j],b]));
		const bankSpan=rosa.river.flatMap((line,side)=>line.slice(1).map((b,j)=>[line[j],b,side?1:-1]));
		const open=(x,z,r)=>roadSurfaceClear(x,z,r)&&freeStreetObject(x,z,Math.min(.22,r))&&
			bridges.every(([a,b])=>walkGap(x,z,a,b)>10**2);
		function drift(e,u,v,len,width,height,key){
			const base=vertices.length/3,rows=window.ride.compact?6:10,cols=window.ride.compact?4:6,center=e.at(u,v);
			if(!open(...center,width*.5)||!open(...e.at(u-len*.41,v),width*.44)||!open(...e.at(u+len*.41,v),width*.44))return;
			for(let j=0;j<=rows;j++){
				const q=j/rows,ridge=Math.sin(PI*q)**.67;
				const wobble=(noise(key*.09,q*3.8)-.5)*.24*ridge;
				for(let k=0;k<=cols;k++){
					const t=k/cols*2-1;
					const [x,z]=e.at(u+(q-.5)*len,v+wobble+t*width*.5*Math.max(.04,ridge)*(1+(hash(key+3*j,k)-.5)*.25));
					const body=(1-Math.abs(t)**1.8)**1.4*ridge;
					const y=-.045+height*body*(.75+.28*noise(x*2.7,z*2.7));
					vertices.push(x,y,z);uvs.push(x/2.5,z/2.5);
					const c=shadeA.clone().lerp(shadeB,.43+body*.48+hash(key+j,k)*.075);
					colors.push(c.r,c.g,c.b);
					if(j&&k){
						const b=base+j*(cols+1)+k,a=b-cols-2;
						triangles.push(a,a+1,b-1,a+1,b,b-1);
					}
				}
			}
			winterWalk.patches++;winterWalk.maxDrift=Math.max(winterWalk.maxDrift,height);
		}
		for(const [j,[a,b,side]] of bankSpan.entries()){
			const e=segment(a,b);
			if(e.w<3.6)continue;
			for(let u=2.2,i=0;u<e.w-1.6;u+=4.5+hash(j,i++)*5.5){
				const key=j*41+i,v=side*(.98+hash(key,41)*.37);
				drift(e,u,v,Math.min(e.w*.45,2.1+hash(key,3)*4.1),.53+hash(key,5)*.88,.104+hash(key,7)*.168,key);
			}
		}
		const fore=segment(start[0],start[1]);
		for(const [i,u] of [1.4,4.7,fore.w-4.1,fore.w-1.25].entries()){
			drift(fore,u,-.42,1.05+hash(i,8)*1.5,.61,.077+hash(i,3)*.10,1511+i);
		}
		if(vertices.length){
			const g=new T.BufferGeometry();
			g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
			g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
			g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
			g.setIndex(triangles);g.computeVertexNormals();
			const crust=mesh(g,snow);
			crust.name='winter-quay-snowdrifts';crust.receiveShadow=true;
		}
	}
	slab(
		[
			[-47, -20],
			[41, -20],
			[44, 17],
			[12, 23],
			[-22, 21],
			[-48, 15],
		],
		0.002,
		tiles,
		7,
	);
	slab(
		[
			[-140, 25],
			[-92, 45],
			[-49, 54],
			[-5, 58],
			[27, 58],
			[66, 51],
			[78, 80],
			[55, 114],
			[-86, 115],
			[-129, 70],
		],
		-0.025,
		paving,
	);
	strip(
		s.map(([x, z]) => [x, z + 2.6]),
		streets?.14:.38,
		-0.013,
		streets?courtyard:new T.MeshLambertMaterial({ color: ivory }),
	);
	strip(rosa.lanes[1],11,streets?-.037:-.006,tiles);

	for(const lane of rosa.lanes)strip(lane,9,streets?-.032:.008,paving);
	const watermap = painted(1024, 512, (c) => {
		c.fillStyle = '#42677b';
		c.fillRect(0, 0, 1024, 512);
		for (let i = 0; i < 14800; i++) {
			c.strokeStyle = rnd() < 0.48 ? '#142d4059' : '#bde6da40';
			c.lineWidth = 0.6 + rnd() * 3;
			const x = rnd() * 1024,
				y = rnd() * 512;
			c.beginPath();
			c.moveTo(x, y);
			c.quadraticCurveTo(x + 12, y - 7, x + rnd() * 57, y + rnd() * 6);
			c.stroke();
		}
		for (let i = 0; i < 620; i++) {
			const x = rnd() * 1024,
				y = rnd() * 512;
			for (let k = 0; k < 8; k++) {
				c.fillStyle = '#fbffffaa';
				c.fillRect(x + rnd() * 18, y + rnd() * 6, 1 + rnd() * 8, 1.2);
			}
		}
	});
	const water = new T.MeshPhongMaterial({
		map: watermap,
		bumpMap: watermap,
		bumpScale: 0.092,
		specular: 0x9ec9cf,
		shininess: 46,
		vertexColors:true,
	});
	const gravel = new T.DodecahedronGeometry(1, 0);
	const foam = new T.MeshLambertMaterial({ transparent: true, opacity: 0.63, depthWrite: false });
	for (let i = 0; i < 1750; i++) {
		const u = rnd(),
			x = -129 + u * 94;
		const z = 8 + u * 34 + sin(u * 6) * 4 + (rnd() - 0.5) * (1 + 6 * sin(PI * u) ** 3);
		const r = 0.1 + rnd() * 0.68;
		put(
			x,
			-3.96 + rnd() * 0.34,
			z,
			r,
			0.42 * r,
			r * 0.69,
			[0x485453, 0x697367, 0x807663, 0x485966][i % 4],
			rnd(),
			gravel,
		);
		if (i % 5 === 0) put(x - r, -3.813, z, r * 1.86, 0.043, r * 0.51, 0xe3f0ef, 0, gravel, foam);
	}
	for (const [k, bank] of [n, s].entries())
		for (let i = 1; i < bank.length; i++) {
			const { w, at } = segment(bank[i - 1], bank[i]);
			for (let j = 0; j < w * 1.61; j++) {
				const [x, z] = at(rnd() * w, (k ? -1 : 1) * (0.5 + rnd() ** 2 * 2.7));
				const r = 0.27 + rnd() * 0.83;
				put(
					x,
					-3.87 + rnd() * 0.21,
					z,
					r,
					0.56 * r,
					r * 0.76,
					rnd() < 0.7 ? 0x59645b : 0x3e4e41,
					rnd(),
					gravel,
				);
			}
		}

	// Use arc length along both banks. Texture ripples bend with the channel
	// instead of sliding across the valley in world-X.
	const bankUV=points=>{
		let length=0;
		const stations=points.map(([x,z],i)=>{
			if(i)length+=hypot(x-points[i-1][0],z-points[i-1][1]);
			return {x,z,length};
		});
		const times=stations.map(p=>p.length/length);
		const at=t=>{
			const i=times.findIndex(v=>v>=t);
			const a=stations[Math.max(0,i-1)],b=stations[Math.max(0,i)];
			const u=i<=0?0:(t-times[i-1])/(times[i]-times[i-1]);
			return [a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u];
		};
		return {times,at};
	};
	const aBank=bankUV(n),bBank=bankUV(s);
	const pct=[...new Set([...aBank.times,...bBank.times])].sort((a,b)=>a-b);
	const pos=[],uv=[],tri=[],riverTint=[],bankDistance=[];
	const banksMix=[0,.085,.29,.71,.915,1];
	const winterShore=[0xa9c7ca,0x94b5b7,0xa6bac3,0xb3c7d6,0x9cb7bc,0xb6d0cf].map(c=>new T.Color(c));
	let along=0,prev;
	pct.forEach((v,i)=>{
		const a=aBank.at(v),b=bBank.at(v),mid=a.map((x,j)=>(x+b[j])*.5);
		if(prev)along+=hypot(mid[0]-prev[0],mid[1]-prev[1]);
		prev=mid;
		const width=hypot(a[0]-b[0],a[1]-b[1]);
		for(const [k,u] of banksMix.entries()){
			pos.push(a[0]+(b[0]-a[0])*u,-3.85,a[1]+(b[1]-a[1])*u);
			uv.push(along/18,u*width/20);
			bankDistance.push(Math.min(u,1-u)*width);
			riverTint.push(...winterShore[k].clone().multiplyScalar(.94+.105*Math.sin(v*143+k*.5)).toArray());
			if(i&&k){const j=i*banksMix.length+k,m=j-banksMix.length;tri.push(m-1,m,j-1,m,j,j-1);}
		}
	});
	const river=new T.BufferGeometry();
	river.setAttribute('position',new T.Float32BufferAttribute(pos,3));
	river.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
	river.setAttribute('color',new T.Float32BufferAttribute(riverTint,3));
	river.setAttribute('bankDistance',new T.Float32BufferAttribute(bankDistance,1));
	river.setIndex(tri);river.computeVertexNormals();
	const cinemaRiver=mesh(river,water);
	const lakeTexture=watermap.clone();
	lakeTexture.needsUpdate=true;
	const stillWater=water.clone();
	stillWater.map=lakeTexture;stillWater.bumpMap=lakeTexture;stillWater.bumpScale=.082;stillWater.vertexColors=false;
	if(alpine){alpineWater(water,alpine);alpineWater(stillWater,alpine,true);}
	slab(
		[
			[37, -5],
			[66, -10],
			[103, -19],
			[105, -7],
			[61, 6],
			[38, 11],
		],
		0.004,
		paving,
	);
	slab(rosa.lake, 0.01, stillWater, 26);
	for (const [k, bank] of [n, s].entries())
		for (let i = 1; i < bank.length; i++) {
			const { w, block, at } = segment(bank[i - 1], bank[i]);
			block(w / 2, -2.36, 0, w + 0.55, 4.8, 1, 0x665f58,walls[1]);
			block(w / 2, -2.82, 0, w + 0.55, 0.27, 1.25, 0x7d7462);
			for(let j=1.8;j<w-1;j+=4.4){const tint=hash(i+j,k+8);
				if(tint>.43)block(j,-2.65,(k?-1:1)*.51,1.4+1.8*tint,.072,.34,0xd6dfe5);
			}
			if(bank[i][0]<-735 || bank[i][0]>523)continue;
			const steps = Math.ceil(w / 2.5);
			for (let j = 0; j < steps; j++) {
				const u = ((j + 0.5) * w) / steps,
					[x, z] = at(u);
				if (
					rosa.bridges.some(([[a, b], [c, d]], l) => {
						const dx = c - a,
							dz = d - b,
							u = ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz);
						return u >= 0 && u <= 1 && hypot(x - a - dx * u, z - b - dz * u) < (l === 2 ? 9.5 : 3.8);
					})
				)
					continue;
				block(u, 0.22, 0, w / steps + 0.05, 0.42, 0.68, 0xb7a695);
				block(u, 0.78, 0, 0.14, 1, 0.14, metal);
				for (const y of [0.53, 1.17, 1.26]) block(u, y, 0, w / steps + 0.04, 0.07, 0.085, metal);
				for (let v = -3; v <= 3; v++) block(u + (v * w) / steps / 7, 0.83, 0, 0.035, 0.68, 0.035, metal);
				if (j % 6 === 0 && w > 7){
					const [lx,lz]=at(u,k?1:-1);
					lantern(lx,lz);
					if(streets&&x>-552&&x<426)for(let j=0;j<22;j++){
						const t=j/22,a=t*PI*6,q=.15-.051*t,px=lx+q*cos(a),pz=lz+q*sin(a),y=.95+1.95*t;
						put(px,y,pz,.113,.13,.108,0x50664c,0,bauble,cedar);
						if(j%2===0){put(px,y+.014,pz,.064,.069,.064,0xffd39c,0,bauble,holidayLight);holiday.bulbs++;}
					}
				}
				if(streets&&x>-549&&x<429){
					const edge=segment(bank[i-1],bank[i]),span=w/steps;
					festive(edge,Math.max(.08,u-span*.46),Math.min(w-.075,u+span*.48),1.30,k?.23:-.23,.12,j%3===0);
				}
			}
		}
	// Clip railings independently against both banks. The routing line includes the
	// approaches on the plazas, whereas the parapets stop at the retaining walls.
	function crossing(edge, bank, t) {
		const [x, z] = edge.at(0, t),
			c = cos(edge.angle),
			s = sin(edge.angle);
		for (let j = 1; j < bank.length; j++) {
			const [a, b] = bank[j - 1],
				[u, v] = bank[j],
				dx = u - a,
				dz = v - b;
			const k = ((x - a) * s + (z - b) * c) / (dx * s + dz * c);
			if (k >= 0 && k <= 1) {
				const dist = (a + k * dx - x) * c - (b + k * dz - z) * s;
				if (dist >= -2 && dist <= edge.w + 2) return dist;
			}
		}
		return t > 0 ? 0 : edge.w;
	}
	const bronze = 0xad8653;
	const knot = new T.TorusGeometry(0.242, 0.027, 4, 16);
	const pennants = [];
	const banners = ['#196b8e', '#bf3452', '#4460a4'].map(
		(color) =>
			new T.MeshStandardMaterial({
				side: T.DoubleSide,
				map: painted(128, 512, (c) => {
					c.fillStyle = color;
					c.fillRect(0, 0, 128, 512);
					c.fillStyle = '#ffefd7';
					c.fillRect(8, 0, 2, 512);
					c.fillRect(118, 0, 2, 512);
					c.beginPath();
					c.moveTo(20, 99);
					c.lineTo(50, 53);
					c.lineTo(62, 68);
					c.lineTo(74, 41);
					c.lineTo(109, 99);
					c.fill();
					c.translate(52, 125);
					c.rotate(PI / 2);
					c.font = 'bold 43px Georgia';
					c.fillText('РОЗА ХУТОР', 0, 0, 344);
				}),
			}),
	);
	function flag(x, z, a, hue) {
		put(x, 3.8, z, 0.055, 7.6, 0.055, metal, 0, poleGeo);
		put(x, 7.71, z, 0.117, 0.117, 0.117, bronze, 0, gravel);
		put(x + 0.62 * cos(a), 7.42, z - 0.62 * sin(a), 1.42, 0.066, 0.066, metal, a);
		const g = new T.PlaneGeometry(1.09, 4, 6, 12);
		const banner = mesh(g, banners[hue], x + 0.62 * cos(a), 5.39, z - 0.62 * sin(a));
		banner.rotation.y = a;
		pennants.push(g.attributes.position);
	}
	for (const [i, [a, b]] of rosa.bridges.entries()) {
		const edge = segment(a, b),
			{ at, block, angle } = edge,
			d = i === 2 ? 19 : 7.6;
		const span = (z) => {
			const u = crossing(edge, n, z),
				v = crossing(edge, s, z);
			return [Math.min(u, v), Math.max(u, v)];
		};
		const [start, end] = span(0),
			len = end - start;
		strip([a, b], d, 0.016, paving);
		block((start + end) / 2, -0.54, 0, len + 0.76, 1.08, d, 0x6a5651);
		for (const side of [-1, 1]) {
			const z = side * (d / 2 - 0.23),
				[from, to] = span(z),
				w = to - from,
				mid = from + w / 2;
			block(mid, -0.71, z, w + 0.45, 1.29, 0.55, 0x695352);
			for (const [y, h, r, col] of [
				[-0.19, 0.28, 0.8, 0xbb9a81],
				[-0.43, 0.13, 0.67, 0x4c3b39],
				[-1.28, 0.17, 0.74, 0x967769],
				[0.128, 0.25, 0.6, 0xc0ad99],
				[1.23, 0.1, 0.152, metal],
				[1.31, 0.052, 0.143, bronze],
				[0.36, 0.097, 0.097, metal],
				[1.05, 0.059, 0.073, metal],
			]) {
				block(mid, y, z, w, h, r, col);
			}
			for (const v of [1.01, 1.25, d * 0.27]) block(mid, 0.022, z - side * v, w, 0.011, 0.11, 0xf2d5a5);
			const spans = i === 2 ? 6 : 8;
			for (let j = 0; j <= spans; j++) {
				const u = from + (j * w) / spans;
				for (const [y, h, r, col] of [
					[0.62, 1.21, 0.56, 0x93786b],
					[0.19, 0.36, 0.78, 0xc5ac91],
					[1.18, 0.24, 0.71, 0xab8b78],
					[1.35, 0.124, 0.79, ivory],
				]) {
					block(u, y, z, r, h, r, col);
				}
				if (j % 2 === 0) lantern(...at(u, z));
				else if (i === 2) flag(...at(u, z), angle + (side < 0 ? PI : 0), (j - 1) / 2);
				if (j === spans) continue;
				const unit = w / spans;
				for (let k = 1; k < 16; k++) block(u + (k * unit) / 16, 0.73, z, 0.043, 0.93, 0.052, metal);
				for (let k = 0; k < 8; k++) {
					const [x, v] = at(u + ((k + 0.5) * unit) / 8, z);
					put(x, 0.723, v, 1, 1, 1, k % 2 ? metal : bronze, angle, knot);
				}
				if (i !== 2) continue;
				for (let k = 0; k < 32; k++) {
					const f = k / 32,
						y = 1.18 - 0.48 * sin(PI * f),
						[x, v] = at(u + f * unit, z + side * 0.155);
					put(x, y, v, 0.198, 0.136, 0.164, k % 3 ? 0x244337 : 0x30513d, angle, gravel);
					if (k % 2 === 0)
						put(x, y + 0.094, v + side * 0.09, 0.065, 0.065, 0.065, 0xffc15d, angle, gravel, lit);
				}
			}
			for (const f of [-1, 1]) {
				const u = mid + f * (w / 2 - 0.73);
				block(u, -2.14, z - side * 0.49, 1.7, 4.2, 1.75, 0x77615b);
				for (let j = 0; j < 12; j++) {
					const t = (j + 0.5) / 12,
						depth = 0.068 + 2.42 * t ** 3;
					block(
						mid + f * (w / 2 - 1.42) * t,
						-1.29 - depth * 0.5,
						z,
						(w - 2.84) / 24 + 0.05,
						depth,
						0.53,
						0x564744,
					);
				}
			}
		}
	}

	// The continuous low annex on Lavanda has three independent entrances.
	const doors = [],
		showcases = [];
	const shopTypes = [
		['bakery', 'ПЕКАРНЯ', 0x943e31, '#89392d', '#f6c176'],
		['bookshop', 'КНИЖНАЯ  ЛАВКА', 0x214d48, '#163d38', '#bf916c'],
		['giftshop', 'ПОДАРКИ', 0x385476, '#2b405b', '#c4cade'],
	];
	function shopGlass(index, flip) {
		const map = painted(512, 384, (c) => {
			const bg = c.createLinearGradient(0, 0, 0, 384);
			bg.addColorStop(0, '#503434');
			bg.addColorStop(0.4, shopTypes[index][4]);
			bg.addColorStop(1, '#533533');
			c.fillStyle = bg;
			c.fillRect(0, 0, 512, 384);
			if (flip) {
				c.scale(-1, 1);
				c.translate(-512, 0);
			}
			const palette = ['#71352b', '#415055', '#e5b967', '#882638', '#347976', '#da7849', '#f3d9b2'];
			for (const x of [126, 379]) {
				const aura = c.createRadialGradient(x, 93, 0, x, 93, 155);
				aura.addColorStop(0, '#fff6b8');
				aura.addColorStop(1, '#ffb25f00');
				c.fillStyle = aura;
				c.fillRect(x - 160, -60, 320, 320);
				c.fillStyle = '#422824';
				c.fillRect(x - 2, 0, 4, 70);
				c.beginPath();
				c.arc(x, 70, 31, PI, 2 * PI);
				c.fill();
				c.fillStyle = '#fff5cf';
				c.fillRect(x - 29, 71, 58, 4);
			}
			for (let y = 340; y >= 140; y -= index === 2 ? 108 : 72) {
				for (let x = 0; x < 505; ) {
					const col = palette[Math.floor(rnd() * palette.length)];
					if (index === 1) {
						const w = 9 + rnd() * 17,
							h = 31 + 26 * rnd();
						c.fillStyle = '#302221';
						c.fillRect(x, y - h, w, h);
						c.fillStyle = col;
						c.fillRect(x + 2, y - h, w - 2, h);
						c.fillStyle = '#ffe199';
						c.fillRect(x + 3, y - h + 5, w - 5, 2);
						c.fillRect(x + 3, y - 9, w - 5, 2);
						x += w;
					} else if (index === 0) {
						const r = 22 + rnd() * 15;
						c.fillStyle = '#8c4522';
						c.beginPath();
						c.ellipse(x + r, y - 16, r, 20, -0.26, 0, PI * 2);
						c.fill();
						c.fillStyle = rnd() > 0.4 ? '#ec9e44' : '#d68439';
						c.beginPath();
						c.ellipse(x + r, y - 20, r - 2, 15, -0.26, 0, PI * 2);
						c.fill();
						for (let n = -1; n <= 1; n++) {
							c.fillStyle = '#ffde93';
							c.beginPath();
							c.ellipse(x + r + 11 * n, y - 24, 3, 11, -0.62, 0, PI * 2);
							c.fill();
						}
						x += r * 2 + 4;
					} else {
						const w = 37 + rnd() * 47,
							h = 31 + 43 * rnd();
						c.fillStyle = col;
						c.fillRect(x, y - h, w, h);
						c.fillStyle = '#352537';
						c.fillRect(x, y - h + 7, w, 4);
						c.fillStyle = '#ffe1a1';
						c.fillRect(x + w * 0.43, y - h, 8, h);
						for (const a of [-1, 1]) {
							c.beginPath();
							c.ellipse(x + w * 0.5 + a * 9, y - h - 5, 11, 5, a * -0.43, 0, PI * 2);
							c.fill();
						}
						x += w + 9;
					}
				}
				c.fillStyle = '#3b2825';
				c.fillRect(0, y, 512, 11);
				c.fillStyle = '#d99151';
				c.fillRect(0, y, 512, 3);
			}
			c.fillStyle = '#9ecae445';
			c.beginPath();
			c.moveTo(20, 0);
			c.lineTo(269, 0);
			c.lineTo(63, 384);
			c.lineTo(0, 384);
			c.fill();
		});
		const m = new T.MeshBasicMaterial({ map });
		showcases.push(m);
		return m;
	}
	const frontage = segment([-31.37, 86.95], [-77.07, 78.86]);
	function storefront(j) {
		const { at, block, angle } = frontage;
		const [id, label, paint, bg] = shopTypes[j],
			width = frontage.w / 3,
			u = width * (j + 0.5);
		const [x, z] = at(u, 1.58);
		const entrance = new T.Mesh(new T.BoxGeometry(width, 5, 0.45), new T.MeshBasicMaterial());
		entrance.visible = false;
		entrance.position.set(x, 2.52, z);
		entrance.rotation.y = angle;
		entrance.userData.shop = id;
		root.add(entrance);
		doors.push(entrance);
		block(u, 2.17, 0.92, width, 4.36, 1.18, paint);
		block(u, 0.29, 1.52, width, 0.58, 0.21, 0x443336);
		block(u, 4.86, 0.94, width, 0.25, 1.73, metal);
		for (const y of [0.53, 3.54, 4.63]) block(u, y, 1.56, width, 0.126, 0.31, bronze);
		for (const side of [-1, 1]) {
			const v = u + side * 4.32;
			block(v, 1.99, 1.6, 5.63, 2.69, 0.2, 0x251d25);
			block(v, 2, 1.74, 5.33, 2.51, 0.1, ivory, shopGlass(j, side > 0));
			for (let i = -1; i <= 1; i++) block(v + i * 1.35, 2, 1.84, 0.077, 2.6, 0.12, paint);
			block(v, 2.79, 1.86, 5.55, 0.085, 0.12, paint);
			block(v, 0.71, 1.79, 5.85, 0.13, 0.69, ivory);
			for (let k = 0; k < 15; k++) {
				const dx = v + (k - 7) * 0.4,
					col = k % 2 || j === 1 ? paint : 0xffe6bc;
				block(dx, 3.22, 2.43, 0.41, 0.13, 1.86, col, stucco, 0.32);
				block(dx, 2.83, 3.29, 0.405, 0.28, 0.09, col);
			}
			block(v, 2.68, 3.3, 6, 0.053, 0.1, bronze);
			for (const off of [1.24, 7.39]) {
				const f = u + side * off;
				block(f, 1.93, 1.76, 0.36, 3.41, 0.4, paint);
				for (const y of [0.36, 0.61, 3.17, 3.39]) block(f, y, 1.75, 0.48, 0.115, 0.56, bronze);
			}
			const p = u + side * 0.51;
			block(p, 1.63, 1.65, 1, 3.19, 0.18, 0x39251d);
			block(p, 1.96, 1.79, 0.83, 2.19, 0.13, 0xedc697, drape);
			block(p, 2.49, 1.89, 0.9, 0.085, 0.05, paint);
			block(p - side * 0.32, 1.3, 1.9, 0.064, 0.43, 0.105, bronze);
			block(p, 0.47, 1.78, 0.72, 0.56, 0.14, paint);
			const [lx, lz] = at(u + side * 1.23, 2.09);
			put(lx, 2.3, lz, 0.132, 0.52, 0.132, 0xffd385, 0, poleGeo, lit);
			put(lx, 2.64, lz, 0.268, 0.24, 0.268, metal, 0, firGeo);
			block(u + side * 1.23, 2.05, 1.95, 0.36, 0.078, 0.5, metal);
		}
		block(u, 0.06, 2.16, 2.81, 0.12, 1.72, 0xbcaa98);
		block(u, 0.132, 2.16, 1.88, 0.04, 1.26, paint);
		const [sx, sz] = at(u, 1.79);
		sign(label, sx, 4.08, sz, j === 1 ? 9.47 : 7.6, 1.12, angle, bg, '#ffe0a2');
		const [ax, az] = at(u - 2.61, 4.33);
		block(u - 2.61, 0.68, 4.33, 1.15, 1.36, 0.18, 0x73503b);
		const [mx, mz] = at(u - 2.61, 4.47);
		sign(['КОФЕ', 'АТЛАС', 'СУВЕНИРЫ'][j], mx, 0.88, mz, 1.03, 0.54, angle, '#203c37', '#fff0cc');
		shadow(ax, az, 2.35, 1.33, angle);
		shadow(x, z, 19, 7, angle);
	}
	for (let j = 0; j < 3; j++) storefront(j);

	// The southern elevation is continuous across the three wings of the town hall.
	const dark = 0x203142,
		cream = 0xfff0d7,
		plaster = 0xe7d2ab,
		slate = 0x343d48;
	const round = new T.SphereGeometry(1, 12, 8);
	const archGeo = new T.CylinderGeometry(1, 1, 1, 20, 1, false, -PI / 2, PI);
	function arch(x, y, z, w, h, ang = 0, frame = cream, material = glass, color = dark, depth = 0.24) {
		// semicircle in local XY with the straight edge at the springing line
		for (const [d, c, m, r] of [
			[0, frame, stucco, w * 0.5 + 0.15],
			[0.06, color, material, w * 0.5],
		]) {
			const u = x + sin(ang) * d,
				v = z + cos(ang) * d;
			put(u, y + (h - w * 0.5) / 2, v, r * 2, h - w * 0.5, depth, c, ang, boxGeo, m);
			put(u, y + h - w * 0.5, v, r, depth, r, c, ang, archGeo, m, -PI / 2);
		}
	}
	function elevation(x, z, a, y, w, depth, h, col) {
		put(x, y, z, w, h, depth, col, a);
	}
	const cx = -1,
		cz = -25.15;
	function tier(y, w, h, d, c) {
		put(cx, y, cz, w, h, d, c,0,boxGeo,c===plaster?walls[0]:stucco);
	}
	if(streets)tier(18.28,12,27.44,12,plaster);
	else tier(16,12,32,12,plaster);
	for (const [y, w, h, c] of [
		[0.5, 12.7, 1, cream],
		[4.92, 12.66, 0.35, cream],
		[30.4, 12.36, 0.24, cream],
		[31.81, 12.79, 0.24, cream],
		[32, 13.43, 0.22, cream],
		[32.31, 13.67, 0.43, slate],
		[32.59, 13.69, 0.13, cream],
		[33.74, 13.4, 0.15, cream],
		[36.06, 8.52, 5.23, plaster],
		[38.56, 9.12, 0.28, cream],
		[38.81, 9.26, 0.19, slate],
		[41.51, 4.58, 5.42, plaster],
		[44.26, 5, 0.25, cream],
		[44.55, 5.22, 0.21, slate],
	])
		if(!streets||y>1)tier(y, w, h, w, c);
	for (const side of [-1, 1])
		for (const v of [-1, 1]) {
			put(cx + side * 5.87, 15.46, cz + v * 5.87, 0.39, 30.28, 0.39, 0xdac7ac);
			put(cx + side * 6.28, 33.38, cz + v * 6.28, 0.58, 1.58, 0.58, cream);
			put(cx + side * 6.28, 34.36, cz + v * 6.28, 0.29, 0.39, 0.29, cream, 0, round);
		}
	const dial = painted(768, 768, (c) => {
		c.translate(384, 384);
		for (const [r, col] of [
			[384, '#a69078'],
			[370, '#fff0d6'],
			[354, '#776052'],
			[338, '#533f36'],
			[273, '#ddc6a9'],
			[258, '#ede5d0'],
			[167, '#b67346'],
			[152, '#37657a'],
			[85, '#d59d57'],
		]) {
			c.fillStyle = col;
			c.beginPath();
			c.arc(0, 0, r, 0, PI * 2);
			c.fill();
		}
		c.font = 'bold 56px Georgia';
		c.textAlign = 'center';
		for (let i = 0; i < 60; i++) {
			c.fillStyle = '#21313a';
			c.fillRect(-3, -266, 6, i % 5 ? 7 : 15);
			c.rotate(PI / 30);
		}
		for (let i = 1; i <= 12; i++) {
			c.fillStyle = '#233144';
			c.fillText(String(i), 208 * sin((i * PI) / 6), 19 - 208 * cos((i * PI) / 6));
			c.save();
			c.rotate((i * PI) / 6);
			c.strokeStyle = '#ffebcc';
			c.lineWidth = 7;
			c.beginPath();
			c.ellipse(0, -306, 71, 26, 0, 0, PI * 2);
			c.stroke();
			c.fillStyle = '#ffe2ad';
			c.beginPath();
			c.arc(0, -306, 13, 0, PI * 2);
			c.fill();
			c.beginPath();
			c.moveTo(0, -146);
			c.lineTo(22, -72);
			c.lineTo(-22, -72);
			c.fill();
			c.restore();
		}
	});
	const dialMat = new T.MeshBasicMaterial({ map: dial });
	const clockAxes = [];
	for (let i = 0; i < 4; i++) {
		const a = (i * PI) / 2;
		const at = (u, d) => [cx + sin(a) * d + cos(a) * u, cz + cos(a) * d - sin(a) * u];
		for (const [r, t, col] of [
			[3.46, 6.03, cream],
			[3.32, 6.12, metal],
			[3.21, 6.22, null],
		]) {
			const [x, z] = at(0, t),
				clock = mesh(new T.CircleGeometry(r, 64), col ? stucco.clone() : dialMat, x, 25.33, z);
			if (col) clock.material.color.set(col);
			clock.rotation.y = a;
		}
		const [xx, zz] = at(0, 6.28);
		const pivot = new T.Group();
		pivot.position.set(xx, 25.33, zz);
		pivot.rotation.y = a;
		root.add(pivot);
		clockAxes.push(pivot);
		const rim = mesh(new T.TorusGeometry(3.55, 0.19, 8, 36, PI), stucco, xx, 25.33, zz);
		rim.rotation.y = a;
		for (const u of [-4.25, 3.98]) {
			const [x, z] = at(u, 6.02);
			arch(x, 14.57, z, 1.05, 3.48, a);
			arch(x, 7.23, z, 1.05, 3.48, a);
		}
		for (const [base, count, w, height, d] of [
			[34.02, 5, 1.13, 3.82, 4.23],
			[39.18, 3, 0.89, 4.82, 2.29],
		]) {
			for (let j = 0; j < count; j++) {
				const [x, z] = at((j - (count - 1) * 0.5) * w * 1.38, d);
				arch(x, base, z, w, height, a, cream, glass, 0x243849);
			}
		}
		for (let j = -9; j <= 9; j++) {
			const [x, z] = at(j * 0.65, 6.13);
			put(x, 31.12, z, 0.24, 1.27, 0.46, cream, a);
			const [u, v] = at(j * 0.65, 6.52);
			put(u, 33.17, v, 0.081, 1.09, 0.081, slate);
		}
	}
	put(cx, 48.25, cz, 0.095, 7.58, 0.095, metal, 0, poleGeo);
	put(cx, 44.94, cz, 0.4, 0.49, 0.4, 0xc79962, 0, round);
	sign('РОЗА ХУТОР', cx, streets?20.55:20.87, streets?-18.68:-19, 8.24, streets?1.03:1.48, 0, '#e7d2ab', '#202833');
	if(!streets)for (const x of [-3, 0, 3]) {
		arch(cx + x, 0.1, -19, 2.45, 4.48, 0, cream, boutique, 0xffdba8);
		put(cx + x, 1.94, -18.72, 0.1, 3.75, 0.14, metal);
		put(cx + x, 3, -18.72, 2.45, 0.09, 0.13, metal);
	}
	for (const side of [-1, 1]) {
		const x = cx + side * 13.9;
		elevation(x, -26.91, 0, streets?8.82:6.52, 15.78, 14.04, streets?8.52:13.12, 0xe8dbc4);
		for (const [y, h, d] of [
			[0.37, 0.64, 1],
			[4.84, 0.42, 1.1],
			[5.38, 0.13, 0.76],
			[8.95, 0.32, 0.9],
			[12.74, 0.23, 0.7],
			[13.07, 0.21, 1.1],
		])
			if(!streets||y>1)put(x, y, -19.88, 16.22, h, d, cream);
		if(!streets)for (let row = 0; row < 8; row++) put(x, 0.59 + row * 0.53, -19.86, 15.86, 0.043, 0.12, 0xa69783);
		for (let j = -2; j <= 2; j++) {
			const u = x + j * 3;
			if(!streets){
			arch(u, 0.14, -19.69, 2.41, 4.2, 0, cream, boutique, 0xffe6be, 0.32);
			put(u, 1.73, -19.41, 0.11, 3.24, 0.13, metal);
			put(u, 2.93, -19.41, 2.4, 0.13, 0.13, metal);
			}
			for (const y of [5.51, 9.54]) {
				arch(u, y, -19.84, 1.75, 2.8);
				put(u, y + 1.24, -19.57, 0.08, 2.48, 0.08, 0xa29076);
				put(u, y + 1.86, -19.57, 1.68, 0.085, 0.085, 0xa29076);
				put(u, y - 0.11, -19.72, 2.21, 0.17, 0.55, cream);
			}
		}
		for (const d of [-1, 1])
			put(x, 14.8, -26.93 + d * 3.57, 16.43, 0.31, 8.4, slate, 0, boxGeo, stucco, d * 0.43);
		const e = x + side * 7.9;
		const gable = new T.Shape();
		gable.moveTo(-7.24, 13.07);
		gable.lineTo(7.24, 13.07);
		gable.lineTo(0, 16.33);
		const end = mesh(
			new T.ShapeGeometry(gable),
			new T.MeshStandardMaterial({ color: 0xe8dbc4, side: T.DoubleSide }),
			e,
			0,
			-26.93,
		);
		end.rotation.y = (side * PI) / 2;
		for (const y of [0.37, 4.84, 8.95, 13.07]) put(e, y, -26.93, 0.62, 0.27, 14.53, cream);
		for (let j = -1; j <= 1; j++) {
			for (const y of (streets?[5.51,9.54]:[0.14,5.51,9.54]))
				arch(
					e + side * 0.06,
					y,
					-26.93 + 3.51 * j,
					y < 1 ? 2.41 : 1.75,
					y < 1 ? 4.2 : 2.8,
					(side * PI) / 2,
					cream,
					y < 1 ? boutique : glass,
					y < 1 ? 0xffdbac : dark,
				);
		}
		put(x, 16.46, -26.93, 16.63, 0.24, 0.31, slate);
		for (let i = -1; i <= 1; i++)
			arch(x + i * 4.51, 13.82, -21.89, 1.54, 1.44, 0, slate, glass, dark, 2.87);
		shadow(x, -19.8, 25, 8);
	}
	// Hipped mansards built per street frontage. Short returns keep their parapets.
	const winterRoof=surface('snow',{color:snow,side:T.DoubleSide});
	const roofColors=new Map();
	function mansard(edge, h, tile, step) {
		const { w, angle, at, block } = edge;
		const run = Math.min(w * 0.38, 6.6),
			rise = run * 0.85;
		const verts = [];
		function point(u, v, y) {
			const [x, z] = at(u, -v);
			return [x, h + y, z];
		}
		const a = point(-0.46, -0.46, 0),
			b = point(w + 0.46, -0.46, 0),
			c = point(w - run, run, rise),
			d = point(run, run, rise),
			e = point(0, run * 2, 0),
			f = point(w, run * 2, 0);
		for (const p of [a, b, c, a, c, d, e, a, d, b, f, c, f, e, d, d, c, f]) verts.push(...p);
		const g = new T.BufferGeometry();
		g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
		g.computeVertexNormals();
		// Project each face along the eaves, including the triangular end slopes.
		const uv=[];
		for(let i=0;i<verts.length;i+=3){
			const [x,z]=at(0,0);
			const along=(verts[i]-x)*cos(angle)-(verts[i+2]-z)*sin(angle);
			const across=(verts[i]-x)*sin(angle)+(verts[i+2]-z)*cos(angle);
			const end=i>=18&&i<36;
			uv.push((end?across:along)/3.6,(verts[i+1]-h)/3.2);
		}
		g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
		if(!roofColors.has(tile))roofColors.set(tile,surface('slate',{color:tile,side:T.DoubleSide}));
		const m=mesh(g,roofColors.get(tile));
		m.castShadow = true;
		block(w / 2, h + rise, -run, w - run * 2 + 0.1, 0.23, 0.27, snow);
		const cover=g.clone();
		const positions=cover.attributes.position;
		for(let i=0;i<positions.count;i++){
			const y=positions.getY(i)-h;
			positions.setY(i,h+y*1.085-.27);
		}
		mesh(cover,winterRoof);
		for (let u = 3; u < w - 2; u += step) {
			block(u, h + 1.14, -1.7, 1.57, 2.38, 2.36, 0xeedbc1);
			block(u, h + 1.28, -0.48, 1.07, 1.6, 0.15, metal);
			for (const s of [-1, 1]) {
				const [x, z] = at(u + s * 0.48, -1.71);
				put(x, h + 2.6, z, 1.36, 0.16, 2.8, tile, angle, boxGeo, stucco, 0, -s * 0.75);
			}
		}
	}
	// Instance fully volumetric plants in the walkable foreground, not leaf cards.
	const gardenMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.87,side:T.DoubleSide});
	const gardenSnow=new T.MeshStandardMaterial({color:0xe4e9ec,roughness:.91,bumpMap:land.bumpMap??powder,bumpScale:.018});
	const planterStone=surface('masonry',{color:0xffffff});
	const softSnowGeo=new T.SphereGeometry(.5,16,10);
	const snowPts=softSnowGeo.attributes.position;
	for(let i=0;i<snowPts.count;i++){
		const x=snowPts.getX(i),y=snowPts.getY(i),z=snowPts.getZ(i),a=atan2(z,x);
		const edge=1+.09*sin(a*5+.4)+.065*cos(a*7);
		snowPts.setXYZ(i,x*edge,y*(.91+.12*sin(x*17+z*9)),z*edge);
	}
	softSnowGeo.computeVertexNormals();
	const VX=(x,y,z)=>new T.Vector3(x,y,z);
	function plantAssembly(){
		const positions=[],colors=[],faces=[];
		const add=(v,c)=>{
			positions.push(v.x,v.y,v.z);
			const a=new T.Color(c);colors.push(a.r,a.g,a.b);
			return positions.length/3-1;
		};
		function spindle(start,end,width,depth,cols,palette,seed){
			const dir=end.clone().sub(start).normalize(),side=new T.Vector3().crossVectors(VX(0,1,0),dir);
			if(side.lengthSq()<.001)side.set(1,0,0);else side.normalize();
			const up=new T.Vector3().crossVectors(dir,side).normalize();
			const base=positions.length/3;
			for(let row=0;row<3;row++)for(let j=0;j<cols;j++){
				const t=row/2,r=[.56,1,.065][row],a=j*2*PI/cols;
				const jag=1+(hash(seed,j+row*7)-.5)*.24;
				const point=start.clone().lerp(end,t).addScaledVector(side,width*cos(a)*r*jag).addScaledVector(up,depth*sin(a)*r);
				add(point,palette[(row*7+j*3+seed)%palette.length]);
				if(row){
					const ia=base+(row-1)*cols+j,ib=base+(row-1)*cols+(j+1)%cols,ic=ia+cols,id=ib+cols;
					faces.push(ia,ic,ib,ic,id,ib);
				}
			}
		}
		function leaf(start,end,width,palette,seed){
			const dir=end.clone().sub(start).normalize(),side=VX(-dir.z,0,dir.x).normalize();
			const mid=start.clone().lerp(end,.58),ridge=mid.clone().add(VX(0,width*.37,0));
			const i=add(start,palette[0]);
			add(mid.clone().addScaledVector(side,width),palette[seed%palette.length]);
			add(ridge,palette[(seed+1)%palette.length]);
			add(mid.clone().addScaledVector(side,-width*.88),palette[(seed+2)%palette.length]);
			add(end,palette[0]);faces.push(i,i+1,i+2,i,i+2,i+3,i+1,i+4,i+2,i+2,i+4,i+3);
		}
		function finish(name){
			const g=new T.BufferGeometry();
			g.name=name;g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
			g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(faces);g.computeVertexNormals();
			return g;
		}
		return {spindle,leaf,finish};
	}
	function buildWinterFir(seed,full=false){
		const a=plantAssembly(),bark=[0x675242,0x755c49,0x544235],green=[0x294838,0x294d3f,0x345843,0x3e6047,0x244137,0x42624c],
			snow=[0xc4d2d7,0xdee8ea,0xd4e0e4,0xe7ebeb,0xb7c9d0];
		const at=t=>VX(.029*t*t*(seed-1),t,.022*t*t*(seed===1?-1:1));
		a.spindle(at(0),at(.68),.018,.017,7,bark,seed);
		a.spindle(at(.54),at(.99),.011,.010,6,bark,seed+7);
		for(let tier=0;tier<10;tier++){
			const f=tier/10,yy=.18+f*.82,many=tier<6?7:tier<8?6:5;
			for(let j=0;j<many;j++){
				const salt=seed*1000+tier*41+j,ang=j*2*PI/many+tier*.83+seed*.71+(hash(salt,3)-.5)*.42;
				const rad=(.235*(1-f)**.82+.016)*( .83+.30*hash(salt,4));
				const start=at(yy+(hash(salt,2)-.5)*.067);
				const tip=start.clone().add(VX(sin(ang)*rad, -.039*(1-f)+hash(salt,5)*.027,cos(ang)*rad));
				a.spindle(start,tip,.012*(1-f)+.003,.008,5,bark,salt);
				const mid=start.clone().lerp(tip,.14).add(VX(0,.01,0));
				a.spindle(mid,tip.clone().lerp(start,.04).add(VX(0,.012,0)),.033*(1-f)+.012,.025*(1-f)+.010,7,green,salt+81);
				if(tier<8){
					const inAng=ang+.32,branch=start.clone().lerp(tip,.20).add(VX(0,.033*(1-f),0));
					const inside=branch.clone().add(VX(sin(inAng)*rad*.53,.012,cos(inAng)*rad*.53));
					a.spindle(branch,inside,.022*(1-f)+.006,.013,6,green,salt+37);
				}
				for(let k=0;k<4;k++){
					const t=(k+1)/5.5,part=start.clone().lerp(tip,t);
					const dir=ang+(k%2?1:-1)*(.73-.21*t);
					const span=rad*(.47-.22*t)*(.8+.34*hash(salt,k+8));
					const twig=part.clone().add(VX(sin(dir)*span,.009+.019*hash(salt,k+18),cos(dir)*span));
					a.spindle(part,twig,.022*(1-f)+.005,.014*(1-f)+.002,6,green,salt+k);
					for(let l=0;l<2;l++){
						const q=part.clone().lerp(twig,(l+2)/4),p=q.clone().add(VX(sin(dir+(l-1)*.84)*span*.37,.010,cos(dir+(l-1)*.84)*span*.37));
						a.leaf(q,p,.009+span*.07,green,salt+k+l);
					}
					if(hash(salt,k+23)>.46){
						const driftA=part.clone().lerp(twig,.16).add(VX(0,.011+.006*(1-f),0));
						const driftB=part.clone().lerp(twig,.90).add(VX(0,.012+.006*(1-f),0));
						a.spindle(driftA,driftB,.015*(1-f)+.004,.0055+(1-f)*.003,6,snow,salt+k);
					}
				}
			}
		}
				for(let j=0;j<7;j++){
			const ang=j*2.39+seed,tip=at(.963+j*.006).add(VX(sin(ang)*.024,.012,cos(ang)*.024));
			a.spindle(at(.895+j*.013),tip,.011,.008,5,green,seed+j+12);
		}
		if(full)for(let k=0;k<11;k++){
			const f=k/11,y=.205+.743*f,rad=.213*(1-f)**.92+.012;
			for(let j=0;j<5;j++){
				const key=100+seed*77+k*13+j,theta=k*1.72+j*2*PI/5+seed*.8;
				const start=at(y+(hash(key,5)-.5)*.045);
				const tip=start.clone().add(VX(sin(theta)*rad,-.024*(1-f)+hash(key,9)*.018,cos(theta)*rad));
				a.spindle(start,tip,.045*(1-f)+.008,.025*(1-f)+.007,7,green,key);
				const q=start.clone().lerp(tip,.33).add(VX(0,.019*(1-f)+.01,0));
				if(j%2===0)a.spindle(q,tip.clone().lerp(q,.12).add(VX(0,.008,0)),.023*(1-f)+.005,.0075,6,snow,key);
				for(let l=-1;l<=1;l+=2){
					const p=start.clone().lerp(tip,.58),r=rad*.34,angle=theta+l*.84;
					a.leaf(p,p.clone().add(VX(sin(angle)*r,.012,cos(angle)*r)),.017*(1-f)+.009,green,key+l);
				}
			}
		}
		return a.finish((full?'winter-fir-full-':'winter-fir-volume-')+seed);
	}
	const firDetail=Array.from({length:3},(_,seed)=>buildWinterFir(seed));
	const festiveFirDetail=Array.from({length:3},(_,seed)=>buildWinterFir(seed,true));
	const tubProfile=new T.LatheGeometry([
		[.018,.04],[.444,.04],[.461,.10],[.498,.77],[.514,.79],[.520,.89],[.508,.95],[.471,.95],[.455,.89],[.443,.74],
	].map(([r,y])=>new T.Vector2(r,y)),24);
	tubProfile.name='winter-fir-tub';
	const tubSoil=new T.CylinderGeometry(.446,.442,.07,24);
	tubSoil.name='winter-fir-soil';
	const tubHoop=new T.CylinderGeometry(.5,.5,.065,24,1,true);
	const tubWood=new T.MeshStandardMaterial({roughness:.88,color:0xffffff});
	const tubSteel=new T.MeshStandardMaterial({roughness:.67,metalness:.46,color:0xffffff,side:T.DoubleSide});
	const soilMat=new T.MeshStandardMaterial({roughness:.99,color:0xffffff});
	const firWire=new T.MeshStandardMaterial({roughness:.93,color:0xffffff});
	const cordPoint=(t,seed)=>{
		const a=t*2*PI*5.7+seed*2.7;
		const r=(.246*(1-t)**.81+.025)*(.93+.080*sin(a*.63+seed));
		return VX(cos(a)*r,.145+.775*t-.010*sin(a*2),sin(a)*r);
	};
	const firGarlands=Array.from({length:3},(_,seed)=>{
		const curve=new T.CatmullRomCurve3(Array.from({length:96},(_,i)=>cordPoint(i/95,seed)));
		const g=new T.TubeGeometry(curve,140,.00135,4,false);
		g.name='winter-fir-garland';
		return g;
	});
	const bedsDetail=Array.from({length:4},(_,seed)=>{
		const a=plantAssembly(),leaf=[0x223e32,0x365645,0x476953,0x2d523e],stem=[0x46523b,0x706949,0x4e5e3b];
		const petals=seed%2?[0xaa3e62,0xe37692,0xffa4ac,0x9f3658]:[0xdd8c46,0xffb965,0xe1a157,0xffdf9f];
		const snow=[0xe6edf0,0xdbe4e9,0xb9cbd1];
		for(let b=0;b<6;b++){
			const salt=seed*17+b,ang=b*2.39+seed*.8,h=.10+hash(salt,3)*.14;
			const center=VX(sin(ang)*.032,0,cos(ang)*.032);
			const end=center.clone().add(VX(sin(ang)*.12,h,cos(ang)*.12));
			a.spindle(center,end,.005,.005,5,stem,salt);
			for(let j=0;j<6;j++){
				const t=(j+1)/7,p=center.clone().lerp(end,t),dir=ang+(j%2?1:-1)*1.1,r=.057-.023*t;
				const q=p.clone().add(VX(sin(dir)*r,.015+.018*hash(salt,j+4),cos(dir)*r));
				a.leaf(p,q,.017,leaf,salt+j);
				if(hash(salt,j+14)>.64){
					const n=p.clone().lerp(q,.36).add(VX(0,.013,0));
					a.spindle(n,n.clone().lerp(q.clone().add(VX(0,.007,0)),.72),.012,.0032,5,snow,salt+j);
				}
			}
			if(b%2===0&&seed!==3){
				a.spindle(end.clone().add(VX(0,-.008,0)),end.clone().add(VX(0,.011,0)),.012,.012,6,[0xa8804d,0xc2a970],salt);
				for(let j=0;j<5;j++){
					const t=j*2*PI/5+ang;
					a.leaf(end,end.clone().add(VX(sin(t)*.045,.005+hash(salt,j)*.011,cos(t)*.045)),.018,petals,salt+j);
				}
			}
		}
		return a.finish('winter-hellebore-'+seed);
	});
	const outskirts=districts({alpine,walls,root,put,mesh,segment,strip,slab,sign,painted,shadow,tree,bench,lantern,
		lit,glass,stucco,paving,tiles,card,boxGeo,glow,hash,showcases,streets,festive,wreath,bauble,holidayLight,holiday,streetCourts,courtSolid,garageStops,crossingStops,roadInfo,marketKiosks});
	const gables = new Set([
		113049930, 113049949, 3429952, 113049966,
		113049877, 244655960, 3551988, 1825850, 3551989, 113049937, 113049916, 113049896, 6076363, 6076362,
	]);

	// One address occupies a few structural bays, rather than repeating one picture in every opening.
	const shopCatalog = {
		1825850: ['ЛОББИ|hotel','ТОЧКА ТЕПЛА|coffee','ФОРМА|style','ВЫШЕ ЛЕСА|sport','МЕСТНОЕ|market'],
		113049916: ['ВЕСТИБЮЛЬ|hotel','МЯКИШ|bakery','СНЕЖНЫЙ ЛИС|gift','КЕДР|food'],
		3551988: ['РЕСЕПШЕН|hotel','ГРАНЬ|style','ХВОЯ|coffee','ТЁПЛЫЙ ХЛЕБ|bakery'],
		113049937: ['ГОСТИНАЯ|hotel','ПОЧТА ИЗ ГОР|gift','ПОДЪЁМ|sport','СОЛЬ|food'],
		113049949: ['ПРИЁМ ГОСТЕЙ|hotel','ЛИСТ|books','СОСЕДИ|market','ЛИНИЯ|style'],
		113049896: ['ВХОД|hotel','БУХТА|food','ТРАВЫ И ЯГОДЫ|market','ГОРНЫЙ СВЕТ|gift'],
		113049877: ['АТРИУМ|hotel','ПЕРВЫЙ СНЕГ|style','СТРАНИЦЫ|books','УТРО|coffee'],
		6076363: ['СКЛОН|sport','ТИХИЙ ЧАС|coffee','ПЕЧЬ И СНЕГ|bakery'],
		3551989: ['ГЛИНА|gift','ЧАБРЕЦ|food','ЛОСКУТ|style'],
		6076362: ['УГОЛ|coffee','ГОРНАЯ ЛАВКА|market','МАРШРУТ|sport'],
		113049930: ['ДОБРЫЙ ХЛЕБ|bakery','ПОЛКА|books','ГРЕБЕНЬ|sport'],
		3429952: ['ТЕРРАСА|food','ЛАД|gift','ЧЕРНИКА|market'],
	};
	// Frame, interior, lit surfaces, sign lettering, family and fixture arrangement.
	const shopStyle={
		hotel:[0x233846,0x504540,0xffd4a1,0xf3c686,'Georgia',0],
		coffee:[0x304943,0x5d483c,0xffc894,0xf6d79e,'Georgia',1],
		style:[0x553948,0x705860,0xffdeca,0xf1b7c5,'Arial',2],
		sport:[0x284554,0x3a4f58,0xc8e6ee,0xd5f1ec,'Arial',3],
		market:[0x4e5536,0x726447,0xffe5af,0xffe2a0,'Georgia',4],
		bakery:[0x834636,0x7e5743,0xffdc98,0xffe8ba,'Georgia',5],
		gift:[0x625078,0x5c4f66,0xe3d5ff,0xffdcaf,'Georgia',6],
		food:[0x5e3334,0x50403f,0xffbb9f,0xffd6ba,'Georgia',7],
		books:[0x2e4651,0x574d47,0xe6cea5,0xffd995,'Georgia',8],
	};
	const shopSamples=[], shopLetters=[];
	let fashionSite;
	const shopInfo={addresses:0,bays:0,types:new Set()};
	const shopLamp=new T.MeshBasicMaterial({color:0xffffff});
	const shopBackdrop=surface('plaster',{emissive:0xb08161,emissiveIntensity:.08});
	const reflection=painted(256,256,c=>{
		const sheen=c.createLinearGradient(0,0,0,256);
		for(const [k,color] of [[0,'#ffffff'],[.26,'#a9a9a9'],[.79,'#626262'],[1,'#979797']])sheen.addColorStop(k,color);
		c.fillStyle=sheen;c.fillRect(0,0,256,256);
	});
	reflection.colorSpace=T.NoColorSpace;
	const recessedGlass=new T.MeshStandardMaterial({color:0x7593a4,alphaMap:reflection,roughness:.16,transparent:true,opacity:.36,depthWrite:false});
	if(alpine)alpineGlass(recessedGlass,alpine);
	const shopBulb=new T.SphereGeometry(1,8,5);

	const signType=[
		{face:'600 # "Times New Roman",serif',spacing:.13,depth:.071},
		{face:'italic 600 # Georgia,serif',spacing:.012,depth:.052},
		{face:'300 # "Segoe UI",Arial,sans-serif',spacing:.245,depth:.066},
		{face:'italic 900 # "Arial Black","Trebuchet MS",sans-serif',spacing:.024,depth:.098},
		{face:'700 # "Trebuchet MS",sans-serif',spacing:.064,depth:.094},
		{face:'italic 700 # "Segoe Print","Comic Sans MS",cursive',spacing:.008,depth:.039},
		{face:'600 # "Palatino Linotype",Georgia,serif',spacing:.091,depth:.046},
		{face:'italic 600 # "Palatino Linotype",Georgia,serif',spacing:.072,depth:.086},
		{face:'bold # "Courier New",monospace',spacing:.034,depth:.037},
	];
	function decoratedSign(edge,u,band,name,frame,letter,kind,variant){
		const e=(offset,y,z,x,h,d,color,tilt=0)=>edge.block(u+offset,y,z,x,h,d,color,stucco,tilt);
		const plate=(offset,y,z,w,h,d,color)=>{
			const [x,zz]=edge.at(u+offset,z);
			put(x,y,zz,w/2,d,h/2,color,edge.angle,poleGeo,stucco,PI/2);
		};
		const nameW=Math.min(band-.40,name.length*.365+.64);
		const mark=Math.min(band/2-.32,nameW*.46+.48);
		const type=signType[kind];
		if(kind===0){
			e(0,3.74,.06,band,.57,.23,0x34424c);
			for(const y of [3.49,3.99])e(0,y,.235,band,.025,.052,0xb89862);
			shopBill(edge,u,3.73,.34,nameW,.42,name,letter,type);
		}else if(kind===1){
			// Café: forest-green oval, warm metal rim and an enamel cup medallion.
			plate(0,3.72,.28,band*.92,.65,.13,0xa58551);
			plate(0,3.72,.357,band*.90,.59,.048,frame);
			shopBill(edge,u,3.72,.446,nameW*.94,.44,name,letter,type);
			if(band>4.2){
				plate(-mark,3.72,.389,.37,.34,.064,0xe6ce9e);
				e(-mark,3.705,.433,.177,.104,.025,frame);
				e(-mark+.098,3.724,.435,.065,.058,.024,frame);
				e(-mark,3.641,.433,.223,.022,.026,frame);
			}
		}else if(kind===2){
			// Fashion: spaced unframed lettering on a pale stone ribbon, no bright box.
			e(0,3.75,.091,band,.50,.22,variant?0xd6c8bf:0xe5d2cc);
			shopBill(edge,u,3.74,.275,Math.min(band-.33,nameW*1.22),.44,name,0x4a3435,type);
		}else if(kind===3){
			// Sporting goods: deep graphite box with raised italic lettering and a ridge mark.
			e(0,3.73,.15,band,.52,.32,0x263946);
			e(0,3.49,.334,band,.034,.075,0x77b6bd);
			for(const q of [-1,1]){
				const [x,z]=edge.at(u-mark+q*.102,.345);
				put(x,3.76,z,.247,.044,.046,0xa8d9d9,edge.angle,boxGeo,stucco,0,-q*.62);
			}
			shopBill(edge,u+.18,3.74,.46,nameW*.91,.41,name,0xd3f0f0,type);
		}else if(kind===4){
			// Grocer: wide timber board with visible joinery and cream lettering.
			for(let j=0;j<4;j++)e(0,3.51+j*.132,.15,band,.121,.245,j%2===0?0x695037:0x755639);
			for(const q of [-1,1])e(q*(band/2-.12),3.71,.291,.075,.47,.065,0x373b34);
			shopBill(edge,u,3.72,.388,nameW,.47,name,0xffe4ab,type);
		}else if(kind===5){
			// Bakery: painted enamel, handwritten name and small wheat sheaves.
			plate(0,3.73,.28,band,.64,.114,0x8c4937);
			plate(0,3.73,.35,band-.12,.57,.044,0xe8cc9c);
			shopBill(edge,u,3.73,.43,nameW,.49,name,0x7a4232,type);
			for(const q of [-1,1]){
				e(q*mark,3.71,.402,.026,.23,.03,0xa68155);
				for(let i=0;i<3;i++)e(q*mark+(i%2?.044:-.044),3.675+i*.053,.41,.069,.035,.023,0xa68155);
			}
		}else if(kind===6){
			// Gifts: plaque suspended from two visible wrought-iron brackets.
			for(const q of [-1,1]){
				e(q*band*.368,3.99,.245,.047,.08,.48,0x37333d);
				e(q*band*.355,3.90,.47,.045,.23,.052,0x37333d);
			}
			e(0,3.70,.46,band*.88,.45,.118,frame);
			for(const q of [-1,1])e(q*band*.44,3.70,.475,.13,.30,.126,0xad8a68);
			shopBill(edge,u,3.70,.588,nameW*.92,.42,name,letter,type);
		}else if(kind===7){
			// Restaurant: warm brass edge and low, indirect light, not a bright sign box.
			e(0,3.71,.20,band*.86,.49,.30,0x5b3533);
			e(0,3.45,.312,band*.86,.035,.081,0xb48d66);
			for(const q of [-1,1])e(q*band*.41,3.71,.37,.058,.37,.065,0xc7a178);
			shopBill(edge,u,3.72,.456,nameW*.91,.45,name,letter,type);
		}else{
			// Bookshop: typewriter letterforms on a narrow paper-coloured cartouche.
			e(0,3.71,.14,band*.90,.51,.29,frame);
			e(0,3.72,.304,band*.82,.39,.067,0xd8c7a2);
			shopBill(edge,u,3.73,.391,nameW*.91,.39,name,0x32474d,type);
		}
	}

	function shopBill(edge,u,y,z,width,height,title,color,font){
		// Alpha supplies the face of the lettering; the outline is a real brass sidewall.
		const mask=document.createElement('canvas');
		mask.width=232;mask.height=56;
		const ctx=mask.getContext('2d',{willReadFrequently:true});
		const style=typeof font==='string'?{face:'bold # '+font,spacing:.018,depth:.091}:font;
		const atlas=painted(696,168,c=>{
			c.font=style.face.replace('#','120px');c.fillStyle='#fff';
			c.textBaseline='alphabetic';
			const bounds=c.measureText(title);
			const glyphs=Array.from(title);
			const widths=glyphs.map(k=>c.measureText(k).width);
			const spacing=120*style.spacing;
			const line=widths.reduce((sum,w)=>sum+w,0)+spacing*Math.max(0,glyphs.length-1);
			const correction=696*height/(168*width);
			const scale=Math.min(1,646/(line*correction));
			c.save();c.translate(348,84+(bounds.actualBoundingBoxAscent-bounds.actualBoundingBoxDescent)*.5*scale);
			c.scale(scale*correction,scale);
			let x=-line*.5;
			for(const [i,ch] of glyphs.entries()){c.fillText(ch,x,0);x+=widths[i]+spacing;}
			c.restore();
		});
		ctx.drawImage(atlas.image,0,0,232,56);
		const mat=new T.MeshBasicMaterial({map:atlas,color,alphaTest:.48,side:T.DoubleSide});
		const [x,zz]=edge.at(u,z);
		const face=mesh(new T.PlaneGeometry(width,height),mat,x,y,zz);
		face.rotation.y=edge.angle;
		const pixels=ctx.getImageData(0,0,232,56).data,verts=[];
		const inside=(x,y)=>x>=0&&x<232&&y>=0&&y<56&&pixels[(y*232+x)*4+3]>140;
		function strip(ax,ay,bx,by){
			const a=(ax/232-.5)*width,b=(bx/232-.5)*width,c=(.5-ay/56)*height,d=(.5-by/56)*height;
			const back=-style.depth;verts.push(a,c,back,b,d,back,b,d,-.006,a,c,back,b,d,-.006,a,c,-.006);
		}
		for(let j=0;j<56;j++)for(let i=0;i<232;i++)if(inside(i,j)){
			if(!inside(i-1,j))strip(i,j,i,j+1);
			if(!inside(i+1,j))strip(i+1,j,i+1,j+1);
			if(!inside(i,j-1))strip(i,j,i+1,j);
			if(!inside(i,j+1))strip(i,j+1,i+1,j+1);
		}
		const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
		g.computeVertexNormals();
		const side=mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide,metalness:.36,roughness:.47}),x,y,zz);
		side.rotation.y=edge.angle;shopLetters.push({x,z:zz,face,side});
	}
	const kindShift=(name)=>name.split('').reduce((n,c)=>n+c.charCodeAt(0),0)%3;
	function shopLayout(edge,count,id){
		const names=shopCatalog[id],out=[];
		const total=Math.min(names.length,Math.max(1,Math.floor(count/2)));
		for(let i=0;i<total;i++){
			const first=Math.round(i*count/total),end=Math.round((i+1)*count/total);
			const [name,type]=names[i].split('|'),pitch=edge.w/count,u=(first+end)*pitch/2;
			const width=(end-first)*pitch;
			const style=shopStyle[type].slice();
			if(id!==1825850&&kindShift(name)>0)style[0]=new T.Color(style[0]).lerp(new T.Color(kindShift(name)===1?0x794637:0x3e5358),.29).getHex();
			const [frame,,light,letter,,kind]=style;
			const canopy=kind===1||kind===5||kind===7;
			const band=kind===0?width*.83:kind===2||kind===3?width*.87:Math.min(width-.65,6.1);
			const [sx,sz]=edge.at(u,0);
			decoratedSign(edge,u,band,name,frame,letter,kind,kindShift(name));
			if(canopy){
				const sw=width-.29;
				edge.block(u,3.19,.42,sw,.115,.85,frame,stucco,.23);
				edge.block(u,3.05,.83,sw,.14,.09,frame);
				if(kind!==7)for(let n=-Math.floor(sw/.63/2);n<=Math.floor(sw/.63/2);n++){
					edge.block(u+n*.63,3.201,.422,.24,.117,.85,letter,stucco,.23);
					edge.block(u+n*.63,3.05,.834,.24,.143,.09,letter);
				}
			} else {
				edge.block(u,3.28,.31,width-.24,.11,.45,frame);
				edge.block(u,3.22,.26,Math.min(width-.41,3.15),.043,.19,light,shopLamp);
			}
			const door=first+Math.floor((end-first-1)/2);
			for(let j=first;j<end;j++)out[j]={name,type,style,door:j===door,variant:j-first};
			shopInfo.addresses++;shopInfo.types.add(type);
			if(id===1825850||id===113049949||id===113049937){
				const [px,pz]=edge.at(u,1.4);
				shopSamples.push({id,name,x:px,z:pz,dx:px-sx,dz:pz-sz,angle:edge.angle});
			}
		}
		return out;
	}
	function shopBay(edge,u,pitch,unit){
		const [frame,back,light,letter,,kind]=unit.style;
		const e=edge.block,w=pitch-.39,a=w/2,d=unit.door;
		if(streets&&!d&&unit.name==='ФОРМА'&&!fashionSite){
			const [x,z]=edge.at(u,.31);fashionSite={x,z,angle:edge.angle,w:Math.min(w-.23,.97)};
		}
		const at=(x,y,z,sx,sy,sz,col,mat)=>e(u+x,y,z,sx,sy,sz,col,mat);
		const round=(x,y,z,sx,sy,sz,col,geo=shopBulb,mat=stucco)=>{
			const [px,pz]=edge.at(u+x,z);
			put(px,y,pz,sx,sy,sz,col,edge.angle,geo,mat);
		};
		const width=w-.22,tops=3.12;
		at(0,1.68,-1.12,w,2.96,.14,back,shopBackdrop);
		at(0,.11,-.48,w,.17,1.39,kind===2?0x9b8b81:0x8d7259,walls[2]);
		at(0,3.13,-.49,w,.13,1.41,back);
		at(0,2.98,-.54,width*.72,.05,.22,light,shopLamp);
		for(const s of [-1,1]){
			at(s*(a-.04),1.69,-.52,.095,2.96,1.33,frame);
			at(s*a,1.61,.11,.17,3.15,.26,frame);
		}
		at(0,3.17,.10,w,.19,.31,frame);
		at(0,d?.21:.46,.105,w,d?.24:.66,.32,frame);
		if(d){
			for(const q of [-.5,.5])at(width*q,1.65,.215,.085,2.79,.07,letter);
			at(0,2.56,.215,w,.085,.07,frame);
			at(0,1.42,.22,.060,2.40,.073,frame);
			at(0,.40,.218,w,.15,.078,frame);
			if(kind===0||kind===1||kind===7){
				at(0,.92,-.94,w*.74,1.22,.24,kind===0?0x775b48:0x9d7559);
				at(0,1.56,-.91,w*.76,.10,.39,0xb79e88);
				for(const s of [-1,1]){
					at(s*w*.22,1.89,-1.02,.4,.40,.044,frame);
					at(s*w*.22,1.89,-.99,.31,.30,.028,letter);
				}
			}else for(const q of [-.28,.28]){
				at(q*w,.62,-.98,w*.34,.77,.26,frame);
				at(q*w,1.02,-.88,w*.37,.09,.34,back);
			}
			for(const q of [-.13,.13])at(q,1.19,.29,.052,.31,.074,letter);
			at(0,.2,-.72,width*.72,.08,.49,kind===0?0x693736:0x514741);
		}else{
			if(kind===1||kind===7||kind===8)at(0,2.66,.214,w,.075,.078,frame);
			if(kind===0||kind===4||kind===8)at(0,1.64,.215,.067,2.78,.065,frame);
			at(0,.77,.144,w+.07,.11,.37,letter);
			const t=unit.variant%2?1:-1;
			const rest=(x,h,z,ww,dd,col)=>{at(x,h+.043,z,ww,.086,dd,col);};
			const supports=(x,y,z,col)=>{for(const s of [-1,1])at(x+s*.29,y/2+.18,z,.071,y,.073,col);};
			if(kind===0||kind===1||kind===7){
				// Upholstery, café tables, pastries and table lamps are actual silhouettes behind glass.
				at(-t*.61,.48,-.77,w*.34,.38,.44,kind===7?0x9e534d:0x587269);
				at(-t*.61,.79,-1.01,w*.34,.39,.14,kind===7?0x9e534d:0x587269);
				round(t*.24,.86,-.50,.34,.08,.32,0xd4aa83,poleGeo);
				round(t*.24,.5,-.50,.052,.70,.052,frame,poleGeo);
				round(t*.20,.97,-.49,.079,.13,.081,0xffedd1,poleGeo);
				round(-t*.74,2.61,-.71,.16,.29,.16,light,shopBulb,shopLamp);
				at(-t*.74,2.89,-.71,.031,.20,.031,frame);
				at(t*.48,1.48,-1.036,.49,.67,.06,kind===1?0x583733:0x6f5650);
				at(t*.48,1.48,-.995,.34,.49,.036,letter);
				if(kind===1) {
					const [px,pz]=edge.at(u+t*.48,-.959);
					const menu=painted(96,132,c=>{
						c.fillStyle='#eee1c4';c.fillRect(0,0,96,132);
						c.textAlign='center';c.fillStyle='#574038';c.font='bold 21px Georgia';
						c.fillText('МЕНЮ',48,29);
						c.font='14px Georgia';c.fillText('Кофе',48,57);c.fillText('Какао',48,77);c.fillText('Булочка',48,97);
						c.strokeStyle='#977054';c.strokeRect(5,5,86,122);
					});
					const card=mesh(new T.PlaneGeometry(.327,.452),new T.MeshBasicMaterial({map:menu}),px,1.48,pz);
					card.rotation.y=edge.angle;shopLetters.push({x:px,z:pz,face:card,range:33});
					if(unit.variant>1){
						rest(t*.61,.86,-.52,.62,.52,0xa07b61);
						for(const l of [-1,1])round(t*.61+l*.138,1.015,-.52,.116,.082,.092,0xd5ab6f);
					}
				}
			}else if(kind===2){
				for(const s of [-1,1]){
					const x=width*.225*s,h=s===t?1.93:1.71,col=s===t?0xce9f92:0x526870;
					at(x,.34,-.49,.55,.22,.47,0x9b7b70);
					round(x,h+.07,-.69,.125,.17,.119,0xcfb2a2);
					round(x,h-.26,-.65,.26,.35,.13,col);
					at(x,h-.65,-.62,.42,.44,.24,col);
					at(x,h-.42,-.508,.049,.41,.025,0x9c7b71);
					at(x,h-.29,-.516,.21,.091,.039,s===t?0xa7514e:0x9cb6ba);
					for(const l of [-1,1]){
						const [ax,az]=edge.at(u+x+l*.234,-.62);
						put(ax,h-.48,az,.145,.55,.187,col,edge.angle,boxGeo,stucco,0,l*.16);
					}
					for(const l of [-1,1])at(x+l*.145,.78,-.60,.13,.42,.15,s===t?0xb48f82:0x4d5867);
				}
			}else if(kind===3){
				// Skis stand on the back rack; boot profiles are low and chunky.
				for(let j=0;j<5;j++){
					const x=(j-2)*width*.14,y=1.79+((j+unit.variant)%2)*.09,col=[0xdf9174,0xb7d7d1,0xd8b65c][(j+unit.variant)%3];
					at(x,y,-.92,.126,1.73,.06,col);
					round(x,y+.857,-.919,.064,.098,.031,col);
					at(x,1.42,-.865,.16,.068,.12,0x4d4d53);
					at(x,1.63,-.883,.122,.09,.075,0xd4c3ae);
				}
				rest(0,.88,-.44,width*.87,.46,0x59656a);
				for(const s of [-1,1]){
					at(s*width*.225,1.04,-.42,.31,.21,.33,0x34343e);
					at(s*width*.225,1.19,-.51,.27,.32,.20,s<0?0x839492:0xb2775f);
					round(s*width*.225,1.02,-.236,.158,.092,.097,0x47444c);
					for(const y of [1.10,1.20,1.29])at(s*width*.225,y,-.394,.17,.026,.031,0xc2ab97);
				}
			}else if(kind===4||kind===5){
				for(let k=0;k<2;k++){
					const h=.85+k*.53;
					rest(0,h,-.59-k*.22,width*.89,.46,kind===4?0x987957:0xab734e);
					for(let j=0;j<5;j++){
						const x=(j-2)*width*.169;
						if(kind===5){round(x,h+.13,-.52-k*.20,.18,.11+(j%2)*.06,.14, j%2?0xe9ba73:0xc98349);}
						else {
							at(x,h+.11,-.57-k*.23,.24,.13,.30,0x806341);
							for(const s of [-1,1])round(x+s*.049,h+.24,-.52-k*.23,.066,.078,.068,[0x9b504e,0xc39759,0xa8aa6b][(j+k)%3]);
						}
					}
				}
				supports(0,.74,-.65,frame);
				round(t*.70,2.59,-.74,.13,.19,.13,light,shopBulb,shopLamp);
			}else if(kind===6){
				rest(-t*.32,.96,-.54,width*.70,.47,0x8c6c74);
				supports(-t*.32,.75,-.54,frame);
				for(let j=0;j<5;j++){
					const x=(j-2)*width*.14-t*.1,h=.15+(j%3)*.08;
					round(x,1.02+h/2,-.50,h*.48,h,h*.44,[0xd7a875,0x8fb1b3,0xd5b9bd][j%3],poleGeo);
				}
				at(t*.71,1.26,-.91,.45,1.35,.09,0x807b93);
				at(t*.71,1.73,-.85,.34,.21,.049,0xffdbab);
			}else{
				for(let k=0;k<3;k++){
					const h=.86+k*.49;rest(0,h,-.72,width*.86,.35,0x917859);
					for(let j=0;j<8;j++)at((j-3.5)*width*.091,h+.17+(j%3)*.027,-.71,.087,.24+(j%3)*.05,.19,[0x7d4b3d,0x50706d,0xb49e6f,0xa06e58][(j+k)%4]);
				}
			}
		}
		const [x,z]=edge.at(u,.252);
		const pane=mesh(new T.PlaneGeometry(width,d?2.59:2.30),recessedGlass,x,d?1.56:1.94,z);
		pane.rotation.y=edge.angle;shopLetters.push({x,z,face:pane,range:83});
		shopInfo.bays++;
	}
	function quietBay(block,u,w,profile,j){
		// Service and hotel side elevations aren't an endless row of illuminated stores.
		const tone=profile?.accent??0x555254;
		if(j%4===1){
			block(u,1.47,.10,w*.63,2.72,.20,tone);
			block(u,1.61,.213,w*.46,1.94,.05,0x35424d,glass);
			block(u,1.19,.254,.071,.23,.07,0xbb9976);
		}else if(j%3!==2){
			const wide=w*(j%3?.69:.83);
			block(u,2.13,.105,wide,2.15,.21,tone);
			block(u,2.13,.221,wide-.19,1.91,.05,j%2?0x41515c:0x63493e,j%2?glass:drape);
			block(u,2.13,.255,.065,1.99,.06,tone);
			block(u,1.05,.16,wide+.16,.14,.34,0xe3d5bf);
		}
	}


	const streetPalette=[
		{wall:0xb5a694,base:0x97877a,trim:0xd8cdc0,accent:0x43575d,mat:1,roof:0x47505a,step:3.95},
		{wall:0xdcbe9b,base:0x6d5547,trim:0xb79672,accent:0x37545b,mat:2,roof:0x51464b,step:3.31},
		{wall:0xc0c9c4,base:0x899798,trim:0xd4dbd8,accent:0x325364,mat:0,roof:0x4e5f68,step:4.44},
		{wall:0xd9b4a0,base:0xa66f58,trim:0xe2c9b5,accent:0x70454f,mat:0,roof:0x7b4d44,step:3.54},
		{wall:0x9dada8,base:0x7f8c84,trim:0xc2b49f,accent:0x685744,mat:1,roof:0x64564d,step:4.19},
	];
	function sideArchitecture(b,profile){
		const known={113049966:1,244655956:3,3426167:2,113049896:1,113049916:0,1825850:2,3551988:3,113049937:4,113049949:4,113049877:2,
			6076363:1,3551989:4,6076362:0,113049930:1,3429952:3,113049886:4,309113679:2,3551990:1,3551991:3};
		const i=known[b.id]??Math.floor(hash(b.id%4096,b.levels+50)*5),style={...streetPalette[i],i};
		if(profile){
			style.wall=new T.Color(profile.plaster).lerp(new T.Color(style.wall),.48).getHex();
			style.base=new T.Color(profile.base).lerp(new T.Color(style.base),.43).getHex();
		}
		return style;
	}
	function sideShaft(edge,height,count,style){
		const {w,block}=edge;
		if(w<8)return;
		if(style.i===2){
			for(let j=1;j<count;j+=2)block(j*w/count,height*.52,.115,.31,height*.92,.38,style.trim,walls[0]);
			for(const y of [3.96,height-.16])block(w/2,y,.108,w+.12,.16,.43,style.accent);
		}else if(style.i===1){
			block(w/2,3.6,.12,w,.29,.56,style.trim,walls[2]);
			for(let j=1;j<count;j+=3)block(j*w/count,height*.55,.161,.22,height*.87,.48,style.base,walls[2]);
		}else{
			block(w/2,3.81,.155,w,.24,.54,style.trim,walls[1]);
			for(const u of [w*.075,w*.93])block(u,height*.52,.135,.47,height*.94,.38,style.i===3?style.trim:style.base,walls[1]);
		}
	}
	function sideRoom(edge,u,pitch,style,fl,j,hasVenue){
		const {block}=edge,y=fl?fl*3.22+2.42:1.91;
		const pair=style.i===2&&fl&&j%3!==1;
		const width=fl?[1.38,1.49,1.68,1.61,1.68][style.i]:Math.min(pitch*.67,style.i===2||hasVenue?2.75:2.30);
		const tall=fl?(style.i===3?2.2:style.i===2?1.96:1.81):hasVenue?2.73:style.i===1?2.47:2.37;
		if(!fl&&!hasVenue&&j%4===2&&style.i!==2){
			if(j%8===2){
				block(u,1.39,.13,1.12,2.42,.20,style.accent);
				block(u,1.11,.25,.085,.20,.059,0xc9ae84);
				block(u,.24,.28,1.45,.12,.46,style.trim);
				block(u+.81,2.26,.228,.31,.23,.074,style.trim);
			}else{
				block(u,1.32,.13,1.13,.55,.18,0x606268);
				for(let q=-2;q<3;q++)block(u,1.32+q*.071,.242,1.07,.027,.052,style.base);
			}
			return;
		}
		const glowWindow=hasVenue||!fl&&style.i===2&&j%3===0||hash(j*371+fl*29,style.i)>(fl?.76:.85);
		for(const d of pair?[-.51,.51]:[0]){
			const k=pair?width*.51:width,a=u+d;
			block(a,y,.14,k+.23,tall+.225,.29,style.trim,walls[style.mat]);
			block(a,y,.296,k,tall,.117,style.accent);
			block(a,y,.361,k-.143,tall-.145,.038,glowWindow?(!fl?0xefbc91:0xf3bf83):0x374a58,glowWindow?drape:glass);
			block(a,y+.14,.391,.047,tall-.144,.055,style.accent);
			if(style.i!==2||!fl)block(a,y+.33,.389,k-.134,.061,.054,style.accent);
			block(a,y-tall*.5-.12,.315,k+.37,.13,.36,style.trim);
			if(style.i===1||style.i===4&&j%2===1){
				for(const s of [-1,1]){
					const l=a+s*(k*.5+.205);
					block(l,y,.27,.31,tall*.91,.108,style.accent,walls[2]);
					for(const h of [-.43,.36])block(l,y+h,.336,.23,.042,.034,style.trim);
				}
			}
		}
		if(fl&&style.i===3&&j%3===1){
			block(u,y-tall*.5+.35,.45,width+.24,.17,.65,style.base);
			block(u,y-tall*.5+.72,.729,width+.22,.047,.059,style.accent);
			for(let t=-.74;t<=.76;t+=.17)block(u+t,y-tall*.5+.52,.731,.039,.41,.039,style.accent);
		}
		if(!fl&&hasVenue&&j%2===0)block(u,3.24,.43,width+.34,.112,.66,style.accent,stucco,.19);
	}

	// Individual streetside architecture follows the surveyed footprints.
	const roofSnow=surface('snow',{color:snow});
	const palettes = [0xb49887, 0xe4ceba, 0xaab4af, 0xe0afa4, 0xf3dbbb, 0xb6ccd4, 0xe4c6a9];
	for (const b of rosa.buildings) {
		if (b.id === 3429951 || streets&&serviceIds.has(b.id)) continue;
		const hotel = b.id === 3551988,profile=valleyFronts[b.id],art=streets?sideArchitecture(b,profile):null;
		const p = streets&&b.id===3426167?
			[[-261.65,-190.42],[-236.24,-208.36],...b.outline.slice(18),b.outline[0]]:
			b.outline.slice();
		if (T.ShapeUtils.isClockWise(p.map(([x, z]) => new T.Vector2(x, z))) === false) p.reverse();
		const h = b.levels * 3.22 + 1.25,
			body = profile?.plaster??palettes[b.id % 7];
		if(outskirts.building(b,h))continue;
		if(streets)roadInfo.facades++;
		const tile = profile?.tile??art?.roof??(b.id % 4 === 0 ? 0x394857 : roof);
		const front=profile?p.map((a,i)=>{
			const e=segment(a,p[(i+1)%p.length]),[x,z]=e.at(e.w/2);
			const [ox,oz]=e.at(e.w/2,1);
			const score=rosa.river.flat().reduce((nearest,[rx,rz])=>{
				const d=hypot(rx-x,rz-z);
				return d<nearest.d?{d,faces:(rx-x)*(ox-x)+(rz-z)*(oz-z)>0}:nearest;
			},{d:Infinity,faces:false});
			return {i,w:e.w,legacy:score.d,score:score.d+(score.faces?0:44)-Math.min(e.w,42)*.52};
		}).filter(o=>o.w>(streets?13:10)).sort((a,b)=>streets?a.score-b.score:a.legacy-b.legacy)[0]?.i:-1;
		const displayMaterial=b.levels<4?showcases[b.id%showcases.length]:boutique;
		slab(p, h + 0.04, roofSnow);
		for (let i = 0; i < p.length; i++) {
			const { w, block } = segment(p[i], p[(i + 1) % p.length]);
			const rear=streets&&i!==front;
			const count = Math.floor(w / (rear?art.step:(profile?.rhythm??(b.id%3===0?3.9:3.18))));
			const edge = segment(p[i], p[(i + 1) % p.length]);
			const tenant=streets&&cityRestaurants.find(d=>d.building===b.id&&Math.abs(d.a-edge.angle)<.00001);
			const active=!tenant&&streets&&i===front&&count>=3&&shopCatalog[b.id];
			const units=active?shopLayout(edge,count,b.id):null;
			// Both sides of this hotel corner pass through Lavanda's public floor.
			const annex=streets&&b.id===244655960&&[p[i],p[(i+1)%p.length]].some(([x,z])=>x===-24.08&&z===88.18);
			if(annex){
				block(w/2,(h+3.46)/2,-.16,w+.14,h-3.46,.35,body,walls[0]);
			}else if(tenant){
				const [sx,sz]=edge.at(0);
				const center=(tenant.x-sx)*cos(edge.angle)-(tenant.z-sz)*sin(edge.angle);
				block(w/2,(h+4)/2,-.16,w+.14,h-4,.35,body,walls[0]);
				for(const [start,end] of [[0,center-9.46],[center+9.46,w]]){
					block((start+end)/2,2,-.13,end-start+.02,4,.42,ivory);
				}
			}else if(active){
				block(w/2,(h+4.07)/2,-.16,w+.14,h-4.07,.35,body,walls[0]);
				for(const q of [.14,w-.14])block(q,2,-.13,.28,4,.40,profile.base);
				for(let k=1;k<count;k++)block(k*w/count,1.65,.02,.39,3.30,.3,profile.base);
				block(w/2,3.81,-.18,w+.14,.52,.44,profile.base);
			}else{
				block(w / 2, h / 2 - 0.16, -0.16, w + 0.14, h + 0.32, 0.35, rear?art.wall:body,walls[0]);
				block(w / 2, 2, 0.02, w, 4, 0.11, rear?art.base:profile?.base??0xaa8772,rear?walls[art.mat]:walls[1]);
			}
			for (const y of active||tenant||annex?[4.14,h-.6,h]:[.36,4.14,h-.6,h]) block(w / 2, y, 0.1, w + 0.17, 0.24, 0.4, rear?art.trim:ivory);
			if(rear&&!tenant&&!annex)sideShaft(edge,h,count,art);
			if (w < 2.8) continue;
			if (w > 6) {
				const [x, z] = edge.at(w / 2);
				shadow(x, z, w * 1.65, 7, edge.angle);
			}
			if (gables.has(b.id) && w > 9&&profile?.form!=='office') mansard(edge,h,tile,profile?.form==='lodge'?5.2:6.1);
			else block(w / 2, h + 0.21, -0.03, w + 0.36, 0.34, 0.72, tile);
			if (w > 11&&!rear) {
				for (let f = 1; f < b.levels; f += 3)
					block(w / 2, 4.24 + f * 3.22, 0.13, w, 0.16, 0.34, 0xe6d2b7);
				if(!active&&!tenant)for (let k = 0; k < 8; k++) block(w / 2, 0.32 + k * 0.48, 0.086, w, 0.042, 0.043, 0x645951);
				for (const s of [0.24, w - 0.24])
					for (let f = 0; f < h - 0.47; f += 0.62) block(s, f + 0.29, 0.079, 0.77, 0.53, 0.27, ivory);
			}
			if(!tenant&&i===front&&profile){
				const width=Math.min(9.6,w*.68),[x,z]=edge.at(w/2,.82);
				block(w/2,4.37,.59,width+.27,.98,.32,profile.accent);
				block(w/2,4.89,.63,width+.30,.071,.42,0xc49d73);
				if(streets)shopBill(edge,w/2,4.40,.87,width-.35,.76,profile.title,0xf6d69e,'Georgia');
				else sign(profile.title,x,4.37,z,width,.87,edge.angle,'#3b3030','#ffebbb');
				if(streets){festive(edge,Math.max(.4,w/2-5.9),Math.min(w-.4,w/2+5.9),3.53,1.05,.23,true);const [wx,wz]=edge.at(w/2,1.06);wreath(wx,4.98,wz,.59,edge.angle);}
				for(const s of [-1,1]){
					if(!active)block(w/2+s*(width/2+.26),2.41,.49,.19,4.65,.26,profile.accent);
					block(w/2+s*(width/2+.26),3.91,.68,.23,.29,.21,0xffcc8a,lit);
				}
			}
			for (let j = 0; j < count; j++) {
				const u = ((j + 0.5) * w) / count,
					ww = (w / count) * 0.68;
				if (tenant||annex) { /* The restaurant supplies the entire ground floor. */ }
				else if (units) shopBay(edge,u,w/count,units[j]);
				else if(rear)sideRoom(edge,u,w/count,art,0,j,[113049966,3426167,309113679].includes(b.id));
				else if(streets)quietBay(block,u,ww,profile,j);
				else if (w > 8 && (profile?profile.form==='arcade':b.levels >= 5) && (!hotel || w > 25)) {
					const [x, z] = edge.at(u, 0.13);
					arch(x, 0.05, z, ww, 3.83, edge.angle, ivory, boutique, j % 2 ? 0xa9a29b : 0xdbc0a3);
					block(u, 1.79, 0.41, 0.091, 3.54, 0.12, metal);
					block(u, 2.69, 0.41, ww, 0.11, 0.14, metal);
				} else {
					block(u, 1.96, 0.1, ww, 3.54, 0.18, 0x382f32);
					block(u, 2, 0.21, ww - 0.19, 3.17, 0.06, rnd() > 0.45 ? 0xfff1de : 0xffd5aa, displayMaterial);
					for (const x of [-0.42, 0, 0.42]) block(u + ww * x, 1.96, 0.27, 0.078, 3.35, 0.07, metal);
					block(u, 3.03, 0.28, ww, 0.105, 0.08, metal);
					block(u, 3.68, 0.56, ww + 0.48, 0.19, 1.32, profile?.accent??(j % 3 === 0 ? 0x884238 : 0x244d4d), stucco, 0.26);
					block(u, 3.49, 1.13, ww + 0.48, 0.22, 0.11, ivory);
				}
				if (!tenant&&!rear&&j % 4 === 0) block(u-w/count/2,active?(h+4.04)/2:h/2,.095,.34,active?h-4.04:h,.18,ivory);
				for (let f = 1; f < b.levels; f++) {
					if(rear){sideRoom(edge,u,w/count,art,f,j,false);continue;}
					const y = f * 3.22 + 2.55,
						on = rnd() < 0.25;
					block(u, y, 0.06, 1.9, 2.55, 0.14, ivory);
					block(u, y, 0.15, 1.56, 2.22, 0.11, 0x493937);
					block(
						u,
						y,
						0.215,
						1.35,
						2.05,
						0.05,
						on ? (rnd() < 0.5 ? 0xffcb81 : 0xe79256) : 0x395065,
						on ? drape : glass,
					);
					block(u, y, 0.26, 0.075, 2.15, 0.06, 0x634942);
					block(u, y + 0.45, 0.265, 1.57, 0.085, 0.06, 0x533e38);
					block(u, y - 1.23, 0.22, 2.14, 0.18, 0.57, ivory);
					if (b.id === 244655960)
						balcony(edge, u, y, j % 4 === 0 ? 0x2d5048 : 0x623b32, f === 2 && j % 3 !== 0);
					if ((j % (profile?.balcony??3) === 0 && f > 1&&profile?.form!=='office') || (hotel && f % 2 === 0)) {
						block(u, y - 1.26, 0.59, 2.52, 0.23, 1.53, 0xab8b78);
						block(u, y - 0.31, 1.29, 2.47, 0.085, 0.09, metal);
						for (let k = -4; k <= 4; k++) block(u + k * 0.29, y - 0.79, 1.29, 0.043, 1, 0.05, metal);
						for (const side of [-1, 1]) block(u + side * 1.17, y - 0.31, 0.7, 0.07, 0.07, 1.23, metal);
					}
				}
			}
		}
	}
	if(!streets)for (const [j, label] of ['ПРОКАТ', 'СПОРТ', 'ЛЫЖИ'].entries())
		sign(label, 46 + j * 8, 3.52, -4.75 - j * 1.63, 6.72, 0.87, 0.2);
	sign('АКАДЕМИЯ', -45, 4.6, -7, 7.84, 1.15, 1.34);

	for (const x of [-20, -13, 15, 22]) for (const z of [-10, 13]) lantern(x, z);
	for (let i = 0; i < 11; i++) {
		if (i > 2 && i < 8) continue;
		const x = -29 + 5.8 * i;
		put(x, 5, -16, 0.052, 10, 0.052, metal, 0, poleGeo);
		put(x + 0.82, 8.35, -16, 1.6, 3, 0.07, [0x0082ab, 0xe93566, 0xe6e1d7][i % 3], 0.29);
	}

	function tub(x,y,z,h){
		const d=Math.min(2.15,1.30+h*.094),b=.64+.044*h,rot=hash(z+17,x)*PI;
		put(x,y,z,d,b,d,0x79543b,rot,tubProfile,tubWood);
		put(x,y+b*.774,z,d,b,d,0x4c3b2e,0,tubSoil,soilMat);
		for(const [dy,w] of [[.18,.941],[.80,1.012]])put(x,y+b*dy,z,d*w,.075,d*w,0x3f4545,rot,tubHoop,tubSteel);
		for(let i=0;i<20;i++){
			const q=rot+i*PI*.10;
			put(x+d*.472*sin(q),y+b*.461,z+d*.472*cos(q),.020,b*.67,.016,0x4b372a,q);
		}
		for(let j=0;j<6;j++){
			const q=rot+j*2.399,rad=d*(.25+.085*hash(j,x));
			put(x+rad*sin(q),y+b*.82,z+rad*cos(q),d*.30,.075+.035*hash(j,z),d*.24,0xffffff,q,softSnowGeo,gardenSnow);
		}
		courtSolid(x,z,d*.53);
		shadow(x,z,d*1.48,d*1.42);
		winterFlora.tubs++;
		return y+b*.81;
	}
	function decorateFir(x,y,z,h,variant,angle){
		put(x,y,z,h,h,h,0x3a4039,angle,firGarlands[variant],firWire);
		const bulbs=Math.floor(29+2*h),sa=sin(angle),ca=cos(angle);
		for(let j=0;j<bulbs;j++){
			const p=cordPoint((j+.4)/bulbs,variant);
			const u=x+h*(p.x*ca+p.z*sa),v=z+h*(-p.x*sa+p.z*ca),yp=y+h*p.y;
			const tone=j%11===0?0xf9a66b:j%5===0?0xffd185:0xffe6b9;
			put(u,yp-.026,v,.056,.073,.056,tone,0,bauble,holidayLight);
			winterFlora.treeLights++;holiday.bulbs++;
		}
		winterFlora.garlands++;holiday.strings++;
	}
	function tree(x, y, z, h, setting='auto') {
		if(streets&&apronTree(x,z))return;
		if(streets&&y<1&&h>2.3)logStreetTree(x,z,Math.min(2.7,.45+h*.23));
		const urban=streets&&(setting==='planter'||setting==='auto'&&Math.abs(y)<.075&&x>-161&&x<115&&z>-11&&z<114);
		const base=urban?tub(x,y,z,h):y;
		if(!urban&&y<.23)courtSolid(x,z,Math.min(.72,h*.17));
		const variant=Math.floor(hash(x+17,z+12)*firDetail.length),angle=hash(z,x)*PI*2;
		if(streets&&(urban||y>=.045||y>=-.07&&x>-510&&x<490&&Math.abs(z)<425)){
			put(x,base,z,h,h,h,0xffffff,angle,(urban?festiveFirDetail:firDetail)[variant],gardenMaterial);
			winterFlora.fir++;
			if(urban){winterFlora.fullCrowns++;decorateFir(x,base,z,h,variant,angle);}
		}else for(let j=0;j<3;j++)
			put(x,y+h*.494,z,h*.62,h,1,0xffffff,(j*PI)/3,card,needles);
		shadow(x,z,h*.84,h*.75);
	}
	for (const [x, z] of [
		[-36, -6],
		[-34, -10],
		[-33, 8],
		[29, 8],
		[31, 6],
		[21, -10],
		[198, -46],
		[210, -39],
		[213, -49],
		[195, -40],
		[222, -44],
		[-21, 12],
		[23, 11],
	])
		tree(x, 0, z, 5 + rnd() * 6);

	const branchGeo=new T.CylinderGeometry(.35,1,1,7),branchMat=new T.MeshLambertMaterial({color:0xffffff});
	const needleGeo=(()=>{
		const verts=[],idx=[],n=12;
		for(let ring=0;ring<4;ring++)for(let j=0;j<n;j++){
			const a=2*PI*j/n,r=[.72,1,.57,.065][ring]*(j%2?1:.71);
			verts.push(r*cos(a),[-.5,-.32,.11,.56][ring]+(j%2?0:.12)*(ring===1?1:0),r*sin(a));
			const k=ring*n+j,next=ring*n+(j+1)%n;
			if(ring)idx.push(k,next,k-n,next,next-n,k-n);
		}
		const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();return g;
	})();
	function branch(a,b,r,col){
		const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=hypot(dx,dy,dz);
		if(len<.029)return;
		put((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,col,atan2(dx,dz),branchGeo,branchMat,Math.acos(dy/len),0,len>.54);
	}
	function roadsideTree(x,z,h,key){
		logStreetTree(x,z,Math.min(2.7,.44+h*.29));
		const fir=key>.64,n=(i,j)=>hash(x+i*11.9,z+j*3.74),trunk=fir?0x564c3e:key>.27?0x898071:0x665a4c;
		const scale=Math.min(7.6,h*.77+.5),sway=(n(0,9)-.5)*.55,dz=(n(4,6)-.5)*.43;
		const at=q=>[x+sway*q*q,scale*q,z+dz*q*q];
		branch(at(0),at(.52),scale*.031,trunk);branch(at(.43),at(.96),scale*.021,trunk);
		courtSolid(x,z,.19);
		if(fir){
			for(let i=0;i<7;i++){
				const q=.29+i*.107,a=at(q),rw=(.26-.021*i)*scale;
				put(a[0],a[1],a[2],rw,scale*.27,rw,[0x344e41,0x2c5140,0x38574c][i%3],i*1.9,needleGeo,branchMat,0,0,true);
				if(i%2===1)put(a[0]-.055,a[1]+.078,a[2]-.061,rw*.71,scale*.212,rw*.76,0xc7d1d0,i*1.9+.20,needleGeo,branchMat,0,0,true);
			}
		}else{
			for(let i=0;i<9;i++){
				const a=at(.36+i*.055),theta=i*2.399+n(i,6)*.38;
				const reach=scale*(.18+.12*n(i,4))*(1.-.050*i);
				const fork=[a[0]+reach*cos(theta)*.58,a[1]+scale*.17,a[2]+reach*sin(theta)*.58];
				branch(a,fork,scale*(.012-i*.00067),i%2?0x716556:trunk);
				branch(fork,[a[0]+reach*cos(theta),a[1]+scale*(.24+n(i,2)*.08),a[2]+reach*sin(theta)],.038,0x847668);
				for(let j=-2;j<=2;j++){
					const q=theta+j*.54+n(i,j+7)*.25,rt=reach*(.25+n(i,j+3)*.31);
					const p=[fork[0]+rt*cos(q),fork[1]+rt*.72,fork[2]+rt*sin(q)];
					const h=[p[0]+rt*.54*cos(q+.12),p[1]+rt*.47,p[2]+rt*.53*sin(q+.12)];
					branch(fork,p,.022,j%2?0xa99c8e:0x736a60);
					branch(p,h,.011,j%2?0xb6afa2:0x8f8377);
					if(j%2===0)branch(p,[h[0]+.16*sin(q),h[1]+.135,h[2]-.19*cos(q)],.009,0xb4aa9d);
				}
			}
		}
		shadow(x,z,scale*.55,scale*.49);roadInfo.trees++;
	}
	const roadClear=(x,z)=>(nearest(x,z)?.distance??99)>8;
    const treeStreets=(streets?auditedRoads.map(r=>r.points):[...approach.roads,...rosa.roads,...approach.service]).flatMap(p=>p.slice(1).map((a,i)=>[p[i],a]));

	for(const [x,z] of approach.plantings){
		const h=4+hash(x,z)*9;
		if(!roadClear(x,z))continue;
        if(streets&&(apronTree(x,z)||crossingStops.some(c=>hypot(c.x-x,c.z-z)<6.45)))continue;
		if(streets&&railClear(x,z)||unplannedInCourt(x,z)||inCut(x,z) || z>hillside(x,1)+18 || z<hillside(x,-1)-18)continue;
		const roadTree=streets&&x> -1045&&x<470&&treeStreets.some(([a,b])=>walkGap(x,z,a,b)<16.1**2);
		if(roadTree){
			if(auditedRoadPlot(x,z,1.06)&&freeStreetObject(x,z,.19))roadsideTree(x,z,h,hash(z,x));
			continue;
		}
		if(hash(z,x)<.28) tree(x,-.1,z,h);
		else{
			const a=hash(x+3,z)*PI;
			for(const turn of [a,a+PI*.5])put(x,h*.5-.1,z,h*.73,h,1,0xffffff,turn,card,twigs);
			shadow(x,z,h*.87,h*.62);
		}
	}
	for(let i=0;i<1400;i++){
		const x=rnd()*2390-1350,side=i%2?1:-1;
		const z=hillside(x,side)+side*(rnd()*21+1);
		if(roadClear(x,z)&&!(streets&&railClear(x,z))&&!inCut(x,z) && (x>-1000||side<0||z>-.2*x-1110))tree(x,-.39,z,5+rnd()*12);
	}
	for(const [x,z] of [[196,-58],[211,-61],[225,-54],[322,-72],[327,-61],[340,-56],[351,-62]]){
		tree(x,-.17,z,6+rnd()*5);
	}
	// Sample the same height field for the terrain and its forest.
	function hash(x, z) {
		let n = Math.imul(x, 1597334677) ^ Math.imul(z, 3812015801);
		n = Math.imul(n ^ (n >>> 16), 2246822507);
		return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
	}
	function noise(x, z) {
		const a = Math.floor(x),
			b = Math.floor(z),
			s = x - a,
			t = z - b;
		const u = s * s * (3 - 2 * s),
			v = t * t * (3 - 2 * t);
		return (
			((1 - u) * hash(a, b) + u * hash(a + 1, b)) * (1 - v) +
			v * ((1 - u) * hash(a, b + 1) + u * hash(a + 1, b + 1))
		);
	}
	// Continuous canopy. Bake ridged noise with wrapped lattice coordinates so
	// slopes share an unbroken texture even when seen from high above the valley.
	const forestMap = painted(768, 768, (c) => {
		const img = c.createImageData(768, 768);
		function tile(x, y, l) {
			const u = (x * l) / 768,
				v = (y * l) / 768,
				a = Math.floor(u),
				b = Math.floor(v);
			const s = u - a,
				t = v - b,
				p = s * s * (3 - 2 * s),
				q = t * t * (3 - 2 * t);
			const value = (i, j) => hash((i + l) % l, (j + l) % l);
			return (
				(value(a, b) * (1 - p) + value(a + 1, b) * p) * (1 - q) +
				(value(a, b + 1) * (1 - p) + value(a + 1, b + 1) * p) * q
			);
		}
		for (let y = 0; y < 768; y++)
			for (let x = 0; x < 768; x++) {
				const i = (x + y * 768) * 4,
					j = x + 15 * tile(x, y, 19),
					k = y + 19 * tile(y, x, 24);
				const a = tile(j, k, 24),
					b = tile(j, k, 65),
					v = tile(j, k, 147);
				const lum =
					99 +
					59 * a +
					47 * b +
					27 * v +
					76 * (a - tile(j + 6, k + 6, 24)) +
					57 * (b - tile(j + 3, k + 3, 65)) +
					(rnd() - 0.5) * 68;
				img.data[i] = lum - 11 + 16 * v;
				img.data[i + 1] = lum;
				img.data[i + 2] = lum + 21 - 44 * a;
				img.data[i + 3] = 255;
			}
		c.putImageData(img, 0, 0);
	});
	const leaf = new T.MeshLambertMaterial({ map: forestMap });
	const tuft = new T.IcosahedronGeometry(1, 0);
	const tufts = tuft.attributes.position;
	for (let i = 0; i < tufts.count; i++) {
		const x = tufts.getX(i),
			y = tufts.getY(i),
			z = tufts.getZ(i);
		tuft.attributes.uv.setXY(i, 0.25 + x * 0.09 - y * 0.04, 0.35 + z * 0.09 + y * 0.067);
	}
	for (let i = 0; i < tufts.count; i++)
		tuft.attributes.normal.setXYZ(i, tufts.getX(i), tufts.getY(i), tufts.getZ(i));
	const woodPalette = [0xdbe1ed, 0xbcc5d2, 0x98a7af, 0x889aa5, 0xabbac8, 0xe0e6f1].map(
		(c) => new T.Color(c),
	);
	function foliage(x, d) {
		const t = noise(x * 0.015, d * 0.021) * 3.7 + 0.9 * noise(x * 0.031, d * 0.044);
		return woodPalette[Math.floor(t)]
			.clone()
			.lerp(woodPalette[Math.ceil(t)], t % 1)
			.multiplyScalar(0.85 + 0.6 * noise(x * 0.036, d * 0.038));
	}
	for (const side of [-1, 1]) {
		const geo = new T.BufferGeometry(),
			pos = [],
			colors = [],
			idx = [],
			uv = [];
		if(side===1)continue;
        const stride=window.ride.compact?2:1, nx=300/stride+1,nz=Math.ceil(97/stride)+1;
		function terrain(x, d) {
			const z = hillside(x,side) + side*d;
			const roll = noise(x * 0.005 + 15, d * 0.004);
			const y =
				-9 +
				d * (0.29 + 0.26 * roll + 0.13 * sin(0.008 * x + side)) +
				(noise(x * 0.012, d * 0.013) - 0.5) * Math.min(d * 0.75, 63) +
				(noise(x * 0.044, d * 0.041) - 0.5) * Math.min(d * 0.2, 13);
			return [x, side>0?Math.min(slopeLimit(x,z,y),lowerCorridor(x,z,streets),olympia?olympiaCap(x,z):Infinity):y, z];
		}
		for (let j = 0; j < nz; j++)
			for (let i = 0; i < nx; i++) {
				const x = (i*stride - 150) * 10, row=Math.min(j*stride,97), d=row*6+row*row*.085,
					[, y, z] = terrain(x, d);
				pos.push(x, y, z);
				uv.push(x / 104, d / 100);
				const color = foliage(x, d)
					.lerp(
						new T.Color(0x788b9a),
						Math.min(1, Math.max(0, (y - 256 + noise(x * 0.017, d * 0.022) * 72) / 150)),
					)
					.lerp(
						new T.Color(0xe4eff7),
						Math.min(1, Math.max(0, (y - 410 + noise(x * 0.012, d * 0.017) * 71) / 117)),
					)
					.multiplyScalar(0.72 + 0.5 * noise(x * 0.011, d * 0.012));
				colors.push(...color.toArray());
				const k = i + j * nx;
				if (i && j) idx.push(k - nx - 1, k - 1, k, k - nx - 1, k, k - nx);
			}
		geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
		geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
		geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
		geo.setIndex(idx);
		geo.computeVertexNormals();
		mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, map: forestMap })).userData.ridge=true;
		for (let i = 0; i < 27700; i++) {
			const x = rnd() * 2540 - 1440,
				d = 14 + Math.pow(rnd(), 1.38) * 484;
			const [, y, z] = terrain(x, d);
			if (y < -5 || y > 285 || (streets&&railClear(x,z)) || unplannedInCourt(x,z) || inCut(x,z)||olympia&&y+10>olympiaCap(x,z)) continue;
			if(streets&&y<12&&x>-1060&&x<475&&treeStreets.some(([a,b])=>walkGap(x,z,a,b)<11.4**2))continue;
			const r = 1.44 + rnd() * 2.13 + d * 0.004;
			const color = foliage(x, d).multiplyScalar(0.92 + rnd() * 0.44);
			if (i % 5 === 0)
				put(x, y + r * 0.025, z, r*1.4, r*.46, r, color, rnd()*PI, tuft, leaf);
			if (d < 328 + noise(x / 45, d / 51) * 164)
				for (let k = 0; k < 2; k++)
					put(x, y + r * 1.13, z, r * 2.39, r * 4.43, 1, 0xe6edf2, k * PI * 0.5 + hash(i,5), card, hash(i,12)<.67?twigs:needles);
		}
	}
	// A high range closes the skyline at the end of the river.
	const peaks = new T.PlaneGeometry(4600, 1, 520, 120),
		hp = peaks.attributes.position;
	const peakColors = [];
	for (let j = 0; j < hp.count; j++) {
		const x = hp.getX(j),
			d = (0.5 - hp.getY(j)) * 840;
		const u = x + d * 0.34 + 64 * noise(x * 0.008, d * 0.006);
		const blade = 1 - Math.abs(2 * noise(u * 0.012, d * 0.004) - 1);
		const level =
			319 +
			73 * sin(x * 0.006) +
			90 * noise(u * 0.005, d * 0.009) +
			blade * 69 +
			32 * noise(u * 0.043, d * 0.013);
		const y = level - d * 0.77;
		hp.setXYZ(j, x, y, d);
		const ice = Math.min(1, Math.max(0, (y - 310 + blade * 62 + noise(u * 0.037, d * 0.018) * 42) / 50));
		peakColors.push(
			...new T.Color(0x5d748b)
				.lerp(new T.Color(0xfaf8f6), ice)
				.multiplyScalar(0.65 + noise(x * 0.1, d * 0.07) * 0.67)
				.toArray(),
		);
	}
	peaks.setAttribute('color', new T.Float32BufferAttribute(peakColors, 3));
	peaks.computeVertexNormals();
	// The DEM now covers the east ridge. The old backdrop cut across it
	// with a straight exposed edge. Keep the western valley in spatial strips
	// so short-range mirrors don't submit the entire 4.6 km mesh.
	const peakMat = new T.MeshLambertMaterial({ vertexColors:true, side:T.DoubleSide, flatShading:true });
	for (let start=0;start<520;start+=52) {
		const strip=new T.BufferGeometry(), indices=[], bounds=new T.Box3(), point=new T.Vector3();
		for(const [name,attr] of Object.entries(peaks.attributes)) strip.setAttribute(name,attr);
		for(let row=0;row<120;row++) {
			const first=(row*520+start)*6;
			for(let i=first;i<first+52*6;i++) {
				const id=peaks.index.getX(i);
				indices.push(id);
				bounds.expandByPoint(point.fromBufferAttribute(hp,id));
			}
		}
		strip.setIndex(indices);
		strip.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
		if(window.ride.compact){
   const low=[]
   for(let row=0;row<120;row+=2)for(let col=start;col<start+52;col+=2){
    const i=row*521+col
    low.push(i,i+1042,i+2,i+1042,i+1044,i+2)
   }
   strip.setIndex(low)
  }
  const ridge=mesh(strip,peakMat,-1770,0,-1810);ridge.rotation.y=.82;ridge.userData.ridge=true;
	}

	// Stone inlay, café terraces and flower beds.
	for (let j = -3; j <= 3; j++) put(j * 5, 0.019, -3, 0.12, 0.021, 29, 0xf2debe);
	for (let j = -3; j <= 2; j++) put(0, 0.019, j * 5, 30, 0.02, 0.12, 0xffdfb8);
	for (const radius of [5.9, 6.21]) {
		const ring = mesh(
			new T.RingGeometry(radius, radius + 0.16, 80),
			new T.MeshStandardMaterial({ color: 0xffe6cd }),
			0,
			0.032,
			0,
		);
		ring.rotation.x = -PI / 2;
	}
	// One bentwood set for every outdoor café. Geometry stays shared per cell.
	const dining=bistro();
	const bit=(x,y,z,w,h,d,c,g,a,m)=>put(x,y,z,w,h,d,c,a,g,m);
	function placeChair(x,z,y,yaw,color){
		dining.chair(bit,x,z,y,yaw,color);
		put(x,y+.005,z,.97,.94,1,0xffffff,yaw,card,contact,-PI/2);
		courtSolid(x,z,.258);
	}
	function placeTable(x,z,y,yaw,parasol=false){
		dining.table(bit,x,z,y,yaw,parasol);
		put(x,y+.004,z,2.2,2.2,1,0xffffff,yaw,card,contact,-PI/2);
		courtSolid(x,z,.603);
	}
	// Scalloped panels, stitched seams and the folding ribs on the underside.
	const canopyCloth=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.94});
	const awningPanels=[[],[]],edging=[],ribs=[];
	const rib=(a,b,r)=>{
		const start=new T.Vector3(...a),end=new T.Vector3(...b),mid=start.clone().lerp(end,.5);
		const g=new T.CylinderGeometry(r,r,end.distanceTo(start),6);
		g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize()));
		return g.translate(...mid);
	};
	const facet=(dst,a,b,c,d)=>dst.push(...a,...b,...d,...b,...c,...d);
	const nRibs=10;
	for(let i=0;i<nRibs;i++){
		const a=i*2*PI/nRibs,b=(i+1)*2*PI/nRibs;
		const pt=(s,f,h=0)=>[1.86*f*(cos(a)*(1-s)+cos(b)*s),
			2.91-.54*f-.108*sin(f*PI)-.047*sin(s*PI)*f+h,
			1.86*f*(sin(a)*(1-s)+sin(b)*s)];
		for(let j=0;j<6;j++){
			const s=j/6,t=(j+1)/6;
			for(let k=0;k<4;k++){
				const f=k/4,g=(k+1)/4;
				facet(awningPanels[i%2],pt(s,f),pt(s,g),pt(t,g),pt(t,f));
			}
			const hem=q=>-.11-.07*sin(q*PI);
			facet(awningPanels[i%2],pt(s,1),pt(s,1,hem(s)),pt(t,1,hem(t)),pt(t,1));
			facet(edging,pt(s,1,hem(s)),pt(s,1,hem(s)-.022),pt(t,1,hem(t)-.022),pt(t,1,hem(t)));
		}
		for(let k=0;k<4;k++)ribs.push(rib(pt(0,k/4,-.012),pt(0,(k+1)/4,-.012),.017));
		ribs.push(rib([0,2.02,0],pt(0,.52,-.018),.013));
	}
	function fabric(pts){
		const g=new T.BufferGeometry();
		g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();
		return g;
	}
	const panels=awningPanels.map(fabric),hem=fabric(edging),spokes=mergeGeometries(ribs);
	for(const [x,z] of [
		[-25,-7],[-31,-5],[-25,-13],[-31,-11],[25,-7],[30,-9],[25,-13],[31,-15],
		[21,75],[25,79],[31,79],[-63,67],[-68,65],[-73,63],[-85,56],[-90,54],[-95,51],
	]){
		const tone=rnd(),a=(tone-.5)*.87;
		const [cloth,fold,cushion]=x< -31?[0x28534e,0x406862,0x418581]:tone>.4?
			[0xffe6be,0xf4ca97,0xb85259]:[0x9d3942,0xb94a4c,0xae485d];
		const y=.034;
		shadow(x,z,5.5,5.5);
		placeTable(x,z,y,a,true);
		for(let j=0;j<4;j++){
			const face=j*PI/2+a,r=.94+.054*sin(3*x+j);
			placeChair(x+sin(face)*r,z+cos(face)*r,y,face+PI+.095*cos(z+j),cushion);
			if(!(j%2))dining.setting(bit,x,z,y,face,cushion);
		}
		put(x,1.91,z,.031,2.18,.031,0x704329,0,poleGeo);
		for(const h of [.88,2,2.91])put(x,h,z,.061,.11,.061,0xc2965a,0,poleGeo);
		put(x,3.003,z,.067,.078,.067,0xdea45f,0,bauble);
		put(x,0,z,1,1,1,cloth,a,panels[0],canopyCloth);
		put(x,0,z,1,1,1,fold,a,panels[1],canopyCloth);
		put(x,0,z,1,1,1,0xffdb92,a,hem,canopyCloth);
		put(x,0,z,1,1,1,0x86613f,a,spokes);
	}

	for (const [x, z] of [
		[-20, -6],
		[-20, 4],
		[20, -6],
		[20, 4],
		[33, 11],
		[-30, 12],
		[-12, 20],
		[24, 18],
		[-13, 63],
		[19, 61],
		[32, 60],
		[49, 8],
		[66, 4],
		[-49, 9],
		[-64, 5],
		[-31, 73],
		[-17.6, 74],
		[-29, 72.2],
		[-40, 59],
		[-56, 55],
		[-87, 46],
		[-101, 41],
		[15, 72],
		[46, 62],
	]) {
		shadow(x, z, 6, 3);
		if(streets){
			put(x,.315,z,3.54,.61,1.26,0x604e44,0,boxGeo,planterStone);
			put(x,.594,z,3.39,.09,1.12,0x4f4a3e);
			for(const side of [-1,1])for(const xx of [-1.25,-.63,0,.63,1.25])put(x+xx,.331,z+side*.632,.016,.48,.012,0x766357);
			for(const side of [-1,1]){
				put(x,.664,z+side*.631,3.68,.145,.116,0xb5a798);
				put(x+side*1.78,.664,z,.12,.145,1.32,0xae9e90);
			}
			for(let j=0;j<29;j++){
				const u=x-1.54+(j%10)*.335+(hash(x+j,z)-.5)*.135;
				const v=z-.445+Math.floor(j/10)*.345+(hash(z+j,x)-.5)*.13;
				const h=.85+.59*hash(x-z,j),k=(j+Math.floor(hash(x,z)*4))%4;
				put(u,.658,v,h,h,h,0xffffff,hash(u,v)*2*PI,bedsDetail[k],gardenMaterial);
				if(j%2===0){
					put(u+.093,.686+.036*hash(j,x),v+.032,.27+.16*hash(z,j),.059+.052*hash(j,z),.17+.12*hash(x,j),0xffffff,hash(j,v)*2*PI,softSnowGeo,gardenSnow);
					winterFlora.planterSnow++;
				}
				winterFlora.plantClusters++;
			}
			for(let j=0;j<8;j++){
				const u=x-1.49+(j%4)*.97+.19*hash(x,j),v=z+(j<4?-.602:.604);
				put(u,.742,v,.37+.22*hash(z,j),.053+.035*hash(j,z),.20,0xffffff,0,softSnowGeo,gardenSnow);
				winterFlora.planterSnow++;
			}
			winterFlora.beds++;
			for(let j=0;j<46*4;j++)rnd(); // Leave unrelated placement seeds unchanged.
			continue;
		}
		put(x, 0.34, z, 3.5, 0.67, 1.24, 0x52463f);
		put(x, 0.68, z, 3.68, 0.16, 1.38, 0xc0ad98);
		for (let j = 0; j < 46; j++) {
			const u = x + 3 * rnd() - 1.5,
				v = z + 0.94 * rnd() - 0.47;
			put(u, 0.75 + rnd() * 0.44, v, 0.43, 0.37, 0.38, 0x31543e, 0, gravel);
			put(u, 1.11 + rnd() * 0.24, v, 0.14, 0.12, 0.14, j % 2 ? 0xb82350 : 0xffbe80, 0, gravel);
		}
	}
	// Timber chalets leave the riverside lane and the shop thresholds open.
	const amber = new T.MeshBasicMaterial({
		map: glow,
		transparent: true,
		opacity: 0.46,
		blending: T.AdditiveBlending,
		depthWrite: false,
	});
	function pool(x, z, w, d, a = 0) {
		put(x, 0.046, z, w, d, 1, 0xff9637, a, card, amber, -PI / 2);
	}
	// A continuous public floor sits under the tower and both hotel wings.
	function winterHall() {
		const brass=0xc79554, bronze=0x49382e, oak=0x75462f, bottle=0x20534f;
		const lamp=new T.MeshBasicMaterial({color:0xffdc99});
		const interior=new T.MeshStandardMaterial({roughness:.59,emissive:0x653c23,emissiveIntensity:.175});
		const grain=painted(512,512,c=>{
			c.fillStyle='#f4dabe';c.fillRect(0,0,512,512);
			for(let i=0;i<460;i++){
				c.strokeStyle=i%4?'#8f3f1514':'#fff6ea60';c.lineWidth=i%3+.4;
				c.beginPath();
				for(let x=0;x<=512;x+=8)c.lineTo(x,i*1.12+3*sin(x*.024+i*.03)+1.34*sin(x*.066+i*.17));
				c.stroke();
			}
		});
		const woodwork=new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.014,roughness:.49,emissive:0x24140b});
		const carpet=new T.MeshStandardMaterial({color:0x952f2c,roughness:.95,emissive:0x3a1209});
		const pane=new T.MeshStandardMaterial({color:0x9db6c7,transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide});
		const ceiling=4.58;
		const runner=segment([-20.6,-26.44],[18.6,-26.44]);
		runner.block(19.6,.093,0,39.2,.012,3.6,0xffffff,carpet);
		for(const side of [-1,1]){
			for(const d of [1.52,1.68])runner.block(19.6,.104,side*d,39.2,.011,.042,brass);
			for(let j=0;j<63;j++)put(-20.35+j*.624,.107,-26.44+side*1.61,.12,.012,.12,cream,PI/4);
		}
		const fixtures=[];
		function obstacle(x,z,w,d){fixtures.push({u:x+7,v:z+19.15,w,h:d});
			put(x,.122,z,w*1.87,d*2.21,1,0x291e1a,0,card,contact,-PI/2);}
		function panel(x,y,z,w,h,d,col,mat=interior){
			put(x,y,z,w,h,d,col,0,boxGeo,col===oak?woodwork:mat);
		}
		const footprint=[[-7,-19.15],[5,-19.15],[5,-19.89],[20.8,-19.89],[20.8,-33.93],[-22.8,-33.93],[-22.8,-19.89],[-7,-19.89]];
		const marble=painted(1024,1024,c=>{
			c.fillStyle='#7e715f';c.fillRect(0,0,1024,1024);
			for(let i=0;i<8;i++)for(let j=0;j<8;j++){
				c.fillStyle=['#f2e4cb','#e9dbc3','#e1d3bc'][(i*11+j*17+i*j)%3];
				c.fillRect(i*128+1,j*128+1,126,126);
				c.fillStyle='#315250';c.beginPath();
				for(const [x,y] of [[0,-19],[19,0],[0,19],[-19,0]])c.lineTo(i*128+64+x,j*128+64+y);
				c.fill();
			}
		});
		slab(footprint,.086,new T.MeshStandardMaterial({map:marble,roughness:.38,emissive:0x442b19}),6.4);
		panel(cx,4.66,-26.91,43.6,.24,14.06,cream);
		panel(cx,2.32,-33.8,43.6,4.63,.28,cream);
		for(const s of [-1,1]){
			panel(cx+s*21.66,2.31,-26.91,.28,4.62,14.04,plaster);
			panel(cx+s*5.87,2.31,-19.52,.26,4.62,.76,cream);
			for(let row=0;row<2;row++)for(let j=-2;j<=2;j++){
				const u=cx+s*13.9+j*3;
				arch(u,5.48+4*row,-33.98,1.77,2.8,PI);
				panel(u,6.67+row*4,-34.14,.065,2.35,.08,brass);
			}
		}
		// Arched cutouts with separate reveals, fanlights and recessed metalwork.
		const arches=new Map();
		function arcade(x,z,pitch,count){
			const width=pitch*count;
			for(let j=0;j<count;j++){
				const u=x+(j-(count-1)/2)*pitch, entrance=u===cx;
				const r=entrance?1.55:pitch*.398, spring=entrance?2.86:2.97;
				const shape=new T.Shape();
				shape.moveTo(-pitch/2,0);shape.lineTo(-r,0);shape.lineTo(-r,spring);
				shape.absarc(0,spring,r,PI,0,true);
				shape.lineTo(r,0);shape.lineTo(pitch/2,0);shape.lineTo(pitch/2,ceiling+.06);shape.lineTo(-pitch/2,ceiling+.06);
				if(!arches.has(r))arches.set(r,{
					geo:new T.ExtrudeGeometry(shape,{depth:.44,bevelEnabled:false,curveSegments:16}),
					outer:new T.TorusGeometry(1,.105/(r+.075),6,32,PI),
					inner:new T.TorusGeometry(1,.042/(r-.024),6,32,PI)
				});
				const {geo,outer,inner}=arches.get(r);
				put(u,0,z-.26,1,1,1,plaster,0,geo);
				for(const [radius,rim,v,col] of [[r+.075,outer,.19,cream],[r-.024,inner,.03,brass]]){
					put(u,spring,z+v,radius,radius,radius,col,0,rim);
				}
				for(const side of [-1,1]){
					const a=u+side*r;
					panel(a,1.47,z+.1,.14,2.97,.24,cream);
					panel(a,2.92,z+.16,.32,.16,.35,cream);
					panel(a,.24,z+.16,.34,.48,.34,cream);
				}
				panel(u,spring+r+.05,z+.19,.24,.33,.26,cream);
				put(u,spring,z-.04,r,.06,r,0x8fbbce,0,archGeo,pane,-PI/2);
				for(let k=-2;k<=2;k++){
					const a=k*PI/6;
					put(u+.5*r*sin(a),spring+.5*r*cos(a),z,.043,r,.065,bronze,0,boxGeo,stucco,0,-a);
				}
				panel(u,spring,z,2*r,.106,.16,bronze);
				if(entrance)continue;
				panel(u,1.57,z-.05,2*r,2.8,.042,0xffffff,pane);
				panel(u,.2,z,2*r,.4,.35,cream);
				for(let k=-1;k<=1;k++)panel(u+k*r*.56,1.66,z,.06,2.61,.084,bronze);
				panel(u,1.07,z,2*r,.063,.09,bronze);
			}
			festive(segment([x-width/2,z+.48],[x+width/2,z+.48]),0,width,4.81,0,.29,true);
		}
		arcade(cx,-19.15,4,3);
		for(const s of [-1,1]){
			const x=cx+s*13.9;
			arcade(x,-19.89,3.16,5);
			for(const y of [5.28,9.26,12.95])panel(x,y,-19.65,15.7,.09,.28,brass);
			for(let j=0;j<=5;j++){
				const u=x+(j-2.5)*3.16;
				panel(u,8.99,-19.76,.32,7.56,.39,cream);
				for(const y of [5.44,8.68,9.33,12.54])panel(u,y,-19.7,.49,.18,.54,cream);
			}
			for(let j=-2;j<=2;j++){
				const u=x+j*3;
				for(const y of [5.51,9.54]){
					panel(u,y+.98,-19.68,1.63,1.9,.10,0xffc881,(j+s+y>8||j===1)?lamp:interior);
					for(const dx of [-.77,-.39,.39,.77])panel(u+dx,y+.94,-19.56,.043,1.84,.074,bronze);
					panel(u,y+.92,-19.56,1.66,.054,.084,bronze);
				}
				panel(u,5.37,-19.22,2.24,.14,1.13,cream);
				for(let k=-6;k<=6;k++)panel(u+k*.17,5.86,-18.73,.035,.94,.046,metal);
				for(const y of [5.55,6.31])panel(u,y,-18.73,2.2,.063,.067,metal);
				for(const side of [-1,1])panel(u+side*1.08,6.31,-19.2,.06,.069,.99,metal);
				if(j%2===0)wreath(u,5.93,-18.62,.51);
			}
			for(const d of [-1,1])put(x,15.01,-26.93+d*3.57,16.48,.125,8.38,snow,0,boxGeo,stucco,d*.43);
			for(const dx of [-5.72,5.72]){
				panel(x+dx,16.04,-28.2,.75,2.72,.86,0xad7051);
				panel(x+dx,17.39,-28.2,1,.16,1.04,cream);
			}
			for(const dx of [2.24,5.61]){
				const u=cx+s*dx;
				panel(u,12.67,-19.03,.37,15.26,.36,cream);
				for(const y of [5.48,11.52,19.52])panel(u,y,-18.98,.63,.25,.55,cream);
			}
			for(let k=0;k<33;k++)panel(cx+s*5.69,5.62+k*.748,-19.02,.58,.68,.35,k%2?cream:0xe6d0ad);
			for(const y of [7.1,14.44]){
				const u=cx+s*4.12;
				panel(u,y,-18.99,1.59,.16,.55,cream);
				panel(u,y+1.44,-18.95,.057,2.69,.12,brass);
				panel(u,y+2.34,-18.95,1,.068,.11,brass);
			}
			for(const dx of [2,5.27]){
				const u=cx+s*dx;
				panel(u,2.29,-18.69,.35,.75,.35,brass);
				panel(u,2.34,-18.56,.27,.59,.28,ivory,lamp);
				panel(u,2.71,-18.58,.47,.11,.49,metal);
				pool(u,-18,3,3);
			}
		}
		// Recessed loggia and carved stone surround on the main axis below the dial.
		const gilded=new T.MeshStandardMaterial({color:0xffdb87,metalness:.36,roughness:.37,emissive:0x975316,emissiveIntensity:.35});
		for(const y of [6.06,13.65]){
			arch(cx,y,-19.04,3.18,5.02,0,cream,glass,0x403735);
			for(let i=-2;i<=2;i++){
				const x=cx+i*.565;
				panel(x,y+1.65,-18.846,.494,3.22,.076,0xebac63,lamp);
				panel(x,y+1.65,-18.799,.022,3.22,.042,brass);
			}
			for(let j=0;j<4;j++)panel(cx,y+.83*j,-18.744,3,.076,.085,bronze);
			for(let j=-3;j<=3;j++){
				const a=j*PI/8;
				put(cx+.77*sin(a),y+3.42+.77*cos(a),-18.803,.062,1.56,.05,brass,0,boxGeo,stucco,0,-a);
			}
			for(let j=-7;j<=7;j++){
				const a=j*PI/15;
				put(cx+1.76*sin(a),y+3.42+1.76*cos(a),-18.89,.328,.38,.46,cream,0,boxGeo,stucco,0,-a);
			}
			panel(cx,y-.21,-18.39,5.2,.32,2.16,cream);
			panel(cx,y-.024,-18.39,5.29,.084,2.18,snow);
			for(const side of [-1,1]){
				const x=cx+side*2.36;
				panel(x,y+.48,-17.49,.32,1.12,.33,cream);
				panel(x,y+.97,-18.21,.083,.09,1.57,metal);
				put(x,y+1.18,-17.49,.17,.21,.17,brass,0,round);
				put(x,y-.65,-18.43,.34,.37,1.44,cream,0,boxGeo,stucco,-.46);
			}
			for(let j=-14;j<=14;j++)panel(cx+.154*j,y+.47,-17.47,.043,.94,.061,metal);
			for(const k of [.16,.92])panel(cx,y+k,-17.46,4.65,.091,.102,metal);
			festive(segment([cx-2.34,-17.32],[cx+2.34,-17.32]),0,4.68,y+.87,0,.47,true);
			wreath(cx,y+.53,-17.15,.74);
		}
		for(const y of [5.12,12.21,19.76,29.82]){
			panel(cx,y,-19.03,12.15,.17,.5,cream);
			panel(cx,y+.14,-19.02,12.23,.063,.56,brass);
		}
		for(let j=0;j<60;j++){
			const angle=j*PI/30;
			put(cx+3.84*sin(angle),25.33+3.84*cos(angle),-19.01,.369,.44,.39,cream,0,boxGeo,stucco,0,-angle);
			if(j%5===0)put(cx+3.84*sin(angle),25.33+3.84*cos(angle),-18.775,.113,.112,.089,0xffffff,0,round,gilded);
		}
		for(const radius of [3.23,3.61,4.07])put(cx,25.33,-18.89,radius,radius,radius,0xffffff,0,new T.TorusGeometry(1,.022,7,64),gilded);
		for(let i=0;i<4;i++){
			const a=i*PI/2;
			for(const [y,d,n,step] of [[34.16,4.42,5,1.56],[39.35,2.48,3,1.23]]){
				for(let j=0;j<n;j++){
					const k=(j-(n-1)/2)*step;
					for(let l=0;l<8;l++)put(cx+k*cos(a)+d*sin(a),y+l*.38,cz-k*sin(a)+d*cos(a),step*.58,.089,.112,brass,a);
				}
			}
			const start=[cx-6.45*cos(a)+6.71*sin(a),cz+6.45*sin(a)+6.71*cos(a)];
			const end=[cx+6.45*cos(a)+6.71*sin(a),cz-6.45*sin(a)+6.71*cos(a)];
			festive(segment(start,end),0,12.9,33.59,0,.58,true);
		}
		for(const [y,r] of [[45,.52],[46,.31],[50.8,.19],[52.1,.34]])put(cx,y,cz,r,r,r,0xffffff,0,round,gilded);
		for(let j=0;j<8;j++){
			const angle=j*PI/4;
			put(cx+.66*sin(angle),51.99+.66*cos(angle),cz,.164,1.43,.174,0xffffff,0,firGeo,gilded,0,-angle);
		}
		for(const side of [-1,1]){
			for(let i=0;i<3;i++){
				const x=cx+side*13.9+(i-1)*4.51;
				panel(x,14.34,-20.417,1.21,.93,.091,cream);
				panel(x,14.34,-20.35,.99,.79,.086,0xd89148,lamp);
				panel(x,14.34,-20.29,.067,.91,.085,bronze);
				panel(x,14.34,-20.29,1.06,.068,.085,bronze);
			}
			for(const z of [-23.33,-26.91,-30.49]){
				const x=cx+21.42*side;
				put(x,2.14,z,2.74,3.47,.31,oak,PI/2);
				put(x-side*.18,2.14,z,2.57,3.27,.093,bottle,PI/2);
				const print=mesh(new T.PlaneGeometry(2.3,1.46),new T.MeshBasicMaterial({map:painted(960,600,c=>alpinePrint(c,Math.round(-z*2)))}),x-side*.26,2.24,z);
				print.rotation.y=-side*PI/2;
				put(x-side*.31,1.32,z,2.43,.076,.25,brass,PI/2);
			}
		}

		// Walnut coffer grid, fluted columns and brass ring chandeliers.
		panel(cx,1.32,-33.56,43,2.52,.19,oak);
		for(const y of [.24,1.37,2.52,4.26])panel(cx,y,-33.36,43,.125,.26,brass);
		for(let j=-4;j<=4;j++){
			const x=cx+j*4.72;
			panel(x,4.42,-26.72,.24,.27,13.62,oak);
			for(const z of [-22.79,-30.08]){
				if(j===0)continue;
				obstacle(x,z,.82,.82);
				put(x,2.28,z,.276,4.47,.276,cream,0,poleGeo,interior);
				for(const [y,r,h,col] of [[.28,.43,.44,oak],[.54,.38,.11,brass],[3.86,.33,.12,brass],[4.08,.45,.27,cream]]){
					put(x,y,z,r,h,r,col,0,poleGeo,interior);
				}
			}
		}
		const hoop=new T.TorusGeometry(1,.037,8,48);
		for(const x of [-17,-9,-1,7,15]){
			put(x,.126,-26.44,8,8,1,0xffad58,0,card,amber,-PI/2);
		}
		for(const z of [-20.4,-22.79,-26.44,-30.08,-33.31])panel(cx,4.39,z,43,.26,.26,oak);
		for(const x of [-17,-9,-1,7,15]){
			const z=-26.44, r=x===cx?1.56:.96;
			put(x,3.36,z,r,r,r,brass,0,hoop,interior,PI/2);
			for(let j=0;j<16;j++){
				const a=j*PI/8,u=x+r*cos(a),v=z+r*sin(a);
				if(j%4===0)panel(u,3.9,v,.035,1.06,.035,brass);
				put(u,3.24,v,.075,.165,.075,ivory,0,round,lamp);
				put(u,3.25,v,.72,.72,1,0xffffff,0,card,amber);
			}
		}
		for(const s of [-1,1]){
			for(const offset of [7.32,16.42]){
				const x=cx+s*offset;
				for(const z of [-21.32,-31.72]){
					obstacle(x,z,3.48,1.1);
					panel(x,.33,z,3.52,.49,1.06,oak);
					for(const dx of [-1.13,0,1.13]){
						panel(x+dx,.59,z,1.105,.2,1,bottle);
						panel(x+dx,.92,z+(z<-25?-.48:.48),1.118,.82,.18,bottle);
					}
					for(const dx of [-1.72,1.72])panel(x+dx,.69,z,.114,.25,1,brass);
				}
			}
			for(let j=1;j<=4;j++){
				const x=cx+s*(j*4.59+.15);
				panel(x,2.39,-33.14,3.82,2.44,.21,brass);
				const print=mesh(new T.PlaneGeometry(3.62,2.26),new T.MeshBasicMaterial({map:painted(960,600,c=>alpinePrint(c,j+(s>0?5:0)))}),x,2.39,-33.019);
				print.receiveShadow=false;
				panel(x,3.74,-32.89,2.2,.074,.23,brass);
				panel(x,3.69,-32.88,2,.051,.11,ivory,lamp);
			}
		}
		// Central relief of the valley in a brass-edged display case.
		obstacle(cx,-26.44,5.48,2.58);
		for(const [y,w,h,d,col] of [[.21,5.43,.22,2.45,bronze],[.62,5.26,.79,2.34,oak],[1.04,5.5,.105,2.58,brass],[1.12,5.41,.09,2.51,0x2e6277]]){
			panel(cx,y,-26.44,w,h,d,col);
		}
		// A single triangulated, snow-capped relief follows the river channel.
		const relief=new T.PlaneGeometry(5.28,2.34,100,50).rotateX(-PI/2);
		const samples=relief.attributes.position,colors=[];
		for(let j=0;j<samples.count;j++){
			const x=samples.getX(j),z=samples.getZ(j);
			const channel=Math.abs(z-.14*sin(x*3));
			const ridge=Math.max(0,1-Math.abs(channel-.79)*1.62);
			const rock=.66+.21*sin(x*5+z)+.13*cos(8*x-z*8)+.067*sin(x*37+z*53);
			const edge=Math.min(1,(2.64-Math.abs(x))*6,(1.17-Math.abs(z))*9);
			const height=ridge*rock*(z>0?.46:1.11)*edge;
			samples.setY(j,height);
			const tint=new T.Color(channel<.095?0x50c2cc:height>.53||height>.27&&z>0?0xfaf6e5:height>.28?0x79999a:0x34735a);
			colors.push(tint.r,tint.g,tint.b);
		}
		relief.setAttribute('color',new T.Float32BufferAttribute(colors,3));
		relief.computeVertexNormals();
		const model=mesh(relief,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,emissive:0x192426}),cx,1.172,-26.44);
		model.castShadow=true;
		for(let j=0;j<18;j++){
			const x=cx-2.24+(j%9)*.55,z=-26.44+(j<9?-.22:.22)+.14*sin((x-cx)*3);
			panel(x,1.26,z,.19,.19,.12,cream);
			panel(x,1.37,z,.205,.054,.14,j%3?0xa34c2b:0x314953);
			for(const side of [-1,1])panel(x+side*.048,1.31,z+.062,.035,.057,.01,cream,lamp);
		}
		sign('МЗЫМТА',cx,.69,-25.25,2.18,.44,0,'#324444','#ffd69b');
		panel(cx,2.49,-33.09,4.5,3.98,.3,bottle);
		const gear=new T.Group();root.add(gear);gear.position.set(cx,2.65,-32.77);
		const gearMetal=new T.MeshStandardMaterial({color:0xe0b369,metalness:.46,roughness:.32,emissive:0x512f13});
		for(const radius of [1.49,.48]){
			gear.add(new T.Mesh(new T.TorusGeometry(radius,.087,8,64),gearMetal));
		}
		const teeth=new T.InstancedMesh(boxGeo,gearMetal,44);
		for(let j=0;j<44;j++){
			const angle=j*PI/20;
			tmp.rotation.set(0,0,j<40?-angle:j*PI/4);
			tmp.position.set(j<40?1.61*sin(angle):0,j<40?1.61*cos(angle):0,0);
			tmp.scale.set(.122,j<40?.21:2.93,.135);tmp.updateMatrix();teeth.setMatrixAt(j,tmp.matrix);
		}
		gear.add(teeth);
		for(const [x,z] of [[-13.8,-26.44],[11.8,-26.44]]){
			obstacle(x,z,2.2,2.2);
			for(const [y,r,h,col] of [[.16,1.1,.136,bronze],[.64,.58,.92,oak],[1.13,1.09,.095,brass]]){
				put(x,y,z,r,h,r,col,0,poleGeo,interior);
			}
			put(x,1.44,z,.18,.55,.18,brass,0,poleGeo,interior);
			put(x,2.18,z,.36,.36,.36,0xffffff,0,round,gilded);
			for(let i=0;i<5;i++){
				const r=.57+i*.076;
				put(x,2.18,z,r,r,r,0xffffff,Math.sign(x)*i*.72,hoop,gilded,i*.38);
			}
		}
		return {footprint,fixtures,gear};
	}
	const landmark=streets?winterHall():null;

	// Lavanda market: the back lane is a covered arcade, the front stays open for kiosk queues.
	if(streets){
		const firGreen=0x214438, larch=0x865336, truss=0x553425;
		const lacquer=new T.MeshStandardMaterial({roughness:.81,emissive:0x411e0c,emissiveIntensity:.27});
		const lanternGlass=new T.MeshBasicMaterial({color:0xffd996});
		const litFir=(x,z,h)=>tree(x,0,z,h,'planter');
		const fronts=[
			[[18.49,108.91],[6.99,107.45],5.7,0x234653],
			[[36.67,110.63],[18.49,108.91],7.3,0x883c35],
			[[54.61,108.57],[36.67,110.63],7.3,0x883c35],
			[[74.69,100.42],[54.61,108.57],7.1,firGreen],
		];
		for(const [a,b,h,color] of fronts){
			const e=segment(a,b), n=Math.round(e.w/5.55), step=e.w/n;
			// A row of cross gables breaks up the long service roof. Each truss follows its bay.
			const span=step*.49, pitch=.55, ridge=h+span*pitch+.26;
			for(let j=0;j<n;j++){
				const u=(j+.5)*step, depth=8.8;
				for(let k=0;k<13;k++){
					const t=k/13;
					e.block(u,h+.11+t*(ridge-h),.12,2*span*(1-t),.215,.26,k%2?larch:truss);
					e.block(u,h+.11+t*(ridge-h),-depth,2*span*(1-t),.215,.26,truss);
				}
				for(const side of [-1,1]){
					const [px,pz]=e.at(u+side*span*.5,-depth*.45);
					const roll=-side*Math.atan(pitch),run=span*Math.hypot(1,pitch)+.13;
					put(px,ridge-span*pitch*.5,pz,run,.189,depth+1.23,truss,e.angle,boxGeo,stucco,0,roll);
					put(px,ridge-span*pitch*.5+.154,pz,run,.135,depth+1.26,snow,e.angle,boxGeo,stucco,0,roll);
					const [tx,tz]=e.at(u+side*span*.5,1.098);
					put(tx,ridge-span*pitch*.5-.04,tz,run,.21,.24,larch,e.angle,boxGeo,stucco,0,roll);
				}
				e.block(u,h+.62,.44,1.53,.88,.29,truss);
				e.block(u,h+.62,.604,1.21,.65,.054,0xffd898,lanternGlass);
				for(const dx of [-.34,0,.34])e.block(u+dx,h+.63,.65,.06,.69,.08,truss);
				e.block(u,h+.26,.61,1.59,.094,.45,cream);
				e.block(u,h+.61,.65,1.21,.064,.082,truss);
				if(j%2===0){
					e.block(u+span*.48,ridge-.23,-5,.66,2.17,.71,0xa3694d);
					e.block(u+span*.48,ridge+.83,-5,.88,.18,.89,snow);
				}
			}

			const post=(u,v)=>{
				// Keep the approach to each sliding doorway clear, including its walk preset.
				if(Math.abs(u-e.w*.5)<2.08)return;
				const [x,z]=e.at(u,v);
				courtSolid(x,z,.23);
				e.block(u,1.64,v,.23,3.28,.24,truss);
				e.block(u,.32,v,.45,.64,.45,0xb39c82);
				e.block(u,2.97,v,.36,.18,.36,larch);
				for(const side of [-1,1]){
					const [px,pz]=e.at(u+side*.37,v);
					put(px,2.83,pz,1.17,.132,.18,larch,e.angle,boxGeo,stucco,0,side*.77);
				}
			};
			e.block(e.w/2,3.32,1.87,e.w+.24,.24,4.11,truss,stucco,.088);
			e.block(e.w/2,3.48,1.87,e.w+.29,.107,4.14,snow,stucco,.088);
			e.block(e.w/2,3.13,3.89,e.w+.23,.34,.23,color);
			e.block(e.w/2,h-.14,.45,e.w+.32,.24,1.12,truss);
			e.block(e.w/2,h+.04,.45,e.w+.34,.14,1.15,snow);
			for(let u=.3;u<e.w;u+=.61)e.block(u,h-.36,.49,.114,.27,1.11,larch);
			for(let i=0;i<n;i++){
				const u=(i+.5)*step;
				if(i===0)post(.42,3.36);
				post(Math.min((i+1)*step,e.w-.42),3.36);
				festive(e,u-step/2,u+step/2,3.03,4.06,.41,true);
				const [x,z]=e.at(u,2.41);
				put(x,2.82,z,.19,.43,.19,0xffda9e,0,poleGeo,lanternGlass);
				put(x,3.12,z,.28,.18,.28,truss,0,firGeo);
				pool(x,z,7,7);
				if(h>6){
					for(const side of [-1,1]){
						const p=u+side*step*.24;
						e.block(p,5.76,.205,1.86,1.64,.16,truss);
						e.block(p,5.76,.299,1.52,1.38,.064,0xffcd86,(i+side)%2?lanternGlass:glass);
						for(const dx of [-.39,0,.39])e.block(p+dx,5.76,.35,.052,1.4,.055,truss);
						e.block(p,5.82,.35,1.51,.06,.06,truss);
						e.block(p,5.01,.36,1.98,.12,.62,cream);
					}
					e.block(u,4.98,.74,step,.23,1.64,larch);
					for(let j=0;j<22;j++)e.block(u+step*((j+.5)/22-.5),5.46,1.48,.08,.94,.12,truss);
					e.block(u,5.95,1.49,step,.11,.16,larch);
					festive(e,u-step/2,u+step/2,5.86,1.59,.39,true);
				}
				if(a[0]===36.67){
					e.block(u,1.64,.21,step-.39,2.97,.39,truss);
					e.block(u,1.73,.43,step-.67,2.38,.05,0xffc17d,lanternGlass);
					for(let j=0;j<3;j++){
						e.block(u,.66+j*.66,.69,step-.61,.085,.62,larch);
						for(let k=-4;k<=4;k++){
							const [px,pz]=e.at(u+k*.51,.71);
							const size=.12+.044*cos(13*k+i+j);
							put(px,.94+j*.66,pz,size,.245,size,[0x497269,0xa45431,0xe2c28d][(k+j+6)%3],0,round,lacquer);
							put(px,1.17+j*.66,pz,.077,.11,.077,0x75402d,0,poleGeo,lacquer);
						}
					}
					for(const k of [-1,0,1])e.block(u+k*step*.447,1.65,.99,.083,2.76,.081,truss);
					e.block(u,1.65,1,step-.63,2.66,.036,0xffffff,new T.MeshStandardMaterial({color:0xb0cbde,opacity:.14,transparent:true,depthWrite:false}));
					for(let dx=-step/2+.34;dx<step/2;dx+=.64)courtSolid(...e.at(u+dx,.64),.43);
				}
			}
			for(const v of [4.52,5.05])e.block(e.w/2,.022,v,e.w,.019,.145,0xe2c495);
			shadow(...e.at(e.w/2,1.9),e.w+4,9,e.angle);
		}
		// Twin islands of market tables with alternating pitched canvas awnings.
		for(const [x,z,yaw,color,label] of [[12,94,.16,0x285851,'ПРЯНИКИ'],[29,94,-.19,0x963e34,'ВАРЕНЬЕ'],[57,86,-.32,0x264e51,'ГОРНЫЕ ТРАВЫ']]){
			const e=segment([x-3*cos(yaw),z+3*sin(yaw)],[x+3*cos(yaw),z-3*sin(yaw)]);
			const {block,at}=e;
			shadow(x,z,11,8,yaw);
			for(const side of [-1,1]){
				for(let i=0;i<15;i++)block(.21+i*.4,3.13,side*1.15,.404,.11,2.61,i%3?color:ivory,stucco,side*.41);
				block(3,2.53,side*2.35,6,.32,.119,color);
				for(const u of [.21,5.79]){
					block(u,1.36,side*1.73,.157,2.72,.157,truss);
					courtSolid(...at(u,side*1.73),.14);
				}
				festive(e,0,6,2.48,side*2.43,.14);
				const [px,pz]=at(3,side*2.45);
				sign(label,px,2.66,pz,3.21,.53,e.angle+(side<0?PI:0),'#402826','#ffe6bb');
			}
			block(3,.55,0,5.64,1.1,2.07,truss);
			block(3,1.16,0,5.88,.15,2.22,larch);
			for(let u=.44;u<5.8;u+=.43){
				for(const side of [-1,1]){
					courtSolid(...at(u,side*.52),.56);
					block(u,.62,side*1.05,.36,.86,.049,larch);
					for(let j=0;j<3;j++){
						const [px,pz]=at(u,side*(.18+j*.307));
						if(label==='ПРЯНИКИ'){
							const layers=Math.floor(4+1.82*cos(j*12+u*7));
							for(let k=0;k<layers;k++)put(px,1.269+k*.065,pz,.174,.051,.14,k%2?0xb6682e:0xd69659,yaw,round,lacquer);
							put(px,1.304+(layers-1)*.065,pz,.118,.025,.096,ivory,yaw,round);
							continue;
						}
						if(label==='ГОРНЫЕ ТРАВЫ'){
							const height=.24+.079*cos(u*14+j*2);
							put(px,1.242+height*.5,pz,.285,height,.24,j%2?0xb57749:0xd1ae72,yaw);
							put(px,1.25+height,pz,.158,.081,.128,j%2?0x36563a:0x718051,yaw,gravel);
							put(px,1.37,pz+side*.123,.167,.108,.02,ivory,yaw);
							continue;
						}
						put(px,1.427,pz,.137,.39,.137,j%2?0xc77435:0x88322a,0,poleGeo,lacquer);
						put(px,1.64,pz,.15,.065,.15,0xe2b673,0,poleGeo);
						put(px,1.42,pz,.14,.125,.14,ivory,0,poleGeo);
					}
				}
			}
			pool(x,z,9,9);
		}
		for(const [x,z,h] of [[4,95,8],[20.6,90,7],[21,99,5],[38,89,8],[51,93,6],[62,83,7],[66,91,5]]){
			litFir(x,z,h);
			for(const side of [-1,1])bench(x,z+side*1.69,side<0?PI:0,[x+2,z+side*1.69]);
		}
		for(const points of [[[4,91],[21,86],[38,85],[53,80],[65,79]],[[4,101],[21,101],[38,100],[53,98],[65,94]]]){
			for(const [i,[x,z]] of points.entries()){
				put(x,3.22,z,.089,6.44,.089,metal,0,poleGeo);
				put(x,6.44,z,.176,.24,.176,0xf6c476,0,round,lanternGlass);
				courtSolid(x,z,.145);
				if(i){
					const e=segment(points[i-1],[x,z]);
					festive(e,0,e.w,6.21,0,1.18);
					festive(e,0,e.w,5.89,0,.51);
				}
			}
		}
	}

	for (const [x, , z] of lights) pool(x, z, 9, 9);
	// Balconies over the shops face the river. Tie the three bays together with
	// a carved eave, alternating shutters and planted window boxes.
	function gallery() {
		const { at, block, angle, w } = frontage;
		const timber = 0x5e342a;
		for (let j = 0; j < 3; j++) {
			const u = ((j + 0.5) * w) / 3;
			block(u, 4.99, 0.53, w / 3, 0.16, 2.95, 0x795044);
			block(u, 5.08, 0.54, w / 3, 0.075, 2.98, snow);
			for (let k = 0; k < 8; k++) {
				const dx = u + (k - 3.5) * 1.88;
				block(dx, 4.83, 1.56, 0.19, 0.3, 1.15, timber);
			}
			for (let k = 0; k < 96; k++) {
				const t = (k + 0.5) / 96,
					h = 4.98 - 0.43 * Math.abs(sin(t * PI * 3)),
					[x, z] = at(u + ((t - 0.5) * w) / 3, 2.06);
				put(x, h, z, 0.165, 0.097, 0.12, k % 3 ? 0x173b32 : 0x264533, angle, gravel);
				if (k % 2 === 0)
					put(x, h - 0.084, z, 0.045, 0.06, 0.045, k % 6 ? 0xffbe5f : 0xe75d31, angle, gravel, lit);
			}
		}
	}
	gallery();
	function balcony(edge, u, y, paint, planter) {
		const { at, block, angle } = edge;
		for (const s of [-1, 1]) {
			const v = u + s * 1.22;
			block(v, y, 0.19, 0.53, 2.32, 0.132, paint);
			for (let j = 0; j < 10; j++) block(v, y - 0.94 + 0.21 * j, 0.27, 0.39, 0.139, 0.088, 0x775142);
			for (const h of [-0.79, 0.79]) block(v, y + h, 0.32, 0.49, 0.084, 0.06, metal);
		}
		if (!planter) return;
		block(u, y - 1.11, 0.64, 2.04, 0.36, 0.83, 0x764331);
		block(u, y - 0.95, 0.64, 2.16, 0.093, 0.88, 0xb4774d);
		for (let k = 0; k < 15; k++) {
			const [x, z] = at(u - 0.96 + k * 0.137, 0.94 + 0.15 * sin(k * 2));
			put(x, y - 0.88, z, 0.204, 0.17, 0.182, k % 2 ? 0x39553c : 0x2d4938, angle, gravel);
			put(x, y - 0.76, z, 0.096, 0.086, 0.084, k % 3 ? 0xbd303e : 0xf2dad1, angle, gravel);
		}
	}
	// Lavanda • the four simulated seats and their diagonal access paths stay fixed.
	const deck=segment([-17.4,83.5],[-30.36,81.29]),mid=deck.w/2;
	const plum=0x4b2537,oak=0x663b29,gold=0xd6a663,forest=0x224b44;
	const deckGlow=new T.MeshBasicMaterial({map:glow,color:0xffa048,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
	const deckBulb=new T.MeshBasicMaterial();
	const deckWood=painted(512,96,c=>{
		c.fillStyle='#ffead5';c.fillRect(0,0,512,96);
		for(let i=0;i<130;i++){
			c.strokeStyle=i%3?'#79412427':'#481d1520';c.lineWidth=i%6===1?2:.8;c.beginPath();
			for(let x=0;x<=512;x+=6)c.lineTo(x,i*.75+2.3*sin(i+x*.037)+1.3*sin(i*.21+x*.08));
			c.stroke();
		}
	});
	const planks=new T.MeshStandardMaterial({map:deckWood,roughness:.64,bumpMap:deckWood,bumpScale:.006});
	deck.block(mid,.063,0,deck.w,.115,10.69,oak);
	for(let i=0;i<46;i++)deck.block(mid,.126,(i-22.5)*.232,deck.w,.068,.228,[0xa47755,0x946649,0x996c4b][i%3],planks);
	deck.block(mid,.115,5.343,deck.w,.093,.042,gold);
	deck.block(mid,.062,5.5,2.5,.102,.30,oak);
	deck.block(mid,.11,5.63,2.49,.019,.028,gold);
	for(const side of [-1,1]){
		const v=side*2.64;
		deck.block(mid,3.85,v,deck.w+.42,.16,5.42,forest,stucco,.196*side);
		deck.block(mid,3.952,v,deck.w+.48,.074,5.45,snow,stucco,.196*side);
		deck.block(mid,3.29,side*5.3,deck.w+.43,.35,.22,forest);
		for(const y of [3.14,3.43])deck.block(mid,y,side*5.415,deck.w+.45,.041,.034,gold);
		for(let j=0;j<=10;j++)deck.block(j*deck.w/10,3.71,v,.114,.16,5.41,oak,stucco,.196*side);
		for(let i=1;i<=3;i++)deck.block(mid,4.24-.25*i,side*1.25*i,deck.w,.086,.123,oak);
	}
	deck.block(mid,4.13,0,deck.w,.24,.21,oak);
	for(const u of [.22,mid-1.52,mid+1.52,deck.w-.22]){
		deck.block(u,1.68,4.99,.202,3.19,.202,oak);
		courtSolid(...deck.at(u,4.99),.15);
		for(const y of [.34,3.02])deck.block(u,y,4.99,.29,.31,.29,forest);
		for(const y of [.48,2.88,3.11])deck.block(u,y,4.99,.31,.049,.31,gold);
		for(const s of [-1,1]){
			if(u+s<0||u+s>deck.w)continue;
			const [x,z]=deck.at(u+s*.401,4.99);
			put(x,2.84,z,1.02,.12,.14,oak,deck.angle,boxGeo,stucco,0,s*.69);
		}
	}
	for(const u of [.22,deck.w-.22]){
		deck.block(u,3.18,0,.23,.20,10.61,oak);
		deck.block(u,1.66,-4.56,.21,3.2,.21,oak);
		courtSolid(...deck.at(u,-4.56),.16);
	}
	// Light strings are attached to the transverse beams.
	for(const v of [-3.42,.03,3.38]){
		deck.block(mid,3.05,v,deck.w,.112,.1,oak);
		for(const a of [0,mid])festive(deck,a,a+mid,3.02,v,.29);
	}
	for(const [a,b] of [[.22,mid-1.52],[mid+1.52,deck.w-.22]])festive(deck,a,b,3.15,5.43,.26,true);
	const terraceLamps=[];
	const shadeGeo=new T.LatheGeometry([[.291,0],[.30,.025],[.24,.075],[.154,.209],[.077,.243],[.072,.292]].map(p=>new T.Vector2(...p)),28);
	const copper=new T.MeshStandardMaterial({color:0xcf8546,side:T.DoubleSide,roughness:.33,metalness:.46,emissive:0x652907,emissiveIntensity:.26});
	const globe=new T.SphereGeometry(1,14,10);
	for(const u of [1.6,4.27,8.78,11.47])for(const v of [-2.2,1.02]){
		const [x,z]=deck.at(u,v),h=2.36+.061*cos(u+v),top=4.21-.20*Math.abs(v);
		put(x,(h+top)/2,z,.018,top-h,.018,0x372e27,0,poleGeo);
		put(x,h,z,1,1,1,0xffffff,0,shadeGeo,copper);
		put(x,h-.018,z,.178,.141,.178,0xffdf9e,0,globe,deckBulb);
		put(x,h,z,.267,.027,.267,0xffcf81,0,poleGeo,deckBulb);
		put(x,h-.08,z,1.47,1.47,1,0xffe3b8,deck.angle,card,deckGlow);
		put(x,.163,z,5.41,5.41,1,0xffd09b,deck.angle,card,deckGlow,-PI/2);
	}
	for(const u of [3.35,9.45]){
		const [x,z]=deck.at(u,.67),lamp=new T.PointLight(0xffc48a,15,6.8,1.91);
		lamp.position.set(x,2.6,z);root.add(lamp);terraceLamps.push(lamp);
	}
	for(const [x,z] of terraceTables)placeTable(x,z,.16,deck.angle);
	for(let i=0;i<4;i++){
		const chair=chairAt(i),[x,z]=chair.point;
		placeChair(x,z,.16,atan2(chair.table[0]-x,chair.table[1]-z));
	}
	// The seating along the sides leaves both the entrance and the kiosk approach clear.
	for(const [u,v,a] of [[1.61,-2.27,0],[4.29,-2.27,0],[8.8,-2.27,0],[11.48,-2.27,0],
		[.98,.78,PI/2],[12.03,.78,PI/2],[10.86,3.73,0]]){
		const [x,z]=deck.at(u,v);
		placeTable(x,z,.16,deck.angle+a);
		for(const s of [-1,1]){
			const yaw=deck.angle+a+s*PI/2;
			placeChair(x+.925*sin(yaw),z+.925*cos(yaw),.16,yaw+PI+.048*s,0xb64f65);
			dining.setting(bit,x,z,.16,yaw);
		}
	}
	// Low planted windbreaks. Leave the easternmost bay open for kiosk customers.
	function planter(e,start,end,v){
		const span=end-start,u=(start+end)/2;
		e.block(u,.474,v,span,.61,.37,forest);
		for(const y of [.232,.747])e.block(u,y,v,span+.04,.05,.43,gold);
		for(let j=start+.086;j<end;j+=.158)e.block(j,.49,v,.096,.46,.392,0x376056);
		for(let j=start+.15;j<end;j+=.3){
			const [x,z]=e.at(j,v),h=.89+.052*sin(15*j);
			put(x,h,z,.284,.22,.259,sin(72*j)>.1?0x315b43:0x244839,e.angle,gravel);
			put(x,h+.153,z,.18,.066,.17,snow,e.angle,gravel);
			const [ox,oz]=e.at(j,v+.195);
			put(ox,h-.02,oz,.058,.062,.055,j%1<.4?0xb02c38:0xffc46e,e.angle,bauble,j%1<.4?stucco:deckBulb);
			courtSolid(x,z,.20);
		}
	}
	planter(deck,mid+1.64,deck.w-.32,5);

	for(const u of [.18,deck.w-.18]){
		const side=segment(deck.at(u,-4.44),deck.at(u,4.9));
		planter(side,0,5.95,0);
		if(u>mid)planter(side,6.04,9.19,0);
	}
	// Gilt-framed painted shop sign with lavender sprigs, also on the pavement menu.
	function enamel(menu){
		const w=menu?576:1536,h=menu?800:350;
		return painted(w,h,c=>{
			const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#462539');bg.addColorStop(1,'#281826');
			c.fillStyle=bg;c.fillRect(0,0,w,h);c.textAlign='center';
			for(const k of [10,23]){
				c.strokeStyle='#e2b571';c.lineWidth=k===10?6:2;c.strokeRect(k,k,w-2*k,h-2*k);
			}
			function sprig(x,y,angle){
				c.save();c.translate(x,y);c.rotate(angle);
				c.strokeStyle='#dfbf7c';c.lineWidth=4;c.beginPath();c.moveTo(0,32);c.lineTo(0,-135);c.stroke();
				for(const s of [-1,1])for(let j=0;j<7;j++){
					c.fillStyle=j<2?'#a0b890':j%2?'#ded0ff':'#bf9edb';
					c.beginPath();c.ellipse(s*(j<2?12:7),-18*j-4,6,j<2?24:13,s*.64,0,2*PI);c.fill();
				}
				c.restore();
			}
			for(const x of menu?[288]:[160,1376])for(const a of [-.53,0,.53])sprig(x,menu?206:246,a);
			c.fillStyle='#fff1cd';c.font=menu?'italic 87px Georgia':'bold 148px Georgia';
			c.fillText(menu?'Лаванда':'Л А В А Н Д А',w/2,menu?344:195,w*.68);
			c.fillStyle='#edcd98';c.font=menu?'38px Georgia':'42px Georgia';
			if(menu)['Капучино','Горячий шоколад','Чай с чабрецом','Эспрессо'].forEach((s,i)=>{c.fillText(s,w/2,437+69*i)});
			else c.fillText('К О Ф Е Й Н Я     ✦     Т Е Р Р А С А',w/2,276);
		});
	}
	function plaque(u,y,v,w,h,menu){
		deck.block(u,y,v,w+.092,h+.092,.12,gold);
		const [x,z]=deck.at(u,v+.063);
		const face=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:enamel(menu)}),x,y,z);
		face.rotation.y=deck.angle;
	}
	plaque(mid,3.64,5.49,4.58,1.04,false);
	deck.block(mid,4.23,5.49,4.83,.081,.31,snow);
	for(const s of [-1,1])deck.block(mid-1.68+s*.319,.79,5.36,.061,1.34,.1,oak);
	plaque(mid-1.68,1.04,5.4,.685,.951,true);
	courtSolid(...deck.at(mid-1.68,5.4),.36);
	for(const u of [.23,deck.w-.23]){
		const [x,z]=deck.at(u,2.18);
		wreath(x,2.09,z,.495,deck.angle+PI/2);
		deck.block(u,1.67,2.18,.159,3.1,.168,oak);
	}
	shadow(-23.5,82.5,17,14);

	for (let j = 0; j < 3; j++)
		pool(...frontage.at((frontage.w / 3) * (j + 0.5), 2.88), 18, 9, frontage.angle);
	const hutWood=surface(cinemaRequested?'timber':'wood',{color:0xffffff}),hutFrame=surface(cinemaRequested?'timber':'wood',{color:0xffffff});
	const hutPowder=cinemaRequested?surface('snow',{color:0xe9f0fc,roughness:.96}):null;
	const hutKinds=['ГОРЯЧИЙ ШОКОЛАД','ГОРНЫЙ ЧАЙ','МЁД И ОРЕХИ','ВАФЛИ','КАКАО'];
	function chalet(x, z, a, j) {
		const { at, block } = segment(
			[x - 2.6 * cos(a), z + 2.6 * sin(a)],
			[x + 2.6 * cos(a), z - 2.6 * sin(a)],
		);
		const wood = 0x663c2a,
			tone = [0x903c31, 0x296052, 0x47546c][j % 3];
		const hit = new T.Mesh(new T.BoxGeometry(5.5, 4, 4.2), new T.MeshBasicMaterial());
		hit.position.set(x, 2, z);
		hit.rotation.y = a;
		hit.visible = false;
		hit.userData.stand = j;
		root.add(hit);
		doors.push(hit);
		shadow(x, z, 10, 8, a);
		block(2.6, 0.15, 0, 5.51, 0.3, 3.8, wood);
		const du=1.16,doorU=2.6+du,doorWidth=1.36,doorTop=2.43,rear=-1.63,peak=4.09;
		const grain=[0x865037,0x965c42,0x754533,0x905537,0xa06142,0x804d35];
		const local=(px,pz)=>[(px-x)*cos(a)-(pz-z)*sin(a),(px-x)*sin(a)+(pz-z)*cos(a)];
		const worldAt=(u,v)=>at(u+2.6,v);
		const board=(l,r,y,h,v,k)=>{
			if(r-l<.035)return;
			block((l+r)*.5,y,v,r-l,h,.17,grain[k%grain.length],hutWood);
		};
		// Closed rear gable under the sloped roof. The rear wall is split
		// around a real doorway, not a door decal placed over a solid block.
		for(let row=0;row<20;row++){
			const bottom=.27+row*.188,cy=bottom+.087;
			const span=Math.min(2.555,(peak-(bottom+.181))/.438);
			if(span<=.036)continue;
			const l=2.6-span,r=2.6+span;
			if(bottom<doorTop){
				board(l,Math.min(r,doorU-doorWidth/2),cy,.182,rear,row+j);
				board(Math.max(l,doorU+doorWidth/2),r,cy,.182,rear,row+j+3);
			}else board(l,r,cy,.182,rear,row+j);
		}
		// A triangular timber insert closes the last seam above the plank ends.
		const gableY=2.78,gableHalf=2.55;
		const trianglePositions=[-gableHalf,gableY,0,gableHalf,gableY,0,0,peak+.015,0];
		const back=new T.BufferGeometry();
		back.setAttribute('position',new T.Float32BufferAttribute(trianglePositions,3));
		back.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));
		back.computeVertexNormals();
		const wallLeft=doorU-doorWidth/2,wallRight=doorU+doorWidth/2;
		block(wallLeft*.5,1.52,rear+.071,wallLeft,2.50,.095,0x684431,hutFrame);
		block((wallRight+5.15)*.5,1.52,rear+.071,5.15-wallRight,2.50,.095,0x684431,hutFrame);
		block(doorU,2.595,rear+.071,doorWidth+.025,.30,.095,0x684431,hutFrame);
		const [gx,gz]=at(2.6,rear+.112);
		const fill=mesh(back,new T.MeshStandardMaterial({color:0x684431,roughness:.92,side:T.DoubleSide}),gx,0,gz);
		fill.rotation.y=a;
		fill.name='fair-rear-gable-'+j;
		for(const t of [.125,5.075])block(t,1.52,rear-.132,.21,2.52,.17,0x523021,hutFrame);
		for(const t of [doorU-doorWidth/2,doorU+doorWidth/2])block(t,1.385,rear-.143,.117,2.24,.15,0x57352b,hutFrame);
		block(doorU,doorTop+.055,rear-.143,doorWidth+.24,.152,.16,0x634032,hutFrame);
		block(doorU,.025,-2.87,1.48,.052,1.13,0x8e8477);
		block(doorU,.087,-2.14,1.64,.173,.72,0x756c61);
		block(doorU,.23,-1.90,1.49,.135,.42,0xb5a798);
		const hinge=new T.Group(),[hx,hz]=at(doorU-doorWidth/2,rear-.091);
		hinge.position.set(hx,.301,hz);hinge.rotation.y=a;hinge.name='fair-service-door-'+j;root.add(hinge);
		const doorBoard=(w,h,d,x,y,z,mat)=>{
			const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
			o.position.set(x,y,z);o.receiveShadow=true;o.castShadow=true;hinge.add(o);
		};
		const panelMaterials=[0x6a4839,0x795141,0x704734,0x875642].map(c=>surface('wood',{color:c}));
		const metalLatch=new T.MeshStandardMaterial({color:0x62584d,roughness:.48,metalness:.55});
		doorBoard(1.34,2.13,.052,.673,1.055,.019,panelMaterials[0]);
		for(let p=0;p<7;p++)doorBoard(.184,2.09,.085,.116+p*.187,1.04,-.002,panelMaterials[(p+j)%4]);
		for(const yy of [.27,1.77]){
			doorBoard(1.34,.10,.045,.66,yy,-.058,panelMaterials[0]);
			doorBoard(.11,.166,.046,.09,yy,-.084,metalLatch);
		}
		doorBoard(.053,.21,.038,1.13,.91,-.071,metalLatch);
		doorBoard(.14,.038,.049,1.096,.93,-.105,metalLatch);
		const [tx,tz]=at(doorU,rear-.203);
		sign('СЛУЖЕБНЫЙ ВХОД',tx,2.62,tz,1.31,.153,a+PI,'#302722','#f3dfb2');
		const [lx,lz]=at(doorU-.94,rear-.234);
		put(lx,2.39,lz,.108,.198,.108,0xffdca2,a,poleGeo,holidayLight);
		const [fx,fz]=at(1.47,-1.31);
		// Stock is on shallow real shelves to the left of the passage.
		for(const u of [.43,2.52])block(u,1.29,-1.31,.077,1.83,.41,0x603e30,hutFrame);
		for(const y of [.57,1.09,1.64,2.16])block(1.47,y,-1.31,2.19,.079,.40,0x9b6849,hutWood);
		for(let row=0;row<3;row++)for(let k=0;k<8;k++){
			const u=.56+k*.253,y=.61+row*.53,h=.17+.10*hash(k+7*row,j*29+1);
			const color=[[0x946650,0xd1a567,0x813c35],[0x52654d,0xaf9567,0x877151],[0xe0ad5b,0xb97835,0xd2a14f],[0xd0a47d,0xdec197,0xaa654e],[0x805a46,0xb38462,0x9d6451]][j][(k+row)%3];
			if(j===2){
				const [sx,sz]=at(u,-1.25);
				put(sx,y+h*.5,sz,.115,h,.115,color,a,poleGeo,hutFrame);
				put(sx,y+h,sz,.125,.043,.125,0xc0ad80,a,poleGeo);
			}else{
				block(u,y+h*.5,-1.24,.146,h,.173,color);
				block(u,y+h*.52,-1.147,.123,.082,.016,0xe1caaa);
			}
		}
		block(3.41,.532,-.43,.54,.42,.49,0x90694e,hutFrame);
		const shut=new T.Group();
		const [qx,qz]=at(2.6,1.98);
		shut.name='fair-stall-closed-'+j;shut.position.set(qx,1.69,qz);shut.rotation.y=a;root.add(shut);
		const blind=new T.Mesh(new T.BoxGeometry(4.55,.97,.052),panelMaterials[1]);blind.castShadow=blind.receiveShadow=true;shut.add(blind);
		for(let sl=0;sl<6;sl++){
			const blank=new T.Mesh(new T.BoxGeometry(4.51,.018,.012),panelMaterials[0]);blank.position.set(0,-.415+sl*.163,.029);shut.add(blank);
		}
		const closed=painted(512,120,c=>{
			c.fillStyle='#272e2c';c.fillRect(0,0,512,120);c.fillStyle='#f3dfb2';
			c.font='bold 33px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('ОТКРОЕМСЯ В 07:30',256,60);
		});
		const plate=new T.Mesh(new T.PlaneGeometry(1.2,.281),new T.MeshBasicMaterial({map:closed}));plate.position.set(0,.01,.05);shut.add(plate);
		shut.visible=false;
		fairStalls.push({index:j,x,z,a,du,worldAt,local,hinge,shut,open:0,on:false,staff:null,present:false});

		for (const u of [0.61, 4.57]) {
			block(u, 1.92, -0.42, 0.78, 0.85, 0.67, 0x765040);
			block(u, 1.98, -0.051, 0.47, 0.54, 0.097, 0xcea15b);
			block(u, 2.4, -0.42, 0.83, 0.143, 0.74, bronze);
		}
		for (const s of [-1, 1]) {
			const u = 2.6 + s * 2.39;
			const staffDoor=j===0&&s===1;
			if(staffDoor){
				for(const t of [-1.12,1.12])block(u,1.49,t,.24,2.75,1.09,wood);
				block(u,2.62,0,.24,.43,1.18,wood);
			}else{
				block(u, 1.49, 0, 0.24, 2.75, 3.33, wood);
				for (let k = 0; k < 11; k++)
					block(u + s * 0.13, 0.22 + k * 0.238, 0, 0.102, 0.19, 3.38, k % 2 ? 0xa4623c : 0x885134, cinemaRequested?hutWood:undefined);
			}
			block(u, 1.44, 1.65, 0.262, 2.92, 0.261, wood);
			const [rx, rz] = at(2.6 + s * 1.43);
			put(rx, 3.45, rz, 3.42, 0.24, 4.82, tone, a, boxGeo, stucco, 0, -s * 0.425);
			if(!cinemaRequested)put(rx, 3.61, rz, 3.42, 0.085, 4.82, snow, a, boxGeo, stucco, 0, -s * 0.425);
			for (let k = 0; k < 16; k++) {
				const [px, pz] = at(2.6 + s * k * 0.19, 2.41);
				put(px, 4.06 - k * 0.085, pz, 0.069, 0.069, 0.069, k % 4 ? 0xffcc73 : 0xff673a, 0, gravel, lit);
			}
		}

		if(cinemaRequested){
			const pos=[],uv=[],tri=[],wide=24,deep=22;
			// A snow blanket with a rounded lip and irregular melt edge, rather
			// than a second hard-edged white box the same size as the roof.
			for(let row=0;row<=deep;row++)for(let col=0;col<=wide;col++){
				const unit=col/wide*2-1;
				const t=row/deep*2-1;
				const u=unit*(2.99+.064*sin(t*16.5+j)+.046*sin(t*41.7+unit*3));
				const v=t*(2.36+.097*sin(u*5.2+j)+.05*sin(u*12.7));
				const edge=Math.max(Math.abs(unit),Math.abs(t));
				const round=1-Math.pow(Math.max(0,(edge-.84)/.16),2)*.82;
				const lumps=.034*sin(u*5.6+1.6*v+j)*sin(v*4.4-j)+.023*sin(u*10.4-v*5.7);
				const thick=(.118+.071*cos(u*1.41+v*.54)+lumps)*round;
				const [px,pz]=worldAt(u,v);
				pos.push(px,4.234-.452*Math.abs(u)+thick,pz);uv.push(u*.33,v*.33);
				if(row&&col){const i=row*(wide+1)+col,k=i-wide-1;tri.push(k-1,i-1,k,k,i-1,i);}
			}
			const snowSheet=new T.BufferGeometry();
			snowSheet.setAttribute('position',new T.Float32BufferAttribute(pos,3));
			snowSheet.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
			snowSheet.setIndex(tri);snowSheet.computeVertexNormals();
			const crown=mesh(snowSheet,hutPowder);crown.castShadow=true;crown.name='cinema-roof-snow-'+j;
		}

		for (let k = 0; k < 9; k++) block(2.6, 2.79 + k * 0.142, 1.63, 5.24 - k * 0.617, 0.15, 0.25, wood);
		block(2.6, 0.63, 1.54, 4.77, 1.22, 0.55, tone);
		block(2.6, 1.21, 1.54, 5.21, 0.14, 1.14, 0xc38953,cinemaRequested?hutWood:undefined);
		for (let k = 0; k < 6; k++) {
			block(0.65 + 0.774 * k, 0.68, 1.86, 0.68, 0.71, 0.12, wood,cinemaRequested?hutWood:undefined);
			for (let l = 0; l < 4; l++) {
				const [u, v] = at(0.44 + 0.774 * k + l * 0.147, 1.56);
				put(
					u,
					1.41,
					v,
					0.077,
					0.25,
					0.077,
					[0xe47f45, 0xf5c67a, 0x7d3835, 0xa04d2c][(l + j) % 4],
					0,
					poleGeo,
				);
				put(u, 1.569, v, 0.044, 0.08, 0.044, ivory, 0, poleGeo);
			}
		}
		const [sx, sz] = at(2.6, 2.12);
		sign(
			hutKinds[j],
			sx,
			2.91,
			sz,
			4.62,
			0.729,
			a,
			'#422a25',
			'#ffe3aa',
		);
		block(2.6, 2.41, 1.48, 4.16, 0.07, 0.14, 0xffc566, lit);
		pool(sx, sz, 9, 7, a);
	}
	for (const [j, [x, z, a]] of [
		[-7, 79, 3.47],
		[0.5, 81, 3.32],
		[8, 81, 3.02],
		[34, 71, 3.03],
		[41, 69, 2.84],
	].entries())
		chalet(x, z, a, j);
	for (const [x, z, h] of [
		[-12, 80, 8],
		[13, 80, 6],
		[14, 82, 8],
		[28, 72.1, 6],
		[-33.1, 77, 6],
		[-46, 77, 5],
		[-61, 74, 6],
		[-77, 70, 7],
		[-82, 62, 7],
		[-95, 54, 9],
		[-102, 53, 7],
		[-122, 42, 8],
		[-127, 40, 6],
		[-135, 36, 7],
		[49, 67, 7],
		[51, 66, 8],
	]) {
		if(streets)tree(x,0,z,h,'planter');
		else{
			tree(x,0,z,h);
			put(x,.42,z,1.14,.86,1.14,0x503b31,0,poleGeo);
			put(x,.84,z,1.22,.12,1.22,bronze,0,poleGeo);
		}
	}
	if(streets)for(const [x,z,h] of [[-42,6.6,4.6],[-34.6,16.3,4.1],[38.8,-1.7,4.75],[35.8,15.2,4.25]]){
		if(walkFree(x,z,.92,false,0)&&roadSurfaceClear(x,z,.95))tree(x,0,z,h,'planter');
	}
	if(!streets)for (const [x, z, a] of [
		[-23, 57, 0.08],
		[-33, 56, 0.19],
		[-52, 53, -0.17],
		[-73, 47, -0.22],
		[-111, 34, -0.39],
		[26, 57, -0.19],
		[46, 54, -0.22],
	])
		bench(x, z, a);
	const bazaar = segment([-11.8, 73], [16, 75]);
	for (const k of [0, 0.315, 0.68, 1]) bazaar.block(bazaar.w * k, 2.69, 0, 0.123, 5.38, 0.123, 0x594034);
	for (let j = 0; j < 96; j++) {
		const t = (j + 0.5) / 96,
			h = 5.28 - 1.09 * Math.abs(sin(t * PI * 3)),
			[x, z] = bazaar.at(t * bazaar.w);
		put(
			x,
			h,
			z,
			0.29,
			0.042,
			0.053,
			metal,
			bazaar.angle,
			boxGeo,
			stucco,
			0,
			-0.38 * cos(t * PI * 3) * Math.sign(sin(t * PI * 3)),
		);
		if (j % 2 === 0) put(x, h - 0.087, z, 0.092, 0.121, 0.092, 0xffc166, 0, gravel, lit);
	}

	for (const site of Object.values(resortSites)) {
		const [x,z]=site.board,a=site.angle;
		const frame=segment([x-1.1*cos(a),z+1.1*sin(a)],[x+1.1*cos(a),z-1.1*sin(a)]);
		for(const u of [.17,2.03]){
			frame.block(u,.84,0,.085,1.68,.105,0x354241,metal);
			frame.block(u,.10,0,.205,.20,.205,0x5c5148,stucco);
		}
		frame.block(1.1,1.36,0,2.20,.83,.116,0x574031);
		frame.block(1.1,1.79,0,2.31,.067,.21,0xaa8950,metal);
		sign(site.sign,x+.069*sin(a),1.37,z+.069*cos(a),2.02,.52,a,'#293c3d','#f1e0ae');
	}
	if(alpine)alpine.lanterns={value:quayLights(lights)};
	const canopies=[];
	function instantiate({geo,mat,items,tier,packed}){
   if(packed){
    const m=new T.InstancedMesh(geo,mat,packed.length/19)
    m.instanceMatrix.array.set(packed.subarray(0,m.count*16))
    m.instanceColor=new T.InstancedBufferAttribute(packed.slice(m.count*16),3)
    m.castShadow=mat!==deckGlow&&mat!==deckBulb&&mat!==holidayLight&&mat!==holidayHalo&&mat!==cedar&&mat!==lit&&mat!==needles&&mat!==twigs&&mat!==leaf&&mat!==contact&&mat!==amber
    m.receiveShadow=true
    valleyGroup.add(m);return m
   }
		const m = new T.InstancedMesh(geo, mat, items.length);
		items.forEach(([a, c], i) => {
			m.setMatrixAt(i, a);
			m.setColorAt(i, c);
		});
		m.castShadow = mat !== deckGlow && mat !== deckBulb && mat !== holidayLight && mat !== holidayHalo && mat !== cedar && mat !== lit && mat !== needles && mat !== twigs && mat !== leaf && mat !== contact && mat !== amber;
		m.receiveShadow = true;
		root.add(m);
		if(!tier&&(mat===needles||mat===twigs||mat===leaf))canopies.push({m,total:items.length});
		return m;
	}
	const firCards=new Map()
  const blocks=[];
	for(const batch of batches.values()){
		if(batch.tier){
    const n=batch.items.length,packed=new Float32Array(n*19)
    batch.items.forEach(([a,c],i)=>{a.toArray(packed,16*i);c.toArray(packed,n*16+3*i)})
    batch.items=null
    ornaments.push({...batch,packed,m:null,range:batch.tier===1?145:262})
   }
		else {
			const mesh=instantiate(batch);
			if(streets){
				mesh.computeBoundingSphere();
				blocks.push(mesh)
    if(/^winter-fir-(volume|full)-/.test(mesh.geometry.name)){
     const cards=new T.InstancedMesh(card,needles,mesh.count*2),node=new T.Object3D()
     const v=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4()
     for(let j=0;j<mesh.count;j++){
      mesh.getMatrixAt(j,matrix);matrix.decompose(v,q,scale)
      node.position.copy(v);node.position.y+=scale.y*.494;node.scale.set(scale.x*.62,scale.y,1)
      node.rotation.y=j*.41
      for(let i=0;i<2;i++){node.rotation.y+=PI*.5;node.updateMatrix();cards.setMatrixAt(j*2+i,node.matrix)}
     }
     cards.visible=false;firCards.set(mesh,cards);root.add(cards)
    }
			}
		}
	}
	ornaments.sort((a,b)=>Number(b.priority)-Number(a.priority));
	batches.clear();
	let streamAt=-Infinity,lastX=Infinity,lastZ=Infinity;
	function stream(t,eye){
		if(t-streamAt<.14&&hypot(eye.x-lastX,eye.z-lastZ)<26)return;
		lastX=eye.x;lastZ=eye.z;streamAt=t;
		const foliageDensity=eye.y>680?.24:eye.y>350?.48:eye.y>165?.76:1;
		for(const {m,total} of canopies)m.count=Math.ceil(total*foliageDensity);
		// Cull only whole spatial batches. Large slopes, bridges and rails span many cells.
		const phone=window.ride.economy
  for(const {obj,sphere} of local){
   const r=sphere.radius
   obj.visible=eye.distanceToSquared(sphere.center)<((phone?1:1.7)*Math.min(420,76+14*r)+r)**2
  }
  const reach=510+Math.max(0,eye.y-34)*3;
		for(const mesh of blocks){
			const {center,radius}=mesh.boundingSphere;
			const cards=firCards.get(mesh)
   if(cards){
    const d=eye.distanceTo(center)-radius
    const near=d<(phone?32:79)
    mesh.visible=near;cards.visible=!near&&d<(phone?390:610)
    continue
   }
   const limit=mesh.userData.reach
   mesh.visible=eye.distanceToSquared(center)<(radius+(limit?(phone?limit:Math.min(reach,limit*1.65)):reach))**2;
		}
		const pending=[];
		for(const cell of ornaments){
			const ds=hypot(eye.x-cell.cx,eye.z-cell.cz,eye.y*.7),range=phone?(cell.tier===1?92:139):cell.range,wanted=ds<range;
			if(wanted&&!cell.m){pending.push({cell,score:ds-(cell.priority?17:0)});continue;}
			if(!cell.m)continue;
			if(ds>range+66&&!outskirts.arrival?.warming){cell.m.removeFromParent();cell.m.dispose();cell.m=null;}
			else cell.m.visible=wanted||ds<range+14&&cell.m.visible;
		}
		pending.sort((a,b)=>a.score-b.score);
		for(const {cell} of pending.slice(0,22))cell.m=instantiate(cell);
	}
	const spriteMat = new T.SpriteMaterial({
		map: glow,
		color: 0xffae51,
		blending: T.AdditiveBlending,
		depthWrite: false,
	});
	for (let i = 0; i < 24; i++) {
		const o = new T.Sprite(spriteMat);
		o.scale.setScalar(2.85);
		root.add(o);
		bulbs.push(o);
	}
	if(streets)resortFront=makeResortFront(root,slab,landmark);
	function fairStallCrew(residents,eye,player,clock,dt,make,active=true){
		const hour=((clock%3600)+3600)%3600*.4; // The same minutes as the town clock.
		const names=['Майя','Тимур','Рита','Антон','Варя'];
		const colors=[0x733d48,0x355d48,0x896541,0x435872,0x544780];
		for(const h of fairStalls){
			const nearby=active&&hypot(h.x-eye.x,h.z-eye.z,eye.y*.62)<56;
			const open=hour>=450&&hour<1350;
			const coming=open&&hour<454,leaving=!open&&hour>=1350&&hour<1354;
			h.on=open;h.shut.visible=!open&&!leaving;
			const playerLocal=player&&h.local(player.x,player.z);
			const staffDoor=coming||leaving||playerLocal&&Math.abs(playerLocal[0]-h.du)<1.02&&playerLocal[1]>-3.13&&playerLocal[1]<-.96;
			const wanted=nearby&&staffDoor?1:0;
			h.open+=(wanted-h.open)*(1-Math.exp(-11*dt));
			h.hinge.rotation.y=h.a+1.58*h.open;
			const assigned=h.index===0&&residents.some(n=>n.kiosk?.role==='seller'&&!n.kiosk?.walking&&
				n.path?.some(([x,z])=>hypot(x-h.x,z-h.z)<3.8));
			const visible=nearby&&!assigned&&(open||leaving);
			if(visible&&!h.staff&&residents.length){
				const source=residents[(h.index+1)%residents.length];
				const ids=['npc-2','npc-1','npc-5','npc-3','npc-4'];
				h.staff=make({...source,id:'fair-shift-'+h.index,name:names[h.index],appearance:ids[h.index],lookVersion:5},5+h.index);
				h.staff.model.name='fair-seller-'+h.index;
				h.staff.working=true;h.staff.uniform=colors[h.index];h.staff.dress(true);
			}
			h.present=visible&&!!h.staff||nearby&&!!assigned;
			if(!h.staff)continue;
			const actor=h.staff,{model,parts}=actor;
			model.visible=visible;actor.shadow.visible=false;
			if(!visible)continue;
			const progress=coming?(hour-450)/4:leaving?1-(hour-1350)/4:1;
			const phase=Math.min(1,Math.max(0,progress));
			const t=(phase<.97?phase*PI*6:clock*2.7)+h.index*1.72,b=Math.sin(t),work=Math.sin(t*.21)>.25;
			const u=T.MathUtils.lerp(h.du,h.index%2?.28:-.24,T.MathUtils.smoothstep(phase,.36,1))+b*.075*T.MathUtils.smoothstep(phase,.81,1);
			const v=T.MathUtils.lerp(-2.39,.58,phase);
			const [px,pz]=h.worldAt(u,v);
			const dy=v< -1.85?T.MathUtils.lerp(.045,.315,T.MathUtils.smoothstep(v,-2.32,-1.85)):.315;
			model.position.set(px,dy,pz);
			model.rotation.y=h.a+(leaving&&phase<.97?PI:0)+(phase>.9?Math.sin(t*.31)*.17:0);
			parts.Head.rotation.set(work&&phase>.92?.16:0,Math.sin(t*.36)*.17,0);
			parts.Torso.rotation.set(work&&phase>.92?.078:.027,b*.06,0);
			for(const [k,s] of [['L',-1],['R',1]]){
				if(phase<.97){
					parts['Arm'+k].rotation.set(s*b*.32+.14,0,.07*s);
					parts['Elbow'+k].rotation.set(-.31+s*b*.13,0,0);
					parts['Leg'+k].rotation.set(-s*b*.38,0,0);
					parts['Knee'+k].rotation.x=.12+Math.max(0,s*b)*.39;
					parts['Foot'+k].rotation.x=-parts['Leg'+k].rotation.x-parts['Knee'+k].rotation.x;
				}else{
					parts['Arm'+k].rotation.set(work?-.42+b*.15:.17+b*.057,0,s*.13);
					parts['Elbow'+k].rotation.set(work?-.89+b*.24:-.32,0,s*.075);
					parts['Leg'+k].rotation.set(0,0,.04*s);
					parts['Knee'+k].rotation.x=.045;
					parts['Foot'+k].rotation.set(-.045,0,0);
				}
			}
		}
	}
	// Keep the real skyline mesh and the lights independent of district visibility.
 const valleyGroup=new T.Group(),local=[]
 valleyGroup.updateMatrixWorld=function(force){if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force)}
 valleyGroup.name='Valley'
 for(const obj of [...root.children]){
  if(obj.isLight||obj.userData.ridge)continue
  valleyGroup.add(obj)
  if(!obj.isMesh||obj.isInstancedMesh||!obj.visible||obj.children.length)continue
  const geo=obj.geometry
  if(!geo.boundingSphere)geo.computeBoundingSphere()
  obj.updateMatrix()
  const sphere=geo.boundingSphere.clone().applyMatrix4(obj.matrix)
  if(sphere.radius<95)local.push({obj,sphere})
 }
 root.add(valleyGroup)
 for(const m of blocks){
  const {radius}=m.boundingSphere
  if(radius>220)continue
  const heavy=m.geometry.attributes.position.count>1000
  m.userData.reach=heavy?104:m.geometry===boxGeo?442:238
 }
 const stations=createStations(root);
 const works=roadworks(root,outskirts.spawnRoadCar);
 const route=highway(root,hillside,{needles,twigs,card,forestMap,spawn:outskirts.spawnRoadCar,streets},new URLSearchParams(location.search).get("quality")??"HIGH");
    const ads=streets?advertising(root,courtSolid,walkFree,fashionSite):null;
	return {
		route,ads,resortFront,fairStalls,fairStallCrew,cinemaRiver,hubFloor:(x,z)=>{
			if(!streets)return null;const deck=terraceFloor(x,z);return hubFloor(x,z)??(deck>.021?deck:null);
		},
		// Only a single instance per geometry/material layout is needed to
		// prepare the shaders for meshes that the street streamer adds later.
		shaderSamples() {
			const group=new T.Group(), duplicates=new Set();
			for(const {geo,mat} of ornaments){
				if(!geo?.isBufferGeometry||!mat?.isMaterial)continue;
				const key=geo.id+'/'+mat.id;
				if(duplicates.has(key))continue;
				duplicates.add(key);
				const m=new T.InstancedMesh(geo,mat,1);
				m.setColorAt(0,new T.Color(0xffffff));
				m.receiveShadow=true;
				group.add(m);
			}
			return group;
		},
		clockAxes,
		holiday,winterWalk,winterFlora,
		shopInfo,
		shopSamples,
		works,stations,streetCourts,walkFree,reserveWalk:reserveDistrictWalk,clearOfCrown,garageStops,crossingStops,roadInfo,marketKiosks,kioskFloor,bridgeFloor,stationHall,stationFloor,stationXY,bridgeXY,bridgeLandings,arrival:outskirts.arrival,spawnRoadCar:outskirts.spawnRoadCar,
		lights,
		doors,
		tick(t, night, eye, seconds, player, camera, dusk=Number(night)) {
            route.tick(eye,t,night,dusk);stations.tick(eye,night);works.tick(eye,night);
			const dist=hypot(Math.max(0,Math.abs(eye.x+270)-855),Math.max(0,Math.abs(eye.z)-210),eye.y)
   const range=window.ride.economy?365:560
   const show=dist<range+(valleyGroup.visible?55:0)
   route.skyline.visible=!show&&dist<1800
   if(!show&&valleyGroup.visible){
    for(const cell of ornaments)if(cell.m){
     cell.m.removeFromParent();cell.m.dispose();cell.m=null
    }
   }
   if(ads)ads.root.visible=show;valleyGroup.visible=show
   if(!show)return
   stream(t,eye);
			if(landmark)landmark.gear.rotation.z=-t*.105;
			ads?.update(t,night,camera);
			resortFront?.tick(t,night,eye,player,Boolean(outskirts.arrival?.warming||outskirts.arrival?.bus&&document.body.classList.contains('arriving')));
			shopLamp.color.setScalar(1.04+1.42*dusk);
			shopBackdrop.emissiveIntensity=.12+.30*dusk;
			for(const {face,side,x,z,range=112} of shopLetters){
				face.visible=hypot(eye.x-x,eye.z-z,eye.y*.7)<range;
				if(side)side.visible=face.visible;
			}
			holidayLight.color.setScalar(night?3.12:.93);
			holidayHalo.opacity=night?.35:.035;
			for (const mat of showcases) mat.color.setScalar(night ? 1.54 : 0.83);
			for (const pos of pennants) {
				for (let j = 0; j < pos.count; j++)
					pos.setZ(
						j,
						0.19 * (0.5 - pos.getY(j) / 4) * sin(t * 2.67 + pos.getY(j) * 3 + pos.getX(j) * 2),
					);
				pos.needsUpdate = true;
			}
			amber.opacity = .018+.37*dusk;
			for(const lamp of terraceLamps)lamp.intensity=5+12*dusk;
			deckGlow.opacity=.14+.36*dusk;
			deckBulb.color.setScalar(1.25+1.55*dusk);
			
			watermap.offset.x = -t * 0.076;
			lakeTexture.offset.set(.025*sin(t*.2),.019*cos(t*.17));
			lit.color.setScalar(night ? 2.45 : 0.61);
			boutique.color.setScalar(night ? 1.67 : 0.72);
			drape.color.setScalar(.37+1.32*dusk);
			spriteMat.opacity = .035+.42*dusk;
			bulbs.forEach((b, i) => {
				b.position.set(...lights[i]);
			});
			outskirts.update(t,night,seconds,eye,player);
		},
	};
}

// Outer districts, winter approaches and the upper cable circuit.
const snow = 0xe3ebf5,
	rail = 0x303947,
	linen = 0xf1dfc1,
	copper = 0xb58350;
const pine = 0x285051,
	wine = 0x903e3c,
	ice = 0x466582;
const yards = new Map([
	[113049870, 'P1'],
	[3426169, 'P3'],
	[113049960, 'P4'],
	[113049945, 'P5'],
	[6940287, 'P6'],
]);
const [baseX, baseY, baseZ] = liftLine.top;
const grade = (baseX - liftLine.start[0]) / (baseZ - liftLine.start[2]);
const angle = Math.atan(grade);
const slopeX = (z) => baseX + grade * (z - baseZ);
const cableHeight = (z) => baseY + (z - baseZ) * 0.49 + Math.max(0, z - 280) * 0.15;
const inCut = (x, z) => (z > 145 && z < 478 && Math.abs(x - slopeX(z)) < 10)||lowerCorridor(x,z)<20;
function slopeLimit(x, z, y) {
	if (z < baseZ || z > 492) return y;
	const bank = Math.max(0, Math.abs(x - slopeX(z)) - 12);
	return Math.min(y, cableHeight(z) - 16 + bank * 1.2);
}

// The valley widens at the railway terminus and bends again behind the hall.
const banks = [
	[-1500, -1700, -1260],
	[-1160, -1440, -1010],
	[-1010, -1250, -820],
	[-902, -1170, -735],
	[-780, -1080, -676],
	[-690, -994, -568],
	[-620, -940, -490],
	[-553, -736, -337],
	[-456, -558, -208],
	[-310, -320, -43],
	[-210, -219, 70],
	[-130, -182, 153],
	[-70, -123, 167],
	[0, -104, 178],
	[111, -121, 169],
	[225, -106, 118],
	[315, -107, 81],
	[415, -90, 142],
	[495, -66, 221],
	[560, 10, 353],
	[610, 118, 399],
	[715, 204, 459],
	[980, 353, 534],
	[1500, 392, 724],
];
function hillside(x, side) {
	const i = Math.max(
		1,
		banks.findIndex((p) => p[0] >= x),
	);
	const a = banks[i - 1],
		b = banks[i],
		k = side === 1 ? 2 : 1;
	return a[k] + ((b[k] - a[k]) * (x - a[0])) / (b[0] - a[0]);
}

function districts({
	alpine,walls,
	root,
	put,
	mesh,
	segment,
	strip,
	slab,
	sign,
	painted,
	shadow,
	tree,
	bench,
	lantern,
	lit,
	glass,
	stucco,
	paving,
	tiles,
	card,
	boxGeo,
	glow,
	hash,
	showcases,
	streets,
	streetCourts,courtSolid,garageStops,crossingStops,roadInfo,marketKiosks,
	festive,
	wreath,
	bauble,
	holidayLight,
	holiday,
}) {
	const frost = surface('snow',{color:snow});
	const asphalt = surface('asphalt',{color:0x5d636e},alpine);
	const canvas = new T.MeshLambertMaterial({ color: 0xaba39a });
	const lamps = new T.MeshBasicMaterial({
		map: glow,
		transparent: true,
		blending: T.AdditiveBlending,
		depthWrite: false,
	});
	function pool(x, z, r, a = 0) {
		put(x, 0.045, z, r * 2, r, 1, 0xffac57, a, card, lamps, -PI / 2);
	}
	function axis(x, z, a) {
		return segment([x, z], [x + cos(a), z - sin(a)]);
	}
	function placard(e, u, y, v, w, h, title, bg = '#27394b') {
		sign(title, ...xyz(e, u, y, v), w, h, e.angle, bg);
	}
	function xyz(e, u, y, v) {
		const [x, z] = e.at(u, v);
		return [x, y, z];
	}
	function streetLamp(e, u, v) {
		const [x, z] = e.at(u, v);
		lantern(x, z);
		pool(x, z, 6, e.angle);
	}
	const stationAccent=new T.MeshBasicMaterial({color:0xffffff});
	const stationWindows=new T.MeshBasicMaterial({color:0xffffff});
	const windshield=new T.MeshStandardMaterial({transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide,roughness:.18});
	const newContact=new T.MeshBasicMaterial({map:glow,color:0x142132,transparent:true,opacity:.67,depthWrite:false});
	const stationDashes={station:0,platform:0,shelters:0,parkingTrees:0};
	const stationBulb=new T.SphereGeometry(1,7,5);
	function stationTree(e,u,v,height){
		const [x,z]=e.at(u,v);
		courtSolid(x,z,.90);
		e.block(u,.254,v,1.52,.508,1.52,0x685c55);
		e.block(u,.528,v,1.59,.097,1.59,snow);
		tree(x,.53,z,height);
		for(let k=0;k<32;k++){
			const t=k/32,theta=t*PI*8,r=height*(.237-.19*t);
			put(x+cos(theta)*r,.56+(.15+.78*t)*height,z+sin(theta)*r,.076,.076,.076,
				k%8===0?0xffae6e:k%5===0?0xffeac5:0xffcc82,0,stationBulb,stationAccent);
		}
		put(x,.61+height,z,.145,.177,.15,0xffdc84,0,stationBulb,stationAccent);
	}
	function outline(p) {
		const points = p.slice();
		if (!T.ShapeUtils.isClockWise(points.map(([x, z]) => new T.Vector2(x, z)))) points.reverse();
		return points.map((p, i) => segment(p, points[(i + 1) % points.length]));
	}
	function pitched(e, u, v, y, w, d, rise, color) {
		const pitch = Math.atan2(rise, d / 2);
		const length = hypot(d / 2, rise);
		for (const side of [-1, 1]) {
			e.block(u, y + rise / 2, v + (side * d) / 4, w, 0.31, length, color, stucco, side * pitch);
			e.block(
				u,
				y + rise / 2 + 0.19,
				v + (side * d) / 4,
				w - 0.08,
				0.105,
				length - 0.12,
				snow,
				stucco,
				side * pitch,
			);
			e.block(u, y, v + (side * d) / 2, w, 0.37, 0.19, color);
		}
		e.block(u, y + rise + 0.13, v, w, 0.26, 0.36, color);
	}
	function portico(e, u, w, title, bg) {
		e.block(u, 3.65, 1.6, w, 0.39, 3.44, rail);
		e.block(u, 3.91, 1.62, w + 0.13, 0.15, 3.48, snow);
		e.block(u, 3.48, 3.32, w, 0.065, 0.08, 0xffcf75, lit);
		for (const side of [-1, 1]) {
			const x = u + side * (w / 2 - 0.42);
			e.block(x, 1.77, 3, 0.18, 3.54, 0.18, rail);
			e.block(x, 0.34, 3, 0.4, 0.68, 0.4, copper);
		}
		placard(e, u, 3.94, 3.39, w - 0.2, 0.99, title, bg);
		pool(...e.at(u, 2), w, e.angle);
	}
	function roofPlant(e, y, u, n) {
		for (let i = 0; i < n; i++) {
			const x = u + i * 2.8;
			e.block(x, y + 0.48, -3.1, 2.33, 0.96, 1.68, 0x818791);
			e.block(x, y + 1, -3.1, 2.45, 0.16, 1.8, snow);
			for (let j = 0; j < 4; j++) e.block(x, y + 0.24 + j * 0.16, -2.24, 1.88, 0.085, 0.07, rail);
		}
		e.block(u + n * 1.4 - 1.4, y + 0.21, -4.5, n * 2.8 + 0.5, 0.38, 0.54, 0x717a89);
	}

	// A separate foyer, recessed glazing and a lit poster wall face the bus court.
	function concertHall(p) {
		const height = 18.8;
		slab(p, height, frost);
		for (const e of outline(p)) {
			const { w, block } = e;
			const front = e.at(w / 2)[0] < 384 && w > 30;
			if(front){festive(e,2.2,w-2.2,4.43,.81,.29,true);for(const u of [.24,.76]){const [wx,wz]=e.at(w*u,.72);wreath(wx,5.18,wz,.78,e.angle);}}
			block(w / 2, height / 2, -0.22, w + 0.21, height, 0.55, 0x383743,walls[0]);
			block(w / 2, 1, 0.06, w, 2, 0.25, 0x615c5f);
			block(w / 2, height - 0.57, 0.22, w + 0.36, 1.15, 0.63, 0x555660);
			block(w / 2, height + 0.04, 0.28, w + 0.37, 0.25, 0.8, snow);
			if (w < 3) continue;
			shadow(...e.at(w / 2), w * 1.6, 12, e.angle);
			const count = Math.ceil(w / 2.28);
			for (let j = 0; j < count; j++) {
				const u = ((j + 0.5) * w) / count;
				block(u, 10, 0.125, 0.132, 15.9, 0.26, 0x676671);
				block(u, 6, 0.11, w / count - 0.18, 9.36, 0.09, 0x424956, glass);
				if (front) {
					block(
						u,
						3.25,
						0.31,
						w / count - 0.12,
						6.3,
						0.11,
						j % 3 === 1 ? 0xe6ad72 : 0x4e6073,
						j % 3 === 1 ? lit : glass,
					);
					block(u, 3.29, 0.46, 0.098, 6.58, 0.16, rail);
					block(u, 4.65, 0.47, w / count, 0.13, 0.17, rail);
				}
			}
			if (!front) {
				if (w > 45) roofPlant(e, height, w * 0.43, 5);
				continue;
			}
			for (let i = 0; i < 4; i++)
				block(w / 2, 0.09 + i * 0.155, 3.9 - i * 0.39, w + 1.6, 0.18, 8 - i * 0.78, 0xa6a2a1);
			block(w / 2, 6.79, 2.25, w + 1, 0.51, 5, rail);
			block(w / 2, 7.1, 2.22, w + 1.3, 0.17, 5.16, snow);
			for (let i = 0; i <= 7; i++) {
				const u = (w * i) / 7;
				block(u, 3.42, 4.24, 0.35, 6.84, 0.46, linen);
				block(u, 6.44, 3.54, 4, 0.11, 0.25, 0xffd696, lit);
				pool(...e.at(u, 6), 7, e.angle);
			}
			const poster = painted(1536, 384, (c) => {
				const grad = c.createLinearGradient(0, 0, 1536, 340);
				for (const [p, col] of [
					[0, '#331827'],
					[0.34, '#ca2636'],
					[0.67, '#7e1126'],
					[1, '#211424'],
				])
					grad.addColorStop(p, col);
				c.fillStyle = grad;
				c.fillRect(0, 0, 1536, 384);
				for (let i = 0; i < 44; i++) {
					const x = hash(i, 92) * 1536;
					c.fillStyle = i % 3 ? '#ffac831a' : '#fff1bf24';
					c.beginPath();
					c.moveTo(x, 0);
					c.lineTo(x - 110, 384);
					c.lineTo(x - 235, 384);
					c.fill();
				}
				c.fillStyle = '#ffe9cf';
				c.textAlign = 'center';
				c.font = 'bold 117px Arial';
				c.fillText('РОЗА ХОЛЛ', 768, 209);
				c.font = '40px Arial';
				c.fillText('К О Н Ц Е Р Т Н Ы Й   З А Л', 768, 286);
				for (const x of [198, 1338]) {
					c.beginPath();
					c.moveTo(x - 93, 234);
					c.lineTo(x - 23, 123);
					c.lineTo(x + 30, 224);
					c.lineTo(x + 55, 157);
					c.lineTo(x + 103, 234);
					c.strokeStyle = '#fff6df';
					c.lineWidth = 17;
					c.stroke();
				}
			});
			const screen = mesh(
				new T.PlaneGeometry(w - 0.6, 9.86),
				new T.MeshBasicMaterial({ map: poster }),
				...xyz(e, w / 2, 12.36, 0.6),
			);
			screen.rotation.y = e.angle;
			for (let i = 0; i <= 8; i++) block((i * w) / 8, 12.36, 0.63, 0.067, 10, 0.09, rail);
		}
	}

	const garageVisits=[];
	const garageCfg={
		P1:[3,.66,23,0x8b6d55,0x416b83],
		P3:[15,.48,12,0x827267,0x657965],
		P4:[6,.53,11,0xa38e75,0x8c5d48],
		P5:[4,.39,34,0x786f69,0x816f9b],
		P6:[3,.50,24,0x946348,0x507b91],
	};
	const concrete=new T.MeshStandardMaterial({roughness:.81,color:0x999398,side:T.DoubleSide});
	const garageDeck=new T.MeshStandardMaterial({roughness:.78,color:0x6e7072});
	const garageHazard=new T.MeshStandardMaterial({roughness:.69});
	const roadNetwork=[...approach.roads,...rosa.roads,...approach.service];
	if(streets)roadNetwork[34]=marketServiceRoad;
	function roadContact(x,z,roadId){
		const p=roadNetwork[roadId];
		let best;
		for(let i=1;i<p.length;i++){
			const a=p[i-1],b=p[i],e=segment(a,b);
			if(e.w<.03)continue;
			const at=Math.max(0,Math.min(e.w,(x-a[0])*cos(e.angle)-(z-a[1])*sin(e.angle)));
			const q=e.at(at),d=hypot(x-q[0],z-q[1]);
			if(!best||d<best.d)best={e,at,p:q,d};
		}
		return best;
	}
	function inDeck(x,z,p){
		let inside=false;
		for(let i=0,j=p.length-1;i<p.length;j=i++){
			const a=p[j],b=p[i];
			if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
		}
		return inside;
	}
	function parkingLetter(e,u,y,z,title,color='#e3edfb'){
		const map=painted(768,151,c=>wayfinding(c,4.62,.91,title,'','#21354a',color,'transport'));
		const obj=mesh(new T.PlaneGeometry(4.62,.91),new T.MeshBasicMaterial({map}),...xyz(e,u,y,z));
		obj.rotation.y=e.angle;
	}
	function drivingLine(points){
		const c=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,.023,z)),false,'centripetal');
		c.arcLengthDivisions=320;
		return c;
	}
	function garageRoutes(p,edge,entry,road,gateV,roadId){
		const at=(x,z)=>edge.at(entry+x,z);
		const v=roadId<18?1.76:1.18;
		const dest=Math.sign(Math.cos(edge.angle-road.e.angle))||1;
		const a=road.e.at(Math.max(.4,Math.min(road.e.w-.4,road.at-dest*12.4)),-dest*v);
		const b=road.e.at(Math.max(.4,Math.min(road.e.w-.4,road.at+dest*13.7)),-dest*v);
		const joinA=road.e.at(Math.max(.4,Math.min(road.e.w-.4,road.at-dest*2.9)),-dest*v);
		const joinB=road.e.at(Math.max(.4,Math.min(road.e.w-.4,road.at+dest*3.0)),-dest*v);
		const lines=[];
		for(const side of [1,-1])for(const R of [3.45,3.15,2.87,2.66]){
			for(const deep of [10.45,8.9,7.85,6.9]){
				const turn=[...Array(13)].map((_,i)=>at(-side*R*Math.cos(i*PI/12),-deep-R*Math.sin(i*PI/12)));
				const bay=at(side*R,-deep+1.85);
				const inner=[at(-side*1.29,-3.45),at(-side*R,-deep),...turn,at(side*R,-deep+.72),bay,
					at(side*1.29,-3.45)];
				if(!inner.every(([x,z])=>[[0,0],[1.18,0],[-1.18,0],[0,1.18],[0,-1.18]].every(([dx,dz])=>inDeck(x+dx,z+dz,p))))continue;
				const wait=at(-side*1.26,gateV+3.1);
				const A=drivingLine([a,joinA,wait]);
				const B=drivingLine([wait,at(-side*1.29,gateV+.18),at(-side*1.29,-1.1),at(-side*1.71,-3.9),...turn,bay]);
				const C=drivingLine([bay,at(side*R,-deep+2.70),at(side*1.38,-2.8),at(side*1.29,gateV+.15),at(side*1.29,gateV+2.39),joinB,b]);
				const pivot=bay.slice();
				lines.push({A,B,C,bay,pivot,side,R,deep});
				break;
			}
			if(lines.some(l=>l.side===side))break;
		}
		return lines;
	}
	function garageDecks(p,levels,name){
		const [edgeId,fraction,roadId,tone,accent]=garageCfg[name];
		const parkedPositions=Array.from({length:levels},()=>[]);
		const edges=outline(p),entrance=edges[edgeId],entry=entrance.w*fraction;
		const frontWidth=6.48,height=levels*3.05+.60;
		const [gx,gz]=entrance.at(entry);
		const road=roadContact(gx,gz,roadId);
		const [rx,rz]=road.p;
		const dx=rx-gx,dz=rz-gz,d=road.d,gateV=d<5.2?.49:1.56;
		const heading=-atan2(dz,dx);
		const drv=segment([gx,gz],[rx,rz]);
		const paths=garageRoutes(p,entrance,entry,road,gateV,roadId);
		if(!paths.length)throw Error('No forward parking manoeuvre at '+name);
		const reserved=paths.flatMap(l=>[l.B,l.C].flatMap(c=>c.getSpacedPoints(28).filter(v=>inDeck(v.x,v.z,p))));
		// The apron actually meets the service lane; the river side is only pedestrian frontage.
		const apronEnd=streets?drv.at(Math.max(.33,d-(roadId<18?3.64:2.52))):[rx,rz];
		strip([entrance.at(entry,-.38),[gx,gz],apronEnd],6.25,.019,garageDeck,8);
		for(const s of [-1,1]){
			const apron=d-(roadId<18?3.64:2.52),q=drv.at(Math.max(.15,apron*.47),s*2.98);
			put(q[0],.105,q[1],Math.max(.27,apron*.90),.20,.125,0xa3a6a7,heading);
		}
		slab(p,.018,garageDeck);slab(p,height,frost).castShadow=true;
		for(let k=1;k<levels;k++){
			slab(p,k*3.05+.012,garageDeck);
			slab(p,k*3.05-.17,concrete).castShadow=true;
		}
		for(const [edgeIndex,edge] of edges.entries()){
			const {w,block}=edge;
			block(w/2,height+.02,.02,w+.13,.41,.45,tone);
			block(w/2,height+.253,.05,w+.17,.081,.49,0xb2b0ad);
			const n=Math.max(1,Math.round(w/5.8)),span=w/n;
			if(w<3.2){
				block(w/2,height/2,-.13,w+.08,height,.31,tone,walls[0]);
				continue;
			}
			const groundPortal=edge===entrance;
			for(let j=0;j<=n;j++){
				const u=j*span;
				if(!groundPortal||Math.abs(u-entry)>frontWidth*.54)block(u,1.47,.04,.46,2.94,.62,tone);
				block(u,(height+3.05)/2,.047,.46,height-3.05,.62,tone);
				if(j<n&&w>9)block(u+span*.51,height+.22,.058,span*.84,.18,.047,0xc5c5be);
			}
			for(let k=0;k<levels;k++){
				const y=k*3.05;
				block(w/2,y+2.88,0,w+.13,.36,.57,0xa7a7a6);
				if(k)block(w/2,y-.088,-.03,w+.1,.24,.55,tone);
				const sections=!k&&groundPortal?[[0,entry-frontWidth/2],[entry+frontWidth/2,w]]:[[0,w]];
				for(const [a,b] of sections){
					if(b-a<.16)continue;
					const mid=(a+b)/2,L=b-a;
					block(mid,y+.31,.045,L,.57,.39,k?0x9e9c9a:0x827b75);
					block(mid,y+.62,.085,L,.091,.45,accent);
					for(const h of [.81,1.04])block(mid,y+h,.104,L,.035,.057,0x6c7379);
					for(let t=a+.5;t<b-.12;t+=1.42)block(t,y+.79,.112,.039,.399,.046,0x5e636a);
				}
				for(let j=0;j<n;j++){
					const u=(j+.5)*span;
					if(w<9||j%2===1)continue;
					if(!inDeck(...edge.at(u,-4.7),p))continue;
					block(u,y+2.61,-2.46,1.93,.11,.171,0xe1d6bb,lit);
					if(!k&&groundPortal&&Math.abs(u-entry)<8.3)continue;
					// Park perpendicular to the facade; the far parking row and columns
					// are visible through actual openings rather than painted dark panes.
					if(![u-1.53,u+1.53].every(a=>[-.42,-5.3].every(v=>inDeck(...edge.at(a,v),p))))continue;
					if(edgeIndex%2&&k>1&&j%4===2)continue;
					if((j+k+edgeIndex)%5===3)continue;
					const [px,pz]=edge.at(u,-2.91);
					if((!k&&reserved.some(v=>hypot(v.x-px,v.z-pz)<3.18))||parkedPositions[k].some(([x,z])=>hypot(x-px,z-pz)<4.75))continue;
					parkedPositions[k].push([px,pz]);roadInfo.staticParked++;
					const a=edge.angle+(j%3?PI/2:-PI/2);
					vehicle(axis(px,pz,a),0,0,j+4*k+edgeIndex,false,y+.020,true);
					for(const s of [-1,1]){
						block(u+s*1.44,y+.029,-2.83,.064,.013,4.78,linen);
						block(u+s*.55,y+.087,-.53,.31,.139,.14,0x777065);
					}
				}
			}
		}
		const edge=entrance;
		const aisle=edge.w>28?[entry-9,entry+9]:[entry-4.7,entry+4.7];
		for(const col of aisle){
			const [px,pz]=edge.at(col,-8.6);
			if(!inDeck(px,pz,p)||reserved.some(v=>hypot(v.x-px,v.z-pz)<2.3))continue;
			for(let f=0;f<levels;f++){
				const y=f*3.05;
				edge.block(col,y+1.39,-8.6,.53,2.78,.61,0x848185);
				edge.block(col,y+.19,-8.6,.58,.36,.66,accent);
				edge.block(col,y+2.62,-8.6,.73,.18,.79,0xa19e98);
			}
		}
		for(const depth of [-2.5,-5.6]){
			const [ax,az]=edge.at(entry,depth);
			if(!inDeck(ax,az,p))continue;
			edge.block(entry,.037,depth,.09,.015,.74,0xdbd7c3);
			for(const side of [-1,1]){
				const [x,z]=edge.at(entry+side*.105,depth-.31);
				put(x,.037,z,.092,.018,.342,0xdbd7c3,edge.angle+side*.58);
			}
		}
		for(const s of [-1,1]){
			edge.block(entry+s*3.44,1.58,.06,.44,3.16,.61,accent);
			edge.block(entry+s*2.72,1.43,1.58,.16,2.90,.171,0x3d4652);
			edge.block(entry+s*2.72,.29,1.58,.29,.58,.29,0xe2b949);
		}
		edge.block(entry,3.09,.375,6.98,.38,.64,accent);
		parkingLetter(edge,entry,3.35,.713,'P  '+name.slice(1)+'  /  ВЪЕЗД');
		edge.block(entry,2.56,.48,5.88,.12,.1,0xffdb76);
		const rec={name,x:gx,z:gz,angle:edge.angle,paths,gateV,cars:[0,1,2].map(i=>fleet.spawn(19+Number(name.slice(1))*3+i,false))};
		for(const {bay,side} of paths){
			const u=(bay[0]-gx)*cos(edge.angle)-(bay[1]-gz)*sin(edge.angle);
			const v=(bay[0]-gx)*sin(edge.angle)+(bay[1]-gz)*cos(edge.angle);
			for(const sign of [-1,1])edge.block(entry+u+sign*1.24,.036,v,.07,.018,4.73,linen);
			edge.block(entry+u,.037,v-2.32,2.47,.018,.070,side>0?0xe6cc73:0xd9d6cc);
		}
		roadInfo.garageAccess[name]={apron:+d.toFixed(2),interior:paths.length>0,lanes:paths.length,radius:paths[0].R,gate:gateV};
		const barrier=new T.Group();
		barrier.position.set(...xyz(edge,entry-2.69,.82,gateV));barrier.rotation.y=edge.angle;
		const bar=new T.Group();
		barrier.add(bar);root.add(barrier);
		const pole=new T.BoxGeometry(),cream=new T.MeshStandardMaterial({color:0xf0eee5}),red=new T.MeshStandardMaterial({color:0xb8353a});
		for(let j=0;j<8;j++){
			const cube=new T.Mesh(pole,j%2?cream:red);
			cube.position.x=.30+j*.618;cube.scale.set(.623,.103,.102);bar.add(cube);
		}
		edge.block(entry-2.69,.43,gateV,.43,.86,.43,0x4d5f70,garageHazard);
		const lamp=new T.Mesh(pole,new T.MeshBasicMaterial({color:0xc55236}));
		lamp.position.set(...xyz(edge,entry-2.69,1.05,gateV+.04));lamp.scale.set(.132,.11,.14);root.add(lamp);
		rec.arm=bar;rec.lamp=lamp;
		garageVisits.push(rec);
		const broad=name==='P1'?edges[2]:name==='P6'?entrance:edges.filter(e=>e!==entrance).sort((a,b)=>b.w-a.w)[0];
		const [sx,sz]=broad.at(broad.w*.50);
		const [vx,vz]=broad.at(broad.w*.50,1);
		garageStops.push({title:'Паркинг '+name,x:gx,z:gz,dx:dx/d,dz:dz/d,name,dist:d,roadX:rx,roadZ:rz,side:{x:sx,z:sz,dx:vx-sx,dz:vz-sz}});
	}
	function garageTick(seconds,eye){
		let open=0,arriving=0,leaving=0,parked=0;
		const smooth=(x)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
		for(const [j,g] of garageVisits.entries()){
			const clock=Math.max(0,seconds+j*19),periods=[91,108,87,114,97,103],total=600;
			const group=Math.floor(clock/total);
			let cycle=group*periods.length,t=clock-group*total;
			for(let slot=0;slot<periods.length-1&&t>=periods[(slot+j)%periods.length];slot++){
				t-=periods[(slot+j)%periods.length];cycle++;
			}
			const hash=(cycle*19+j*7)%9,l=g.paths[(cycle+j)%g.paths.length];
			const approach=8+hash*.21, enter=approach+3.1, stop=enter+16+hash*.19;
			const depart=stop+23+hash*.91, done=depart+21.4;
			const path=t<approach?l.A:t<depart?l.B:l.C;
			const q=t<approach?smooth(t/approach):t<depart?smooth((t-enter)/(stop-enter)):smooth((t-depart)/(done-depart));
			const pos=path.getPointAt(q),dir=path.getTangentAt(q);
			const depth=(pos.x-g.x)*sin(g.angle)+(pos.z-g.z)*cos(g.angle);
			const isGate=t>approach-.75&&t<stop&&depth>g.gateV-3.2||t>depart-1.2&&t<done&&depth<g.gateV+3.4;
			const windowIn=smooth((t-(approach-.8))/2.5)*(1-smooth((t-(enter+7))/3.8));
			const windowOut=smooth((t-depart+1.2)/2.4)*(1-smooth((t-done+2)/2));
			const gate=Math.max(windowIn,windowOut,isGate&&t>=enter?1:0);
			g.arm.rotation.z=gate*1.4;g.lamp.material.color.setHex(gate>.76?0x59e68b:0xf06645);
			if(gate>.76)open++;
			const visible=t>.30&&t<done;
			if(visible){if(t<stop)arriving++;else if(t<depart)parked++;else leaving++;}
			const model=(cycle+j)%g.cars.length;
			const spin=path.getTangentAt(Math.min(1,q+.017));
			const curve=dir.x*spin.z-dir.z*spin.x,turn=Math.abs(curve)>.037?Math.sign(curve):0;
			const brake=t>approach-1.4&&t<enter||t>stop-2.1&&t<depart-.2;
			for(const [k,car] of g.cars.entries())car(visible&&k===model?{x:pos.x,z:pos.z,y:pos.y,angle:-atan2(dir.z,dir.x),brake,turn,pulse:seconds%1.03<.51}:undefined,eye);
			const forward=dir.x*sin(g.angle)+dir.z*cos(g.angle);
			roadInfo.garageTravel[g.name]=[+t.toFixed(1),+gate.toFixed(2),+depth.toFixed(2),visible,+forward.toFixed(3),t<stop?'in':t<depart?'park':'out',model];
		}
		roadInfo.garageOpen=open;roadInfo.arrival=arriving;roadInfo.departure=leaving;roadInfo.inside=parked;
	}

	function garage(p, levels, name) {
		if(streets&&garageCfg[name]){garageDecks(p,levels,name);roadInfo.garages++;return;}
		const h = levels * 3.05 + 0.9;
		slab(p, h, frost);
		const sides = outline(p);
		const longest = Math.max(...sides.map((e) => e.w));
		if(streets&&name==='АЛЬПИКА'){
			const roof=axis(-840.5,-854,.57);
			for(const u of [-5.8,0,5.8]){
				roof.block(u,h+.36,0,2.41,.72,1.32,0x646c70);
				roof.block(u,h+.77,0,2.52,.14,1.48,snow);
				for(let k=-3;k<=3;k++)roof.block(u+k*.261,h+.37,.673,.062,.4,.03,0x424d56);
			}
		}
		for (const e of sides) {
			const { w, block } = e;
			block(w / 2, h / 2, -0.21, w + 0.1, h, 0.43, 0x313745);
			block(w / 2, h, 0.15, w + 0.3, 0.45, 0.72, linen);
			block(w / 2, h + 0.29, 0.15, w + 0.31, 0.17, 0.78, snow);
			if (w < 3) continue;
			const bays = Math.max(1, Math.round(w / 5.95)),
				pitch = w / bays;
			for (let j = 0; j <= bays; j++) {
				const u = j * pitch;
				block(u, h / 2, 0.26, 0.58, h, 0.69, 0xb48668);
				block(u, h - 0.56, 0.34, 0.79, 0.74, 0.89, linen);
				if (j === bays) continue;
				for (let k = 0; k < levels; k++) {
					const y = k * 3.05;
					block(u + pitch / 2, y + 0.43, 0.16, pitch, 0.86, 0.44, 0xd7b690);
					block(u + pitch / 2, y + 0.89, 0.24, pitch, 0.12, 0.46, linen);
					block(u + pitch / 2, y + 1.34, 0.31, pitch, 0.06, 0.09, 0x9da2a5);
					if ((j + k) % 3 !== 0) block(u + pitch / 2, y + 2.69, 0.05, 2.62, 0.082, 0.12, 0xffdfa7, lit);
				}
			}
			if (w < 19) continue;
			for (const u of [pitch / 2, w - pitch / 2]) {
				block(u, h / 2, 0.59, pitch, h, 1.28, 0xbc8868);
				for (let k = 0; k < levels; k++) {
					block(u, k * 3.05 + 1.64, 1.27, pitch * 0.54, 2, 0.1, ice, glass);
					block(u, k * 3.05 + 1.64, 1.37, 0.14, 2, 0.17, linen);
				}
				if(!streets||name!=='АЛЬПИКА')pitched(e, u, -1.35, h, pitch + 1, 6, 2.3, rail);
			}
			if (w >= longest * 0.65) {
				block(w / 2, 2, 0.7, 8, 4, 0.41, rail);
				placard(e, w / 2, 4.04, 0.95, 8.4, 1.47, 'ПАРКИНГ  ' + name, '#244a71');
				for (const side of [-1, 1]) block(w / 2 + side * 3.7, 1.5, 0.96, 0.21, 3, 0.19, 0xf0ab41);
			}
		}
	}
	function lodge(p, name, height) {
		slab(p, height, frost);
		const ticketOffice = name === 'ОЛИМПИЯ' || name === 'ПОСАДКА' || name.includes('ТИРОЛЬ');
		const edges = outline(p);
		for (const e of edges) {
			const { w, block } = e;
			block(w / 2, height / 2, -0.19, w + 0.09, height, 0.44, 0xe3d2b5,walls[0]);
			block(w / 2, height, 0.1, w + 0.43, 0.49, 1.18, rail);
			block(w / 2, height + 0.32, 0.11, w + 0.47, 0.21, 1.26, snow);
			if (w < 2) continue;
			const count = Math.ceil(w / 3.98);
			const pitch = w / count;
			for (let j = 0; j < count; j++) {
				const x = (j + 0.5) * pitch;
				const storefront =
					ticketOffice || j % 4 === 0 ? glass : showcases[(j + name.length) % showcases.length];
				block(x, 2.12, 0.12, pitch - 0.29, 3.51, 0.19, storefront === glass ? ice : 0xffddb2, storefront);
				if (ticketOffice) {
					block(x, 2.32, 0.29, pitch - 0.43, 0.19, 0.2, rail);
					block(x, 3.35, 0.26, pitch - 0.48, 0.18, 0.16, 0xffd699, lit);
					if (j % 3 === 1) {
						block(x, 1.22, 0.61, pitch - 0.46, 0.15, 0.94, 0x805439);
						block(x, 1.79, 0.31, 0.95, 0.88, 0.14, 0xd6b589, lit);
					}
				}
				block(x, 2.21, 0.24, 0.09, 3.5, 0.11, rail);
				block(x, 3.14, 0.25, pitch, 0.14, 0.11, rail);
				block(j * pitch, height / 2, 0.22, 0.26, height, 0.39, 0x533a35);
				if (height > 6) {
					block(x, 5.58, 0.11, pitch - 0.52, 1.86, 0.15, ice, glass);
					block(x, 5.58, 0.24, 0.17, 2, 0.19, rail);
				}
			}
			if (w > 12) {
				block(w / 2, 4.22, 0.66, w + 0.26, 0.23, 1.76, 0x543c32);
				block(w / 2, 4.37, 0.66, w + 0.28, 0.13, 1.77, snow);
				if (w > 21&&(!streets||name!=='АЛЬПИКА')) pitched(e, w / 2, -3.89, height + 0.31, w + 0.67, 9.25, 2.94, rail);
				if (w > 26&&(!streets||name!=='АЛЬПИКА')) roofPlant(e, height, 5, 2);
			}
		}
		const e = edges.filter((e) => e.w > 10).sort((a, b) => a.at(a.w / 2)[1] - b.at(b.w / 2)[1])[0];
		if (e) portico(e, e.w / 2, Math.min(13, e.w * 0.8), name, '#433538');
		if (e && name === 'ОЛИМПИЯ') {
			for (const side of [-1, 1]) {
				const u = e.w / 2 + side * 10.85;
				placard(e, u, 3.3, 0.46, 5.26, 0.87, side > 0 ? 'КАССЫ' : 'СКИ-ПАСС', '#23516a');
				for (let j = -1; j < 2; j++) {
					for (const t of [2, 3.9, 5.8]) e.block(u + j * 1.68, 0.5, t, 0.075, 1, 0.075, rail);
					e.block(u + j * 1.68, 0.88, 3.9, 0.05, 0.14, 3.8, wine);
				}
			}
		}
	}
	const venues = new Map([
		[3429952, ['PRO. ХИНКАЛИ', -624, -748]],
		[113049930, ['ТРАВЫ КАВКАЗА', -601, -678]],
		[113049896, ['РУКОЛА', -456, -465]],
		[113049966, ['RED FOX', -323, -149]],
		[113049886, ['ЧИЧА БАР', -308, -93]],
		[113049949, ['MERCURE', -275, -72]],
		[113049937, ['BIERKELLER', -154, 35]],
		[113049916, ['THE AMSTERDAM', -178, -99]],
		[1825850, ['BRANCHE', -109, -33]],
		[3551989, ['ПРОКАТ ВАЛЬСЕТ', -66, -66]],
		[6076363, ['SURF COFFEE', -173, -168]],
		[6076362, ['АПТЕКА', 107, -83]],
		[309113679, ['ROSA BEACH', 197, -77]],
		[3551988, ['ГОРНЫЙ КЛУБ', 96, -23]],
		[113049919, ['СПОРТ', -150, 47]],
		[244655956, ['КАТОК', -511, -414]],
	]);
	const stations = new Map([
		[3551990, 'ОЛИМПИЯ'],
		[3551991, 'ПОСАДКА'],
		[3426165, 'КАМЕРЫ ХРАНЕНИЯ'],
		[3426166, 'ПРОКАТ'],
		[3426168, 'МЗЫМТА ДВОР'],
		[244655958, 'СТРЕЛА  •  ТИРОЛЬ'],
		[543909019, 'BUS HUB'],
	]);
  function sharedTerminal(p){
    const edges=outline(p),height=8.25
    slab(p,height,frost);slab(p,.03,tiles);
    const gates=['tirol','strela'].map(id=>terminalTrack(id,true).slice(0,2));
    for(const e of edges){
      const [x,z]=e.at(0),[a,b]=e.at(e.w),dx=a-x,dz=b-z;
      const openings=[];
      for(const [[u,,v],[m,,n]] of gates){
        const sx=m-u,sz=n-v,d=dx*sz-dz*sx;
        if(Math.abs(d)<.00004)continue;
        const f=((u-x)*sz-(v-z)*sx)/d,t=((u-x)*dz-(v-z)*dx)/d;
        if(f>0&&f<1&&t>0&&t<1)openings.push(f*e.w);
      }
      const width=e.w;
      const border=[0,...openings.flatMap(u=>[Math.max(0,u-2.42),Math.min(width,u+2.42)]),width];
      border.sort((a,b)=>a-b);
      for(let i=0;i<border.length-1;i++){
        const a=border[i],b=border[i+1],u=(a+b)/2;
        if(b-a<.12||openings.some(t=>Math.abs(t-u)<2.42))continue;
        e.block(u,1.96,-.125,b-a,3.92,.38,0x827b71);
        for(let v=a+1.12;v<b-.83;v+=2.01){
          e.block(v,1.99,.14,1.83,2.72,.17,0xddc6a8);
          e.block(v,1.99,.244,1.53,2.43,.064,hash(v,width)>.36?0xe4b988:0x577b8f,hash(v,width)>.36?lit:glass);
          e.block(v,2.0,.29,.08,2.67,.079,rail);
          e.block(v,2.58,.298,1.58,.075,.061,rail);
        }
      }
      e.block(width/2,4.3,-.11,width,1.22,.38,0xafaea9);
      e.block(width/2,5.87,-.11,width,2.09,.38,0xe3d8c5);
      e.block(width/2,7.49,-.11,width,1.65,.41,0xc5b399);
      e.block(width/2,7.03,.12,width,.12,.19,0x493a33);
      e.block(width/2,height,.13,width+.24,.31,.74,rail);
      e.block(width/2,height+.18,.13,width+.27,.104,.83,snow);
      for(let u=1.22;u<width-1;u+=2.15){
        e.block(u,5.92,.166,1.82,1.93,.13,0x624f43);
        e.block(u,5.92,.25,1.63,1.69,.069,hash(u,width)>.59?0xf8ce9c:0x52768a,hash(u,width)>.59?lit:glass);
        e.block(u-.91,5.92,.22,.104,1.84,.094,rail);
        e.block(u,7.03,.19,1.97,.073,.18,0xffe4ba,lit);
      }
      for(const gate of openings){
        for(const s of [-1,1])e.block(gate+s*2.38,2.0,.15,.22,4,.38,rail);
        e.block(gate,4.12,.26,4.64,.24,.46,0x33393d);
      }
    }
    const front=edges.filter(e=>e.w>10).sort((a,b)=>a.at(a.w/2)[1]-b.at(b.w/2)[1])[0];
    if(front){
      portico(front,front.w/2,Math.min(front.w*.81,12),'СТРЕЛА  •  ТИРОЛЬ','#334049');
      festive(front,.42,front.w-.42,3.37,.82,.24,true);
      const [wx,wz]=front.at(front.w*.49,.87);wreath(wx,4.99,wz,.55,front.angle);
      pitched(front,front.w/2,-3.6,height,front.w+.75,8.1,2.55,rail);
      for(const k of [.25,.73])placard(front,front.w*k,1.96,.34,1.42,.37,'КАССЫ','#41392e');
    }
    const main=[...edges].sort((a,b)=>b.w-a.w)[0];
    if(main&&main!==front&&main.w>17)pitched(main,main.w/2,-2.45,height,main.w+.5,5.04,1.84,rail);
  }
  function building(b, h) {
		const { id, outline: p, levels } = b;
		// P3 is nested within the lower shopping gallery. Keep its base and upper decks.
		if (id === 389834742) {
			concertHall(p);
			return true;
		}
		if (yards.has(id)) {
			garage(p, levels, yards.get(id));
			return true;
		}
		if(streets&&id===valleyTerminal.id){sharedTerminal(p);return true;}
		if (stations.has(id)) {
			lodge(p, stations.get(id), id === 543909019 ? 4.7 : 8);
			return true;
		}
		if (id === 742171309) {
			slab(p, 0.012, tiles);
			const e = axis(-368, -161, 0.673);
			for (const u of [0.7, 7.33, 13.98, 20.63, 27.3]) {
				streetLamp(e, u, 7);
				bench(...e.at(u + 1.83, 7), e.angle + PI);
			}
			for (let i = 0; i < 4; i++) kiosk(e, 4 + i * 6.65, -1, ['СЫРЫ', 'КЕРАМИКА', 'МЁД', 'ПРЯНОСТИ'][i], i);
			return true;
		}
		const edges = outline(p).filter((e) => e.w > 8);
		const venue = venues.get(id);
		if (venue && edges.length) {
			const [name, x, z] = venue;
			function score(e) {
				const [a, b] = e.at(e.w / 2);
				return hypot(a - x, b - z) - Math.min(e.w, 24) * 0.32;
			}
			const e = edges.sort((a, b) => score(a) - score(b))[0];
			portico(e, e.w / 2, Math.min(9, e.w - 0.6), name, ['#64353c', '#264844', '#2d415e'][id % 3]);
		}
		const longest = edges.sort((a, b) => b.w - a.w)[0];
		if (longest && longest.w > 18) {
			roofPlant(longest, h, longest.w * 0.41, 3);
			if (levels >= 5) {
				for (const u of [3, longest.w - 3]) {
					longest.block(u, h + 1.85, -4, 1.84, 3.7, 1.45, 0xad7155);
					longest.block(u, h + 3.74, -4, 2.1, 0.22, 1.69, snow);
				}
			}
		}
		return false;
	}

	const fleet = vehicleFleet(put, shadow, painted,root);
	const vehicle = fleet.place;

	// Locations are tied to an OSM segment + distance, so the markings and curb cuts agree.
	const crossSpecs=[
		[24,5,32.6,'Ремесленный квартал · переход',true],
		[marketServiceCrossing.road,marketServiceCrossing.leg,marketServiceCrossing.along,'Лаванда · переход у «Перекрёстка»',true],
		[12,11,13.4,'Каменка · переход',false],
		[12,7,107.8,'Олимпийская улица · переход',false],
		[11,16,8.6,'Фристайл · переход',false],
		[19,2,8.6,'Роза Холл · переход',false],
		[23,2,31,'Переход к P1',false],
	];
	const localSignals=[];
	const crossingInk=new T.MeshStandardMaterial({color:0xddded7,roughness:.88});
	const tactileMat=new T.MeshStandardMaterial({color:0xcab785,roughness:.89});
	const signalOff=[0x502720,0x50402b,0x244136],signalOn=[0xff5f4b,0xffc25d,0x5ded84];
	const signPlate=painted(192,192,c=>{
		c.fillStyle='#23649f';c.fillRect(0,0,192,192);
		c.fillStyle='#fff';c.beginPath();c.moveTo(96,24);c.lineTo(171,153);c.lineTo(21,153);c.fill();
		c.strokeStyle='#293240';c.lineWidth=5;
		for(let x=42;x<148;x+=18){c.beginPath();c.moveTo(x,142);c.lineTo(x+8,131);c.stroke();}
		c.strokeStyle='#171e27';c.lineWidth=11;c.lineCap='round';
		c.beginPath();c.moveTo(94,74);c.lineTo(89,101);c.lineTo(73,124);c.moveTo(89,101);c.lineTo(108,120);
		c.moveTo(94,76);c.lineTo(112,94);c.moveTo(93,78);c.lineTo(77,93);c.stroke();
		c.fillStyle='#171e27';c.beginPath();c.arc(98,59,9,0,2*PI);c.fill();
	});
	const signsMat=new T.MeshBasicMaterial({map:signPlate,side:T.DoubleSide});
	const signalGeo=new T.SphereGeometry(1,12,8);
	function crossingFurniture(){
		const painter=new T.BoxGeometry();
		for(const [idx,[roadId,leg,u,title,controlled]] of crossSpecs.entries()){
			const p=roadNetwork[roadId],raw=segment(p[leg-1],p[leg]),w=roadId<18?7.7:5.45;
			const [ax,az]=raw.at(u),fix=auditedRoadOffset(ax,az,roadId);
			const e=segment(raw.at(0).map((n,i)=>n+(i?fix.dz:fix.dx)),raw.at(raw.w).map((n,i)=>n+(i?fix.dz:fix.dx)));
			if(u>=e.w-2.5)continue;
			const rampV=w/2+1;
			for(let v=-w/2+.32;v<w/2-.25;v+=.59)e.block(u,.026,v,3.06,.012,.364,0xffffff,crossingInk);
			for(const side of [-1,1]){
				e.block(u,.034,side*(w/2+.46),3.55,.079,1.22,0xb5a99d);
				e.block(u,.093,side*(w/2+1.36),3.44,.064,.66,0xffffff,tactileMat);
				for(let a=-7;a<=7;a++)for(const f of [-.19,0,.19])
					e.block(u+a*.199,.134,side*(w/2+1.36+f),.053,.026,.052,0xffffff,tactileMat);
				const signU=u+side*(controlled?2.83:2.18),signV=side*(rampV+.54);
				const [x,z]=e.at(signU,signV);
				e.block(signU,1.35,signV,.082,2.69,.082,rail);
				e.block(signU,.054,signV,.234,.11,.238,0x8f9195);
				e.block(signU,2.70,signV,.075,.62,.62,rail);
				const board=mesh(new T.PlaneGeometry(.58,.58),signsMat,...xyz(e,signU-side*.050,2.70,signV));
				board.rotation.y=e.angle+PI/2;
				courtSolid(x,z,.16);
			}
			const [x,z]=e.at(u);
			crossingStops.push({x,z,dx:sin(e.angle),dz:cos(e.angle),title,controlled});
			roadInfo.crossings++;
			if(!controlled)continue;
			roadInfo.signals++;
			const devices=[];
			for(const side of [-1,1]){
				const poleU=u-side*3.82,poleV=-side*(rampV+.79);
				const [px,pz]=e.at(poleU,poleV);
				e.block(poleU,1.76,poleV,.132,3.52,.142,rail);
				e.block(poleU,.18,poleV,.29,.35,.27,0x898b8b);
				courtSolid(px,pz,.21);
				e.block(poleU,3.15,poleV,.358,.89,.33,0x242c34);
				const bulbs=[];
				for(let j=0;j<3;j++){
					const y=3.41-j*.261;
					const mat=new T.MeshBasicMaterial({color:signalOff[j]});
					const lamp=mesh(signalGeo,mat,...xyz(e,poleU-side*.196,y,poleV));
					lamp.scale.set(.047,.101,.101);lamp.rotation.y=e.angle;
					e.block(poleU-side*.19,y+.088,poleV,.221,.047,.235,0x20252a);
					bulbs.push(mat);
				}
				e.block(poleU,1.83,poleV+side*.18,.25,.37,.11,0x292e34);
				const ped=mesh(painter,new T.MeshBasicMaterial({color:0xf34b44}),...xyz(e,poleU,1.83,poleV+side*.245));
				ped.rotation.y=e.angle;ped.scale.set(.124,.178,.017);
				e.block(poleU,1.13,poleV+side*.11,.10,.15,.083,0x384c59);
				e.block(u-side*3.16,.031,-side*w*.25,.260,.019,w*.45,0xffffff,crossingInk);
				const laneOffset=-side*(w*.25);
				const available={ahead:side>0?e.w-u:u,behind:side>0?u:e.w-u};
				const endpoints=[e.at(u-side*Math.min(available.behind-.33,22),laneOffset),e.at(u+side*Math.min(available.ahead-.38,24),laneOffset)];
				const before=hypot(endpoints[0][0]-x,endpoints[0][1]-z);
				const [a,b]=e.at(u-side*5.61,laneOffset);
				devices.push({bulbs,ped,side,laneOffset,u,e,endpoints,before,stop:[a,b],car:fleet.spawn(51+idx*2+(side>0?1:0),false)});
			}
			localSignals.push({idx,devices,roadId});
		}
	}
	function trafficTick(seconds,eye){
		let red=0,yielding=0;
		for(const {idx,devices,roadId} of localSignals){
			const t=(seconds+idx*9)%48;
			const stop=t>=14&&t<33,amber=t>=11&&t<14;
			const phase=stop?0:amber?1:2;
			if(roadId===34)roadInfo.marketCrossingPhase=stop?'red':amber?'amber':'green';
			if(stop)red++;
			for(const s of devices){
				for(const [j,m] of s.bulbs.entries())m.color.setHex(j===phase?signalOn[j]:signalOff[j]);
				s.ped.material.color.setHex(t>=16&&t<30?0x7beca0:0xc3483e);
				const q=t<15?Math.max(0,Math.min(1,(t-4)/11)):Math.max(0,Math.min(1,(t-33)/10));
				const [a,b]=t<15?s.endpoints[0]:s.stop,[c,d]=t<15?s.stop:s.endpoints[1];
				const p=t<15?Math.sin(q*PI*.5):q*q*(3-2*q);
				const waiting=t>=15&&t<33;
				if(waiting)yielding++;
				const angle=s.e.angle+(s.side<0?PI:0);
				s.car(t>=4&&t<43?{x:a+(c-a)*p,z:b+(d-b)*p,angle}:undefined,eye);
			}
		}
		roadInfo.red=red;roadInfo.yielding=yielding;
	}

	const roadTexture=streets?painted(256,256,c=>{
		c.fillStyle='#666970';c.fillRect(0,0,256,256);
		for(let i=0;i<14600;i++){
			const x=hash(i,127)*256,y=hash(i,215)*256;
			c.fillStyle=i%3===0?'#aaa7a218':i%3===1?'#25282c25':'#b5a49712';
			c.fillRect(x,y,1+hash(i,63)*2.2,1+hash(i,53)*2.5);
		}
	}):null;
	if(roadTexture)roadTexture.repeat.set(3.26,3.26);
	const surfacedRoad=streets?surface('asphalt',{map:roadTexture},alpine):asphalt;
	// Surfaces have priority over paving; the curb and verge are separate meshes.
	// Small turning aprons at the station crossover and the eastern service loop.
    const aprons=arrivalAprons
    const onApron=(x,z,r=0)=>aprons.some(([a,b,w])=>hypot(a-x,b-z)<w+r)
    function roadFinished(g){
		if(!g||g.points.length<2)return;
		const {points,width,main,id}=g,half=width*.5;
		strip(points,width,main?-.006:-.011,surfacedRoad);
		let distance=0,run=0;
		const garageAccess=Object.entries(garageCfg).filter(([,spec])=>spec[2]===id).flatMap(([name,[side,fraction]])=>{
			const p=rosa.buildings.find(b=>yards.get(b.id)===name)?.outline;
			if(!p)return [];
			const entrance=outline(p)[side],point=entrance.at(entrance.w*fraction),road=roadContact(...point,id);
			const fix=auditedRoadOffset(...road.p,id);
			return [segment(point,[fix.x,fix.z])];
		});
		const driveway=(x,z)=>garageAccess.some(e=>{
			const [x0,z0]=e.at(0),t=(x-x0)*cos(e.angle)-(z-z0)*sin(e.angle);
			const side=(x-x0)*sin(e.angle)+(z-z0)*cos(e.angle);
			return t>=0&&t<e.w-.40&&Math.abs(side)<3.01;
		});
		const crosses=crossSpecs.filter(c=>c[0]===id).flatMap(([r,j,u])=>{
			const p=roadNetwork[r],e=segment(p[j-1],p[j]),[x,z]=e.at(u);
			return [auditedRoadOffset(x,z,id)];
		});
		const sidewalkRuns=new Map([[-1,[]],[1,[]]]);
		function curbPoint(i,side){
			const [x,z]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
			const dx=b[0]-a[0],dz=b[1]-a[1],len=hypot(dx,dz)||1;
			const offset=side*(half+1.16);
			return [x-dz/len*offset,z+dx/len*offset];
		}
		function flushSidewalk(side){
			const run=sidewalkRuns.get(side);
			if(run.length>1)strip(run,1.83,.029,stucco,9);
			run.length=0;
		}
		for(let i=1;i<points.length;i++){
			const e=segment(points[i-1],points[i]);
			if(e.w<.09)continue;
			const [x,z]=e.at(e.w*.5);
			if(id===10&&hypot(x+310,z+51)<32)continue;
            const walkZone=id>6&&id<18||[18,19,20,23,24,26,28,31,33,34,35].includes(id);
			const crossing=crosses.some(q=>hypot(q.x-x,q.z-z)<2.15);
			const fork=!auditedRoadPlot(x,z,-width*.19,id);
			if(main&&!fork&&!crossing){
				if(Math.floor(distance/3.1)%2===0)e.block(e.w/2,.003,0,e.w+.015,.014,.108,linen);
				for(const s of [-1,1])e.block(e.w/2,.004,s*(half-.28),e.w+.021,.014,.08,0xcabf9e);
			}
			for(const s of [-1,1]){
				const curb=s*(half+.115);
				const [cx,cz]=e.at(e.w*.5,curb);
				// The boarding island follows the outside of the terminal turn as one surface.
				if(id===20&&s===1&&hypot(cx-stationPlatform.x,cz-stationPlatform.z)<11.7)continue;
				if(!(id===19&&hubSidewalkOwned(cx,cz))&&!onApron(cx,cz,1)&&!crossing&&!driveway(cx,cz)&&roadSurfaceClear(cx,cz,.20)&&auditedRoadPlot(cx,cz,.04,id))
					e.block(e.w*.5,.054,curb,e.w+.018,.108,.22,0xa6a1a0);
				if(walkZone){
					const v=s*(half+1.16),[px,pz]=e.at(e.w*.5,v);
					const free=!(id===19&&hubSidewalkOwned(px,pz))&&!onApron(px,pz,1.6)&&!driveway(px,pz)&&roadSurfaceClear(px,pz,.92)&&auditedRoadPlot(px,pz,.91,id);
					if(id===34){
						const run=sidewalkRuns.get(s);
						if(free){
							if(!run.length)run.push(curbPoint(i-1,s));
							run.push(curbPoint(i,s));
						}else flushSidewalk(s);
					}else if(free)e.block(e.w/2,.006,v,e.w+.035,.044,1.83,0xd5c5b2,stucco);
				}
			}
			distance+=e.w;run+=e.w;
			if(main&&run>36){
				run-=36;
				const s=id%2?1:-1,v=s*(half+1.81);
				const [px,pz]=e.at(e.w/2,v);
				if(!onApron(px,pz,.75)&&!crossing&&roadSurfaceClear(px,pz,.78)&&auditedRoadPlot(px,pz,.40,id)){
					e.block(e.w/2,3.46,v,.13,6.91,.13,rail);
					e.block(e.w/2,6.82,v-s*.67,.16,.139,1.52,rail);
					e.block(e.w/2,6.72,v-s*1.24,.373,.085,.77,0xffdfa9,lit);
					pool(...e.at(e.w/2,s*1.5),6.5,e.angle);
				}
			}
		}
		if(id===34){
			flushSidewalk(-1);flushSidewalk(1);
			strip(marketServiceWalk,1.78,.035,paving,9);
			roadInfo.marketBypass={linked:g.end==='linked',from:g.points[0],to:g.points.at(-1),pedestrian:marketServiceWalk.length};
		}
		if(g.end==='access'){
			const [x,z]=points.at(-1),d=segment(points.at(-2),points.at(-1));
			const a=axis(x,z,d.angle);
			if(roadSurfaceClear(x,z,half+.2)&&auditedRoadPlot(x,z,half+.48,id)){
				const ring=Array.from({length:16},(_,i)=>[x+(half+.33)*cos(i*PI/8),z+(half+.33)*sin(i*PI/8)]);
				if(ring.every(([x,z])=>roadSurfaceClear(x,z,.33))){
					slab(ring,-.009,surfacedRoad);
					for(const side of [-1,1])a.block(.89,.44,side*(half-.5),.137,.86,.137,0x736c64);
				}
			}
		}
	}
	function road(points, main, index) {
		if(streets){roadFinished(auditedRoads[index]);return;}
		const width = main ? 7.7 : 5.45;
		strip(points, width + 2.85, -0.024, canvas);
		strip(points,width,main?-.009:-.014,surfacedRoad);
		let distance = 0;
		for (let i = 1; i < points.length; i++) {
			const e = segment(points[i - 1], points[i]);
			if (e.w < 0.1) continue;
			if(index===10&&hypot(points[i][0]+310,points[i][1]+51)<32)continue;
            if(streets&&[19,23,24,34].includes(index)){
				for(const side of [-1,1]){
					let start=null;
					const v=side*4.10;
					const finish=end=>{
						if(start!==null&&end-start>1.05)e.block((start+end)/2,.026,v,end-start,.048,1.72,0xd2c0ae);
						start=null;
					};
					for(let u=.15;u<e.w-.13;u+=.82){
						const [x,z]=e.at(u,v);
						if(freeStreetObject(x,z,.69)){if(start===null)start=u;}
						else finish(u-.42);
					}
					finish(e.w-.11);
				}
			}
			if (main) {
				for (const side of [-1, 1]) {
					e.block(e.w / 2, 0.001, side * 3.46, e.w, 0.013, 0.105, linen);
					const cut=streets&&crossSpecs.find(([r,j])=>r===index&&j===i);
					const intervals=cut?[[0,cut[2]-1.85],[cut[2]+1.85,e.w]]:[[0,e.w]];
					for(const [a,b] of intervals)if(b>a)e.block((a+b)/2,.092,side*4.03,b-a,.19,.22,0xacafb5);
				}
				for (let u = 5 - (distance % 5); u < e.w; u += 5)
					e.block(u, 0.002, 0, Math.min(2.4, e.w), 0.015, 0.125, linen);
				for (let u = 38 - (distance % 38); u < e.w; u += 38) {
					const side = index % 2 ? 1 : -1;
					e.block(u, 3.46, side * 4.62, 0.14, 6.92, 0.14, rail);
					e.block(u, 6.85, side * 3.91, 0.18, 0.15, 1.6, rail);
					e.block(u, 6.72, side * 3.31, 0.45, 0.085, 0.91, 0xffdfa9, lit);
					pool(...e.at(u, side * 2), 8, e.angle);
				}
			}

			distance += e.w;
		}
	}
	const jar=new T.CylinderGeometry(1,1,1,12);
	const ceramic=new T.LatheGeometry([[0,0],[.61,0],[.76,.11],[1,.42],[.86,.71],[.45,.89],
		[.46,.97],[.55,1],[.37,1],[.34,.84],[0,.64]].map(([x,y])=>new T.Vector2(x,y)),14);
	const tentLight=painted(256,128,c=>{
		const fill=c.createLinearGradient(0,0,0,128);
		fill.addColorStop(0,'#ffc575');
		fill.addColorStop(.53,'#b06330');
		fill.addColorStop(1,'#5f321d');
		c.fillStyle=fill;
		c.fillRect(0,0,256,128);
		c.fillStyle='#41211b44';
		for(let i=0;i<256;i+=22)c.fillRect(i,0,2,128);
	});
	const timber=new T.MeshBasicMaterial({map:tentLight});
	function merchandise(e,u,v,y,name,k){
		const tint=hash(k,74);
		const round=(base,r,h,col,g=jar)=>put(...xyz(e,u,base,v),r,h,r,col,e.angle,g);
		if(name==='СЫРЫ'||name==='ВАФЛИ'||name==='ВЫПЕЧКА'){
			const count=1+Math.floor(3*tint);
			for(let i=0;i<count;i++){
				round(y+.049+i*.097,.159,.096,i===0?0xba642c:0xf3bb57);
				round(y+.073+i*.097,.16,.014,0xffdc91);
			}
		}else if(name==='КЕРАМИКА'||name==='СУВЕНИРЫ'){
			const h=.19+.24*tint;
			round(y,.136,h,[0x428d99,0xd68557,0xffddb2,0x456098][k%4],ceramic);
			round(y+.44*h,.139,.024,linen);
		}else if(name==='ПРЯНОСТИ'||name==='ЧАЙ'){
			round(y+.054,.16,.108,0xb98d59);
			round(y+.155,.147,.13,[0x994225,0x748047,0xe09930,0x873722][k%4],spice);
		}else{
			const h=.18+.14*tint;
			round(y+h*.5,.112,h,name==='КОФЕ'?0x593a2e:0xc77c21);
			round(y+h,.119,.041,copper);
			e.block(u,y+h*.5,v+.11,.144,.097,.012,linen);
		}
	}
	const spice=new T.ConeGeometry(1,1,12);
	const endgrain=new T.MeshStandardMaterial({color:0x745044,side:T.DoubleSide,roughness:.86});
	function kioskTimber(e,u,v,name,j){
		const roof=[0x813a42,0x31564c,0x49556b,0x865538][j%4],wood=0x795442,trims=0xa78361;
		const b=(x,y,z,w,h,d,c,m=stucco)=>e.block(u+x,y,v+z,w,h,d,c,m);
		const [x,z]=e.at(u,v),door=j%2===0?.97:-1.06;
		const edge=segment([x,z],e.at(u+1,v));
		shadow(x,z,6.9,5.8,e.angle);
		b(0,.10,0,4.46,.20,3.47,0x59504b);
		b(0,.25,0,4.29,.11,3.25,0x8a654c);
		for(let k=-4;k<=4;k++)b(k*.465,.308,0,.433,.034,3.23,k%2?0x97765c:0xa27c59);
		for(const side of [-1,1]){
			b(side*2.08,1.55,0,.19,2.63,3.31,wood);
			for(let k=0;k<10;k++)b(side*2.19,.40+k*.245,0,.06,.217,3.37,k%3===2?0x815942:0x926648);
			const points=[[-1.76,2.84],[1.76,2.84],[0,3.96]].flatMap(([dep,y])=>xyz(edge,side*2.18,y,dep));
			const meshGeo=new T.BufferGeometry();
			meshGeo.setAttribute('position',new T.Float32BufferAttribute(points,3));meshGeo.computeVertexNormals();mesh(meshGeo,endgrain);
			for(const t of [-1,1])b(side*2.212,2.93,t*.32,.087,.12,.063,trims);
			b(side*2.221,2.97,0,.044,.088,.64,0x463b36);
			b(side*2.221,3.12,0,.044,.073,.42,0x514139);
		}
		for(const [left,right] of [[-2.12,door-.56],[door+.56,2.12]]){
			b((left+right)*.5,1.48,-1.63,right-left,2.54,.16,wood);
			for(let k=0;k<9;k++)b((left+right)*.5,.53+k*.247,-1.742,right-left,.212,.058,k%3===1?0x846147:0x906749);
		}
		b(0,2.67,-1.63,4.26,.52,.25,trims);
		b(0,2.86,1.62,4.28,.33,.19,trims);
		for(const s of [-1,1]){
			b(s*2.075,1.58,1.655,.18,2.62,.22,0x5e493a);
			b(door+s*.565,1.36,-1.754,.084,2.24,.135,0x4e4239);
		}
		const hinge=new T.Group();
		const carrier=new T.Group();carrier.position.set(...xyz(edge,door-.548,.313,-1.754));carrier.rotation.y=e.angle;root.add(carrier);
		hinge.position.set(0,0,0);hinge.rotation.y=0;carrier.add(hinge);
		const appearance=new T.MeshStandardMaterial({color:0x664637,roughness:.82}),ironwork=new T.MeshStandardMaterial({color:0x413d3a});
		const leaf=new T.Mesh(boxGeo,appearance);leaf.position.set(.532,1.015,0);leaf.scale.set(1.065,2.03,.102);hinge.add(leaf);
		for(const h of [.42,1.42]){
			const plate=new T.Mesh(boxGeo,ironwork);plate.position.set(.232,h,-.061);plate.scale.set(.409,.077,.027);hinge.add(plate);
		}
		const knob=new T.Mesh(boxGeo,ironwork);knob.position.set(.954,1.02,-.102);knob.scale.set(.083,.208,.086);hinge.add(knob);
		marketKiosks.push({x,z,a:e.angle,door,name,open:0,hinge});
		b(door,.165,-2.04,1.23,.116,.72,0xa18b74);
		b(door,.339,-1.82,1.11,.068,.173,0x765641);
		const [px,pz]=edge.at(door,-1.81);
		const lat=mesh(new T.SphereGeometry(.116,10,7),new T.MeshBasicMaterial({color:0xffdca5}),px,2.70,pz);
		lat.scale.set(.60,.87,.60);
		const notice=axis(...e.at(u+door,v-1.78),e.angle+PI);
		placard(notice,0,2.46,.019,1.42,.255,'СЛУЖЕБНЫЙ ВХОД','#473e36');
		// Shelves are inside the booth. The raised service counter is not a wall.
		b(0,.62,1.21,4.22,1.12,.67,roof);
		b(0,1.22,1.33,4.32,.139,.81,0xb28459);
		b(-Math.sign(door)*.91,1.18,-1.34,2.06,.09,.44,trims);
		b(door>.0?-1.25:1.33,.65,-.92,1.22,.64,.74,0x7a634a);
		for(let k=0;k<8;k++){
			merchandise(e,u+(k-3.5)*.39,v+1.40,1.293,name,k);
			if(k%2===0)merchandise(e,u-Math.sign(door)*.91+(k-3)*.24,v-1.21,1.247,name,k+11);
		}
		b(0,2.81,1.81,4.30,.36,.19,roof);
		placard(e,u,2.82,v+1.92,4.16,.327,name,['#763839','#224e42','#334269','#604834'][j%4]);
		pitched(e,u,v,2.87,4.76,4.03,1.09,roof);
		for(const s of [-1,1]){
			b(0,2.88,s*1.99,4.80,.16,.13,0xb19570);
			for(let k=0;k<9;k++)b(-1.96+k*.49,2.83,s*1.89,.105,.075,.173,0xe8c487);
		}
		for(let i=-6;i<=6;i++){
			const h=2.58-.09*Math.cos(i*.51);
			b(i*.31,h,1.93,.047,.072,.067,0xffca79,lit);
		}
		pool(...e.at(u,v+2.15),4.3,e.angle);
	}
	function kiosk(e, u, v, name, j) {
		if(streets){kioskTimber(e,u,v,name,j);return;}
		const tone = [wine, pine, 0x4d4f64][j % 3];
		const { block } = e;
		shadow(...e.at(u, v), 7, 6, e.angle);
		block(u, 1.45, v, 4.34, 2.87, 3.3, 0x653f30);
		block(u,1.68,v+1.67,3.96,1.54,.08,0xffffff,timber);
		for(const shelf of [0,1]){
			const y=1.07+shelf*.61;
			const depth=v+(shelf?1.88:2.08);
			if(shelf)block(u,y-.045,depth,3.96,.09,.43,0x55342a);
			for(let k=0;k<10;k++)merchandise(e,u+(k-4.5)*.38,depth,y,name,k+10*shelf);
		}
		for(const x of [-1.34,0,1.34]){
			block(u+x,2.22,v+1.92,.79,.052,.14,0xffe097,lit);
		}
		block(u, 1, v + 1.93, 4.2, 0.14, 0.7, copper);
		for (let i = -2; i <= 2; i++) block(u + i * 0.77, 0.55, v + 1.69, 0.65, 0.77, 0.09, tone);
		for (const side of [-1, 1]) block(u + side * 2.07, 1.55, v + 1.72, 0.18, 3.06, 0.19, 0x3f302a);
		pitched(e, u, v, 2.91, 4.96, 4.22, 1.02, tone);
		block(u, 2.62, v + 2.2, 4.17, 0.68, 0.13, tone);
		placard(e, u, 2.62, v + 2.28, 4.04, 0.61, name, ['#763839', '#224e42', '#334269'][j % 3]);
		for (let i = -6; i <= 6; i++) block(u + i * 0.37, 3.01, v + 2.24, 0.09, 0.11, 0.09, 0xffcd72, lit);
		pool(...e.at(u, v + 2.2), 5, e.angle);
	}
	const stationCarRoutes=[];
	function transport() {
		const roads = [...approach.roads, ...rosa.roads];
		for (const [i, p] of roads.entries()) road(p, true, i);
		for (const [i, p] of approach.service.entries()) road(p, false, streets?roads.length+i:i);
		if(streets){
          for(const [x,z,r] of aprons)slab(Array.from({length:32},(_,i)=>[x+r*cos(i*PI/16),z+r*sin(i*PI/16)]),-.003,surfacedRoad)
          crossingFurniture()
        }
		for (const p of approach.walks) strip(p, 5.4, -0.01, paving);
		const lot = approach.bus;
		slab(lot, streets?-.017:-0.004, asphalt);
		if(streets)root.add(resortWalkway({mesh,strip,slab}));
		const bays = segment(lot[1], lot[2]);
		// Keep the last part of the OSM polygon as a pedestrian forecourt.
		// In bay coordinates, the flag line crosses u=111 m. Leave the apron clear.
		const end = bays.w - 19;
		const row = (start, count, step, depth, coach) => {
			for (let i = 0; i <= count; i++) {
				const u = start + i * step;
				bays.block(u, .015, (streets?-5.7:-1.6)-depth/2, .092, .018, depth, linen);
				if (i === count || (streets&&coach&&i>=6&&i<=10) || (coach ? i===3 || i===8 : i===3 || i===7)) continue;
				const center = u + step/2;
				const heading = bays.angle + (coach || i%3 !== 1 ? -PI/2 : PI/2);
				const v = (streets?-5.7:-1.6)-depth/2 + (i%3-1)*(coach?.57:.16);
				const e = axis(...bays.at(center,v),heading);
				vehicle(e,0,0,i,coach);
			}
			bays.block(start+count*step/2,.016,streets?-5.7:-1.6,count*step,.016,.098,linen);
		};
		row(3,10,3.06,5.9,false);
		row(36,13,(end-36)/13,14.4,true);
		// Lane and raised edge between the bays and the pedestrian route.
		for (let u=4;u<32;u+=4) bays.block(u,.018,-12,1.93,.013,.105,linen);
		for (let i=0;i<5;i++) streetLamp(bays,5+i*22,-19.7);
		const apron = [bays.at(end,0),bays.at(end+19,0),bays.at(end+19,-21),bays.at(end,-21)];
		slab(apron,.049,paving,5);
		if(!streets)for (const v of [-.22,-7.06,-13.9,-20.74]) bays.block(end+9.5,.052,v,19,.018,.18,0xd4bfa6);
		bays.block(end+.08,.109,-10.42,.24,.114,20.8,0xd3ced0);
		for (let i=0;i<6;i++) {
			bays.block(end+1,.41,-1.5-i*3.5,.15,.79,.15,rail);
			bays.block(end+1,.717,-1.5-i*3.5,.16,.09,.16,linen);
		}
		for (const v of [-5,-15]) bench(...bays.at(end+3,v),bays.angle+PI/2);
		const stalls = axis(237, 23, PI / 2);
		for (const [i, name] of ['КОФЕ', 'ВАФЛИ', 'СУВЕНИРЫ', 'ЧАЙ', 'ВЫПЕЧКА'].entries())
			kiosk(stalls, streets?23-[12.3,17.65,23.0,38.5,44.0][i]:-i*5.35, 0, name, i);
		const hallPath = axis(361, 70, PI / 2 + 0.115);
		for (let j = 0; j < 7; j++) {
			const u = 4 + j * 8;
			hallPath.block(u, .19, 0, .51, .38, .51, rail);
			hallPath.block(u, 4, 0, 0.085, 8, 0.085, rail);
			hallPath.block(u, 6, 0.07, 1.57, 3.6, 0.09, j % 2 ? wine : ice);
		}
		for (let i = 0; i < 5; i++) streetLamp(hallPath, i * 12, 3);
		slab(
			[
				[358, 36],
				[370, 32],
				[372, 13],
				[389, 11],
				[396, 77],
				[370, 86],
				[342, 73],
			],
			-0.021,
			tiles,
		);
		for (const [x, z, a, count] of [
			[141, 106, 0.29, 11],
			[-467, -312, 0.86, 7],
			[-330, -112, -0.83, 6],
			[-856, -912, 0.58, 13],
			[-975, -919, 0.614, 19],
		]) {
			const e = axis(x, z, a);
			const access=streets&&x===-856?[[-845.87,-891.93],[-811.73,-912.72]]:
				streets&&x===-975?[[-973.69,-915.57],[-926.17,-946.91]]:null;
			if(access){
				const u0=-2,u1=count*3-1,wide=6.4;
				strip([e.at(u0,5.55),e.at(u1,5.55)],wide,.017,asphalt);
				for(const [j,u] of [u0,u1].entries()){
					const turn=e.at(u,5.55);
					strip([turn,access[j]],6.18,.017,asphalt);
					const join=segment(turn,access[j]);
					if(join.w>5)for(let k=1.5;k<join.w-1;k+=3.3)join.block(k,.031,0,1.1,.017,.089,0xd8c79e);
					const gate=axis(...e.at(u,8.45),e.angle);
					gate.block(0,.97,0,.109,1.94,.109,rail);
					placard(gate,0,1.79,.068,2.45,.52,j?'ВЫЕЗД →':'P  ·  ВЪЕЗД','#26557a');
				}
				for(let i=2;i<count*3-2;i+=2.44)e.block(i,.031,8.69,1.4,.013,.074,0xd8c79e);
				for(const u of [4.35,count*1.42,count*3-6.8]){
					const [tx,tz]=e.at(u,-5.15);
					if(!auditedRoadPlot(tx,tz,1.68)||!roadSurfaceClear(tx,tz,1.78))continue;
					stationTree(e,u,-5.15,3.10+(u>13?.58:0));stationDashes.parkingTrees++;
					streetLamp(e,u+2.15,-5.4);
				}
				for(const u of [8.5,count*3-8.4]){
					const [x2,z2]=e.at(u,9.75);
					if(auditedRoadPlot(x2,z2,1.3)&&roadSurfaceClear(x2,z2,1.4))streetLamp(e,u,9.75);
				}
				roadInfo.stationParking??=[];
				roadInfo.stationParking.push({x,entry:access[0],exit:access[1],bays:count});
				const nodes=[access[0],e.at(u0,8.6),e.at(u0+1.26,5.55),e.at(9,5.55),e.at(22,5.55),e.at(u1-1.26,5.55),e.at(u1,8.6),access[1]];
				const curve=new T.CatmullRomCurve3(nodes.map(([px,pz])=>new T.Vector3(px,.056,pz)),false,'centripetal');
				curve.arcLengthDivisions=96;
				stationCarRoutes.push({curve,draw:fleet.spawn(336+stationCarRoutes.length,false)});
			}
			e.block(count * 1.49, access?.009:-.028, 0, count * 3, 0.048, 6.4, 0x676a73);
			for (let i = 0; i < count; i++) {
				e.block(i * 3, access?.036:.006, 0, 0.09, 0.017, 5.6, snow);
				if (i % 5) vehicle(axis(...e.at(i * 3 + 1.5, 0), a + PI / 2), 0, 0, i);
			}
		}
	}

		// Backlit transport typography is sized in the same plane as its frame.
	function travelSign(e,u,y,v,w,h,title,sub,number){
		const H=240,W=Math.round(H*w/h);
		const map=painted(W,H,c=>{
			c.fillStyle='#102637';c.fillRect(0,0,W,H);
			c.fillStyle='#efb548';c.fillRect(0,0,H,H);
			c.textAlign='center';c.font='bold 164px Segoe UI';c.fillStyle='#172936';c.fillText(number,120,177,200);
			c.textAlign='left';c.font='600 115px Segoe UI';c.fillStyle='#fff6dc';c.fillText(title,286,124,W-335);
			c.font='500 54px Segoe UI';c.fillStyle='#9ed9df';c.fillText(sub,292,200,W-344);
		});
		e.block(u,y,v,w+.089,h+.08,.116,0x1d303d);
		const [x,z]=e.at(u,v+.06);
		const face=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);
		face.rotation.y=e.angle;
	}
	function railway(){
		const origin=axis(...trackA,-atan2(rz,rx)), ballast=0x625b55, metal=0xb0b6ba;
		const align={angle:origin.angle,at:(u,v)=>origin.at(u,-v),block:(u,y,v,...args)=>origin.block(u,y,-v,...args)};
		const sideTrack=-8.15, siding=-23.3;
		const terminalEnds=[157.3,162.9], storageEnd=-129.5;
		const terminalState={passengerEnds:2,storageEnd,reserveCoaches:3};
		const ballastSide=new T.MeshLambertMaterial({color:0x675d53});
		const railWeb=new T.MeshStandardMaterial({color:0x60646a,metalness:.27,roughness:.56});
		const railHead=new T.MeshStandardMaterial({color:0x9eaab1,metalness:.36,roughness:.40});
		function fullRail(u,y,v,len,h,w,mat){
			// Long rails must not use the street-prop distance cutoff at their
			// centre: the player may be near one end and far from the centre.
			const bar=mesh(boxGeo,mat,...xyz(align,u,y,v));
			bar.rotation.y=align.angle;bar.scale.set(len,h,w);
		}
		function bufferStop(u,v,passenger){
			align.block(u-.80,.013,v,4.29,.16,3.38,0x827f76);
			for(const x of [-1.8,-1.03,-.38,.36])align.block(u+x,.145,v,.236,.13,2.6,0x4b4a43);
			for(const side of [-1,1]){
				const z=v+side*.75;
				align.block(u+.31,.72,z,.161,1.23,.154,0x484d53);
				const rise=.96, run=1.84;
				put(...xyz(align,u-.63,.65,z),hypot(run,rise),.145,.171,0x494f54,align.angle,boxGeo,stucco,0,atan2(rise,run));
				align.block(u-.1,1.005,z,.335,.289,.303,0x303d44);
				align.block(u-.29,1.015,z,.349,.268,.296,0x23282e);
			}
			align.block(u+.015,1.08,v,.29,.326,2.43,0xe7e5d9);
			for(let k=-2;k<=2;k++)for(const side of [-1,1])align.block(u+side*.151,1.08,v+k*.46,.024,.308,.224,0xb02832);
			align.block(u-.164,1.42,v,.16,.24,.29,0x29333a);
			align.block(u-.257,1.42,v,.028,.146,.172,passenger?0xeb2633:0xfd7d37,lit);
		}
		for(const [v,lo,hi] of [[0,-466,terminalEnds[0]],[sideTrack,-466,terminalEnds[1]],[siding,-266,storageEnd]]){
			const mid=(lo+hi)/2,len=hi-lo;
			align.block(mid,-.055,v,len, .25,3.54,ballast);
			for(let u=lo;.22+u<hi;u+=1.15)align.block(u,.098,v,.246,.117,2.47,0x51463d);
			for(const k of [-.765,.765]){
				fullRail(mid,.205,v+k,len,.147,.112,railWeb);
				fullRail(mid,.29,v+k,len,.031,.096,railHead);
			}
			bufferStop(hi,v,v!==siding);
			for(let u=lo+28;u<hi;u+=27.8){
				if(v===siding&&u>-248&&u<-171)continue;
				const post=v-2.12;
				align.block(u,3.18,post,.18,6.42,.18,0x60686e);
				align.block(u+.31,5.46,post+1.02,.095,.081,2.26,0x777f80);
				const run=Math.min(27.9,hi-u+.08);align.block(u+run*.5,5.34,v,run,.024,.027,0x555b5c);
			}
		}
		const turnLine=[];
		for(let i=0;i<=24;i++){const f=i/24,s=f*f*(3-2*f);turnLine.push(stationXY(-319+i*2.6,sideTrack+(siding-sideTrack)*s));}
		strip(turnLine,2.86,.041,ballastSide);
		for(let i=1;i<turnLine.length;i++){
			const e=segment(turnLine[i-1],turnLine[i]);
			for(const v of [-.765,.765])e.block(e.w/2,.266,v,e.w+.054,.074,.101,metal);
			e.block(e.w*.5,.103,0,.23,.11,2.24,0x5a4c40);
		}
		// The outer approach is occluded by a portal/cutting, never by a
		// train appearing over the station. Sochi/Adler continue off-map.
		align.block(-377,7.44,-4.05,89,1.29,21.4,0x687281);
		align.block(-377,8.16,-4.05,90.2,.19,22.6,snow);
		for(const v of [-14.2,6.05]){
			align.block(-377,3.43,v,89,6.86,1.21,0x757d7b);
			for(let k=0;k<5;k++)align.block(-343-k*13,1.1+k*.49,v+(v>0?2.4:-2.4),19,2.2+k*.98,3.3+k*1.8,0x636e72);
		}
		const wall=new T.Shape();
		wall.moveTo(-11,-.1);wall.lineTo(11,-.1);wall.lineTo(9.9,7.9);wall.lineTo(-9.9,7.9);wall.closePath();
		for(const a of [-4.1,4.05]){
			const hole=new T.Path();hole.moveTo(a-2.83,.115);hole.lineTo(a+2.83,.115);hole.lineTo(a+2.83,3.18);
			hole.absarc(a,3.18,2.83,0,PI,false);hole.lineTo(a-2.83,.115);hole.closePath();wall.holes.push(hole);
		}
		const frontGeo=new T.ExtrudeGeometry(wall,{depth:1.24,bevelEnabled:false,curveSegments:17});
		const face=mesh(frontGeo,new T.MeshStandardMaterial({color:0x929b9d,roughness:.90}),...xyz(align,-332.6,0,-4.05));
		face.rotation.y=atan2(rx,rz);face.castShadow=true;
		align.block(-420,3.44,-4.07,.33,6.85,19.5,0x1a232b);
		for(const a of [-8.15,0])for(const dir of [-1,1])align.block(-345,2.48,a+dir*2.57,20,.073,.091,0xe6cea3,lit);
		const portal=axis(...stationXY(-332.5,-4.05),-atan2(rz,rx)-PI*.5);
		placard(portal,0,7.26,.13,11.4,.94,'СОЧИ  •  АДЛЕР','#304b60');
		// Maintenance siding, not a claim about the real depot location.
		align.block(-200,2.93,siding+3.3,53,.18,1.1,0x77766c);
		for(const k of [-1,1])align.block(-204,2.57,siding+k*3.1,47,5.25,.22,0x546068);
		align.block(-204,5.31,siding,47.5,.36,6.52,0xc0c0b6);
		align.block(-227.4,4.9,siding,.38,.87,6.71,0x353d44);
		align.block(-180.46,4.9,siding,.38,.87,6.71,0x353d44);
		const shedSign=axis(...stationXY(-180.21,siding),-atan2(rz,rx)-PI*.5);
		placard(shedSign,0,5.13,.19,5.94,.82,'СЛУЖЕБНОЕ ДЕПО','#284b58');
		for(const u of [-182.1,-192,-220]){
			align.block(u,3.91,siding+2.68,1.14,.081,.15,0xffdeb0,stationAccent);
			const [x,z]=align.at(u,siding+1.75);pool(x,z,3.18,align.angle);
		}
		for(let u=-223;u<=-185;u+=5.4)for(const side of [-1,1]){
			const v=siding+side*3.24;
			align.block(u,2.45,v,.20,4.88,.29,0x46565b);
			align.block(u+2.43,3.68,v,3.99,.81,.049,0x829696);
			align.block(u+2.43,4.14,v,4.26,.13,.081,0xa8b7af);
		}
		for(const u of [-217,-201,-186]){
			align.block(u,5.7,siding,3.2,.49,1.88,0x697479);
			align.block(u,5.97,siding,3.27,.12,2.01,snow);
		}

		for(const [u,span,v,width] of [[-9.4,12.2,5.62,7.25],[77.35,148.3,5.62,7.25],[0,6.6,3.09,2.21]]){
			align.block(u,.45,v,span,1.01,width,0x7a7d79);
			align.block(u,.983,v,span,.15,width,0xbfc1b7);
		}
				// Granite pavers, warning strip and drainage share one surface per platform section.
		const texture=painted(1024,1024,c=>{
			for(let row=0;row<12;row++)for(let j=0;j<12;j++){
				const w=1024/12,x=j*w,y=row*w;
				c.fillStyle='#535b60';c.fillRect(x,y,w+1,w+1);
				const t=(row===0||row===11?131:164)+Math.floor(hash(j,row+1)*18);
				c.fillStyle='rgb('+t+','+(t+2)+','+(t+3)+')';c.fillRect(x+1.2,y+1.1,w-1.8,w-1.7);
				c.fillStyle='#fff8e470';c.fillRect(x+1,y+1,w-2,1);
			}
			for(let k=1;k<=76000;k++){
				c.fillStyle=k%3?'#28344129':'#fff5e54d';
				c.fillRect(hash(k,2)*1024,hash(k,5)*1024,1+hash(k,8)*1.8,1.6);
			}
			c.fillStyle='#3f4649';c.fillRect(0,961,1024,19);
			for(let j=0;j<256;j++){c.fillStyle='#94948b';c.fillRect(4*j,962,1.65,17);}
		});
		const paving=new T.MeshStandardMaterial({map:texture,bumpMap:texture,bumpScale:.023,roughness:.61});
		const studs=painted(256,128,c=>{
			c.fillStyle='#946523';c.fillRect(0,0,256,128);c.fillStyle='#ffbf3c';c.fillRect(1,1,254,126);
			for(let j=0;j<10;j++)for(let k=0;k<5;k++){
				const x=12.8+25.6*j,y=12.8+25.6*k;
				const g=c.createLinearGradient(x,y-8,x,y+8);g.addColorStop(0,'#fff19c');g.addColorStop(.51,'#e7a934');g.addColorStop(1,'#986022');
				c.fillStyle=g;c.beginPath();c.arc(x,y,7,0,2*PI);c.fill();
			}
		});
		const yellow=new T.MeshStandardMaterial({map:studs,bumpMap:studs,bumpScale:.029,roughness:.62});
		function finishFloor(u,v,len,width,repeat,m,y){
			const g=new T.PlaneGeometry(len,width);
			const uv=g.attributes.uv;
			for(let j=0;j<4;j++)uv.setX(j,uv.getX(j)*repeat);
			const [x,z]=align.at(u,v);
			const top=mesh(g,m,x,y,z);
			top.rotation.set(-PI/2,align.angle,0,'YXZ');
		}
		for(const [u,len] of [[-9.4,12.2],[77.35,148.3]])finishFloor(u,5.62,len,7.245,len/7.245,paving,1.061);
		finishFloor(68,2.57,166.8,.334,250,yellow,1.066);
		align.block(68,1.065,2.113,166.8,.009,.145,0xf3ede0);
		align.block(68,1.065,2.89,166.8,.009,.069,0xf6f0d8);
		for(let u=-12;u<151;u+=2.42)align.block(u,1.068,2.262,.024,.008,.526,0x5e6668);

		// The real terminal ends at buffers and service fencing. Only
		// the two station tracks reach the passenger end; storage is separate.
		align.block(165.4,.04,-2.55,10.6,.15,24.5,0x999b91);
		align.block(168.9,.15,-2.55,.32,.33,24.53,0xb6b9b0);
		align.block(172,.026,-2.55,4.9,.13,24.43,0x9b9a90);
		function fence(u0,u1,v){
			align.block((u0+u1)*.5,1.04,v,u1-u0,.074,.084,0x48575b);
			align.block((u0+u1)*.5,.35,v,u1-u0,.064,.074,0x48575b);
			for(let u=u0;u<=u1+.12;u+=.87)align.block(u,.64,v,.054,1.30,.065,0x48575b);
		}
		fence(137,169,-11.55);fence(149,169,10.64);
		for(const h of [.31,.98])align.block(169,h,-.47,.089,.081,21.9,0x48575b);
		for(let z=-11.5;z<10.7;z+=.76)align.block(169,.656,z,.076,1.28,.068,0x48575b);
		for(const n of [-8.15,0])for(let z=-1.22;z<1.4;z+=.38)align.block(166.2,.139,n+z,.069,.02,.249,0xb76b3b);
		align.block(151.53,1.46,5.62,.084,1.12,6.81,0x465d61);
		for(let j=0;j<15;j++)align.block(151.56,1.55,2.33+j*.46,.092,.94,.055,0x718688);
		const end=axis(...stationXY(169.12,2.1),align.angle-PI*.5);
		placard(end,0,1.5,.10,5.25,.66,'СЛУЖЕБНАЯ ЗОНА · ПРОХОД ЗАКРЫТ','#3d5860');
		for(const n of [-13.5,12.4]){
			const [x,z]=stationXY(166.5,n);
			const e=axis(x,z,align.angle);
			streetLamp(e,0,0);
		}
		const steel=0x26434a,edge=0x779191;
		align.block(44,3.98,6.6,119,.26,8.38,steel);
		align.block(44,4.19,6.6,119.5,.17,8.62,snow);
		for(let j=0;j<41;j++)align.block(44,3.816,2.57+j*.2,119,.073,.113,j%3?0x82644e:0x765039);
		for(const v of [2.49,7.46,10.63]){
			align.block(44,3.72,v,119,.18,.168,edge);
			align.block(44,3.625,v,119,.03,.233,steel);
		}
		for(let u=-11;u<104;u+=8){
			align.block(u,2.395,7.47,.22,2.69,.22,steel);
			for(const y of [1.144,1.339,3.535])align.block(u,y,7.47,.36,.108,.36,edge);
			align.block(u,1.209,7.47,.32,.24,.32,steel);
			for(const s of [-1,1]){
				align.block(u+s*.093,2.41,7.58,.024,2.26,.057,edge);
				align.block(u,3.325,7.47+s*.652,.112,.134,1.445,steel,stucco,s*.43);
			}
			align.block(u,3.69,6.59,.135,.19,8.11,steel);
			align.block(u,3.583,6.59,.182,.039,8.11,edge);
			for(const v of [4.32,8.74]){
				align.block(u+3.98,3.697,v,6.82,.129,.27,0x263641);
				align.block(u+3.98,3.619,v,6.69,.033,.167,0xffebca,stationAccent);
				const [x,z]=align.at(u+3.98,v);
				put(x,1.077,z,10,5.72,1,0xffe2b8,align.angle,card,lamps,-PI/2);
			}
			const [x,z]=align.at(u,7.47);
			put(x,1.073,z,1.32,1.13,1,0x19272b,align.angle,card,newContact,-PI/2);
		}
		for(const u of [25,49,81]){
			for(const s of [-1,0,1]){
				align.block(u+s*1.36,2.19,8.96,1.32,2.15,.044,0xb4e2e7,windshield);
				for(const y of [1.32,2.38,2.47,3.21])align.block(u+s*1.36,y,8.918,1.34,.038,.022,0xb6c9c2);
			}
			for(const s of [-1.5,-.5,.5,1.5])align.block(u+s*1.36,2.32,8.96,.078,2.57,.109,steel);
		}
		// Flat passage from the doors, then a continuous ramp to the platform.
		const ramp=segment(stationXY(0,11.2),stationXY(0,4.22));
		for(let k=0;k<21;k++)ramp.block((k+.5)*ramp.w/21,.09+(k+.5)*.045,0,ramp.w/21+.033,.06,5.65,0xa5a99e);
		for(const u of [25,49,81,102])bench(...align.at(u,8.29),align.angle,align.at(u+1.79,8.3),1.059);
		const platformName=axis(...stationXY(32.2,4.04),align.angle-PI/2);
		travelSign(platformName,0,3.21,0,4.32,.78,'Роза Хутор','ROSA KHUTOR','1');
		for(const side of [-1,1])platformName.block(side*1.73,3.685,0,.04,.26,.04,rail);
		for(const u of [6,59,97]){
			const e=axis(...stationXY(u,8.75),align.angle);
			travelSign(e,0,2.89,0,4.98,.82,'Выход в город','EXIT  /  АВТОБУСЫ','←');
			for(const s of [-1,1])e.block(s*1.97,3.54,0,.055,.51,.045,rail);
		}
		for(let u=-12;u<100;u+=14){
			festive(origin,u,u+12.5,3.80,-9.25,.13,false);
			align.block(u+4,3.746,6.38,2.63,.054,.16,0xffdfaa,stationAccent);
			stationDashes.platform++;
		}

		const platformLights=[21,25.4,29.8,34.2,38.6].map(u=>xyz(align,u,3.54,4.55));
		arrival.platformLights=(x,z)=>{
			const [u,v]=stationUV(x,z);
			return u>17&&u<40&&v>1&&v<10?platformLights:null;
		};
		const boardGroup=new T.Group(),[wx,wz]=stationXY(8,6.385);
		boardGroup.position.set(wx,2.94,wz);boardGroup.rotation.y=align.angle;root.add(boardGroup);
		const board=document.createElement('canvas');board.width=920;board.height=320;
		const boardMap=new T.CanvasTexture(board);boardMap.colorSpace=T.SRGBColorSpace;
		const display=new T.Mesh(new T.PlaneGeometry(4.35,1.51),new T.MeshBasicMaterial({map:boardMap}));
		boardGroup.add(display);
        const reverse=display.clone();reverse.rotation.y=Math.PI;reverse.position.z=-.19;boardGroup.add(reverse);
        for(const u of [6.4,9.6])align.block(u,3.78,6.48,.064,.2,.068,steel);
		align.block(8,2.94,6.48,4.46,1.61,.14,0x293940);
		let displayKey='';
		function updateBoard(st,tick){
			const n=((tick%3600)+3600)%3600,next=railDepartures.find(e=>e.arr>=n)??railDepartures[0];
			const name=st?.run??next,status=st?.phase??'Ожидается';
			const k=name.n+'/'+status;if(k===displayKey)return;displayKey=k;
			const c=board.getContext('2d');c.fillStyle='#172932';c.fillRect(0,0,920,320);c.fillStyle='#264b57';c.fillRect(0,0,920,83);
			c.font='bold 44px Arial';c.fillStyle='#fff5d7';c.fillText('ПЛАТФОРМА 1   •   ЛАСТОЧКА',29,57);
			c.font='bold 54px Arial';c.fillStyle='#e4f0ed';c.fillText('№'+name.n+'   '+name.from+' ↔ Роза Хутор',27,159);
			c.font='bold 47px Arial';c.fillStyle='#82df9e';c.fillText(status,28,253);
			boardMap.needsUpdate=true;
		}

		const leaves=[];
		const train=new T.Group();train.name='Ласточка ЭС2Г · 5 вагонов';root.add(train);train.visible=false;
		const bins=new Map(), temp=new T.Object3D();
		const round=new RoundedBoxGeometry(1,1,1,2,.125);
		const enamel=new T.MeshStandardMaterial({roughness:.34,metalness:.12,vertexColors:false});
		const glossy=new T.MeshStandardMaterial({roughness:.26,metalness:.36});
		const lampMat=new T.MeshBasicMaterial({color:0xffffff});
		function part(u,y,v,w,h,d,color,geo=boxGeo,material=enamel,rotZ=0){
			temp.position.set(u,y,v);temp.scale.set(w,h,d);temp.rotation.set(0,0,rotZ);temp.updateMatrix();
			const key=geo.id+'/'+material.id;
			if(!bins.has(key))bins.set(key,{geo,material,rows:[]});
			bins.get(key).rows.push([temp.matrix.clone(),new T.Color(color)]);
		}
				const windowMap=painted(640,224,c=>{
			const g=c.createLinearGradient(0,0,0,224);
			g.addColorStop(0,'#172330');g.addColorStop(.37,'#586c79');g.addColorStop(1,'#192938');
			c.fillStyle=g;c.fillRect(0,0,640,224);
			c.fillStyle='#fff0bd';c.fillRect(34,13,572,10);
			for(let j=0;j<3;j++){
				const x=12+j*210;
				c.fillStyle='#1c3446';c.beginPath();c.roundRect(x,57,193,139,17);c.fill();
				c.fillStyle='#788996';c.fillRect(x+12,65,168,5);
				c.fillStyle='#af9776';c.fillRect(x-5,26,8,198);
			}
			for(let i=0;i<5;i++){
				const x=i*134;
				c.fillStyle='#102133';c.beginPath();c.roundRect(x,116+(i%2)*9,80,160,20);c.fill();
				c.fillStyle='#9a9b94';c.beginPath();c.roundRect(x+11,121+(i%2)*9,54,31,7);c.fill();
			}
			c.fillStyle='#c8ecff23';
			for(const x of [103,182,490]){
				c.beginPath();c.moveTo(x,0);c.lineTo(x+52,0);c.lineTo(x-58,224);c.lineTo(x-110,224);c.fill();
			}
		});
		const windowMat=new T.MeshBasicMaterial({map:windowMap,side:T.DoubleSide});
		const windowPlane=new T.PlaneGeometry();

		for(let i=-2;i<=2;i++){
			const u=i*23.43, cab=Math.abs(i)===2, side=Math.sign(i), len=cab?21.38:22.76, center=cab?u-side*.57:u;
			const door=u-5.16;
			function panels(y,v,h,d,color){
				if(i!==-2){part(center,y,v,len-.15,h,d,color);return;}
				for(const [from,to] of [[center-len/2+.06,door-.72],[door+.72,center+len/2-.06]])
					part((from+to)/2,y,v,to-from,h,d,color);
			}
			if(i===-2){
				// A recessed vestibule with its own floor, rear door, light and grab rails.
				panels(2.38,0,3.56,3.27,0xd2d9df);
				part(door,3.626,0,1.46,1.068,3.27,0xd2d9df);
				part(door,.806,0,1.46,.42,3.27,0x485869);
				part(door,2.05,.22,1.43,2.09,.09,0x60717a);
				part(door,2.42,.163,1.03,.87,.039,0x213443,round);
				part(door,3.06,-.86,1.33,.04,1.56,0xffe5bc,boxGeo,lampMat);
				for(const s of [-1,1]){
					part(door+s*.701,2.04,-.67,.053,2.09,1.91,0xeee7d5);
					part(door+s*.562,2.04,-1.176,.046,1.97,.046,0xffba46,boxGeo,lampMat);
					part(door+s*.66,1.36,-.76,.11,.46,1.58,0x334459);
				}
			}else part(center,2.38,0,len,3.56,3.27,0xd2d9df,round);
			for(const s of [-1,1]){
				for(let k=0;k<6;k++)part(center+len*.5-.102-k*.109,2.41,s*1.644,.068,2.88,.045,0x424a54);
				for(let k=-3;k<4;k++){
					const x=u+k*2.58;
					if(Math.abs(k)===2)continue;
					part(x,1.533,s*1.645,2.18,.026,.02,0x697987);
					for(const q of [-1,1])part(x+q*1.11,1.565,s*1.645,.015,.21,.022,0x657986);
				}
			}

			part(center,3.89,0,len-.1,.336,3.005,0x7c858d,round);
			part(center,.92,0,len-.21,.65,2.68,0x3e474b,round);
			for(const v of [-1,1]){
				panels(1.23,v*1.603,.41,.07,0x212d36);
				panels(1.88,v*1.638,.154,.034,0xba1736);
				panels(1.741,v*1.639,.032,.032,0x8c1a35);
				panels(3.32,v*1.638,.09,.03,0xd02838);
				panels(3.22,v*1.641,.041,.033,0x8f9ea6);
				for(const k of [-3,-2,-1,0,1,2,3]){
					const a=u+k*2.58;
					if(k===-2||k===2){
                        if(i===-2&&k===-2&&v===-1){
                            for(const s of [-1,1]){
								part(a+s*.748,2.05,-1.66,.083,2.23,.07,0x2d414a);
								part(a+s*.846,1.84,-1.68,.123,.123,.037,0x64c88c,round,lampMat);
							}
							part(a,3.148,-1.665,1.56,.078,.085,0x303942);
							part(a,3.129,-1.717,.44,.046,.033,0xffde96,boxGeo,lampMat);
							part(a,1.083,-2.015,1.41,.024,.041,0xeda839);
                            part(a,1.05,-1.82,1.43,.06,.44,0xadb4b7);
                            for(const side of [-1,1]){
                                const leaf=new T.Group()
                                leaf.userData={home:a+side*.339,side}
                                for(const [y,z,w,h,tint] of [[2.04,-1.75,.667,2.14,0xb12b3e],[2.41,-1.78,.51,.86,0x273747],[1.64,-1.78,.49,.048,0xbbc4ca]]){
                                    const m=new T.Mesh(boxGeo,new T.MeshStandardMaterial({color:tint}))
                                    m.position.set(0,y,z);m.scale.set(w,h,.048);leaf.add(m)
                                }
                                for(const [y,h,w,tint] of [[1.10,.04,.65,0xb7bdba],[2.96,.033,.62,0xffd1bd],[1.7,.028,.38,0xe1e2d1]]){
									const strip=new T.Mesh(boxGeo,new T.MeshStandardMaterial({color:tint}))
									strip.position.set(0,y,-1.79);strip.scale.set(w,h,.026);leaf.add(strip)
								}
								leaves.push(leaf);train.add(leaf)
                            }
                            continue
                        }
						part(a,1.96,v*1.657,1.34,2.27,.055,0xac3043,round);
						part(a,2.41,v*1.687,1.0,.85,.034,0x314758,round,glossy);
						part(a,1.89,v*1.695,.027,2.13,.025,0x753940);
						part(a-.51,1.59,v*1.687,.067,.126,.045,0x765142);
					}else{
						part(a,2.54,v*1.652,2.16,.91,.063,0x273844,round,glossy);
						part(a,2.57,v*1.686,1.94,.69,.021,0x607d8d,round,glossy);
						part(a,2.57,v*1.703,1.88,.645,1,0xffffff,windowPlane,windowMat);
						part(a,2.069,v*1.667,2.04,.046,.052,0x52636e);
						part(a,2.993,v*1.654,2,.022,.058,0x97a7b5);
					}
				}
			}
			for(const b of [-7.18,7.18])for(const k of [-.96,.96])for(const v of [-.95,.95]){
				part(u+b+k,.52,v,.82,.789,.22,0x20252a,round);
				part(u+b+k,.52,v*1.06,.305,.303,.07,0x79868c,round,glossy);
			}
			for(const x of [-6.8,2.55])part(u+x,4.22,0,2.37,.291,2.08,0x637179,round);
			if(i===0){
				part(u,4.43,0,1.76,.29,1.40,0x414b55);
				part(u-.31,4.73,0,1.66,.061,.075,0x765953,boxGeo,enamel,.48);
				part(u+.62,4.73,0,1.53,.065,.078,0x765953,boxGeo,enamel,-.52);
				part(u+.29,5.12,0,.67,.071,1.55,0x555759);
			}
			if(i<2)part(u+11.7,2.01,0,.71,2.62,2.34,0x3f494d,round);
			if(cab){
				const nose=u+side*10.62;
				part(nose,2.30,0,3.45,3.11,3.23,0xb31d39,round);
				part(nose+side*1.02,2.21,0,2.02,2.75,3.13,0xca3048,round);
				part(nose+side*1.61,2.98,0,.68,1.26,2.72,0x233645,round,glossy,-side*.24);
				part(nose+side*1.69,2.71,0,.265,.048,2.11,0x8195a3,round,glossy);
				part(nose+side*1.78,1.21,0,.71,.52,2.72,0x333d44,round);
				for(const v of [-.97,.97]){
					part(nose+side*1.87,1.91,v,.268,.199,.456,0x392937,round);
					part(nose+side*2.015,1.91,v,.085,.09,.284,0xfef0bb,round,lampMat);
				}
				for(const v of [-1.62,1.62])part(nose-side*1.14,2.84,v,1.07,.76,.064,0x344b59,round,glossy);
			}
		}
		const spare=new T.Group();
		spare.name='Депо · три резервных вагона';root.add(spare);
		const [spX,spZ]=stationXY(-207,siding);
		spare.position.set(spX,.04,spZ);spare.rotation.y=align.angle;
		const dimGlass=new T.MeshStandardMaterial({roughness:.40,metalness:.24});
		for(const {geo,material,rows} of bins.values()){
			const carriage=rows.filter(([m])=>Math.abs(m.elements[12])<11.25);
			const stock=new T.InstancedMesh(geo,material===lampMat?dimGlass:material,carriage.length*3);
			for(let slot=0;slot<3;slot++)carriage.forEach(([m,color],j)=>{
				const visible=m.clone();visible.elements[12]+=slot*23.43;
				stock.setMatrixAt(slot*carriage.length+j,visible);
				stock.setColorAt(slot*carriage.length+j,color.clone().multiplyScalar(material===lampMat?.34:.86));
			});
			stock.computeBoundingSphere();stock.receiveShadow=true;spare.add(stock);
			const batch=new T.InstancedMesh(geo,material,rows.length);
			rows.forEach(([m,color],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,color)});
			batch.receiveShadow=true;batch.computeBoundingSphere();train.add(batch);
		}
		train.rotation.y=align.angle;
		roadInfo.railTerminal=terminalState;
		return (seconds,eye)=>{
			spare.visible=!eye||hypot(eye.x-spX,eye.z-spZ,eye.y*.6)<(window.ride.economy?233:460);
			const st=arrival.train?{...lastochkaAt(123),u:arrival.train.u}:lastochkaAt(seconds);
            for(const leaf of leaves)leaf.position.x=leaf.userData.home+leaf.userData.side*.69*(arrival.train?.open??0);
            updateBoard(st,seconds);
			roadInfo.rail=st?{service:st.run.n,from:st.run.from,state:st.phase,position:+st.u.toFixed(1)}:null;
			if(!st){train.visible=false;return;}
			const [x,z]=align.at(st.u,0);
			train.position.set(x,.04,z);train.visible=!eye||hypot(eye.x-x,eye.z-z,eye.y*.65)<(window.ride.economy?305:625);
		};
	}

	function railStation() {
		garage(approach.garage, 3, 'АЛЬПИКА');
		lodge(approach.alpika, 'АЛЬПИКА', 9);
		slab(approach.station, 15, frost);
		if(streets)slab(approach.station,.091,tiles);
		const entrance = segment(approach.station[3], approach.station[0]);
		const forecourt = axis(...entrance.at(entrance.w / 2), entrance.angle + PI);
		const plaza = [
			[-44, -1],
			[44, -1],
			[44, 32],
			[-44, 32],
		].map(([u, v]) => forecourt.at(u, v));
		slab(plaza, -0.052, tiles);
		for (let j = -3; j <= 3; j++) {
			if (j === 0) continue;
			streetLamp(forecourt, j * 11, 14);
			bench(...forecourt.at(j * 11 + 2, 12), forecourt.angle);
			forecourt.block(j * 11, 0.43, 9, 4.6, 0.85, 1.21, rail);
			forecourt.block(j * 11, 0.91, 9, 4.7, 0.14, 1.31, snow);
			tree(...xyz(forecourt, j * 11, 0.76, 9), 5.6);
		}
		if(!streets)for(let j=-6;j<=6;j++)forecourt.block(j*.7,.013,35.86,.38,.03,5.4,snow);
		if(streets){
			const x=stationPlatform.x,z=stationPlatform.z;
			const access=segment([x,z],forecourt.at(-8,27));
			strip([[x,z],forecourt.at(-8,27)],2.90,.007,paving);
			for(const d of [0,access.w*.52])streetLamp(access,d,-2.13);
			for(const u of [-31.5,-18.5,18.5,31.5]){
				stationTree(forecourt,u,18.95,3.64+(Math.abs(u)>27?.76:0));
				streetLamp(forecourt,u+2.8,22.5);
			}
			for(const [u,v] of [[-40,28],[36,29]])bench(...forecourt.at(u,v),forecourt.angle);
		}
		for (let j = -4; j <= 4; j++) {
			forecourt.block(j * 7, 15.38, -23, 4.84, 0.71, 12, 0x94a4b2);
			for (let k = 0; k < 5; k++) forecourt.block(j * 7, 15.8, -28 + k * 2.46, 4.97, 0.12, 0.13, snow);
		}
		for (const e of outline(approach.station)) {
			const { block, w } = e;
			const [tu,tv]=stationUV(...e.at(w/2)),publicDoor=tu>26&&w>68,platformDoor=tv<14&&w<68;
			const gap=streets&&(publicDoor||platformDoor)?publicDoor?9.2:7.4:0;
			if(gap){
				block(w/2,9.45,-.21,w,11.07,.44,ice,glass);
				for(const side of [-1,1]){
					block(w/2+side*(w+gap)/4,1.97,-.21,(w-gap)/2,3.93,.44,ice,glass);
					block(w/2+side*gap/2,1.95,.29,.154,3.91,.32,rail);
				}
				block(w/2,3.8,.31,gap+.29,.32,.46,rail);
				placard(e,w/2,4.18,.59,gap+.52,.7,platformDoor?'ПЛАТФОРМА 1 · ЛАСТОЧКА':'ВХОД · ВОКЗАЛ','#345b71');
				block(w/2,.113,.5,gap,.109,2.11,0x99a499);
			}else block(w / 2, 7.5, -0.21, w, 15, 0.44, ice, glass);
			for (let j = 0; j <= 10; j++) {
				const u=w*j/10,upper=gap&&Math.abs(u-w/2)<gap/2+.35;
				block(u,upper?9.55:7.5,.06,.19,upper?11:15,.25,rail);
			}
			for (let j=0;j<6;j++)if(!gap||j>1)block(w/2,1+j*2.67,.12,w,.16,.19,0xa0acb3);
			for (let j = 0; j < 10; j++) {
				const u = (w * (j + 0.5)) / 10;
				if(gap&&Math.abs(u-w/2)<gap*.72)continue;
				put(
					...xyz(e, u, 7.5, 0.42),
					0.37,
					hypot(15, w / 10),
					0.39,
					linen,
					e.angle,
					boxGeo,
					stucco,
					0,
					(j % 2 ? 1 : -1) * Math.atan(w / 150),
				);
			}
			block(w / 2, 15, 0.15, w + 1, 0.98, 1.48, 0x764740);
			block(w / 2, 15.66, 0.15, w + 1, 0.36, 1.57, snow);
			if (w > 68&&(!streets||publicDoor)) {
				portico(e, w / 2, 18, 'ВОКЗАЛ   •   РОЗА ХУТОР', '#812f36');
				festive(e,w/2-8.8,w/2+8.8,4.08,2.85,.38,true);
				if(streets){
					for(let u=2.6;u+7.2<w-2.6;u+=9.36){
						festive(e,u,u+7.2,9.25,.72,.53,true);stationDashes.station++;
						block(u+3.6,6.23,.036,3.35,1.21,.041,0xe8b575,stationWindows);
						for(const x of [-1.01,0,1.01])block(u+3.6+x,6.23,.077,.051,1.21,.041,0x3b545c);
					}
					for(const off of [-4.2,0,4.2])block(w/2+off,3.61,1.28,2.31,.051,.15,0xffe7bb,stationAccent);
				}
				const [wx,wz]=e.at(w/2,.89);wreath(wx,6.13,wz,1.06,e.angle);
				if(!streets)for (let i = -3; i <= 3; i++) {
					const u = w / 2 + i * 2.22;
					block(u, 1.69, 0.45, 2.13, 3.36, 0.31, 0xecc08b, lit);
					block(u, 1.63, 0.62, 0.08, 3.21, 0.1, rail);
					block(u, 1.35, 0.71, 0.45, 0.08, 0.09, rail);
				}
				placard(e, w / 2, 11, 0.8, 13, 3.5, 'РЖД', '#ad313a');
			}
		}
		if(streets){
			const pass=axis(...stationXY(0,58),-atan2(rz,rx));
			const cross=axis(...stationXY(0,57),-atan2(rz,rx)-PI*.5);
			pass.block(14,.102,0,37,.018,6.9,0x9da9a2);
			cross.block(20,.101,0,52,.016,6.8,0xaeb5ab);
			for(const u of [-13,14]){
				pass.block(u,1.0,-6,4.8,1.72,.29,0x566773);
				placard(pass,u,2.14,-5.77,4.71,.80,u<0?'КАССЫ  •  ИНФОРМАЦИЯ':'ПЛАТФОРМА 1  ←','#245364');
				bench(...pass.at(u,7.05),pass.angle);
			}
			for(const u of [-21,-7,7,21])for(const v of [-16,0,16])pass.block(u,4.21,v,5.54,.085,.24,0xfff5ce,lit);
			strip([stationXY(0,10.9),stationXY(0,5.35)],5.80,.049,paving);
		}
		for (const [x, z] of [
			[-954, -963],
			[-934, -976],
			[-913, -990],
		]) {
			const bay = axis(x, z, 0.615);
			bay.block(0, 2.83, 0, 12, 0.25, 2.8, rail);
			bay.block(0, 3, 0, 12.16, 0.13, 2.9, snow);
			for (const u of [-5, 0, 5]) bay.block(u, 1.4, 0, 0.15, 2.8, 0.15, rail);
			bay.block(0, 1.31, -0.65, 10, 2.62, 0.12, ice, glass);
			if(streets){
				festive(bay,-5.64,5.64,2.705,1.20,.21,true);
				for(const u of [-3.85,0,3.85])bay.block(u,2.66,.21,1.82,.047,.15,0xffe4b0,stationAccent);
				const [x,z]=bay.at(0,1.0);pool(x,z,4.2,bay.angle);
				stationDashes.shelters++;
			}
		}
		const platform = segment(approach.platform[1], approach.platform[2]);
		const direction = Math.sign(
			(approach.platform[0][0] - approach.platform[1][0]) * sin(platform.angle) +
				(approach.platform[0][1] - approach.platform[1][1]) * cos(platform.angle),
		);
		if(!streets)for (let i = 0; i < 15; i++) {
			const u = ((i + 0.5) * platform.w) / 15;
			pitched(platform, u, direction * 18, 8.7, platform.w / 15 + 0.15, 40, 2.93, rail);
			for (const v of [2, 34]) {
				platform.block(u, 4.36, v * direction, 0.46, 8.72, 0.45, rail);
				platform.block(u, 8.52, v * direction, 12, 0.14, 0.21, 0xffe4bc, lit);
			}
		}
		if(!streets)for (const p of approach.rails) {
			const e = segment(p[0], p.at(-1));
			e.block(e.w / 2, 0.07, 0, e.w, 0.15, 3, 0x4a4444);
			for (const v of [-0.79, 0.79]) e.block(e.w / 2, 0.28, v, e.w, 0.16, 0.13, 0xa79e98);
			for (let i = 0; i < e.w; i += 1.5) e.block(i, 0.17, 0, 0.21, 0.15, 2.31, 0x604d3f);
		}
		const foot = segment(...approach.crossing);
		foot.block(foot.w / 2, 7.48, 0, foot.w, 0.51, 5.16, rail);
		for (const v of [-2.45, 2.45]) {
			if(streets&&v>0){
				const openings=[[0,bridgeLandings[0]-1.54],[bridgeLandings[0]+1.54,bridgeLandings[1]-1.54],[bridgeLandings[1]+1.54,foot.w]];
				for(const [a,b] of openings)foot.block((a+b)/2,9,v,b-a,2.73,.16,ice,glass);
			}else foot.block(foot.w / 2,9,v,foot.w,2.73,.16,ice,glass);
			for (let i = 0; i < 28; i++) {
				const pitch = foot.w / 28;
				if(streets&&v>0&&bridgeLandings.some(u=>Math.abs(u-(i+.5)*pitch)<3.4))continue;
				put(
					...xyz(foot, (i + 0.5) * pitch, 9, v + Math.sign(v) * 0.13),
					0.23,
					hypot(3, pitch),
					0.23,
					linen,
					foot.angle,
					boxGeo,
					stucco,
					0,
					(i % 2 ? 1 : -1) * Math.atan(pitch / 3),
				);
			}
		}
		foot.block(foot.w / 2, 10.65, 0, foot.w, 0.41, 5.56, snow);
		if(streets){
			for(const [j,u] of bridgeLandings.entries()){
				for(const side of [-1,1]){
					foot.block(u+side*1.52,3.64,1.23,.21,7.26,.58,rail);
					for(let q=0;q<12;q++){
						const v=2.7+q*1.47,y=deckY*(1-(v-2.35)/17.25);
						foot.block(u+side*1.48,y+.52,v,.066,1.08,.07,rail);
					}
					for(const h of [.44,1.08]){
						foot.block(u+side*1.48,deckY*.5+h,11.09,.078,.081,hypot(17.25,deckY),rail,stucco,.421);
					}
				}
				for(let k=0;k<37;k++){
					const v=2.4+.461*k,y=.075+(deckY-.075)*(1-k/37);
					foot.block(u,y-.119,v,2.91,.238,.503,0xacaaa1);
					foot.block(u,y+.003,v+.188,2.86,.023,.074,0xd0b568);
				}
				foot.block(u,.058,20.08,3.23,.115,1.51,0xbfc1b6);
				foot.block(u+2.72,.98,20.48,.103,1.96,.10,rail);
				placard(foot,u+2.72,2.04,20.56,2.56,.53,j?'МОСТ  ·  К ВОКЗАЛУ':'МОСТ  ·  К НАБЕРЕЖНОЙ','#2e5864');
				strip(j?eastConnector:westConnector,2.63,.020,paving);
			}
		}else for (const u of [1, foot.w - 1]) {
			foot.block(u, 3.82, 0, 2, 7.64, 4.5, 0x7e8186);
			for (let i = 0; i < 36; i++)
				foot.block(u, 7.41 - i * 0.209, (i * 0.36 + 2.32) * (u === 1 ? -1 : 1), 4, 0.29, 0.44, 0xb2ac9f);
		}
	}
	function winterPark() {
		const lake = rosa.lake.map(([x, z]) => [269 + (x - 269) * 1.13, -57 + (z + 57) * 1.3]);
		strip([...lake, lake[0]], 3.4, -0.029, canvas);
		for (let i = 0; i < lake.length; i += 3) {
			const p = lake[i],
				e = segment(p, lake[(i + 1) % lake.length]);
			const side = (p[1] + 57) * cos(e.angle) + (p[0] - 269) * sin(e.angle) > 0 ? 1 : -1;
			if(streets){if(e.w>5)bench(...e.at(e.w*.48,side*1.93),e.angle+(side>0?0:PI));}else bench(...e.at(0.1, side * 1.63), e.angle + (side > 0 ? PI : 0));
			streetLamp(e, 2.2, side * 1.7);
			if(streets){const [wx,wz]=e.at(2.2,side*1.7);wreath(wx,2.28,wz,.49,e.angle);}
		}
		for (const [x, z] of [
			[235, -80],
			[257, -84],
			[285, -76],
			[317, -59],
		]) {
			const e = axis(x, z, 0.09);
			e.block(0, 0.21, 0, 6, 0.46, 4.2, 0x785542);
			for (const s of [-1, 1]) {
				e.block(0, 0.68, s * 1.52, 5.5, 0.22, 0.53, 0x916249);
				for (const t of [-1, 1]) e.block(2.67 * t, 1.66, s * 1.74, 0.21, 3.32, 0.21, 0x5a3f32);
			}
			pitched(e, 0, 0, 3.25, 6.76, 5.64, 1.55, pine);
			pool(x, z, 5);
		}
		const dock = axis(266, -38, 0.16);
		for (let j = 0; j < 24; j++) dock.block(0, 0.29, -j * 0.41, 5.44, 0.24, 0.39, 0x977758);
		for (const side of [-1, 1])
			for (let j = 0; j < 4; j++) dock.block(side * 2.54, 0.48, -j * 3.12, 0.18, 1, 0.19, rail);
		for (let i = 0; i < 75; i++) {
			const x = 226 + hash(i, 2) * 134,
				z = -79 - hash(i, 3) * 21;
			if (z > -90 && x < 317) continue;
			tree(x, -0.12, z, 5 + 10 * hash(i, 5));
		}
	}
	function cableway() {
		// The observation deck terminates the playable shuttle. Both mountain
		// strands turn around a wheel behind it, clear of the lower cabin.
		const e = axis(baseX, baseZ, angle);
		const radius = 3.34,
			start = 9,
			end = 320;
		const floorAt = (d) => cableHeight(baseZ + d * cos(angle));
		const terminal = floorAt(start);
		// Leave the entire approach open below the cabin as it reaches the deck.
		e.block(0, baseY - 0.35, 6.5, 11, 0.52, 10, rail);
		e.block(0, baseY - 0.065, 6.5, 10.92, 0.17, 10, 0x967158);
		for (const side of [-1, 1]) {
			e.block(side * 3.45, baseY - 0.35, 0.01, 4, 0.52, 3, rail);
			e.block(side * 3.45, baseY - 0.065, 0.01, 4, 0.17, 3, 0x967158);
			for (const y of [0.24, 1.13]) e.block(side * 5.34, baseY + y, 5, 0.09, 0.11, 13, rail);
			for (let i = 0; i < 10; i++) e.block(side * 5.34, baseY + 0.55, -1.45 + 1.43 * i, 0.1, 1.17, 0.1, rail);
			e.block(side * 4.77, baseY / 2, 7, 0.74, baseY, 0.74, rail);
			for (let k = 0; k < 20; k++)
				e.block(
					side * 3.44,
					baseY + ((terminal - baseY) * k) / 20,
					1.87 + 0.35 * k,
					2.6,
					0.25,
					0.38,
					0xaa9a84,
				);
		}
		const base = axis(liftLine.start[0], liftLine.start[2], angle + PI);
		placard(base, 0, 4.18, 2.79, 4.56, 0.74, 'ОЛИМПИЯ', '#723336');
		const span = (end - start) / 4;
		function mount(d, side) {
			const y = floorAt(d) + 2.7 - 2.45 * sin(((d - start) / span) * PI) ** 2;
			return new T.Vector3(...xyz(e, side * radius, y, d));
		}
		const wireMat = new T.MeshStandardMaterial({ color: rail });
		for (let j = 0; j <= 4; j++) {
			const d = start + span * j,
				y = floorAt(d) + 2.7;
			e.block(0, y * 0.5, d, 0.83, y, 0.95, rail);
			e.block(0, y - 0.36, d, 9, 0.56, 1.34, rail);
			for (const side of [-1, 1]) {
				e.block(side * radius, y - 0.15, d, 0.55, 0.29, 3.54, 0x636c75);
				e.block(side * 4, y + 0.32, d, 0.15, 1.51, 0.17, rail);
				e.block(side * 4, y + 0.98, d, 0.28, 0.19, 0.28, 0xeb5d39, lit);
			}
		}
		const loop = [];
		for (const side of [1, -1]) {
			for (let i = 0; i <= 128; i++)
				loop.push(mount(side === 1 ? start + (i * span) / 32 : end - (i * span) / 32, side));
			for (let j = 1; j < 16; j++) {
				const a = (PI * j) / 16,
					d = side === 1 ? end : start;
				loop.push(
					new T.Vector3(...xyz(e, side * radius * cos(a), floorAt(d) + 2.7, d + side * radius * sin(a))),
				);
			}
		}
		const path = new T.CatmullRomCurve3(loop, true);
		path.arcLengthDivisions = 1200;
		mesh(new T.TubeGeometry(path, 512, 0.058, 5, true), wireMat);
		for (const [d, y] of [
			[start, terminal],
			[end, floorAt(end)],
		]) {
			e.block(0, y - 0.46, d, 10, 0.56, 10, rail);
			e.block(0, y + 3.54, d, 10.5, 0.52, 10.5, wine);
			e.block(0, y + 3.9, d, 10.9, 0.26, 10.9, snow);
			for (const side of [-1, 1]) e.block(side * 4.98, y + 1.44, d, 0.18, 4.28, 9.86, ice, glass);
		}
		const count = 16;
		const parts = [];
		const enamel = new T.MeshStandardMaterial({ color: 0xae3740, roughness: 0.47 });
		const windows = new T.MeshStandardMaterial({ color: 0x305774, metalness: 0.24, roughness: 0.22 });
		function part(w, h, d, x, y, z, material) {
			const batch = new T.InstancedMesh(boxGeo, material, count);
			batch.frustumCulled = false;
			batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
			group.add(batch);
			parts.push({ batch, offset: new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z) });
		}
		const group = new T.Group();
		root.add(group);
		part(2.34, 0.79, 2.45, 0, -2.44, 0, enamel);
		part(2.26, 1.37, 2.38, 0, -1.39, 0, windows);
		part(2.46, 0.18, 2.55, 0, -0.66, 0, wireMat);
		part(0.15, 0.75, 0.15, 0, -0.3, 0, wireMat);
		for (const s of [-1, 1])
			for (const t of [-1, 1]) part(0.079, 1.4, 0.079, s * 1.116, -1.39, t * 1.17, wireMat);
		const frame = new T.Matrix4(),
			matrix = new T.Matrix4();
		return (t) => {
			for (let i = 0; i < count; i++) {
				const u = (i / count + t / 142) % 1;
				const tangent = path.getTangentAt(u);
				frame.makeRotationY(Math.atan2(tangent.x, tangent.z)).setPosition(path.getPointAt(u));
				for (const { batch, offset } of parts) batch.setMatrixAt(i, matrix.multiplyMatrices(frame, offset));
			}
			for (const { batch } of parts) batch.instanceMatrix.needsUpdate = true;
		};
	}
	for (const [i, p] of approach.gallery.entries()) {
		if(streets&&!i)continue;
		lodge(p, i ? 'BAZAR   •   ТОРГОВЫЕ РЯДЫ' : 'ПЕРЕКРЁСТОК', 10.3);
	}
	for (const b of approach.east) {
		const h = 3.52 * b.levels;
		slab(b.outline, h, frost);
		const edges = outline(b.outline);
		for (const e of edges) {
			const { w, block } = e;
			block(w / 2, h / 2, -0.12, w + 0.08, h, 0.31, b.name.length % 2 ? 0xd29370 : linen);
			block(w / 2, h, 0.23, w + 0.51, 0.34, 0.83, rail);
			if (w > 10) pitched(e, w / 2, -2, h, w + 0.76, 5.33, 2.21, rail);
			for (let u = 1.5; u < w - 1; u += 3) {
				block(u, h / 2, 0.19, 0.25, h, 0.34, 0x735042);
				for (let f = 0; f < b.levels; f++)
					block(u - 1.19, 1.96 + 3.52 * f, 0.21, 1.32, 1.95, 0.25, f ? ice : 0xffbb77, f ? glass : lit);
			}
		}
	}
	transport();

	// A court is a route plus furnished edges, not a pad dropped at a free point.
	function dressCourt(yard){
		const designs={
			1825850:['Golden Tulip · проход между корпусами',1.17,8,9,5.95,'avenue'],
			113049877:['Деловой центр · короткий переулок',2.08,13,19,5.1,'laneway'],
			113049937:['Park Inn · тихий двор',2.15,6,11,4.9,'pocket'],
			389834742:['Роза Холл · двор у служебного входа',.40,8,8,4.8,'service'],
			742171309:['Ремесленники · двор у рынка',2.35,9,8,4.8,'market'],
		};
		const [title,a,from,to,w,kind]=designs[yard.building]??['',-yard.angle,5.4,5.4,3.1,'green'];
		if(kind==='green'){
			// An isolated backdrop should stay landscape, not grow a pad with
			// street furniture disconnected from an actual pavement.
			let join=null;
			for(const [id,line] of roadNetwork.entries()){
				const q=roadContact(yard.x,yard.z,id);
				if(q&&(!join||q.d<join.d))join=q;
			}
			if(!join||join.d>22.5||join.d<5.9)return;
			const [x,z]=join.p,blend=(join.d-4.9)/join.d;
			const end=[yard.x+(x-yard.x)*blend,yard.z+(z-yard.z)*blend];
			for(let i=1;i<=9;i++)if(!freeStreetObject(
				yard.x+(end[0]-yard.x)*i/9,yard.z+(end[1]-yard.z)*i/9,.66))return;
			strip([[yard.x,yard.z],end],1.76,.015,paving,7);
		}

		const dx=cos(a),dz=sin(a),e=segment([yard.x,yard.z],[yard.x+dx,yard.z+dz]);
		const walk=kind==='avenue'?3.25:kind==='service'?3.95:2.5;
		const ok=(u,v,r=.36)=>freeStreetObject(...e.at(u,v),r);
		function bounds(v,max,side){
			let t=0;while(t+.5<=max&&ok(side*(t+.5),v,.3))t+=.5;
			return t;
		}
		const limits=(v)=>[-bounds(v,from,-1),bounds(v,to,1)];
		function ribbon(v,width,material,y){
			const e1=limits(v-width/2),e2=limits(v+width/2);
			const start=Math.max(e1[0],e2[0]),end=Math.min(e1[1],e2[1]);
			if(end-start<1)return;
			slab([e.at(start,v-width/2),e.at(end,v-width/2),e.at(end,v+width/2),e.at(start,v+width/2)],y,material);
		}
		const channel=new T.MeshStandardMaterial({color:kind==='service'?0x666970:0x9b8673,roughness:.94});
		const planted=new T.MeshStandardMaterial({color:0xb6aba1,roughness:.96});
		ribbon(0,walk*2,kind==='service'?channel:paving,.013);
		if(title)streetCourts.push({title,x:yard.x,z:yard.z,dx,dz,w,kind});
		if(kind==='avenue'||kind==='laneway'){
			// Narrow links at the ends let the crossing meet existing sidewalks
			// without laying paving across the adjoining car lane.
			for(const sign of [-1,1]){
				const edgeLimit=Math.min(bounds(-walk,sign>0?to:from,sign),bounds(walk,sign>0?to:from,sign));
				const tip=Math.min(bounds(-1.15,sign>0?to:from,sign),bounds(1.15,sign>0?to:from,sign));
				if(tip>edgeLimit+.4)slab([e.at(sign*edgeLimit,-1.15),e.at(sign*tip,-1.15),e.at(sign*tip,1.15),e.at(sign*edgeLimit,1.15)],.013,paving);
			}
		}
		const fixtures=[];
		function putTree(u,v,litFir){
			if(!ok(u,v,.83))return;
			const [x,z]=e.at(u,v);
			const h=litFir?2.35:2.68;
			if(litFir){
				e.block(u,.16,v,1.22,.30,1.24,0x716459);
				e.block(u,.32,v,1.07,.04,1.07,0xc9c7ba);
			}
			tree(x,litFir?.33:0,z,h);
			courtSolid(x,z,litFir?.82:.59);
			if(litFir)for(let i=0;i<29;i++){
				const q=i/29,r=.72*(1-q*.87),a=i*PI*.58;
				put(x+r*cos(a),.59+1.84*q,z+r*sin(a),.038,.038,.038,0xffddb3,0,bauble,holidayLight);holiday.bulbs++;
			}
			fixtures.push([u,v]);
		}
		function lamp(u,v){
			if(ok(u,v,.42)&&fixtures.every(([a,b])=>hypot(a-u,b-v)>1.45)){
				streetLamp(e,u,v);fixtures.push([u,v]);
			}
		}
		function seat(u,v,side){
			if(![u-2,u,u+2].every(k=>ok(k,v,.54))||fixtures.some(([a,b])=>Math.abs(a-u)<2.3&&Math.abs(b-v)<1.0))return;
			const [x,z]=e.at(u,v);
			const bin=[u+1.82,u-1.82].find(k=>ok(k,v,.38)&&fixtures.every(([a,b])=>hypot(a-k,b-v)>1.1));
			if(bin===undefined)return;
			bench(x,z,e.angle+(side>0?PI:0),e.at(bin,v));
			fixtures.push([u,v],[bin,v]);
		}
		if(kind==='avenue'||kind==='laneway'){
			for(const side of [-1,1]){
				ribbon(side*(walk+.83),1.65,planted,.014);
				ribbon(side*(walk+.012),.16,channel,.023);
				for(const u of (kind==='avenue'?[-4.0,4.85]:side>0?[-6.7,8.2]:[-5.4,7.1]))putTree(u,side*(walk+1.24),kind==='avenue');
				seat(side===1?.08:.10,side*(walk+.88),side);
				for(const u of (kind==='avenue'?[-6.00,6.6]:[-3.1,4.8]))lamp(u,side*(walk+1.18));
			}
		}else if(kind==='service'){
			// No benches, planters or show pieces in a loaded vehicle's path.
			ribbon(walk-.24,.065,planted,.018);
			ribbon(-walk+.24,.065,planted,.018);
			lamp(4.4,walk+.82);lamp(-4.4,walk+.82);
		}else{
			const side=kind==='market'?-1:1,v=side*(walk+.95);
			ribbon(side*(walk+.68),1.36,planted,.014);
			for(const u of [-4.2,4.35])putTree(u,v,false);
			lamp(-2.2,v);seat(1.0,v,side);
			if(kind==='market'&&ok(-.2,-v,1.2)){
				e.block(-.2,.42,-v,2.06,.81,.85,0x795647);
				e.block(-.2,.856,-v,2.21,.083,.96,0xa48a67);
				const [x,z]=e.at(-.2,-v);courtSolid(x,z,1.13);
			}
		}
	}

	for(const yard of valleyYards){
		if(streets&&yard.kind==='garden'){dressCourt(yard);continue;}
		const e=axis(yard.x,yard.z,yard.angle), {block}=e, colors=[0xa19a94,0xa99f93,0xb9b0a3];
		const pad=[e.at(-2.65,-2.19),e.at(2.65,-2.19),e.at(2.65,2.19),e.at(-2.65,2.19)];
		if(!streets){slab(pad,-.006,tiles);for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++)block(i*.77,.018,j*.81,.736,.037,.773,colors[(i+j+9)%3]);}
		if(streets&&yard.kind==='service'){
			// Keep the forecourt open, tuck the loading equipment along its back.
			const ground=[[ -2.7,-2.13],[2.7,-2.13],[2.7,2.15],[-2.7,2.15]].map(([u,v])=>e.at(u,v));
			if(ground.every(p=>freeStreetObject(...p,.25)))slab(ground,.018,paving);
			for(const u of [-1.85,-.48,1.58]){
				block(u,.35,-1.19,u===1.58?1.18:1.03,.67,.74,u===1.58?0x657167:0x947756);
				block(u,.734,-1.19,u===1.58?1.24:1.1,.105,.79,u===1.58?0x505850:0x776447);
				courtSolid(...e.at(u,-1.19),.61);
			}
			streetLamp(e,2.31,-1.42);
			continue;
		}
		if(yard.kind==='service'){
			for(const side of [-1,1]){
				block(side*2.26,.91,-1.69,.19,1.82,.26,rail);
				block(side*2.26,1.87,-1.69,.34,.11,.36,snow);
			}
			block(0,.84,-1.74,4.47,1.44,.16,0x6b665f);
			for(let j=-8;j<=8;j++)block(j*.24,.95,-1.63,.034,1.22,.038,0x927c66);
			placard(e,0,1.19,-1.6,2.15,.36,yard.building===389834742?'СЦЕНА · СЛУЖЕБНЫЙ ВХОД':'СЛУЖЕБНЫЙ ДВОР','#45434a');
			for(let i=0;i<3;i++)block(-1.48,.05+i*.09,-.2-i*.32,1.52,.10,.31,colors[i]);
			block(1.38,.36,-.67,1.38,.72,.63,0x586960);
			block(1.38,.77,-.67,1.49,.09,.68,0x7c8275);
		}else{
			bench(...e.at(0,-.8),e.angle);
			for(const side of [-1,1]){
				block(side*1.68,.25,-.91,.84,.51,.82,0x9e806c);
				block(side*1.68,.51,-.91,.89,.08,.87,snow);
				const [tx,,tz]=xyz(e,side*1.68,.56,-.91);
				tree(tx,.56,tz,2.05);
				if(streets)for(let j=0;j<46;j++){
					const u=j/46,a=u*PI*8,r=.65*(1-u*.89);
					put(tx+r*cos(a),.72+1.77*u,tz+r*sin(a),.054,.055,.054,j%9===0?0xfebf77:0xffd6a3,0,bauble,holidayLight);
					holiday.bulbs++;
				}
			}
		}
		streetLamp(e,2.34,1.65);
	}
	for(const stop of busStops){
		const station=streets&&stop.id==='rail', [x,z]=station?[stationPlatform.x,stationPlatform.z]:stop.waiting,e=axis(x,z,station?stationPlatform.angle:0);
		if(streets&&stop.id==='hub'){
            courtSolid(315.56,33.94,.43); // The slim wayfinding plinth is drawn with the new walkway.
        }
        if(station){
            const kerb=[[12,2.23],[6,2.28],[4.63,2.75],[2.47,4.03],[-1.49,7.13],[-3,10.45],[-4.21,13.36]];
			const island=kerb.map(([u,v])=>e.at(u,v));
			slab([...island,e.at(-9,10.9),e.at(-9,-3.23),e.at(12,-3.23)],.047,paving,5);
			for(let i=1;i<island.length;i++){
				const edge=segment(island[i-1],island[i]);
				if(i!==3&&i!==4)edge.block(edge.w/2,.035,0,edge.w+.052,.079,.21,0xafaaa1);
			}
			e.block(0,.036,-1.08,14.5,.105,4.11,0xc8b5a6);
			e.block(.35,.086,1.0,13.3,.17,.24,0xadaba5);
			for(let u=-5;u<=5;u+=.43)e.block(u,.104,.70,.26,.018,.26,0xc7a64d);
			e.block(-5.79,1.24,.10,.084,2.45,.084,rail);
			placard(e,-5.79,2.14,.19,.78,.73,'А','#245382');
			e.block(3.43,1.32,-1.39,.083,2.52,.083,rail);
			travelSign(e,3.43,1.75,-1.29,2.1,.56,'Посадка','РОЗА МОЛЛ','А');
		}
		const surface=streets&&!station?.122:.17;
		e.block(0,surface/2,0,5.1,surface,2.8,0x998f86);
		for(let j=-6;j<=6;j++)e.block(j*.387,surface+.003,0,.38,.006,2.79,j%2?0xaca79f:0xb5b0a8);
		for(const u of [-2.39,-.8,.8,2.39]){
			e.block(u,1.46,-1.14,.102,2.8,.111,rail);
			e.block(u,.275,-1.14,.171,.257,.174,0x465b61);
			courtSolid(...e.at(u,-1.14),.089);
		}
		e.block(0,2.9,-.21,5.24,.18,2.61,rail);
		e.block(0,3.04,-.21,5.3,.105,2.66,snow);
		for(let j=-17;j<=17;j++)e.block(j*.149,2.786,-.21,.099,.081,2.54,0x965e3e);
		for(const u of [-1.59,0,1.59]){
			e.block(u,1.49,-1.12,1.54,2.32,.052,0x9ac5cb,windshield);
			for(const h of [.34,1.38,1.51,2.59])e.block(u,h,-1.08,1.52,.041,.024,0xd3dacb);
		}
		for(const s of [-1,1]){
			e.block(s*2.39,1.47,-.414,.049,2.31,1.35,0x9cc8d8,windshield);
			e.block(s*2.39,1.46,.26,.091,2.76,.097,rail);
			courtSolid(...e.at(s*2.39,.26),.086);
			e.block(s*2.39,1.39,-.42,.077,.069,1.34,0xeee1c3);
		}
		travelSign(e,0,2.701,1.156,3.55,.519,stop.title,station?'РОЗА МОЛЛ  →':'АВТОБУСЫ',station?'А':'Б');
		if(streets){
			for(const u of [-1.46,1.46])e.block(u,2.718,-.1,1.50,.038,.122,0xffdda2,stationAccent);
			const [lx,lz]=e.at(0,.23);
			put(lx,surface+.012,lz,5.1,3.17,1,0xffb363,e.angle,card,lamps,-PI/2);
			if(station){stationTree(e,-5.13,-1.48,2.78);streetLamp(e,5.6,-2.47);}
			stationDashes.shelters++;
		}
		// Back rail has 30 cm clearance from glass even on a rotated platform.
		bench(...e.at(-.34,-.415),e.angle,e.at(1.79,-.38),surface+.006);

	}
	const arrival={train:null,bus:null};
	const coaches=[fleet.spawn(0,true),fleet.spawn(1,true)];
	const movingCars=new Map();
	railStation();
	const trainTick=streets?railway():null;
	winterPark();
	const move = streets ? ()=>{} : cableway();
	return {
		building,
		arrival,spawnRoadCar:(id,parked=false)=>fleet.spawn(id,false,parked),
		update(t, night, seconds,eye,player) {
			fleet.update(night);
			trainTick?.(seconds,eye);
			roadInfo.stationParkingProgress=[];
			for(let j=0;j<stationCarRoutes.length;j++){
				const {curve,draw}=stationCarRoutes[j],u=((seconds+11+j*33)%83)/30;
				roadInfo.stationParkingProgress.push(u<=1?+u.toFixed(3):null);
				if(u>1){draw(undefined,eye);continue;}
				const p=curve.getPointAt(u),d=curve.getTangentAt(u);
				draw({x:p.x,y:p.y,z:p.z,angle:-atan2(d.z,d.x)},eye);
			}
			if(streets){
				garageTick(seconds,eye);trafficTick(seconds,eye);
				for(const k of marketKiosks){
					if(!player){k.open*=.83;k.hinge.rotation.y=-k.open*1.52;continue}
					const x=player.x-k.x,z=player.z-k.z,u=x*cos(k.a)-z*sin(k.a),v=x*sin(k.a)+z*cos(k.a);
					k.open+=(Number(hypot(u-k.door,v+1.66)<1.60)-k.open)*.23;
					k.hinge.rotation.y=-k.open*1.52;
				}
			}
			for(let dir=0;dir<2;dir++){
				const bus=null;
                if(arrival.bus&&!dir){coaches[dir](arrival.bus,eye);continue}
                if(arrival.bus&&bus&&hypot(arrival.bus.x-bus.x,arrival.bus.z-bus.z)<22){coaches[dir](undefined,eye);continue}
				coaches[dir](bus&&streets?{...bus,...auditedRoadOffset(bus.x,bus.z)}:bus,eye);
			}
			for(const car of []){
 if(assigned.includes(car.id))continue;
				if(!movingCars.has(car.id))movingCars.set(car.id,fleet.spawn(car.id,false));
				movingCars.get(car.id)(car.fade>.14?(streets?{...car,...auditedRoadOffset(car.x,car.z,car.id<6?12:4)}:car):undefined,eye);
			}
			lamps.opacity = night ? 0.54 : 0.02;
			if(streets){
				stationAccent.color.setScalar(night?2.02:.58);
				stationWindows.visible=night;
				stationWindows.color.setScalar(night?1.42:.36);
				roadInfo.railLights={...stationDashes,night};
			}
			move(t);
		},
	};
}

// Local metres. +X faces the road, +Y up. Each model has three shared
// indexed meshes, so a row of parked cars costs three draws per body style.
function vehicleFleet(put, shadow, painted,root) {
 const finishes = [
  new T.MeshPhongMaterial({vertexColors:true, shininess:52, specular:0x73787e}),
  new T.MeshPhongMaterial({vertexColors:true, shininess:24, specular:0x353841}),
  new T.MeshPhongMaterial({vertexColors:true, shininess:53, specular:0x414d5b}),
 ];
 // A horizon reflection in world space stays in place as the camera orbits.
 const light = {value:1};
 for (const index of [0,2]) {
  const mat=finishes[index];
  mat.customProgramCacheKey=()=> 'valley-coat-'+index;
  mat.onBeforeCompile=shader=>{
   shader.uniforms.skyGain=light;
   shader.fragmentShader='uniform float skyGain;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 ray = transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition), normal),viewMatrix);
    float y = ray.y + .09*sin(ray.x*9.)+.045*sin(ray.z*21.);
    vec3 sky = mix(vec3(.047,.073,.102), vec3(.53,.68,.87),smoothstep(.065,.26,y));
    sky = mix(sky,vec3(.12,.25,.44),smoothstep(.23,.86,y));
    sky += vec3(.074,.088,.113)*smoothstep(-.45,.055,y);
    float rim = pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
    outgoingLight += sky * skyGain * (${index===2?'.235':'.063'} + rim*.35);
    #include <opaque_fragment>`);
  };
 }
 const palette=[0xc63629,0xced8e0,0x254465,0xf5f1e5,0x495361,0x26726b,0x242938,0xaa8565,0x792e44];
 const fleet=new Map(),rollingFleet=new Map();
 // length, width, sill, roof, rear and front glass baselines and roof ends
 const styles=[
  [4.66,1.86,.96,1.44,-1.91,1.21,-.99,.42],
  [4.49,1.94,1.06,1.71,-2.08,1.26,-1.63,.51],
  [4.06,1.79,.97,1.51,-1.92,1.13,-1.39,.36],
  [4.78,1.89,1.01,1.53,-2.24,1.24,-1.82,.44],
  [11.64,2.51,1.51,3.29,-5.7,5.7,-5.6,5.6],
 ];
 const ink=0x171e28, rubber=0x22232a, chrome=0xd9e1ea, alloy=0x96a2ac, red=0xdc1821, pearl=0xfaf7ee;
 const sides=[-1,1];
 function build(style,rolling=false){
  const [length,width,belt,roof,rear,front,backTop,frontTop]=styles[style],
   bus=style===4, high=style===1, half=length*.5, b=width*.5,
   axle=bus?3.28:half*.602, r=bus?.51:high?.368:.33, arch=r+.062;
  const layers=finishes.map(()=>({p:[],c:[],i:[]}));
  // Negative colours select tinted paint and glazing. Other colours are fixed trim.
  const body=-1, windowTint=-2;
  function grid(tone,cols,rows,pos,reverse=false){
   const {p,c,i}=layers[tone===body?0:tone===windowTint?2:1];
   const color=new T.Color(tone===body?0xffffff:tone===windowTint?0x223849:tone);
   for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
    const a=p.length/3;
    p.push(...pos(k/cols,j/rows,k,j));
    c.push(color.r,color.g,color.b);
    if(k&&j){
     const d=a-cols-1;
     if(reverse)i.push(d-1,a,d,d-1,a-1,a);
     else i.push(d-1,d,a,d-1,a,a-1);
    }
   }
  }
  function piece(tone,geo,x,y,z,rz=0,ry=0){
   const {p,c,i}=layers[tone===body?0:tone===windowTint?2:1],base=p.length/3;
   const color=new T.Color(tone===body?0xffffff:tone===windowTint?0x223849:tone);
   geo.rotateZ(rz).rotateY(ry).translate(x,y,z);
   p.push(...geo.attributes.position.array);
   for(let k=0;k<geo.attributes.position.count;k++)c.push(color.r,color.g,color.b);
   if(geo.index)for(const k of geo.index.array)i.push(k+base);
   else for(let k=0;k<geo.attributes.position.count;k++)i.push(k+base);
  }
  function bar(tone,x,y,z,l,h,w,rz=0,ry=0){
   piece(tone,new T.BoxGeometry(l,h,w),x,y,z,rz,ry);
  }
  function pod(tone,x,y,z,l,h,w,rad){
   piece(tone,new RoundedBoxGeometry(l,h,w,1,rad),x,y,z);
  }
  function disc(tone,x,y,z,radius,depth,n=20){
   piece(tone,new T.CylinderGeometry(radius,radius,depth,n).rotateX(PI/2),x,y,z);
  }
  // Sections are dense around the arches and the rounded ends only.
  const xs=[];
  const corner=bus?.32:.26;
  for(const s of sides){
   for(let k=0;k<=5;k++)xs.push(s*(half-corner+corner*sin(k*PI/10)));
   for(let k=0;k<=16;k++)xs.push(s*axle-arch*cos(k*PI/16));
   xs.push(s*axle-arch-.012,s*axle+arch+.012);
  }
  xs.push(0);
  xs.sort((a,b)=>a-b);
  const ease=t=>Math.sqrt(Math.max(0,1-t*t));
  const edge=x=>Math.max(0,(Math.abs(x)-half+corner)/corner);
  const wide=x=>b-corner*(1-ease(edge(x)));
  const height=x=>bus?belt:belt-.052*edge(x)**2-(x>front?.092*((x-front)/(half-front))**1.55:0);
  const low=x=>{
   const q=Math.abs(Math.abs(x)-axle)/arch;
   return q>1.00001?(bus?.24:high?.214:.159):r+arch*ease(q);
  };
  for(const s of sides){
   grid(bus?pearl:body,xs.length-1,6,(u,v,k,j)=>{
    const x=xs[k],z=wide(x),top=height(x),base=low(x);
    const f=[0,.085,.42,.73,.88,.97,1][j];
    return [x,base+f*(top-base),s*(z+[-.045,-.012,-.019,.002,.006,-.013,-.057][j])];
   },s<0);
   // Rounded shoulder, bonnet and deck. The wheel wells are open to the tyres.
   grid(body,xs.length-1,3,(u,v,k)=>{
    const x=xs[k];return [x,height(x)+.037*(2*v-v*v),s*(wide(x)-.057)*(1-v)];
   },s<0);
   bar(ink,0,bus?.26:.175,s*(b-.034),2*(axle-arch),bus?.115:.087,.07);
   for(const t of sides){
    const x=t*axle;
    grid(high||bus?ink:body,20,3,(u,v,k,j)=>{
     const a=PI*(1-u),radius=arch+[.031,.014,0,-.01][j];
     return [x+radius*cos(a),r+radius*sin(a),s*(b+[.002,.015,.011,-.101][j])];
    },s<0);
    disc(ink,x,r,s*(b-.163),arch,.06);
    if(rolling)continue;
    const z=b-.115;
    // Rounded tread and sidewall, recessed rim and machined spokes.
    grid(rubber,24,5,(u,v,k,j)=>{
     const a=2*PI*u,q=r*[.72,.96,1,1,.93,.58][j];
     return [x+q*cos(a),r+q*sin(a),s*(z+[-.142,-.112,-.072,.061,.095,.112][j])];
    },s<0);
    disc(alloy,x,r,s*(z+.094),r*.635,.04);
    disc(ink,x,r,s*(z+.114),r*.536,.014);
    for(let n=0;n<(bus?10:6);n++){
     const a=n*2*PI/(bus?10:6);
     bar(chrome,x+r*.33*cos(a),r+r*.33*sin(a),s*(z+.124),r*.47,r*.12,.021,a+.13);
    }
    disc(alloy,x,r,s*(z+.128),r*(bus?.31:.19),.039,14);
    disc(ink,x,r,s*(z+.154),r*.094,.014,10);
   }
   const end=s*half;
   grid(bus?pearl:body,8,6,(u,v,k,j)=>{
    const q=wide(end)+[-.045,-.012,-.019,.002,.006,-.013,-.057][j];
    return [end,low(end)+(height(end)-low(end))*[0,.085,.42,.73,.88,.97,1][j],q*(2*u-1)];
   },s>0);
   bar(ink,end+s*.009,bus?.375:.316,0,.03,bus?.21:.142,2*(b-corner-.04));
   bar(pearl,end+s*.042,bus?.46:.484,0,.035,.112,.496);
   for(let h=-3;h<=3;h++)bar(ink,end+s*.063,bus?.46:.484,h*.053,.008,.06,h%2?.028:.037);
   if(s===-1){
    bar(alloy,end-.027,bus?1.027:.634,0,.046,.033,bus?1.67:.767);
    piece(chrome,new T.CylinderGeometry(.047,.047,.025,14).rotateZ(PI/2),end-.017,bus?1.096:.71,0);
   }
   for(const t of sides){
    pod(ink,end+s*.016,bus?.477:.348,t*(b-.387),.066,bus?.14:.111,bus?.362:.22,.031);
    bar(s>0?pearl:red,end+s*.052,bus?.479:.351,t*(b-.387),.009,.036,bus?.247:.13);
   }
   for(const t of sides){
    const y=bus?.78:height(end)-.156;
    // Lamps sweep around the corners onto the wings.
    for(const [color,offset,thick] of [[ink,0,.169],[s>0?chrome:red,.006,.13],[s>0?pearl:0xff6b51,.012,.036]]){
     grid(color,16,1,(u,v)=>{
      const a=PI*.5*T.MathUtils.clamp((u-.25)*2,0,1),back=Math.max(0,u-.75)*(bus?.64:.83);
      return [s*(half-corner+(corner+.02+offset)*cos(a)-back),y+(bus?.031:.092)*u+thick*(v-.5)*(1-.38*u),
       t*(b-corner+(corner+.02+offset)*sin(a)-(bus?.19:.25)*Math.max(0,1-u*4))];
     },s===t);
    }
   }
  }
  bar(ink,half+.009,bus?.831:.678,0,.036,bus?.376:.171,bus?1.52:.825);
  for(let j=0;j<3;j++)bar(alloy,half+.032,(bus?.71:.619)+j*(bus?.109:.052),0,.013,.014,bus?1.49:.792);
  piece(chrome,new T.CylinderGeometry(.052,.052,.02,14).rotateZ(PI/2),half+.05,bus?.83:.678,0);

  if(!bus){
   const mix=(a,b,t)=>a+(b-a)*t;
   // The pillars, glazing and rubber seals follow the same curved cabin.
   function edgePoint(s,u,v){
    const a=mix(rear,backTop,v),d=mix(front,frontTop,v);
    const x=mix(a,d,u);
    return [x,belt+.017+(roof-belt-.082)*v+.025*sin(u*PI)*v,
     s*(b-.044-.156*v-.036*v*v+.019*sin(PI*u)-.039*(2*u-1)**4)];
   }
   for(const s of sides){
    for(const [v0,v1,tone] of [[0,.037,chrome],[.037,.081,ink],[.081,.925,windowTint],[.925,.974,ink],[.974,1,body]]){
     grid(tone,14,3,(u,v)=>edgePoint(s,u,mix(v0,v1,v)),s<0);
    }
    const divider=style===0?.492:.515;
    for(const [a,d,tone] of [[0,style===0?.144:.099,body],[style===0?.143:.098,style===0?.157:.112,ink],
      [divider-.026,divider+.029,ink],[.929,.947,ink],[.947,1,body],...(style===0?[]:[[.221,.24,ink]])]){
     grid(tone,3,4,(u,v)=>{
      const p=edgePoint(s,mix(a,d,u),v);
      p[2]+=s*.008;return p;
     },s<0);
    }
    const endX=s===1?front:rear,topX=s===1?frontTop:backTop;
    for(const [v0,v1,tone] of [[0,.073,ink],[.073,.944,windowTint],[.944,1,body]]){
     grid(tone,12,5,(u,v)=>{
      const f=mix(v0,v1,v),q=2*u-1,crown=1-q*q;
      const [,y,z]=edgePoint(1,s===1?1:0,f);
      return [mix(endX,topX,f)+s*crown*.078*sin(f*PI),y+.066*f*crown,z*q];
     },s>0);
    }
    // Painted shoulder below the belt line and the door cuts.
    grid(body,16,1,(u,v)=>{
     const [x,y,z]=edgePoint(s,u,0);
     return [x,v?y:height(x)-.028,v?z:s*(wide(x)-.014)];
    },s<0);
    for(const x of [(rear+front)*.5,rear*.54,front*.88]){
     const base=Math.max(low(x),.226);
     grid(0x343539,1,4,(u,v,k,j)=>[x+.011*u,base+(belt-base)*v,s*(b+[-.005,-.01,-.007,.009,-.006][j])],s<0);
    }
    for(const x of [rear*.53+.134,.056])pod(alloy,x,belt-.125,s*(b+.011),.174,.033,.041,.016);
    bar(ink,front-.26,belt+.093,s*(b+.009),.09,.055,.221);
    pod(body,front-.266,belt+.147,s*(b+.117),.168,.113,.215,.054);
    bar(alloy,front-.35,belt+.148,s*(b+.127),.018,.06,.131);
    if(style===1||style===3){
     for(const x of [backTop+.24,frontTop-.235])bar(ink,x,roof+.017,s*(b-.35),.17,.096,.062);
     pod(alloy,(backTop+frontTop)*.5,roof+.072,s*(b-.35),frontTop-backTop-.235,.052,.061,.025);
    }
   }
   grid(body,12,10,(u,v)=>{
    const [x,y,z]=edgePoint(1,u,1),q=1-2*v;
    return [x,y+.066*(1-q*q),q*z];
   });
   if(style!==0)pod(body,backTop-.043,roof-.049,0,.19,.07,2*(b-.264),.033);
   bar(red,backTop-.061,roof-.112,0,.052,.033,.4);
  } else {
   // Intercity coach. Rounded corners continue up into the panoramic glass.
   function coachBand(tone,y0,y1,inset=0){
    for(const s of sides){
     grid(tone,xs.length-1,1,(u,v,k)=>[xs[k]+Math.sign(xs[k])*inset*edge(xs[k]),y0+v*(y1-y0),s*(wide(xs[k])+inset)],s<0);
     bar(tone,s*(half-.015+inset),(y0+y1)*.5,0,.033,y1-y0,2*(b-corner));
    }
   }
   coachBand(ink,belt-.07,roof-.2);
   coachBand(windowTint,belt+.04,roof-.405,.013);
   coachBand(body,roof-.26,roof-.12,.004);
   pod(pearl,0,roof-.123,0,length-.018,.294,width-.012,.144);
   pod(alloy,-.74,roof+.109,0,3.74,.257,1.78,.114);
   for(const x of [-1.71,.21]){
    piece(ink,new T.CylinderGeometry(.59,.59,.048,24),x,roof+.234,0);
    for(let i=-3;i<=3;i++)bar(alloy,x,roof+.268,i*.135,2*Math.sqrt(.336-i*i*.0182),.029,.048);
   }
   for(const x of [-4.31,3.54])pod(chrome,x,roof+.065,0,1.32,.11,.95,.046);
   for(const s of sides){
    // One continuous tinted ribbon with vertical frames and underfloor luggage hatches.
    for(let i=-4;i<=4;i++)bar(ink,1.19*i,2.22,s*(b+.018),.066,1.48,.022);
    for(let j=-2;j<=2;j++){
     bar(alloy,j*1.16,.833,s*b,.016,.869,.018);
     if(j<2)bar(ink,j*1.16+.58,1.16,s*b,.137,.048,.03);
    }
    bar(body,0,1.372,s*(b+.011),length-.522,.188,.031);
    bar(body,0,.434,s*b,2*(axle-arch-.018),.074,.024);
    for(const t of sides){
     const span=half-corner-axle-arch;
     bar(body,t*(axle+arch+span/2),.434,s*b,span,.074,.024);
    }
    // Tapered graphics above the arches leave the service doors clear.
    grid(body,26,1,(u,v)=>[-5.37+6.19*u,1.257-.44*(1-u)**2+.31*v*(1-u),s*(b+.02)],s<0);
    for(let k=0;k<7;k++)bar(ink,-4.735,.656+.072*k,s*b,1.174,.035,.025);
    bar(ink,5.443,2.801,s*(b+.184),.079,.063,.471);
    pod(ink,5.458,2.563,s*(b+.37),.177,.428,.172,.081);
    bar(alloy,5.362,2.561,s*(b+.37),.031,.32,.122);
    bar(red,-half-.028,1.203,s*.934,.043,.53,.111);
   }
   for(const x of [5.057,-1.49]){
    bar(ink,x,1.613,b+.021,1.08,2.571,.044);
    for(const t of sides){
     bar(0x314754,x+t*.245,1.753,b+.046,.434,2.174,.02);
     bar(alloy,x+t*.245,1.318,b+.062,.434,.031,.013);
    }
   }
   bar(ink,half+.018,1.37,0,.05,.382,1.945);
   // Cambered screen, rubber seal and twin wipers.
   grid(windowTint,18,8,(u,v)=>{
    const q=2*u-1;
    return [half+.022+.112*(1-q*q)*Math.sin(.42+2.42*v),1.29+1.27*v,q*.98];
   },true);
   for (const t of sides){
    bar(ink,half+.107,1.416,t*.472,.029,.03,.773,0,-.066*t);
    bar(ink,half+.088,1.315,t*.69,.04,.208,.04);
    bar(chrome,half+.028,1.096,t*.542,.021,.028,.78);
   }
   bar(ink,half+.026,2.727,0,.07,.309,1.95);
   bar(alloy,-half-.014,1.184,0,.034,.273,1.592);
   for(let i=0;i<4;i++)bar(ink,-half-.039,1.077+i*.07,0,.02,.031,1.539);
  }
  return layers.map(({p,c,i})=>{
   const g=new T.BufferGeometry();
   g.setIndex(i);
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(c,3));
   g.computeVertexNormals();
   return g;
  });
 }
 // Keep displays in the same visibility cell and tier as the coach.
 const busGlass=painted(384,384,c=>{
  const sky=c.createLinearGradient(0,0,0,384);
  sky.addColorStop(0,'#24333d');sky.addColorStop(.5,'#526676');sky.addColorStop(1,'#182c37');
  c.fillStyle=sky;c.fillRect(0,0,384,384);
  c.fillStyle='#b1a68c';c.fillRect(0,30,384,6);
  c.fillStyle='#c09258';c.fillRect(307,54,8,330);c.fillRect(0,67,384,6);
  c.strokeStyle='#bfab82';c.lineWidth=5;
  for(const x of [54,194]){
   c.beginPath();c.moveTo(x,70);c.lineTo(x-19,116);c.lineTo(x+19,116);c.closePath();c.stroke();
   c.fillStyle='#1a2c39';c.beginPath();c.roundRect(x-23,223,119,200,28);c.fill();
   c.fillStyle='#344858';c.beginPath();c.roundRect(x-13,239,99,63,13);c.fill();
  }
  c.fillStyle='#afd1ed1a';
  for(const x of [166,201]){
   c.beginPath();c.moveTo(x,0);c.lineTo(x+25,0);c.lineTo(x-118,384);c.lineTo(x-143,384);c.fill();
  }
 });
 const busPane=new T.MeshBasicMaterial({map:busGlass});
 const underBus=new T.MeshBasicMaterial({map:painted(128,64,c=>{
  c.scale(2,1);const g=c.createRadialGradient(32,32,10,32,32,32);
  g.addColorStop(0,'#000000ca');g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(0,0,64,64);
 }),depthWrite:false,transparent:true,color:0x101420});
 const destination = new T.PlaneGeometry(1.61,.257).rotateY(PI/2).translate(5.893,2.73,0);
 const boards = ['РОЗА  •  СОЧИ','РОЗА  •  ВОКЗАЛ','РОЗА МОЛЛ'].map(title=>{
  const map = painted(384,64,ctx=>{
   ctx.fillStyle='#121820';
   ctx.fillRect(0,0,384,64);
   ctx.fillStyle='#ffb948';
   ctx.font='bold 39px Arial';
   ctx.textAlign='center';
   ctx.fillText(title,192,47,369);
  });
  return new T.MeshBasicMaterial({map});
 });
 function place(e,u,v,j,bus=false,y=0,covered=false){
  const [x,z]=e.at(u,v);
  const key=Math.abs(Math.round(x*31+z*17)+j);
  const style=bus?4:key%4;
  if(!fleet.has(style))fleet.set(style,build(style));
  const [w,d]=styles[style];
  if(!covered){shadow(x,z,w*1.56,d*1.94,e.angle);shadow(x,z,w*1.32,d*1.48,e.angle);}
  if(bus)put(x,0,z,1,1,1,0xffffff,e.angle,destination,boards[j%2]);
  const coat=bus?[0xc03741,0x0e6978,0x3b548b][j%3]:palette[(key+3*j)%palette.length];
  for(const [k,g] of fleet.get(style).entries())put(x,y,z,1,1,1,k?0xffffff:coat,e.angle,g,finishes[k],0,0,covered);
 }
 const simple=new T.BoxGeometry();
 const shade=new T.MeshPhongMaterial({color:0x263746,shininess:26});
 const rubberLive=new T.MeshStandardMaterial({color:0x222329,roughness:.96});
 const rimLive=new T.MeshStandardMaterial({color:0xa9b1bd,roughness:.39,metalness:.57});
 const wellLive=new T.MeshStandardMaterial({color:0x292e34,roughness:.61});
 const wheelStyles=new Map();
 function rollingWheel(r,side){
  if(!wheelStyles.has(r)){
   wheelStyles.set(r,{
    tire:new T.TorusGeometry(r*.793,r*.207,9,24),
    rim:new T.CylinderGeometry(r*.630,r*.630,.253,24).rotateX(PI/2),
    inset:new T.CylinderGeometry(r*.518,r*.518,.259,20).rotateX(PI/2),
    hub:new T.CylinderGeometry(r*.194,r*.194,.04,12).rotateX(PI/2),
    spoke:new T.BoxGeometry(r*.412,r*.108,.025),
   });
  }
  const g=wheelStyles.get(r),spin=new T.Group();
  for(const [geo,material,z] of [[g.tire,rubberLive,0],[g.rim,rimLive,0],[g.inset,wellLive,0],[g.hub,rimLive,side*.137]]){
   const o=new T.Mesh(geo,material);o.position.z=z;spin.add(o);
  }
  const spokes=new T.InstancedMesh(g.spoke,rimLive,6),m=new T.Object3D();
  for(let i=0;i<6;i++){
   const q=i*PI/3;m.position.set(r*.333*cos(q),r*.333*sin(q),side*.139);m.rotation.z=q+.13;
   m.updateMatrix();spokes.setMatrixAt(i,m.matrix);
  }
  spin.add(spokes);
  return spin;
 }
 function spawn(key,bus,parked=false){
  const style=bus?4:key%4, [w,d,belt,height]=styles[style];
  if(!rollingFleet.has(style))rollingFleet.set(style,build(style,!bus));
  const coat=bus?[0x0e6978,0x3b548b][key%2]:palette[key%palette.length];
  const material=finishes[0].clone();
  material.onBeforeCompile=finishes[0].onBeforeCompile;
  material.customProgramCacheKey=finishes[0].customProgramCacheKey;
  material.color.setHex(coat);
  const high=new T.Group(), low=new T.Group(), node=new T.Group();
  node.name=bus?'Valley bus '+key:'Valley car '+key;
  for(const [i,g] of rollingFleet.get(style).entries()){
   const detail=new T.Mesh(g,i?finishes[i]:material);
   detail.receiveShadow=true;
   high.add(detail);
  }
  const brakes=[],indicator=[],wheels=[];
  if(!bus)for(const side of [-1,1])for(const end of [-1,1]){
   const r=style===1?.368:.33;
   const steer=new T.Group(),wheel=rollingWheel(r,side);
   steer.position.set(end*w*.301,r,side*(d*.5-.115));steer.add(wheel);high.add(steer);
   wheels.push({wheel,steer,r,front:end===1});
  }
  if(parked){
   const bins=new Map(),tmp=new T.Matrix4()
   for(const {steer} of wheels){
    steer.updateMatrixWorld(true)
    steer.traverse(m=>{
     if(!m.isMesh)return
     if(!bins.has(m.geometry))bins.set(m.geometry,{mat:m.material,transforms:[]})
     const {transforms}=bins.get(m.geometry)
     if(m.isInstancedMesh){
      for(let i=0;i<m.count;i++){
       m.getMatrixAt(i,tmp);transforms.push(tmp.clone().premultiply(m.matrixWorld))
      }
     }else transforms.push(m.matrixWorld.clone())
    })
    high.remove(steer)
   }
   wheels.length=0
   for(const [geo,{mat,transforms}] of bins){
    const batch=new T.InstancedMesh(geo,mat,transforms.length)
    transforms.forEach((m,i)=>batch.setMatrixAt(i,m));high.add(batch)
   }
  }
  let last=null,rot=0;
  const panels=[],display=bus?new T.Mesh(destination,boards[1]):null;
  let sideSign;
  if(bus){
   high.add(display);
   const windows=new T.InstancedMesh(new T.PlaneGeometry(),busPane,7);
   for(const [i,[x,width]] of [[-5.08,.51],[-4.16,1.09],[-2.91,1.18],[-.49,.85],[.595,1.11],[1.78,1.10],[3.48,1.98]].entries()){
    windows.setMatrixAt(i,new T.Matrix4().makeScale(width,1.26,1).setPosition(x,2.206,1.282));
   }
   high.add(windows);
   const shadow=new T.Mesh(new T.PlaneGeometry(14.9,4.58),underBus);
   shadow.rotation.x=-PI/2;shadow.position.y=.029;high.add(shadow);
   sideSign=new T.Mesh(new T.PlaneGeometry(1.94,.325),boards[2]);
   sideSign.position.set(2.73,2.59,1.33);high.add(sideSign);
   for(const u of [-1.49,5.057]){
    const recess=new T.Mesh(simple,new T.MeshStandardMaterial({color:0x0b1017}));
    recess.position.set(u,1.53,1.345);recess.scale.set(1.14,2.52,.032);high.add(recess);
    for(const side of [-1,1]){
     const leaf=new T.Group();
     for(const [y,width,height,tint] of [[1.53,.554,2.49,0x131d24],[1.72,.46,1.99,0x334c58],[1.25,.46,.045,0xc5c9c9]]){
      const m=new T.Mesh(simple,new T.MeshStandardMaterial({color:tint}));
      m.position.set(0,y,height>2?1.39:height>1?1.42:1.45);m.scale.set(width,height,.031);leaf.add(m)
     }
     panels.push({leaf,u,side});high.add(leaf);
    }
   }
  }
  else for(const side of [-1,1]){
   const lamp=new T.Mesh(simple,new T.MeshBasicMaterial({color:0xff4737}));
   lamp.position.set(-w*.5+.044,belt-.166,side*(d*.5-.235));lamp.scale.set(.043,.068,.196);lamp.visible=false;
   high.add(lamp);brakes.push(lamp);
   const wink=new T.Mesh(simple,new T.MeshBasicMaterial({color:0xffb741}));
   wink.position.set(-w*.5+.051,belt-.237,side*(d*.5-.208));wink.scale.set(.039,.036,.17);wink.visible=false;
   high.add(wink);indicator.push(wink);
  }
  for(const [m,y,l,h,k] of [[material,belt*.64,w,belt*.92,d],[shade,(height+belt)/2,w*(bus?.96:.60),height-belt,d*.88]]){
   const part=new T.Mesh(simple,m===material?new T.MeshPhongMaterial({color:coat,shininess:28}):m);
   part.position.y=y;part.scale.set(l,h,k);low.add(part);
  }
  node.add(high,low);root.add(node);
  return (s,eye)=>{
   const range=eye&&s?hypot(s.x-eye.x,s.z-eye.z,eye.y-(s.y??0)):Infinity;
   node.visible=Boolean(s&&range<(parked&&window.ride.economy?232:740));
   if(!node.visible){last=null;return;}
   const distance=last?hypot(s.x-last[0],s.z-last[1]):0;
   if(distance<5)rot-=distance/(style===1?.368:.33);
   last=[s.x,s.z];
   for(const {wheel,steer,front} of wheels){
    wheel.rotation.z=rot;steer.rotation.y=front?-.23*(s.turn??0):0;
   }
   node.position.set(s.x,s.y??.012,s.z);
   node.rotation.set(s.roll??0,s.angle,s.pitch??0,"YZX");
   if(bus){
    display.material=boards[s.local?2:1];sideSign.visible=!!s.local;
    for(const {leaf,u,side} of panels)leaf.position.x=u+side*(.28+(s.door===u?s.open*.58:0));
   }
   high.visible=range<(bus?83:parked&&window.ride.economy?36:54);
   for(const lamp of brakes){lamp.visible=Boolean(s.brake||s.headlights);lamp.material.color.setHex(s.brake?0xff4737:0x8e1512)}
   if(s.headlights&&!node.userData.head){
    node.userData.head=new T.Group()
    for(const k of [-1,1]){
     const lamp=new T.Mesh(simple,new T.MeshBasicMaterial({color:0xffefcf}))
     lamp.scale.set(.08,.14,.29);lamp.position.set(w*.5-.035,belt-.19,k*(d*.5-.26));node.userData.head.add(lamp)
    }
    node.add(node.userData.head)
   }
   if(node.userData.head)node.userData.head.visible=!!s.headlights
   for(const [i,lamp] of indicator.entries())lamp.visible=Boolean(s.pulse&&s.turn===(i?1:-1));
   low.visible=!high.visible;
  };
 }
 return {place,spawn,update(night){light.value=night?.14:1;}};
}
