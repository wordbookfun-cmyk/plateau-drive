// Original in-world campaign art. Drawn once for print and only while visible for motion.
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v))
const mix=(a,b,t)=>a+(b-a)*t
const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
const rand=i=>((Math.sin((i+23)*954.123)*12031.273)%1+1)%1
function fill(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
function path(c,color,p){
  c.fillStyle=color;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()
}
function dot(c,color,x,y,r){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function rect(c,color,x,y,w,h,r=0){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function line(c,color,w,p){c.strokeStyle=color;c.lineWidth=w;c.lineJoin='round';c.lineCap='round';c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
function type(c,s,x,y,size,color='#fff',weight=800,align='left',max){
  c.fillStyle=color;c.font=weight+' '+size+'px "Segoe UI", Arial, sans-serif';c.textAlign=align;c.textBaseline='alphabetic';max?c.fillText(s,x,y,max):c.fillText(s,x,y)
}
function grad(c,x,y,w,h,cols){
  const g=c.createLinearGradient(x,y,x+w,y+h);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));fill(c,g,x,y,w,h)
}
function mountains(c){
  grad(c,0,0,960,480,['#283f60','#7595b1','#d3dae0'])
  dot(c,'#f8dfc1',783,101,54)
  const a=[[0,242],[95,187],[188,209],[322,86],[409,174],[503,137],[579,234],[687,151],[768,251],[889,168],[960,209]]
  path(c,'#7c96ae',[...a,[960,480],[0,480]])
  path(c,'#dfe6ec',[[223,180],[322,86],[409,174],[362,154],[349,175],[318,132],[295,167],[274,152]])
  path(c,'#cedce5',[[578,234],[687,151],[766,250],[709,220],[687,187],[647,207]])
  path(c,'#465d71',[[0,248],[111,230],[256,290],[356,264],[499,217],[611,276],[724,260],[853,241],[960,297],[960,480],[0,480]])
  path(c,'#d5e1e6',[[0,289],[121,264],[258,316],[379,311],[477,276],[613,329],[754,309],[914,283],[960,304],[960,480],[0,480]])
  for(let i=0;i<94;i++){
    const x=rand(i+456)*960,y=295+rand(i+366)*69,h=4+rand(i+451)*16
    path(c,i%3?'#718b98':'#4b6775',[[x,y-h],[x-h*.33,y],[x+h*.34,y]])
  }
}
function arches(c,x,y,s,ink='#ffce36'){
  c.save();c.translate(x,y);c.scale(s,s)
  c.strokeStyle=ink;c.lineWidth=5.5;c.beginPath();c.moveTo(0,27)
  c.bezierCurveTo(2,-5,16,-7,20,27);c.bezierCurveTo(23,-7,37,-5,39,27);c.stroke();c.restore()
}
function fries(c,x,y,scale,remove=0){
  c.save();c.translate(x,y);c.scale(scale,scale)
  const shadow=c.createRadialGradient(0,138,10,0,138,167);shadow.addColorStop(0,'#18100ec4');shadow.addColorStop(1,'#18100e00')
  c.save();c.translate(0,138);c.scale(1,.26);c.translate(0,-138);dot(c,shadow,0,138,167);c.restore()
  path(c,'#840e26',[[-109,-12],[-87,-61],[72,-65],[113,-15],[76,70],[-80,66]])
  for(let i=0;i<31;i++){
    if(remove>.55&&i===20)continue
    const u=(rand(i)*2-1)*88,h=74+rand(i+200)*124,a=(rand(i+9)*2-1)*.46
    c.save();c.translate(u,-13+rand(i+18)*32);c.rotate(a)
    grad(c,-8,-h,17,h,['#aa4d18','#dc821d','#ffc758','#ffe196'])
    fill(c,'#ffe79d',-7,-h,14,3);fill(c,'#fff2ae50',-7,-h+3,3,h-6)
    for(let k=0;k<4;k++)dot(c,'#8b46195c',rand(i*4+k)*12-6,-h+8+rand(i*19+k)*(h-17),1.1)
    c.restore()
  }
  c.beginPath();c.moveTo(-112,-16);c.quadraticCurveTo(0,37,112,-16);c.lineTo(75,124);c.quadraticCurveTo(0,143,-78,124);c.closePath()
  const g=c.createLinearGradient(-110,0,112,100);['#8b1025','#f72136','#ca142a','#910f24'].forEach((v,i)=>g.addColorStop(i/3,v));c.fillStyle=g;c.fill()
  line(c,'#ff7c6d80',2,[[-106,-11],[-72,3],[-44,9]])
  arches(c,-30,44,1.55)
  c.restore()
}
function film(c,W,H,t,poster){
  const p=poster?5.82:t
  c.save();c.scale(W/720,H/960)
  const cold=ease((p-1.6)/2.6)*(1-ease((p-7.52)/.48))
  grad(c,0,0,720,960,['#152332','#507c9c','#d4e3e9'])
  c.save();c.translate(-185,58);c.scale(1.12,1.33);mountains(c);c.restore()
  fill(c,'#122a3a',0,686,720,274);fill(c,'#dce8ef',0,691,720,25)
  for(let i=0;i<77;i++){
    const yy=(rand(i+10)*900+p*(8+i%5*4))%900
    dot(c,'#eaf6ff90',(rand(i+114)*745+p*4)%745,yy,1+rand(i)*2.5)
  }
  if(cold>0){
    c.save();c.globalAlpha=cold
    grad(c,0,0,720,960,['#281721','#6e2930','#ae4b32','#331b25'])
    for(let i=0;i<20;i++){
      const x=rand(i+123)*740,y=rand(i+188)*455,r=6+rand(i+399)*43
      dot(c,'#ffb46e19',x,y,r);dot(c,'#ffcd851f',x,y,r*.61)
    }
    fill(c,'#391d22',0,680,720,280);fill(c,'#b25a33',0,684,720,5)
    fries(c,362,526,1.8,ease((p-4.25)/.65))
    if(p>3.65&&p<5.15&&!poster){
      const a=ease((p-3.65)/.6),b=ease((p-4.32)/.83)
      c.save();c.translate(mix(766,474,a)+b*293,mix(177,275,a)-b*169);c.rotate(-.31)
      rect(c,'#baa984',41,-26,246,101,39);rect(c,'#efb18b',1,-9,97,50,22)
      rect(c,'#f5c7a2',-17,-19,82,17,8);rect(c,'#d79775',-14,16,69,15,7)
      if(a>.8){c.rotate(-.33);rect(c,'#ffd367',-34,-33,13,82,3)}
      c.restore()
    }
    c.restore()
  }
  if(p<3.8){
    const y=215+ease((p-.27)/3.5)*397
    line(c,'#f0f9ff42',2,[[471,209],[473,y-16],[474,y]])
    dot(c,'#e6f7ffe3',474,y,5)
  }
  const fade=poster?1:ease((p-5)/.53)*(1-ease((p-7.63)/.37))
  c.save();c.globalAlpha=fade;fill(c,'#70162e',0,724,720,236)
  type(c,'Снег снаружи.',47,794,58,'#fff6e3',850)
  type(c,'Фри внутри.',47,865,72,'#ffca40',900)
  type(c,'McDonald’s',50,917,25,'#fff3db',700);arches(c,611,825,1.58)
  c.restore();c.restore()
}
function pass(c,W,H,portrait,t,stat){
  c.save();c.scale(W/(portrait?600:960),H/(portrait?960:480))
  const w=portrait?600:960,h=portrait?960:480
  grad(c,0,0,w,h,['#112c43','#214a61','#102939'])
  for(let i=0;i<12;i++){
    const p=[];for(let j=0;j<12;j++)p.push([j*w/10,-45+i*h/11+Math.sin(j*.46+i*.32)*37]);line(c,'#9cc8d31b',1.5,p)
  }
  const y=portrait?601:341
  type(c,'LOLZTOWN / ГОРОДСКАЯ КАРТА',portrait?42:52,portrait?65:62,portrait?21:25,'#8adbd1',800)
  type(c,'City Pass',portrait?42:49,portrait?160:153,portrait?97:103,'#f2f2df',850)
  type(c,'Город в одном пропуске',portrait?43:53,portrait?212:216,portrait?37:44,'#f3e1ba',650)
  const from=portrait?70:73,to=portrait?523:862, mid=portrait?291:468
  const pos=stat?1:ease((t-.5)/2.85)
  const route=[[from,y],[from+(mid-from)*.57,y],[mid,y-42],[mid+(to-mid)*.55,y-42],[to,y]]
  line(c,'#69999a',6,route)
  if(portrait&&!stat){
    const p=pos*4,i=Math.min(3,Math.floor(p)),j=p-i
    if(pos>0)line(c,'#ffbf78',7,[...route.slice(0,i+1),[mix(route[i][0],route[i+1][0],j),mix(route[i][1],route[i+1][1],j)]])
  }
  for(const [i,[x,yy,label]] of [[from,y,'Вокзал'],[mid,y-42,'Роза Молл'],[to,y,'Центр']].entries()){
    dot(c,i===1?'#ffe09a':'#f5ac75',x,yy,portrait?11:10)
    type(c,label,x,yy+(i===1?-23:43),portrait?24:28,'#f6f3df',700,'center')
  }
  if(portrait){
    const a=stat?1:ease((t-2.7)/.44)
    c.save();c.globalAlpha=a
    rect(c,'#f4ce90',173,y+77,247,58,29)
    type(c,'Вы здесь',296,y+115,32,'#183043',800,'center')
    line(c,'#f4ce90a8',2,[[mid,y-28],[mid,y+77]])
    c.restore()
  }
  const x=portrait?301:747,cy=portrait?359:133
  c.save();c.translate(x,cy);c.rotate(-.14)
  rect(c,'#142a40',-108,-51,220,116,17)
  const g=c.createLinearGradient(-115,-55,111,63);g.addColorStop(0,'#9fe1cb');g.addColorStop(1,'#5cb0a4');rect(c,g,-113,-57,220,116,17)
  line(c,'#17434469',3,[[-85,29],[-17,29],[15,4],[81,4]])
  dot(c,'#fff0c5',15,4,6);type(c,'CITY PASS',-85,-14,28,'#163b45',850)
  c.restore()
  type(c,portrait?'РОЗА МОЛЛ  /  ПЕРЕСАДКА':'ВОКЗАЛ  /  РОЗА МОЛЛ  /  ЦЕНТР',portrait?42:53,h-29,portrait?18:20,'#9ac7c5',700)
  c.restore()
}
function grocery(c,W,H,portrait){
  c.save();c.scale(W/(portrait?600:960),H/(portrait?960:480))
  const w=portrait?600:960,h=portrait?960:480
  grad(c,0,0,w,h,['#113f3a','#2e6453','#152e37'])
  for(let i=0;i<76;i++)dot(c,'#c7d8c35b',rand(i)*w,rand(i+18)*h,rand(i+999)*2.6+.35)
  c.save();c.translate(portrait?308:727,portrait?498:277);c.rotate(-.08);c.scale(portrait?1.34:.98,portrait?1.34:.98)
  for(let i=0;i<2;i++){
    c.save();c.translate(i*55-26,-87);c.rotate(i?.24:-.2)
    rect(c,'#643217',-19,-140,38,214,19);rect(c,'#bd7740',-17,-141,34,207,17)
    for(let j=0;j<6;j++)line(c,'#f4bc69',4,[[-10,-113+j*23],[5,-120+j*23],[12,-118+j*23]])
    c.restore()
  }
  for(let i=0;i<7;i++){
    const x=rand(i+17)*154-84,y=-77+rand(i+190)*46
    const g=c.createRadialGradient(x-6,y-8,1,x,y,31);g.addColorStop(0,'#ffd271');g.addColorStop(.48,'#ff9135');g.addColorStop(1,'#b74620');dot(c,g,x,y,25+rand(i)*4)
  }
  path(c,'#a37651',[[-115,-44],[-91,-27],[115,-33],[92,159],[-86,160]])
  path(c,'#b48559',[[115,-33],[141,-55],[122,140],[92,159]])
  path(c,'#d0a471',[[-109,-40],[-82,-22],[-57,-41],[-27,-25],[0,-41],[28,-23],[54,-39],[81,-24],[115,-33],[92,151],[-87,150]])
  for(let i=0;i<470;i++)fill(c,'#6d4c381a',rand(i)*190-87,rand(i+900)*173-27,1.6,.9)
  rect(c,'#145749',-68,43,141,48,3);type(c,'ПЕРЕКРЁСТОК',2,74,16,'#f7edce',800,'center')
  c.restore()
  type(c,'ПЕРЕКРЁСТОК',portrait?45:53,portrait?87:82,portrait?34:41,'#e4ffde',800)
  const start=portrait?773:205
  type(c,'Всё к тёплому',portrait?37:51,start,portrait?70:76,'#fff1d0',800)
  type(c,'вечеру',portrait?35:49,start+(portrait?77:91),portrait?83:104,'#fff1d0',850)
  if(portrait)type(c,'ХЛЕБ  ·  МАНДАРИНЫ  ·  К ЧАЮ',43,924,22,'#b3e4c3',750)
  c.restore()
}
function table(c,W,H,t,poster){
  const p=poster?5.8:t; c.save();c.scale(W/720,H/960)
  grad(c,0,0,720,960,['#f6d7b8','#eabfa6','#8a412e'])
  for(let i=0;i<39;i++)line(c,'#77372325',2,[[0,i*21],[720,i*21+34+rand(i)*6]])
  c.save();c.translate(358,442);c.rotate(-.1)
  dot(c,'#8e362731',0,0,227);dot(c,'#f7ede2',0,0,207);dot(c,'#cb2b3f',0,0,189);dot(c,'#f6eee1',0,0,176)
  for(let i=0;i<3;i++){
    const a=i*2.094+.6
    c.save();c.rotate(a);const u=ease((p-.65-i*.34)/1.18)
    c.translate(0,mix(-514,-234,u));rect(c,['#374f55','#ab3d46','#ba775a'][i],-47,-61,94,126,42)
    rect(c,'#e8cb9f54',-43,19,85,24,7);rect(c,['#374f55','#ab3d46','#ba775a'][i],33,-29,30,56,14)
    if(!poster){const v=ease((p-2.65-i*.28)/.72)*(1-ease((p-4.2-i*.24)/.69));c.translate(13,v*109);c.globalAlpha=v;rect(c,'#ebbc9e',-23,-42,47,104,17)}
    c.restore()
  }
  c.save();c.translate(0,mix(-257,0,ease(p/.65)))
  dot(c,'#84243544',0,11,118);dot(c,'#8c2031',0,0,107);dot(c,'#f8f1e2',0,0,101);dot(c,'#4a2222',0,0,83)
  for(let i=0;i<13;i++){
    const a=i*2.4,r=rand(i+66)*60
    c.save();c.translate(Math.sin(a)*r,Math.cos(a)*r);c.rotate(a)
    rect(c,i%2?'#b45824':'#de8d39',-27,-15,55,30,12)
    for(let j=0;j<12;j++)dot(c,j%3?'#ffc46a':'#8b452b',rand(i+j*22)*47-23,rand(i+j*546)*23-11,1.8)
    c.restore()
  }
  c.restore();c.restore()
  fill(c,'#9e1833',0,727,720,233)
  type(c,'KFC',46,789,57,'#fff3e1',900);type(c,'Собираемся',46,854,62,'#fff3e1',800);type(c,'за одним столом.',46,919,58,'#fff3e1',800)
  c.restore()
}
function fashion(c,W,H,t,poster){
  const p=poster?5.8:t, q=ease((p-1.25)/1.5)
  c.save();c.scale(W/720,H/960);grad(c,0,0,720,960,['#20252b','#594b47','#332f35'])
  for(let i=0;i<105;i++)line(c,'#e3bb9d26',2,[[0,i*10],[720,i*10-109]])
  c.save();c.globalAlpha=q
  fill(c,'#2c2c32',0,0,720,738)
  for(let i=0;i<5;i++){grad(c,36+i*145,42,123,688,['#bb997957','#4b3a3b','#251e23']);fill(c,'#17191e',157+i*145,34,13,707)}
  const a=poster?392:mix(126,487,ease((p-1.5)/3.8))
  c.save();c.translate(a,291)
  const sway=poster?0:Math.sin(p*6)*15
  line(c,'#201c21',35,[[-19,314],[-32+sway,397],[-34+sway*1.3,425]]);line(c,'#221e25',33,[[23,315],[35-sway,398],[38-sway*1.3,425]])
  dot(c,'#be917a',0,13,41);path(c,'#261d21',[[-39,11],[-31,-20],[-5,-32],[31,-21],[42,9],[21,10],[16,-1],[-20,7]])
  path(c,'#c09e82',[[-29,48],[-70,86],[-50,197],[-66,318],[51,326],[63,86],[29,48]])
  path(c,'#917266',[[-29,48],[-52,93],[-19,143],[-12,318],[0,321],[0,96]])
  path(c,'#d5b397',[[29,48],[41,91],[16,141],[0,96]])
  line(c,'#b08f78',31,[[-55,95],[-74+sway,189],[-66+sway,236]])
  line(c,'#997765',27,[[51,98],[75-sway,189],[66-sway,233]])
  c.restore();c.restore()
  fill(c,'#2b292d',0,744,720,216)
  type(c,'ГОРОДСКОЙ СЛОЙ',48,818,45,'#fff1dc',820)
  type(c,'Зимняя коллекция',50,888,49,'#dbc2a8',550)
  type(c,'ФОРМА  /  ЗИМНИЙ СЕЗОН',50,929,20,'#b69e88',750)
  c.restore()
}
function agenda(c,W,H,event){
  c.save();c.scale(W/600,H/960);grad(c,0,0,600,960,['#253145','#594a62','#241b35'])
  const x=event?.title ? 'БЛИЖАЙШЕЕ СОБЫТИЕ':'ЗИМНИЙ ГОРОД'
  type(c,'LOLZTOWN',45,65,27,'#e3cbab',800);type(c,'Афиша',41,173,102,'#fff5df',850)
  for(let i=0;i<18;i++){const a=i*Math.PI/9;line(c,'#daab6c91',2,[[300+68*Math.cos(a),392+68*Math.sin(a)],[300+(119+i%2*38)*Math.cos(a),392+(119+i%2*38)*Math.sin(a)]])}
  dot(c,'#b4777d',300,392,92);dot(c,'#e4b27c',300,392,74);dot(c,'#6c4666',300,392,29)
  rect(c,'#171925',24,596,552,320,16);type(c,x,47,651,21,'#e3bb88',800)
  if(event?.title){
    const words=event.title.split(' '),lines=['']
    for(const w of words){const i=lines.length-1;if((lines[i]+' '+w).length>22&&lines[i]&&lines.length<3)lines.push(w);else lines[i]+=(lines[i]?' ':'')+w}
    lines.forEach((s,i)=>type(c,s,45,714+i*47,43,'#fff1d8',765,'left',507))
    const m=Math.floor(event.at%3600*.4)
    type(c,String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')+'  ·  Роза Холл',47,874,32,'#e3bb88',780)
  }else{
    type(c,'Долина после снега',45,734,43,'#fff1d8',765,'left',508)
    type(c,'Площадь · набережная',47,862,32,'#e3bb88',720)
  }
  c.restore()
}
export function drawAd(c,w,h,id,time=null,event=null){
  const poster=time===null,vertical=h>w
  c.clearRect(0,0,w,h)
  switch(id){
    case 'pass':pass(c,w,h,vertical,time??4,poster);break
    case 'fries':
      if(vertical)film(c,w,h,time??5.8,poster)
      else {
        c.save();c.scale(w/960,h/480);mountains(c)
        const g=c.createLinearGradient(0,0,605,0);g.addColorStop(0,'#231a35');g.addColorStop(.7,'#202b44d0');g.addColorStop(1,'#24324900');fill(c,g,0,0,960,480)
        fries(c,735,300,1.24)
        type(c,'McDonald’s',53,85,36,'#fff5d8',700)
        type(c,'Снег снаружи.',49,238,72,'#fff5dc',780)
        type(c,'Фри внутри.',47,336,94,'#ffcb44',900)
        c.restore()
      }
      break
    case 'grocery':grocery(c,w,h,vertical);break
    case 'table':table(c,w,h,time??5.8,poster);break
    case 'fashion':fashion(c,w,h,time??5.8,poster);break
    case 'agenda':agenda(c,w,h,event);break
  }
}

