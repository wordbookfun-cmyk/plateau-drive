import * as T from 'three'

// One tile per finish. R = height, G = roughness, B = diffuse grain.
// Build once, with a private seed so scenery placement stays deterministic.
const finishMaps=new Map()
function finishMap(kind){
  if(finishMaps.has(kind))return finishMaps.get(kind)
  const size=kind==='pavers'?1024:kind==='wood'||kind==='timber'||kind==='slate'||kind==='ceramic'?512:256
  const data=new Uint8Array(size*size*4)
  let seed=910237
  const field=Float32Array.from({length:65536},()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296-.5
  })
  const sample=(i,j)=>field[(i&255)+256*(j&255)]
  function noise(x,y,n){
    const i=Math.floor(x*n),j=Math.floor(y*n),mask=n-1
    const a=i&mask,b=j&mask,c=(i+1)&mask,d=(j+1)&mask
    const u=x*n-i,v=y*n-j
    return (sample(a,b)*(1-u)+sample(c,b)*u)*(1-v)+(sample(a,d)*(1-u)+sample(c,d)*u)*v
  }
  const byte=v=>Math.min(255,Math.max(0,Math.round(255*v)))
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){
    const x=(col+.5)/size,y=(row+.5)/size
    const fleck=sample(col,row),fine=noise(x,y,128)
    const cloud=noise(x,y,4)+.55*noise(x,y,8)+.27*noise(x,y,32)
    let height=.5+.29*fine+.35*fleck+.16*cloud
    let rough=.8+.2*fine,shade=.81+.15*cloud+.19*fleck+.09*fine
    if(kind==='wood'||kind==='timber'){
      const v=y+.044*cloud+.004*Math.sin(2*Math.PI*(x*3+y))
      const vein=Math.pow(.5+.5*Math.sin(2*Math.PI*22*v),5)
      const fiber=noise(x,v*16,16)
      shade=.79+.21*cloud-.21*vein+.33*fiber+.08*fleck
      height=.55+.44*fiber-.14*vein+.12*fleck
      rough=.49+.21*vein-.23*fiber
      if(kind==='timber'){
        // Long, pinched grain around knots; stagger several knots per tile.
        let knot=0,disturb=0
        for(const [kx,ky,w] of [[.23,.27,.11],[.73,.72,.15],[.12,.84,.065]]){
          const dx=Math.abs(x-kx),dy=Math.abs(y-ky)
          const r=Math.hypot(Math.min(dx,1-dx)/w,Math.min(dy,1-dy)*12)
          const shell=Math.exp(-r*r*.6)
          knot+=Math.exp(-r*r*5)
          disturb+=shell*(.5+.5*Math.cos(r*17+cloud*5))
        }
        shade-=.35*knot+.14*disturb
        shade+=.105*noise(x* .39,y*3.2,32)-.06*fine
        height-=.22*knot+.14*disturb
        rough+=.18*disturb+.14*cloud
      }
    }else if(kind==='snow'){
      height=.53+.65*cloud+.15*fine+.07*fleck
      shade=.84+.20*cloud+.06*fleck
      rough=.87+.16*cloud
    }else if(kind==='asphalt'){
      rough=.66+.56*cloud+.19*fine
      shade=.7+.4*cloud+.32*fleck+.16*fine
    }else if(kind==='pavers'||kind==='ceramic'||kind==='slate'||kind==='masonry'){
      const tile=kind==='ceramic',roof=kind==='slate',stone=kind==='pavers'
      const columns=stone?16:roof?12:tile?8:4,rows=tile?8:2*columns
      const j=Math.floor(y*rows),u=x*columns+(tile?0:.5*((j+Number(stone))%2)),v=y*rows-j
      const i=Math.floor(u),local=u-i,variation=sample(i%columns,j)
      const edge=Math.min(Math.min(local,1-local)*rows/columns,v,1-v)
      const inset=T.MathUtils.smoothstep(edge+(tile?0:.014*fleck),.005,tile?.026:.082)
      if(roof){
        const ridge=Math.cos(local*Math.PI*2)
        height=.21+.28*inset+.19*ridge+.19*v
        shade=.55+.20*inset+.11*ridge+.17*variation+.12*v
        rough=.6+.22*variation
      }else{
        height=.12+inset*(.58+.14*variation)+(tile?.014:.12)*fine+.045*fleck
        shade=(tile?.61:.47)+(tile?.20:.34)*inset+.13*variation+.10*cloud+(tile?.06:.14)*fleck
        rough=tile?.86-.405*inset+.14*variation+.09*cloud:.9-inset*(.36+.39*cloud+.18*variation)
      }
    }
    const offset=(row*size+col)*4
    data[offset]=byte(height);data[offset+1]=byte(rough);data[offset+2]=byte(shade);data[offset+3]=255
  }
  const map=new T.DataTexture(data,size,size)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  finishMaps.set(kind,map)
  return map
}

