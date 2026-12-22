import * as T from 'three'
import {coachPose} from './arrival.js?v=5.1'
import {quickCatalog,marketSite} from './valley-rooms.js?v=5.1'
import {drawAd} from './ad-art.js?v=5.1'
const motor=[
 {id:'ad-road-pass',title:'Трасса · City Pass',d:555,near:19,face:'pass'},
 {id:'ad-road-fries',title:'Трасса · McDonald’s',d:968,near:15,face:'fries',rear:'grocery',reverseTitle:'Трасса · «Перекрёсток»'},
].map(p=>{
 const q=coachPose(p.d),[x,z]=q.local(0,-p.near),a=coachPose(p.d-33),b=coachPose(p.d+33)
 return {...p,x,z,y:4.62,angle:Math.atan2(a.x-x,a.z-z),reverse:Math.atan2(b.x-x,b.z-z)}
})
const at=(d,u,v)=>[d.x+Math.cos(d.a)*u+Math.sin(d.a)*v,d.z-Math.sin(d.a)*u+Math.cos(d.a)*v]
function food(id,ad,name){
 const d=quickCatalog.find(q=>q.id===id)
 const [x,z]=at(d,4.4,6.16)
 return {id:'ad-'+id,title:name,kind:'window',art:ad,x,z,y:1.73,angle:d.a,w:1.42,h:2.08,loop:ad==='fries'?8:6.8,range:23}
}
const [mx,mz]=at(marketSite,-15.8,marketSite.d+.62)
const town=[
 {id:'ad-pass',title:'Роза Молл · City Pass',kind:'pillar',art:'pass',x:318.1,z:35.95,y:1.48,angle:2.08,w:.85,h:1.47,loop:6,range:23},
 food('mcd-city','fries','McDonald’s · витрина'),
 food('kfc-city','table','KFC · витрина'),
 {id:'ad-market',title:'Лаванда · «Перекрёсток»',kind:'wall',art:'grocery',x:mx,z:mz,y:1.68,angle:marketSite.a,w:.96,h:1.62},
 {id:'ad-agenda',title:'Площадь · афиша города',kind:'pillar',art:'agenda',x:20.0,z:12.1,y:1.43,angle:-1.52,w:.92,h:1.52},
]
const sightClear=(p,x,z,a)=>{
 const dx=x-p.x,dz=z-p.z,ux=Math.sin(a),uz=Math.cos(a),u=dx*ux+dz*uz
 return u>0&&u<17&&Math.abs(dx*uz-dz*ux)<(p.rear?4.65:3.3)-u*.066
}
export const adTreeClear=(x,z)=>motor.some(p=>Math.hypot(x-p.x,z-p.z)<5.2||sightClear(p,x,z,p.angle)||(p.rear&&sightClear(p,x,z,p.reverse)))||town.some(p=>p.kind==='pillar'&&Math.hypot(x-p.x,z-p.z)<.94)
function view(p){return {id:p.id,title:p.title,camera:[p.x,p.y,p.z,3.8*Math.sin(p.angle)+.7*Math.cos(p.angle),.21,3.8*Math.cos(p.angle)-.7*Math.sin(p.angle)]}}
const adCameras=[
 ...motor.flatMap(p=>[
  {id:p.id,title:p.title,camera:[p.x,p.y,p.z,coachPose(p.d-29).x-p.x,2.60-p.y,coachPose(p.d-29).z-p.z]},
  ...(p.rear?[{id:'ad-road-back',title:p.reverseTitle,camera:[p.x,p.y,p.z,coachPose(p.d+28).x-p.x,2.60-p.y,coachPose(p.d+28).z-p.z]}]:[]),
 ]),
 ...town.map(view),
]
export const adLayout=Object.freeze({motor,town})
const reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const scratch=new T.Vector3(),normal=new T.Vector3(),frustum=new T.Frustum(),vp=new T.Matrix4()
const screenDistances=(p,camera)=>{
 scratch.subVectors(camera.position,p.world)
 const len=scratch.length()
 return len<p.range&&scratch.dot(p.normal)>len*.1&&frustum.intersectsObject(p.panel)?len:Infinity
}
export function advertising(parent,solid,open,fashionSite){
 const places=fashionSite?[...town,{id:'ad-fashion',title:'Бутик «Форма» · зимняя коллекция',kind:'window',art:'fashion',y:1.84,w:.97,h:1.42,loop:7,range:22,...fashionSite}]:town
 const cameras=fashionSite?[...adCameras,view(places.at(-1))]:adCameras
 const root=new T.Group();root.name='Outdoor campaigns';parent.add(root)
 const frame=new T.MeshPhongMaterial({color:0x283239,specular:0x373337,shininess:14})
 const metal=new T.MeshPhongMaterial({color:0x67727a,specular:0x505751,shininess:20})
 const footing=new T.MeshLambertMaterial({color:0x888787})
 const lamp=new T.MeshBasicMaterial({color:0xf1cca2,toneMapped:false})
 const black=new T.MeshBasicMaterial({color:0x172129,toneMapped:false})
 const snow=new T.MeshLambertMaterial({color:0xd8e2df})
 const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
 const make=(group,mat,x,y,z,w,h,d)=>{
  const m=new T.Mesh(cube,mat);m.position.set(x,y,z);m.scale.set(w,h,d);group.add(m);return m
 }
 function canvasFor(p,animated=false){
  const cv=document.createElement('canvas')
  const isRoad=p.kind==='road'
  const scale=window.ride.compact?.5:1
  cv.width=scale*(isRoad?1024:animated?384:512);cv.height=scale*(isRoad?512:animated?512:768)
  const ctx=cv.getContext('2d',{alpha:false})
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=isRoad?8:4
  if(animated){tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter}
  return {ctx,tex,w:cv.width,h:cv.height}
 }
 const screens=[],siteAudit=[]
 function image(group,p,zz,flip=false,lift=0){
  const poster=canvasFor(p)
  drawAd(poster.ctx,poster.w,poster.h,p.art)
  const mat=new T.MeshBasicMaterial({map:poster.tex,toneMapped:false})
  const panel=new T.Mesh(plane,mat);panel.position.set(0,lift,zz);panel.rotation.y=flip?Math.PI:0;panel.scale.set(p.w,p.h,1);group.add(panel)
  const live=p.loop?canvasFor(p,true):null
  const data={...p,panel,group,mat,poster,live,world:new T.Vector3(),normal:new T.Vector3(),active:false,next:0,phase:0}
  screens.push(data)
  return data
 }
 function pivot(p){
  const g=new T.Group();g.name=p.id;g.rotation.y=p.angle;g.position.set(p.x,0,p.z);root.add(g);return g
 }
 for(const p of motor){
  const g=pivot(p)
  make(g,footing,0,.12,0,2.20,.38,1.53)
  make(g,frame,0,1.275,0,.38,2.55,.34)
  make(g,metal,0,.51,0,.54,.23,.52)
  make(g,metal,0,2.73,0,4.9,.17,.21)
  make(g,frame,0,p.y,0,8.72,4.38,.25)
  make(g,snow,0,p.y+2.24,-.01,8.74,.055,.33)
  image(g,{...p,w:8.45,h:4.18,kind:'road',art:p.face},.138,false,p.y)
  if(p.rear){
   // The reverse format lives on the same physical frame, no reversed or mirrored lettering.
   image(g,{...p,id:'ad-road-back',w:8.45,h:4.18,kind:'road',art:p.rear},-.138,true,p.y)
  }
  for(const z of p.rear?[1,-1]:[1])for(const x of [-2.63,0,2.63]){
   make(g,metal,x,p.y+2.31,z*.14,.035,.055,.38)
   const bar=make(g,frame,x,p.y+2.28,z*.37,.44,.14,.20)
   bar.rotation.x=z*.24
   make(g,lamp,x,p.y+2.213,z*.392,.34,.021,.115)
  }
  solid(p.x,p.z,1.14)
 }
 for(const p of places){
  const g=pivot(p)
  if(p.kind==='pillar'){
   make(g,footing,0,.075,0,.89,.15,.50)
   make(g,frame,0,.405,-.017,.20,.72,.145)
   make(g,frame,0,p.y,0,p.w+.115,p.h+.12,.14)
   make(g,black,0,p.y,.075,p.w+.045,p.h+.054,.008)
   make(g,metal,0,p.y-p.h*.5-.038,.079,p.w+.08,.025,.034)
   siteAudit.push({id:p.id,walkable:open(p.x,p.z,.12)})
   solid(p.x,p.z,Math.max(p.w*.57,.34))
  }else{
   make(g,frame,0,p.y,0,p.w+.11,p.h+.11,.13)
   make(g,black,0,p.y,.07,p.w+.04,p.h+.04,.008)
  }
  image(g,p,.087,false,p.y)
 }
 root.updateMatrixWorld(true)
 for(const p of screens){
  p.panel.getWorldPosition(p.world);p.normal.copy(normal.set(0,0,1)).transformDirection(p.panel.matrixWorld)
 }
 let signature='',event=null,nextTest=-1,active=[],lastNight=null
 function schedule(v){
  const e=v?.title&&Number.isFinite(v.at)?{title:v.title,at:v.at}:null
  const k=e?e.at+'|'+e.title:'-'
  if(k===signature)return
  signature=k;event=e
  const p=screens.find(p=>p.art==='agenda'),a=p.poster
  drawAd(a.ctx,a.w,a.h,p.art,null,event);a.tex.needsUpdate=true
 }
 function update(t,night,camera){
  if(night!==lastNight){
   lastNight=night
   lamp.color.setScalar(night?.81:.53)
   for(const p of screens)p.mat.color.setScalar(night?p.kind==='road'?.66:.58:p.kind==='road'?.91:.91)
  }
  const sleep=!camera||document.hidden||reducedMotion?.matches||!root.visible
  if(sleep||t>=nextTest){
   nextTest=t+.18
   if(!sleep){vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(vp)}
   const chosen=sleep?[]:screens.filter(p=>p.live).map(p=>[p,screenDistances(p,camera)]).filter(([,d])=>Number.isFinite(d)).sort((a,b)=>a[1]-b[1]).slice(0,2).map(([p])=>p)
   for(const p of active)if(!chosen.includes(p)){p.active=false;p.mat.map=p.poster.tex}
   for(const p of chosen)if(!p.active){p.active=true;p.next=t;p.phase=t;p.mat.map=p.live.tex}
   active=chosen
  }
  for(const p of active)if(t>=p.next){
   const a=p.live;drawAd(a.ctx,a.w,a.h,p.art,(t-p.phase)%p.loop);a.tex.needsUpdate=true;p.next=t+1/14
  }
 }
 function proof(){
  return {active:active.map(p=>p.id),event:event?.title??null,physicalBoards:motor.length,printFaces:screens.filter(s=>s.kind==='road').length,
   siteAudit}
 }
 return {root,schedule,update,proof,cameras}
}

