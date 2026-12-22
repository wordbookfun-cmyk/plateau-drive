
import * as T from 'three'
import {cameraLooks} from './camera-looks.js?v=6'
import {alpineLight,driveResolution,installPointLightLoop} from './lighting.js?v=6'
import {valley} from './valley.js?v=6'
import {garage} from './drive.js?v=6'
import {valleySnow} from './highway-snow.js?v=6'

installPointLightLoop()
const ride=window.ride
ride.stage("Строим трассу")
await ride.frame()
const scene=new T.Scene(),renderer=new T.WebGLRenderer({antialias:!ride.touch}),camera=new T.PerspectiveCamera(60,1,.04,12000)
ride.watch(renderer);ride.singleTerrain=ride.compact||ride.touch&&!renderer.extensions.has("WEBGL_multi_draw"); document.body.append(renderer.domElement)
const profiles=['AUTO','LOW','HIGH']
const names=['Авто','Быстрая','Полная']
const query=new URLSearchParams(location.search)
let saved
try{saved=localStorage.getItem('drive.graphics')}catch{}
const choice=(query.get('quality')||saved||'AUTO').toUpperCase()
let profile=({AUTO:0,LOW:1,MEDIUM:1,HIGH:2,ULTRA:2})[choice]??0
let fast=profile===1||(ride.touch&&profile===0),frames=0,start=0,slow=0,strong=0,fps=0
const resolution=driveResolution()
 // Keep output stable across area changes. Don't react to isolated upload stalls.
 let strained=0,recovered=0,pixels=ride.saver?230000:ride.compact?312000:480000,windowAt=0,normal=0,late=0,good=0,previous=0
 function pace(ms){
  const dt=ms-previous;previous=ms
  if(!ride.touch||profile!==0||dt<=0||dt>220||!windowAt){
   normal=late=good=0;windowAt=ms;return
  }
  normal++;if(dt>21)late++
  if(ms-windowAt<930)return
  const hz=1000*normal/(ms-windowAt)
  strained=hz<43||late>normal*.54?strained+1:0
  recovered=hz>56&&late<normal*.10?recovered+1:0
  if(strained>=2||hz<28)ride.busy=true
  if(recovered>=10)ride.busy=false
  ride.reduced=ride.compact&&ride.busy
  good=hz>=57&&late<normal*.1?good+1:0
  let next=pixels
  if(late>normal*.26&&hz<51)next=Math.max(218000,Math.round(pixels*(hz<36?.72:.86)))
  else if(good>=7){next=Math.min(400000,Math.round(pixels*1.14));good=0}
  windowAt=ms;normal=late=0
  if(next!==pixels){pixels=next;pendingResize=true}
 }

let resizeTimer, pendingResize=true
function resize(){
 const w=innerWidth,h=innerHeight
 if(document.hidden||w<2||h<2||ride.lost){pendingResize=true;return}
 let ratio=profile===0?(ride.touch?Math.min(devicePixelRatio,Math.sqrt(pixels/(w*h))):resolution.ratio()):fast?(ride.touch?Math.min(.8,Math.sqrt(230000/(w*h))):.78):Math.min(devicePixelRatio,1.5)
 if(ride.touch)ratio=Math.min(ratio,Math.sqrt((profile===2?1050000:fast?480000:700000)/(w*h)))
 const canvas=renderer.domElement
 if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){
  renderer.setDrawingBufferSize(w,h,ratio)
  canvas.dataset.renderRatio=ratio.toFixed(2)
 }
 camera.aspect=w/h;camera.updateProjectionMatrix()
 pendingResize=false
}
function queueResize(){
 clearTimeout(resizeTimer)
 resizeTimer=setTimeout(()=>{pendingResize=true},240)
}
resize()
window.addEventListener('resize',queueResize)
document.addEventListener('fullscreenchange',queueResize)
window.addEventListener('pageshow',queueResize)
document.addEventListener('visibilitychange',queueResize)
const tip=document.querySelector('#tip')
const sun=new T.DirectionalLight(0xffedd9,2.1),sky=new T.HemisphereLight(0xffffff,0x82879a,1.8),snow=valleySnow()
scene.add(sun,sun.target,sky,snow)

