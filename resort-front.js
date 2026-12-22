import {bistro} from './valley-rooms.js?v=6'
import * as T from 'three'
import {rosa} from '/plateau-drive/rosa-data.js?v=6'
import {auditedRoads} from '/plateau-drive/valley-streets.js?v=6'
import {nextBus} from '/plateau-drive/valley-transit.js?v=6'
import {identities,brandMarkup,alpinePrint} from './resort-brand.js?v=6'
import {hydrateResortAssets} from './resort-assets.js?v=6'
import {plans,clipZone} from './resort-plans.js?v=6'
import {finish} from './resort-finishes.js?v=6'

const H=Math.hypot
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const mix=(a,b,t)=>a+(b-a)*t
const tint=(n)=>'#'+n.toString(16).padStart(6,'0')
const zig=(i)=>((Math.sin(i*127.1+92.51)*43758.5453)%1+1)%1
export const serviceSpecs={
  543909019:{id:'bus-hub',name:'Роза Долина',type:'bus',badge:'B',title:'Автобусный терминал',sub:'BUS HUB  /  ВОКЗАЛ · ЦЕНТР',edge:9,accent:0x246a68,wall:0xc4bfb0,h:5.55,door:3.5},
  3551990:{id:'ski-pass',name:'Ски-пасс',type:'pass',badge:'01',title:'Кассы и ски-пассы',sub:'ПРОПУСКА  /  КАССЫ  /  ИНФОРМАЦИЯ',edge:2,accent:0x774053,wall:0xd1baa2,h:7.25,door:3.42},
  3551991:{id:'olympia-hall',name:'Олимпия',type:'lift',badge:'▲',title:'Павильон «Олимпия»',sub:'КАНАТНАЯ ДОРОГА  /  РОЗА ПЛАТО',edge:10,accent:0x275365,wall:0xbcc5bb,h:8.2,door:3.58},
  3426165:{id:'ski-storage',name:'Камеры хранения',type:'locker',badge:'02',title:'Камеры хранения',sub:'ШКАФЧИКИ  /  БАГАЖ  /  ПЕРЕОДЕВАНИЕ',edge:0,accent:0x455f51,wall:0xbaa992,h:7.1,door:2.85},
  3426166:{id:'ski-rental',name:'Прокат',type:'rent',badge:'03',title:'Прокат снаряжения',sub:'ЛЫЖИ  /  СНОУБОРД  /  ПРИМЕРКА',edge:3,accent:0x4d5f7c,wall:0xcebbb0,h:5.7,door:2.9},
  3426168:{id:'mzymta-court',name:'Мзымта двор',type:'court',badge:'M',title:'Торговая галерея «Мзымта двор»',sub:'ГАЛЕРЕЯ  /  ЛОКАЛЬНЫЕ МАСТЕРСКИЕ',edge:4,accent:0x83583a,wall:0xc7a486,h:7.3,door:3.18},
}
export const serviceIds=new Set(Object.keys(serviceSpecs).map(Number))
const square=[[-30.32,86.21],[-17.55,88.19],[-18.15,93.07],[-31.1,91.09]]
const cafe={id:'lavanda-coffee',name:'Кофе на Лаванде',type:'coffee',badge:'К',title:'Кофейня «Лаванда»',sub:'КОФЕЙНЯ  /  ЗАЛ И ТЕРРАСА',edge:0,accent:0x765341,wall:0xb5977c,h:4.61,door:2.25}
function inside(p,x,z){
 let yes=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const a=p[i],b=p[j]
  if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes
 }
 return yes
}
function edge(poly,a,b){
 let w=H(a[0]-b[0],a[1]-b[1]),dx=(b[0]-a[0])/w,dz=(b[1]-a[1])/w
 let nx=-dz,nz=dx
 if(inside(poly,(a[0]+b[0])*.5+nx*.28,(a[1]+b[1])*.5+nz*.28)){
  [a,b]=[b,a];dx=-dx;dz=-dz;nx=-nx;nz=-nz
 }
 return {w,angle:Math.atan2(-dz,dx),dx,dz,nx,nz,at:(u,v=0)=>[a[0]+dx*u+nx*v,a[1]+dz*u+nz*v],
  local:(x,z)=>[(x-a[0])*dx+(z-a[1])*dz,(x-a[0])*nx+(z-a[1])*nz]}
}
function define(spec,p){
 const edges=p.map((a,i)=>edge(p,a,p[(i+1)%p.length]))
 const f=edges[spec.edge], mid=f.w*.5
 let depth=1.65
 while(depth<18&&[mid-1.55,mid,mid+1.55].every(u=>inside(p,...f.at(u,-depth-1.15))))depth+=.42
 const portal={e:f,u:mid,w:Math.min(spec.door,f.w*.66),open:0,panels:[]}
 const center=f.at(mid,-Math.min(depth*.52,4.45)),outer=f.at(mid,3.5)
 const portals=[portal]
 if(spec.type==='lift'){const g=edges[7],u=clamp(g.local(84,104)[0],2.2,g.w-2.2);portals.push({e:g,u,w:3.14,open:0,panels:[],boarding:true})}
 return {...spec,brand:identities[spec.type],p,edges,f,mid,depth,center,outer,portal,portals,blockers:[],models:[],clerks:[],stations:[],service:null}
}
function mat(n,r=.83,e=0){
 return new T.MeshStandardMaterial({color:n,roughness:r,emissive:n,emissiveIntensity:e})
}
function valleySheet(w,h,draw,limit){
 const c=document.createElement('canvas')
 c.width=c.height=1
 const tex=new T.CanvasTexture(c)
 const k=Math.min(1,limit/Math.max(w,h))
 const record={
  warm(){
   c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k))
   const g=c.getContext('2d');g.scale(c.width/w,c.height/h)
   draw(g,w,h);tex.needsUpdate=true
  },
  release(){tex.dispose();c.width=c.height=1}
 }
 window.ride.sheets.push(record)
 return tex
}
function texture(w,h,draw,repeat=false){
 if(window.ride.compact){
  const t=valleySheet(w,h,draw,288);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
  return t
 }
 const c=(function paintSheet(w,h,paint,cap=320){
 const sheet=document.createElement('canvas')
 const k=window.ride.compact?Math.min(1,cap/Math.max(w,h)):1
 sheet.width=Math.max(1,Math.round(w*k));sheet.height=Math.max(1,Math.round(h*k))
 const ctx=sheet.getContext('2d')
 ctx.scale(sheet.width/w,sheet.height/h)
 paint(ctx,w,h)
 return sheet
})(w,h,draw)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
 return tex
}
function masonry(base,line,cols,rows){
 return texture(384,384,(c,w,h)=>{
  c.fillStyle=line;c.fillRect(0,0,w,h)
  for(let j=-1;j<rows;j++)for(let i=-1;i<cols;i++){
   const x=(i+(j%2)*.5)*w/cols,y=j*h/rows,s=j*16+i
   c.fillStyle=base[Math.floor(zig(s)*base.length)];c.fillRect(x+1.8,y+1.6,w/cols-3.6,h/rows-3.1)
   c.fillStyle='#ffffff1e';c.fillRect(x+2,y+2,w/cols-4,1.3)
  }
  for(let i=0;i<8000;i++){c.fillStyle=i%2?'#423a341c':'#ffffff21';c.fillRect(zig(i+49)*w,zig(i*13+2)*h,1+zig(i*14)*3,1)}
 },true)
}
// Same walk radius as the player. Surfaces are checked after all stands and
// partitions are placed. Four-neighbour search avoids cutting corners.
function auditProgram(outline,blockers,m,targets){
 const step=.25,off=.12,area=new Set(),seen=new Set(),q=[]
 const lo=Math.floor(Math.min(...outline.map(p=>p[0]))/step),hi=Math.ceil(Math.max(...outline.map(p=>p[0]))/step),bottom=Math.ceil(Math.max(...outline.map(p=>p[1]))/step)
 const pass=(x,d)=>{
  if(![[-.28,0],[.28,0],[0,-.28],[0,.28]].every(([a,b])=>inside(outline,x+a,d+b)))return false
  return !blockers.some(b=>Math.abs(x+m-b.u)<b.w*.5+.30&&Math.abs(-d-b.v)<b.h*.5+.30)
 }
 const key=(x,d)=>x+'|'+d
 for(let x=lo;x<=hi;x++)for(let d=0;d<=bottom;d++)if(pass(x*step,d*step+off))area.add(key(x,d))
 const start=[0,3]
 if(area.has(key(...start))){seen.add(key(...start));q.push(start)}
 for(let i=0;i<q.length;i++){
  const [x,d]=q[i]
  for(const k of [[x+1,d],[x-1,d],[x,d+1],[x,d-1]])if(area.has(key(...k))&&!seen.has(key(...k))){seen.add(key(...k));q.push(k)}
 }
 const access=Object.fromEntries(Object.entries(targets).map(([id,[x,d]])=>{
  let nearest=99
  for(const [u,v] of q)nearest=Math.min(nearest,H(u*step-x,v*step+off-d))
  return [id,Math.round(nearest*100)/100]
 }))
 return {access,walkArea:Math.round(q.length*step**2*10)/10}
}
const hubAxis=auditedRoads[19].points.filter(([x])=>x<=342.43&&x>=240.82)
const offset=(points,i,d)=>{
 const [x,z]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],l=H(b[0]-a[0],b[1]-a[1])||1
 return [x-(b[1]-a[1])*d/l,z+(b[0]-a[0])*d/l]
}
const ROAD_EDGE=auditedRoads[19].width*.5
const hubDist=hubAxis.map(([x],i)=>ROAD_EDGE+2+(x>260&&x<333?2.25:Math.min(2.25,Math.max(0,(343-x)*.19,(x-242)*.135))))
const hubInner=hubAxis.map((p,i)=>offset(hubAxis,i,ROAD_EDGE+.18))
const hubOuter=hubAxis.map((p,i)=>offset(hubAxis,i,hubDist[i]))
const hubPolygon=[...hubInner,...hubOuter.slice().reverse()]
// Stable top plane shared by curb, walk mesh and player feet.
const link=[[242.35,48.43],[236.38,46.3],[234.3,39.4],[232.75,34.1],[229.9,30.2]]
export const hubRoute={inner:hubInner,outer:hubOuter,link,start:[320.2,34.5]}
function pointGap(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1
 const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/l)
 return H(x-a[0]-dx*t,z-a[1]-dz*t)
}
const closeTo=(x,z,route,r)=>route.slice(1).some((p,i)=>pointGap(x,z,route[i],p)<r)
export const hubSidewalkOwned=(x,z)=>inside(hubPolygon,x,z)||closeTo(x,z,hubInner,1.06)
export const hubFloor=(x,z)=>inside(hubPolygon,x,z)||closeTo(x,z,link,1.44)?.083:null