let winterNoiseMap
function winterScatter(){
  if(winterNoiseMap)return winterNoiseMap
  const side=128,bytes=new Uint8Array(side*side*4)
  const rand=(x,y,n)=>{
    let a=Math.imul(x&(n-1),2246822519)^Math.imul(y&(n-1),3266489917)^Math.imul(n,668265263)
    a=Math.imul(a^(a>>>13),1274126177)
    return ((a^(a>>>16))>>>0)/4294967296
  }
  function noise(x,y,n){
    const u=x*n,v=y*n,ix=Math.floor(u),iy=Math.floor(v)
    const fx=u-ix,fy=v-iy,t=fx*fx*(3-2*fx),s=fy*fy*(3-2*fy)
    return T.MathUtils.lerp(T.MathUtils.lerp(rand(ix,iy,n),rand(ix+1,iy,n),t),T.MathUtils.lerp(rand(ix,iy+1,n),rand(ix+1,iy+1,n),t),s)
  }
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const u=x/side,v=y/side,k=(x+y*side)*4
    bytes[k]=255*(.49*noise(u,v,8)+.31*noise(u,v,32)+.20*noise(u,v,64))
    bytes[k+1]=255*noise(u+.34,v+.19,16)
    bytes[k+2]=255*(.57*noise(u,v,64)+.43*rand(x,y,128))
    bytes[k+3]=255
  }
  const map=new T.DataTexture(bytes,side,side)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
  map.colorSpace=T.NoColorSpace;map.needsUpdate=true
  winterNoiseMap=map;return map
}
const depthByFinish={pavers:.017,slate:.027,ceramic:.005,wood:.003,timber:.011,plaster:.006,masonry:.014,snow:.075,asphalt:.012}
export function surface(kind,options={},sky=null,winterWalk=false){
  const mat=new T.MeshStandardMaterial({...options,bumpMap:finishMap(kind),bumpScale:depthByFinish[kind]})
  mat.name='Valley '+kind
  const metric=['wood','timber','masonry','plaster'].includes(kind)
  const damp=sky&&(kind==='pavers'||kind==='asphalt')
  mat.customProgramCacheKey=()=>'valley-'+kind+(damp?'-wet':'')+(winterWalk?'-pedestrian-winter':'')
  mat.onBeforeCompile=shader=>{
    let coords='uv'
    if(kind==='plaster'||kind==='masonry'){
      shader.vertexShader='varying float reveal;\n'+shader.vertexShader
      shader.fragmentShader='varying float reveal;\n'+shader.fragmentShader
    }
    if(metric){
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vec3 span=vec3(1.);
        vec3 center=vec3(0.);
        #ifdef USE_INSTANCING
          span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
          center=instanceMatrix[3].xyz;
        #endif
        vec3 p=position*span;
        vec2 face=abs(normal.z)>.51?p.xy:abs(normal.x)>.51?p.zy:p.xz;
        vec2 extent=abs(normal.z)>.51?span.xy:abs(normal.x)>.51?span.zy:span.xz;
        ${kind==='wood'?'if(extent.y>extent.x)face=face.yx;':kind==='timber'?'if(extent.y>extent.x)face=face.yx;':''}
        ${kind==='plaster'||kind==='masonry'?'reveal=(.5-position.y)*span.y;':''}
        vBumpMapUv=face*${kind==='plaster'?'.53':kind==='wood'?'.82':kind==='timber'?'.56':'.42'}+vec2(center.x+center.z,center.y)*.37;
      `)
    }else{
      if(kind==='ceramic')coords='vMapUv'
      if(kind==='asphalt')coords='uv*1.7'
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvBumpMapUv='+coords+';')
    }
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 relief=texture2D(bumpMap,vBumpMapUv).rgb;
      diffuseColor.rgb*=relief.b*1.21;
      ${kind==='plaster'||kind==='masonry'?`
        // Soft occlusion under the projecting fascia, in metres.
        float lip=1.-smoothstep(0.,.58,reveal);
        diffuseColor.rgb*=1.-.27*lip;
      `:''}
      ${kind==='plaster'?`
        float broad=texture2D(bumpMap,vBumpMapUv*.209).b;
        diffuseColor.rgb*=.995+.42*(broad-.81)-.72*(relief.b-.81);
      `:''}
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=relief.g;
    `)
    if(winterWalk&&kind==='pavers'){
      shader.uniforms.streetWinterMask={value:winterScatter()}
      if(fairLabEnabled)shader.uniforms.fairGroundStyle=fairGroundStyle
      if(cinemaRequested)shader.uniforms.cinemaFinish=cinemaFinish
      shader.vertexShader='varying vec2 streetWinterXZ;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 streetWinterPosition=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          streetWinterPosition=instanceMatrix*streetWinterPosition;
        #endif
        streetWinterXZ=(modelMatrix*streetWinterPosition).xz;
        #include <project_vertex>
      `)
      shader.fragmentShader=(fairLabEnabled?'uniform float fairGroundStyle;\n':'')+(cinemaRequested?'uniform float cinemaFinish;\n':'')+'varying vec2 streetWinterXZ; uniform sampler2D streetWinterMask;\n'+shader.fragmentShader
        .replace('diffuseColor.rgb*=relief.b*1.21;',`
          diffuseColor.rgb*=relief.b*1.21;
          vec3 win=texture2D(streetWinterMask,streetWinterXZ*.041).rgb;
          float cloud=win.r*.80+win.g*.20;
          float grit=texture2D(streetWinterMask,streetWinterXZ*.67).b;
          float pressed=smoothstep(.495,.665,cloud+.16*(win.b-.50)+.14*(grit-.50));
          float mortar=(1.-smoothstep(.23,.59,relief.r))*smoothstep(.33,.69,cloud);
          float dampSoil=smoothstep(.34,.52,cloud)*(1.-smoothstep(.51,.68,cloud))*(.29+.40*win.b);
          float specks=smoothstep(.69,.86,grit)*smoothstep(.39,.66,cloud);
          vec3 salt=vec3(.69,.73,.76)*(.70+.15*win.b+.23*grit);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.67,.62,.56),dampSoil);
          diffuseColor.rgb=mix(diffuseColor.rgb,salt,clamp(.61*pressed+.27*mortar+.15*specks,0.,.77));
          ${cinemaRequested?`
            vec2 field=streetWinterXZ;
            float district=(1.-smoothstep(.72,1.42,length((field-vec2(-20.,55.))*vec2(.012,.019))))*cinemaFinish;
            vec3 micro=texture2D(streetWinterMask,field*vec2(.087,.132)+vec2(.71,.13)).rgb;
            float variation=(micro.r-.5)*.51+(micro.b-.5)*.13;
            float packed=smoothstep(.45,.63,cloud+variation+(1.-relief.r)*.15);
            float film=smoothstep(.38,.60,micro.g*.64+win.g*.36)*(1.-packed*.90)*district;
            float chippings=smoothstep(.62,.85,grit)*(.21+.21*packed);
            float grout=1.-smoothstep(.32,.54,relief.r);
            diffuseColor.rgb*=1.-district*(film*.27+grout*.082);
            vec3 slush=mix(vec3(.33,.31,.29),vec3(.76,.81,.87),packed);
            diffuseColor.rgb=mix(diffuseColor.rgb,slush,district*(.57*packed+.12*grout+.17*chippings));
          `:''}
          ${fairLabEnabled?`
            float reach=(1.-smoothstep(.68,1.,length((streetWinterXZ-vec2(.5,78.))*vec2(.046,.064))))*fairGroundStyle;
            float melt=smoothstep(.35,.68,win.g+.09*(grit-.5))*reach;
            float accent=(.80+mortar*.17+grit*.12);
            float snowEdge=smoothstep(.52,.75,.73*cloud+.27*win.b+(1.-relief.r)*.15+(grit-.5)*.11)*reach;
            diffuseColor.rgb*=1.-melt*.33;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.80,.85)*accent,snowEdge*.66);
          `:''}
        `)
        .replace('roughnessFactor=relief.g;', `roughnessFactor=mix(relief.g, .91, pressed*.66);${fairLabEnabled?'roughnessFactor=mix(roughnessFactor,.31,melt*(1.-snowEdge)*.72);':''}${cinemaRequested?'roughnessFactor=mix(roughnessFactor,.25,film*.85);':''}`)
    }
    if(damp){
      shader.uniforms.winterSky=sky.skyLow
      shader.fragmentShader='uniform vec3 winterSky;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        float wet=1.-smoothstep(.31,.71,roughnessFactor);
        outgoingLight=mix(outgoingLight,outgoingLight*.86+winterSky*(.015+.19*grazing),wet);
        #include <opaque_fragment>
      `)
    }
  }
  return mat
}

