import { vehiclePacket } from "./winter-state.js?v=5.1";
import * as T from "/plateau-drive/three/build/three.module.js";
import * as road from "./highway-model.js?v=5.1";
import {
	assigned,
	offset,
	MountainTrips,
	zones,
	stranded,
} from "./road-control.js?v=5.1";
import { equipment, abandoned } from "./road-art.js?v=5.1";

const { abs, cos, sin, PI } = Math;
function pose(a, night) {
	const { dir, s } = a,
		t = (a.arc ?? 0) * PI;
	const p = road.at(s + dir * 1.78 * sin(t));
	const d = offset(s, dir) * cos(t);
	const [x, y, z] = road.position(p, d, 0.019);
	return {
		x,
		y,
		z,
		angle: -road.lane(s, dir).heading + t,
		pitch: Math.atan(p[6]) * dir,
		roll: -p[7] * dir,
		brake: a.brake,
		headlights: night,
		turn: Math.max(-1, Math.min(1, p[5] * 10)),
	};
}
function detector(b) {
	if (!b) return null;
	const q = road.nearest(b.x, b.z, b.y);
	if (!q || abs(q.p[2] - b.y) > 3 || abs(q.d) > 5.8) return null;
	const along = cos(b.a - q.p[4]);
	return {
		s: q.p[0],
		dir: along >= 0 ? 1 : -1,
		speed: Math.hypot(b.u, b.v),
		d: q.d,
		length: b.c.base + 2.18,
		away: b.u < -0.3 || abs(along) < 0.42,
	};
}
export function roadworks(root){const lamp=new T.PointLight(0xd4e7ff,0,17,1.68);root.add(lamp);const plots=zones.map(o=>{const g=new T.Group();root.add(g);const update=equipment(g,o,lamp);return {g,o,update,center:new T.Vector3(...road.position(road.at(o.s)))}});return {register(){},
   maps(){
    // Source images remain available for a context restore. Upload costly
    // construction textures as we approach, then release their GPU copies.
    const images=new Map()
    for(const p of plots)p.g.traverse(o=>{
     if(!o.material)return
     for(const t of Object.values(o.material)){
      if(!t?.isTexture||!t.image?.width||t.isRenderTargetTexture)continue
      if(!images.has(t))images.set(t,{t,centers:[],live:false})
      const entry=images.get(t);entry.live||=p.g.visible
      if(!entry.centers.includes(p.center))entry.centers.push(p.center)
     }
    })
    const entries=[...images.values()]
    return (eye,r)=>{
     let budget=2
     for(const e of entries){
      let d=Infinity
      for(const c of e.centers)d=Math.min(d,eye.distanceToSquared(c))
      if(!e.live&&d<840**2){r.initTexture(e.t);e.live=true}
      else if(e.live&&d>1080**2){e.t.dispose();e.live=false}
      else continue
      if(!--budget)break
     }
    }
   },async prepare(){await Promise.all(plots.map(p=>p.update.ready));return plots.map(p=>p.g)},tick(eye,night){lamp.intensity=0;for(const p of plots){const d=p.center.distanceTo(eye);p.g.visible=d<(window.ride.economy?345:488);if(p.g.visible)p.update({dir:1,phase:"GREEN"},night,d)}}}}