const town=new T.Group();scene.add(town)
ride.economy=ride.touch&&fast
 ride.sheets=[]
 let baked=0
 function prepareSheets(d,all=false){
  if(!ride.sheets.length)return
  const end=performance.now()+.75
  if(d<960){
   while(baked<ride.sheets.length){
    ride.sheets[baked++].warm()
    if(!all&&performance.now()>end)break
   }
  }else if(d>1150){
   for(let n=0;n<5&&baked;n++)ride.sheets[--baked].release()
  }
 }
 const map=valley(town,new T.CanvasTexture(document.createElement('canvas')),false,true)
// Static road and terrain normals fit in normalized shorts. Share converted
 // attributes across all sectors, and leave skinning and dynamic meshes alone.
 if(ride.compact){
  const packed=new WeakMap()
  map.route.root.traverse(o=>{
   const g=o.geometry,a=g?.attributes.normal
   if(o.isBatchedMesh||!a||a.usage!==T.StaticDrawUsage||a.itemSize!==3||a.count<900||!a.isBufferAttribute||a.normalized||!(a.array instanceof Float32Array))return
   if(!packed.has(a)){
    const data=new Int16Array(a.array.length)
    for(let i=0;i<data.length;i++)data[i]=Math.round(Math.max(-1,Math.min(1,a.array[i]))*32767)
    packed.set(a,new T.BufferAttribute(data,3,true))
   }
   g.setAttribute('normal',packed.get(a))
  })
 }
 const graphics=document.createElement('button')