// Tileable grain in the local UV frame of each board, independent of camera distance.
function paint(kind){
  const size=512, c=document.createElement('canvas')
  c.width=size;c.height=size
  const ctx=c.getContext('2d')
  const im=ctx.createImageData(size,size)
  let seed=1397
  const rand=()=>{seed=Math.imul(seed,16807)>>>0;return seed/4294967296}
  const grid=Float32Array.from({length:size*size},()=>rand()-.5)
  function noise(x,y,n){
    const a=Math.floor(x*n),b=Math.floor(y*n)
    const fx=x*n-a,fy=y*n-b
    const v=(i,j)=>grid[((a+i)&(n-1))+size*((b+j)&(n-1))]
    return (v(0,0)*(1-fx)+v(1,0)*fx)*(1-fy)+(v(0,1)*(1-fx)+v(1,1)*fx)*fy
  }
  for(let i=0;i<size*size;i++){
    const x=(i%size)/size,y=Math.floor(i/size)/size
    const cloud=noise(x,y,4)*.68+noise(x,y,16)*.32+noise(x,y,64)*.19
    const grain=y+.068*cloud+.013*Math.sin(12.566*x+6.283*y)
    const phase=Math.sin(grain*100.531+3*noise(x,y,8))
    let value=231+35*cloud+18*grid[i]
    if(kind==='wood')value=226+cloud*43+phase*9-29*Math.max(0,phase) ** 8+noise(x,grain*16,32)*23+14*grid[i]
    if(kind==='cloth')value=224+16*Math.sin(402.12*(x+y))+10*Math.sin(402.12*(y-x))+grid[i]*27
    if(kind==='stone')value+=noise(x,y,32)*27+noise(x,y,128)*23
    im.data.set([value,value,value,255],4*i)
  }
  ctx.putImageData(im,0,0)
  const texture=new T.CanvasTexture(c)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.anisotropy=4
  return texture
}
export function surfaces(...models){
  const textures={wood:paint('wood'),stone:paint('stone'),cloth:paint('cloth')}
  function apply(model){
    const seen=new Set()
    model.traverse(mesh=>{
      if(!mesh.isMesh||seen.has(mesh.material))return
      const m=mesh.material
      seen.add(m)
      const name=m.name.split('_')[0]
      if(textures[name]){
        m.map=textures[name]
        m.bumpMap=m.map
        m.bumpScale=name==='cloth'?.004:.011
        m.roughness=name==='wood'?.66:.87
      }
      if(name==='brass'){
        m.metalness=.34
        m.roughness=.29
      }
      if(m.isMeshBasicMaterial)m.color.setScalar(model===models[0]?3.4:1.76)
    })
  }
  for(const model of models)apply(model)
  return apply
}

// Firelight and window fill are real local sources. Grouped lights are
// culled with their parent scene when crossing a portal.
export function lodgeLight(room,lamp) {
  function light(x,y,z,color,intensity,r){
    const p=new T.PointLight(color,intensity,r,1.7)
    p.position.set(x,y,z)
    room.add(p)
    return p
  }
  const fire=light(0,.84,-2.18,0xff9626,5,5.6)
  const bounce=light(0,.92,-1.53,0xff8326,2.3,4.7)
  for(const s of [-1,1]){
    const x=s*1.556
    light(x,2.34,-2.45,0xffb347,3.2,3.83)
    lamp(room,x,2.296,-2.74,1.24,0)
    light(s*4.1,2.01,-2.51,0x779bff,2.71,4.3)
    lamp(room,s*.912,2.27,-2.14,.81,0)
  }
  light(-2.72,1.46,-.85,0xffbe52,1.85,3.25)
  light(2.934,2.31,1.52,0xffb654,5.2,5.8)
  lamp(room,3.092,2.32,1.762,1.56,0)
  lamp(room,-2.11,2.836,-1.609,.926,0)
  lamp(room,0,.754,-1.941,2.325,0)
  light(1.634,1.586,-2.533,0xffb555,.886,1.748)
  const flame=new T.Group()
  flame.position.set(0,.45,-2.385)
  const tongues=[]
  for(let j=0;j<16;j++){
    const geometry=new T.SphereGeometry(1,9,12)
    const pos=geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      const y=pos.getY(i)*.5+.5
      pos.setXYZ(i,pos.getX(i)*(1-y*.89)+y*y*.38,y,pos.getZ(i)*(1-y*.89))
    }
    const c=new T.Color(j%3?0xff7005:0xffdc26).multiplyScalar(j%3?4.3:7.2)
    const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({color:c}))
    mesh.position.set(Math.sin(j*2.19)*.404,0,Math.sin(j*6.9)*.225)
    flame.add(mesh);tongues.push(mesh)
  }
  room.add(flame)
  const sparks=[]
  const mat=new T.MeshBasicMaterial({color:new T.Color(5,1.8,.11)})
  const sphere=new T.IcosahedronGeometry(.009,0)
  for(let j=0;j<18;j++){
    const ember=new T.Mesh(sphere,mat)
    sparks.push(ember);flame.add(ember)
  }
  return t=>{
    fire.intensity=4.39+.54*Math.sin(t*8)+.27*Math.sin(t*21.3)
    bounce.intensity=2.55+.34*Math.sin(t*7.7)
    tongues.forEach((m,i)=>{
      const h=.76-Math.abs(m.position.x)*.74
      m.scale.set(.132,h*(.91+.22*Math.sin(t*8+i)+.139*Math.sin(t*12-i)),.108)
      m.rotation.z=.172*Math.sin(i+t*4)
    })
    sparks.forEach((m,i)=>{
      const u=(t*(.458+i*.018)+i*.472)%1
      m.position.set(.334*Math.cos(i*18+t)+.113*Math.sin(t*3+i),.14+.815*u,.174)
      m.scale.setScalar(1-u)
    })
  }
}

