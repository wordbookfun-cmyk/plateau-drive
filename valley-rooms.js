import {mergeGeometries} from '/plateau-drive/three/examples/jsm/utils/BufferGeometryUtils.js'
import * as T from 'three'
import {surface} from './lighting.js?v=6'
import {marketStreetSite} from '/plateau-drive/valley-streets.js?v=6'
import {RoundedBoxGeometry} from '/plateau-drive/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {valleyVenues,venueSpot} from '/plateau-drive/valley-venues.js?v=6'

// Shared by the promenade, the raised Lavanda deck and the indoor dining rooms.
// The original deck model uses world-space Y. Keep its exact seat and cup heights.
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
function paintSheet(w,h,paint,cap=320){
 const sheet=document.createElement('canvas')
 const k=window.ride.compact?Math.min(1,cap/Math.max(w,h)):1
 sheet.width=Math.max(1,Math.round(w*k));sheet.height=Math.max(1,Math.round(h*k))
 const ctx=sheet.getContext('2d')
 ctx.scale(sheet.width/w,sheet.height/h)
 paint(ctx,w,h)
 return sheet
}
let diningKit
export function bistro(){
  if(diningKit)return diningKit
  const {sin,cos,PI}=Math
  function painted(w,h,paint){
 if(window.ride.compact){const t=valleySheet(w,h,paint,256);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
    const c=paintSheet(w,h,paint)
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
    return t
  }
  const grain=painted(512,512,c=>{
    const tint=c.createLinearGradient(0,0,512,512);
    tint.addColorStop(0,'#a16a49');tint.addColorStop(.51,'#895737');tint.addColorStop(1,'#77452c');
    c.fillStyle=tint;c.fillRect(0,0,512,512);
    for(let i=0;i<220;i++){
      const y=i*512/220,phase=i*2.39;
      c.strokeStyle=i%5===0?'#51261148':i%3===0?'#e4ad763d':'#612d1726';
      c.lineWidth=i%9===0?2.1:.7;c.beginPath();
      for(let x=0;x<=512;x+=8){
        const wave=2.9*sin(x*.023+phase)+1.2*sin(x*.061+phase*.31)+2.5*sin(x*.010+phase*.46);
        if(x===0)c.moveTo(x,y+wave);else c.lineTo(x,y+wave);
      }
      c.stroke();
    }
  });
  const leather=painted(96,96,c=>{
    c.fillStyle='#c89d84';c.fillRect(0,0,96,96);
    for(let i=0;i<1700;i++){
      c.fillStyle=i%3?'#dca59516':'#1f090f22';
      c.fillRect((i*71.37)%96,(i*48.31)%96,1.2,1.2);
    }
  });
  const walnut=new T.MeshPhysicalMaterial({map:grain,bumpMap:grain,bumpScale:.0015,roughness:.48,
    clearcoat:.42,clearcoatRoughness:.29});
  const hide=new T.MeshPhysicalMaterial({map:leather,bumpMap:leather,bumpScale:.0011,roughness:.71,sheen:0.31,
    sheenColor:new T.Color(0xc68562)});
  const iron=new T.MeshStandardMaterial({roughness:.42,metalness:.48});
  const gild=new T.MeshStandardMaterial({roughness:.33,metalness:.55});
  const warmFlame=new T.MeshBasicMaterial({color:0xffdf9d});
  
  const lathe=(rows,n=28)=>new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),n);
  const pipe=(pts,r=.022,n=22)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,6);
  const torus=(r,t)=>new T.TorusGeometry(r,t,5,40).rotateX(-PI/2);
  const turnedTop=lathe([[0,.891],[.52,.891],[.568,.897],[.596,.908],[.611,.923],[.613,.94],[.606,.952],[.592,.96],[.58,.963],[0,.963]],40);
  const topUV=turnedTop.attributes.uv,topPos=turnedTop.attributes.position;
  for(let i=0;i<topUV.count;i++){
    if(topPos.getY(i)>.951)topUV.setXY(i,.5+topPos.getX(i)/1.23,.5+topPos.getZ(i)/1.23);
  }
  const stem=lathe([[0,.207],[.15,.207],[.164,.225],[.153,.252],[.105,.271],[.079,.315],[.074,.44],[.099,.58],
    [.075,.697],[.082,.77],[.113,.825],[.168,.854],[.191,.872],[.18,.896],[0,.896]]);
  const foot=pipe([[0,.29,0],[.115,.28,0],[.232,.22,0],[.34,.192,0],[.401,.188,0]],.04);
  const footPad=lathe([[0,0],[.047,0],[.051,.012],[.041,.025],[0,.025]],24);
  const trimA=torus(.600,.006),trimB=torus(.557,.0024),neck=torus(.105,.0089);
  const lanternBase=lathe([[0,0],[.075,0],[.081,.008],[.072,.022],[.061,.026],[0,.026]],32);
  const lanternGlass=lathe([[.053,0],[.055,.019],[.059,.063],[.055,.106],[.049,.116]],32);
  
  // +Z is the front of the chair; the open rail follows its curved rear legs.
  const cushion=new RoundedBoxGeometry(.49,.075,.47,2,.037);
  const frameGeo=new RoundedBoxGeometry(.52,.06,.49,2,.025);
  const piping=pipe([[-.185,.584,-.227],[.183,.584,-.227],[.237,.584,-.171],[.238,.584,.17],
    [.184,.584,.224],[-.184,.584,.224],[-.239,.584,.172],[-.241,.584,-.166],[-.185,.584,-.227]],.0048,48);
  const backRail=pipe([[-.226,.527,-.218],[-.263,.77,-.286],[-.222,1.019,-.308],
    [-.131,1.08,-.315],[0,1.092,-.317],[.131,1.08,-.315],[.222,1.019,-.308],
    [.263,.77,-.286],[.226,.527,-.218]],.023,36);
  const backCross=pipe([[-.252,.761,-.283],[-.13,.728,-.265],[0,.72,-.272],[.13,.728,-.265],[.252,.761,-.283]],.0155);
  const splats=[-.115,0,.115].map(x=>pipe([[x*.83,.724,-.265],[x*1.14,.837,-.294],[x,.987,-.314],[x*.85,1.063,-.314]],.0148,16));
  const frontLeg=new T.CylinderGeometry(.026,.017,1,10);
  const rearLeg=new T.CylinderGeometry(.0265,.015,1,10);
  const rung=new T.CylinderGeometry(.014,.014,1,8);
  function leg(a,b,geometry){
    const start=new T.Vector3(...a),end=new T.Vector3(...b),m=start.clone().lerp(end,.5);
    geometry.scale(1,end.distanceTo(start),1);
    geometry.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize()));
    geometry.translate(...m);
    return geometry;
  }
  const legs=[-1,1].flatMap(s=>[
    leg([s*.224,.161,.205],[s*.191,.551,.172],frontLeg.clone()),
    leg([s*.246,.161,-.294],[s*.195,.55,-.191],rearLeg.clone()),
    leg([s*.216,.305,-.242],[s*.20,.33,.173],rung.clone()),
  ]);

  // Combine pieces once. All repetitions of a finish share an instance batch.
  const join=(...parts)=>mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g))
  const base=join(stem,...[0,1,2].map(i=>foot.clone().rotateY(i*PI*2/3)))
  const metal=join(trimA.translate(0,.925,0),trimB.translate(0,.964,0),neck.translate(0,.83,0),
    ...[0,1,2].map(i=>footPad.clone().translate(.401,.161,0).rotateY(i*PI*2/3)))
  const chairFrame=join(frameGeo.translate(0,.544,0),backRail,backCross,...splats,...legs)
  const cap=join(lanternBase.clone(),lanternBase.clone().scale(1,.48,1).translate(0,.136,0))
  const porcelain=new T.MeshStandardMaterial({roughness:.26,emissive:0x392515,emissiveIntensity:.23})
  const cup=join(lathe([[0,.002],[.068,.002],[.098,.01],[.10,.015],[.064,.012],[0,.012]],22),
    lathe([[0,.012],[.033,.012],[.049,.049],[.052,.091],[.047,.091],[.044,.06],[0,.06]],22),
    new T.TorusGeometry(.025,.005,6,16).translate(.051,.055,0))
  const espresso=new T.CylinderGeometry(.046,.046,.004,20)
  const napkin=new RoundedBoxGeometry(.109,.015,.205,1,.006)
  const surface=(bit,x,z,y,a,g,m,tint=0xffffff)=>bit(x,y-.16,z,1,1,1,tint,g,a,m)
  function chair(bit,x,z,y,a,c=0xaa4356){
    surface(bit,x,z,y,a,chairFrame,walnut,0xc39571)
    bit(x,y+.421,z,1,1,1,c,cushion,a,hide)
    surface(bit,x,z,y,a,piping,gild,0xd5986a)
  }
  function table(bit,x,z,y,a,parasol=false){
    surface(bit,x,z,y,a,turnedTop,walnut)
    surface(bit,x,z,y,a,base,iron,0x413834)
    surface(bit,x,z,y,a,metal,gild,0xe3b16e)
    const u=x+(parasol?.18:0)*cos(a),v=z-(parasol?.18:0)*sin(a)
    bit(u,y+.803,v,1,1,1,0xc8954e,cap,a,gild)
    bit(u,y+.823,v,1,1,1,0xffffff,lanternGlass,a,warmFlame)
  }
  function setting(bit,x,z,y,a,tint=0x88435a){
    const u=x+sin(a)*.434,v=z+cos(a)*.434
    bit(u,y+.804,v,1,1,1,0xfff2d8,cup,a,porcelain)
    bit(u,y+.883,v,1,1,1,0x5c301a,espresso,a,porcelain)
    bit(u-.165*cos(a),y+.813,v+.165*sin(a),1,1,1,tint,napkin,a,hide)
  }
  diningKit={table,chair,setting}
  return diningKit
}

