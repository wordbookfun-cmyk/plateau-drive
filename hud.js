import {variants} from './mobile-assets.js?v=6'
const $=id=>document.getElementById(id)
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
const params=new URLSearchParams(location.search)
const storage={read(key){try{return localStorage.getItem('solo.'+key)}catch{}},save(key,v){try{localStorage.setItem('solo.'+key,v)}catch{}}}
const car=$('car'),road=$('road'),hour=$('hour'),quality=$('quality'),menu=$('menu')
for(const [key,node] of Object.entries({car,road,time:hour,quality})){
 const prev=node.value
 node.value=params.get(key)||storage.read(key)||prev
 if(!node.value)node.value=prev
}
if(touch)$('help').textContent='Для удобства поверни телефон горизонтально'
function options(){
 for(const btn of document.querySelectorAll('[data-at]'))btn.classList.toggle('chosen',hour.value===btn.dataset.at)
 document.querySelector('footer span:last-child').textContent='0'+(car.selectedIndex+1)+' / 05'
}
for(const btn of document.querySelectorAll('[data-at]'))btn.onclick=()=>{hour.value=btn.dataset.at;options()}
hour.oninput=car.onchange=options;options()
// A tab discard can skip pagehide entirely. Keep a small, per-tab checkpoint.
const tripKey='plateau.trip.v2', backupKey='plateau.lastDrive.v4'
const report={max:0,slow:0,losses:0,prev:0}
let lastSample=0,samples=0,span=0,render
function capture(){
 if(!render)return
 const {calls,triangles}=render.info.render
 const {geometries,textures}=render.info.memory
 return {version:6,programs:render.info.programs?.length,reduced:!!ride.reduced,saver:!!ride.saver,calls,triangles,geometries,textures,buffer:[render.domElement.width,render.domElement.height],hz:lastSample,hidden:document.hidden,lost:ride.lost}
}
function describeSample(data){
 const d=data?.sample
 if(![5,5.1,6].includes(d?.version)||!Array.isArray(d.buffer))return ''
 const place=data.x>1440&&data.z>720?'Плато':data.s<740?'Долина':'Серпантин'
 const status=d.lost?' · потеря WebGL':d.hidden?' · фон':''
 return place+' '+Math.round(data.x)+' / '+Math.round(data.z)+' · '+(d.hz?d.hz+' FPS · ':'')+d.buffer.join('×')+
  '\n'+d.calls+' выз. · '+Math.round(d.triangles/1000)+' тыс. треуг. · '+d.textures+' текстур · пик '+data.maxMs+' мс'+status+(d.programs?'\n'+d.programs+' шейдеров · '+(d.saver?'Лёгкая':d.reduced?'Авто, снижена дальность':data.quality||'Авто'):'')
}
function backup(){
 try{
  const s=JSON.parse(localStorage.getItem(backupKey))
  if(!s||Date.now()-s.at>6*3600e3||s.at>Date.now()+60000)return
  if(![s.x,s.y,s.z,s.a,s.odo,s.s,s.at,s.trip].every(Number.isFinite)||Math.abs(s.x)>16000||Math.abs(s.z)>16000)return
  if(!Array.from(car.options).some(o=>o.value===s.car)||!Array.from(road.options).some(o=>o.value===s.road))return
  if(!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(s.time)||![0,1,2].includes(s.lights))return
  return s
 }catch{}
}
let checkpointAt=-Infinity, recoveryTimer, settleAt=Infinity
function forget(preserve=false){
 try{if(!preserve&&backup()?.trip===history.state?.trip)localStorage.removeItem(backupKey)}catch{}
 try{sessionStorage.removeItem(tripKey)}catch{}
 history.replaceState(null,'',location.href)
}
function readTrip(){
 if(!history.state?.trip)return null
 try{
  const s=JSON.parse(sessionStorage.getItem(tripKey))||backup()
  if(s?.trip!==history.state.trip||Date.now()-s.at>6*3600e3||s.car!==car.value||s.road!==road.value)return null
  if(![s.x,s.y,s.z,s.a,s.odo,s.s,s.at].every(Number.isFinite)||Math.abs(s.x)>16000||Math.abs(s.z)>16000)return null
  return s
 }catch{return null}
}
function saveTrip(){
 if(!game?.car||!history.state?.trip)return
 const {x,y,z,s,a,odo}=game.car
 const data={quality:quality.selectedOptions[0].textContent,sample:capture(),trip:history.state.trip,at:Date.now(),x,y,z,s,a,odo,lights:game.lights,time:time.value,car:car.value,road:road.value}
 const json=JSON.stringify({...data,maxMs:report.max,slow:report.slow,losses:report.losses})
 try{sessionStorage.setItem(tripKey,json)}catch{}
 try{localStorage.setItem(backupKey,json)}catch{}
}
const down=new Map()
const key=(code,on)=>document.body.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
function pulse(code){key(code,true);key(code,false)}
function release(id){
 const btn=down.get(id)
 if(!btn)return
 down.delete(id)
 if(![...down.values()].includes(btn)){
 btn.classList.remove('down');key(btn.dataset.key,false)
 }
}
function clear(){for(const id of down.keys())release(id)}
for(const btn of document.querySelectorAll('[data-key]')){
 btn.oncontextmenu=e=>e.preventDefault()
 btn.onpointerdown=e=>{
 e.preventDefault()
 btn.setPointerCapture(e.pointerId)
 btn.classList.add('down')
 down.set(e.pointerId,btn)
 key(btn.dataset.key,true)
 }
 btn.onlostpointercapture=btn.onpointerup=btn.onpointercancel=e=>release(e.pointerId)
}
const ctx=$('map').getContext('2d')
let lastRpm=0,stations,game,time,stamp=-999
const roads=[],main=[]
function sections(list,points){
 for(let i=0;i<points.length-1;i+=48){
 const path=new Path2D()
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
 points.slice(i,i+49).forEach(([x,z],j)=>{
 if(j)path.lineTo(x,z);else path.moveTo(x,z)
 left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,z);bottom=Math.max(bottom,z)
 })
 list.push({path,left,right,top,bottom})
 }
}
function initMap(route,plateau){
 sections(main,route.points.map(([,x,,z])=>[x,z]))
 stations=route.stations
 for(const r of plateau.roads){
 if(r.k==='steps'||r.k==='footway'||r.k==='path')continue
 sections(roads,r.p)
 }
}
let lastX=Infinity,lastZ=Infinity,lastAngle=Infinity,lastScale=0
function map(b,speed){
 const scale=1.44-Math.min(.8,speed*.005)
 if(Math.abs(b.x-lastX)+Math.abs(b.z-lastZ)<.16&&Math.abs(b.a-lastAngle)<.001&&Math.abs(scale-lastScale)<.001)return
 lastX=b.x;lastZ=b.z;lastAngle=b.a;lastScale=scale
 const reach=330/scale
 ctx.clearRect(0,0,400,400)
 ctx.save();ctx.translate(200,248);ctx.rotate(-Math.PI/2-b.a);ctx.scale(scale,scale);ctx.translate(-b.x,-b.z)
 ctx.lineCap=ctx.lineJoin='round'
 for(const [p,w,c] of [[roads,10,'#191b33'],[roads,6,'#fff9'],[main,18,'#151526'],[main,10,'#deff37']]){
 ctx.strokeStyle=c;ctx.lineWidth=w/scale;for(const block of p){
 if(block.left>b.x+reach||block.right<b.x-reach||block.top>b.z+reach||block.bottom<b.z-reach)continue
 ctx.stroke(block.path)
 }
 }
 for(const s of stations){
 ctx.beginPath();ctx.arc(s.X,s.Z,12/scale,0,7);ctx.fillStyle='#ff4085';ctx.fill()
 }
 ctx.restore()
 ctx.beginPath();ctx.moveTo(200,217);ctx.lineTo(221,269);ctx.lineTo(200,258);ctx.lineTo(179,269);ctx.closePath()
 ctx.lineWidth=6;ctx.strokeStyle='#101830';ctx.stroke();ctx.fillStyle='#fff';ctx.fill()
}
for(let j=0;j<=32;j++){
 const a=(149+244*j/32)*Math.PI/180
 const x=r=>110+r*Math.cos(a),y=r=>110+r*Math.sin(a)
 const mark=document.createElementNS('http://www.w3.org/2000/svg','path')
 mark.setAttribute('d','M'+x(85)+' '+y(85)+'L'+x(j%4?82:77)+' '+y(j%4?82:77))
 mark.setAttribute('stroke',j>26?'#ff3977':'white')
 mark.setAttribute('stroke-width',j%4?1:2)
 $('marks').append(mark)
}
function pause(){
 if(!game||ride.paused)return
 saveTrip();clear();window.dispatchEvent(new Event('blur'))
 report.prev=0;samples=span=0
 const old=describeSample(ride.snapshot)
 const current=describeSample({...game.car,quality:quality.selectedOptions[0].textContent,sample:capture(),maxMs:report.max})
 $('log').textContent=current+(old?'\nПеред восстановлением\n'+old:'')
 $('telemetry').textContent='Пик '+report.max+' мс · Кадры > 50 мс  '+report.slow+' · Сбои WebGL  '+report.losses
 ride.paused=true;ride.audio?.suspend();$('change').value=time.value;menu.showModal()
}
function resume(){
 if(ride.lost)return
 menu.close();ride.paused=false;ride.audio?.resume()
 $('resume').textContent='Продолжить'
}
$('pause').onclick=pause
menu.oncancel=e=>{e.preventDefault();resume()}
$('resume').onclick=resume
$('change').oninput=()=>{
 if(!$('change').value)return
 time.value=$('change').value;time.oninput();storage.save('time',time.value);saveTrip()
}
$('exit').onclick=()=>{forget();history.replaceState(null,'','/plateau-drive/');location.reload()}
$('reset').onclick=()=>{resume();pulse('Backspace')}
$('effects').onclick=()=>{resume();$('camera-look').click()}
$('camera').onclick=()=>pulse('KeyC')
$('lamp').onclick=()=>pulse('KeyL')
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=async()=>{
 if($('full').disabled)return
 $('full').disabled=true
 clear();saveTrip()
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
 finally{setTimeout(()=>{$('full').disabled=false},400)}
}
window.addEventListener('pagehide',()=>{saveTrip();pause()})
window.addEventListener('blur',clear)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'&&game&&!ride.paused&&!e.repeat&&$('film-tools')?.hidden!==false){e.preventDefault();e.stopImmediatePropagation();pause()}
},true)
function fail(error){
 console.error(error);ride.paused=true;menu.close();clearTimeout(recoveryTimer)
 $('lobby').hidden=false;$('hud').hidden=true
 $('message').textContent='Не удалось запустить заезд. '+error.message
 $('retry').hidden=false;document.querySelector('progress').hidden=true
}
$('retry').onclick=()=>{
 history.replaceState({...history.state,tries:0},'',location.href);location.reload()
}
$('leave').onclick=()=>{forget();location.replace('/plateau-drive/')}
function waitScreen(text){
 menu.close();$('lobby').hidden=false;$('loading').hidden=false;$('hud').hidden=true
 $('message').textContent=text
}
function fallback(){
 if(!ride.lost||document.hidden)return
 if(game&&readTrip()&&!history.state.tries){location.reload();return}
 waitScreen('Не удалось восстановить графику. Попробуй лёгкий режим.')
 $('retry').hidden=false;document.querySelector('progress').hidden=true
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&ride.lost){clearTimeout(recoveryTimer);recoveryTimer=setTimeout(fallback,6500)}
})
let prevSpeed=-1,prevGear='',prevLights=-1
const ride=window.ride={
 version:6,touch,compact:false,
 asset(url){
  if(!this.compact)return url
  const k=url.lastIndexOf('/')+1,name=url.slice(k)
  return variants.has(name)?url.slice(0,k)+'m/'+name:url
 },
 paused:false,message:$('message'),snapshot:readTrip(),lost:false,generation:0,
 restoreCar(b){
  if(!this.snapshot)return
  const {x,y,z,a,s,odo}=this.snapshot
  Object.assign(b,{x,y,z,a,s,odo,u:0,v:0,w:0})
 },
 watch(renderer){
  const canvas=renderer.domElement
  canvas.addEventListener('webglcontextlost',event=>{
   event.preventDefault()
   this.lost=true;report.losses++;report.prev=0
   saveTrip();clear();window.dispatchEvent(new Event('blur'));this.audio?.suspend()
   waitScreen('Восстанавливаем графику…')
   clearTimeout(recoveryTimer)
   recoveryTimer=setTimeout(fallback,8500)
  })
  canvas.addEventListener('webglcontextrestored',()=>{
   clearTimeout(recoveryTimer)
   this.lost=false;this.generation++
   if(!game)return
   this.paused=false;this.resumePending=true
   window.dispatchEvent(new Event('resize'))
  })
 },
 frame:()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))),
 stage(s){this.message.textContent=s+'…'},
 ready(g,t,renderer){
 game=g;time=t;render=renderer
 this.resumePending=!!this.snapshot||this.generation>0
 saveTrip()
 },
 update(ms){
 if(this.lost)return
 if(report.prev){
  const gap=ms-report.prev
  report.max=Math.max(report.max,Math.round(gap))
  if(gap>50.5)report.slow++
  if(gap>0){samples++;span+=gap}
  if(span>=1000){lastSample=Math.round(samples*1000/span);samples=span=0}
 }
 report.prev=ms
 if($('hud').hidden){
  $('lobby').hidden=true;$('hud').hidden=false
  settleAt=ms+30000
  if(this.resumePending){
   this.resumePending=false;pause()
   $('resume').textContent='Продолжить заезд'
  }
 }
 if(ms>settleAt){
  settleAt=Infinity
  if(history.state?.tries)history.replaceState({...history.state,tries:0},'',location.href)
 }
 if(ms-checkpointAt>1200){checkpointAt=ms;saveTrip()}
 const b=game.car
 const km=Math.round(Math.hypot(b.u,b.v)*3.6)
 if(km!==prevSpeed){
 $('speed').innerHTML='<span>'+('0'.repeat(Math.max(0,3-String(km).length)))+'</span>'+km
 prevSpeed=km
 }
 const gear=b.park?'P':b.gear<0?'R':b.gear||'N'
 if(prevGear!==gear){$('gear').textContent=gear;prevGear=gear}
 if(prevLights!==game.lights){prevLights=game.lights;$('lamp').classList.toggle('on',prevLights>0)}
 if(!touch||ms-lastRpm>32){lastRpm=ms;$('rpm').setAttribute('stroke-dasharray',Math.min(244,244*b.rpm/7600)+' 360')}
 if(ms-stamp<85)return
 stamp=ms;map(b,km)
 const setLabel=(id,value)=>{const node=$(id);if(node.textContent!==value)node.textContent=value}
 setLabel('where',b.x>1510&&b.z>740?'РОЗА ПЛАТО':b.s<740?'РОЗА ХУТОР':'СЕРПАНТИН')
 setLabel('clock',time.value+'  /  '+b.c.name)
 setLabel('dist',(b.odo/1000).toFixed(1)+' КМ')
 }
}
$('setup').onsubmit=async e=>{
 e.preventDefault()
 $('setup').hidden=true;$('loading').hidden=false
 try{
 for(const [k,v] of Object.entries({car:car.value,road:road.value,time:hour.value,quality:quality.value})){
 params.set(k,v);storage.save(k,v)
 }
 if(!params.has('look')&&!storage.read('look')){try{if(!localStorage.getItem('drive.look'))params.set('look','film')}catch{}}
 history.replaceState(ride.snapshot?{trip:ride.snapshot.trip,tries:1}:{trip:Date.now(),tries:0},'','/plateau-drive/?'+params)
 if(window.AudioContext){ride.audio=new AudioContext();ride.audio.resume()}

 ride.compact=touch&&quality.value!=='HIGH'
 ride.saver=ride.compact&&quality.value==='LOW'
 if(ride.compact){
  const T=await import('three')
  T.DefaultLoadingManager.setURLModifier(url=>ride.asset(url))
 }
 ride.stage('Загружаем перевал')
 await ride.frame()
 initMap(...await Promise.all([import('./highway-model.js?v=6'),import('./plateau-model.js?v=6')]))
 await import('./ride.js?v=6')
 }catch(err){fail(err)}
}
if(ride.snapshot){
 if(history.state.tries){
  forget(true);ride.snapshot=null;quality.value='LOW'
  $('help').textContent='Повторный сбой графики. Выбран лёгкий режим.'
 }else{
  hour.value=ride.snapshot.time
  if(touch)quality.value='LOW'
  $('setup').requestSubmit()
 }
}
// iOS may restart the renderer with neither history.state nor sessionStorage.
// Never automatically loop into a failing scene. Offer one explicit recovery.
if(!ride.snapshot){
 const saved=backup()
 if(saved){
  const restore=$('recover')
  restore.hidden=false
  restore.textContent='Вернуться в заезд · '+car.querySelector('[value="'+saved.car+'"]').textContent
  restore.onclick=()=>{
   car.value=saved.car;road.value=saved.road;hour.value=saved.time
   if(touch)quality.value='LOW'
   ride.snapshot=saved
   $('setup').requestSubmit()
  }
 }
}