// Linear HDR, two-scale highlight diffusion and paired depth samples for
// contact shading. Opposing samples cancel continuous slopes on the boards.
export function finish(renderer){
  const gl=renderer.getContext()
  const hdr=gl.getExtension('EXT_color_buffer_float')!==null
  const type=hdr?T.HalfFloatType:T.UnsignedByteType
  const beauty=new T.WebGLRenderTarget(1,1,{type,samples:Math.min(4,renderer.capabilities.maxSamples)})
  beauty.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
  const blur=()=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
  const a=blur(),b=blur()
  const plane=new T.PlaneGeometry(2,2)
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const triangle=new T.Mesh(plane)
  const uniforms={src:{value:beauty.texture},field:{value:beauty.depthTexture},glow:{value:b.texture},
    stepPx:{value:new T.Vector2()},axis:{value:new T.Vector2()},inside:{value:0}}
  function shader(fragmentShader){
    return new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`varying vec2 v;uniform sampler2D src,field,glow;uniform vec2 stepPx,axis;uniform float inside;${fragmentShader}`})
  }
  const diffusion=shader(`
    void main(){
      vec3 color=vec3(0.);
      float total=0.;
      for(int j=-8;j<=8;j++){
        float f=float(j);
        float weight=exp(-f*f*.046);
        vec3 s=texture2D(src,v+axis*f).rgb;
        if(axis.x>0.)s=max(s-.65,0.);
        color+=min(s,vec3(6.))*weight;
        total+=weight;
      }
      gl_FragColor=vec4(color/total,1.);
    }`)
  const grade=shader(`
    float depth(vec2 p){return .1/(1.-texture2D(field,p).r*.999970588235);}
    float ao(vec2 offset,float d,float radius){
      float delta=d-depth(v+offset);
      return clamp(delta/(radius*.8),-1.,1.)*(1.-smoothstep(radius*.65,radius*2.3,abs(delta)));
    }
    void main(){
      float d=depth(v), occ=0.;
      for(int i=0;i<12;i++){
        float j=float(i);
        float r=(.058+.07*mod(j,3.))*mix(2.2,1.,inside);
        vec2 o=vec2(cos(j*2.4),sin(j*2.4))*stepPx*r/(d*stepPx.y);
        occ+=max(0.,ao(o,d,r)+ao(-o,d,r)-.13);
      }
      vec3 c=texture2D(src,v).rgb;
      vec3 glowColor=texture2D(glow,v).rgb;
      c*=exp(-min(occ*.069,.98)*(1.-smoothstep(32.,56.,d)));
      c+=glowColor*mix(.22,.36,inside);
      c*=mix(1.12,1.32,inside);
      c*=1.0-.33*smoothstep(.16,.78,length((v-.5)*vec2(1.,.88)));
      c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
      c+=vec3(.009,.006,.016)*(1.-clamp(c.r*3.,0.,1.));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`)
  const size=new T.Vector2()
  return (scene,cam,interior)=>{
    renderer.getDrawingBufferSize(size)
    const w=size.x,h=size.y
    beauty.setSize(w,h)
    a.setSize(Math.ceil(w/4),Math.ceil(h/4))
    b.setSize(a.width,a.height)
    uniforms.stepPx.value.set(1/w,1/h)
    uniforms.inside.value=interior?1:0
    renderer.setRenderTarget(beauty)
    renderer.render(scene,cam)
    const info={calls:renderer.info.render.calls+3,triangles:renderer.info.render.triangles+6}
    triangle.material=diffusion
    uniforms.axis.value.set(1/a.width,0)
    uniforms.src.value=beauty.texture
    renderer.setRenderTarget(a)
    renderer.render(triangle,camera)
    uniforms.axis.value.set(0,1/a.height)
    uniforms.src.value=a.texture
    renderer.setRenderTarget(b)
    renderer.render(triangle,camera)
    uniforms.src.value=beauty.texture
    triangle.material=grade
    renderer.setRenderTarget(null)
    renderer.render(triangle,camera)
    return info
  }
}
// Keep the outdoor shader light count steady without changing the original
// visible sources, their positions, colours, shadows or intensity.
export function installPointLightLoop(){
  const name='lights_fragment_begin',source=T.ShaderChunk[name]
  const start=source.indexOf('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )')
  const pointEnd=source.indexOf('#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )',start)
  if(start<0||pointEnd<0||source.includes('cityLightIndex'))return
  // WebGL2 supports indexed uniform arrays. Avoid emitting a separate copy of
  // every BRDF operation for each lamp (the stock unroll), but keep the native
  // path for point shadows, whose samplers require constant indices.
  const compact=[
    '#if ( NUM_POINT_LIGHTS > 0 ) && ( NUM_POINT_LIGHT_SHADOWS == 0 ) && defined( RE_Direct )',
    'for ( int cityLightIndex = 0; cityLightIndex < NUM_POINT_LIGHTS; ++cityLightIndex ) {',
    '  PointLight cityLight = pointLights[ cityLightIndex ];',
    '  if ( all( equal( cityLight.color, vec3( 0.0 ) ) ) ) continue;',
    '  vec3 toLamp = cityLight.position - geometryPosition;',
    '  if ( cityLight.distance > 0.0 && dot(toLamp,toLamp) >= cityLight.distance * cityLight.distance ) continue;',
    '  getPointLightInfo( cityLight, geometryPosition, directLight );',
    '  if ( directLight.visible ) RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
    '}',
    '#else',
  ].join('\n')
  T.ShaderChunk[name]=source.slice(0,start)+compact+'\n'+source.slice(start,pointEnd)+'#endif\n\n'+source.slice(pointEnd)
}

export function settlePointLights(scene,camera,slots){
  installPointLightLoop()
  const real=[]
  scene.traverse(node=>{if(node.isPointLight)real.push(node)})
  const fill=Array.from({length:slots},()=>{
    const light=new T.PointLight(0x000000,0,1)
    light.position.set(0,-4096,0)
    light.visible=false
    scene.add(light)
    return light
  })
  let previous=-1
  return {sync(outdoor){
    let count=0
    if(outdoor)for(const light of real){
      if(!light.layers.test(camera.layers))continue
      let node=light
      while(node?.visible&&node!==scene)node=node.parent
      if(node===scene&&scene.visible)count++
    }
    const needed=outdoor?Math.max(0,slots-count):0
    if(needed!==previous){
      for(let i=0;i<fill.length;i++)fill[i].visible=i<needed
      previous=needed
    }
    return outdoor?count+needed:count
  }}
}