// Construction is lazy; only the selected room is in the scene. All furniture
// shares material groups, with contact shadows baked under legs and counters.
export function valleyRooms(world,glow){
  const root=new T.Group(),cache=new Map()
  root.visible=false;world.add(root)
  const brass=0xc8a26c, walnut=0x594033, iron=0x374048, linen=0xe7cdb1, oak=0xaf885e
  const plain=new T.BoxGeometry(),soft=new RoundedBoxGeometry(1,1,1,2,.075)
  const round=new T.CylinderGeometry(1,1,1,14),sphere=new T.SphereGeometry(1,12,8)
  const materials=new Map()
  const warm=new T.MeshStandardMaterial({color:0xf3ba76,emissive:0xffc074,emissiveIntensity:.7,roughness:.55})
  const contactMaterial=new T.MeshBasicMaterial({map:glow,color:0x23121e,transparent:true,opacity:.35,depthWrite:false})
  const floorMaterial=new T.MeshStandardMaterial({color:0xffffff,roughness:.72,metalness:.01})
  const trimMaterial=new T.MeshStandardMaterial({color:0xffffff,roughness:.59,metalness:.16})
  const color=(c,rough=.72)=>{
    const k=c+'|'+rough
    if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color:c,roughness:rough}))
    return materials.get(k)
  }
  function make(id){
    const root=new T.Group(),venue=valleyVenues[id],accent=venue.theme,batches=new Map()
    const hall=id==='hall',rail=['station','olympia','strela','tirol'].includes(id),food=['restaurant','coffee','bar'].includes(id)
    const xSize=hall?11.2:9.65, depth=hall?12:9.85, ceiling=hall?5.4:3.96, back=-5.14
    const t=new T.Object3D()
    function bit(x,y,z,w,h,d,c,g=plain,angle=0,m=trimMaterial){
      t.rotation.set(0,angle,0);t.scale.set(w,h,d);t.position.set(x,y,z);t.updateMatrix()
      const key=g.id+':'+m.id
      if(!batches.has(key))batches.set(key,{g,m,items:[]})
      batches.get(key).items.push([t.matrix.clone(),new T.Color(c)])
    }
    function shade(x,z,w,d){
      const m=new T.Mesh(plain,contactMaterial)
      m.rotation.x=-Math.PI/2;m.scale.set(w,d,.001);m.position.set(x,.014,z);root.add(m)
    }
    function plaque(label,x,y,z,w,h){
      const c=document.createElement('canvas');c.width=768;c.height=128
      const q=c.getContext('2d')
      wayfinding(q,w,h,label,'','#3d2c32','#f3deba','town')
      const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
      const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
      m.position.set(x,y,z);root.add(m)
    }
    function lamp(x,y,z){
      bit(x,y+.19,z,.024,.34,.024,brass,round)
      bit(x,y,z,.28,.16,.28,brass,round)
      bit(x,y-.07,z,.235,.105,.235,0xffdfa6,round,0,warm)
    }
    function chair(x,z,c=accent,face=0){
      for(const a of [-.22,.22])for(const b of [-.19,.19])bit(x+a,.226,z+b,.05,.45,.05,walnut)
      bit(x,.45,z,.51,.135,.46,c,soft)
      bit(x,.82,z+(face||1)*.22,.50,.61,.115,c,soft)
    }
    function counter(x,z,w,c=accent){
      shade(x,z,w+.48,1.12)
      bit(x,.51,z,w,.99,.77,c,soft)
      bit(x,1.035,z,w+.09,.105,.9,oak,soft)
      bit(x,.825,z+.397,w,.06,.038,brass)
      for(let u=-w/2+.19;u<w/2-.1;u+=.18)bit(x+u,.44,z+.398,.036,.67,.039,walnut)
    }
    function table(x,z){
      const kit=bistro()
      shade(x,z,1.70,1.62)
      kit.table(bit,x,z,.014,0)
      for(const side of [-1,1]){
        const a=side*1.39
        kit.chair(bit,x+.91*Math.sin(a),z+.91*Math.cos(a),.014,a+Math.PI)
        kit.setting(bit,x,z,.014,a)
      }
    }
    function shelf(x,z,row){
      bit(x,1.24,z,2.69,2.37,.51,walnut,soft)
      for(let i=0;i<4;i++){
        bit(x,.43+i*.54,z+.13,2.58,.096,.95,oak,soft)
        for(let j=0;j<8;j++){
          const c=[0x9b463e,0x40616a,0xcfaa68,0xc5b39c,0x69875f][(i*3+j+row)%5]
          const a=x+(j-3.5)*.308,y=.53+i*.54
          if(id==='clothes'){
            bit(a,y+.112,z+.31,.233,.243,.31,c,soft)
            bit(a,y+.245,z+.31,.216,.032,.31,linen)
          }else{
            bit(a,y+.14,z+.4,.072,.28,.072,c,round)
            bit(a,y+.295,z+.4,.041,.033,.041,brass,round)
            bit(a,y+.16,z+.47,.105,.084,.008,linen)
          }
        }
      }
    }
    bit(0,-.075,-.53,xSize,.15,depth,0x806254)
    for(let r=0;r<Math.ceil(depth/.32);r++){
      const z=-depth/2-.53+.16+r*.32
      for(let i=0;i<5;i++){
        const w=xSize/5
        bit(-xSize/2+(i+.5)*w,.002,z,w-.022,.01,.299,[0xa47b55,0x876143,0xb38c64,0x996e50,0x937254][(i+r*7)%5],plain,0,floorMaterial)
      }
    }
    for(const s of [-1,1]){
      bit(s*xSize/2,ceiling/2,-.55,.20,ceiling,depth,0xb19383)
      bit(s*(xSize/2-.11),.61,-.55,.065,1.22,depth,accent)
      bit(s*(xSize/2-.15),1.24,-.55,.08,.08,depth,brass)
      for(let z=-4.3;z<4;z+=1.6){
        bit(s*(xSize/2-.15),2.54,z,.055,1.40,.76,rail?0x517a8b:0x766275)
        bit(s*(xSize/2-.20),2.54,z,.08,1.46,.11,brass)
        bit(s*(xSize/2-.25),2.17,z,.16,.20,.18,0xffdeae,sphere,0,warm)
      }
    }
    bit(0,ceiling/2,back,xSize,ceiling,.19,rail?0x769099:0x88706e)
    bit(0,1.02,back+.104,xSize,2.04,.045,accent)
    bit(0,2.08,back+.14,xSize,.12,.13,brass)
    for(const x of [-3.62,-1.24,1.24,3.62])lamp(x,ceiling-.61,-1.36)
    if(hall){
      bit(0,.36,-4.01,8.8,.72,1.92,walnut,soft)
      bit(0,1.65,-4.99,5.48,2.04,.12,0x252b3b)
      bit(0,1.65,-4.90,5.29,1.86,.04,0xc6b9b3)
      for(const x of [-4.45,4.45])for(let a=0;a<7;a++)bit(x+(a-3)*.16,2.24,-4.47,.21,3.86,.2,accent,soft)
      for(let n=0;n<venue.capacity;n++){
        const [x,z]=venueSpot(id,n)
        chair(x,z+.20,accent,1)
      }
      for(let j=0;j<8;j++)bit(-4.61+j*1.32,.01,2.49,.46,.026,.085,brass,soft,0,warm)
      plaque('РОЗА ХОЛЛ',0,3.38,-5,4.3,.58)
    }else if(rail){
      counter(0,-3.96,6.8)
      plaque(id==='station'?'КАССЫ · РАСПИСАНИЕ':id==='tirol'?'ОЛИМПИЙСКОЕ НАСЛЕДИЕ':venue.title.split(' · ')[0].toUpperCase(),0,2.71,-5,5.35,.67)
      for(const x of [-2.34,0,2.34]){
        bit(x,1.74,-3.96,1.87,1.31,.09,0x607f88)
        bit(x,1.72,-3.88,.044,1.14,.03,brass)
      }
      for(const x of [-2.66,2.66])for(const z of [-2.04,.38,2.58]){
        bit(x,.44,z,1.9,.135,.48,walnut,soft)
        bit(x,.69,z+.25,1.9,.38,.12,oak,soft)
        for(const a of [-.75,.75])bit(x+a,.21,z,.085,.42,.42,iron)
      }
      if(id!=='station'){
        for(const x of [-3.96,3.96]) for(let i=0;i<4;i++)
          bit(x+(i%2)*.15,1.51,-2.46+i*.34,.11,2.04,.14,[0x4c5d72,0x6a403c,accent][i%3],soft,0)
      }
    }else if(food){
      counter(-.92,-3.91,6.1)
      shelf(-2.57,-4.67,1);shelf(.29,-4.67,2)
      bit(-1.05,1.25,-3.99,.44,.39,.37,iron,soft)
      bit(-1.05,1.45,-3.85,.31,.035,.28,brass,soft)
      for(const x of [-2.47,2.47])for(const z of [1.77,-.90]){
        table(x,z)
      }
      plaque(venue.title.split(' · ')[0].toUpperCase(),2.56,2.64,-5,3.1,.57)
    }else if(id==='food'||id==='clothes'){
      counter(-2.89,-3.7,2.87);shelf(0,-4.62,2);shelf(2.86,-4.62,3)
      for(const z of [.30,2.21]){
        bit(3.62,.88,z,1.18,1.68,1.37,walnut,soft)
        for(let y=.39;y<1.56;y+=.43)for(let k=0;k<4;k++)
          bit(3.62+(k-1.5)*.21,y,z+.37,.19,.087,.39,[accent,linen,iron,0xbb7b60][k],soft)
      }
      if(id==='clothes'){
        bit(-3.79,1.18,2.28,.09,2.13,1.42,0x78919c)
        bit(-3.73,2.27,2.28,.12,.065,1.52,brass)
      }
      plaque(id==='food'?'ПРОДУКТЫ · СВЕЖАЯ ВЫКЛАДКА':'ЛАВАНДА · ОДЕЖДА',0,3.24,-5,4.7,.57)
    }else{
      counter(-2.9,-3.85,2.84)
      plaque(venue.title.split(' · ')[0].toUpperCase(),0,2.86,-5,4.56,.58)
      for (const [k,z] of [-1.97,.02,2.05].entries()){
        if(id==='salon'){
          chair(3.25,z,accent,1)
          bit(4.02,1.19,z,.54,.14,1.26,walnut,soft)
          bit(4.36,1.91,z,.09,1.0,.98,0x8ca4b1)
          bit(4.24,1.92,z- .51,.10,.99,.042,brass)
        }else if(id==='gym'){
          bit(3.38,.30,z,1.58,.36,.72,iron,soft)
          bit(3.99,.6,z,.074,1.14,.58,brass)
          bit(4.03,1.19,z,.22,.16,.61,iron,soft)
          for(const x of [-3.88,-3.36])bit(x,.074,z,.41,.13,.36,accent,soft)
        }else{
          bit(3.64,.90,z,.83,1.78,1.04,accent,soft)
          bit(3.13,1.37,z,.08,.59,.78,[0x527eaa,0x62afaf,0xa26986][k])
          bit(3.10,.98,z,.25,.105,.82,iron,soft)
          for(const d of [-.22,0,.22])bit(3.07,1.065,z+d,.048,.048,.048,0xffa95c,sphere)
        }
      }
    }
    for(const {g,m,items} of batches.values()){
      const mesh=new T.InstancedMesh(g,m,items.length)
      items.forEach(([matrix,shade],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,shade)})
      mesh.receiveShadow=true;root.add(mesh)
    }
    const key=new T.PointLight(0xffbc73,26,11,1.6);key.position.set(0,3.41,-1.7);root.add(key)
    root.add(new T.HemisphereLight(0xe7edf7,0xbe7953,.70))
    root.userData.camera=hall?[5.4,4.1,8.25]:[4.43,3.51,6.15]
    for(const c of ['name'])root[c]='Venue '+id
    return root
  }
  return {
    root,
    select(id){
      root.clear()
      if(!id){root.visible=false;return}
      if(!cache.has(id))cache.set(id,make(id))
      const room=cache.get(id);root.add(room);root.visible=true
      return room.userData.camera
    },
  }
}


// The three restaurants are game locations. Menu prices, orders and shifts are simulated locally.
const roadside=[
  {id:'mcd',title:'McDonald’s',area:'Средний проезд',x:-293.97,z:-270.81,a:-0.55893265,road:18,
    color:0xffbf21,cloth:0x4c4f4b,wall:0x626c68,wood:0xd1a471,seat:0xc4a052,paper:0xe6bc78,ink:'#ffca32',menu:['Биг Мак Комбо','Чизбургер','Картофель фри','МакФлурри'],prices:[490,190,140,210],stations:['Гриль','Сборка','Фри']},
  {id:'kfc',title:'KFC',area:'Фристайл',x:-406.63,z:-435.04,a:-1.28222265,road:18,
    color:0xb3233a,cloth:0x94333c,wall:0xd8cec1,wood:0xa86d50,seat:0x843747,paper:0xd8b197,ink:'#ee5362',menu:['Баскет стрипсов','Шефбургер','Крылышки','Картофель фри'],prices:[630,330,360,130],stations:['Панировка','Фритюр','Упаковка']},
  {id:'bk',title:'Burger King',area:'Въезд в долину',x:-870.226,z:-972.011,a:-2.234914,road:17,
    color:0xcf5933,cloth:0x6c493d,wall:0x7f5443,wood:0xb07042,seat:0x7e6544,paper:0xe1bf98,ink:'#ff9c5a',menu:['Воппер Комбо','Двойной Чизбургер','Луковые кольца','Кинг Фри'],prices:[530,290,170,140],stations:['Флейм-гриль','Сборка','Добавки']},
]
// Street coordinates are measured at the door, 5.9 m ahead of the room origin.
export const cityRestaurants=[
  {building:1825850,area:'Голден Тюлип',x:-129.4328,z:-60.4178,a:2.46577343},
  {building:3551988,area:'У площади Роза',x:53.1132,z:-13.9015,a:.21927651},
  {building:113049937,area:'Парк Инн',x:-231.9118,z:-27.5022,a:-2.31543833}
].map((site,i)=>({...roadside[i],...site,id:roadside[i].id+'-city',brand:roadside[i].id,road:6.4,w:9.53,d:10.15}))
export const quickCatalog=[...roadside.map(d=>({...d,brand:d.id})),...cityRestaurants]

// Bake soft contact and perimeter shading once in the floor's local coordinates.
// Boxes use the same half-extents as walk collision, including movable shop layouts.
function floorContact(floor,boxes){
  const {width,height}=floor.geometry.parameters
  const size=width>25?768:384
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,size,size)
  ctx.translate(size/2,size/2)
  ctx.scale(size/width,size/height)
  ctx.translate(-floor.position.x,-floor.position.z)
  for(const [spread,opacity] of [[.48,.18],[.17,.34],[.05,.44]]){
    ctx.filter='blur('+(spread*size/width)+'px)'
    ctx.fillStyle='rgba(0,0,0,'+opacity+')'
    ctx.beginPath()
    for(const [x,z,w,d] of boxes)ctx.rect(x-w,z-d,2*w,2*d)
    ctx.fill()
  }
  const mask=new T.CanvasTexture(canvas)
  floor.material.aoMap=mask
  floor.material.aoMapIntensity=.72
  floor.receiveShadow=true
}

