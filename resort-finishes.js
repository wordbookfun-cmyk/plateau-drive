import * as T from 'three'
const fract=x=>x-Math.floor(x)
const fr=i=>fract(Math.sin((37+i)*61.5317)*72141.75)
const palette={
 rent:{trim:0x487083, work:0x293e46, sheen:.8, light:0xcce7f0, upper:0xe5e7df, lower:0x4a5a66, ceiling:0x33414c},
 locker:{trim:0x769e93, work:0x33584f, sheen:.48, light:0xffffe4, upper:0xe9ebde, lower:0x75988b, ceiling:0xd0d9d0},
 court:{trim:0x9e613e, work:0x524033, sheen:.87, light:0xffd998, upper:0xf1debd, lower:0xb58c5d, ceiling:0xaa7449},
 pass:{trim:0x945777, work:0x483a51, sheen:.64, light:0xffeddf, upper:0xeee4e5, lower:0xac8e9d, ceiling:0xe5d6de},
}
const pick=(list,i)=>list[Math.floor(fr(i)*list.length)%list.length]
function paint(c,k,key){
 const W=384
 const colored=(main,other,n=7500)=>{
  c.fillStyle=main;c.fillRect(0,0,W,W)
  for(let i=0;i<n;i++){
   c.fillStyle=other[i%other.length];const l=fr(i+56)*3+1
   c.fillRect(fr(i)*W,fr(i*3+32)*W,l,fr(i*17+2)*2+1)
  }
 }
 const bands=(width,colors)=>{
  c.strokeStyle='#ffffff1c';c.lineWidth=1
  for(let i=-1;i<Math.ceil(W/width);i++){
   c.fillStyle=pick(colors,i);c.fillRect(i*width,0,width-1.5,W)
   for(let k=0;k<17;k++){c.strokeStyle=k%3?'#412a1c38':'#f0dcab43';c.beginPath()
    for(let j=0;j<=20;j++){const x=i*width+k*width/17+Math.sin(j*.6+k+i)*1.22;const y=j*W/20;j?c.lineTo(x,y):c.moveTo(x,y)}
    c.stroke()
   }
   for(let k=0;k<3;k++)c.fillRect(i*width,(k*81+i*59)%W,width-1.5,1.3)
  }
 }
 if(k==='court'){
  if(key==='fit'){fabrics(c,['#a75c43','#b96c4c','#b27555','#ad654b']);return}
  if(key==='threshold'){colored('#a98661',['#d5b89545','#7f654430','#fbdfb729']);return}
  if(key==='service'){colored('#766753',['#b39a7045','#51413955']);return}
  c.fillStyle='#5c4230';c.fillRect(0,0,W,W);bands(32,['#ae8259','#b78d62','#b1855c','#ba9269','#a37853','#bc956f']);return
 }
 if(k==='locker'){
  if(key==='fit'){colored('#8c9b8e',['#d5e3d0','#718779','#566d63','#afae9b']);return}
  if(key==='service'){colored('#777b73',['#505b5448','#c0c7b54b']);return}
  if(key==='threshold'){fabrics(c,['#65887f','#75988c','#6a8e85','#80a093']);return}
  fabrics(c,['#bcc5b6','#b1b9aa','#a8b5a5','#a3b6ad','#b2baae']);return
 }
 if(k==='rent'){
  if(key==='fit'){colored('#364c60',['#9ac5d378','#192e3bb8','#4b6979','#7893a15a']);c.fillStyle='#9fb6b627';for(let x=0;x<W;x+=5)c.fillRect(x,0,1,W);return}
  if(key==='threshold'){
   colored('#617785',['#98b4ad77','#304a6077','#5d8fa050']);
   for(let i=0;i<W;i+=16){c.fillStyle='#d1dfd02e';c.fillRect(i,0,1,W)}return
  }
  if(key==='service'){colored('#4a555b',['#a5a59c39','#17263190']);return}
  colored('#a0a5a3',['#53677378','#d5dcce6e','#667b7255','#bcbcb293'],11500);return
 }
 if(key==='fit'){
  colored('#715466',['#55394d83','#ad809c64','#87637990','#e6b5c635'],11500)
  for(let x=0;x<W;x+=4){c.fillStyle='#f0c8dd25';c.fillRect(x,0,1,W)}return
 }
 if(key==='service'){colored('#726a6f',['#96878b44','#52435255']);return}
 if(key==='threshold'){colored('#c2a39a',['#a5797f80','#d6c8b78e','#9b667244','#a6877c77']);return}
 colored('#ded3cc',['#925d7270','#aa898476','#eee9dcca','#747d8477','#bf887b81','#a4a0a384'],5650)
}
function fabrics(c,colors){
 const sz=32
 c.fillStyle='#6d776c';c.fillRect(0,0,384,384)
 for(let i=0;i<12;i++)for(let j=0;j<12;j++){
  c.fillStyle=pick(colors,i*19+j);c.fillRect(i*sz+1.09,j*sz+1.09,sz-2.18,sz-2.18)
  c.fillStyle='#f1f1e649';c.fillRect(i*sz+1.2,j*sz+1.2,sz-2.6,.9)
 }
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
export function finish(p){
 const k=p.type,config=palette[k];if(!config)return null
 const packages={}
 for(const surface of ['base','threshold','fit','service']){
  if(window.ride.compact){
   const tex=valleySheet(384,384,g=>paint(g,k,surface),192)
   tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
   packages[surface]=new T.MeshStandardMaterial({map:tex,roughness:config.sheen,emissive:config.trim,emissiveIntensity:k==='court'?.16:.11})
   continue
  }
  const canvas=document.createElement('canvas');canvas.width=canvas.height=384
  paint(canvas.getContext('2d'),k,surface)
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8
  packages[surface]=new T.MeshStandardMaterial({map:tex,roughness:config.sheen,emissive:config.trim,emissiveIntensity:k==='court'?.16:.11})
 }
 const tone=(x,r=.7)=>new T.MeshStandardMaterial({color:x,roughness:r,emissive:x,emissiveIntensity:.10})
 return {...packages,skin:tone(config.upper,.83),panel:tone(config.lower,.64),stripe:tone(config.trim,.63),canopy:tone(config.ceiling,.68),support:tone(config.work,.59),light:new T.MeshBasicMaterial({color:config.light})}
}

