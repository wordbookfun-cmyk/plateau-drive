import * as T from "three";

// The final framebuffer is already display encoded, including the E34 lens pass.
// Process the video signal here so the HUD and physical lighting stay independent.
const looks = [
	["off", "Оригинал"],
	["dv", "MiniDV · 2000"],
	["5s", "iPhone 5s"],
	["vhs", "VHS · SP"],
	["film", "Плёнка · 35 мм"],
	["frost", "Север"],
	["neon", "Ночной рейс"],
];
const stocks = [
	["classic", "Классика", "#252a39,#9d6954,#f9dea3"],
	["honey", "Янтарь 250D", "#243b3a,#bd7747,#ffe895"],
	["tungsten", "Вольфрам 500T", "#09293e,#438c9a,#ff9053"],
	["bypass", "Сталь", "#141d30,#777c7e,#eee8d8"],
	["spring", "Сакура", "#334b50,#c58183,#ffebce"],
	["silver", "Серебро", "#101114,#888781,#fcf9f3"],
];
const optics = [
	["normal", "Штатная"],
	["mist", "Мягкий свет · Black Mist"],
	["scope", "Горизонтальные блики"],
	["gate", "Проектор · засветка и дрожание"],
];
const fragmentShader = (window.ride.compact?"#define MOBILE_FILM\n":"") + `
varying vec2 st;
uniform sampler2D frame;uniform bool fromScene;uniform bool clean;
uniform vec2 size;
uniform float clock,amount;
uniform int mode,stock,lens;
uniform float grainLevel;
float Y(vec3 c){return dot(c,vec3(.299,.587,.114));}
float noiseAt(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
vec3 readAt(vec2 p){
   vec4 v=texture2D(frame,p);
   #ifdef MOBILE_FILM
   if(fromScene)return sRGBTransferOETF(v).rgb;
   #endif
   return v.rgb;
  }
vec3 crossBlur(vec2 p,vec2 h){
 return .25*(readAt(p+vec2(h.x,0))+readAt(p-vec2(h.x,0))+readAt(p+vec2(0,h.y))+readAt(p-vec2(0,h.y)));
}
vec3 glow(vec2 p){
 vec3 a=readAt(p);
 return a*smoothstep(.59,.98,Y(a));
}
vec3 halo(vec2 p,vec2 h){
 vec2 k=h*vec2(1.,-1.);
 #ifdef MOBILE_FILM
 return .25*(glow(p+h)+glow(p-h)+glow(p+k)+glow(p-k));
 #else
 return .125*(glow(p+h)+glow(p-h)+glow(p+k)+glow(p-k)
 +glow(p+vec2(h.x*2.,0))+glow(p-vec2(h.x*2.,0))
 +glow(p+vec2(0,h.y*2.))+glow(p-vec2(0,h.y*2.)));
 #endif
}
// Display-referred split toning. Anchor the toe so that dark asphalt
// and tyre tracks remain legible, even with the silver retention curve.
vec3 grade(vec3 c){
 float y=clamp(Y(c),0.,1.);
 float mid=4.*y*(1.-y);
 float low=(1.-smoothstep(.07,.65,y))*sqrt(y);
 float hi=smoothstep(.28,1.,y);
 if(stock==1){
  c=mix(vec3(y),c,1.16);
  c+=vec3(-.065,.066,.048)*low+vec3(.053,.016,-.067)*mid;
  c+=vec3(.027,.018,-.048)*hi;
 }else if(stock==2){
  float warm=smoothstep(.035,.29,c.r-c.b);
  c=mix(vec3(y),c,1.13);
  c+=vec3(-.153,.035,.156)*low+vec3(-.106,.019,.081)*mid;
  c+=vec3(-.066,.024,.084)*hi+warm*vec3(.148,-.024,-.072);
 }else if(stock==3){
  float silver=y*y*(3.-2.*y);
  c=mix(vec3(y),c,.49)+.62*(silver-y);
  c+=vec3(-.059,.006,.083)*mid+vec3(.009,.025,.048)*(1.-y);
  c=max(c,vec3(.54,.65,.81)*y);
 }else if(stock==4){
  c=mix(vec3(y),c,.77);
  c+=vec3(.045,.061,.049)*(1.-y)+vec3(.061,-.014,.029)*mid;
  c+=vec3(.014,-.04,.021)*hi;
 }else if(stock==5){
  float mono=clamp(dot(c,vec3(.41,.52,.07)),0.,1.);
  mono=mix(mono,mono*mono*(3.-2.*mono),.41);
  c=vec3(.017+.975*mono)+vec3(.015,.008,-.012)*mid;
 }
 return c;
}
vec3 streak(vec2 p,vec2 u){
 vec2 x=vec2(u.x*7.,0.);
 return .22*(glow(p-x)+glow(p+x))+.16*(glow(p-2.4*x)+glow(p+2.4*x))
   +.085*(glow(p-4.6*x)+glow(p+4.6*x))+.035*(glow(p-8.*x)+glow(p+8.*x));
}
void main(){
 if(clean){gl_FragColor=vec4(readAt(st),1.);return;}
 vec2 px=1./size,d=st-.5;
 vec2 unit=px*(size.y/1080.);
 float edge=dot(d,d)*2.;
 float t=floor(clock*24.);
 vec3 src=readAt(st),c=src;
 float grain=noiseAt(floor(st*size)+mod(t,2048.))-.5;
 float n=noiseAt(floor(st/(unit*1.65))+mod(t,799.))-.5;
 float l=Y(src);
 if(mode==1||mode==3){
  bool tape=mode==3;
  float f=floor(clock*25.);
  float line=floor(st.y*576.);
  float jitter=noiseAt(vec2(line,f))-.5;
  float tracking=1.-smoothstep(0.,.021,abs(st.y-fract(clock*.071)*1.5+.26));
  float wobble=tape?(.46*sin(st.y*29.+clock*3.)+.65*jitter+tracking*(2.+jitter*3.)+smoothstep(.982,1.,1.-st.y)*5.):.13*jitter;
  vec2 p=st+d*(edge-1.)*(tape?.017:.007)*amount;
  p.x+=unit.x*wobble*amount;
  p.y=mix(p.y,(floor(p.y*576.)+.5)/576.,.42);
  vec2 h=vec2(unit.x*(tape?2.55:1.24),0);
  vec3 a=readAt(p),b=readAt(p-h),e=readAt(p+h);
  vec3 soft=.5*a+.25*(b+e);
  vec3 chroma=.4*b+.22*e+.25*readAt(p-2.5*h)+.13*readAt(p+2.*h);
  float y=tape?Y(soft):Y(mix(soft,a,.64))+.22*(Y(a)-Y(crossBlur(p,unit*2.)));
  c=y+(chroma-Y(chroma))*(tape?.86:1.21);
  c+=vec3(.46,0.,-.34)*(Y(b)-Y(e))*(tape?.52:.19);
  float scan=sin(st.y*3.14159*min(size.y*.84,576.));
  if(tape){
   c=c*vec3(.96,.936,1.01)+vec3(.041,.024,.056);
   c+=.052*n+.036*grain+.024*jitter+.026*scan*y+tracking*.092*grain;
   c+=.086*(readAt(p-5.*h)-a);
  }else{
   c=(c-.42)*1.105+vec3(.431,.443,.453);
   c+=.024*n+.016*grain+.019*scan*y;
   c=floor(c*82.+.5)/82.;
  }
  c*=1.-.22*edge*edge;
 }else if(mode==2){
  vec3 low=crossBlur(st,max(px,unit*1.25));
  float detail=l-Y(low);
  c=mix(vec3(l),src,1.145)+clamp(.64*detail,-.043,.043);
  c+=.046*sin(3.14159*l)+vec3(.022,.009,-.023)*l;
  c=(c-.32)*1.067+.32;
  c+=(1.-smoothstep(.06,.46,l))*(.051*grain+.034*n*vec3(1.,.38,1.3));
  c*=1.-.116*edge*edge;
 }else{
  vec2 p=st;
  if(mode==4 && lens==3){
   vec2 stepNoise=vec2(noiseAt(vec2(t,7.)),noiseAt(vec2(4.,t)))-.5;
   p+=unit*(.92*stepNoise+vec2(.6*sin(clock*2.),.38*cos(clock*3.3)));
   c=readAt(p);
  }
  vec3 soft=crossBlur(p,max(px,unit*1.42));
  float mid=4.*l*(1.-l);
  if(mode==4){
   c=mix(c,soft,lens==1?.4:.26);
   c=mix(vec3(Y(c)),c,.91);
   c+=.125*(c-.45)*mid+vec3(.033,.039,.054)*(1.-l)*(1.-l);
   c+=vec3(.047,.009,-.027)*mid;
   vec3 bloom=halo(p,unit*3.2);
   c+=(stock==2?vec3(.39,.078,.047):vec3(.19,.076,.029))*bloom*(1.-c);
   if(lens==1){
    c+=.27*(.42*bloom+.58*halo(p,unit*9.))*(1.-c);
    c=mix(c,vec3(.45,.41,.4),.062);
   }else if(lens==2){
    vec3 flare=streak(p,unit);
    c+=vec3(.21,.42,.89)*flare*smoothstep(.018,.27,Y(flare))*(1.-c)*(1.-smoothstep(.4,.85,l));
   }else if(lens==3){
    float leak=pow(max(0.,1.-st.x*2.7),3.)*pow(.5+.5*sin(clock*.85+st.y*1.45),4.);
    c+=vec3(.48,.128,.018)*leak*(1.-c);
    c*=1.+.027*(noiseAt(vec2(t,21.))-.5);
   }
   if(stock!=0)c=grade(c);
   c*=(stock==5?vec3(1.):vec3(1.,.986,.936))*(1.-.26*edge*edge);
   c+=grainLevel*(.054*grain+.047*n)*(.36+.64*mid);
  }else if(mode==5){
   c=mix(src,soft,.16);
   c=mix(vec3(Y(c)),c,.69);
   c+=vec3(-.037,.026,.066)*mid+vec3(.011,.023,.036)*(1.-l);
   c+=vec3(.045,.022,-.012)*smoothstep(.57,1.,l);
   c=(c-.42)*1.09+.42;
   c+=.077*halo(st,unit*4.)*(1.-c)+.019*grain;
   c*=1.-.22*edge*edge;
  }else{
   vec3 light=.54*halo(st,unit*2.)+.32*halo(st,unit*5.)+.14*halo(st,unit*vec2(14.,3.));
   c=mix(src,soft,.23);
   c=mix(vec3(Y(c)),c,1.09);
   c+=vec3(-.056,.021,.046)*mid+vec3(.004,.018,.033)*(1.-l);
   c+=vec3(.094,.028,-.036)*smoothstep(.36,.94,l);
   c+=light*vec3(.57,.377,.263)*(1.-c);
   c*=1.-.36*edge*edge;
   c+=.025*grain;
  }
 }
 // Keep shadow detail in unlit stretches of the mountain road.
 if(mode==1||mode==2||mode==5)c=max(c,src*vec3(.77,.84,.9));
 gl_FragColor=vec4(mix(src,clamp(c,0.,1.),amount),1.);
}`;