export function quickServiceTown(street, crewFactory, carFactory){
  const places=[]
  const base=new T.BoxGeometry(), rounded=new RoundedBoxGeometry(1,1,1,2,.065)
  const cylinder=new T.CylinderGeometry(1,1,1,14),bubble=new T.SphereGeometry(1,12,8)
  const solid=new T.MeshStandardMaterial({roughness:.76})
  const oak=surface('wood'),renderedWall=surface('plaster')
  const shiny=new T.MeshStandardMaterial({roughness:.34,metalness:.42})
  const lamps=new T.MeshBasicMaterial({color:0xffffff})
  const pane=new T.MeshPhysicalMaterial({color:0xa4c4d3,roughness:.21,metalness:.1,transparent:true,opacity:.20,depthWrite:false,side:T.DoubleSide})
  const chart=document.createElement('dialog'),prompt=document.createElement('button')
  document.getElementById('quickOrder')?.remove();document.getElementById('quickPrompt')?.remove()
  chart.id='quickOrder';chart.className='glass';prompt.id='quickPrompt';prompt.type='button';prompt.className='primary';prompt.hidden=true
  document.body.append(chart,prompt)
  let context,opened,lastPanel,pointer
  const texts={kiosk:'КСО',cash:'Касса',pickup:'Выдача',drive:'Заказ в авто',window:'Окно выдачи'}
  const hint={
    kiosk:'Открыть меню на КСО',cash:'Заказать у кассира',pickup:'Забрать заказ',
    drive:'Заказать с автостойки',window:'Забрать у автоокна',
  }
  const cacheKey='lolztown.quick-service.v2'
  let state={next:100,orders:[]}
  try{
    const data=JSON.parse(localStorage.getItem(cacheKey)||'null')
    if(data&&Number.isInteger(data.next)&&Array.isArray(data.orders))state=data
  }catch{/* A private or full storage partition need not disable ordering. */}
  function store(){try{localStorage.setItem(cacheKey,JSON.stringify(state))}catch{/* Session remains usable. */}}
  function textCanvas(w,h,paint){
 if(window.ride.compact){const t=valleySheet(w,h,paint,256);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
    const c=paintSheet(w,h,paint)
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
  }
  const floorTex=textCanvas(512,512,c=>{
    c.fillStyle='#877c70';c.fillRect(0,0,512,512)
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      c.fillStyle=(i+j)%3===0?'#bca997':(i*2+j)%3===0?'#d5c6b8':'#caB8a6';c.fillRect(i*64+.5,j*64+.5,63,63)
    }
  })
  floorTex.wrapS=floorTex.wrapT=T.RepeatWrapping;floorTex.repeat.set(2.8,2.3)
  const floorColors=[0xfff8ee,0xc9d0d7,0xc2a18e]
  function label(parent,title,x,y,z,w,h,skin='#272c31',ink='#fff1dc',ry=0,sub=''){
    const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:textCanvas(640,Math.round(640*h/w),c=>{
      wayfinding(c,w,h,title,sub,skin,ink,'food')
    })}))
    o.rotation.y=ry;o.position.set(x,y,z);parent.add(o);return o
  }
  function serialOrders(id){
    const all=state.orders.filter(o=>o.shop===id&&!o.taken)
    return all.sort((a,b)=>a.start-b.start)
  }
  const phase=(o,now)=>now<o.start?'queue':now<o.start+(o.finish-o.start)*.72?'cook':now<o.finish?'pack':'ready'
  function newOrder(d,item,channel,npc=false,qty=1,service='takeout'){
    const now=Date.now()
    if(npc){
      if(d.auto&&phase(d.auto,now)!=='ready')return d.auto
      d.auto={shop:d.id,item,channel,start:now,finish:now+12000+(item%3)*2300,no:700+d.index*50+Math.floor(now/53000)%48,npc:true}
      return d.auto
    }
    if(serialOrders(d.id).length>=8)return
    const q=serialOrders(d.id).filter(o=>o.finish>now).at(-1)
    const start=q?Math.max(now,q.start+4100):now
    const finish=start+12600+item*1250+(channel==='drive'?1500:0)+(qty-1)*1250
    const v={shop:d.id,item,no:++state.next,channel,start,finish,qty,service}
    state.orders.push(v);state.orders=state.orders.filter(o=>!o.taken||o.taken>now-7200000).slice(-130);store();return v
  }
  function readyAt(d,mode){
    const drive=mode==='window'
    return serialOrders(d.id).filter(o=>(o.channel==='drive')===drive)
  }
  function setText(tag,text,parent){
    const n=document.createElement(tag);n.textContent=text;parent.append(n);return n
  }
  function renderOrder(force=false){
    if(!chart.open||!opened)return
    const {d,mode}=opened,now=Date.now()
    const orders=mode==='pickup'||mode==='window'?readyAt(d,mode):serialOrders(d.id)
    const selected=opened.cart;const key=d.id+mode+orders.map(o=>o.no+phase(o,now)).join()+JSON.stringify(selected)
    if(key===lastPanel&&!force)return
    lastPanel=key;chart.replaceChildren();chart.style.setProperty('--menuAccent',d.ink)
    const head=document.createElement('div');head.className='qsHead';chart.append(head)
    setText('div',d.title,head);setText('small',d.area+'  /  '+texts[mode],head)
    const close=setText('button','Закрыть',chart);close.type='button';close.className='qsClose';close.onclick=()=>chart.close()
    const hist=document.createElement('section');hist.className='qsOrders';chart.append(hist)
    setText('h3',mode==='pickup'||mode==='window'?'Заказы к выдаче':'Мои заказы',hist)
    if(!orders.length)setText('p','Пока нет заказов.',hist)
    for(const o of orders){
      const row=document.createElement('div');row.className='qsTicket';hist.append(row)
      const stage=phase(o,now)
      setText('strong','#'+o.no+' · '+d.menu[o.item]+((o.qty??1)>1?' × '+o.qty:''),row)
      if(stage==='ready'&&(mode==='pickup'||mode==='window')){
        const b=setText('button','Забрать пакет',row);b.type='button'
        b.onclick=()=>{o.taken=Date.now();store();renderOrder(true);pointer={d,item:o.item,until:Date.now()+20000}}
      }else setText('span',({ready:'Готов',pack:'Упаковывают',cook:'Готовят',queue:'В очереди'})[stage],row)
    }
    if(mode==='pickup'||mode==='window')return
    const items=document.createElement('div');items.className='qsItems';chart.append(items)
    for(const [i,name] of d.menu.entries()){
      const b=document.createElement('button');b.type='button';items.append(b)
      setText('strong',name,b);setText('small',d.prices[i]+' игровых ₽',b)
      b.onclick=()=>{opened.cart={item:i,qty:1,service:mode==='drive'?'takeout':'here'};renderOrder(true)}
    }
    if(selected){
      const cart=document.createElement('fieldset');cart.className='qsCart';chart.append(cart)
      setText('legend','Ваш заказ · '+d.menu[selected.item],cart)
      const less=setText('button','−',cart),number=setText('output',selected.qty,cart),more=setText('button','+',cart)
      less.type=more.type='button';less.disabled=selected.qty<2;more.disabled=selected.qty>3
      less.onclick=()=>{selected.qty--;renderOrder(true)}
      more.onclick=()=>{selected.qty++;renderOrder(true)}
      if(mode!=='drive'){
        for(const [key,title] of [['here','В зале'],['takeout','С собой']]){
          const b=setText('button',title,cart);b.type='button';b.setAttribute('aria-pressed',String(selected.service===key))
          b.onclick=()=>{selected.service=key;renderOrder(true)}
        }
      }
      const confirm=setText('button','Оформить заказ · '+d.prices[selected.item]*selected.qty+' ₽',cart)
      confirm.className='primary';confirm.type='button'
      confirm.onclick=()=>{
        if(newOrder(d,selected.item,mode,false,selected.qty,selected.service)){
          opened.cart=null;renderOrder(true)
        }else setText('p','Очередь заполнена. Сначала заберите готовые заказы.',hist)
      }
    }
    setText('p','Игровой заказ. Реальных покупок и списаний нет.',chart)
  }
  prompt.onclick=()=>activate()
  function activate(){
    if(!context||document.querySelector('dialog[open]'))return false
    opened={...context,cart:null};lastPanel=''
    chart.showModal();renderOrder(true);return true
  }
  function make(d,index){
    const root=new T.Group(),detail=new T.Group();root.position.set(d.x,0,d.z);root.rotation.y=d.a
    root.add(detail);street.add(root)
    const boxes=[],batches=new Map(),mover=new T.Object3D()
    const paint=([x,y,z,w,h,b,c,geo,mat,angle],group=detail)=>{
      mover.position.set(x,y,z);mover.scale.set(w,h,b);mover.rotation.set(0,angle,0);mover.updateMatrix()
      if(mat===solid){
        if(c===d.wood||c===0x966340||c===0x825137||c===0xba835d)mat=oak
        else if(c===d.wall)mat=renderedWall
      }
      const key=group.id+':'+geo.id+':'+mat.id
      if(!batches.has(key))batches.set(key,{group,geo,mat,points:[]})
      batches.get(key).points.push([mover.matrix.clone(),new T.Color(c)])
    }
    const bit=(x,y,z,w,h,b,c,g=base,mat=solid,a=0)=>paint([x,y,z,w,h,b,c,g,mat,a])
    const hull=(x,y,z,w,h,b,c,g=base,mat=solid,a=0)=>paint([x,y,z,w,h,b,c,g,mat,a],root)
    const obstacle=(x,z,w,b)=>boxes.push([x,z,w/2,b/2])
    const block=(x,y,z,w,h,b,c,hit=true)=>{bit(x,y,z,w,h,b,c);if(hit)obstacle(x,z,w,b)}
    const flag=(t,x,y,z,w,h,col=d.ink,a=0,sub='')=>label(detail,t,x,y,z,w,h,'#29272b',col,a,sub)
    const glassStrip=(x,y,z,w,h,rot=0)=>{
      const m=new T.Mesh(new T.PlaneGeometry(w,h),pane);m.rotation.y=rot;m.position.set(x,y,z);detail.add(m)
    }
    const ebony=0x2f2d2b,cream=0xe8d4b9,steel=0x9babb0,plastic=0x4a555c
    const w=9.35,front=5.9,back=-9.95,roofY=d.building?4.06:4.28
    if(!d.building)hull(0,.005,-.5,37.4,.036,28.3,0x5f6369)
    hull(0,.05,-2.02,18.9,.11,16.05,0x7b7770)
    const tile=new T.Mesh(new T.PlaneGeometry(18.61,15.76),surface('ceramic',{map:floorTex,color:floorColors[index%3]}))
    tile.position.set(0,.118,-2.0);tile.rotation.x=-Math.PI/2;detail.add(tile)
    hull(0,roofY,-2,19.12,.32,16.12,ebony)
    restaurantDesign({root,detail,d,bit,hull,glassStrip,obstacle,base,solid,lamps,rounded,cylinder,roofY})
    for(const side of [-1,1]){
      if(d.building){
        hull(side*w,2,-2,.34,4,16,d.wall)
      }else if(side===1){
        hull(side*w,2.08,1.73,.34,4.16,8.35,d.wall)
        hull(side*w,2.08,-7.46,.34,4.16,4.99,d.wall)
        hull(side*w,.64,-3.92,.34,1.28,2.94,d.wall)
        hull(side*w,3.48,-3.92,.34,1.36,2.94,d.wall)
        bit(side*w+.16,1.30,-3.92,.52,.093,2.94,steel,rounded)
        glassStrip(side*w+.19,1.94,-3.92,2.91,1.26,Math.PI/2)
        for(const j of [-1,0,1])bit(side*w+.18,1.94,-3.92+j*1.39,.16,1.29,.067,ebony)
        flag('ОКНО  2',side*w+.225,2.81,-3.91,2.9,.46,'#fff0ce',Math.PI/2)
      }else{
        hull(side*w,2.08,-5.10,.34,4.16,9.85,d.wall)
        hull(side*w,.48,2.87,.34,.96,6.04,d.wall)
        hull(side*w,3.55,2.87,.36,1.23,6.04,d.wall)
        glassStrip(side*w-.036,1.96,2.87,6.00,2.01,Math.PI/2)
        for(const z of [-.10,1.35,2.83,4.31,5.86])bit(side*w-.01,1.97,z,.16,2.10,.113,ebony)
      }
      obstacle(side*w,-2.02,.39,16.0)
      hull(side*8.84,.28,front,.72,.56,.63,0x9c877a)
    }
    hull(0,2.08,back,18.98,4.16,.34,d.wall)
    obstacle(0,back,19.0,.37)
    const doorNodes=[]
    for(const side of [-1,1]){
      const leaf=new T.Group()
      leaf.position.set(side*.765,0,front);detail.add(leaf);doorNodes.push([leaf,side])
      const door=new T.Mesh(new T.PlaneGeometry(1.48,2.56),pane);door.position.y=1.40;leaf.add(door)
      const frameMat=new T.MeshStandardMaterial({color:ebony})
      for(const x of [-.71,.71]){
        const stile=new T.Mesh(base,frameMat);stile.position.set(x,1.4,0);stile.scale.set(.071,2.57,.1);leaf.add(stile)
      }
      const handle=new T.Mesh(base,shiny);handle.position.set(side*-.50,1.24,.079);handle.scale.set(.085,.38,.08);leaf.add(handle)
    }
    bit(0,.135,4.9,2.57,.037,1.44,0x45423b)
    const lampColors=d.brand==='kfc'?[0xfff1da,0xffd7ba]:[0xffe6b4,0xffe8c9]
    for(const [i,x] of [-6.3,-2.9,1.2,6.5].entries())for(const z of [3.1,.68,-2.1,-6.4]){
      bit(x,roofY-.43,z,.033,.56,.033,ebony,cylinder)
      bit(x,roofY-.73,z,d.brand==='bk'?.29:.23,.16,d.brand==='bk'?.29:.23,d.color,cylinder)
      bit(x,roofY-.818,z,.21,.05,.21,lampColors[i%2],cylinder,lamps)
    }
    const glow=new T.PointLight(0xffe0b5,21,17,1.63);glow.position.set(-.8,3.13,.6);detail.add(glow)
    const work=new T.PointLight(0xf0f1f7,8,10,1.75);work.position.set(4.5,3.11,-5.8);detail.add(work)
    for(const index2 of [0,1,2]){
      const z=3.67-index2*2.49
      const y=.93
      bit(-6.35,y,z,.98,.105,1.18,d.wood,rounded)
      bit(-6.35,.45,z,.115,.82,.115,ebony,cylinder)
      bit(-6.35,.185,z,.28,.07,.28,ebony,cylinder)
      obstacle(-6.35,z,1.11,1.21)
      for(const t of [-1,1]){
        const x=-6.35+t*1.02
        bit(x,.60,z,.61,.18,1.24,d.seat,rounded)
        bit(x+t*.25,.94,z,.14,.62,1.24,d.seat,rounded)
        bit(x,.34,z,.59,.39,1.14,ebony)
        obstacle(x,z,.65,1.27)
      }
      bit(-6.48,.995,z,.28,.01,.18,0x646864,rounded)
      if(index2!==1){
        bit(-6.39,1.067,z+.024,.060,.14,.060,d.color,cylinder)
        bit(-6.38,1.13,z+.019,.067,.017,.067,cream,cylinder)
      }
    }
    for(const z of [3.21,.55]){
      bit(6.65,.92,z,1.26,.13,.83,d.wood,rounded);obstacle(6.65,z,1.26,.83)
      for(const x of [6.1,7.2])for(const t of [-1,1])bit(x,.51,z+t*.29,.063,.82,.066,ebony)
      for(const t of [-1,1]){
        bit(6.64,.62,z+t*.88,.55,.155,.49,d.seat,rounded)
        bit(6.63,.99,z+t*1.09,.55,.55,.085,d.seat,rounded)
        for(const x of [6.45,6.84])bit(x,.32,z+t*.88,.053,.50,.050,ebony)
        obstacle(6.64,z+t*.88,.62,.62)
      }
    }
    function register(x,z,kiosk){
      const sy=kiosk?1.49:1.40
      bit(x,sy-.42,z,.145,.84,.155,ebony)
      bit(x,sy,z,.63,.65,.096,ebony,rounded)
      if(!kiosk)flag('КАССА',x,sy+.06,z+.094,.50,.24,'#fff0cf')
      bit(x+.25,sy-.41,z+.103,.18,.11,.142,d.color,rounded)
    }
    for(const x of [-2.58,-1.53,1.53]){
      register(x,2.44,true);obstacle(x,2.44,.64,.55)
      bit(x,.12,2.44,.57,.054,.39,plastic,rounded)
    }

    block(-2.86,.609,-2.88,5.24,1.02,.89,d.wall)
    bit(-2.85,1.15,-2.88,5.28,.12,.99,d.wood,rounded)
    block(3.94,.59,-2.88,5.14,1.01,.85,d.wall)
    obstacle(.63,-2.96,1.35,.17)
    bit(.63,1.04,-2.96,1.26,.056,.14,steel,rounded,shiny)
    bit(3.94,1.148,-2.88,5.19,.106,.96,d.wood,rounded)
    register(-3.56,-2.83,false);register(-1.47,-2.80,false)
    flag('ЗАКАЗ',-2.86,.68,-2.35,1.88,.42)
    flag('ВЫДАЧА',3.94,.68,-2.35,2.04,.42)
    if(d.brand==='kfc')for(let j=0;j<5;j++){
      bit(1.21+j*.40,1.28,-5.98,.13,.235,.13,0xe2e1dc,cylinder)
      bit(1.21+j*.40,1.236,-5.98,.132,.044,.132,d.color,cylinder)
    }
    if(d.brand==='mcd'){
      for(const z of [1.87,3.29])flag('МакКафе',-9.18,2.36,z,1.24,.37,'#e8cdad',Math.PI/2)
      for(const x of [7.21,8.11])bit(x,1.38,-1.26,.59,.55,.69,0x8f654c,rounded)
      flag('НАПИТКИ',7.64,2.14,-.93,1.58,.36,'#e8d5bf')
    }else if(d.brand==='bk'){
      for(const z of [1.0,2.31,3.62,4.91])bit(-9.11,2.44,z,.13,.52,1.25,0xa47752,rounded)
      for(let i=0;i<3;i++){
        bit(5.24+i*.60,1.42,-4.26,.49,.05,.53,0xa77b59,rounded)
        bit(5.24+i*.60,1.17,-4.26,.48,.05,.52,0xa77b59,rounded)
      }
    }
    const statusBoard=flag('ГОТОВЫЕ ЗАКАЗЫ',5.89,2.22,-2.45,2.63,.61)
    const numCtx=statusBoard.material.map.image.getContext('2d')
    const ticketMap=statusBoard.material.map
    // Actual kitchen line and fixtures, visible from the pickup counter.
    block(0,.57,-6.12,4.99,1.02,.56,steel);bit(0,1.12,-6.12,5.00,.091,.63,steel,rounded,shiny)
    for(const [i,x] of [-3.25,-.71,2.49,5.04].entries()){
      block(x,.61,-7.34,2.12,1.06,1.05,steel)
      bit(x,1.18,-7.34,2.14,.100,1.06,steel,rounded,shiny)
      bit(x,2.50,-7.51,2.22,.44,1.12,plastic,rounded,shiny)
      flag(d.stations[i]??'Напитки',x,2.518,-6.903,1.87,.34,'#e8ecee')
      for(const t of [-.69,-.23,.23,.69]){
        bit(x+t,.79,-6.797,.121,.052,.072,plastic,rounded)
        bit(x+t,1.238,-7.24,.27,.077,.54,i===3?0x575e66:0x50555b,rounded,shiny)
      }
      if(i===1||d.brand==='kfc'){
        for(const q of [-.33,.33]){
          bit(x+q,1.32,-7.30,.48,.20,.39,0xafb0a5,rounded,shiny)
          bit(x+q,1.33,-6.98,.045,.038,.32,ebony)
        }
      }
    }
    block(0,1.28,-9.48,2.02,2.31,.73,steel)
    for(const x of [-.49,.49]){
      bit(x,1.43,-9.06,.96,1.93,.122,plastic)
      bit(x+.31,1.46,-8.97,.071,.39,.10,steel,rounded,shiny)
    }
    for(const x of [3.63,4.53]){
      bit(x,1.27,-6.0,.30,.14,.23,0xcdab71,rounded)
      bit(x,1.334,-5.99,.32,.025,.24,d.color)
    }
    // Closed-off cubicles, sink, mirrors, rails, bins and a screened entrance.
    flag('ТУАЛЕТЫ  →',7.83,1.86,-1.72,2.15,.43,'#eeeeee')
    for(const z of [-6.31,-8.52]){
      block(7.88,1.36,z,2.38,2.53,.12,0xa4a2a1)
      const x=8.11
      bit(x,.40,z-1.41,.30,.61,.45,0xd4d9d9,rounded)
      bit(x,.69,z-1.65,.362,.62,.139,0xd3d9d6,rounded)
      bit(x,.52,z-.80,.43,.078,.42,0xf1efe9)
    }
    block(6.68,1.40,-6.52,.112,2.68,5.73,0x686662)
    block(7.01,1.22,-3.58,.55,2.26,.121,0x8d8884)
    block(8.97,1.22,-3.58,.69,2.26,.121,0x8d8884)
    bit(8.03,2.37,-3.58,1.95,.2,.14,0x8d8884)
    flag('WC',8.05,2.60,-3.49,.62,.36,'#f7e9d7')
    bit(8.50,.81,-5.1,.76,.165,.47,0xe0e1db,rounded)
    bit(8.51,1.56,-5.31,.72,.69,.043,0x8bafc2)
    bit(8.62,1.02,-5.19,.044,.22,.052,steel,cylinder,shiny)
    obstacle(8.49,-5.09,.79,.51)
    const wcDoor=new T.Group();wcDoor.position.set(7.34,0,-3.58);detail.add(wcDoor)
    const leaf=new T.Mesh(base,new T.MeshStandardMaterial({color:0x6b797b}))
    leaf.scale.set(1.24,2.04,.075);leaf.position.set(.62,1.14,0);wcDoor.add(leaf)
    const wcHandle=new T.Mesh(base,shiny);wcHandle.scale.set(.084,.16,.118);wcHandle.position.set(1.056,1.09,.05);wcDoor.add(wcHandle)
    for(const x of [-8.05,8.28]){
      bit(x,.48,3.95,.31,.88,.31,0x5e6761,cylinder)
      bit(x,.931,3.95,.327,.092,.325,0x7d8075,cylinder)
      bit(x,.98,3.95,.232,.019,.232,0x292d2d,cylinder)
    }
    const parked=[]
    let path
    if(!d.building){
    for(const [i,x] of [-8.05,-5.36,4.33,7.07].entries()){
      for(const o of [-1.26,1.26])hull(x+o,.036,8.47,.068,.017,4.54,0xd9d6bd)
      hull(x,.097,6.43,.77,.142,.143,0xa19a8a)
      if(i!==2)parked.push({x,z:8.68,car:carFactory(124+index*4+i)})
    }
    path=[[-14.55,d.road],[-13.60,9.5],[-12.8,4.2],[-12.8,-4.1],[-12.5,-10.4],[-9.4,-12.6],[5.6,-12.6],[11.3,-11.3],[12.6,-8.4],[12.55,-2.1],[12.55,6.2],[14.52,d.road]]
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],yaw=-Math.atan2(v-z,u-x),l=Math.hypot(u-x,v-z)
      hull((x+u)/2,.036,(z+v)/2,l+.18,.05,3.12,0x646469,base,solid,yaw)
      if(i%2===1)hull((x+u)/2,.065,(z+v)/2,.75,.015,.075,0xd5c295,base,solid,yaw)
    }
    for(const side of [-1,1]){
      const x=side*10.47,z=side===-1?-1.35:-4.00
      bit(x,.67,z,.35,1.23,.39,plastic,rounded)
      bit(x,1.43,z,.70,.88,.20,ebony,rounded)
      flag(side===-1?'АВТО · ЗАКАЗ':'АВТО · ВЫДАЧА',x,1.47,z+.126,.62,.61,'#fff0c9',0,'Вперёд по полосе')
      obstacle(x,z,.59,.62)
    }
    for(const [x,z] of [[-10.4,-2.5],[10.4,-4.8],[-16.4,9.6],[16.35,9.75]]){
      hull(x,.83,z,.13,1.62,.135,0xdcba60);hull(x,1.67,z,.157,.096,.157,0x5b646e)
    }
    }
    // Props move along the visible line when a cook handles a ticket.
    const box=new T.Mesh(rounded,new T.MeshStandardMaterial({color:d.paper,roughness:.68}))
    box.scale.set(.28,.12,.23);detail.add(box);box.visible=false
    const bag=new T.Mesh(rounded,new T.MeshStandardMaterial({color:d.paper,roughness:.82}))
    bag.scale.set(.31,.34,.20);bag.position.set(4.30,1.38,-2.84);detail.add(bag);bag.visible=false
    const cup=new T.Mesh(cylinder,new T.MeshStandardMaterial({color:d.color}))
    cup.position.set(4.62,1.287,-2.81);cup.scale.set(.061,.19,.061);detail.add(cup);cup.visible=false
    const ready=new T.PointLight(d.color,0,4,2);ready.position.set(4.29,1.8,-2.83);detail.add(ready)
    floorContact(tile,boxes)
    for(const {group,geo,mat,points} of batches.values()){
      const mesh=new T.InstancedMesh(geo,mat,points.length)
      points.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
      mesh.receiveShadow=true
      group.add(mesh)
    }
    const points=[{kind:'kiosk',x:-2.05,z:3.19,r:1.44},{kind:'kiosk',x:1.52,z:3.18,r:1.28},
      {kind:'cash',x:-2.62,z:-1.77,r:2.05},{kind:'pickup',x:4.43,z:-1.92,r:2.01},
      {kind:'drive',x:-11.77,z:-1.69,r:2.05},{kind:'window',x:11.61,z:-3.91,r:2.08}]
    const place={...d,index,root,detail,doorNodes,wcDoor,boxes,points,statusBoard,numCtx,ticketMap,box,bag,cup,ready,glow,work,parked,opening:0,lastAuto:-1}
    if(d.building)return {...place,points:points.filter(p=>!['drive','window'].includes(p.kind))}
    const spline=new T.CatmullRomCurve3(path.map(([x,z])=>new T.Vector3(x,.089,z)),false,'centripetal')
    spline.arcLengthDivisions=240
    function nearest(x,z){
      let q=0,near=Infinity
      for(let s=0;s<=180;s++){
        const a=spline.getPointAt(s/180),dist=Math.hypot(a.x-x,a.z-z)
        if(dist<near){near=dist;q=s/180}
      }
      return q
    }
    const driveOrder=nearest(-12.8,-1.35),drivePickup=nearest(12.55,-4.0)
    return {...place,spline,driveOrder,drivePickup,car:carFactory(103+index*3)}
  }
  for(const [idx,d] of quickCatalog.entries())places.push(make(d,idx))
  const toLocal=(d,x,z)=>[(x-d.x)*Math.cos(d.a)-(z-d.z)*Math.sin(d.a),(x-d.x)*Math.sin(d.a)+(z-d.z)*Math.cos(d.a)]
  const toWorld=(d,x,z)=>[d.x+x*Math.cos(d.a)+z*Math.sin(d.a),d.z-x*Math.sin(d.a)+z*Math.cos(d.a)]
  function hit(x,z,r,eye=false){
    const d=places.find(d=>Math.abs(x-d.x)<32&&Math.abs(z-d.z)<32)
    if(!d)return null
    const [u,v]=toLocal(d,x,z)
    if(d.building&&(Math.abs(u)>9.56||v< -10.12||v>7.1))return null
    if(Math.abs(u)>18.6||v< -14.25||v>(d.building?7.1:d.road+.38))return null
    if(Math.abs(v-5.9)<r+.10&&Math.abs(u)<9.60&&Math.abs(u)>(d.opening>.63?1.36:.73)-r)return false
    if(!eye&&d.boxes.some(([a,b,w,bh])=>Math.abs(a-u)<w+r&&Math.abs(b-v)<bh+r))return false
    if(eye&&(Math.abs(u)>9.17&&Math.abs(u)<9.58&&v<5.91&&v>-10||
      Math.abs(v+9.95)<r+.19&&Math.abs(u)<9.40))return false
    return true
  }
  function menuAt(player){
    if(!player){context=null;prompt.hidden=true;return}
    const d=places.find(d=>Math.hypot(d.x-player.x,d.z-player.z)<24)
    if(!d){context=null;prompt.hidden=true;return}
    const [x,z]=toLocal(d,player.x,player.z)
    const target=d.points.map(k=>({...k,near:Math.hypot(x-k.x,z-k.z)})).filter(k=>k.near<k.r).sort((a,b)=>a.near-b.near)[0]
    context=target?{d,mode:target.kind}:null
    prompt.hidden=!target
    if(target)prompt.textContent='E · '+hint[target.kind]
  }
  function runCrew(d,active,now,people,eye,player){
    for(const loc of places){
      if(loc===d)continue
      for(const p of loc.staff??[]){p.model.visible=false;p.shadow.visible=false}
    }
    if(!d)return 0
    if(!d.staff&&people.length)d.staff=Array.from({length:4},(_,idx)=>{
      const template=people[(idx+d.index*2)%people.length]
      return crewFactory({...template,id:'quick-'+d.id+'-crew-'+idx},idx)
    })
    if(!d.staff)return 0
    const sec=now*.001
    for(const [i,p] of d.staff.entries()){
      const {model,parts}=p
      model.visible=true;p.shadow.visible=false
      p.uniform=i<3?d.cloth:undefined;p.dress(true)
      const o=active,progress=o?Math.max(0,Math.min(1,(now-o.start)/(o.finish-o.start))):0
      let x,z,yaw=d.a
      if(i===0){x=-3.65+.85*Math.sin(sec*.27);z=-3.57;yaw+=.10*Math.sin(sec*1.2)}
      else if(i===1){x=o?-3.27+4.04*Math.min(1,progress*1.36):-3.27+.78*Math.sin(sec*.34);z=-6.72;yaw+=Math.PI}
      else if(i===2){x=o?1.75+3.14*Math.max(0,(progress-.49)/.51):3.70+.61*Math.sin(sec*.41);z=progress>.79?-4.14:-6.23;yaw+=progress>.79?0:Math.PI}
      else {
        const t=(sec+indexOffset(d.index))%68
        model.visible=t<61
        if(t<9){x=-1.55*t/9;z=6.5-4.4*t/9; yaw+=Math.PI}
        else if(t<20){x=-1.6;z=2.1;yaw+=Math.PI}
        else if(t<30){x=-1.6+(t-20)*.47;z=2.1-(t-20)*.40;yaw+=2.34}
        else if(t<46){x=3.15;z=-1.82;yaw+=Math.PI}
        else{x=3.15-(t-46)*.15;z=-1.82+(t-46)*.53}
      }
      let [px,pz]=toWorld(d,x,z)
      if(i===3&&player&&Math.hypot(px-player.x,pz-player.z)<.85){
        x+=px>player.x?-.73:.73;[px,pz]=toWorld(d,x,z)
      }
      if(i===3&&Math.hypot(px-eye.x,pz-eye.z)<.72)model.visible=false
      model.position.set(px,.12,pz);model.rotation.y=yaw
      if(!parts.ArmR)continue
      const beat=Math.sin(sec*(i<3?5.0:6.1)+i)
      const activeWork=i<3&&(active||i===0)
      parts.Torso.rotation.x=activeWork?.125+.042*beat:.035
      parts.Head.rotation.y=.11*Math.sin(sec*1.41+i)
      parts.ArmR.rotation.set(activeWork?-.38-.20*beat:.13+.15*beat,0,.18)
      parts.ArmL.rotation.set(activeWork?-.37+.16*beat:.13-.15*beat,0,-.18)
      parts.ElbowR.rotation.x=activeWork?-.96+.23*beat:-.34
      parts.ElbowL.rotation.x=activeWork?-.80-.18*beat:-.34
      for(const [j,k] of ['L','R'].entries()){
        parts['Leg'+k].rotation.x=i===3?(j?-1:1)*beat*.24:0
        parts['Knee'+k].rotation.x=i===3?.11+.17*Math.max(0,(j?-1:1)*beat):.06
      }
    }
    return d.staff.filter(p=>p.model.visible).length
  }
  const indexOffset=i=>i*17
  function orderTick(now,eye,player,people,night){
    menuAt(player)
    if(chart.open)renderOrder()
    let focus,job
    for(const d of places){
      const near=showPlace(d,eye)
      if(near>260){d.car?.(undefined,eye);for(const p of d.parked)p.car(undefined,eye);continue}
      for(const p of d.parked){
        const [x,z]=toWorld(d,p.x,p.z)
        p.car({x,z,y:.094,angle:d.a+Math.PI/2},eye)
      }
      const target=player??eye,t=Date.now()
      const [lx,lz]=toLocal(d,target.x,target.z)
      const local=player&&Math.abs(lx)<1.94&&Math.abs(lz-5.89)<2.25
      const guestPhase=(t*.001+indexOffset(d.index))%68
      const want=local||guestPhase<9||guestPhase>55&&guestPhase<62
      d.opening+=(Number(want)-d.opening)*.20
      for(const [leaf,s] of d.doorNodes)leaf.position.x=s*(.765+1.43*d.opening)
      d.wcDoor.rotation.y+=( (player&&Math.hypot(lx-8.01,lz+3.58)<1.66?-1.38:0)-d.wcDoor.rotation.y)*.17
      d.glow.intensity=night?21:9;d.work.intensity=night?15:7.5
      const slot=Math.floor((now-indexOffset(d.index)*1000)/68000)
      if(near<85&&slot!==d.lastAuto){
        d.lastAuto=slot;newOrder(d,(slot+d.index)%4,!d.building&&slot%2===0?'drive':'cash',true)
      }
      const all=serialOrders(d.id)
      const active=all.find(o=>['cook','pack'].includes(phase(o,now)))??(d.auto&&['cook','pack'].includes(phase(d.auto,now))?d.auto:null)
      const ownReady=all.filter(o=>phase(o,now)==='ready')
      const digits=all.filter(o=>o.channel!=='drive').map(o=>[o.no,phase(o,now)])
      const stateKey=JSON.stringify(digits)
      if(d.boardKey!==stateKey){
        d.boardKey=stateKey
        const c=d.numCtx
        c.fillStyle='#19252b';c.fillRect(0,0,640,c.canvas.height/c.getTransform().d)
        const columns=[digits.filter(([,s])=>s!=='ready'),digits.filter(([,s])=>s==='ready')]
        for(const [i,orders] of columns.entries()){
          const x=160+320*i,color=i?'#95efa8':'#ffcf76'
          typeLine(c,i?'Можно забрать':'Готовим',x,35,283,29,color)
          typeLine(c,orders.slice(0,4).map(([n])=>'№'+n).join('  ')||'Нет заказов',x,97,285,orders.length?37:22,'white')
        }
        d.ticketMap.needsUpdate=true
      }
      d.bag.visible=ownReady.length>0||Boolean(active&&phase(active,now)==='pack');d.cup.visible=ownReady.length>0
      d.ready.intensity=ownReady.length?2.4:0
      d.box.visible=Boolean(active)
      if(active){
        const f=T.MathUtils.clamp((now-active.start)/(active.finish-active.start),0,1)
        d.box.position.set(-3.23+f*7.64,1.26+.13*Math.sin(f*11),-7.22+Math.max(0,f-.66)*11.1)
        d.box.rotation.y=f*1.21
      }
      if(near<40&&(!focus||near<focus.near)){focus={d,near};job=active}
      if(d.building)continue
      const carT=(now*.001+d.index*11)%79
      const open=d.driveOrder,pass=d.drivePickup
      const ease=n=>Math.max(0,Math.min(1,n))
      const along=carT<18?ease(carT/18)*open:carT<24?open:carT<44?open+ease((carT-24)/20)*(pass-open):carT<52?pass:pass+ease((carT-52)/25)*(1-pass)
      const p=d.spline.getPointAt(along),v=d.spline.getTangentAt(along)
      const [x,z]=toWorld(d,p.x,p.z)
      d.car(carT>0.8&&carT<77?{x,z,y:.093,angle:d.a-Math.atan2(v.z,v.x)}:undefined,eye)
    }
    const crew=runCrew(focus?.d,job,now,people,eye,player)
    return {
      place:context?.d.title??'',mode:context?.mode??'',orders:state.orders.map(o=>[o.shop,o.no,o.taken?'taken':phase(o,now),o.channel]),
      arm:focus?.d.staff?.length??0,staffVisible:crew,picked:pointer?.until>now?pointer.item:null
    }
  }
  function showPlace(d,eye){
    const distance=Math.hypot(d.x-eye.x,d.z-eye.z,eye.y*.5)
    d.root.visible=distance<260;d.detail.visible=distance<115
    return distance
  }
  const prepareView=eye=>{for(const d of places)showPlace(d,eye)}
  return {places,hit,activate,orderTick,toWorld,toLocal,prepareView}
}