export function resortWalkway({mesh,strip,slab}){
 const pavers=new T.MeshStandardMaterial({map:masonry(['#a2a19a','#a5a6a0','#989c96','#b0afa7'],'#777d7a',8,11),roughness:.94})
 const granite=new T.MeshStandardMaterial({color:0x96928b,roughness:.92})
 const dark=new T.MeshStandardMaterial({color:0x6b7777,roughness:.93})
 const tactile=new T.MeshStandardMaterial({color:0xcbaf73,roughness:.90})
 function tape(a,b,y0,y1,mat){
  const xyz=[],uv=[],idx=[]
  a.forEach(([x,z],i)=>{
   const [u,v]=b[i]
   xyz.push(x,y0,z,u,y1,v);uv.push(x/4.15,z/4.15,u/4.15,v/4.15)
   if(i){const k=i*2;idx.push(k-2,k-1,k,k,k-1,k+1)}
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  const m=mesh(g,mat);m.material.side=T.DoubleSide
 }
 const edgeBand=hubAxis.map((p,i)=>offset(hubAxis,i,ROAD_EDGE-.005))
 const band=hubAxis.map((p,i)=>offset(hubAxis,i,ROAD_EDGE+.22))
 const gasket=hubAxis.map((p,i)=>offset(hubAxis,i,hubDist[i]-.13))
 tape(edgeBand,edgeBand,-.006,.093,granite)
 tape(edgeBand,band,.093,.093,granite)
 tape(band,gasket,.083,.083,pavers)
 tape(gasket,hubOuter,.083,.083,dark)
 tape(hubOuter,hubOuter,.083,-.003,dark)
 // A single finish continues as far as the hall forecourt. It meets the
 // road ribbon at its terminating edge, not diagonally over a brick strip.
 strip(link,3.05,.082,pavers)
 const road=hubAxis.filter(([x])=>x>316&&x<332)
 const dots=road.map((p,i)=>offset(road,i,ROAD_EDGE+.37)), backs=road.map((p,i)=>offset(road,i,ROAD_EDGE+.69))
 tape(dots,backs,.087,.087,tactile)
 const stripe=new T.BoxGeometry(.036,.011,.036)
 const marks=new T.InstancedMesh(stripe,tactile,road.length*12)
 const M=new T.Matrix4();let count=0
 for(let i=1;i<dots.length;i++)for(let q=0;q<4;q++)for(let j=0;j<3;j++){
  const x=mix(dots[i-1][0],dots[i][0],q/4),z=mix(dots[i-1][1],dots[i][1],q/4)
  marks.setMatrixAt(count++,M.makeTranslation(mix(x,backs[i][0]-(dots[i][0]-x),.2+j*.3),.095,mix(z,backs[i][1]-(dots[i][1]-z),.2+j*.3)))
 }
 marks.count=count
 const way=new T.Group();way.add(marks)
 const post=new T.Group();post.position.set(315.56,.083,33.94);post.rotation.y=Math.PI/2;way.add(post)
 const trim=mat(0x2b4246,.52),stone=mat(0x89877d,.92),g=new T.BoxGeometry()
 function shape(x,y,z,w,h,d,m){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);post.add(o)}
 shape(0,.08,0,.87,.16,.52,stone);shape(0,.98,0,.07,1.73,.12,trim);shape(0,1.42,.025,.94,1.49,.14,trim)
 const nav=texture(384,576,(c,w,h)=>{
  c.fillStyle='#142c36';c.fillRect(0,0,w,h);c.fillStyle='#326a69';c.fillRect(0,0,w,109)
  c.textAlign='left';c.fillStyle='#f2e6ce';c.font='800 31px Segoe UI,Arial';c.fillText('РОЗА ДОЛИНА',30,51,310)
  c.fillStyle='#b4e0d6';c.font='600 19px Segoe UI,Arial';c.fillText('ПЕШИЙ МАРШРУТ',32,87)
  for(const [i,[big,small,a]] of [['Bus Hub','Автостанция','↑'],['Набережная','Прогулочный маршрут','↑'],['Роза Молл','Торговый квартал','→']].entries()){
   const y=168+i*121;c.fillStyle='#b8d5d145';c.fillRect(26,y+66,w-52,2)
   c.fillStyle='#f6ebce';c.font='800 33px Segoe UI,Arial';c.fillText(big,31,y,235)
   c.fillStyle='#a9c9c6';c.font='600 20px Segoe UI,Arial';c.fillText(small,31,y+33,235)
   c.fillStyle='#d8b779';c.font='700 59px Segoe UI,Arial';c.fillText(a,284,y+17)
  }
  c.fillStyle='#80a8a6';c.font='700 19px Segoe UI,Arial';c.fillText('LOLZTOWN  ·  WAYFINDING',31,549)
 })
 const panel=new T.Mesh(new T.PlaneGeometry(.884,1.424),new T.MeshBasicMaterial({map:nav,toneMapped:false}));panel.position.set(0,1.42,.101);post.add(panel)
 return way
}

const hints={hall:'Гид по ратуше',bus:'Расписание автобусов',pass:'Ски-пасс и кассы',lift:'Информация о подъёмниках',locker:'Камеры хранения',rent:'Прокат снаряжения',court:'Что находится в галерее',coffee:'Меню кофейни'}
function designSign(p,kind,lines){
 return texture(kind==='brand'?1024:512,kind==='brand'?256:320,(c,w,h)=>{
  const fill=(n,x,y,a,b)=>{c.fillStyle=n;c.fillRect(x,y,a,b)}
  const text=(s,x,y,d,col,weight=700,max)=>{c.fillStyle=col;c.font=weight+' '+d+'px "Segoe UI", Arial,sans-serif';c.fillText(s,x,y,max)}
  fill(kind==='brand'?'#192a33':p.type==='court'?'#382923':p.type==='rent'?'#172b36':p.type==='locker'?'#344438':p.type==='coffee'?'#4a332e':p.type==='pass'?'#482438':'#223038',0,0,w,h)
  fill(tint(p.brand?.trim??p.accent),0,0,w,kind==='brand'?12:9)
  fill('#ffffff26',19,19,w-38,2);fill('#ffffff26',19,h-21,w-38,2)
  if(kind==='brand'){
   fill(tint(p.accent),34,49,124,153)
   const b=p.badge
   c.fillStyle='#f5e7cd';c.font='750 73px Segoe UI, Arial,sans-serif';c.textAlign='center';c.fillText(b,97,149,106);c.textAlign='start'
   text(p.sub,196,84,29,'#c0d7d6',740,w-224)
   text(p.name,191,176,90,'#fff1d5',800,w-221)
   fill('#c9ae805f',193,204,w-230,3)
  }else{
   for(const [i,s] of lines.entries()){
    if(i)fill('#ffffff27',25,76+i*52,w-50,1)
    text(s,34,69+i*53,i?28:43,i?'#b9deda':'#fff0d5',i?660:800,w-68)
   }
  }
 })
}
const menuData={
 hall:['Под часами · макет долины Мзымты. В обоих крыльях открыта выставка горных панорам.'],
 bus:['Вокзал — Роза Долина — Роза Молл','Вход, зал ожидания и информация о пересадках.'],
 pass:['Дневной ски-пасс','Гостевая карта на текущий игровой день. Бесплатно в этой сборке.'],
 lift:['Из долины на Роза Плато','Вход в павильон, указатели и зона ожидания. Посадка находится по указателям «К кабинам».'],
 locker:['Выберите свободный шкафчик','Это бронь ячейки. Инвентарь персонажа не перемещается.'],
 rent:['Пункт проката','Выберите комплект для подбора у стойки. Оплата и выдача в этом меню не списываются.'],
 court:['Мастерские и локальные товары','Дерево и текстиль · керамика · сезонные подарки.'],
 coffee:['Кофе на Лаванде','Эспрессо · 40 мл    /    Капучино · 200 мл','Горячий шоколад · 250 мл    /    Чай с чабрецом · 300 мл','Места есть в зале и на террасе.'],
}
export function makeResortFront(root,slab,landmark){
 const hall=new T.Group();hall.name='Resort public interiors';root.add(hall)
 const all=rosa.buildings.flatMap(b=>serviceIds.has(b.id)?[define(serviceSpecs[b.id],b.outline)]:[])
 all.push(define(cafe,square))
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,12),sphere=new T.SphereGeometry(1,10,8)
 const timber=mat(0x725342,.8),frame=mat(0x27373b,.46),gilt=mat(0xb19764,.37),steel=mat(0x758282,.45)
 const felt=mat(0x485358,.94),soft=mat(0xa57560,.90),casework=mat(0xa78967,.73),metalRoof=mat(0x3c4c51,.53)
 const ceiling=mat(0xe0cfb5,.97,.20),wall=mat(0xd5c5ae,.94,.19),warm=new T.MeshBasicMaterial({color:0xffe5bc})
 const glass=new T.MeshStandardMaterial({color:0x85b4c8,transparent:true,opacity:.225,roughness:.23,depthWrite:false,side:T.DoubleSide})
 const mapStone=masonry(['#978e80','#9c9587','#ab9e91','#877e73'],'#5d5951',6,11)
 const stone=new T.MeshStandardMaterial({map:mapStone,roughness:.9,emissive:0x524235,emissiveIntensity:.19})
 const tile=new T.MeshStandardMaterial({map:masonry(['#b8ab93','#b0a28d','#baa98f','#a99c86'],'#8b7a65',5,10),roughness:.83,emissive:0x79634d,emissiveIntensity:.27})
 const snow=mat(0xe1e7ed,.99)
 const bookM=[0xa05046,0x477776,0xc09b55,0x507189,0x88816b,0x7b5146].map(n=>mat(n,.78,.05))
 const nightStatus=mat(0x476a5d,.48,.16)
 let assetStatus={placements:0,state:'loading'}
 ceiling.side=T.DoubleSide
 const dummy=new T.Object3D(), boards=new Map();let busMonitor=null,displayTime=-1
 const banner=(grp,e,u,y,v,w,h,p,kind,lines)=>{
  const key=p.id+'|'+kind+'|'+(lines?.join('|')??'')
  if(!boards.has(key))boards.set(key,kind==='brand'?texture(1024,288,(c,w,h)=>brandMarkup(c,w,h,p.type,p.id==='olympia-boarding')):designSign(p,kind,lines))
  const q=e.at(u,v),m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:boards.get(key),toneMapped:false,transparent:kind==='brand',alphaTest:kind==='brand'?.38:0}))
  m.position.set(q[0],y,q[1]);m.rotation.y=e.angle;grp.add(m)
 }
 function monitor(t,seconds){
  const c=t.c,w=768,h=384
  const time=q=>{if(q===undefined)return '—';const m=Math.floor(q%3600*.4);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
  const term=(txt,x,y,sz,color,max)=>{c.fillStyle=color;c.font='730 '+sz+'px Segoe UI,Arial';c.fillText(txt,x,y,max)}
  c.fillStyle='#101f29';c.fillRect(0,0,w,h)
  c.fillStyle='#2e7772';c.fillRect(0,0,w,70)
  term('ОТПРАВЛЕНИЯ',31,48,32,'#f5ecd7',440)
  term(time(seconds),615,48,30,'#eaf6ee',119)
  ;['ПЛАТФОРМА','НАПРАВЛЕНИЕ','ВРЕМЯ'].forEach((v,i)=>term(v,[30,177,588][i],111,19,'#8abbbb',156))
  for(const [i,label] of ['Роза Молл','Ж/д вокзал'].entries()){
   const y=154+i*84
   c.fillStyle=i?'#182a34':'#1d333e';c.fillRect(22,y-26,w-44,72)
   term(i?'B':'A',55,y+18,37,'#e8cc8d',72)
   term(label,175,y+18,34,'#f5f2e5',345)
   term(time(nextBus(seconds,i)),587,y+18,35,'#a6ddc3',148)
  }
  term('РОЗА ДОЛИНА   /   ВОКЗАЛ · МОЛЛ · ЦЕНТР',30,349,22,'#83aaba',670)
  t.tex.needsUpdate=true
 }
 function build(p){
  const shell=new T.Group(),detail=new T.Group(),interior=new T.Group()
  shell.name=p.id;hall.add(shell);shell.add(detail,interior);p.shell=shell;p.interior=interior;p.detail=detail
  const buckets=new Map()
  function block(group,e,u,y,v,w,h,d,m,rot=0,tilt=0,geo=cube){
   if(w<=0||h<=0||d<=0)return
   const key=group.id+':'+m.id+':'+geo.id
   if(!buckets.has(key))buckets.set(key,{group,m,geo,matrices:[]})
   const [x,z]=e.at(u,v)
   dummy.position.set(x,y,z);dummy.rotation.set(0,e.angle+rot,tilt);dummy.scale.set(w,h,d);dummy.updateMatrix()
   buckets.get(key).matrices.push(dummy.matrix.clone())
  }
  function direct(group,e,u,y,v,w,h,d,m){
   const q=e.at(u,v),mesh=new T.Mesh(cube,m);mesh.position.set(q[0],y,q[1]);mesh.rotation.y=e.angle;mesh.scale.set(w,h,d);group.add(mesh);return mesh
  }
  const plan=plans[p.type],decor=plan?finish(p):null
  const id=p.brand,accent=mat(id.inside,.62,.09),shellMat=mat(id.facade,.83),skin=mat(id.metal,.51),feature=mat(id.trim,.51),matsRug=mat(id.dark,.93),bulb=new T.MeshBasicMaterial({color:id.warm}),e=p.f,h=p.h,w=e.w,m=p.mid,d=p.depth
  const glazing=glass.clone();glazing.color.setHex(id.glass);glazing.opacity=p.type==='bus'?.158:.125
  const floorMat=tile.clone();floorMat.color.setHex(id.floor);floorMat.emissive.setHex(id.inside);floorMat.emissiveIntensity=.25
  const floor=slab(p.p,.086,decor?.base??floorMat,p.type==='bus'?4.3:p.type==='court'?4.20:p.type==='locker'?2.4:3.2);floor.receiveShadow=true
  slab(p.p,h,snow,6)
  const high=h>6
  for(const s of p.edges){
   const front=s===e, door=p.portals.find(q=>q.e===s), w=s.w
   const R=(u,y,v,a,b,c,mat)=>block(shell,s,u,y,v,a,b,c,mat)
   const V=(u,y,v,a,b,c,mat)=>block(detail,s,u,y,v,a,b,c,mat)
   const P=(u,y,v,a,b,c,mat)=>block(interior,s,u,y,v,a,b,c,mat)
   R(w/2,h-.10,.04,w+.17,.23,.42,metalRoof)
   R(w/2,h+.04,.065,w+.19,.078,.43,snow)
   R(w/2,h-.36,-.035,w+.04,.24,.23,shellMat)
   R(w/2,(h+3.27)/2-.12,-.113,w,(h-3.27)-.22,.283,shellMat)
   if(w>.91){
    R(w/2,3.34,.055,w,p.type==='court'?.23:.13,.31,skin)
    R(w/2,3.53,.092,w,p.type==='rent'?.165:.067,.38,feature)
   }
   if(high){
    const n=Math.max(1,Math.floor(w/3.2)),pitch=w/n
    for(let i=0;i<n;i++){
      const u=(i+.5)*pitch,y=Math.min(h-1.32,5.59)
      V(u,y,.057,Math.min(1.86,pitch-.29),1.39,.19,frame)
      V(u,y,.166,Math.min(1.64,pitch-.49),1.12,.071,i%3?accent:casework)
      V(u-.03,y,.201,.055,1.16,.044,frame)
      V(u,y-.65,.18,Math.min(pitch-.24,1.94),.11,.30,stone)
    }
   }else if(w>5&&p.type!=='bus'){
    for(let u=.56;u<w-.39;u+=.46)V(u,h-.78,.15,.055,.41,.088,timber)
   }
   const edges=door?[[0,door.u-door.w/2],[door.u+door.w/2,w]]:[[0,w]]
   for(const [a,b] of edges){
    if(b-a<.06)continue
    const glazed=(front||p.type==='bus'&&s===p.edges[8]||p.type==='coffee'&&s!==p.edges[2])&&b-a>1.3
    if(!glazed){
     if(p.type==='bus'){
      P((a+b)/2,1.75,-.25,b-a,3.32,.072,timber)
      for(let u=a+.11;u<b;u+=.19)P(u,1.75,-.30,.114,3.28,.064,casework)
      P((a+b)/2,3.16,-.36,b-a,.065,.09,bulb)
      P((a+b)/2,.48,-.34,b-a,.78,.13,skin)
     }
     R((a+b)/2,1.69,-.091,b-a,3.32,.26,shellMat);R((a+b)/2,.18,.057,b-a,.33,.19,stone);
     if(decor){
      P((a+b)/2,2.50,-.239,b-a,1.69,.043,decor.skin)
      P((a+b)/2,.819,-.252,b-a,1.53,.075,decor.panel)
      P((a+b)/2,1.61,-.249,b-a,.055,.093,decor.stripe)
      for(let x=a+.04;x<b;x+=p.type==='court'?.56:p.type==='locker'?1.17:1.62)P(x,1.15,-.298,.026,2.16,.045,decor.stripe)
     }
     continue
    }
    const n=Math.max(1,Math.round((b-a)/2.55)),step=(b-a)/n
    R((a+b)/2,.26,-.025,b-a,.49,.27,stone)
    R((a+b)/2,.53,.049,b-a,.10,.35,metalRoof)
    for(let j=0;j<=n;j++){
     const u=a+j*step
     R(u,1.87,.0,p.type==='court'?.135:.095,2.85,.154,skin)
     if(!['rent','bus'].includes(p.type))V(u,1.87,.095,.037,2.70,.028,feature)
     if(j===n)continue
     R(u+step*.5,1.88,-.014,step-.08,2.62,.026,glazing)
     V(u+step*.5,2.65,.031,step-.055,.052,.073,frame)
     if(['bus','rent','lift'].includes(p.type))P(u+step*.5,3.05,-.61,step-.18,.028,.12,bulb)
    }
   }
   if(door){
    for(const u of [door.u-door.w*.5-.13,door.u+door.w*.5+.13]){
     R(u,1.64,.05,.245,3.28,.305,frame);V(u,1.67,.219,.047,3.12,.042,gilt)
    }
    R(door.u,3.06,.009,door.w+.27,.28,.38,frame)
    V(door.u,3.14,.238,door.w-.21,.052,.071,warm)
    R(door.u,.045,.48,door.w+.86,.09,1.14,stone)
    V(door.u,.098,.54,door.w+.69,.013,.30,gilt)
    // Thin, clean entrance canopy with exposed brackets; no monolithic sign block.
    const aw=Math.min(w-.4,door.w+id.canW), ay=id.canH, reach=id.canopy
    R(door.u,ay,reach*.72,aw,.15,reach*1.61,skin)
    R(door.u,ay+.096,reach*.72,aw+.066,.061,reach*1.62,snow)
    for(const side of [-1,1]){
     V(door.u+side*(aw/2-.22),ay-.20,reach*.69,p.type==='bus'?.125:.072,.24,reach*1.55,skin)
     if(p.type==='bus')V(door.u+side*(aw/2-.23),ay-.39,reach*1.35,.11,.63,.14,skin)
    }
    V(door.u,ay-.13,reach*1.40,aw-.44,.036,.058,bulb)
    const bannerW=Math.min(w-.62,door.boarding?6.05:id.sign),bh=Math.max(.83,bannerW/id.ratio*.74)
    if(p.type==='bus'){
     R(w/2,4.46,.125,w,1.91,.2,skin)
     for(let i=0;i<44;i++){
      const u=(i+.5)*w/44
      if(Math.abs(u-door.u)>4.56)V(u,4.45,.25,.19,1.67,.16,timber)
     }
     for(const y of [3.6,5.3])V(w/2,y,.26,w,.042,.07,gilt)
     for(const side of [-1,1]){
      const u=door.u+side*5.19
      V(u,1.66,.53,.35,3.3,.86,stone)
      for(let j=-1;j<=1;j++)V(u+j*.13,1.98,.99,.096,2.58,.10,timber)
      V(u,1.86,1.058,.048,1.65,.044,bulb)
      V(u,.46,.57,.56,.88,1.14,stone)
     }
     for(let j=0;j<52;j++)V(door.u+(j-25.5)*.20,3.235,.86,.164,.08,1.59,casework)
     V(door.u,3.218,1.76,10.66,.058,.075,bulb)
    }
    banner(shell,s,door.u,id.position,.275,bannerW,bh,door.boarding?{...p,id:'olympia-boarding',name:'К кабинам',badge:'↑',sub:'ОЛИМПИЯ  /  ПЛАТФОРМА'}:p,'brand')
    for(const side of [-1,1]){
     V(door.u+side*(door.w*.5+.79),2.29,.286,.19,.54,.23,frame)
     V(door.u+side*(door.w*.5+.79),2.28,.42,.135,.39,.054,warm)
    }
    if(p.type==='bus'){
     // A single clear glazed entrance between the two stone piers.
     V(door.u,.082,.456,door.w+.4,.018,.31,gilt)
    }else if(p.type==='pass'||p.type==='lift'){
     const u=door.u+Math.min(s.w*.33,5.35),v=1.64;
     V(u,.095,v,.72,.17,.61,stone);V(u,.98,v,.13,1.86,.16,frame);V(u,1.58,v,.59,.94,.12,accent)
     banner(detail,s,u,1.58,v+.076,.54,.88,p,'room',[p.type==='pass'?'КАРТЫ':'ПЛАТО',p.type==='pass'?'СКИ-ПАСС':'К КАБИНАМ'])
    }
    for(const side of [-1,1]){
     const leaf=[]
     const leafW=door.w/2
     const mesh=(off,y,v,w,h,d,mat)=>leaf.push({m:direct(shell,s,door.u+off,y,v,w,h,d,mat),off,v})
     mesh(side*leafW/2,1.53,.206,leafW-.072,2.69,.041,glazing)
     for(const j of [-1,1])mesh(side*leafW/2+j*(leafW/2-.048),1.53,.233,.068,2.8,.056,frame)
     for(const y of [.18,1.01,2.88])mesh(side*leafW/2,y,.237,leafW-.038,.065,.062,frame)
     mesh(side*.162,1.19,.277,.065,.238,.079,gilt)
     door.panels.push({leaf,side})
    }
   }
  }
  // Thin ceiling over the visitor level gives a real room rather than a shell visible from below.
  if(decor)decor.canopy.side=T.DoubleSide
  const roofLine=high?3.55:Math.min(3.4,h-.24)
  slab(p.p,roofLine,decor?.canopy??ceiling,4)
  const pad=(u,v,a,b)=>[e.at(u-a/2,v-b/2),e.at(u+a/2,v-b/2),e.at(u+a/2,v+b/2),e.at(u-a/2,v+b/2)].every(q=>inside(p.p,...q))
  const box=(u,y,v,a,b,c,m)=>block(interior,e,u,y,v,a,b,c,m)
  const cylinder=(u,y,v,a,b,c,m)=>block(interior,e,u,y,v,a,b,c,m,0,0,round)
  const stop=(u,v,w,h)=>{if(pad(u,v,w,h))p.blockers.push({u,v,w,h})}
  const board=(u,y,v,w,h,lines)=>{
   box(u,y,v-.048,w+.075,h+.063,.12,frame)
   banner(interior,e,u,y,v+.025,w,h,p,'room',lines)
  }
  const bench=(u,v,w)=>{if(!pad(u,v,w,.64))return
   stop(u,v,w,.65)
   box(u,.455,v,w,.106,.62,casework);box(u,.80,v-.27,w,.36,.095,soft)
   for(let k=0,n=Math.max(2,Math.round(w/.67));k<n;k++){
    const s=w/n,x=u-w*.5+(k+.5)*s;box(x,.535,v+.025,s-.044,.077,.49,soft);box(x,.797,v-.213,s-.041,.305,.072,felt)
   }
   for(const s of [-1,1]){box(u+s*(w*.5-.10),.255,v,.09,.49,.58,frame);box(u+s*(w*.5-.12),.61,v,.05,.074,.49,gilt)}
   for(let x=u-w*.5+.65;x<u+w*.5-.4;x+=.63)box(x,.516,v,.028,.015,.57,frame)
  }
  const kiosk=(u,v)=>{
   if(!pad(u,v,.59,.44))return
   stop(u,v,.63,.51);box(u,.69,v,.52,1.26,.40,accent);box(u,.17,v,.65,.124,.57,frame)
   box(u,1.28,v,.58,.47,.249,frame);board(u,1.32,v+.14,.47,.33,p.type==='pass'?['СКИ-ПАСС','Терминал']:['ИНФО','Маршруты'])
   if(p.type==='pass')p.stations.push({label:'Терминал ски-пассов',at:e.at(u,v+.60)})
  }
  const counter=(u,v,w,label)=>{
   if(!pad(u,v,w,.73))return false
   stop(u,v,w,.82);box(u,.57,v,w,1.06,.71,decor?.panel??accent);box(u,1.14,v,w+.08,.092,.87,decor?.support??casework)
   for(let k=-w/2+.17;k<w/2-.12;k+=p.type==='court'?.122:.38)box(u+k,.69,v+.371,p.type==='court'?.031:.017,.69,.03,decor?.stripe??timber)
   box(u,.171,v+.36,w,.071,.074,gilt)
   for(const s of [-1,1]){
    box(u+s*w*.31,1.36,v-.06,.40,.36,.10,frame);box(u+s*w*.31,1.37,v+.002,.33,.25,.032,nightStatus)
    box(u+s*w*.31,1.21,v+.25,.25,.029,.18,steel)
   }
   if(plan){board(u,2.44,v-.26,Math.min(2.05,w),.42,[label]);for(const q of [-.58,.58])box(u+q,(roofLine+2.65)*.5,v-.26,.024,roofLine-2.65,.024,decor.support)}
   else if(p.type==='bus'){
    box(u,2.38,v-.3,2.82,.5,.10,skin)
    const label=texture(896,160,c=>{
     c.fillStyle='#183939';c.fillRect(0,0,896,160)
     c.fillStyle='#ffe5ae';c.font='600 74px Segoe UI';c.textAlign='center';c.fillText('Справочная',448,105)
    })
    const face=new T.Mesh(new T.PlaneGeometry(2.8,.5),new T.MeshBasicMaterial({map:label}))
    const [x,z]=e.at(u,v-.236);face.position.set(x,2.38,z);face.rotation.y=e.angle;interior.add(face)
   }
   else if(p.type!=='coffee')board(u,2.12,v-.28,Math.min(2.61,w),.76,[label,'Стойка обслуживания'])
   p.service=e.at(u,v+1.28)
   p.stations.push({label,at:p.service})
   if(pad(u,v-.99,.59,.48))p.clerks.push({u,v:v-.98,role:label})
   return true
  }
  const roomBoard=Math.min(d-.18,4.25)
  const wallRows={bus:['ОТПРАВЛЕНИЯ','A   ·   Ж/Д вокзал','B   ·   Роза Молл','Табло рейсов  /  E'],pass:['СКИ-ПАСС','01   ·   Дневной пропуск','02   ·   Помощь гостям','Приложите карту'],lift:['К КАБИНАМ  →','Роза Долина · Роза Плато','Зона ожидания','Держите проход свободным'],locker:['ХРАНЕНИЕ','Шкафчики 01–12','Скамьи для переобувания','Не оставляйте вещи в проходе'],rent:['ПРОКАТ','Лыжи   /   Сноуборд','Ботинки   /   Шлемы','Подбор по росту и размеру'],court:['МЗЫМТА ДВОР','Керамика · дерево','Текстиль и подарки','Зимняя ярмарка'],coffee:['КАРТА КОФЕ','Капучино   /   Эспрессо','Шоколад   /   Чай','Стойка заказа']}
  const bu=m, bv=p.type==='bus'?-7.42:-roomBoard-.55
  if(!plan&&pad(bu,bv,2.98,.32)&&p.type!=='coffee'){
   if(p.type==='bus'){
    const cv=document.createElement('canvas');cv.width=768;cv.height=384
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=6
    const z=e.at(bu,bv+.026),obj=new T.Mesh(new T.PlaneGeometry(3.68,1.61),new T.MeshBasicMaterial({map:tex,toneMapped:false}))
    obj.position.set(z[0],2.25,z[1]);obj.rotation.y=e.angle;interior.add(obj);box(bu,2.25,bv-.039,3.79,1.73,.113,frame)
    busMonitor={c:cv.getContext('2d'),tex};monitor(busMonitor,0)
   }else board(bu,2.57,bv,Math.min(3.3,e.w*.35),1.31,wallRows[p.type])
   if(p.type!=='bus')box(bu,1.02,bv-.05,3.12,.076,.21,gilt)
  }
  for(let v=-1.31;v>-d-1;v-=(p.type==='bus'?2.33:2.74))for(const du of (plan||p.type==='coffee'||p.type==='bus'?[]:[-4,2.97])){
   const u=m+du;if(!pad(u,v,1.73,.26))continue
   box(u,3.22,v,1.70,.052,.14,frame);box(u,3.181,v,1.49,.025,.078,bulb)
   box(u,3.26,v,1.72,.075,.155,gilt)
  }
  // Floor route stays centred, clear of counters and door leaves.
  if(p.type==='bus'||p.type==='lift')for(let v=-.78;v>-Math.min(3.25,d);v-=.30)if(pad(m,v,.80,.13))box(m,.095,v,.77,.009,.024,feature)
  box(m,.100,-.45,Math.min(2.12,p.portal.w-.22),.025,.80,felt)
  if(plan){
   // The authored programme below owns the plan; do not seed furniture from the old template.
  }else if(p.type==='bus'){
   const oak=mat(0xa47048,.66,.34),green=mat(0x174241,.56,.23)
   const sand=mat(0xe4d6b9,.74,.28)
   p.lamps=[[-5,-3.68],[0,-4],[5,-3.68],[-5,-8.31],[5,-8.15]].map(([u,v])=>{
    const [x,z]=e.at(m+u,v)
    return [x,2.54,z]
   })
   // Public concourse, covered departure board and the deeper eastern waiting bay.
   for(let i=-43;i<=43;i++){
    const u=m+i*.21
    let length=0
    while(length<23.65&&pad(u,-length-.49,.18,.46))length+=.42
    if(length<.5)continue
    box(u,3.31,-length/2,.158,.144,length,oak)
    if(i%12===0)box(u,3.22,-length/2,.08,.034,length-.2,bulb)
   }
   for(const side of [-1,1]){
    for(let i=0;i<3;i++){
     const u=m+side*(2.42+i*1.85),v=-3.75
     cylinder(u,2.99,v,.018,.57,.018,frame)
     cylinder(u,2.68,v,.24,.22,.24,green)
     cylinder(u,2.56,v,.218,.041,.218,bulb)
    }
    const u=m+side*1.41
    box(u,.096,-3.18,.082,.015,5.82,gilt)
    box(u+side*.14,.096,-3.18,.036,.015,5.82,green)
   }
   box(m,1.69,-7.68,4.78,3.31,.32,green)
   box(m,1.1,-7.39,4.65,.1,.43,oak)
   stop(m,-7.58,4.78,.65)
   for(const x of [-2.24,2.24])box(m+x,1.71,-7.48,.062,3.2,.06,gilt)
   for(const x of [-6.3,-3.64]){
    bench(m+x,-2.0,2.55)
    bench(m+x,-4.65,2.55)
   }
   const u=m+5.04,v=-5.86
   counter(u,v,4.34,'Справочная')
   box(u,.69,v+.393,4.28,.84,.046,oak)
   for(let j=-20;j<=20;j++)box(u+j*.101,.69,v+.434,.056,.77,.059,casework)
   box(u,1.146,v,4.52,.109,.89,sand)
   for(const x of [-.81,.81])box(u+x,2.71,v-.31,.038,1.19,.051,frame)
   for(const x of [-6.68,5.04]){
    const z=x<0?-10.88:-10.25
    const w=x<0?3.86:5.5
    box(m+x,1.69,z,w+.18,3.31,.26,green)
    stop(m+x,z,w+.18,.3)
    const art=texture(960,600,c=>alpinePrint(c,x<0?3:1))
    const print=new T.Mesh(new T.PlaneGeometry(w,2.73),new T.MeshBasicMaterial({map:art}))
    const [px,pz]=e.at(m+x,z+.149)
    print.rotation.y=e.angle;print.position.set(px,1.72,pz);interior.add(print)
   }
   for(const [x,z] of [[-7.99,-1.23],[7.88,-1.17],[-2.64,-6.35],[2.66,-6.35],[7.67,-8.82]]){
    const u=m+x
    stop(u,z,.68,.68)
    cylinder(u,.43,z,.32,.69,.32,green)
    cylinder(u,.77,z,.34,.05,.34,gilt)
    for(let j=0;j<9;j++)block(interior,e,u+.16*Math.cos(j*2),.99+j*.055,z+.14*Math.sin(j*2),.086,.36,.091,green,j,j*.21-.78,sphere)
   }
   for(const x of [-4.92,4.94])p.stations.push({label:'Расписание автобусов',at:e.at(m+x,-3.24)})
   p.stations.push({label:'Ближайшие отправления',at:e.at(m,-6.19)})
  }else if(p.type==='lift'){
   for(const side of [-1,1]){
     bench(m+side*5.9,-2.2,2.55)
     for(let i=0;i<3;i++){
      const u=m+side*2.84,v=-2.35-i*.83
      if(!pad(u,v,.21,.19))continue
      cylinder(u,.48,v,.040,.93,.040,steel);cylinder(u,.074,v,.111,.071,.111,frame)
      if(i)box(u,.81,v+.415,.035,.08,.84,gilt)
     }
   }
   kiosk(m-2.24,-.90)
   for(const u of [m+4.63,m-4.63]){
    if(counter(u,-Math.min(4.8,d+.12),3.12,'СПРАВОЧНАЯ'))break
   }
  }else if(p.type==='locker'){
   if(!counter(m-3.55,-4.56,1.91,'ПРИЁМ БАГАЖА'))counter(m+3.55,-4.22,1.92,'ПРИЁМ БАГАЖА')
  }else if(p.type==='rent'){
   counter(m,-Math.min(d+.37,4.90),2.83,'ПОДБОР');
  }else if(p.type==='coffee'){
   counter(m+2.18,-2.81,3.84,'Бариста')
  }else{
   if(!counter(m+3.86,-Math.min(5.75,d+.45),2.49,'МАСТЕРСКАЯ'))counter(m+2.63,-3.72,2.29,'КЕРАМИКА')
  }
  // Real merchandise routes: place along window edges and the deeper wings.
  // Protect the entry lane even if a room has a concave side and a narrow bay.
  const putKit=(name,u,v,w,d,scale=1,turn=0,y=.088,solid=true)=>{
   const a=w*scale,b=d*scale,swap=Math.abs(Math.sin(turn))>.7,ww=swap?b:a,dd=swap?a:b
   if(!pad(u,v,ww+.08,dd+.08))return false
   if(solid&&(!plan&&Math.abs(u-m)<1.18+ww/2&&v>-9.2||p.blockers.some(q=>Math.abs(u-q.u)<(ww+q.w)*.5+(plan?.035:.32)&&Math.abs(v-q.v)<(dd+q.h)*.5+(plan?.04:.46))))return false
   if(solid&&p.clerks.some(q=>Math.abs(u-q.u)<ww*.5+.43&&Math.abs(v-q.v)<dd*.5+.52))return false
   p.models.push({name,u,v,y,scale,turn})
   if(solid)stop(u,v,ww,dd)
   return true
  }
  const slot=(name,gu,v,w,d,scale=1,turn=0,y=.088,solid=true)=>{
   for(const dx of [0,.41,-.41,.85,-.85,1.34,-1.34])if(putKit(name,gu+dx,v,w,d,scale,turn,y,solid))return true
   return false
  }
  if(plan){
   const outline=p.p.map(pt=>{const [u,v]=e.local(...pt);return [u-m,-v]})
   const sizes={SkiRack:[1.78,.66],BoardRack:[1.78,.66],FittingWall:[1.83,.59],FittingBench:[1.75,.55],Lockers:[2.07,.61],
    Luggage:[1.25,.47],CeramicsShelf:[1.78,.52],TextileShelf:[1.78,.52],CraftIsland:[1.44,.98],ParcelStack:[.70,.50],PendantCluster:[1.59,.42],WaitSeats:[2.06,.59],PassDisplay:[1.65,.55]}
   const zones=plan.zones.map(z=>clipZone(z,outline));p.programme={title:plan.name,zones:zones.map(z=>[z.id,z.title]),targets:plan.targets,fixtures:0,requested:plan.furniture.length}
   for(const [i,z] of zones.entries())if(z.points.length>=3){
    const points=z.points.map(([x,d])=>e.at(m+x,-d)).filter(([x,y])=>Number.isFinite(x+y))
    if(points.length>=3)slab(points,.088+i*.0011,decor[z.finish],z.finish==='fit'?3.25:4.1).receiveShadow=true
   }
   const panel=(x,d,w,t,kind)=>{
    const u=m+x,v=-d
    if(!pad(u,v,w,t))return
    stop(u,v,w,t)
    const tall=kind==='service'?2.71:kind==='privacy'?2.13:1.60
    box(u,.089+tall*.5,v,w,tall,t,kind==='service'?decor.support:decor.panel)
    box(u,tall+.107,v,w+.022,.045,t+.063,decor.stripe)
    for(let x=-w*.5+.25;x<w*.5-.12;x+=.44)box(u+x,tall*.50+.11,v+t/2,.032,tall-.06,.028,decor.stripe)
    if(kind==='service')box(u,tall-.47,v+t*.52,w*.88,.41,.032,glazing)
   }
   for(const [x,d,w,t,kind] of plan.partitions)panel(x,d,w,t,kind)
   for(const [x,v,w,label] of plan.counters)counter(m+x,-v,w,label)
   if(plan.counters.length>2&&p.clerks.length>3)p.clerks.splice(3)
   for(const [x,v] of plan.kiosks??[])kiosk(m+x,-v)
   for(const [i,[a,b,d]] of (plan.queue??[]).entries()){
    const left=m+a,right=m+b,v=-d,walkGap=1.42
    // Partial rails leave alternating entrances for the serpentine queue.
    for(const [u1,u2] of [i%2?[left+walkGap,right]:[left,right-walkGap]]){
     if(!pad((u1+u2)*.5,v,u2-u1,.14))continue
     box((u1+u2)*.5,.921,v,u2-u1,.065,.074,decor.stripe)
     stop((u1+u2)*.5,v,u2-u1,.12)
     for(let i=0;i<=3;i++){
      const u=mix(u1,u2,i/3)
      cylinder(u,.508,v,.045,.914,.045,steel)
      cylinder(u,.105,v,.107,.064,.107,decor.support)
     }
    }
   }
   for(const [asset,x,d,turn,scale=1,y=.090] of plan.furniture){
    const size=sizes[asset];if(!size)continue
    if(putKit(asset,m+x,-d,size[0],size[1],scale,turn,y,asset!=='PendantCluster'))p.programme.fixtures++
   }
   for(const [x,d,label,sub] of plan.signs){
    const u=m+x,v=-d;if(!pad(u,v,1.48,.22))continue
    board(u,2.71,v,1.51,.49,[label,sub])
    for(const x2 of [-.53,.53])box(u+x2,(roofLine+2.94)/2,v,.022,roofLine-2.94,.022,decor.support)
   }
   for(let d=1.77;d<29;d+=p.type==='rent'?3.14:p.type==='locker'?3.30:p.type==='court'?2.77:4.35){
    for(const x of (p.type==='court'?[-6.3,-1.3,4.0,10.4,16.7,23.2]:p.type==='pass'?[-12.2,-5.1,1.3,8.1,14.3]:[-7.2,-2.6,2.1,6.5,10.1])){
     const u=m+x,v=-d,w=p.type==='court'?2.62:p.type==='pass'?3.65:2.20
     if(!pad(u,v,w+.22,.61))continue
     if(p.type==='court'){
      box(u,roofLine-.111,v,w,.18,.126,timber)
      if(Math.floor(d)%3===1)box(u,roofLine-.204,v,w*.72,.024,.075,decor.light)
     }else if(p.type==='rent'){
      box(u,roofLine-.107,v,w,.155,.096,decor.support)
      for(const offset of [-.59,0,.59]){
       cylinder(u+offset,roofLine-.251,v,.075,.173,.075,decor.support)
       cylinder(u+offset,roofLine-.349,v,.052,.021,.052,decor.light)
      }
     }else if(p.type==='locker'){
      box(u,roofLine-.067,v,w,.09,.125,decor.support)
      box(u,roofLine-.125,v,w-.13,.023,.059,decor.light)
     }else{
      box(u,roofLine-.111,v,w,.151,.58,decor.skin)
      box(u,roofLine-.196,v,w-.15,.028,.421,decor.light)
     }
    }
   }
   const publicActions={rent:{fitting:'Подбор ботинок',issue:'Выдача снаряжения',returns:'Возврат снаряжения'},locker:{bankA:'Шкафчики A',bankB:'Шкафчики B',change:'Хранение и переобувание'},court:{pottery:'Керамика',textile:'Текстиль',rightWing:'Ярмарочная выкладка'}}
   for(const [id,label] of Object.entries(publicActions[p.type]??{})){
    const [x,d]=plan.targets[id];p.stations.push({label,at:e.at(m+x,-d)})
   }
   p.programme.audit=auditProgram(outline,p.blockers,m,plan.targets)
  }else if(p.type==='bus'){
   for(const x of [-6.32,-3.78])slot('WaitSeats',m+x,-8.41,2.08,.63,1,Math.PI)
   for(const v of [-2.25,-8.14])slot('Luggage',m+6.52,v,1.28,.42)
   for(const v of [-12.84,-16.95,-21.33])slot('WaitSeats',m+7.86,v,2.08,.63,1,-Math.PI/2)
  }else if(p.type==='lift'){
   for(const s of [-1,1]){
    for(const v of [-1.22,-3.2,-5.79,-8.84,-11.72,-14.52])slot('WaitSeats',m+s*5.45,v,2.08,.63,1,-s*Math.PI/2)
    slot('Luggage',m+s*5.29,-1.56,1.28,.42)
    slot('PassDisplay',m+s*3.35,-5.24,1.58,.48)
   }
  }else if(p.type==='coffee'){
   // The cafe shares its back wall with the hotel. The counter faces the entrance.
   const wine=mat(0x793346,.72,.37),pine=mat(0x244d46,.68,.32),cream=mat(0xe7c8a0,.74,.41),wood=mat(0x704130,.51,.33)
   const lamp=new T.MeshBasicMaterial({color:0xffdf9c})
   const china=mat(0xf9e5bb,.42,.4),copper=mat(0xc8894c,.43,.3)
   p.lamps=[[-3.8,-2.5],[2.78,-2.27],[.12,-1.5],[-3.32,2.89],[3.23,2.89]].map(([u,v])=>{
    const [x,z]=e.at(m+u,v)
    return [x,2.52,z]
   })
   for(const x of [-4.69,-1.98,.47,2.78,5.19]){
    for(const v of [-1.05,-3.15]){
     cylinder(m+x,2.97,v,.014,.82,.014,wood)
     cylinder(m+x,2.63,v,.113,.149,.113,copper)
     block(interior,e,m+x,2.41,v,.18,.207,.18,lamp,0,0,sphere)
    }
   }
   for(let u=.17;u<w;u+=.29)box(u,3.32,-2.42,.103,.12,4.75,wood)
   box(m,1.74,-4.62,w,3.36,.15,pine)
   box(m,3.07,-4.48,w,.042,.12,lamp)
   box(m,.55,-4.47,w,.94,.21,wood)
   box(m,1.09,-4.39,w,.047,.17,gilt)
   for(const side of [-1,1]){
    const u=m+side*3.75
    box(u,.48,-.14,5.13,.82,.07,wine)
    box(u,.91,-.15,5.14,.081,.19,gilt)
    box(u,.54,.121,5.14,.83,.084,pine)
    for(let i=-15;i<=15;i++)box(u+i*.16,.53,.179,.075,.73,.046,wood)
    box(u,.961,.195,5.22,.071,.22,gilt)
    box(u,2.71,-.11,5.19,.056,.093,lamp)
    for(const dx of [-2.37,2.37])for(let j=0;j<6;j++)
     cylinder(u+dx+.068*(j-2.5),2.06,-.26,.053,2.20,.07,j%2?wine:wood)
   }
   function print(u,y,v,a,b,map){
    box(u,y,v-.062,a+.109,b+.106,.10,gilt)
    const face=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({map}))
    const [x,z]=e.at(u,v);face.rotation.y=e.angle;face.position.set(x,y,z);interior.add(face)
   }
   const mural=texture(1536,384,c=>{
    const sky=c.createLinearGradient(0,0,0,384)
    sky.addColorStop(0,'#61617e');sky.addColorStop(1,'#ffd498')
    c.fillStyle=sky;c.fillRect(0,0,1536,384)
    c.fillStyle='#ffe6ac';c.beginPath();c.arc(980,122,76,0,7);c.fill()
    for(let i=0;i<4;i++){
     c.fillStyle=['#fed8bb','#a18295','#604b67','#2b3943'][i]
     c.beginPath();c.moveTo(0,384)
     for(let x=0;x<=1536;x+=8){
      const h=154+i*58+64*Math.sin(.007*x+i*.82)+29*Math.sin(x*.017+i)+12*Math.cos(x*.07)
      c.lineTo(x,h)
     }
     c.lineTo(1536,384);c.fill()
    }
    for(let j=0;j<133;j++){
     const x=j*12,h=53+42*Math.sin(j*.35)+39*Math.cos(j*7)
     c.fillStyle='#1d3033';c.beginPath();c.moveTo(x,345-h);c.lineTo(x-23,384);c.lineTo(x+23,384);c.fill()
    }
   })
   print(m-3.18,2.117,-4.49,5.76,1.47,mural)
   const menu=texture(960,440,c=>{
    c.fillStyle='#34232d';c.fillRect(0,0,960,440);c.textAlign='center';c.fillStyle='#ffe1b4'
    c.font='italic 84px Georgia';c.fillText('Лаванда',480,108)
    c.font='46px Georgia'
    for(const [i,line] of ['Эспрессо    ·    Капучино','Горячий шоколад','Чай с чабрецом'].entries())c.fillText(line,480,208+74*i)
    c.strokeStyle='#deb979';c.lineWidth=4;c.strokeRect(16,16,928,408)
   })
   print(m+2.16,2.22,-4.49,3.08,1.41,menu)
   for(const u of [m+.155,m+4.99]){
    const span=u<m+1?.72:2.13
    for(const y of [1.18,1.77,2.36]){
     box(u,y,-4.32,span,.068,.37,wood)
     box(u,y-.02,-4.134,span,.029,.022,lamp)
     for(let j=0;j<Math.floor(span/.22);j++){
      const x=u-span*.5+.141+j*.22
      cylinder(x,y+.155,-4.30,.084,.24,.084,[cream,wine,copper][j%3])
      cylinder(x,y+.293,-4.30,.086,.038,.086,gilt)
      cylinder(x,y+.156,-4.30,.087,.076,.087,china)
     }
    }
   }
   const kit=bistro()
   const bit=(u,y,v,a,b,c,col,g,yaw,material)=>{
    const key=material.id+':'+col
    if(!finishes.has(key)){const f=material.clone();f.color.multiply(new T.Color(col));finishes.set(key,f)}
    block(interior,e,u,y,v,a,b,c,finishes.get(key),yaw,0,g)
   }
   const finishes=new Map()
   // A long upholstered banquette with loose chairs facing the mural.
   box(m-3.3,.36,-3.926,5.52,.44,.802,wine)
   box(m-3.3,.88,-4.243,5.52,1.05,.228,wine)
   for(let i=0;i<30;i++)cylinder(m-5.94+i*.182,.94,-4.13,.097,.827,.092,wine)
   stop(m-3.3,-3.99,5.52,.9)
   for(const du of [-4.89,-2.05]){
    const u=m+du
    kit.table(bit,u,-2.96,.087,0)
    kit.chair(bit,u,-2.023,.087,Math.PI)
    for(const a of [0,Math.PI])kit.setting(bit,u,-2.96,.087,a)
    stop(u,-2.96,1.19,1.18);stop(u,-2.023,.5,.52)
   }
   const b=p.clerks[0]
   if(b)putKit('Espresso',b.u-.36,b.v+.974,.87,.56,.90,Math.PI,1.185,false)
   // Brass rail and fluted bar continue into the pastry case.
   box(m+2.18,.65,-2.416,3.86,.94,.079,pine)
   for(let j=0;j<36;j++)box(m+.34+.105*j,.62,-2.363,.055,.823,.05,wood)
   box(m+2.18,1.076,-2.322,3.86,.036,.078,lamp)
   const u=m+4.97
   stop(u,-2.81,1.71,.85)
   box(u,.53,-2.81,1.71,.88,.85,pine)
   for(const y of [.97,1.25,1.56]){
    box(u,y,-2.81,1.75,.051,.83,cream)
    box(u,y-.023,-2.41,1.75,.028,.042,lamp)
    if(y>1.5)continue
    for(let j=0;j<6;j++){
     const x=u-.67+j*.269
     cylinder(x,y+.097,-2.62,.108,.13,.108,y>1?copper:wood)
     cylinder(x,y+.161,-2.62,.109,.041,.109,china)
     block(interior,e,x,y+.20,-2.62,.042,.035,.042,wine,0,0,sphere)
    }
   }
   for(const side of [-1,1])box(u+side*.846,1.26,-2.427,.04,.63,.045,gilt)
   box(u,1.26,-2.41,1.69,.61,.02,glazing)

  }
  if(!p.clerks.length){
   for(const [u,v] of [[m+2.6,-3.51],[m-2.6,-3.51],[m+1.95,-2.73],[m-1.95,-2.73]])if(putKit('ParcelStack',u,v+.48,.76,.49,.85)){
    p.clerks.push({u,v,role:'Сотрудник'});break
   }
  }
  // A second attendant in the busiest destinations works at a separate display,
  // not at the same standing point as the cashier.
  if(['court','pass','rent'].includes(p.type))for(const v of [-6.16,-4.75,-7.92]){
   const u=m-(p.clerks[0]?.u<m?-3.03:3.03)
   if(pad(u,v,.66,.62)&&!p.blockers.some(q=>Math.abs(q.u-u)<q.w*.5+.37&&Math.abs(q.v-v)<q.h*.5+.38)){p.clerks.push({u,v,role:'Консультант'});break}
  }
  p.service??=e.at(m,-1.86)
  p.entryService=e.at(m,-1.98)
  // Roof standing seams and snow guard ribs; instance batches stay grouped by material.
  if(pad(m,-Math.min(2.0,d*.36),Math.min(e.w*.75,10.1),2.04)){
   const v=-Math.min(2.0,d*.36)
   block(detail,e,m,h+.16,v,Math.min(e.w*.75,10),.26,2.03,metalRoof)
   block(detail,e,m,h+.317,v,Math.min(e.w*.75,10)+.08,.07,1.99,snow)
   for(let i=-9;i<=9;i++)block(detail,e,m+i*.5,h+.365,v,.031,.06,2.01,steel)
  }
  for(const {group,m,geo,matrices} of buckets.values()){
   const obj=new T.InstancedMesh(geo,m,matrices.length)
   matrices.forEach((mx,i)=>obj.setMatrixAt(i,mx))
   obj.computeBoundingSphere();obj.receiveShadow=group!==interior&&m!==glass;group.add(obj)
  }
 }
 all.forEach(build)
 const town=define({id:'town-hall',type:'hall',title:'Ратуша',sub:'Площадь Роза',edge:0,door:3.06},landmark.footprint)
 town.brand={shift:[0,3600]}
 town.shell=new T.Group();town.detail=new T.Group();town.interior=new T.Group()
 hall.add(town.shell)
 town.blockers=landmark.fixtures
 town.lamps=[-17,-9,-1,7,15].map(x=>[x,3.06,-26.44])
 town.entryService=[-1,-21.6]
 town.stations=[{label:'Макет долины',at:[-1,-24.35]},{label:'Механизм часов',at:[-1,-31.5]}]
 for(const s of [-1,1]){
  for(const x of [7,13,18])town.stations.push({label:'Горные панорамы',at:[-1+s*x,-29.2]})
 }
 for(const side of [-1,1]){
  const leaf=[]
  function panel(off,y,w,h,d,material){
   const m=new T.Mesh(cube,material)
   m.scale.set(w,h,d);m.position.set(off-1,y,-19.15)
   town.shell.add(m);leaf.push({m,off,v:.012})
  }
  const u=side*.765
  panel(u,1.46,1.49,2.76,.05,glass)
  for(const x of [-.729,.729])panel(u+x,1.46,.074,2.8,.1,timber)
  for(const y of [.24,1.02,2.78])panel(u,y,1.53,y<.5?.30:.09,.13,timber)
  panel(side*.18,1.38,.05,.61,.17,gilt)
  town.portal.panels.push({leaf,side})
 }
 all.push(town)
 hydrateResortAssets(all.filter(p=>p!==town)).then(stats=>{assetStatus={...stats,state:'ready'}}).catch(e=>{assetStatus={placements:0,state:'error'};console.error(e)})
 const crew=new Map()
 const button=document.createElement('button');button.id='resortService';button.className='glass';button.hidden=true;document.getElementById('app').append(button)
 let active=null,activeStation=null,current=null,day=0,latestClock=0,identity='guest'
 const ticketsKey=()=> 'lolztown:service:'+identity
 const read=()=>{try{return JSON.parse(localStorage.getItem(ticketsKey()))??{}}catch{return {}}}
 function save(d){try{localStorage.setItem(ticketsKey(),JSON.stringify(d));return true}catch{return false}}
 let modal
 function activate(){
  if(!active||document.querySelector('dialog[open]'))return false
  if(active.type==='bus'){document.getElementById('valleyTimetable').click();return true}
  const chosen=active, station=activeStation
  modal?.remove();modal=document.createElement('dialog');modal.id='resortCounter'
  const form=document.createElement('form');form.method='dialog';const close=document.createElement('button');close.textContent='Закрыть';form.append(close)
  const tag=document.createElement('small');tag.textContent=chosen.sub
  const title=document.createElement('h2');title.textContent=chosen.title
  modal.append(form,tag,title)
  if(station){const location=document.createElement('small');location.textContent='Зона: '+station.label;modal.append(location)}
  const [opens,closes]=chosen.brand.shift;const duty=latestClock>=opens&&latestClock<closes
  const shift=document.createElement('p');shift.textContent=duty?chosen.brand.clerk+' · сотрудник зала':'Ночная смена · дежурный сотрудник';if(chosen!==town)modal.append(shift)
  for(const t of menuData[chosen.type]){const line=document.createElement('p');line.textContent=t;modal.append(line)}
  const group=document.createElement('div');group.className='resortChoices'
  const result=document.createElement('output')
  const action=(text,cb)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=cb;group.append(b);return b}
  const info=()=>{
   const d=read()
   if(chosen.type==='pass')result.textContent=d.pass===day?'Ски-пасс · выдан на сегодня.':'Дневная карта ещё не оформлена.'
   if(chosen.type==='locker')result.textContent=d.locker?'Забронирован шкафчик '+d.locker+'.':'Нет забронированного шкафчика.'
   if(chosen.type==='rent')result.textContent=d.rent?'Выбран комплект: '+d.rent+'.':'Комплект ещё не выбран.'
  }
  if(chosen===town){
   action('Башенные часы',()=>{result.textContent='Сейчас '+String(Math.floor(latestClock/150)).padStart(2,'0')+':'+String(Math.floor(latestClock*.4)%60).padStart(2,'0')+'. Все четыре циферблата показывают время города.'})
   action('Как пройти к ярмарке',()=>{result.textContent='Выйдите на площадь, обойдите ель и перейдите реку по Романову мосту. Слева на набережной — торговые ряды и прокат.'})
   action('Афиша и транспорт',()=>{modal.close();document.getElementById('valleyTimetable').click()})
  }
  if(chosen.type==='pass')action('Получить гостевой ски-пасс',()=>{const d=read();d.pass=day;if(save(d))info();else result.textContent='Браузер не сохранил карту.'})
  if(chosen.type==='locker'){
   for(const n of ['01','02','03','04','05','06','07','08','09','10','11','12'])action(n,()=>{const d=read();d.locker=n;if(save(d))info()})
   action('Освободить',()=>{const d=read();delete d.locker;if(save(d))info()})
  }
  if(chosen.type==='court')for(const [name,items] of [['Керамика','Пиала с зелёной глазурью · высокая глиняная ваза · чашка с ручкой'],['Текстиль','Сложенные шерстяные пледы · тканые дорожки'],['Дерево','Подносы из ясеня · ящики из вощёного дуба']])action(name,()=>{result.textContent=items})
  if(chosen.type==='rent')for(const text of ['Лыжный','Сноуборд','Детский'])action(text,()=>{const d=read();d.rent=text;if(save(d))info()})
  info();modal.append(group,result);document.body.append(modal);modal.showModal();return true
 }
 button.onclick=activate
 function collision(x,z,r,eye){
  for(const p of all){
   const [u,v]=p.f.local(x,z)
   if(p===town&&(Math.abs(x+1)>23||z> -17||z< -35))continue
   if(p!==town&&(u< -10||u>p.f.w+12||Math.abs(v)>44))continue
   for(const e of p.edges){
    const [s,t]=e.local(x,z)
    if(s< -r||s>e.w+r||Math.abs(t)>r+.095)continue
    const door=p.portals.find(p=>p.e===e)
    if(!door||Math.abs(s-door.u)>door.w*.5-r-.036||(!eye&&door.open<.70))return false
   }
   if(inside(p.p,x,z)){
    if(!eye&&p.blockers.some(f=>Math.abs(u-f.u)<f.w/2+r&&Math.abs(v-f.v)<f.h/2+r))return false
    return true
   }
   if(p.portals.some(q=>{const [u,v]=q.e.local(x,z);return Math.abs(u-q.u)<q.w*.5-r&&v>=0&&v<1.14}))return true
  }
  return null
 }
 function region(x,z){return all.find(p=>inside(p.p,x,z))??null}
 function tick(t,night,eye,player,film=false){
  warm.color.setScalar(night?1.35:.97)
  wall.emissiveIntensity=night?.34:.20;tile.emissiveIntensity=night?.47:.27
  let nearest=Infinity;active=null;activeStation=null
  current=player&&region(player.x,player.z)
  for(const p of all){
   const dist=H(eye.x-p.center[0],eye.z-p.center[1],eye.y*.45)
   p.shell.visible=dist<240
   p.detail.visible=dist<(window.ride.economy?55:95)
   p.interior.visible=dist<(window.ride.economy?26:67)
   for(const door of p.portals){
   const xy=player&&door.e.local(player.x,player.z)
   const wanted=xy&&Math.abs(xy[0]-door.u)<door.w*.5+.71&&Math.abs(xy[1])<2.28?1:0
   door.open+=clamp(wanted-door.open,-.106,.092)
   for(const {side,leaf} of door.panels)for(const {m,off,v} of leaf){
    const q=door.e.at(door.u+off+side*door.w*.489*door.open,v)
    m.position.x=q[0];m.position.z=q[1]
   }
   }
   if(player&&current===p&&!film){
    const distances=[...p.stations,{label:hints[p.type],at:p.entryService}]
    for(const loc of distances){const d=H(loc.at[0]-player.x,loc.at[1]-player.z)
     if(d<2.48&&d<nearest){active=p;activeStation=loc;nearest=d}
    }
   }
  }
  button.hidden=!active
  if(active){const label='E · '+(activeStation?.label??hints[active.type]);if(button.textContent!==label)button.textContent=label}
 }
 function workCrew(residents,eye,clock,make){
  const near=all.filter(p=>p!==town&&p.interior.visible&&H(p.center[0]-eye.x,p.center[1]-eye.z,eye.y*.7)<39)
  const seconds=((clock%3600)+3600)%3600;latestClock=seconds
  for(const [room,staff] of crew)if(!near.includes(room))for(const a of staff){a.model.visible=false;a.shadow.visible=false}
  for(const p of near){
   const [open,close]=p.brand.shift
   const on=(seconds>=open&&seconds<close)
   if(!crew.has(p)&&residents?.length){
    const k=Object.keys(identities).indexOf(p.type)
    crew.set(p,p.clerks.map((person,i)=>{
     const n=residents[(k*3+i*2)%residents.length]
     const appearances={bus:['npc-1','npc-3'],pass:['npc-4','npc-5'],lift:['npc-5','npc-2'],locker:['npc-7','npc-3'],rent:['npc-0','npc-6'],court:['npc-6','npc-7'],coffee:['npc-2','npc-0']}
     const a=make({...n,appearance:appearances[p.type][i],lookVersion:2,id:'resort-shift-'+p.type+'-'+i,name:i?'Консультант':p.brand.clerk},4+i)
     a.working=true;a.uniform=p.brand.uniform;a.dress(true);return a
    }))
   }
   const staff=crew.get(p)??[]
   staff.forEach((actor,i)=>{
    const dest=p.clerks[i], t=seconds*.36+i*1.8, beat=Math.sin(t*1.52)
    const work=i===0&&Math.sin(t*.30)>(on?.30:.59)
    const [x,z]=p.f.at(dest.u+beat*(i?.14:.15),dest.v)
    const {model,parts}=actor
    model.visible=on||i===0;actor.shadow.visible=false
    if(!model.visible)return
    model.position.set(x,.089,z);model.rotation.y=p.f.angle+(i?.19:0)+Math.sin(t*.52)*.16
    if(parts.Head)parts.Head.rotation.y=Math.sin(t*.51)*.13
    if(parts.Torso)parts.Torso.rotation.x=.027+(work?.10:0)
    for(const s of ['L','R']){
     if(parts['Arm'+s])parts['Arm'+s].rotation.set(work?-.39+.12*beat:.06+.04*beat,0,s==='R'?.16:-.16)
     if(parts['Elbow'+s])parts['Elbow'+s].rotation.x=work?-.77+.22*beat:-.18
    }
   })
  }
 }
  const cameras=all.map(p=>{
  const special=p.type==='coffee'
  const look=p.f.at(p.mid,p.type==='bus'||special?3.5:-.15)
  const out=p.f.at(p.mid+(special?0:Math.min(3.8,p.f.w*.24)),special?20.5:Math.min(11.9,p.f.w*.82))
  return {id:p.id,title:p.title,walk:p.outer,inside:p.center.slice(),portal:p.portal.e.at(p.portal.u),normal:[p.f.nx,p.f.nz],transfer:p.portals.slice(1).map(q=>q.e.at(q.u,1.6)),zones:p.programme?Object.fromEntries(Object.entries(p.programme.targets).map(([id,[x,d]])=>[id,p.f.at(p.mid+x,-d)])):null,camera:p===town?[-1,2.45,-15.65,0,2.1,10.6]:p.type==='bus'?[look[0],2.37,look[1],p.f.nx*7.9-p.f.dx*1.34,.49,p.f.nz*7.9-p.f.dz*1.34]:[look[0],special?2.02:2.75,look[1],out[0]-look[0],special?.31:p.type==='lift'?.41:1.38,out[1]-look[1]]}
 })
 return {collision,region,cameras,tick,activate,workCrew,proof:()=>({room:current?.id??null,active:active?.id??null,doors:all.map(p=>[p.id,+p.portal.open.toFixed(2)]),assets:assetStatus,layouts:all.map(p=>[p.id,p.models.length]),programmes:all.filter(p=>p.programme).map(p=>[p.id,p.programme]),staff:[...crew].map(([p,a])=>[p.id,a.filter(q=>q.model.visible).length])}),
  sync(v,id){
   const t=v?.tick??0;day=Math.floor(t/3600);if(id)identity=id
   const stamp=Math.floor(t/5);if(busMonitor&&stamp!==displayTime){displayTime=stamp;monitor(busMonitor,t)}
  }}
}