// Drive cameras only. Resolve scene colour and depth together, before grain,
// in the same pass as the optional cockpit distortion. No CPU depth readback.
function drivingFocus(renderer, settings) {
	let target, quad, previous, distance, last;
	const size = new T.Vector2();
	const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
	const fragmentShader = `
	varying vec2 st;
	uniform sampler2D picture;
	uniform highp sampler2D field;
	uniform float warp, plane, power, band, nearLimit, farLimit;
	uniform vec2 clipPlanes, pixel;
	uniform vec3 viewUp;
	uniform mat4 unproject;
	uniform float driveWidth,forest;
	// Perspective depth is affine in reciprocal view distance.
	float inverseDepth(vec2 uv){
		return mix(1./clipPlanes.x,1./clipPlanes.y,texture2D(field,uv).r);
	}
	void main(){
		vec2 d=st-.5;
		vec2 p=.5+d*(1.+warp*dot(d,d)*2.)/(1.+max(0.,warp));
		float inv=inverseDepth(p);
		float delta=1.-plane*inv;
		float radius=min(max(abs(delta)-band,0.)*power,delta<0.?nearLimit:farLimit);
		if(driveWidth>0.){
			// Keep pavement sharp even on bends and grades, outside the centre
			// of the frame. Recover the view-space surface normal from depth.
			vec3 ray=(unproject*vec4(p*2.-1.,0.,1.)).xyz;
			vec3 pos=ray/max(inv,.00001);
			vec3 n=cross(dFdx(pos),dFdy(pos));
			float slope=abs(dot(n,viewUp))*inversesqrt(max(dot(n,n),1.e-20));
			float ground=smoothstep(.70,.91,slope)*smoothstep(.0001,.0005,inv);
			// A feathered driving corridor also protects traffic, signs and
			// depth discontinuities. Widen towards the bonnet and at speed.
			float width=driveWidth+.45*max(.5-p.y,0.);
			float side=smoothstep(width,width+.19,abs(p.x-.5));
			// Do not protect elevated foliage just because it projects over the lane.
			float above=smoothstep(.61-.09*forest,.84-.15*forest,p.y);
			float background=smoothstep(18.,95.,1./max(inv,.00001));
			radius=max(radius,farLimit*background*forest);
			ground*=1.-forest*smoothstep(.53,.73,p.y);
			float protect=max(ground,(1.-side)*(1.-above));
			radius*=1.-protect*smoothstep(.8,2.2,1./max(inv,.00001));
		}
		vec3 color=texture2D(picture,p).rgb;
		if(radius>.32){
			vec3 sum=color;
			float total=1.;
			// Stationary golden-angle disk. Reject the other side of silhouettes
			// so bright snow does not bleed across mirrors, roof or windscreen.
			vec2 dir=vec2(.707107,.707107);
			float taps=radius<2.5?6.:16.;
			for(int i=0;i<16;i++){
				if(float(i)>=taps)break;
				float r=sqrt((float(i)+.5)/taps);
				vec2 q=p+dir*pixel*radius*r;
				float sampleInv=inverseDepth(q);
				float separation=abs(sampleInv-inv)/max(max(inv,sampleInv),.0001);
				float w=1.-smoothstep(.13,.48,separation);
				// Blend distant twigs against distant sky, never across near silhouettes.
				w=mix(w,1.,forest*(1.-smoothstep(.018,.06,max(inv,sampleInv))));
				vec3 sampleColor=texture2D(picture,q).rgb;
				w*=1.+.55*smoothstep(.45,1.,max(max(sampleColor.r,sampleColor.g),sampleColor.b));
				sum+=sampleColor*w;
				total+=w;
				dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
			}
			color=mix(color,sum/total,smoothstep(.32,1.,radius));
		}
		gl_FragColor=vec4(color,1.);
		#include <tonemapping_fragment>
		#include <colorspace_fragment>
	}`;
	function release() {
		target?.dispose();
		target = previous = null;
		if (quad) {
			quad.material.uniforms.picture.value = null;
			quad.material.uniforms.field.value = null;
		}
	}
	function render(scene, camera, drive) {
		const mode = settings.mode;
		if (!mode || !settings.amount) {
			if (target) release();
			return false;
		}
		const subject = drive?.focusSubject;
		if (!subject) {
			if (target) release();
			return false;
		}
		if (settings.compare()) return false;
		renderer.getDrawingBufferSize(size);
		if (!size.x || !size.y) return false;
		if (!quad) {
			const uniforms = {};
			for (const key of [
				"picture",
				"field",
				"warp",
				"plane",
				"power",
				"band",
				"nearLimit",
				"farLimit",
				"driveWidth",
				"forest",
			])
				uniforms[key] = { value: null };
			uniforms.viewUp = { value: new T.Vector3() };
			uniforms.unproject = { value: new T.Matrix4() };
			uniforms.pixel = { value: new T.Vector2() };
			uniforms.clipPlanes = { value: new T.Vector2() };
			quad = new T.Mesh(
				new T.PlaneGeometry(2, 2),
				new T.ShaderMaterial({
					uniforms,
					depthWrite: false,
					depthTest: false,
					vertexShader:
						"varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}",
					fragmentShader,
				}),
			);
		}
		const u = quad.material.uniforms;
		if (!target) {
			target = new T.WebGLRenderTarget(size.x, size.y, {
				samples: window.ride.touch ? 0 : Math.min(2, renderer.capabilities.maxSamples),
				depthTexture: new T.DepthTexture(size.x, size.y, T.UnsignedIntType),
				colorSpace: T.SRGBColorSpace,
			});
			u.picture.value = target.texture;
			u.field.value = target.depthTexture;
		}
		target.setSize(size.x, size.y);
		const manual = mode === "manual";
		const portrait = mode === "car" && !subject.inside && subject.distance > 3;
		const road = !manual && !portrait;
		const desired = manual
			? settings.meters
			: portrait
				? subject.distance
				: 13 + Math.min(32, subject.speed * 0.88);
		const now = performance.now();
		const style = portrait ? "car" : manual ? "manual" : "road";
		if (
			style !== previous ||
			manual ||
			now - last > 300 ||
			Math.abs(distance - desired) > 6
		)
			distance = desired;
		else
			distance += (desired - distance) * (1 - Math.exp((last - now) * 0.008));
		last = now;
		previous = style;
		const strength = settings.amount * Math.min(1.6, size.y / 1080);
		u.pixel.value.set(1 / size.x, 1 / size.y);
		u.clipPlanes.value.set(camera.near, camera.far);
		u.plane.value = distance;
		camera.updateWorldMatrix(true, false);
		u.viewUp.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
		u.unproject.value.copy(camera.projectionMatrixInverse);
		u.driveWidth.value = manual ? 0 : 0.17 + Math.min(0.1, subject.speed * 0.004);
		u.warp.value = subject.warp || 0;
		u.band.value = road ? 0.55 : portrait ? 0.27 : 0.06;
		u.power.value = strength * (road ? 4.6 : portrait ? 8.5 : 8);
		u.nearLimit.value = strength * (manual ? 7 : subject.inside ? 1.45 : 1.1);
		u.forest.value = mode === "forest" ? 1 : 0;
		u.farLimit.value = strength * (mode === "forest" ? 5.4 : road ? 2.1 : 7);
		const prev = renderer.getRenderTarget();
		try {
			renderer.setRenderTarget(target);
			renderer.render(scene, camera);
		} finally {
			renderer.setRenderTarget(prev);
		}
		const reset = renderer.info.autoReset;
		renderer.info.autoReset = false;
		try {
			renderer.render(quad, flat);
		} finally {
			renderer.info.autoReset = reset;
		}
		return true;
	}
	render.release = release;
	return render;
}