// A walk-in market on the existing gallery plot, not a second supermarket icon.
export const marketSite={...marketStreetSite,entry:-11.38,title:'Перекрёсток · набережная Лаванда'}
export function valleyMarket(street,makeCrew){
  const {x,z,a,w,d,entry}=marketSite
  const local=(x1,z1)=>[(x1-x)*Math.cos(a)-(z1-z)*Math.sin(a),(x1-x)*Math.sin(a)+(z1-z)*Math.cos(a)]
  const world=(u,v)=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]
  const hall=new T.Group(),detail=new T.Group();hall.position.set(x,0,z);hall.rotation.y=a;hall.add(detail);street.add(hall)
  const box=new T.BoxGeometry(),smooth=new RoundedBoxGeometry(1,1,1,2,.065)
  const timber=surface('wood'),plaster=surface('plaster')
  const skin=new T.MeshStandardMaterial({roughness:.39})
  const ball=new T.SphereGeometry(1,12,9),cyl=new T.CylinderGeometry(1,1,1,10)
  const matte=new T.MeshStandardMaterial({roughness:.79}),chrome=new T.MeshStandardMaterial({roughness:.36,metalness:.45})
  const light=new T.MeshBasicMaterial({color:0xffffff}),batch=new Map(),tmp=new T.Object3D(),collision=[],actions=[]
  const green=0x287357,dark=0x273d37,white=0xe6e8df,stone=0xc1c6bf,oak=0xc5a27e
  const catalog={
    produce:[['Яблоки Голден',149,0xbac054],['Мандарины',229,0xf4a147],['Томаты',219,0xcf5147],['Авокадо',189,0x507b4e]],
    bakery:[['Багет',119,0xc9884d],['Круассан',99,0xe1a566],['Ржаной хлеб',139,0x97623e]],
    freezer:[['Ягоды замороженные',329,0xa25982],['Пельмени',359,0x538b9a],['Мороженое',199,0xb2c6db]],
    snacks:[['Чипсы с паприкой',159,0xdf8551],['Шоколад',129,0x905f7c],['Орехи',219,0xa9a55e],['Крекеры',119,0xe0b57a]],
    home:[['Средство для посуды',239,0x58ab7a],['Бумажные полотенца',249,0xb8c8d7],['Губки и салфетки',119,0xc8b166]],
    milk:[['Молоко 2,5%',115,0x6fa4d3],['Йогурт',89,0xd98eaa],['Сыр',299,0xe2b886],['Сметана',135,0x9cb493]],
    grocery:[['Паста',169,0xe9a26d],['Рис',179,0xc9a382],['Кофе',399,0x805e48],['Оливковое масло',569,0x849e5f]],
    deli:[['Салат с курицей',239,0x8ea65b],['Сэндвич',219,0xb7a475],['Горячая выпечка',179,0xd19c67]],
  }
  const title={produce:'ОВОЩИ И ФРУКТЫ',bakery:'ПЕКАРНЯ',freezer:'ЗАМОРОЖЕННЫЕ ПРОДУКТЫ',snacks:'СНЕКИ И СЛАДОСТИ',home:'ТОВАРЫ ДЛЯ ДОМА',milk:'МОЛОКО И СЫР',grocery:'БАКАЛЕЯ',deli:'КУЛИНАРИЯ'}
  function bit(x,y,z,w,h,d,color,g=box,m=matte,angle=0,root=detail){
    if(m===matte){
      if(color===oak||color===0xb47a48||color===0xd09c65||color===0xbb8250)m=timber
      else if(color===0xa8a799||color===0xb1b1a2)m=plaster
    }
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(0,angle,0);tmp.updateMatrix()
    const k=g.id+':'+m.id+':'+root.id
    if(!batch.has(k))batch.set(k,{g,m,root,items:[]})
    batch.get(k).items.push([tmp.matrix.clone(),new T.Color(color)])
  }
  function body(x,y,z,w,h,d,c){bit(x,y,z,w,h,d,c);collision.push([x,z,w*.5,d*.5])}
  const shell=(...arg)=>bit(...arg,box,matte,0,hall)
  function paint(w,h,draw){
 if(window.ride.compact){const t=valleySheet(w,h,draw,256);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
    const c=paintSheet(w,h,draw)
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=5;return t
  }
  function card(text,x,y,z,w,h,col='#e8f2ec',bg='#1c5741',ry=0,sub=''){
    const map=paint(768,Math.round(768*h/w),c=>wayfinding(c,w,h,text,sub,bg,col,'market'))
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
    mesh.position.set(x,y,z);mesh.rotation.y=ry;detail.add(mesh);return mesh
  }
  const tile=paint(384,384,c=>{
    for(let u=0;u<8;u++)for(let v=0;v<8;v++){
      c.fillStyle=['#bfc2b9','#c5c6bc','#cdcdc3','#c0bfb7'][(u*13+v*7)%4]
      c.fillRect(u*48,v*48,48,48);c.fillStyle='#88887f';c.fillRect(u*48,v*48,.6,48);c.fillRect(u*48,v*48,48,.6)
    }
  })
  tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.repeat.set(4.7,3.45)
  const floor=new T.Mesh(new T.PlaneGeometry(w*1.986,d*1.978),surface('ceramic',{map:tile}))
  floor.rotation.x=-Math.PI/2;floor.position.y=.117;detail.add(floor)
  shell(0,.035,0,w*2.01,.148,d*2.025,0x807d70)
  shell(0,5.95,0,w*2+.37,.33,d*2+.42,0x506059)
  shell(0,6.16,0,w*2+.43,.085,d*2+.37,0xd8e1da)
  shell(0,5.49,d,w*2+.17,.76,.51,dark)
  shell(0,5.43,d+.33,w*2+.41,.09,.66,green)
  for(const side of [-1,1])shell(side*w,2.99,0,.29,5.91,d*2,0xa8a799)
  shell(0,2.99,-d,w*2,5.90,.29,0xb1b1a2)
  const glassMat=new T.MeshPhysicalMaterial({color:0xb3d0d5,metalness:.08,roughness:.21,transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide})
  function pane(x,y,z,w,h,angle=0){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),glassMat);m.position.set(x,y,z);m.rotation.y=angle;detail.add(m)
  }
  const gaps=[[-w,entry-1.29],[entry+1.29,10.94],[13.33,w]]
  for(const [l,r] of gaps){
    const n=Math.max(1,Math.ceil((r-l)/2.62)),p=(r-l)/n
    for(let i=0;i<n;i++){
      const u=l+(i+.5)*p
      pane(u,2.34,d+.02,p-.09,3.6)
      shell(u,.30,d,p,.58,.22,0x5d6860)
      bit(u-p*.5,2.34,d+.04,.092,4.24,.14,dark)
      bit(u,3.60,d+.05,p,.055,.112,dark)
    }
  }
  // The entrances connect directly to the embankment, not to an unpaved apron.
  shell(0,.018,d+2.35,w*2+.42,.069,4.66,0x9d8573)
  const winterPaving=[0xaf9985,0xb09b8a,0xa98e78,0xb8a591,0xa99281]
  for(let u=0;u<73;u++)for(let v=0;v<15;v++){
    const px=-18.53+u*.515+(v%2)*.12
    bit(px,.052,d+.164+v*.31,.502,.013,.300,winterPaving[(u*11+v*7+Math.floor(u*v/31))%5])
  }
  for(const [u,sign] of [[entry,-1],[12.13,1]]){
    const px=u+sign*3.05
    body(px,.45,d+.83,.56,.88,.56,0x3b524a)
    bit(px,.895,d+.83,.61,.085,.61,0x546962,smooth)
    bit(px,.941,d+.83,.30,.024,.31,dark,smooth)
    for(let j=0;j<4;j++)bit(u-.81+j*.54,.071,d+1.78,.17,.018,.31,0xc9a667,smooth)
  }
  marketDesign({hall,detail,bit,shell,body,box,light,matte,chrome,cyl,ball,entry,w,d})
  const doors=[]
  for(const cx of [entry,12.13])for(const s of [-1,1]){
    const g=new T.Group();g.position.set(cx+s*.63,0,d+.007);detail.add(g)
    const p=new T.Mesh(new T.PlaneGeometry(1.25,2.87),glassMat);p.position.y=1.57;g.add(p)
    for(const u of [-.59,.59]){
      const upright=new T.Mesh(box,new T.MeshStandardMaterial({color:dark}));upright.scale.set(.056,2.89,.09);upright.position.set(u,1.57,0);g.add(upright)
    }
    const sticker=new T.Mesh(box,new T.MeshBasicMaterial({color:0x39876a}));sticker.position.set(0,1.43,.022);sticker.scale.set(1.24,.092,.016);g.add(sticker)
    doors.push({g,cx,s,t:0})
  }
  bit(entry,.132,d-1.0,2.40,.029,1.63,0x46524a)
  shell(entry,.054,d+.76,3.21,.100,1.77,0xb5a598)
  shell(12.13,.06,d+.75,3.43,.114,1.77,0xb5a598)
  for(let i=0;i<5;i++){
    const x=entry+2.46+i*.70
    const z=d-1.35
    bit(x,.33,z,.49,.134,.61,0x71827e,smooth,chrome)
    bit(x,.62,z,.52,.24,.57,0x889995,smooth,chrome)
    bit(x,.76,z+.24,.51,.077,.043,green)
  }
  for(const z of [-14,-9.7,-6,-2,2.4,6.3,10.45,14.35])for(const x of [-15,-10,-5,0,5,10,15]){
    bit(x,5.55,z,.033,.37,.033,dark)
    bit(x,5.30,z,3.10,.094,.18,white,box,light)
  }
  const fill=new T.PointLight(0xeefffa,19,41,1.2);fill.position.set(0,4.9,0);detail.add(fill)
  const colorFor=()=>[0xeab58a,0xe3d484,0x567f9b,0x9397bf,0xe6a7a3,0x6fa281]
  function items(r,kind,x,y,z,dir=0){
    const list=catalog[kind],c=list[r%list.length][2], k=r%3
    if(kind==='produce'){
      const variation=Math.sin(217*x+71*z+17*y),tilt=Math.cos(x*52-z*61)
      const radius=.085+.008*variation
      const tone=new T.Color(c).offsetHSL(.018*tilt,.06*variation,.044*variation)
      const px=x+tilt*.013,pz=z-variation*.014
      const height=radius*[1.05,.91,.93,1.24][r]
      bit(px,y+tilt*.009,pz,radius,height,.089,tone,ball,skin,tilt)
      if(r===2||r===0)bit(px,y+height+.006,pz,.029,.011,.013,0x527138,ball,matte,tilt*3)
    }else if(kind==='bakery'){
      bit(x,y,z,.203,.074,.104,c,ball,matte,dir+.11)
      for(const n of [-.055,.064])bit(x+n,y+.067,z,.027,.009,.11,0xe9c482,box,matte,dir+.31)
    }else if(kind==='milk'||kind==='home'&&r%2===1){
      bit(x,y+.025,z,.091,.24,.078,c,cyl)
      bit(x,y+.155,z,.052,.026,.051,white,cyl)
      bit(x,y+.012,z,.107,.084,.106,0xe9e4d5,cyl)
    }else {
      const w=.135+(r%3)*.021,h=.175+k*.031
      bit(x,y,z,w,h,.081,c,smooth,matte,dir)
      bit(x,y+.031,z+.047,w*.68,.039,.011,colorFor()[r%6],box,matte,dir)
      bit(x,y-.024,z+.047,w*.54,.024,.009,white,box,matte,dir)
    }
  }
  const add=(kind,x,z,dist=1.95,lane=null)=>actions.push({kind,x,z,dist,lane})
  function island(x,z,kind,j){
    body(x,.55,z,2.66,.88,1.49,oak)
    bit(x,1.019,z,2.74,.109,1.52,0x5d7854,smooth)
    for(let u=-6;u<=6;u++)for(let v=-3;v<=3;v++)items(j,kind,x+u*.18,1.17+(v%2)*.022,z+v*.176)
    for(const side of [-1,1]){
      bit(x+side*1.348,1.12,z,.084,.21,1.59,oak)
      bit(x,1.12,z+side*.75,2.83,.166,.079,oak)
    }
    for(let i=-7;i<=7;i++)for(const sign of [-1,1])bit(x+i*.17,.61,z+sign*.756,.144,.75,.055,i%3?0xb47a48:0xd09c65)
    if(kind==='produce')for(let u=-5;u<=5;u++)for(let v=-2;v<=2;v++)items(j,kind,x+u*.18+.06,1.304+Math.cos(v)*.035,z+v*.176+.075)
    const [name,price]=catalog[kind][j]
    const ticket=paint(640,400,c=>pricePrint(c,name,price,(kind==='produce'?1100:2100)+j,kind==='produce'&&j!==3?'кг':'шт.'))
    const stock=new T.MeshBasicMaterial({map:ticket})
    for(const side of [-1,1]){
      bit(x,1.09,z+side*.814,.668,.428,.046,0x293130,smooth)
      const tag=new T.Mesh(new T.PlaneGeometry(.64,.4),stock)
      tag.position.set(x,1.09,z+side*.842)
      tag.rotation.y=side===1?0:Math.PI
      detail.add(tag)
    }
    add(kind,x,z+1.61,1.74);add(kind,x,z-1.59,1.72)
  }
  function shelf(x,z,kind,length,aisle){
    body(x,.36,z,1.44,.48,length,dark)
    bit(x,.92,z,.12,1.82,length,0x91978e)
    for(const side of [-1,1]){
      for(let k=0;k<4;k++){
        const y=.83+k*.43
        bit(x+side*.379,y-.108,z,.775,.069,length+.08,white)
        for(let j=0;j<Math.floor(length/.258);j++){
          const a=z-length/2+.155+j*.258,rr=(j%4+k*3)%catalog[kind].length
          items(rr,kind,x+side*.56,y,a,side*Math.PI/2)
          if(j%4===1)bit(x+side*.78,y-.069,a,.044,.053,.185,0xf4dfb5)
        }
      }
      for(const v of [-length*.28,length*.28])add(kind,x+side*1.58,z+v,1.73)
    }
    for(const z1 of [z-length*.5-.015,z+length*.5+.015])bit(x,1.22,z1,1.51,1.09,.089,green)
    const end=paint(600,400,c=>{
      c.fillStyle='#06483b';c.fillRect(0,0,600,400)
      typeLine(c,String(aisle).padStart(2,'0'),300,122,480,156,'#bbef71')
      typeLine(c,title[kind],300,274,536,54,'#fffcf4')
      c.fillStyle='#4cb68e';c.fillRect(244,346,112,6)
    })
    const plaque=new T.Mesh(new T.PlaneGeometry(1.50,1),new T.MeshBasicMaterial({map:end}))
    plaque.position.set(x,1.22,z+length*.5+.067)
    detail.add(plaque)
  }
  island(-12.0,8.95,'produce',1);island(-8.25,8.95,'produce',2)
  island(-15.48,5.17,'bakery',0)
  island(-12.0,5.17,'produce',0);island(-8.25,5.18,'produce',3);island(-12.05,1.10,'produce',2)
  island(-15.48,-2.98,'bakery',1);island(-15.48,1.16,'bakery',2)
  for(const [i,[x,kind]] of [[-7.4,'grocery'],[-3.95,'snacks'],[-.53,'grocery'],[2.90,'home'],[6.36,'snacks']].entries()){
    shelf(x,-.28,kind,5.07+(i%2)*.84,i+1)
    shelf(x,-8.48,kind,7.12,i+6)
  }
  function cold(x,z,w1,kind,island=false){
    const d=1.01
    body(x,.48,z,w1,.73,d,0x666f6b)
    bit(x,1.13,z,w1,.15,d+.045,white)
    const n=Math.ceil(w1/1.0)
    for(let j=0;j<n;j++){
      const u=x-w1*.5+(j+.5)*w1/n
      for(let k=0;k<3;k++){
        const h=island?.86:1.10+k*.38
        for(let i=-1;i<=1;i++)items(j+k+i+1>0?j+k+i+1:0,kind,u+i*.185,h,z+.22)
        if(!island)bit(u,h-.151,z+.18,w1/n-.05,.042,.57,white)
      }
      if(!island){
        pane(u,1.68,z+.48,w1/n-.064,1.49)
        bit(u-w1/n*.5,1.68,z+.5,.057,1.56,.053,0x74817c)
        bit(u+.34,1.53,z+.564,.032,.29,.076,white)
      }
      if(j%2===0)add(kind,u,z+1.47,1.59)
    }
    bit(x,island?1.146:2.46,z,w1+.045,.078,.98,white)
    if(!island)bit(x,2.40,z+.326,w1-.06,.031,.095,0xd6f5fb,box,light)
    card(title[kind],x,island?1.50:2.85,z+.528,Math.min(w1,5.5),.41)
  }
  cold(-8.12,-15.70,12.34,'milk')
  cold(7.78,-15.72,14.58,'freezer')
  cold(-10.14,-5.62,3.93,'freezer',true)
  cold(12.15,-4.58,6.10,'deli',false)
  for(const x of [10.1,13.1]){
    body(x,.64,-1.85,2.85,.99,1.06,oak)
    pane(x,1.37,-1.29,2.67,.43)
    for(let q=-3;q<=3;q++){
      bit(x+q*.36,1.19,-1.65,.24,.078,.24,dark,smooth)
      items(q+3,'deli',x+q*.36,1.32,-1.64)
    }
    add('deli',x,-.15,1.82)
  }
  card('ПЕКАРНЯ  /  КУЛИНАРИЯ',12.20,3.81,-5.04,7.24,.58,'#f5ead5','#785c43')

  const checkouts=[9.05,12.55,16.05].map((x,i)=>({x,number:i+1,z:6.75,staffX:x+1.02,staffZ:7.02}))
  function suspended(text,sub,x,y,z,width,color='#215845'){
    bit(x,y,z,width,.69,.095,0x254239,smooth)
    card(text,x,y,z-.054,width-.12,.62,'#f5fdf5',color,Math.PI,sub)
    card(text,x,y,z+.054,width-.12,.62,'#f5fdf5',color,0,sub)
    for(const u of [-1,1])bit(x+u*(width*.34),4.09,z,.035,1.52,.035,dark)
  }
  for(const {x,z,number,staffX,staffZ} of checkouts){
    // The belt, scanner and packing deck are one continuous lane;
    // the cashier stands on their own mat beside it, not inside the cabinet.
    body(x,.575,z,1.14,.91,3.66,0x516762)
    bit(x,.217,z,1.22,.207,3.74,0x333f3b,smooth)
    bit(x,.955,z-.94,1.24,.116,1.73,0xabb7ad,smooth,chrome)
    bit(x,1.026,z-.94,.91,.041,1.58,0x2b3332,smooth)
    for(const u of [-1,1])bit(x+u*.516,1.06,z-.94,.055,.079,1.66,0x647873,smooth)
    bit(x,1.048,z-1.55,.72,.042,.064,0x6db299,smooth)
    bit(x,1.032,z+.035,1.23,.118,.58,0xb8c2b8,smooth,chrome)
    bit(x-.15,1.101,z+.021,.45,.021,.34,0x263634,smooth)
    bit(x-.15,1.115,z+.021,.34,.012,.023,0xce5b47,box,light)
    bit(x,.997,z+1.16,1.29,.124,1.55,0xabb7ae,smooth,chrome)
    for(const u of [-1,1])bit(x+u*.59,1.075,z+1.12,.045,.171,1.45,0x737e75,smooth)
    bit(x+.22,1.23,z+.37,.274,.28,.29,0x374843,smooth)
    bit(x+.25,1.485,z+.37,.094,.40,.70,0x263732,smooth)
    card('КАССА '+number,x+.306,1.49,z+.37,.64,.322,'#d9f3e5','#273b34',Math.PI/2,'Рабочее место')
    bit(x-.52,1.16,z+.48,.19,.12,.30,0x25332f,smooth)
    bit(x-.515,1.226,z+.46,.124,.01,.12,0x7ccbb4,box,light)
    bit(x-.64,.597,z,.046,.32,.94,0x24745a,smooth)
    card('0'+number,x-.673,.602,z,.64,.28,'#ffffff','#1a5d49',-Math.PI/2)
    for(const v of [.78,1.02,1.26])bit(x+.625,.74,z+v,.13,.21,.022,0xe1e7d7)
    bit(staffX,.128,staffZ,.76,.019,1.15,0x333e39,smooth)
    suspended('КАССА 0'+number,'ОТКРЫТА',x-.69,3.19,4.63,2.37)
    bit(x+.51,2.69,z-1.53,.053,3.1,.053,0x344b42,cyl,chrome)
    bit(x+.51,4.24,z-1.53,.18,.19,.18,0x74dc8b,cyl,light)
    for(let j=0;j<4;j++)bit(x-1.16,.124,3.08+j*.169,.56,.012,.062,0x669c85,smooth)
    add('cash',x-1.15,z-.55,1.19,number)
  }
  // After both types of checkout the concourse leads into a broad,
  // separately marked exit lane. No barrier blocks the doorway itself.
  function rail(x,z,width,length){
    body(x,.61,z,width,1.02,length,0x42594e)
    bit(x,1.13,z,width+.075,.09,length+.073,0x7c9e8c,smooth)
  }
  for(const u of [10.25,14.01])rail(u,14.21,.13,3.47)
  rail(8.87,12.46,2.76,.13)
  rail(15.73,12.46,3.44,.13)
  for(const u of [11.11,12.13,13.15])bit(u,.123,14.19,.056,.013,3.22,0x589974)
  for(const v of [10.67,12.9,14.2,15.53]){
    for(const side of [-1,1])bit(12.13+side*.13,.126,v,.351,.018,.059,0x4d9870,smooth,matte,side*.66)
    bit(12.13,.126,v-.169,.061,.018,.293,0x4d9870,smooth)
  }
  for(const [px,label,sub] of [[entry,'ВХОД','Торговый зал'],[12.13,'ВЫХОД','На набережную']]){
    bit(px,3.244,d-.385,3.58,.65,.15,0x265747,smooth)
    card(label,px,3.246,d-.477,3.39,.61,'#f6fff9','#1c5948',Math.PI,sub)
  }
  suspended('ВЫХОД','НА НАБЕРЕЖНУЮ',12.13,3.22,12.07,3.40)
  suspended('КСО  01–03','САМООБСЛУЖИВАНИЕ',4.24,3.18,7.10,3.91)
  for(const i of [0,1,2]){
    const x=1.98+i*2.20,z=8.92
    body(x,.53,z,1.38,.94,.80,0x227058)
    bit(x-.19,1.41,z,.53,.73,.103,0x2f4038,smooth)
    card('КСО',x-.19,1.47,z-.067,.43,.49,'#d6fee7','#385d4e',Math.PI,'Сканер')
    bit(x+.39,1.13,z,.55,.095,.50,0xc1cbbb,smooth,chrome)
    for(const v of [-1,1])bit(x,.15,z+v*.59,.134,.14,.146,0x647b69)
    add('self',x,z-1.18,1.17,i+1)
  }

  card('←  ТОРГОВЫЙ ЗАЛ   |   КАССЫ  →',.29,4.13,6.57,11.0,.51)
  const cartGeom=new RoundedBoxGeometry(1,1,1,1,.08)
  function cartModel(){
    const g=new T.Group(),mat=new T.MeshStandardMaterial({color:0x869791,metalness:.46,roughness:.48})
    const voidMat=new T.MeshStandardMaterial({color:green,roughness:.7})
    const add=(x,y,z,w,h,d,green=false)=>{
      const m=new T.Mesh(cartGeom,green?voidMat:mat);m.scale.set(w,h,d);m.position.set(x,y,z);g.add(m)
    }
    for(const t of [-1,1]){
      for(const s of [-1,1])add(t*.24,.11,s*.31,.11,.17,.11)
      add(t*.24,.29,0,.047,.322,.62)
      add(t*.23,.91,.095,.043,.058,.68)
      for(let j=-2;j<=2;j++)add(t*.24,.69,j*.122,.034,.406,.026)
    }
    add(0,.47,.04,.49,.047,.70)
    add(0,.93,-.44,.63,.071,.075,true)
    detail.add(g)
    return g
  }
  const cart=cartModel()
  floorContact(floor,collision)
  for(const {root,g,m,items} of batch.values()){
    const node=new T.InstancedMesh(g,m,items.length);items.forEach(([p,c],i)=>{node.setMatrixAt(i,p);node.setColorAt(i,c)})
    node.receiveShadow=true;root.add(node)
  }
  const prompt=document.createElement('button'),dlg=document.createElement('dialog');prompt.id='marketAction';dlg.id='marketPanel';prompt.hidden=true
  prompt.className='primary';dlg.className='glass';document.body.append(prompt,dlg)
  let active=null,activeLane=null,basket=[],paid=null,workers=[],payment=0
  try{const saved=JSON.parse(localStorage.getItem('lolztown-market-v1')||'{}');basket=Array.isArray(saved.basket)?saved.basket:[];paid=saved.paid??null}catch{/* Empty basket for a new game. */}
  function storage(){try{localStorage.setItem('lolztown-market-v1',JSON.stringify({basket,paid}))}catch{/* Temporary cart still works. */}}
  const putText=(tag,text,root)=>{const e=document.createElement(tag);e.textContent=text;root.append(e);return e}
  function render(what,lane=null){
    dlg.replaceChildren()
    const head=putText('div','Перекрёсток',dlg);head.className='marketBrand'
    putText('h3',title[what]??(what==='self'?'Касса самообслуживания':'Касса с кассиром')+(lane?' · №'+lane:''),dlg)
    const close=putText('button','Закрыть',dlg);close.className='qsClose';close.onclick=()=>dlg.close()
    if(catalog[what]){
      const shelf=putText('div','',dlg);shelf.className='marketList'
      catalog[what].forEach(([label,price],i)=>{
        const button=putText('button',label+' · '+price+' ₽',shelf)
        button.onclick=()=>{basket.push({label,price,id:what+'-'+i,scan:false});storage();render(what,lane)}
      })
    }else if(!basket.length){
      putText('p',paid?'Чек №'+paid.id+' · '+paid.total+' ₽. Оплачено в тестовой кассе.':'Корзина пустая. Выберите товары в отделах.',dlg)
    }else{
      const self=what==='self'
      for(const [i,o] of basket.entries()){
        const row=putText('div',o.label+' · '+o.price+' ₽',dlg);row.className='marketItem'
        if(self&&!o.scan){
          const b=putText('button','Сканировать',row);b.onclick=()=>{basket[i].scan=true;storage();render(what,lane)}
        }else if(self)putText('small',' ✓',row)
      }
      const total=basket.reduce((n,o)=>n+o.price,0)
      const pay=putText('button','Оплатить · '+total+' ₽',dlg);pay.className='primary'
      pay.disabled=(self&&basket.some(o=>!o.scan))||payment>0
      pay.onclick=()=>{
        if(payment)return
        const mark=()=>{
          paid={id:String(Date.now()).slice(-5),total,items:basket.length,mode:what,lane}
          payment=0;basket=[];storage();if(dlg.open)render(what,lane)
        }
        if(self)mark()
        else{payment=Date.now();pay.disabled=true;pay.textContent='Кассир пробивает товары…';setTimeout(mark,1350)}
      }
    }
    putText('p',basket.length+' в корзине. Игровая покупка, без реальной оплаты.',dlg)
  }
  function activate(){
    if(!active||document.querySelector('dialog[open]'))return false
    render(active,activeLane);dlg.showModal();return true
  }
  prompt.onclick=activate
  function hit(px,pz,r=.33,eye=false){
    const [u,v]=local(px,pz)
    if(Math.abs(u)>w+2.8||Math.abs(v)>d+2.7)return null
    if(Math.abs(v-d)<r+.145){
      const pass=doors.some(k=>Math.abs(u-k.cx)<(k.t>.58?1.26:.63)-r)
      if(!pass&&Math.abs(u)<w+.2)return false
    }
    if(Math.abs(Math.abs(u)-w)<r+.17&&v>-d&&v<d||Math.abs(v+d)<r+.17&&Math.abs(u)<w)return false
    if(!eye&&collision.some(([x,z,w,d])=>Math.abs(u-x)<w+r&&Math.abs(v-z)<d+r))return false
    return true
  }
  function tick(eye,player,npcs,now,night){
    const range=prepareView(eye)
    active=activeLane=null;prompt.hidden=true
    if(range>=75){
      for(const n of workers)n.model.visible=false
      return stats()
    }
    const target=player??eye,[u,v]=local(target.x,target.z)
    for(const door of doors){
      const onApproach=door.cx===entry?v>=d-.08:v<=d+.08
      const yes=!!player&&Math.hypot(u-door.cx,v-d)<2.30&&(onApproach||door.t>.20)
      door.t+=(Number(yes)-door.t)*.24
      door.g.position.x=door.cx+door.s*(.63+door.t*1.18)
    }
    if(player){
      const obj=actions.map(o=>({...o,gap:Math.hypot(o.x-u,o.z-v)})).filter(o=>o.gap<o.dist).sort((a,b)=>a.gap-b.gap)[0]
      if(obj){active=obj.kind;activeLane=obj.lane;prompt.textContent='E · '+(title[active]??(active==='self'?'КСО':'Касса'))+(activeLane?' №'+activeLane:'')+'  /  '+basket.length+' шт.';prompt.hidden=false}
    }
    if(!workers.length&&npcs.length)workers=[0,1,2,3,4,5].map((i)=>makeCrew({...npcs[i%npcs.length],id:'perekrestok-'+i},i))
    const sec=now*.001
    fill.intensity=night?29:16
    for(const [i,n] of workers.entries()){
      let x,z,direction=0
      const checkout=checkouts[i],roaming=i===5
      if(checkout){x=checkout.staffX;z=checkout.staffZ;direction=-Math.PI/2}
      else if(i===3){x=-15.85;z=-3.95+.68*Math.sin(sec*.29);direction=Math.PI*.49}
      else if(i===4){x=12.19+.41*Math.sin(sec*.65);z=-3.04}
      else {
        const t=(sec%43)/43
        x=-9.52+14.48*t;z=3.13;direction=Math.PI/2
      }
      const [tx,tz]=world(x,z)
      n.model.visible=!roaming||Math.hypot(tx-eye.x,tz-eye.z)>.68
      n.model.position.set(tx,.120,tz);n.model.rotation.y=a+direction
      n.uniform=roaming?undefined:green;n.dress(true)
      const p=n.parts,s=Math.sin(sec*(roaming?8:3.8)+i)
      p.ArmL.rotation.x=roaming?-.40:-.36+.099*s;p.ArmR.rotation.x=roaming?-.40:-.45-.14*s
      p.ElbowL.rotation.x=roaming?-.54:-.87;p.ElbowR.rotation.x=roaming?-.54:-.69+.15*s
      p.Torso.rotation.x=.055+.034*s
      if(roaming){
        p.LegL.rotation.x=s*.23;p.LegR.rotation.x=-s*.23
        p.KneeL.rotation.x=.07+.19*Math.max(0,s);p.KneeR.rotation.x=.07+.19*Math.max(0,-s)
        cart.position.set(x+.48,.12,z);cart.rotation.y=Math.PI/2
      }
    }
    return stats()
  }
  function stats(){return {action:active,lane:activeLane,items:basket.length,scanned:basket.filter(o=>o.scan).length,receipt:paid,crew:workers.filter(n=>n.model.visible).length,cashiers:workers.slice(0,3).filter(n=>n.model.visible).length,open:doors[0].t,exitOpen:doors[2].t}}
  function prepareView(eye){
    const distance=Math.hypot(eye.x-x,eye.z-z,eye.y*.7)
    hall.visible=distance<280;detail.visible=distance<110
    return distance
  }
  return {site:marketSite,world,local,hit,tick,activate,prepareView}
}