// A few discrete steps, with hysteresis. An isolated long frame (loading
// or tab switching) must not resize the drawing buffer. Keep the DOM native.
export function driveResolution(){
  let level=0,under=0,over=0
  const coarse=matchMedia('(pointer:coarse)').matches
  const factors=[1,.9,.8,.7]
  function ratio(){
    const maxPixels=coarse?1050000:2560000
    const ceiling=Math.min(devicePixelRatio,1.5,Math.sqrt(maxPixels/Math.max(1,innerWidth*innerHeight)))
    return Math.max(Math.min(ceiling,.75),ceiling*factors[level])
  }
  return {
    ratio,
    get floor(){return level===factors.length-1||ratio()<=.75},
    reset(){level=under=over=0},
    sample(fps){
      under=fps>0&&fps<48?under+1:0
      over=fps>=58?over+1:0
      const before=ratio()
      if(under>=2&&!this.floor)level++
      else if(over>=8&&level>0)level--
      else return false
      under=over=0
      return Math.abs(before-ratio())>.001
    }
  }
}

/** Outdoor winter sky and a shared lighting palette (linear RGB). */
export function alpineLight(){
  const skyColors={zenith:new T.Color(),horizon:new T.Color(),cloudLight:new T.Color(),cloudShade:new T.Color()}
  const uniforms={...Object.fromEntries(Object.entries(skyColors).map(([k,value])=>[k,{value}])),
    sunDir:{value:new T.Vector3()},night:{value:0},warmth:{value:0},clock:{value:0}}
  const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
    varying vec3 dir;
    uniform vec3 zenith,horizon,cloudLight,cloudShade,sunDir;
    uniform float night,warmth,clock;
    float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    float cloud(vec2 p){
      mat2 r=mat2(.86,-.51,.51,.86);
      return .52*noise(p)+.26*noise(r*p*2.06+23.1)+.14*noise(p*4.23-45.)+.08*noise(r*p*8.4+18.);
    }
    void main(){
      vec3 v=normalize(dir);
      float up=max(0.,v.y), facing=max(dot(sunDir,v),0.);
      vec3 col=mix(horizon,zenith,smoothstep(-.09,.73,v.y));
      float glow=pow(facing,8.)*(1.-smoothstep(-.08,.44,v.y));
      col+=vec3(.43,.145,.044)*glow*warmth;
      float sun=(1.-smoothstep(.007,.012,length(cross(sunDir,v))))*step(.5,facing);
      col+=vec3(2.95,1.91,.96)*sun*(1.-smoothstep(.37,.58,night));
      vec3 moonDir=normalize(vec3(-.56,.30,-.79));
      vec2 moon=vec2(dot(v,vec3(.816,0.,-.578)),v.y-moonDir.y);
      float d=length(moon), fm=max(dot(v,moonDir),0.);
      float disc=(1.-smoothstep(.0095,.012,d))*step(.994,fm);
      float mare=noise(moon*236.+4.);
      col+=smoothstep(.83,1.,night)*(vec3(.007,.012,.019)*pow(fm,365.)+disc*vec3(.69,.82,1.)*(.69+.31*mare));
      vec2 n=vec2(atan(v.x,v.z),asin(clamp(v.y,-1.,1.)))*125.;
      vec2 cell=floor(n);
      float s=hash(cell),star=(1.-smoothstep(.045,.145,length(fract(n)-vec2(hash(cell+19.),hash(cell+56.)))));
      col+=vec3(.62,.71,.95)*star*step(.978,s)*s*night*smoothstep(.075,.32,up)*(1.-disc);
      if(up>.014){
        vec2 xy=v.xz/(up+.235)*3.8+vec2(clock,-clock*.32);
        float w=cloud(xy*vec2(.69,1.13)+vec2(15.1,3.));
        float cover=smoothstep(.50,.69,w)*smoothstep(.014,.20,up);
        float rim=clamp(.52+w-cloud(xy*vec2(.69,1.13)+vec2(14.72,2.87)),0.,1.);
        float high=smoothstep(.58,.78,noise(xy*vec2(.57,2.71)-vec2(6.,19.)));
        col=mix(col,cloudLight,high*.155*smoothstep(.11,.40,up)*(1.-night*.67));
        col=mix(col,mix(cloudShade,cloudLight,clamp(rim+glow*.25,0.,1.)),cover*(.82-night*.32));
      }
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  })
  const mesh=new T.Mesh(new T.SphereGeometry(3150,48,28),material)
  mesh.name='Alpine winter atmosphere';mesh.frustumCulled=false;mesh.renderOrder=200
  // HH:MM palettes: blue hour, peach sunrise, crisp noon, alpenglow, blue hour, moonlight.
  // Linear-light interpolation. Hold full darkness across midnight.
  // hour | sky, horizon, cloud, shade, key, fill, ground | key/fill lux scale, lamps, warmth, slope, azimuth
  const midnight=[0x03050c,0x0b101a,0x141c29,0x080d16,0xb2caff,0x92b0df,0x657595,.047,.083,1,0,.37,-2.52]
  const keys=[
    [0,...midnight],[6.5,...midnight],
    [7.25,0x101c38,0x58617b,0x646885,0x303b59,0x9eb8ec,0x859eca,0x787d91,.022,.24,.86,.05,.045,1.12],
    [7.92,0x34537c,0xe6ac91,0xffbd94,0x726f86,0xff9950,0x9dbbec,0xa49592,.42,.54,.39,.81,.07,1.04],
    [8.75,0x4776ab,0xf6d4b7,0xffdfbd,0x919db6,0xffbd7c,0xb4d0fb,0xc7b7aa,2.27,.85,.04,.86,.22,.85],
    [10,0x407db9,0xcbd9e6,0xfaf1e6,0xa1b6ce,0xffd6a6,0xbdd7ff,0xc9c3bc,2.74,1.04,0,.29,.39,.56],
    [12.4,0x3478b9,0xc0d6e9,0xf6f9ff,0x99b3cf,0xffedd6,0xc4dcff,0xd0c9c3,2.94,1.09,0,.04,.57,0],
    [15,0x437cb4,0xdadce0,0xffedd7,0x9faec4,0xffd59d,0xbad2f3,0xd5c3ae,2.64,.99,0,.47,.35,-.61],
    [16.65,0x466695,0xf2be95,0xffbf89,0x8a8394,0xffa15b,0xaac1eb,0xbba494,1.93,.68,.12,1,.16,-.92],
    [17.45,0x314772,0xde9077,0xf7956b,0x645873,0xff8646,0x96afe0,0x988992,.29,.44,.55,.82,.05,-1.06],
    [18.15,0x111d3c,0x59607e,0x816c79,0x303655,0x9eb8ec,0x859eca,0x787d91,.022,.23,.89,.08,.05,-1.16],
    [19.25,...midnight],[24,...midnight]
  ].map(([t,...data])=>[t,...data.map((v,i)=>i<7?new T.Color(v):v)])
  const fog=new T.Color(),reflectHigh=new T.Color(),reflectLow=new T.Color()
  const water={skyHigh:{value:reflectHigh},skyLow:{value:reflectLow},key:{value:new T.Color()},dir:uniforms.sunDir,clock:uniforms.clock,night:uniforms.night}
  const offset=new T.Vector3(),cache={hour:NaN,sun:new T.Color(),fill:new T.Color(),ground:new T.Color()}
  const climate={fog,offset,skyColors,night:0,warmth:0,clock:0}
  return {mesh,water,update(hhmm,mode,ms,hemi,sun){
    const h=typeof hhmm==='string'?(+hhmm.slice(0,2))+(+hhmm.slice(3,5))/60:12.25
    const hour=mode===1?12.25:mode===2?22:Number.isFinite(h)?h:12.25
    if(hour!==cache.hour){
      cache.hour=hour
      let j=1
      while(j<keys.length-1&&hour>keys[j][0])j++
      const a=keys[j-1],b=keys[j],u=T.MathUtils.smoothstep(hour,a[0],b[0])
      const lerp=i=>T.MathUtils.lerp(a[i],b[i],u)
      const cols=[skyColors.zenith,skyColors.horizon,skyColors.cloudLight,skyColors.cloudShade,
        cache.sun,cache.fill,cache.ground]
      cols.forEach((c,i)=>{c.copy(a[i+1]).lerp(b[i+1],u)})
      cache.sunPower=lerp(8);cache.fillPower=lerp(9)
      uniforms.night.value=lerp(10);uniforms.warmth.value=lerp(11)
      const az=lerp(13),y=lerp(12)
      const direction=uniforms.sunDir.value.set(Math.sin(az),y,Math.cos(az)).normalize()
      if(uniforms.night.value>.55)direction.lerp(offset.set(-.56,.30,-.79).normalize(),
        T.MathUtils.smoothstep(uniforms.night.value,.55,1)).normalize()
      offset.copy(direction).multiplyScalar(145)
      fog.copy(skyColors.horizon).lerp(skyColors.zenith,.22).multiplyScalar(.79+uniforms.night.value*.06)
      reflectHigh.copy(skyColors.zenith);reflectLow.copy(skyColors.horizon)
      water.key.value.copy(cache.sun).multiplyScalar(cache.sunPower)
    }
    uniforms.clock.value=ms*.000012
    hemi.color.copy(cache.fill);hemi.groundColor.copy(cache.ground);hemi.intensity=cache.fillPower*(1.09+.19*uniforms.night.value)
    sun.color.copy(cache.sun);sun.intensity=cache.sunPower*1.075
    climate.night=uniforms.night.value;climate.warmth=uniforms.warmth.value;climate.clock=uniforms.clock.value
    return climate
  }}
}

