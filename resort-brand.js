// Seven independent wayfinding and retail identities for the resort district.
export const identities={
 court:{name:'Мзымта Двор', type:'Мастерские и местные вещи',dark:0x523a30, facade:0xb48a69, metal:0x694435, inside:0xb18a65, trim:0xbb754f, glass:0xaeb1a1, warm:0xffcf9a, floor:0xe1bf97, sign:8.9, ratio:4.6, canopy:.84, canH:3.36, canW:1.7, position:4.22, profile:'wood',clerk:'Елена',uniform:0x74422e,shift:[900,3500]},
 rent:{name:'Линия склона',type:'Прокат лыж и сноубордов',dark:0x172b35, facade:0xa7adab, metal:0x233742,inside:0x556779, trim:0xd68944, glass:0x98adb9,warm:0xe1ecf1, floor:0xc9d3d6, sign:8.45,ratio:4.7,canopy:1.13,canH:3.48,canW:2.6,position:4.25,profile:'gear',clerk:'Антон',uniform:0x385776,shift:[780,3510]},
 locker:{name:'Ячейка',type:'Камеры хранения',dark:0x293937,facade:0xb9b9a4,metal:0x414e45,inside:0x61736a,trim:0xc0a96c,glass:0xabbbac,warm:0xf6e2ae,floor:0xc8c1a5,sign:6.45,ratio:3.55,canopy:.64,canH:3.38,canW:1.3,position:4.30,profile:'locker',clerk:'Нина',uniform:0x526a5a,shift:[770,3540]},
 pass:{name:'Высота',type:'Ски-пассы · кассы курорта',dark:0x532d40,facade:0xbfa694,metal:0x65394a,inside:0x7e5c65,trim:0xca9768,glass:0xcfbdb9,warm:0xffe0af,floor:0xdbc6bb,sign:7.65,ratio:3.90,canopy:1.06,canH:3.46,canW:2.9,position:4.42,profile:'ticket',clerk:'Кира',uniform:0x773954,shift:[780,3520]},
 lift:{name:'Олимпия',type:'Канатная дорога',dark:0x263d48,facade:0xa7b5ad,metal:0x2f4952,inside:0x627e88,trim:0xb2c9b7,glass:0xadbec1,warm:0xdfeee2,floor:0xc7d3d1,sign:6.90,ratio:5.50,canopy:.81,canH:3.39,canW:1.4,position:4.24,profile:'lift',clerk:'Степан',uniform:0x385767,shift:[780,3470]},
 bus:{name:'Роза Долина',type:'Автобусный терминал',dark:0x123737,facade:0x254643,metal:0x1c393a,inside:0x275456,trim:0xd4ac6e,glass:0xb3d6de,warm:0xffdeb0,floor:0xefe0c6,sign:10.4,ratio:5.9,canopy:1.17,canH:3.35,canW:7.2,position:4.52,profile:'station',clerk:'Вера',uniform:0x2d6465,shift:[590,3590]},
 coffee:{name:'Лаванда',type:'Кофе и терраса',dark:0x40302a,facade:0xb89579,metal:0x5c3f32,inside:0x886145,trim:0xd6a66f,glass:0xc8b6a1,warm:0xffca84,floor:0xdfba89,sign:5.8,ratio:2.9,canopy:.65,canH:3.46,canW:1.0,position:4.06,profile:'coffee',clerk:'Майя',uniform:0x704831,shift:[930,3470]}
}
const hex=(x)=>'#'+x.toString(16).padStart(6,'0')
function poly(c,p,color,stroke=null){
 c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 if(color){c.closePath();c.fillStyle=color;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.stroke()}
}
function label(c,s,x,y,size,color,{family='Segoe UI,Arial',weight=760,align='left',max,track=0}={}){
 c.fillStyle=color;c.font=weight+' '+size+'px '+family;c.textAlign=align
 if(!track){max?c.fillText(s,x,y,max):c.fillText(s,x,y);return}
 const width=[...s].reduce((v,a)=>v+c.measureText(a).width+track,0),offset=align==='center'?width*.5:align==='right'?width:0
 c.textAlign='left';let k=x-offset
 for(const a of s){c.fillText(a,k,y);k+=c.measureText(a).width+track}
}
function round(c,x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
export function brandMarkup(c,w,h,kind,boarding=false){
 const id=identities[kind],color=hex(id.trim),dark=hex(id.dark);c.clearRect(0,0,w,h)
 c.save();c.scale(w/1024,h/288)
 const f=(clr,x,y,w,h)=>{c.fillStyle=clr;c.fillRect(x,y,w,h)}
 if(boarding){
  round(c,4,42,1016,199,11,dark);round(c,26,65,156,151,5,'#2a6975')
  poly(c,[[54,142],[103,97],[154,142],[119,142],[119,186],[89,186],[89,142]],'#f6eee0')
  label(c,'К КАБИНАМ',219,171,86,'#fff2d6',{max:763,track:3});c.restore();return
 }
 if(kind==='court'){
  f('#422b25',10,20,1004,247)
  for(let i=0;i<88;i++){f(i%2?'#61413628':'#bb866326',14,(i*27)%246+20,994,1+(i%3))}
  c.lineWidth=2;poly(c,[[38,43],[985,43],[985,244],[38,244],[38,43]],null,'#d5b682')
  c.lineWidth=6;poly(c,[[120,184],[111,164],[109,149],[114,136],[123,129],[125,111],[115,98],[167,98],[158,111],[159,129],[167,137],[173,149],[173,164],[163,184]],'#d2a16d')
  f('#ead5a1',84,201,111,4);f('#ead5a1',105,83,71,4)
  const headline={family:'Georgia,serif',weight:760,track:1}
  label(c,'Мзымта Двор',222,162,96,'#1f1513',headline);label(c,'Мзымта Двор',220,157,96,'#fae3b3',headline)
  label(c,'КЕРАМИКА   /   ДЕРЕВО   /   ТЕКСТИЛЬ',223,220,29,'#e4bc91',{track:2})
 }else if(kind==='rent'){
  poly(c,[[0,0],[970,0],[1024,62],[1024,288],[44,288],[0,231]],'#162630')
  poly(c,[[0,208],[55,223],[236,34],[314,34],[101,259],[0,259]],color)
  c.lineWidth=8;poly(c,[[43,184],[112,122],[154,141],[207,79]],null,'#dce8d9')
  label(c,'ЛИНИЯ СКЛОНА',237,166,79,'#f9f2dd',{family:'Arial Black,Arial',weight:920,max:745})
  label(c,'RIDE SHOP',240,223,34,color,{track:4})
  label(c,'ЛЫЖИ / СНОУБОРД',505,223,30,'#c9d5dd',{track:2})
 }else if(kind==='locker'){
  round(c,5,13,1013,262,23,'#32433a');round(c,21,28,982,232,18,'#d7cca6')
  for(const x of [45,963])for(const y of [52,234])round(c,x,y,12,12,6,'#6f7462')
  for(let i=0;i<2;i++)for(let j=0;j<3;j++){
   round(c,80+i*56,59+j*57,45,49,5,dark);f(color,107+i*56,80+j*57,5,14)
  }
  label(c,'ЯЧЕЙКА',250,158,114,'#34453c',{weight:930,track:5})
  label(c,'КАМЕРЫ ХРАНЕНИЯ   ·   01–50',254,220,31,'#465648',{track:2})
 }else if(kind==='pass'){
  poly(c,[[5,47],[979,47],[1019,88],[1019,241],[40,241],[5,205]],'#642c47')
  poly(c,[[685,44],[746,44],[652,243],[595,243]],'#8d5167')
  poly(c,[[746,44],[811,44],[715,243],[659,243]],'#c48b66')
  label(c,'В Ы С О Т А',70,154,86,'#fff0d8',{weight:870,max:624})
  label(c,'СКИ-ПАССЫ   /   КАССЫ',74,211,28,'#f1c8b1',{track:3})
  c.lineWidth=6;poly(c,[[811,174],[870,97],[939,175],[811,174]],null,'#f5e0c9')
 }else if(kind==='lift'){
  round(c,20,47,986,187,19,'#203e44')
  c.lineWidth=4;poly(c,[[42,62],[981,62],[981,216],[42,216],[42,62]],null,'#80a499')
  c.lineWidth=7;poly(c,[[88,182],[146,92],[186,150],[210,123],[244,182]],null,'#d8e7d0')
  label(c,'Олимпия',329,151,99,'#f2e7cc',{family:'Georgia,serif',weight:750,track:2})
  label(c,'КАНАТНАЯ ДОРОГА · РОЗА ПЛАТО',332,199,23,'#b7d2c8',{track:2})
 }else if(kind==='bus'){
  // Individual illuminated letters sit above the timber soffit.
  c.scale(1,1.87)
  label(c,'РОЗА ДОЛИНА',512,88,84,'#ffedc9',{weight:640,track:8,align:'center'})
  label(c,'АВТОСТАНЦИЯ',512,135,28,'#f5c886',{weight:650,track:12,align:'center'})
 }else{
  c.fillStyle='#574136';c.beginPath();c.ellipse(512,147,491,122,0,0,Math.PI*2);c.fill()
  c.strokeStyle='#e4b17c';c.lineWidth=5;c.beginPath();c.ellipse(512,147,466,103,0,0,Math.PI*2);c.stroke()
  c.lineWidth=4;poly(c,[[292,160],[268,126],[258,87]],null,'#d2ae88')
  for(let i=0;i<5;i++){c.fillStyle='#c0a1a2';c.beginPath();c.ellipse(259+i*6,90+i*10,9,5,i,0,Math.PI*2);c.fill()}
  label(c,'Лаванда',525,157,104,'#fae1b9',{family:'Georgia,serif',weight:740,align:'center'})
  label(c,'КОФЕ И ТЕРРАСА',516,216,29,'#f2c59d',{align:'center',track:3})
 }
 c.restore()
}


// A small series of screen-printed mountain panoramas, shared by public interiors.
export function alpinePrint(c,index){
 const ink=['#183a45','#372e45','#183f40','#203555'][index%4]
 const sky=['#d47c56','#b15945','#589498','#6482ab'][index%4]
 const paper='#ffe3b0'
 const shape=(points,fill)=>poly(c,points,fill)
 const noise=i=>Math.sin(i*345.783+index*20.18)*.5+.5
 c.fillStyle=sky;c.fillRect(0,0,960,600)
 c.fillStyle=paper;c.beginPath();c.arc(182+noise(7)*610,201,87,0,Math.PI*2);c.fill()
 for(let layer=0;layer<3;layer++){
  const path=[[-10,610]]
  for(let j=-1;j<=11;j++){
   const y=220+layer*82+94*noise(j+layer*13)
   const x=j*96
   path.push([x,y],[x+51,y-41*noise(j)])
  }
  shape([...path,[1010,610]],[paper,'#85969a',ink][layer])
 }
 for(let i=0;i<142;i++){
  const x=i*7,y=545-108*Math.sin(i*.035+index),h=16+noise(i)*92
  shape([[x-24,610],[x-16,y],[x,y-h],[x+16,y],[x+24,610]],ink)
 }
 c.strokeStyle=paper;c.lineWidth=3;c.strokeRect(21,21,918,558)
 c.beginPath();c.moveTo(0,338);c.quadraticCurveTo(500,352,960,128);c.stroke()
 for(const t of [.28,.72]){
  const x=1000*t-40*t*t,y=338+28*t-238*t*t
  c.fillStyle=paper;c.fillRect(x-3,y,6,30)
  round(c,x-36,y+26,72,54,16,'#c44f35');round(c,x-30,y+31,60,28,8,paper)
  c.fillStyle=ink;c.fillRect(x-2,y+30,4,29)
 }
 label(c,['РОЗА ХУТОР','МЗЫМТА','РОЗА ПЛАТО','АИБГА'][index%4],53,93,55,paper,{family:'Georgia',track:6})
}

