import {stations} from "./highway-model.js?v=5.1"
import * as T from 'three'
export function valleySnow(){
    const geo=new T.BufferGeometry(),seeds=new Float32Array(3*30000)
    for(let i=0;i<seeds.length;i++)seeds[i]=Math.random()
    geo.setAttribute('position',new T.BufferAttribute(seeds,3))
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{seconds:{value:0},resolution:{value:1},alpha:{value:.8},motion:{value:new T.Vector3()},storm:{value:-1}},
      vertexShader:`
        uniform float seconds,resolution,storm;
        uniform vec3 motion;
        varying vec2 stretch;
        varying float weight;
        void main(){
          float seed=position.x*437.91+position.y*53.3;
          float t=seconds;
          vec3 field=vec3(36.,28.,36.);
          vec3 drift=vec3(.28*t+.43*sin(t*.83+seed),-t*(.63+position.z*.72),.19*t+.31*cos(t*1.14+seed));
          vec3 delta=mod(position*field+drift-cameraPosition+.5*field,field)-.5*field;
          vec4 eye=viewMatrix*vec4(cameraPosition+delta,1.);
          float d=length(delta);
          vec4 clip=projectionMatrix*eye;
          if(d>=17.||clip.w<=0.||any(greaterThan(abs(clip.xy),vec2(clip.w*1.1)))){
            gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;stretch=vec2(0.);weight=0.;return;
          }
          weight=smoothstep(.7,2.7,d)*(1.-smoothstep(10.,17.,d))*(.45+.55*fract(seed));
          // Keep flakes outdoors under the pitched canopy and cafe roof.
          vec3 p=cameraPosition+delta;
 ${stations.map(s=>`{
 vec2 off=p.xz-vec2(${s.X},${s.Z});
 vec2 axis=vec2(${s.c},${s.d});
 float u=dot(axis,off),v=dot(vec2(-axis.y,axis.x),off);
 if((abs(u)<${(7+s.rows.length-2).toFixed(1)} && v>10. && v<${(s.rows.at(-1)+4).toFixed(1)} && p.y<${s.Y+6.1})||
 (abs(u-${'('+s.shopX+')'})<${(s.width/2+.4).toFixed(2)}&&v>${(s.shopZ-1.4).toFixed(2)}&&v<${(s.end+1).toFixed(1)}&&p.y<${s.Y+4.4}))weight=0.;
 }`).join("")}
          vec2 station=p.xz-vec2(-1089.56,-995.07);
          vec2 rail=normalize(vec2(91.58,130.66));
          vec2 local=vec2(dot(station,rail),dot(station,vec2(rail.y,-rail.x)));
          if(local.x> -15.5 && local.x<103.5 && local.y>2.4 && local.y<10.79 && p.y<4.16)weight=0.;
          vec2 stop=p.xz-vec2(-1018.62,-972.70);
          if(abs(dot(stop,vec2(.835,-.551)))<2.62 && abs(dot(stop,vec2(.551,.835))+.21)<1.32 && p.y<3.)weight=0.;
          vec2 q=p.xz-vec2(-23.88,82.395);
          vec2 uv=vec2(dot(q,vec2(-.9858,-.1681)),dot(q,vec2(.1681,-.9858)));
          if(abs(uv.x)<6.73 && uv.y<5.3 && uv.y> -9.8 &&
             p.y<(uv.y< -5.?4.6:4.45-.20*abs(uv.y)))weight=0.;
          gl_Position=clip;
          float diameter=resolution*(.011+.027*fract(seed*2.13))/max(1.,-eye.z);
          stretch=vec2(0.);
          gl_PointSize=clamp(diameter,1.,6.);
          if(storm>=0.){
            float speed=length(motion);
            weight*=smoothstep(1.2,2.,d)*(1.-smoothstep(storm*.91,storm*.91+.09,fract(seed*7.71)));
            vec3 v=mat3(viewMatrix)*(vec3(.28,-1.,.19)-motion);
            vec2 flow=v.xy+eye.xy*v.z/max(1.,-eye.z);
            stretch=normalize(flow+vec2(.0001))*min(2.4,length(flow)*.082);
            gl_PointSize=clamp(diameter*1.18,1.4,13.+speed*.21)*(1.+length(stretch));
          }
        }`,
      fragmentShader:`
        uniform float alpha; varying vec2 stretch;
        varying float weight;
        void main(){
          vec2 p=(gl_PointCoord-.5)*vec2(1.,-1.);
          float k=length(stretch);
          float r=length(p*(1.+k)-stretch*dot(stretch,p)/max(.001,k));
          gl_FragColor=vec4(.90,.96,1.,alpha*weight*(1.-smoothstep(.12,.50,r)));
        }`
    })
    const field=new T.Points(geo,material)
    geo.setDrawRange(0,8500);field.name='Valley snowfall';field.frustumCulled=false;field.renderOrder=310
    return field
  }