// One metre per texel. Project the reflected ray onto the lantern plane
// instead of drawing a second copy of the valley in the river.
export function quayLights(lights){
  const size=2048
  const pixels=new Uint8Array(size*size)
  for(const [x,,z] of lights){
    const col=x+1280,row=z+1280
    for(let y=Math.floor(row)-5;y<=row+5;y++)for(let u=Math.floor(col)-5;u<=col+5;u++){
      if(u<0||y<0||u>=size||y>=size)continue
      const r2=(u-col)**2+(y-row)**2
      pixels[y*size+u]=Math.max(pixels[y*size+u],Math.round(255*Math.exp(-r2*.32)))
    }
  }
  const texture=new T.DataTexture(pixels,size,size,T.RedFormat)
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

// River and lake share the sky lighting but keep separate ripple intensity.
export function alpineWater(material,light,lake=false){
  material.customProgramCacheKey=()=>lake?'alpine-water-still-1':cinemaRequested?'alpine-water-river-cinema':'alpine-water-river-1'
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{alpineHigh:light.skyHigh,alpineLow:light.skyLow,alpineKey:light.key,alpineDir:light.dir})
    shader.fragmentShader=shader.fragmentShader.replace('void main() {',`
      uniform vec3 alpineHigh,alpineLow,alpineKey,alpineDir;
      void main() {`).replace('#include <opaque_fragment>',`
      vec3 alpineView=normalize(vViewPosition);
      vec3 reflected=reflect(-alpineView,normal);
      float fresnel=.025+.46*pow(1.-max(dot(alpineView,normal),0.),4.);
      vec3 reflection=mix(alpineLow,alpineHigh,smoothstep(0.,.78,max(0.,dot(reflected,vec3(0.,1.,0.)))));
      vec3 keyView=normalize(mat3(viewMatrix)*alpineDir);
      reflection*=vec3(.77,.91,1.);
      reflection+=alpineKey*pow(max(dot(reflected,keyView),0.),${lake?'83.':'46.'})*${lake?'.91':'.70'};
      // Keep the painted texture and existing Phong shadows below the reflected sky.
      outgoingLight=outgoingLight*${lake?'.84':'.91'}+reflection*fresnel;
      #include <opaque_fragment>`)
    if(!lake&&shader.vertexShader){
      shader.uniforms.streamTime=light.clock
      shader.uniforms.quayMap=light.lanterns
      shader.uniforms.dusk=light.night
      if(cinemaRequested){
        shader.uniforms.riverLive=riverMirrorUniforms.live
        shader.uniforms.riverPicture=riverMirrorUniforms.picture
        shader.uniforms.riverProjection=riverMirrorUniforms.projection
        shader.uniforms.riverNight=riverMirrorUniforms.night
      }
      shader.vertexShader='attribute float bankDistance; varying float shore;\n'+shader.vertexShader
        .replace('#include <uv_vertex>','#include <uv_vertex>\nshore=bankDistance;')
      shader.fragmentShader=(cinemaRequested?'uniform float riverLive,riverNight;uniform sampler2D riverPicture;uniform mat4 riverProjection;\n':'')+'varying float shore; uniform float streamTime,dusk; uniform sampler2D quayMap;\n'+shader.fragmentShader
        .replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          // A slower undercurrent breaks up the main flow near the rocks.
          vec2 current=vMapUv*vec2(1.47,1.83)+vec2(streamTime*5.,streamTime*.35);
          vec3 ripple=texture2D(map,current).rgb;
          float crest=dot(ripple,vec3(.23,.62,.15));
          vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
          vec3 slope=cross(dy,normal)*dFdx(crest)+cross(normal,dx)*dFdy(crest);
          normal=normalize(normal-.028*slope/max(.00001,length(cross(dx,dy))));
        `).replace('#include <opaque_fragment>',`
          float wash=1.-smoothstep(.25,3.25,shore);
          float froth=smoothstep(.18,.36,crest+diffuseColor.g*.83);
          outgoingLight+=wash*froth*(alpineLow*.49+alpineKey*.12);
          vec3 ray=reflected*mat3(viewMatrix);
          vec3 point=cameraPosition-vViewPosition*mat3(viewMatrix);
          vec2 lamp=point.xz+ray.xz*(7.65/max(ray.y,.11));
          float streak=texture2D(quayMap,(lamp+1280.5)/2048.).r;
          outgoingLight+=vec3(.89,.39,.095)*dusk*streak*smoothstep(.035,.22,ray.y)*(.21+crest);
          ${cinemaRequested?`
          if(riverLive>.5){
            vec4 source=riverProjection*vec4(point,1.);
            vec2 mirrorUV=source.xy/max(source.w,.001);
            vec2 wave=vec2(crest-.36,ripple.r-ripple.b)*vec2(.018,.014);
            wave+=vec2(sin(point.z*2.7+streamTime*218.),cos(point.x*2.1-streamTime*190.))*.0038;
            vec2 uv=mirrorUV+wave*(.40+.60*fresnel);
            vec2 margin=min(uv,1.-uv);
            float available=step(.02,source.w)*smoothstep(.0,.08,min(margin.x,margin.y));
            vec3 mirrored=texture2D(riverPicture,uv).rgb*.58;
            mirrored+=texture2D(riverPicture,uv+vec2(.006,-.003)).rgb*.21;
            mirrored+=texture2D(riverPicture,uv-vec2(.003,.004)).rgb*.21;
            float weight=available*(.36+1.07*fresnel)*(1.-wash*.55);
            vec3 tinted=mirrored*mix(vec3(.76,.91,1.),vec3(.74,.87,1.),riverNight);
            outgoingLight=mix(outgoingLight*.81,tinted,clamp(weight,.0,.86));
          }
          `:''}
          #include <opaque_fragment>
        `)
    }
    // World up in view space makes the reflection track camera pitch, not screen up.
    shader.fragmentShader=shader.fragmentShader.replace('dot(reflected,vec3(0.,1.,0.))','dot(reflected,mat3(viewMatrix)*vec3(0.,1.,0.))')
  }
}

// Shared sky and ridge reflection on windows and translucent shop fronts.
export function alpineGlass(material,light){
  material.customProgramCacheKey=()=>'alpine-distant-glass-1'
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{alpineHigh:light.skyHigh,alpineLow:light.skyLow})
    shader.fragmentShader=shader.fragmentShader.replace('void main() {',`
      uniform vec3 alpineHigh,alpineLow;
      void main() {`).replace('#include <opaque_fragment>',`
      vec3 paneView=normalize(vViewPosition);
      vec3 paneRay=reflect(-paneView,normal);
      float hill=dot(paneRay,mat3(viewMatrix)*vec3(0.,1.,0.));
      float paneF=.075+.34*pow(1.-max(dot(paneView,normal),0.),4.);
      vec3 ray=normalize(paneRay*mat3(viewMatrix));
      float ridge=.17+.12*sin(ray.x*8.+ray.z*3.)+.05*sin(ray.z*27.+ray.x*19.);
      float skyline=smoothstep(ridge-.036,ridge+.036,hill);
      vec3 paneSky=mix(alpineLow*vec3(.18,.24,.30),mix(alpineLow,alpineHigh,smoothstep(.2,.85,hill)),skyline);
      outgoingLight=outgoingLight*.84+paneF*paneSky;
      #ifdef USE_ALPHAMAP
        diffuseColor.a*=.55+paneF*2.3;
        outgoingLight+=paneSky*.36;
      #endif
      #include <opaque_fragment>`)
  }
}

export const fairLabEnabled=typeof location!=='undefined'&&location.hash==='#fair-lab'
export const fairGroundStyle={value:0}

// Visual dressing only: one instanced snow mesh, one string-light mesh and
// one group of localized light pools. No extra dynamic light per bulb.
export function fairLook(world,stalls,sky){
  const root=new T.Group();root.name='Fair lab: snow and shopfronts';world.add(root);
  const local=stalls.slice(0,3),temp=new T.Object3D();
  let state=4063;
  const rand=()=>{state=Math.imul(state,1664525)+1013904223>>>0;return state/4294967296};
  const geo=new T.IcosahedronGeometry(1,2);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const [x,y,z]=[pos.getX(i),pos.getY(i),pos.getZ(i)];
    const wave=1+.095*Math.sin(13*x+5*y)*Math.cos(8*z+3*y)+.045*Math.sin(x*27+z*13);
    pos.setXYZ(i,x*wave,y*wave,z*wave);
  }
  geo.computeVertexNormals();
  const snow=new T.InstancedMesh(geo,surface('snow',{color:0xffffff},sky),54);
  snow.receiveShadow=true;root.add(snow);
  const fix=(mesh,i,hut,u,y,v,sx,sy,sz,col,rot=0)=>{
    const at=hut.worldAt(u,v);temp.position.set(at[0],y,at[1]);temp.rotation.set(0,hut.a+rot,0);
    temp.scale.set(sx,sy,sz);temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix);mesh.setColorAt(i,new T.Color(col));
  };
  let i=0;
  for(const hut of local){
    // Leave the customer's aisle and the rear door clear.
    for(const s of [-1,1])for(let n=0;n<9;n++){
      const u=s*(2.61+rand()*.32),v=-1.52+n*.43+(rand()-.5)*.24;
      fix(snow,i++,hut,u,.005,v,.25+rand()*.3,.058+rand()*.14,.38+rand()*.25,0xe2eaf4,rand()*.32);
    }
  }
  snow.computeBoundingSphere();
  const bulbs=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshBasicMaterial({color:0xffffff}),75);
  const cordPositions=[];i=0;
  for(const hut of local){
    let last=null;
    for(let n=0;n<25;n++){
      const u=-2.51+n*5.02/24, y=2.43-.12*Math.sin(Math.PI*n/24),v=2.19;
      const at=hut.worldAt(u,v);
      if(last)cordPositions.push(...last,at[0],y+.022,at[1]);
      last=[at[0],y+.022,at[1]];
      fix(bulbs,i++,hut,u,y,v,.027,.037,.027,n%3?0xffd597:0xffe6bf);
    }
  }
  bulbs.computeBoundingSphere();root.add(bulbs);
  const cordGeo=new T.BufferGeometry();
  cordGeo.setAttribute('position',new T.Float32BufferAttribute(cordPositions,3));
  root.add(new T.LineSegments(cordGeo,new T.LineBasicMaterial({color:0x382921})));
  const pools=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 p;void main(){float r=length((p-.5)*2.);float g=exp(-r*r*5.)*(1.-smoothstep(.72,1.,r));gl_FragColor=vec4(.54,.26,.10,g*.26);}'
  }),3);
  for(const [j,hut] of local.entries()){
    const at=hut.worldAt(0,3.55);temp.position.set(at[0],.035,at[1]);temp.rotation.set(-Math.PI/2,0,-hut.a);
    temp.scale.set(6.6,4.4,1);temp.updateMatrix();pools.setMatrixAt(j,temp.matrix);
  }
  pools.computeBoundingSphere();root.add(pools);
  return style=>{fairGroundStyle.value=style?1:0;root.visible=style>0;pools.visible=style===2};
}