// Artwork is shared by street and hotel branches. All coordinates are local metres.
const prints=new Map()
function panel(parent,key,x,y,z,w,h,draw,angle=0){
  key += ":"+w+":"+h
  if(!prints.has(key)){
    const sheet=document.createElement('canvas')
    sheet.width=window.ride.compact?(w<h?144:320):w<h?512:1024
    sheet.height=Math.round(sheet.width*h/w)
    const ctx=sheet.getContext('2d')
    ctx.scale(sheet.width/1000,sheet.height/500)
    draw(ctx)
    const map=new T.CanvasTexture(sheet)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=8
    prints.set(key,new T.MeshBasicMaterial({map,transparent:true,alphaTest:.08}))
  }
  const plane=new T.Mesh(new T.PlaneGeometry(w,h),prints.get(key))
  plane.position.set(x,y,z)
  plane.rotation.y=angle
  parent.add(plane)
  return plane
}
function word(c,title,x,y,size,color,width=940,font='bold'){
  typeLine(c,title,x,y-size*.35,width,size*.74,color,font+' @ "Segoe UI", Arial')
}
function lettering(parent,title,x,y,z,w,h,color,font,angle=0){
  panel(parent,title+color+w,x,y,z,w,h,c=>{
    c.shadowColor='#100910ad'
    c.shadowBlur=6
    c.shadowOffsetY=5
    typeLine(c,title,500,250,963,358,color,title==='KFC'?'italic bold @ Georgia':(font||'bold')+' @ "Segoe UI", Arial')
  },angle)
}
function oval(c,x,y,w,h,color){
  c.fillStyle=color
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,Math.PI*2)
  c.fill()
}
function badge(c){
  oval(c,500,250,490,245,'#174294')
  oval(c,520,234,458,231,'#fff9ed')
  c.translate(500,238)
  c.scale(2,1)
  c.rotate(-.23)
  oval(c,0,0,192,215,'#ffac12')
  c.fillStyle='#fff9ed'
  c.fillRect(-212,-115,424,230)
  word(c,'BURGER',0,-10,101,'#d02119',398,'900')
  word(c,'KING',0,100,136,'#d02119',388,'900')
}
function arches(c){
  c.lineWidth=88
  c.strokeStyle='#ffbf00'
  c.beginPath()
  c.moveTo(70,476)
  c.bezierCurveTo(78,-105,490,-95,500,436)
  c.bezierCurveTo(520,-95,928,-105,930,476)
  c.stroke()
}
function food(c,d,i){
  const red=d.brand==='kfc',king=d.brand==='bk'
  const gradient=c.createLinearGradient(0,0,900,500)
  gradient.addColorStop(0,red?'#a50b20':king?'#602315':'#202329')
  gradient.addColorStop(1,red?'#e73924':king?'#b74714':'#584138')
  c.fillStyle=gradient
  c.fillRect(0,0,1000,500)
  oval(c,500,336,320,29,'#25080769')
  if(red&&i%2===0||d.menu[i].includes('фри')||d.menu[i].includes('Фри')){
    for(let j=0;j<27;j++){
      const x=340+j*12,y=58+Math.sin(j*33)*28
      if(red&&i%2===0){
        for(let k=0;k<18;k++)oval(c,x+Math.sin(k*7)*32,y+14+k*6,23,18,k%3?'#ea8c1b':'#ffbb4b')
      }else{
        c.fillStyle=j%2?'#ffcd4e':'#ffa222'
        c.fillRect(x,y,14,168)
      }
    }
    c.fillStyle='#fff3d8'
    c.fillRect(316,155,368,176)
    c.fillStyle='#cd1d21'
    for(let j=0;j<4;j++)c.fillRect(316+j*105,155,52,176)
    word(c,red?'KFC':d.title,500,270,76,'#321c14',315)
  }else if(d.menu[i].includes('Флурри')||d.menu[i].includes('кольца')){
    for(let j=0;j<13;j++){
      const x=354+j%5*78,y=265-Math.floor(j/5)*87
      oval(c,x,y,77,55,king?'#ffb134':'#fff5da')
      oval(c,x,y,king?41:14,king?26:10,'#64341a')
    }
  }else{
    oval(c,500,276,258,60,'#d5751a')
    for(const [j,col] of ['#6d3018','#3f170c','#ffb614','#d63a0c','#85b82b'].entries()){
      for(let k=0;k<46;k++)oval(c,259+10.6*k,263-j*24+Math.sin(k*2+j)*7,30,19,col)
    }
    const bun=c.createLinearGradient(0,35,0,158)
    bun.addColorStop(0,'#ffbd58')
    bun.addColorStop(1,'#b84a09')
    c.fillStyle=bun
    c.beginPath()
    c.ellipse(500,150,257,119,0,Math.PI,2*Math.PI)
    c.fill()
    for(let j=0;j<42;j++)oval(c,500+Math.sin(j*7)*198,92+Math.cos(j*5)*26,7,3,'#fff1be')
  }
  const band=red?'#fff6ee':king?'#f7e4c7':'#ffbc0d'
  c.fillStyle=band
  c.fillRect(0,369,1000,131)
  const ink=red?'#901124':king?'#502314':'#241d16'
  typeLine(c,d.menu[i],354,433,646,65,ink,king?'bold @ Georgia':'800 @ "Segoe UI", Arial')
  c.fillStyle=ink
  c.beginPath();c.roundRect(704,388,275,93,46);c.fill()
  typeLine(c,d.prices[i]+' ₽',842,434,222,54,'#fff9ee')
}
let portrait
function colonel(parent,x,y,z,size){
  // Select the square sign from the supplied street photograph in texture space.
  if(!portrait){
    const map=new T.TextureLoader().load('/plateau-drive/assets/kfc-sign.png',undefined,undefined,()=>{
      // Older running panels only serve the original asset list.
      const face=document.createElement('canvas')
      face.width=face.height=256
      const ctx=face.getContext('2d')
      ctx.fillStyle='#be1028'
      ctx.fillRect(0,0,256,256)
      ctx.fillStyle='white'
      ctx.font='italic bold 98px Georgia'
      ctx.textAlign='center'
      ctx.fillText('KFC',128,161)
      const fallback=new T.CanvasTexture(face)
      fallback.colorSpace=T.SRGBColorSpace
      portrait.map=fallback
      portrait.needsUpdate=true
      map.dispose()
    })
    map.colorSpace=T.SRGBColorSpace
    map.offset.set(105/480,1-171/319)
    map.repeat.set(63/480,67/319)
    portrait=new T.MeshBasicMaterial({map})
  }
  const sign=new T.Mesh(new T.PlaneGeometry(size,size),portrait)
  sign.position.set(x,y,z)
  parent.add(sign)
}
export function restaurantDesign({root,detail,d,bit,hull,glassStrip,obstacle,base,solid,lamps,rounded,cylinder,roofY}){
  const city=Boolean(d.building),mc=d.brand==='mcd',chicken=d.brand==='kfc'
  const black=0x232326,white=0xf6f3eb,wood=mc?0x966340:0x825137
  const upper=city?4.28:mc?5.78:5.48
  const skin=mc?black:chicken?0xfff4e5:0xead7af
  const led=(x,y,z,w,h,b)=>bit(x,y,z,w,h,b,0xfff4df,base,lamps)
  const strip=(x,y,z,w,h,b,c)=>hull(x,y,z,w,h,b,c)
  if(!city){
    strip(0,(upper+4)/2,-2,19.16,upper-4,16.12,skin)
    strip(0,upper,-2,19.32,.12,16.25,0xdedcd4)
    for(const x of [-5.6,3,5]){
      strip(x,upper+.34,-5.4,1.62,.66,1.37,0x888783)
      for(let j=0;j<6;j++)bit(x,upper+.12+j*.08,-4.7,1.36,.038,.06,black)
    }
    for(const side of [-1,1]){
      strip(side*9.6,3.13,-1.95,.89,.17,16.4,skin)
      led(side*10.05,3.13,-1.95,.033,.074,16.4)
      if(mc){
        const a=side*Math.PI/2
        panel(root,'arches',side*9.61,4.55,3.45,1.72,1.58,arches,a)
        lettering(root,d.title,side*9.62,4.59,-2,7.23,1.32,'white','900',a)
      }
    }
    strip(0,.065,6.5,19.6,.081,1.13,0xb9b2a5)
  }
  strip(0,(upper+2.84)/2,6,19.14,upper-2.84,.52,skin)
  strip(0,2.89,5.94,18.98,.4,.24,black)
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const x=side*(2.48+1.92*i)
      glassStrip(x,1.69,5.94,1.93,2.32)
      strip(x,.32,5.9,1.93,.58,.29,mc?0x696867:0xb3957a)
      strip(x+side*.96,1.69,5.98,.095,2.42,.14,black)
      strip(x,.59,5.98,1.94,.09,.14,black)
      strip(x,2.74,5.98,1.94,.09,.14,black)
      obstacle(x,5.9,1.92,.3)
    }
    strip(side*1.52,1.45,6,.15,2.9,.26,black)
    const edge=side*9
    strip(edge,1.55,5.97,1.08,3,.46,skin)
    if(mc){
      strip(edge*.94,upper/2,6.21,2.08,upper,.29,black)
      for(let j=-6;j<=6;j++)bit(edge*.94+j*.153,upper/2,6.41,.089,upper,.17,j%3?wood:0xba835d)
    }
    if(chicken){
      strip(edge,upper/2,6.26,.41,upper,.21,0xc81925)
      for(let j=0;j<3;j++)strip(side*(1.75+j*.31),1.46,6.1,.18,2.92,.22,j%2?white:0xc5192a)
    }
    const poster=side*4.4
    bit(poster,1.77,6,.9,1.24,.05,white)
    panel(detail,d.brand+'-ad'+side,poster,1.77,6.035,.83,1.16,c=>{
      c.fillStyle='#fff2cb'
      c.fillRect(0,0,1000,500)
      c.save()
      c.translate(0,92)
      c.scale(1,.378)
      food(c,d,side===1?0:1)
      c.restore()
      word(c,d.title,500,75,78,'#a82518')
      typeLine(c,'Попробуйте',500,354,880,49,'#742724')
      typeLine(c,'сегодня',500,425,870,52,'#742724')
    })
  }
  const canopy=chicken?0xbd1821:mc?0xefede9:0x818182
  strip(0,2.98,6.59,19.47,.16,1.56,canopy)
  led(0,2.965,7.38,19.4,.069,.023)
  for(let i=-5;i<=5;i++)bit(i*1.7,2.89,6.89,.146,.023,.146,0xfff3d6,cylinder,lamps)
  const cy=(upper+3.09)/2
  if(mc){
    panel(root,'arches',-5.55,cy,6.31,city?1.15:2.07,city?1.07:1.88,arches)
    lettering(root,d.title,1.3,cy,6.32,8.85,city?1.05:1.69,'white','900')
    if(!city)for(let j=-3;j<=3;j++)bit(j*2,4.39,6.269,.021,2.63,.025,0x454448)
  }else if(chicken){
    if(!city)for(let i=0;i<15;i++)strip(2.34,3.14+.156*i,6.28,12.67,.146,.092,i%3?0xcd9663:0xe4b27f)
    else for(let j=0;j<3;j++)for(const side of [-1,1])strip(side*6.27,3.34+j*.29,6.35,4.43,.062,.24,0xb71b23)
    const size=city?1.13:2.09
    for(const x of city?[-3.23,3.23]:[-6.36]){
      strip(x,cy,6.34,size+.11,size+.11,.17,black)
      colonel(root,x,cy,6.44,size)
    }
    lettering(root,'KFC',city?0:2.1,cy,6.4,city?3.45:5.65,city?1.22:2.12,'#df1527','italic 900')
  }else{
    strip(0,upper-.23,6.28,19.06,.47,.18,0xb32b27)
    for(let i=-79;i<=79;i++)bit(i*.119,upper-.23,6.39,.039,.43,.046,0xdd4840)
    const height=city?4.46:d.id==='bk'?upper-.06:6.36
    for(let j=0;j<Math.ceil(height/.21);j++){
      const y=.105+j*.21
      if(y>2.77)strip(0,y,6.48,d.id==='bk'?5.22:5.5,.203,.29,wood)
      else for(const side of [-1,1])strip(side*2.2,y,6.11,1.08,.203,.22,wood)
    }
    const diameter=city?1.52:d.id==='bk'?2.08:2.72
    const disc=new T.Mesh(new T.CylinderGeometry(diameter/2,diameter/2,.2,64),new T.MeshStandardMaterial({color:0x252127}))
    disc.rotation.x=Math.PI/2
    disc.position.set(0,height-diameter*.5-.11,6.77)
    root.add(disc)
    panel(root,'king',0,disc.position.y,6.88,diameter,diameter,badge)
    lettering(root,'РЕСТОРАН',0,2.46,6.32,2.64,.36,'white')
  }
  // Suspended digital menu, slatted counter fronts and upholstered booths.
  bit(-.15,2.89,-4.85,10.65,1.33,.17,black)
  for(let i=0;i<4;i++){
    const x=-4.03+i*2.59
    panel(detail,d.brand+i,x,2.89,-4.75,2.52,1.2,c=>food(c,d,i))
    bit(x,3.68,-4.86,.047,.68,.047,black)
  }
  for(const x of [-2.58,-1.53,1.53]){
    bit(x,1.47,2.46,.71,1.06,.14,white,rounded)
    panel(detail,d.brand+'-order',x,1.47,2.54,.595,.94,c=>{
      c.fillStyle='#faf4e6'
      c.fillRect(0,0,1000,500)
      if(mc){
        c.save();c.translate(361,14);c.scale(.278,.172);arches(c);c.restore()
      }else if(d.brand==='bk'){
        c.save();c.translate(354,8);c.scale(.292,.19);badge(c);c.restore()
      }else typeLine(c,'KFC',500,59,824,57,'#bd1023','italic bold @ Georgia')
      c.save()
      c.translate(0,122)
      c.scale(1,.338)
      food(c,d,0)
      c.restore()
      const accent=chicken?'#b30d22':mc?'#ffbc0d':'#c93613'
      typeLine(c,'Выберите свой вкус',500,326,846,31,'#41261d')
      c.fillStyle=accent
      c.beginPath();c.roundRect(82,374,836,65,32);c.fill()
      typeLine(c,'Начать заказ  →',500,408,660,29,mc?'#281c13':'white')
    })
  }
  for(const center of [-2.86,3.94]){
    for(let i=-18;i<=18;i++)bit(center+i*.138,.62,-2.422,.113,.93,.08,chicken?i%5?0xeae3d7:d.color:d.wood)
    led(center,1.064,-2.37,5.08,.037,.035)
    bit(center,.21,-2.39,5.09,.14,.07,black)
  }
  for(let i=-44;i<=44;i++)bit(i*.206,roofY-.24,.9,.111,.129,7.92,i%4?d.wood:wood)
  for(const x of [-8.13,-4.55,0,4.5,8.11])led(x,roofY-.32,.9,.063,.035,7.81)
  for(const z of [3.67,1.18,-1.31])for(const side of [-1,1]){
    const x=-6.35+side*1.29
    bit(x,1.28,z,.21,.77,1.26,d.seat,rounded)
    for(let j=-3;j<=3;j++)bit(x-side*.1,1.31,z+j*.166,.05,.58,.14,d.seat,rounded)
  }
  for(let i=0;i<25;i++)bit(9.13,1.69,-.05+i*.222,.087,3.1,.203,i%3?wood:d.wood)
  lettering(detail,mc?'McCafé':chicken?'KFC':'BURGER KING',9.045,2.07,2.48,3.51,.91,'#fff3ca','900',-Math.PI/2)
}