graphics.id='graphics'
graphics.title='Сменить качество мира · F3'
graphics.innerHTML='<kbd>F3</kbd><span></span><small></small>'
document.body.append(graphics)
const applyLook=cameraLooks(renderer,true)
function display(){
 const label=profile===0?'Авто · '+names[fast?1:2]:names[profile]
 graphics.querySelector('span').textContent='Графика · '+label
 if(fps)document.getElementById('stats').textContent=fps+' FPS  ·  '+renderer.domElement.width+' × '+renderer.domElement.height
 graphics.querySelector('small').textContent=fps?fps+' FPS':''
}
function applyGraphics(){
 const scale=fast?(ride.touch&&profile===1?.46:.55):profile===2&&choice==='ULTRA'?1.35:1
 ride.economy=ride.touch&&fast
 ride.lean=fast||profile===0
  ride.reduced=ride.compact&&(profile===1||profile===0&&ride.busy)
 map.route.setQuality(scale)
 scene.userData.fastGraphics=fast
 renderer.domElement.dataset.quality=fast?'economy':'cinematic'
 resize()
 frames=slow=strong=fps=0
 start=performance.now()
 display()
}
graphics.onclick=()=>{
 profile=(profile+1)%profiles.length
 fast=profile===1||(ride.touch&&profile===0)
 resolution.reset()
 try{localStorage.setItem('drive.graphics',profiles[profile])}catch{}
 if(query.has('quality')){
  const url=new URL(location.href)
  url.searchParams.delete('quality')
  history.replaceState(history.state,'',url)
 }
 graphics.blur()
 applyGraphics()
}
window.addEventListener('keydown',e=>{
 if(e.code==='F3'){e.preventDefault();if(!e.repeat)graphics.click()}
},true)
function monitor(ms){
 if(document.hidden||!start||ms-start>3000){start=ms;frames=0;slow=strong=0;return}
 frames++
 if(ms-start<1500)return
 fps=Math.round(1000*frames/(ms-start))
 start=ms
 frames=0
 display()
 if(ride.touch||profile!==0||map.route.district.pending){slow=strong=0;return}
 if(resolution.sample(fps))resize()
 slow=resolution.floor&&fps<28?slow+1:0
 strong=fps>=56?strong+1:0
 if((!fast&&slow>=3)||(fast&&strong>=8)){fast=!fast;applyGraphics()}
}
applyGraphics()
const credit=document.createElement('a')
credit.href='https://www.openstreetmap.org/copyright';credit.textContent='© OpenStreetMap contributors · Copernicus DEM'
credit.target='_blank';credit.rel='noopener';credit.style.cssText='position:absolute;bottom:3px;left:6px;font:11px system-ui;color:white;text-shadow:0 1px 3px black;text-decoration:none'
credit.hidden=true
const p=new T.Vector3(),keys=new Set()
let board=false,yaw=0,night=false,last=performance.now()
const atmosphere=alpineLight()
const timeInput=document.createElement('input')
timeInput.type='time'
timeInput.title='Местное время · Y переключает день и ночь'
timeInput.style.cssText='position:fixed;bottom:65px;right:20px;background:#101923dc;color:white;color-scheme:dark;padding:8px;border:0;border-radius:8px;font:15px system-ui'
timeInput.hidden=true;document.body.append(timeInput)
timeInput.value=new URLSearchParams(location.search).get('time')||'12:24'
if(!timeInput.value)timeInput.value='12:24'
scene.fog=new T.Fog(0xc0d6e9,16,1680)
function setClock(ms){
 const climate=atmosphere.update(timeInput.value,0,ms,sky,sun)
 scene.userData.plateauClimate=climate
 night=climate.night>=.5
 return climate.night
}
function light(){
 if(night!==(scene.userData.plateauClimate?.night>=.5))timeInput.value=night?'23:00':'12:24'
 setClock(performance.now())
 tip.textContent=night?'☀　День':'☾　Ночь'
 map.route.district.mountainLight(renderer,scene,camera,sun,sky,night,true)
}
timeInput.oninput=()=>{if(timeInput.value){setClock(performance.now());light()}}
timeInput.onkeydown=e=>{if(e.key==='Enter')timeInput.blur()}
setClock(0)
tip.onclick=()=>{night=!night;light()};light()
window.addEventListener('keydown',e=>{if(e.code==='KeyY'&&g.car&&!e.repeat)tip.click()},true)
const g=garage(scene,camera,renderer,map,{player:()=>p,begin(){},aim(){},face(a){yaw=a},seated(){keys.clear()},close(){g.show();if(g.car)yaw=Math.atan2(g.car.x-p.x,g.car.z-p.z)}})
const params=new URLSearchParams(location.search)
g.select.selectedIndex=Number(params.get('car')||0);g.place.selectedIndex=Number(params.get('road')||0)
window.addEventListener('keydown',e=>{keys.add(e.code);if(!e.repeat&&e.code==='KeyE'&&!g.active)board=true});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear())
renderer.domElement.onmousemove=e=>{if(!g.active&&e.buttons)yaw-=e.movementX*.004}
// Prime the two colour output variants before driving. No readPixels or
// synchronous shader status checks in the render loop.
async function prepareRoad(){
 if(!g.car)return
 const status=document.createElement('div')
 status.style.cssText='position:fixed;inset:0;display:grid;place-content:center;background:#101923;color:#f6dec1;font:500 15px system-ui;z-index:140'
 status.hidden=true
 const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 const eye=new T.Vector3(g.car.x,g.car.y+1.3,g.car.z)
 const target=new T.WebGLRenderTarget(1,1)
 const previous=renderer.getRenderTarget()
 try{
  ride.message.textContent='Подготовка маршрута…'
  await frame()
  prepareSheets(Math.hypot(Math.max(0,Math.abs(eye.x+270)-855),Math.max(0,Math.abs(eye.z)-210),eye.y),true)
  const roadside=map.works.prepare()
  map.tick(last*.001,night,eye,120+last*.001,null,camera,scene.userData.plateauClimate.night)
  const {district}=map.route
  for(let i=0;i<90&&district.pending;i++){
   if(i%4===0)await frame()
   district.tick(eye,last*.001,night,scene.userData.plateauClimate.night)
  }
  // Include off-axis materials. A camera turn or mirror can expose them instantly.
  const seen=new Set(),objects=[]
  function collect(o){
   if(!o.material||Array.isArray(o.material)||(o.isBatchedMesh&&!o.geometry.attributes.position))return
   const key=[o.material.id,o.isInstancedMesh,!!o.instanceColor,o.isSkinnedMesh,!!o.geometry?.attributes.color,!!o.geometry?.attributes.tangent].join('/')
   if(!seen.has(key)){seen.add(key);objects.push(o)}
  }
  // Decode the excavator, roller and stranded car before the first bend.
  // Their materials otherwise compile synchronously on first sight.
  const textures=new Set(ride.glazing)
  for(const group of await roadside)group.traverse(o=>{
   collect(o)
   if(group.visible&&o.material)for(const tex of Object.values(o.material))
    if(tex?.isTexture&&tex.image?.width&&!tex.isRenderTargetTexture)textures.add(tex)
  })
  // Prime the costly shared texture uploads before driving, not the hundreds of local signboards.
  if(!ride.touch)town.traverseVisible(o=>{
   const m=o.material
   if(!m||Array.isArray(m))return
   for(const tex of [m.map,m.normalMap,m.emissiveMap]){
    if(tex?.image?.width*tex?.image?.height>= (ride.touch?120000:245000)&&!tex.isRenderTargetTexture)textures.add(tex)
   }
  })
  let uploaded=0
  for(const texture of textures){
   renderer.initTexture(texture)
   if(++uploaded%(ride.touch?3:5)===0)await frame()
  }
  map.route.root.traverse(collect)
  if(ride.compact&&ride.groundExample)collect(ride.groundExample)
  for(const tree of ride.treeExamples)collect(tree)
  town.traverse(collect)
  map.shaderSamples().traverse(collect)
  district.samples().traverse(collect)
  const samples=new T.Group()
  samples.traverse=visit=>{for(const obj of objects)visit(obj)}
  ride.message.textContent='Подготовка отражений…'
  await frame()
  let mirrors
  try{
   renderer.setRenderTarget(target)
   mirrors=renderer.compileAsync(samples,camera,scene)
  }finally{renderer.setRenderTarget(previous)}
  await mirrors
  ride.message.textContent='Подготовка освещения и салона…'
  await frame()
  scene.traverseVisible(collect)
  if(!ride.compact)await renderer.compileAsync(samples,camera,scene)
  // Exercise the cold, off-axis draw path on the load screen, including
  // material uniforms and vertex arrays that compileAsync does not upload.
  if(ride.compact&&eye.x<=1390){
   // Warm the near shadow variants without visiting the entire valley.
   const startView=new T.PerspectiveCamera(50,1,.15,10)
   startView.position.copy(eye)
   startView.lookAt(eye.x+Math.cos(g.car.a),eye.y,eye.z+Math.sin(g.car.a))
   try{
    renderer.setRenderTarget(target)
    renderer.render(scene,startView)
   }finally{renderer.setRenderTarget(previous)}
  }
  if(eye.x>1390&&eye.z>680){
   const view=new T.PerspectiveCamera(83,1.6,.1,450)
   view.position.copy(eye)
   const shadow=renderer.shadowMap.autoUpdate
   try{
    renderer.setRenderTarget(target)
    renderer.shadowMap.autoUpdate=false
    for(let i=0;i<3;i++){
     await frame()
     if(ride.lost)break
     const a=g.car.a+2*Math.PI*i/3
     view.lookAt(eye.x+Math.cos(a),eye.y,eye.z+Math.sin(a))
     renderer.render(scene,view)
    }
   }finally{renderer.shadowMap.autoUpdate=shadow;renderer.setRenderTarget(previous)}
  }
 }finally{
  status.remove()
  target.dispose()
  start=last=performance.now()
 }
}
ride.stage("Загружаем автомобиль"); await g.startCar(); if(!g.car)throw Error("Не удалось загрузить автомобиль")
await prepareRoad()
// Queue uploads by proximity. Free only private static valley textures
 // when back in the mountains. Shared surfaces remain ready for the road.
 const worksMaps=map.works.maps()
  const lower=town.getObjectByName('Valley')
 const localMaps=new Set(),shared=new Set()
 function markTextures(object,set){
  const mat=object.material
  if(!mat)return
  for(const tex of [mat.map,mat.emissiveMap,mat.normalMap,mat.bumpMap]){
   if(tex?.isCanvasTexture&&tex.image?.width*tex.image.height>=16384)set.add(tex)
  }
 }
 for(const part of town.children)part.traverse(o=>markTextures(o,part===lower?localMaps:shared))
 const valleyBuffers=[]
 if(ride.compact&&lower){
  const sharedAttributes=new Set(),localGeometry=new Set()
  for(const part of scene.children)if(part!==town)part.traverse(mark)
  for(const part of town.children)if(part!==lower)part.traverse(mark)
  function mark(o){
   const g=o.geometry
   if(!g)return
   if(g.index)sharedAttributes.add(g.index)
   for(const a of Object.values(g.attributes))sharedAttributes.add(a)
  }
  lower.traverse(o=>{
   const g=o.geometry
   if(!g||o.isBatchedMesh||o.isSkinnedMesh)return
   if(o.isInstancedMesh&&o.instanceMatrix.count>=20)valleyBuffers.push(o)
   if(g.attributes.position?.count<200||sharedAttributes.has(g.index)||Object.values(g.attributes).some(a=>sharedAttributes.has(a)))return
   localGeometry.add(g)
  })
  valleyBuffers.push(...localGeometry)
 }
 let valleyCursor=0
 const uploads=Array.from(localMaps).filter(t=>!shared.has(t)).sort((a,b)=>b.image.width*b.image.height-a.image.width*a.image.height)
 let warmed=0,warmGeneration=0
 function residency(eye){
  worksMaps(eye,renderer)
  if(warmGeneration!==ride.generation){warmGeneration=ride.generation;warmed=0}
  const d=Math.hypot(Math.max(0,Math.abs(eye.x+270)-855),Math.max(0,Math.abs(eye.z)-210),eye.y)
  prepareSheets(d,lower?.visible)
  if(lower?.visible)valleyCursor=valleyBuffers.length
  else if(d>840&&valleyCursor>0){
   for(let i=0;i<10&&valleyCursor>0;i++)valleyBuffers[--valleyCursor].dispose()
  }
  if(d<880&&warmed<uploads.length){
   const until=performance.now()+.55
   for(let i=0;i<3&&warmed<uploads.length&&performance.now()<until;i++)renderer.initTexture(uploads[warmed++])
  }else if(d>1120&&warmed>0){
   for(let i=0;i<6&&warmed>0;i++)uploads[--warmed].dispose()
  }
 }
 ride.ready(g,timeInput,renderer,graphics); renderer.setAnimationLoop(ms=>{
 if(ride.paused||document.hidden||ride.lost||innerWidth<2||innerHeight<2){last=ms;windowAt=0;start=0;return} if(pendingResize)resize()
 const dt=Math.max(0,Math.min(.18,(ms-last)*.001));last=ms
 const shade=setClock(ms);g.climate(shade);g.tick(dt,ms*.001)
 const district=map.route.district
 if(g.active)district.lift.hide()
 if(!g.active&&!district.lift.ride(p,camera,board)){
 const d=Math.min(.38,dt*(keys.has("ShiftLeft")?4.7:2.4))*(keys.has('KeyW')-keys.has('KeyS'))
 yaw+=dt*2*(keys.has('KeyA')-keys.has('KeyD'))
 const x=p.x+Math.sin(yaw)*d,z=p.z+Math.cos(yaw)*d
 if(g.car&&g.walkClear(x,z,p.y)&&g.free(x,z,.28,p.y)){p.x=x;p.z=z;p.y=g.floor(p)}
 camera.position.set(p.x,p.y+1.65,p.z);camera.lookAt(p.x+Math.sin(yaw),p.y+1.45,p.z+Math.cos(yaw))
 }
 board=false;sun.target.position.copy(p);sun.position.copy(p).add(new T.Vector3(-16,23,7))
 snow.material.uniforms.seconds.value=ms*.001;snow.material.uniforms.resolution.value=innerHeight;snow.material.uniforms.alpha.value=.58-.39*shade;const covered=district.covered(camera.position)||!!district.roomAt(p.x,p.z)||district.lift.riding;g.precipitation(snow,covered,fast);snow.visible=!covered
 if(ride.compact&&!ride.mirrors){
   const dir=camera.getWorldDirection(ride.aim??=new T.Vector3())
   const len=Math.hypot(dir.x,dir.z)
   if(len>.81){
    dir.x/=len;dir.z/=len
    const span=Math.tan(camera.fov*Math.PI/360)*camera.aspect
    ride.cone=Math.min(1,span/Math.sqrt(1+span*span)+.11)
   }else ride.cone=1
  }else ride.cone=1
  map.tick(ms*.001,night,camera.position,120+ms*.001,null,camera,shade)
 district.mountainLight(renderer,scene,camera,sun,sky,night,true);
 if(!applyLook.focus(scene,camera,g)&&!g.renderLens()){
  if(ride.compact)applyLook.world(scene,camera)
  else renderer.render(scene,camera)
 }
 applyLook(ms)
 residency(camera.position)
 ride.update(ms);monitor(ms);pace(ms)
})