export const cinemaRequested=typeof location!=='undefined'&&location.hash==='#cinema-city'
export const cinemaFinish={value:cinemaRequested?1:0};
export const riverMirrorUniforms={live:{value:0},picture:{value:null},projection:{value:new T.Matrix4()},night:{value:1}};

// A low-resolution, projective river reflection. Cache a world-space view
// rather than sampling stale screen-space pixels while the camera moves.
export function cityRiverMirror(renderer,scene,camera,water,sky,points,omit=[]){
  const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
  const mirror=new T.PerspectiveCamera();
  const origin=new T.Vector3(0,-3.85,0),normal=new T.Vector3(0,1,0);
  const ahead=new T.Vector3(),eye=new T.Vector3(),up=new T.Vector3(),skySaved=new T.Vector3();
  const plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4(),frustum=new T.Frustum(),vp=new T.Matrix4();
  const lastEye=new T.Vector3(Infinity,0,0),lastQ=new T.Quaternion(),size=new T.Vector2();
  const bias=new T.Matrix4().set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1);
  const observed=new T.Vector3(Infinity,0,0),observedQ=new T.Quaternion();
  let settled=0,lastNight=null,samples=0,elapsed=0,peak=0,cost=0;
  riverMirrorUniforms.picture.value=target.texture;
  function refresh(ms,display,night,inMotion=false){
    const uniforms=riverMirrorUniforms;
    if(!display||camera.position.y<-.8||camera.position.y>34){uniforms.live.value=0;return;}
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    if(!points.some(p=>p.distanceToSquared(camera.position)<148**2&&frustum.containsPoint(p))){uniforms.live.value=0;return;}
    const moved=camera.position.distanceToSquared(lastEye)>.055||Math.abs(camera.quaternion.dot(lastQ))<.99993;
    const change=night!==lastNight;
    if(inMotion||camera.position.distanceToSquared(observed)>.0016||Math.abs(camera.quaternion.dot(observedQ))<.999998){
      settled=ms;observed.copy(camera.position);observedQ.copy(camera.quaternion);
    }
    const stale=camera.position.distanceToSquared(lastEye)>8||Math.abs(camera.quaternion.dot(lastQ))<.992;
    const fresh=!inMotion&&(!samples||change||moved&&ms-settled>310);
    uniforms.live.value=samples&&!stale&&!change?1:0;uniforms.night.value=night?1:0;
    if(!fresh)return;
    const started=performance.now();
    renderer.getDrawingBufferSize(size);
    const scale=Math.min(.38,510/size.x);
    target.setSize(Math.max(8,Math.round(size.x*scale)),Math.max(8,Math.round(size.y*scale)));
    mirror.near=camera.near;mirror.far=195;mirror.aspect=camera.aspect;mirror.fov=camera.fov;
    eye.copy(camera.position);eye.y=2*origin.y-eye.y;
    camera.getWorldDirection(ahead);ahead.y=-ahead.y;
    up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(normal);
    mirror.position.copy(eye);mirror.up.copy(up);mirror.lookAt(ahead.add(eye));
    mirror.updateMatrixWorld();mirror.updateProjectionMatrix();
    uniforms.projection.value.copy(bias).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
    plane.setFromNormalAndCoplanarPoint(normal,origin).applyMatrix4(mirror.matrixWorldInverse);
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const m=mirror.projectionMatrix.elements;
    q.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
    const d=clip.dot(q);
    if(Math.abs(d)<.00001){uniforms.live.value=0;return;}
    clip.multiplyScalar(2/d);m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1-.003;m[14]=clip.w;
    const rt=renderer.getRenderTarget(),priorShadow=renderer.shadowMap.autoUpdate,priorNeeds=renderer.shadowMap.needsUpdate;
    const visible=[water,...omit].filter(o=>o?.visible);
    skySaved.copy(sky.position);
    try{
      for(const o of visible)o.visible=false;
      sky.position.copy(eye);
      renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;
      renderer.setRenderTarget(target);renderer.render(scene,mirror);
      uniforms.live.value=1;
    }finally{
      renderer.setRenderTarget(rt);
      renderer.shadowMap.autoUpdate=priorShadow;renderer.shadowMap.needsUpdate=priorNeeds;
      sky.position.copy(skySaved);
      for(const o of visible)o.visible=true;
    }
    cost=performance.now()-started;elapsed+=cost;peak=Math.max(peak,cost);samples++;
    lastEye.copy(camera.position);lastQ.copy(camera.quaternion);lastNight=night;
  }
  refresh.stats=()=>({samples,ms:samples?+(elapsed/samples).toFixed(2):0,peak:+peak.toFixed(2),last:+cost.toFixed(2),pixels:[target.width,target.height],live:riverMirrorUniforms.live.value});
  return refresh;
}