function clover(c){
  for(const color of ['#bff43a','#fff','#03c878','#72ee58']){
    c.strokeStyle=color
    c.lineWidth=33
    c.beginPath()
    c.moveTo(500,213)
    c.bezierCurveTo(220,98,446,4,500,32)
    c.bezierCurveTo(649,36,657,119,500,213)
    c.stroke()
    c.translate(500,250)
    c.scale(2,1)
    c.rotate(Math.PI/2)
    c.scale(.5,1)
    c.translate(-500,-250)
  }
}
export function marketDesign({hall,detail,bit,shell,body,box,light,matte,chrome,cyl,ball,entry,w,d}){
  const sand=0xd0a58c,stone=0xf5e5ce,metal=0x2b3234,green=0x004052
  // The upper gallery continues around both corners.
  shell(0,8.31,0,w*2,4.48,d*2,sand)
  shell(0,10.47,0,w*2+.61,.32,d*2+.58,stone)
  shell(0,10.72,0,w*2+.82,.18,d*2+.84,0xd5dade)
  for(const side of [-1,1]){
    for(let j=-3;j<=3;j++){
      const z=j*4.52
      shell(side*w,8.14,z,.2,3.02,3.46,stone)
      shell(side*(w+.15),8.14,z,.14,2.68,3.14,0x384659)
      shell(side*(w+.24),8.14,z,.09,2.68,.086,metal)
    }
  }
  for(let i=-3;i<=3;i++){
    const x=i*5.29
    shell(x,8.13,d,4.28,3.22,.3,stone)
    shell(x,8.13,d+.17,3.89,2.91,.19,metal)
    for(let j=-1;j<=1;j++){
      shell(x+j*1.26,7.85,d+.28,1.19,2.14,.05,(i+j)%3?0x465362:0x827264)
      shell(x+j*1.26,9.26,d+.28,1.19,.52,.05,0x708398)
    }
    shell(x,6.52,d+.17,4.46,.15,.6,stone)
  }
  shell(0,5.22,d,w*2+.13,1.96,.74,sand)
  shell(0,6.15,d+.22,w*2+.4,.23,.61,stone)
  for(const x of [-18.24,-6.12,-.6,5.25,8.07,16.26,18.24]){
    shell(x,2.96,d+.23,.84,5.92,.54,sand)
    shell(x,.39,d+.24,.96,.78,.62,0x747273)
    shell(x,4.29,d+.26,1.06,.2,.68,stone)
  }
  for(const x of [entry,12.13]){
    const width=x===entry?9.68:7.47
    shell(x,4.19,d+.96,width,1.98,2.04,green)
    shell(x,3.2,d+.97,width,.102,2.09,metal)
    shell(x,3.09,d,5.34,.24,.28,metal)
    for(let i=-2;i<=2;i++)for(const z of [.55,1.63])bit(x+i*1.41,3.142,d+z,.133,.037,.133,0xfff4d7,cyl,light)
    for(const side of [-1,1]){
      shell(x+side*2.57,1.58,d+.13,.15,3.09,.23,metal)
      for(let j=0;j<3;j++)bit(x+side*2.63,.55,d+.32+j*.82,.044,.96,.044,metal,cyl,chrome)
      for(const y of [.56,1.04])bit(x+side*2.63,y,d+1.16,.064,.059,1.85,metal,box,chrome)
      body(x+side*2.63,.134,d+1.16,.11,.06,1.85,metal)
    }
    for(let j=0;j<3;j++)bit(x,.084-j*.015,d+1.08+j*.5,5.21,.12-j*.029,.52,0xb8b6af)
    bit(x,.148,d+.56,2.67,.026,.88,metal)
    panel(hall,'clover',x-width*.368,4.24,d+2.011,1.28,1.28,clover)
    lettering(hall,x===entry?'Перекрёсток':'ВЫХОД',x+.75,4.33,d+2.03,width*.682,1.19,'white','bold')
    lettering(hall,x===entry?'СУПЕРМАРКЕТ':'НАБЕРЕЖНАЯ',x+width*.286,3.73,d+2.04,2.53,.38,'#bcf64d')
  }
  // Suspended ceiling, ducts, timber canopy over the fruit displays.
  for(let j=-45;j<=45;j++)bit(j*.41,5.69,0,.024,.099,32.81,metal)
  for(let j=-40;j<=40;j++)bit(0,5.68,j*.41,37.18,.105,.026,metal)
  for(const x of [-16,-4,8,16])bit(x,5.12,0,.51,.39,32.6,0x899291,box,chrome)
  for(let j=0;j<38;j++)bit(-16+j*.283,4.56,6.55,.132,.23,10.11,0xbb8250)
  for(const z of [2.14,6.15,10.45]){
    bit(-10.83,4.39,z,10.65,.08,.13,metal)
    for(let i=0;i<7;i++)bit(-15.36+i*1.5,4.28,z,.106,.16,.106,0xfff6d9,cyl,light)
  }
  for(const [x,z,label] of [[-10.3,4,'ОВОЩИ И ФРУКТЫ'],[-15.42,-4.9,'СВЕЖИЙ ХЛЕБ'],[.14,-10.7,'БАКАЛЕЯ'],[4.24,9.1,'БЫСТРЫЕ КАССЫ']]){
    const width=label.length*.308
    bit(x,3.48,z,width,.74,.19,green)
    for(const t of [-1,1])bit(x+t*width*.39,4.51,z,.029,1.44,.029,metal)
    panel(detail,label,x,3.48,z+.113,width,.74,c=>wayfinding(c,width,.74,label,'','#005449','#fff','market'))
  }
  for(const side of [-1,1]){
    const x=entry+side*1.41
    body(x,.85,d-2.52,.17,1.42,.59,0x167255)
    bit(x,1.58,d-2.52,.18,.057,.61,0xa3f295,box,light)
    for(let j=0;j<5;j++)bit(x,.42+j*.21,d-2.211,.16,.089,.023,j%2?0xf2ca52:0xe85444)
  }
  for(let j=0;j<3;j++){
    const x=entry+2.24+j*.64
    body(x,.21,d-2.62,.53,.21,.49,metal)
    for(let i=0;i<10;i++){
      bit(x,.32+i*.06,d-2.62,.49,.06,.41,0x24473a)
      bit(x,.352+i*.06,d-2.62,.53,.023,.45,0x151e20)
    }
  }
  for(const [x,z] of [[-11,6.6],[0,2],[11,4],[-6,-9]]){
    const fill=new T.PointLight(x===-11?0xffdfb5:0xfff5ea,x===-11?22:16,12,1.54)
    fill.position.set(x,3.91,z)
    detail.add(fill)
  }
  for(const x of [-16.75,-5.79]){
    for(let j=0;j<7;j++){
      const u=x+.38*Math.cos(j*2.4),y=2.15+j*.21
      bit(u,y/2,10.85,.009,y,.009,0xd1cdc1)
      bit(u,y,10.85+.23*Math.sin(j*2.4),.245,.302,.245,[0x00b679,0xf7f3ea,0x037552][j%3],ball,chrome)
    }
  }
}