export function cameraLooks(renderer, standalone = false) {
	const canvas = renderer.domElement,
		query = new URLSearchParams(location.search);
	function pref(key, fallback) {
		if (query.has(key)) return query.get(key);
		try {
			return localStorage.getItem("drive." + key) ?? fallback;
		} catch {
			return fallback;
		}
	}
	function save(key, value) {
		try {
			localStorage.setItem("drive." + key, value);
		} catch {}
		if (query.has(key)) {
			const url = new URL(location.href);
			url.searchParams.set(key, value);
			history.replaceState(history.state, "", url);
		}
	}
	const pick = (list, key) =>
		Math.max(
			0,
			list.findIndex(([id]) => id === pref(key, "")),
		);
	const numeric = (key, d) =>
		Number.isFinite(+pref(key, d)) ? +pref(key, d) : d;
	let index = pick(looks, "look"),
		stock = pick(stocks, "stock");
	const strength = numeric("strength", 80);
	const button = document.createElement("button"),
		panel = document.createElement("div");
	button.id = "camera-look";
	button.type = "button";
	button.title = "F4 · следующий фильтр / Shift + F4 · предыдущий";
	const floating =
		"position:fixed;right:20px;bottom:160px;z-index:96;background:#101923eb;color:white;border:1px solid #ffffff26;padding:8px 11px;border-radius:9px;cursor:pointer;font:600 13px system-ui";
	button.style.cssText = standalone ? floating : "";
	if (standalone) document.body.append(button);
	else document.getElementById("quality")?.after(button);
	panel.id = "film-tools";
	panel.setAttribute("role", "region");
	panel.setAttribute("aria-label", "Камера и плёнка");
	panel.hidden = true;
	panel.style.bottom = (standalone ? 202 : 76) + "px";
	const style = document.createElement("style");
	style.textContent = `
	#film-tools{position:fixed;right:16px;z-index:110;background:#101923fa;color:#fff;border:1px solid #ffffff26;border-radius:14px;padding:14px;box-sizing:border-box;width:min(326px,calc(100vw - 24px));max-height:calc(100dvh - ${standalone ? 218 : 92}px);overflow:auto;overscroll-behavior:contain;font:13px system-ui;box-shadow:0 12px 36px #0006;color-scheme:dark}
	#film-tools .grid{display:grid;grid-template-columns:1fr 1fr;gap:4px}
	#film-tools button,#film-tools select{font:500 13px system-ui;cursor:pointer;border:1px solid transparent;border-radius:7px;padding:8px;background:#ffffff0c;color:white;text-align:left;white-space:normal}
	#film-tools button:hover{background-color:#ffffff1f}
	#film-tools [aria-pressed=true]{background-color:#493729;border-color:#c79459;color:#ffe3be}
	#film-tools select{width:100%;background:#243343;margin-top:5px}
	#film-tools label{display:block;margin:12px 0 0}
	#film-tools output{float:right;font-variant-numeric:tabular-nums;color:#ffce87}
	#film-tools input{width:100%;margin:6px 0 0;accent-color:#ffce87}
	#film-tools .grid i{display:block;height:5px;margin-bottom:6px;border-radius:3px}
	#film-tools header{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
	#film-tools header button{padding:4px 9px}
	#film-tools section{border-top:1px solid #ffffff1f;margin-top:10px;padding-top:10px}
	@media(max-height:730px){#film-tools{bottom:12px!important;max-height:calc(100dvh - 24px)}}
	`;
	document.head.append(style);
	panel.innerHTML = `
	<header><strong>Камера</strong><button type="button" aria-label="Закрыть">✕</button></header>
	<div class="grid"></div>
	<label>Сила эффекта <output></output><input aria-label="Сила эффекта" type="range" min="0" max="100"></label>
	<section hidden>
	<header><strong>Цвет · 35 мм</strong><button type="button" title="Классика, 80%, штатная оптика">Сбросить</button></header>
	<div class="grid"></div>
	<label>Оптика<select aria-label="Оптика"></select></label>
	<label>Зерно <output></output><input aria-label="Зерно" type="range" min="0" max="200"></label>
	</section>
	<section id="drive-focus">
	<header><strong>Фокус · за рулём</strong><button type="button" style="touch-action:none;user-select:none">Сравнить · \\</button></header>
	<select aria-label="Фокус">
	<option value="off">Выключен</option>
	<option value="road">Дорога · по скорости</option>
	<option value="forest">Лес · мягкий фон</option>
	<option value="car">Автомобиль · снаружи</option>
	<option value="manual">Вручную</option>
	</select>
	<div>
	<label>Размытие <output></output><input aria-label="Размытие" type="range" min="0" max="100"></label>
	<div><label>Дистанция <output></output><input aria-label="Дистанция" type="range" min="1" max="400"></label></div>
	<small style="display:block;color:#b6c7d7;margin-top:6px"></small>
	</div>
	</section>
	<button type="button" style="width:100%;text-align:center;margin-top:12px;touch-action:none;user-select:none">Зажать для сравнения · Ё</button>`;
	document.body.append(panel);
	const [slider, grain] = panel.querySelectorAll("input"),
		[effects, palette] = panel.querySelectorAll(".grid"),
		[power, noise] = panel.querySelectorAll("output"),
		[close, resetFilm, compareFocus, compare] =
			panel.querySelectorAll("button"),
		lens = panel.querySelector("select"),
		film = panel.querySelector("section");
	for (const [id, label] of optics) lens.add(new Option(label, id));
	lens.selectedIndex = pick(optics, "lens");
	grain.value = String(numeric("grain", 100));
	slider.value = String(strength);
	close.onclick = () => button.click();
	function filmChange() {
		save("stock", stocks[stock][0]);
		save("lens", lens.value);
		save("grain", grain.value);
		refresh();
	}
	lens.onchange = grain.oninput = filmChange;
	resetFilm.onclick = () => {
		stock = 0;
		lens.selectedIndex = 0;
		grain.value = "100";
		slider.value = "80";
		save("strength", slider.value);
		filmChange();
	};
	const cards = stocks.map(([, name, colors], i) => {
		const b = document.createElement("button");
		b.type = "button";
		b.innerHTML =
			'<i style="background:linear-gradient(105deg,' +
			colors +
			')"></i>' +
			name;
		b.onclick = () => {
			stock = i;
			filmChange();
		};
		palette.append(b);
		return b;
	});
	let held = false,
		texture;
	let bypassFocus = false;
	const focusPanel = panel.querySelector("#drive-focus");
	const focusMode = focusPanel.querySelector("select");
	const [blur, meters] = focusPanel.querySelectorAll("input");
	const [blurLabel, metersLabel] = focusPanel.querySelectorAll("output");
	const settings = { compare: () => held || bypassFocus };
	focusMode.value = pref("focus", "off");
	if (!focusMode.value) focusMode.value = "off";
	blur.value = String(numeric("blur", 60));
	meters.value = String(numeric("meters", 6) * 4);
	function syncFocus() {
		settings.mode = focusMode.value === "off" ? null : focusMode.value;
		settings.amount = blur.valueAsNumber / 100;
		settings.meters = meters.valueAsNumber / 4;
		blurLabel.value = blur.value + "%";
		metersLabel.value = settings.meters + " м";
		focusPanel.querySelector("div").hidden = !settings.mode;
		meters.closest("div").hidden = settings.mode !== "manual";
		compareFocus.hidden = !settings.mode;
		focusPanel.querySelector("small").textContent =
			settings.mode === "forest"
				? "Резкая трасса, мягкие кроны и дальний план."
				: settings.mode === "car"
				? "В салоне и на капоте фокус переходит на дорогу."
				: settings.mode === "manual"
					? "Расстояние от камеры до плоскости резкости."
					: "Чем выше скорость, тем дальше точка резкости.";
		canvas.dataset.focus = focusMode.value;
	}
	syncFocus();
	focusMode.onchange =
		blur.oninput =
		meters.oninput =
			() => {
				syncFocus();
				save("focus", focusMode.value);
				save("blur", blur.value);
				save("meters", settings.meters);
			};
	compareFocus.onpointerdown = (e) => {
		compareFocus.setPointerCapture(e.pointerId);
		bypassFocus = true;
	};
	compareFocus.onlostpointercapture = () => {
		bypassFocus = false;
	};
	const size = new T.Vector2(),
		cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
	const uniforms = {
		frame: { value: null },fromScene:{value:false},clean:{value:false},
		clock: { value: 0 },
		size: { value: size },
		mode: { value: 0 },
		amount: { value: 0 },
		stock: { value: 0 },
		lens: { value: 0 },
		grainLevel: { value: 1 },
	};
	const quad = new T.Mesh(
		new T.PlaneGeometry(2, 2),
		new T.ShaderMaterial({
			uniforms,
			depthTest: false,
			depthWrite: false,
			toneMapped: false,
			vertexShader:
				"varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}",
			fragmentShader,
		}),
	);
	const entries = looks.map(([, label], i) => {
		const item = document.createElement("button");
		item.type = "button";
		item.textContent = label;
		if (!i) item.style.gridColumn = "1 / -1";
		item.onclick = () => select(i);
		effects.append(item);
		return item;
	});
	function refresh() {
		film.hidden = looks[index][0] !== "film";
		button.textContent =
			"F4  ·  " +
			(film.hidden ? looks[index][1] : "35 мм · " + stocks[stock][1]) +
			"  ▾";
		cards.forEach((b, i) => {
			b.setAttribute("aria-pressed", String(i === stock));
		});
		noise.value = grain.value + "%";
		uniforms.stock.value = stock;
		uniforms.lens.value = lens.selectedIndex;
		uniforms.grainLevel.value = grain.valueAsNumber * 0.01;
		uniforms.amount.value = slider.valueAsNumber * 0.01;
		button.setAttribute("aria-expanded", String(!panel.hidden));
		canvas.dataset.look = looks[index][0];
		power.value = slider.value + "%";
		entries.forEach((b, i) => {
			b.setAttribute("aria-pressed", String(i === index));
		});
		if (!index || slider.valueAsNumber === 0) {
			texture?.dispose();
			texture = uniforms.frame.value = null;
		}
	}
	function select(i) {
		index = (i + looks.length) % looks.length;
		save("look", looks[index][0]);
		refresh();
	}
	slider.oninput = () => {
		save("strength", slider.value);
		refresh();
	};
	button.onclick = () => {
		panel.hidden = !panel.hidden;
		button.blur();
		refresh();
	};
	compare.onpointerdown = (e) => {
		compare.setPointerCapture(e.pointerId);
		held = true;
	};
	compare.onlostpointercapture = () => {
		held = false;
	};
	window.addEventListener("blur", () => {
		bypassFocus = false;
		held = false;
	});
	window.addEventListener(
		"pointerdown",
		(e) => {
			if (!panel.hidden && !panel.contains(e.target) && e.target !== button) {
				panel.hidden = true;
				refresh();
			}
		},
		true,
	);
	window.addEventListener(
		"keydown",
		(e) => {
			if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
			if (e.code === "Escape" && !panel.hidden) {
				panel.hidden = true;
				refresh();
				e.stopImmediatePropagation();
				return;
			}
			if (
				e.code === "Backslash" &&
				!e.target.closest?.(
					"input:not([type=range]),textarea,[contenteditable]",
				)
			)
				bypassFocus = true;
			// Keep the F4 cycle independent from the film stock.
			if (e.code === "F4") {
				e.preventDefault();
				if (!e.repeat) select(index + (e.shiftKey ? -1 : 1));
			}
			if (
				e.code === "Backquote" &&
				!e.target.closest?.(
					"input:not([type=range]),textarea,[contenteditable]",
				)
			)
				held = true;
		},
		true,
	);
	window.addEventListener(
		"keyup",
		(e) => {
			if (e.code === "Backslash") bypassFocus = false;
			if (e.code === "Backquote") held = false;
		},
		true,
	);
	refresh();
	let worldTarget,fromWorld=false
 apply.world=(scene,camera)=>{
  renderer.getDrawingBufferSize(size)
  if(!size.x||!size.y)return
  if(!worldTarget)worldTarget=new T.WebGLRenderTarget(size.x,size.y,{colorSpace:T.SRGBColorSpace,generateMipmaps:false})
  else worldTarget.setSize(size.x,size.y)
  const previous=renderer.getRenderTarget()
  try{
   renderer.setRenderTarget(worldTarget)
   renderer.render(scene,camera)
   fromWorld=true
  }finally{renderer.setRenderTarget(previous)}
 }
 function apply(ms) {
  const direct=fromWorld
  fromWorld=false
  const clean=!index||held||!uniforms.amount.value
  if(!direct&&clean)return
  uniforms.clean.value=clean
  uniforms.fromScene.value=direct
  if(direct){
   uniforms.frame.value=worldTarget.texture
  }else{
		renderer.getDrawingBufferSize(size);
		if (!size.x || !size.y) return;
		if (
			!texture ||
			texture.image.width !== size.x ||
			texture.image.height !== size.y
		) {
			texture?.dispose();
			texture = new T.FramebufferTexture(size.x, size.y);
			texture.minFilter = texture.magFilter = T.LinearFilter;
			uniforms.frame.value = texture;
		}
		renderer.copyFramebufferToTexture(texture);uniforms.frame.value=texture;
 }
		uniforms.mode.value = index;

		uniforms.clock.value = ms * 0.001;
		const info = renderer.info,
			reset = info.autoReset;
		info.autoReset = false;
		try {
			renderer.render(quad, cam);
		} finally {
			info.autoReset = reset;
		}
	}
	apply.focus = drivingFocus(renderer, settings);
	focusPanel.hidden = !standalone;
	apply.driving = (yes) => {
		focusPanel.hidden = !yes;
		if (!yes) apply.focus.release();
		if (standalone) return;
		if (yes) document.body.append(button);
		else document.getElementById("quality")?.after(button);
		button.style.cssText = yes ? floating : "";
	};
	return apply;
}