// Fit by cap height and advance in physical surface coordinates.
export function typeLine(c,title,x,y,width,height,color,face='700 @ "Segoe UI", Arial',physical=false){
  c.save()
  const t=c.getTransform(),ratio=physical?1:Math.hypot(t.c,t.d)/Math.hypot(t.a,t.b)
  c.translate(x,y)
  c.scale(ratio,1)
  c.font=face.replace('@','100px')
  c.fillStyle=color
  c.textBaseline='alphabetic'
  c.textAlign='center'
  const m=c.measureText(title)
  const k=Math.min(height/Math.max(1,m.actualBoundingBoxAscent+m.actualBoundingBoxDescent),width/ratio/Math.max(1,m.width))
  c.scale(k,k)
  c.fillText(title,0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)
  c.restore()
}
export function wayfinding(c,w,h,title,sub,bg,ink,mode){
  const W=c.canvas.width,H=c.canvas.height
  c.save()
  c.setTransform(W/100,0,0,H*w/(100*h),0,0)
  const b=100*h/w
  const market=mode==='market',town=mode==='town'
  const cafe=/КОФЕ|КАФЕ|ПЕКАР|ХЛЕБ|РЕСТОРАН|ЧАЙ|МЁД|ШОКОЛАД/i.test(title)
  const sport=/СПОРТ|ПРОКАТ|ЛЫЖ|СКИ|СНОУ|БАЙК/i.test(title)
  const accent=market?'#b7ec74':ink
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const grad=c.createLinearGradient(0,0,0,b)
  grad.addColorStop(0,market&&bg!=='#785c43'?'#00544c':bg)
  grad.addColorStop(1,market&&bg!=='#785c43'?'#003732':bg)
  rect(0,0,100,b,grad)
  let left=4,right=96
  if(town&&!sport){
    c.strokeStyle=ink;c.lineWidth=.26
    c.strokeRect(1.1,1.1,97.8,b-2.2)
    for(const x of [3.8,96.2]){
      c.save();c.translate(x,b/2);c.rotate(Math.PI/4);rect(-.72,-.72,1.44,1.44,ink);c.restore()
    }
    left=7;right=93
  }else if(b<32){
    if(market){
      const r=Math.min(11,b*.66)
      c.save();c.translate(2,(b-r)/2);c.scale(r/1000,r/500);clover(c);c.restore()
      rect(r+4,b*.22,.16,b*.56,'#ffffff66')
      left=r+6
    }else{
      c.save();c.transform(1,0,-.33,1,0,0)
      for(let i=0;i<3;i++)rect(b*.29+i*1.8,b*.2,1,b*.6,accent)
      c.restore();left=8+b*.29
    }
  }
  const face=town&&cafe?'bold @ Georgia':sport?'italic 900 @ Arial':town?'600 @ Georgia':'700 @ "Segoe UI", Arial'
  typeLine(c,title,(left+right)/2,b*(sub?.34:.5),right-left,b*(sub?.31:.48),ink,face,true)
  if(sub)typeLine(c,sub,50,b*.74,90,b*.2,accent,'500 @ "Segoe UI", Arial',true)
  c.restore()
}
export function pricePrint(c,name,price,id,unit){
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const ink='#172624'
  rect(0,0,640,400,'#fffdf4')
  rect(0,0,640,68,'#005249')
  c.save();c.translate(16,8);c.scale(.052,.104);clover(c);c.restore()
  typeLine(c,'Перекрёсток',191,35,214,34,'white')
  typeLine(c,'Цена за 1 '+unit,522,35,189,27,'#d2f89d')
  typeLine(c,name,320,132,590,57,ink)
  rect(24,182,592,2,'#ccd4c7')
  typeLine(c,String(price),402,290,272,152,ink,'900 @ Arial')
  typeLine(c,'00',577,241,69,45,ink)
  rect(547,274,60,4,ink)
  typeLine(c,'₽',577,322,62,58,ink)
  // Internal stock code, EAN-8 with checksum.
  const base='20'+String(id).padStart(5,'0')
  const digits=base+(10-[...base].reduce((s,n,i)=>s+n*(i%2?1:3),0)%10)%10
  const bars=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011']
  const bits='101'+[...digits.slice(0,4)].map(n=>bars[n]).join('')+'01010'+[...digits.slice(4)].map(n=>bars[n].replace(/[01]/g,v=>1-v)).join('')+'101'
  typeLine(c,'Арт. '+id,128,232,199,27,'#426358')
  for(let i=0;i<bits.length;i++)if(bits[i]==='1')rect(28+i*3,263,3,74,ink)
  typeLine(c,digits,128,361,195,25,ink,'500 @ monospace')
}
