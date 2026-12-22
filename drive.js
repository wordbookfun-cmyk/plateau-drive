import { fields, weatherCar, coating, wheelMotion } from "./winter-state.js?v=6";

import * as T from "/plateau-drive/three/build/three.module.js";
import { Car, step, fleet, clamp, surface } from "./drive-physics.js?v=6";
import { contact, lotAt } from "./highway-model.js?v=6";
import { exterior } from "./drive-model.js?v=6";

const { sin, cos, abs, hypot } = Math,
	V = T.Vector3;
// Shared bounded trail buffer and a single dynamic point cloud.
function roadSpray(scene) {
	// Feather both ends of each impression. Tread blocks repeat along local X.
	const print = document.createElement("canvas");
	print.width = 128;
	print.height = 48;
	const ctx = print.getContext("2d"),
		ink = ctx.createImageData(128, 48);
	for (let y = 0; y < 48; y++)
		for (let x = 0; x < 128; x++) {
			const side = Math.abs(y - 23.5);
			const fade =
				clamp((23 - side) / 5, 0, 1) * clamp(Math.min(x, 127 - x) / 29, 0, 1);
			const groove = (x + side * 0.69) % 16 < 4 || Math.abs(side - 9) < 1.4;
			ink.data.set(
				[255, 255, 255, fade * (groove ? 69 : 174) + Math.random() * fade * 32],
				(y * 128 + x) * 4,
			);
		}
	ctx.putImageData(ink, 0, 0);
	const tracks = new T.InstancedMesh(
		new T.PlaneGeometry(0.57, 0.21).rotateX(-Math.PI / 2),
		new T.MeshBasicMaterial({
			color: 0x596675,
			map: new T.CanvasTexture(print),
			transparent: true,
			opacity: 0.4,
			depthWrite: false,
		}),
		480,
	);
	tracks.count = 0;
	tracks.frustumCulled = false;
	const n = 900,
		geo = new T.BufferGeometry(),
		pos = new T.BufferAttribute(new Float32Array(n * 3), 3),
		puff = new T.BufferAttribute(new Float32Array(n * 2), 2);
	const tint = new T.BufferAttribute(new Float32Array(n * 3), 3);
	geo.setAttribute("tint", tint);
	geo.setAttribute("position", pos);
	geo.setAttribute("puff", puff);
	const cloud = new T.Points(
		geo,
		new T.ShaderMaterial({
			transparent: true,
			depthWrite: false,
			uniforms: { light: { value: 1 } },
			vertexShader: `
 attribute vec2 puff; attribute vec3 tint; varying vec3 shade;
 varying float opacity;
 void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 shade=tint;opacity=puff.y*smoothstep(.36,.85,-p.z);
 gl_Position=projectionMatrix*p;
 gl_PointSize=clamp(770.*puff.x/max(.1,-p.z),1.,320.);
 }`,
			fragmentShader: `
 varying float opacity;
 uniform float light; varying vec3 shade;
 void main(){
 vec2 p=gl_PointCoord-.5;
 float d=length(p);
 float grain=sin(p.x*31.+cos(p.y*36.))*sin(p.y*26.+p.x*11.);
 gl_FragColor=vec4(shade*light,opacity*(1.-smoothstep(.04,.5,d+grain*.045)));
 }`,
		}),
	);
	cloud.frustumCulled = false;
	scene.add(tracks, cloud);
	const vel = Array.from({ length: n }, () => new T.Vector3()),
		life = new Float32Array(n),
		mark = new T.Object3D();
	let i = 0,
		next = 0,
		last = -1;
	const previousPrint = new WeakMap();
	return (b, h, night, peers = []) => {
		cloud.material.uniforms.light.value = 1 - night * 0.71;
		puff.needsUpdate = true;
		for (let j = 0; j < n; j++) {
			life[j] -= h;
			if (life[j] <= 0) {
				puff.setXY(j, 0, 0);
				pos.setXYZ(j, 0, -999, 0);
				continue;
			}
			const v = vel[j];
			const mist = puff.getX(j) > 0.11;
			puff.setXY(
				j,
				puff.getX(j) + (mist ? h * 0.58 : 0),
				Math.min(mist ? 0.14 : 0.8, life[j] * (mist ? 0.24 : 2)),
			);
			v.y -= h * (mist ? 2.7 : 9.8);
			pos.setXYZ(
				j,
				pos.getX(j) + h * v.x,
				pos.getY(j) + h * v.y,
				pos.getZ(j) + h * v.z,
			);
		}
		pos.needsUpdate = true;
		if (b) emit(b, 1);
		for (const peer of peers)
			emit(peer.car, peer.distance < 20 ? 1 : peer.distance < 50 ? 0.43 : 0.13);
		function emit(b, lod) {
			const C = cos(b.a),
				S = sin(b.a),
				write = !b.remote && abs(last - b.odo) > 0.37;
			for (const q of b.wheels) {
				if (!q.t || !q.load) continue;
				const m = coating(q.t),
					motion = wheelMotion(b, q);
				const dislodge =
					b.tank.winter.archSnow > 0.15 && (abs(b.dy) > 0.35 || abs(b.az) > 4);
				if (!m.spray && !dislodge) continue;
				const x = b.x + C * q.x - S * q.z,
					z = b.z + S * q.x + C * q.z,
					y = q.t.height + 0.036;
				if (write && !q.front && q.t.depth > 0.014) {
					const prev = previousPrint.get(q);
					const gap = prev ? Math.hypot(prev.x - x, prev.z - z) : 0;
					const steps = gap > 6 ? 1 : Math.max(1, Math.round(gap / 0.42));
					for (let k = 1; k <= steps; k++) {
						mark.position.set(x, y, z);
						if (prev) mark.position.lerp(prev, 1 - k / steps);
						mark.rotation.set(-b.roll, -b.a, b.pitch, "YZX");
						mark.updateMatrix();
						tracks.setMatrixAt(next, mark.matrix);
						tracks.instanceMatrix.needsUpdate = true;
						next = (next + 1) % 480;
						tracks.count = Math.min(480, tracks.count + 1);
					}
					previousPrint.set(q, mark.position.clone());
				}
				const power = clamp(motion.energy / 18, 0, 1);
				const rate = power * m.spray * (q.front ? 165 : 390);
				const count = Math.floor(
					h * lod * (rate + (dislodge ? 9 : 0)) + Math.random(),
				);
				if (count) tint.needsUpdate = true;
				for (let j = 0; j < count; j++) {
					const lump = dislodge && j === 0;
					const mist = !lump && Math.random() < 0.1 + 0.24 * m.snow;
					const side = Math.sign(q.z),
						dir = Math.sign(motion.long || q.omega || 1);
					const lateral =
						side * (0.26 + Math.random() * 1.8) * power - motion.side * 0.24;
					const forward =
						b.u * (0.14 + Math.random() * 0.31) -
						dir * (0.4 + Math.random() * 3.7) * power;
					const offset = dir * 0.26 + Math.random() * h * b.u;
					pos.setXYZ(
						i,
						x - C * offset - S * side * 0.1,
						y + (lump ? 0.36 : 0.066),
						z - S * offset + C * side * 0.1,
					);
					const water = m.water > 0.6 && m.dirt < 0.2;
					const size = lump
						? 0.061
						: mist
							? 0.12 + Math.random() * 0.22
							: 0.009 + Math.random() * (0.012 + 0.057 * m.snow);
					const mud = lump ? 0.38 : m.dirt * (0.45 + Math.random() * 0.5);
					tint.setXYZ(
						i,
						(water ? 0.62 : 0.91) - mud * 0.48,
						(water ? 0.68 : 0.95) - mud * 0.63,
						(water ? 0.74 : 1) - mud * 0.77,
					);
					puff.setXY(i, size, mist ? 0.08 : water ? 0.33 : 0.79);
					life[i] = mist ? 0.45 + power * 0.48 : 0.24 + Math.random() * 0.35;
					vel[i].set(
						C * forward - S * lateral,
						lump
							? 0.12
							: mist
								? 0.54 + power * 0.79
								: 0.65 + power * Math.random() * 2.8,
						S * forward + C * lateral,
					);
					i = (i + 1) % n;
				}
			}
			if (write) last = b.odo;
		}
	};
}

// BMW 335i N55 exhaust by 때먕TV, CC BY 3.0, processed for the E34.
// Source, attribution and modifications in assets/vehicles/bmw-e34/audio/credits.md.
function inlineSix(ctx, noise) {
	const mix = ctx.createGain(),
		body = ctx.createBiquadFilter(),
		cabin = ctx.createBiquadFilter();
	const banks = [],
		anchors = [900, 1560, 2520, 3660, 4920, 6420];
	body.type = "peaking";
	body.frequency.value = 168;
	body.Q.value = 0.87;
	cabin.Q.value = -2;
	mix.gain.value = 0;
	mix.connect(body).connect(cabin).connect(ctx.destination);
	const breath = ctx.createBiquadFilter(),
		air = ctx.createGain();
	breath.type = "bandpass";
	breath.Q.value = 0.87;
	air.gain.value = 0;
	noise.connect(breath).connect(air).connect(mix);
	let started = false,
		failed = false;
	async function prepare() {
		try {
			const res = await fetch("/plateau-drive/bmw-six.wav");
			if (!res.ok) throw Error(String(res.status));
			const data = await ctx.decodeAudioData(await res.arrayBuffer());
			if (Math.abs(data.duration - 24) > 0.01)
				throw Error("Unexpected engine bank");
			const when = ctx.currentTime + 0.045;
			for (let i = 0; i < 12; i++) {
				const source = ctx.createBufferSource(),
					level = ctx.createGain();
				const len = ctx.sampleRate * 2;
				source.buffer = ctx.createBuffer(1, len, ctx.sampleRate);
				source.buffer.copyToChannel(
					data.getChannelData(0).subarray(i * len, (i + 1) * len),
					0,
				);
				source.loop = true;
				level.gain.value = 0;
				source.connect(level).connect(mix);
				source.start(when);
				banks.push({ source, level });
			}
		} catch (e) {
			failed = true;
			console.warn("BMW engine audio", e);
		}
	}
	return (b, inside) => {
		const now = ctx.currentTime;
		if (!b) {
			mix.gain.setTargetAtTime(0, now, 0.022);
			return false;
		}
		if (!started) {
			started = true;
			prepare();
		}
		if (failed) return false;
		const rpm = Math.max(500, b.rpm),
			rev = clamp(rpm / 6600, 0, 1);
		const load = b.shift ? 0 : b.gas;
		let i = 0;
		while (i < anchors.length - 2 && rpm > anchors[i + 1]) i++;
		const blend = clamp(
			(rpm - anchors[i]) / (anchors[i + 1] - anchors[i]),
			0,
			1,
		);
		for (let j = 0; j < banks.length; j++) {
			const { source, level } = banks[j],
				k = j % 6;
			const weight =
				k === i
					? cos(blend * Math.PI * 0.5)
					: k === i + 1
						? sin(blend * Math.PI * 0.5)
						: 0;
			const force =
				j < 6 ? (1 - load) * (0.12 + 0.105 * rev) : load * (0.19 + 0.24 * rev);
			source.playbackRate.setTargetAtTime(rpm / anchors[k], now, 0.018);
			level.gain.setTargetAtTime(weight * force, now, 0.027);
		}
		const cut = b.cutTime > 0;
		mix.gain.setTargetAtTime(
			b.on ? (inside ? 0.78 : 1) * (cut ? 0.16 : 1) : 0,
			now,
			cut ? 0.004 : 0.012,
		);
		body.gain.setTargetAtTime(inside ? 2.2 : 0, now, 0.04);
		cabin.frequency.setTargetAtTime(
			inside ? 660 + rev * 940 + load * 520 : 5600,
			now,
			0.033,
		);
		breath.frequency.setTargetAtTime(420 + rev * 1700, now, 0.028);
		air.gain.setTargetAtTime(0.009 + load * 0.076 * rev, now, 0.03);
		return true;
	};
}
function sound() {
	const ctx = (window.ride.audio??new AudioContext()),
		filter = ctx.createBiquadFilter();
	filter.connect(ctx.destination);
	function tone(type, dest) {
		const osc = ctx.createOscillator(),
			gain = ctx.createGain();
		osc.type = type;
		osc.connect(gain);
		gain.connect(dest);
		gain.gain.value = 0;
		osc.start();
		return (f, v) => {
			osc.frequency.setTargetAtTime(f, ctx.currentTime, 0.035);
			gain.gain.setTargetAtTime(v, ctx.currentTime, 0.04);
		};
	}
	const low = tone("sawtooth", filter),
		high = tone("triangle", filter),
		horn = tone("square", ctx.destination);
	const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate),
		samples = noise.getChannelData(0);
	for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
	const src = ctx.createBufferSource(),
		gain = ctx.createGain(),
		wind = ctx.createBiquadFilter();
	src.buffer = noise;
	src.loop = true;
	src.connect(wind);
	wind.connect(gain);
	gain.gain.value = 0;
	gain.connect(ctx.destination);
	src.start();
	const crunch = ctx.createBiquadFilter(),
		pan = ctx.createStereoPanner(),
		volume = ctx.createGain();
	crunch.type = "bandpass";
	crunch.Q.value = 0.72;
	volume.gain.value = 0;
	src.connect(crunch).connect(volume).connect(pan).connect(ctx.destination);
	const six = inlineSix(ctx, src);
	const play = (b, h, inside) => {
		let left = 0,
			right = 0;
		if (b)
			for (const q of b.wheels) {
				const pressure = q.load
					? Math.min(1, (q.t?.depth ?? 0) * (abs(b.u) + abs(q.slip) * 4))
					: 0;
				if (q.z < 0) left += pressure;
				else right += pressure;
			}
		const snow = Math.min(1, (left + right) * 0.56);
		pan.pan.setTargetAtTime(
			clamp((right - left) * 0.4, -0.8, 0.8),
			ctx.currentTime,
			0.05,
		);
		crunch.frequency.setTargetAtTime(
			(inside ? 520 : 1040) + snow * 490 + Math.random() * 260,
			ctx.currentTime,
			0.025,
		);
		volume.gain.setTargetAtTime(
			snow * (inside ? 0.17 : 0.26) * (0.6 + Math.random() * 0.55),
			ctx.currentTime,
			0.038,
		);
		wind.frequency.value = snow ? 1900 : 900;
		gain.gain.setTargetAtTime(
			b
				? Math.min(
						0.12,
						abs(b.u) * 0.002 +
							(snow ? 0.018 : 0) +
							Math.min(0.04, abs(b.v) * 0.01),
					) * (inside ? 0.44 : 1)
				: 0,
			ctx.currentTime,
			0.1,
		);
		filter.frequency.value = inside ? 225 : 600;
		const custom = six(b?.c.id === "bmw-e34" ? b : null, inside);
		const hz = b?.on && !custom ? (b.rpm * (b.c.torque > 200 ? 3 : 2)) / 60 : 0;
		low(hz, hz ? (0.036 + b.gas * 0.042) * (1 - b.tank.miss * 0.7) : 0);
		high(hz * 2.03, hz ? 0.02 : 0);
		horn(413, h ? 0.031 : 0);
	};
	play.shift = (inside, engaged) => {
		const t = ctx.currentTime,
			click = ctx.createBufferSource(),
			eq = ctx.createBiquadFilter(),
			env = ctx.createGain();
		click.buffer = noise;
		eq.type = "bandpass";
		eq.frequency.value = engaged ? 620 : 1320;
		const vol = (inside ? 0.27 : 0.065) * (engaged ? 1 : 0.61);
		env.gain.setValueAtTime(vol, t);
		env.gain.exponentialRampToValueAtTime(0.0001, t + 0.115);
		click.connect(eq).connect(env).connect(ctx.destination);
		click.start(t, engaged ? 0.22 : 0, 0.12);
		const thud = ctx.createOscillator(),
			body = ctx.createGain();
		thud.frequency.setValueAtTime(engaged ? 170 : 240, t);
		thud.frequency.exponentialRampToValueAtTime(76, t + 0.07);
		body.gain.setValueAtTime(vol * 0.31, t);
		body.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
		thud.connect(body).connect(ctx.destination);
		thud.start(t);
		thud.stop(t + 0.09);
	};
	play.wipe = (back, rate) => {
		const t = ctx.currentTime,
			d = 0.5 / rate,
			source = ctx.createBufferSource(),
			rubber = ctx.createBiquadFilter(),
			env = ctx.createGain();
		source.buffer = noise;
		rubber.type = "bandpass";
		rubber.Q.value = 1.7;
		rubber.frequency.setValueAtTime(back ? 350 : 240, t);
		rubber.frequency.exponentialRampToValueAtTime(
			back ? 610 : 780,
			t + d * 0.48,
		);
		rubber.frequency.exponentialRampToValueAtTime(230, t + d);
		env.gain.setValueAtTime(0.018, t);
		env.gain.linearRampToValueAtTime(0.083, t + d * 0.32);
		env.gain.linearRampToValueAtTime(0.028, t + d * 0.85);
		env.gain.linearRampToValueAtTime(0.14, t + d * 0.94);
		env.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.035);
		source.connect(rubber).connect(env).connect(ctx.destination);
		source.start(t, Math.random() * 0.22, d + 0.04);
	};
	play.resume = () => ctx.resume();
	return play;
}
export function garage(scene, camera, renderer, map, host) {
	const spray = roadSpray(scene);
	// Smooth passing showers with breaks. Speed changes encounters, not the weather.
	let clock = Math.random() * 120,
		intensity = 0,
		sheltered = false;
	const notice = document.createElement("div");
	notice.style.cssText =
		"position:fixed;bottom:16%;left:50%;transform:translateX(-50%);background:#101820ce;color:white;padding:7px 14px;border-radius:9px;font:14px system-ui;pointer-events:none;z-index:40";
	notice.hidden = true;
	document.body.append(notice);
	let dismiss;
	let lens,
		dragging = false,
		night = 0,
		snow = 1;
	const tip = document.getElementById("tip");
	function cleanView() {
		if (!cockpit?.head) return;
		if (camera.view?.enabled) camera.clearViewOffset();
		cockpit.box.hidden = true;
		if (tip) tip.hidden = false;
	}
	const canvas = renderer.domElement,
		keys = new Set(),
		cache = new Map();
	let b,
		model,
		cockpit,
		active = false,
		loading = false,
		cam = 0,
		look = 0,
		tilt = 0,
		delay = 0,
		acc = 0,
		mode = 1,
		signal = 0,
		audio,
		hud = true,
		assist = true,
		fov = 66,
		eye = 0,
		shake = true,
		follow = 0;
	const hudBox = document.createElement("div");
	hudBox.style.cssText =
		"position:fixed;bottom:72px;left:18px;z-index:90;pointer-events:none;color:#fff;background:#09121cd9;border:1px solid #ffffff30;border-radius:13px;padding:11px 17px;font:13px/1.6 system-ui;font-variant-numeric:tabular-nums;box-shadow:0 5px 30px #0003";
	const menu = document.createElement("div");
	menu.classList.add("drive-menu");
	menu.style.cssText =
		"position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:100;background:#101923ee;padding:9px;white-space:nowrap;border-radius:12px;font:13px system-ui;color:white";
	hudBox.className="legacy";document.body.append(hudBox, menu);
	menu.hidden = hudBox.hidden = true;
	const el = (tag, title) => {
		const a = document.createElement(tag);
		a.textContent = title;
		a.style.cssText =
			"color:white;background:#243447;border:1px solid #496074;border-radius:6px;padding:7px;margin:2px;cursor:pointer";
		menu.append(a);
		return a;
	};
	const select = el("select", "");
	for (const c of fleet) select.add(new Option(c.name + " · " + c.drive, c.id));
	const place = el("select", "");
	for (const [name, n] of [
		["Роза Хутор", 400],
		["Подъём", 820],
		["Серпантин", 5350],
		["Спуск", 8320],
		["К АЗС · Долина", 795],
		["К АЗС · Горы", 4800],
		["К АЗС · Плато", 8240],
		["Роза Плато · въезд", 8188],
	])
		place.add(new Option(name, n));
	const launch = el("button", "За руль"),
		park = el("button", "Рядом"),
		help = el("button", "?"),
		exit = el("button", "×");
	const guide = el("article", "");
	guide.style.cssText +=
		";position:absolute;top:52px;left:0;line-height:1.9;white-space:normal;padding:16px;background:#0c151ff5";
	guide.hidden = true;
	help.onclick = () => {
		guide.hidden = !guide.hidden;
	};
	const shiftHint = document.createElement("div");
	shiftHint.style.cssText =
		"position:fixed;bottom:11%;left:50%;transform:translateX(-50%);z-index:95;background:#101923e6;color:white;padding:8px 14px;border-radius:9px;font:14px system-ui;pointer-events:none";
	shiftHint.hidden = true;
	document.body.append(shiftHint);
	let hintTimer,
		pending = 0,
		reverseHold = 0,
		shortcut = false,
		stoppedOnBrake = false;
	function hint(text) {
		shiftHint.textContent = text;
		shiftHint.hidden = false;
		clearTimeout(hintTimer);
		hintTimer = setTimeout(() => {
			shiftHint.hidden = true;
		}, 2200);
	}
	function resetSelector() {
		pending = reverseHold = 0;
		shortcut = stoppedOnBrake = false;
		shiftHint.hidden = true;
		clearTimeout(hintTimer);
	}
	function selectDirection(dir) {
		resetSelector();
		if (b.u * dir < -0.55 || abs(b.v) > 0.55 || abs(b.u) > 3) {
			// Hold R/B, or tap during braking. Never engage across a moving drivetrain.
			pending = dir;
			hint(
				dir < 0
					? "Для R затормозите до остановки · S"
					: "Для движения вперёд затормозите · S",
			);
			return;
		}
		b.change(dir);
		hint(
			dir < 0 ? "R · газ W или удерживайте R · вперёд B" : "1 · вперёд · газ W",
		);
	}
	const instructions =
		"WASD · газ, руль, тормоз　 Space · ручник　 F · вход / выход　 I · зажигание　 R · задняя, газ W или удерживайте R　 N / B · нейтраль / вперёд　 На автомате после остановки ещё раз S · назад, W · вперёд　 M · ручная КПП　 Shift / Ctrl · передачи　 C · камера　 V · назад　 мышь с зажатой кнопкой · обзор　 [ ] · высота　 − / + · угол обзора　 J · качание　 L · свет　 Q / E / X · поворотники и аварийка　 H · сигнал　 T · электроника W212　 U · приборы　 Backspace · вернуть на дорогу　 Esc · выйти из режима";
	function show() {
		menu.hidden = false;
	}
	function stop() {
		if (b) fuel.save();
		resetSelector();
		cleanView();
		notice.hidden = true;
		delete canvas.dataset.drive;
		active = false;
		keys.clear();
		audio?.();
		if (cockpit) cockpit.root.visible = false;
		if (model && b) {
			model.update(b, 0, 0, 0, false);
			b.u = b.v = b.w = 0;
			for (const q of b.wheels) q.omega = 0;
		}
		camera.up.set(0, 1, 0);
		host.seated(false);
		hudBox.hidden = true;
	}
	function close() {
		if (loading) return;
		stop();
		menu.hidden = guide.hidden = true;
		host.close();
	}
	exit.onclick = close;
	let parkedSlot;
	function releaseSlot() {
		if (parkedSlot) map.route?.district?.lots.release(parkedSlot.id, "local");
		parkedSlot = null;
	}
	function enter() {
		releaseSlot();
		hud = true;
		show();
		if (!b || !host.player()) return;
		active = true;
		if (cockpit.head) {
			hud = false;
			cockpit.head.reset();
			delay = 0;
			dragging = false;
		}
		b.gas = b.steer = b.steerRate = 0;
		for (const q of b.wheels) q.omega = 0;
		cam = 1; window.ride.restoreCar(b); if(window.ride.snapshot)mode=window.ride.snapshot.lights;
		hud=false;
		follow = b.a;
		look = tilt = acc = 0;
		keys.clear();
		host.seated(true);
		audio ??= sound();
		audio.resume?.();
		if (cockpit.head && b.manual)
			hint("МКПП · Shift ↑   Ctrl ↓   ·   M автомат");
	}
	function leave() {
		if (hypot(b.u, b.v) > 0.6) return;
		for (const side of [-1, 1])
			for (const offset of [0, -1, 1]) {
				const x = b.x - side * 1.51 * sin(b.a) + offset * cos(b.a),
					z = b.z + side * 1.51 * cos(b.a) + offset * sin(b.a);
				if (!free(x, z, 0.32, b.y)) continue;
				stop();
				const lots = map.route?.district?.lots;
				const slot = lots?.find(b.x, b.z);
				if (
					slot &&
					Math.abs(Math.sin(b.a - slot.a)) < 0.32 &&
					lots.occupy(slot.id, "local")
				) {
					parkedSlot = slot;
					b.on = b.ignition = false;
				}
				host.player().set(x, surface(x, b.y, z).height, z);
				host.face(Math.atan2(b.x - x, b.z - z));
				return;
			}
	}
	const free = (x, z, r, y = b.y) => {
		const t = contact(x, y, z, r);
		return t ? !t.blocked : y < 0.35 && map.walkFree(x, z, r, false, y);
	};
	async function startCar(sit = true) {
		if (fuel.busy || loading) return;
		loading = true;
		lastPanel = lastDashboard = "";
		show();
		hudBox.hidden = false;
		hudBox.textContent = "Загружаю автомобиль…";
		const c = fleet[select.selectedIndex];
		try {
			if (!cache.has(c)) {
				const vehicle = await exterior(c);
				const { lensPass } = await import("./e34-view.js?v=6");
				lens ??= lensPass();
				if (c.id === "bmw-e34") {
					const { e34 } = await import("./e34.js?v=6");

					cache.set(c, [vehicle, e34(vehicle.shell)]);
				} else {
					const { cockpitFor } = await import("./cockpit.js?v=6");
					cache.set(c, [vehicle, await cockpitFor(c, vehicle.shell)]);
				}
			}
			if (model) {
				stop();
				scene.remove(model.root);
				if (b.c !== c && cockpit.dispose) {
					cockpit.dispose(model.root);
					cache.delete(b.c);
				}
			}
			[model, cockpit] = cache.get(c);
			// Fill depth with the dashboard and seats first. Hidden distant
			// terrain and building pixels can then fail depth before shading.
			cockpit.root.traverse((part) => {
				if (
					part.isMesh &&
					part.material?.depthWrite &&
					!part.material.transparent &&
					!part.renderOrder
				)
					part.renderOrder = -8;
			});
			model.root.add(cockpit.root);
			scene.add(model.root);
			releaseSlot();
			b = new Car(c, Number(place.value));
			fuel.attach(b);
			map.works?.register(
				() => b,
				() => active,
			);
			b.manual =
				c.id === "bmw-e34" && localStorage.getItem("drive.e34.manual") === "1";
			cockpit.reset?.(b);
			if (place.selectedIndex === 3) b.a += Math.PI;
			host.begin();
			host.player().set(b.x + sin(b.a) * 1.55, b.y, b.z - cos(b.a) * 1.55);
			if (sit) enter();
			else leave();
			const meta = await (await fetch("/plateau-drive/" + c.id + ".json")).json();
			guide.textContent =
				instructions +
				"　G · у колонки пешком / доставка при пустом баке" +
				(cockpit.head
					? "　K · настройки посадки　P · дворники　O · авто/выкл　U · интерфейс" +
						(cockpit.profile
							? "　Z · один взмах　0 · сброс пробега　" +
								(cockpit.profile.auto ? "стоянка · Home" : "")
							: "")
					: "") +
				"　 •　" +
				meta.title +
				" — " +
				meta.author +
				" · масштаб, материалы и разделение колёс · ";
			for (const [title, link] of [
				["Sketchfab", meta.source],
				[
					" · Каток Road Roller — Lassi Kaukonen (масштаб, ориентация, снег)",
					"https://sketchfab.com/3d-models/road-roller-02c2ffa7c88f40fca1718e568adebda6",
				],
				[
					" · Hyundai Excavator — Lassi Kaukonen (отделение основания, масштаб, снег)",
					"https://sketchfab.com/3d-models/hyundai-excavator-a805e66f565a412682ac8ce45ab9ac3e",
				],
				[
					" · Barrier & Traffic Cone Pack — Sabri Ayeş (выбор объектов, масштаб)",
					"https://sketchfab.com/3d-models/barrier-traffic-cone-pack-23c4dfca76a24bf0b21894847867af2a",
				],
				[
					" · ВАЗ-2105 — cherep.nikita2156 (масштаб, материалы, снег и освещение)",
					"https://sketchfab.com/3d-models/vaz-2105-3d-model-ba4382d8e258434a942333fa91fff7d2",
				],
				[" · CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"],
				["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"],
				...(c.id === "bmw-e34"
					? [
							[
								" · Звук BMW 335i — 때먕TV (обработка)",
								"https://commons.wikimedia.org/wiki/File:BMW_335i_-_engine_and_exhaust_sound_(YouTube_dsUE2KJEpqQ).opus",
							],
							["CC BY 3.0", "https://creativecommons.org/licenses/by/3.0/"],
						]
					: []),
			]) {
				const a = document.createElement("a");
				a.href = link;
				a.target = "_blank";
				a.textContent = title + " ";
				a.style.color = "#9df2cf";
				guide.append(a);
			}
		} catch (e) {
			throw e;
			hudBox.hidden = false;
			hudBox.textContent = "Ошибка загрузки · " + e.message;
		} finally {
			loading = false;
		}
	}
	launch.onclick = () => startCar();
	park.onclick = () => startCar(false);
	const fuel={busy:false,save(){},attach(){},key(){return false},pause(){},tick(){if(b.fuel<5)b.tank.contents["AI"+b.tank.p.recommended]=b.tank.p.capacity*.72}};
	const near = () => b && host.player()?.distanceTo(model.root.position) < 3.35;
	function key(e) {
		if (e.type === "keyup") keys.delete(e.code);
		if (
			e.target?.matches?.("input,textarea,[contenteditable=true]") ||
			document.querySelector("dialog[open]") ||
			loading
		)
			return;
		if (fuel.key(e, active)) {
			keys.clear();
			e.preventDefault();
			e.stopImmediatePropagation();
			return;
		}
		const k = e.code; if(["KeyF","Escape","KeyG","KeyU","KeyK"].includes(k)||window.ride.paused)return;
		if (map.route?.district?.lift.riding) return;
		if (!active && !(k === "KeyF" && near())) return;
		if (e.altKey || e.metaKey) return;
		e.preventDefault();
		e.stopImmediatePropagation();
		if (e.type === "keyup") {
			keys.delete(k);
			return;
		}
		keys.add(k);
		if (e.repeat) return;
		audio?.resume?.();
		if (fuel.busy) {
			keys.clear();
			return;
		}
		if (k === "KeyF") {
			if (active) leave();
			else enter();
			return;
		}
		if (k === "Escape") {
			close();
			return;
		}
		if (k === "KeyC") {
			cam = (cam + 1) % 5;
			look = tilt = 0;
		}
		if (k === "KeyI") {
			b.ignition = !b.on;
			b.on = b.ignition && b.fuel > 0;
			if (b.ignition && !b.on) hint("Бак пуст · G — доставка 5 л");
		}
		if (cockpit.profile) {
			if (k === "KeyZ") cockpit.glass.once();
			if (k === "Digit0") cockpit.trip(b);
			if (k === "Home" && cockpit.profile.auto && hypot(b.u, b.v) < 0.25) {
				resetSelector();
				b.change(0);
				b.park = true;
			}
			if (["KeyR", "KeyN", "KeyB"].includes(k)) b.park = false;
		}
		if (k === "KeyL") mode = (mode + 1) % 3;
		if (k === "KeyM" || k === "KeyN" || k === "Backspace") resetSelector();
		if (k === "KeyM") {
			b.manual = !b.manual;
			if (b.c.id === "bmw-e34")
				localStorage.setItem("drive.e34.manual", b.manual ? "1" : "0");
			hint(
				b.manual ? "МКПП · Shift ↑   Ctrl ↓" : "Автопереключение · M вручную",
			);
		}
		if (k === "KeyN") b.change(0);
		if (k === "KeyR") selectDirection(-1);
		if (k === "KeyB") selectDirection(1);
		if (k === "KeyW") stoppedOnBrake = false;
		// A continuously held brake never engages reverse. The shortcut only
		// applies to a fresh S press after braking to rest in automatic drive.
		if (
			k === "KeyS" &&
			stoppedOnBrake &&
			!b.manual &&
			b.gear > 0 &&
			!pending &&
			!keys.has("KeyW") &&
			hypot(b.u, b.v) < 0.55
		) {
			resetSelector();
			shortcut = true;
			b.change(-1);
			hint("R · S назад · W тормоз, затем вперёд");
		}
		if (!b.park && b.manual && k.startsWith("Shift")) b.change(b.gear + 1);
		if (!b.park && b.manual && k.startsWith("Control")) b.change(b.gear - 1);
		if (k === "KeyU") {
			hud = !hud;
			if (!hud && cockpit.head) cockpit.box.hidden = true;
		}
		if (cockpit.head) {
			if (k === "KeyK" && !cam) cockpit.box.hidden = !cockpit.box.hidden;
			if (k === "KeyP" || k === "KeyO") {
				cockpit.toggle(k === "KeyO");
				notice.textContent = "Дворники · " + cockpit.glass.state;
				notice.hidden = false;
				clearTimeout(dismiss);
				dismiss = setTimeout(() => (notice.hidden = true), 1500);
			}
			const cfg = cockpit.cfg;
			if (k.startsWith("Bracket"))
				cfg.ey = clamp(
					cfg.ey + (k === "BracketLeft" ? -0.01 : 0.01),
					-0.055,
					0.06,
				);
			if (k === "Minus" || k === "Equal")
				cfg.lens = clamp(cfg.lens + (k === "Minus" ? 1 : -1), 13, 38);
			cockpit.refresh();
		}
		if (k === "KeyJ") shake = !shake;
		if (k === "KeyT") assist = !assist;
		if (!cockpit.head && (k === "BracketLeft" || k === "BracketRight"))
			eye = clamp(eye + (k === "BracketLeft" ? -0.025 : 0.025), -0.12, 0.12);
		if (!cockpit.head && (k === "Minus" || k === "Equal"))
			fov = clamp(fov + (k === "Minus" ? -2 : 2), 48, 88);
		const s = { KeyQ: -1, KeyE: 1, KeyX: 2 }[k];
		if (s) signal = signal === s ? 0 : s;
		if (k === "Backspace") {
			const fresh = new Car(b.c, clamp(b.s, 6, 8350));
			if (cos(b.a - fresh.a) < 0) fresh.a += Math.PI;
			b = Object.assign(fresh, {
				odo: b.odo,
				tank: b.tank,
				on: b.on,
				ignition: b.ignition,
				manual: b.manual,
			});
			follow = b.a;
		}
	}
	for (const t of ["keydown", "keyup"]) window.addEventListener(t, key, true);
	window.addEventListener("blur", () => {
		keys.clear();
		pending = reverseHold = 0;
		stoppedOnBrake = false;
		audio?.();
	});
	canvas.addEventListener("pointerdown", () => {
		dragging = true;
	});
	window.addEventListener("pointerup", () => {
		dragging = false;
	});
	window.addEventListener("blur", () => {
		dragging = false;
	});
	canvas.addEventListener(
		"pointermove",
		(e) => {
			if (!active || (!e.buttons && document.pointerLockElement !== canvas))
				return;
			look = clamp(
				look + e.movementX * 0.004,
				-(cam ? 3.14 : cockpit.profile ? 1.54 : cockpit.head ? 0.95 : 1.44),
				cam ? 3.14 : cockpit.profile ? 1.68 : cockpit.head ? 1.07 : 1.44,
			);
			tilt = clamp(
				tilt - e.movementY * 0.003,
				cockpit.profile ? -1.32 : -0.57,
				0.32,
			);
			delay = 0.9;
		},
		true,
	);
	canvas.addEventListener("contextmenu", (e) => {
		if (active) e.preventDefault();
	});
	const down = (k) => Number(keys.has(k));
	let lastDashboard = "",
		lastPanel = "";
	let glassDt=0;function tick(dt, time) {
		if (!b) return;
		if (!host.player()) {
			fuel.pause();
			return;
		}
		if (!active && b.on) {
			acc += Math.min(0.2, dt);
			while (acc >= step) {
				b.gas = 0;
				b.rpm = 820 + b.tank.prepare(b, step);
				b.tank.step(b, step, 0);
				acc -= step;
			}
		}
		fuel.tick(dt, active);
		if (!active) {
			if (!loading) {
				hudBox.style.bottom = "115px";
				hudBox.hidden = !near();
				const prompt =
					"F　Сесть · " +
					b.c.name +
					(parkedSlot ? "   •   " + parkedSlot.id : "");
				if (lastPanel !== prompt || lastDashboard) hudBox.textContent = prompt;
				lastPanel = prompt;
				lastDashboard = "";
			}
		} else {
			const pad = navigator.getGamepads?.()[0],
				axis = pad?.axes[0] ?? 0;
			const input = {
				turn: abs(axis) > 0.1 ? axis : down("KeyD") - down("KeyA"),
				gas: 0,
				brake: 0,
				hand: down("Space"),
				assist,
			};
			acc += Math.min(dt, 0.2);
			while (acc >= step) {
				const w = !fuel.busy && down("KeyW"),
					s = down("KeyS"),
					r = down("KeyR");
				const slow = hypot(b.u, b.v) < 0.55;
				if (pending) {
					if (!s && !down("Space") && !down(pending < 0 ? "KeyR" : "KeyB"))
						pending = 0;
					else if (slow) selectDirection(pending);
				}
				if (!b.manual && b.gear > 0 && s && !w && hypot(b.u, b.v) < 0.12)
					stoppedOnBrake = true;
				if (shortcut && w && !s && slow) {
					resetSelector();
					b.change(1);
					hint("D · вперёд");
				}
				reverseHold = r && b.gear < 0 && !s ? reverseHold + step : 0;
				input.brake = Math.max(shortcut ? w : s, pad?.buttons[6]?.value ?? 0);
				input.gas =
					input.brake > 0
						? 0
						: Math.max(
								shortcut ? s : w,
								reverseHold > 0.35 ? 0.65 : 0,
								pad?.buttons[7]?.value ?? 0,
							);
				if (fuel.busy || b.park) {
					input.brake = 1;
					input.gas = 0;
					input.hand = true;
				}
				if (cockpit.profile) {
					const target = abs(axis) > 0.1 ? axis : down("KeyD") - down("KeyA");
					const returning = !target || target * b.steer < 0;
					const rate = cockpit.profile.rack * (returning ? 1.49 : 1);
					const multiplier = (1 + 0.006 * b.u * b.u) / 0.58;
					const delta = target / multiplier - b.steer;
					const desired = clamp(delta * 14, -rate, rate);
					b.steerRate += clamp(desired - b.steerRate, -step * 7, step * 7);
					input.turn = clamp(
						(b.steer + step * b.steerRate) * multiplier,
						-1,
						1,
					);
				}
				const before = b.shift;
				b.tick(input, free);
				if (!cockpit.profile?.auto)
					for (const mark of cockpit.profile
						? [0.213, 0.066]
						: [0.315, 0.157]) {
						if (before > mark && b.shift <= mark)
							audio?.shift(cam === 0, mark < 0.2);
					}
				cockpit.step?.(b, step, shake);
				acc -= step;
			}
			audio?.(b, down("KeyH"), cam === 0);
			hudBox.style.bottom = "24px";
			menu.hidden = !hud;
			if (tip && cockpit.head) tip.hidden = !hud;
			hudBox.hidden = !hud;
			const gear = b.park
				? "P"
				: b.gear < 0
					? "R"
					: b.gear === 0
						? "N"
						: (b.manual ? "M" : "D") + b.gear;
			if (hud) {
				const dashboard =
					'<strong style="font-size:27px">' +
					Math.round(hypot(b.u, b.v) * 3.6) +
					'</strong> км/ч　 <b style="color:#adeada;font-size:20px">' +
					gear +
					"</b>　 " +
					(b.on ? Math.round(b.rpm / 10) * 10 + " об/мин" : "I · запуск") +
					"　 " +
					["○", "◉", "☀"][mode] +
					" " +
					(signal === 2 ? "◀ ▶" : signal === 1 ? "▶" : signal ? "◀" : "") +
					"<br>" +
					b.c.name +
					(b.y > 290 && map.route.district.region(b.x, b.z)
						? "  ·  " + map.route.district.describe(b.x, b.z)
						: "") +
					"　" +
					(b.odo / 1000).toFixed(2) +
					" км　" +
					b.fuel.toFixed(1) +
					" л　" +
					(b.wheels[0].t?.type ?? "") +
					(b.abs ? " ABS" : "") +
					(b.tc ? " TC" : "") +
					(input.hand ? " • РУЧНИК" : "") +
					"<br><small>F2 · карта Плато　 WASD · ехать　 C · камера　 F · выйти　 ? · помощь</small>";
				if (lastDashboard !== dashboard) hudBox.innerHTML = dashboard;
				lastDashboard = dashboard;
			}
		}
		spray(active ? b : null, dt, night);
		clock += dt;
		const front =
			0.47 +
			0.43 * sin(clock * 0.151) +
			0.27 * sin(clock * 0.317) +
			0.12 * sin(clock * 0.77);
		const lot = lotAt(b.x, b.z);
		const under =
			lot &&
			Math.abs(lot.u) < 7 + lot.site.rows.length - 2 &&
			lot.v > 10 &&
			lot.v < lot.site.rows.at(-1) + 4;
		intensity = sheltered || under ? 0 : snow * clamp(front, 0, 1);
		const root = model.root;
		root.position.set(b.x, b.y + b.lift + 0.016, b.z);
		root.rotation.set(-b.roll, -b.a, b.pitch, "YZX");
		const inside = active && cam === 0 && !down("KeyV");window.ride.mirrors=inside;
		weatherCar(b, Math.min(dt, 0.2), intensity, active);
		model.update(
			b,
			active ? mode : 0,
			signal,
			time,
			inside,
			camera.position.distanceTo(root.position),
		);
		cockpit.root.visible = inside;
		if (!active) return;
		host.player().copy(root.position);
		delay -= dt;
		if (delay < 0 && !(cockpit.head && dragging)) {
			look *= Math.exp(-dt * 4);
			tilt *= Math.exp(-dt * 4);
		}
		const local = (x, y, z) => root.localToWorld(new V(x, y, z));
		const target = new V(),
			reverse = down("KeyV");
		follow +=
			Math.atan2(sin(b.a - follow), cos(b.a - follow)) *
			(1 - Math.exp(-dt * 7));
		camera.up.set(0, 1, 0);
		if (inside && cockpit.head) {
			cockpit.head.apply(
				camera,
				cockpit.root,
				target,
				look,
				tilt,
				dragging || delay > 0,
				dt,
			);
			const inspection = down("Digit7")
				? 7
				: down("Digit8")
					? 8
					: down("Digit9")
						? 9
						: 0;
			if (inspection && hypot(b.u, b.v) < 0.5)
				cockpit.inspect?.(camera, target, inspection);
		} else if (inside || (!reverse && (cam === 2 || cam === 3))) {
			const vib = shake ? clamp(b.dy * 0.025, -0.03, 0.03) : 0;
			if (!cockpit.head) cockpit.root.position.set(-0.19, b.c.eye, -0.38);
			const p = inside
				? new V(
						-0.19 - (shake ? b.ax * 0.004 : 0),
						b.c.eye + eye + vib,
						-0.38 + (shake ? b.az * 0.004 : 0),
					)
				: new V(cam === 2 ? 1 : 2.44, cam === 2 ? 1.08 : 0.48, 0);
			camera.position.copy(root.localToWorld(p.clone()));
			target.copy(
				root.localToWorld(
					p.add(
						new V(
							cos(look),
							Math.tan(tilt - (inside ? 0.18 : 0.061)),
							sin(look),
						),
					),
				),
			);
			camera.up.applyQuaternion(root.quaternion);
		} else {
			const angle = reverse
				? b.a + Math.PI
				: cam === 4
					? time * 0.33
					: follow + look;
			const d = cam === 4 ? 8 : 5.85 + abs(b.u) * 0.032;
			target.copy(local(1.15, 0.93, 0));
			for (let r = 0.5; r <= d + 0.01; r += 0.25) {
				const x = b.x - r * cos(angle),
					z = b.z - r * sin(angle);
				if ((b.y < 0.35 || b.y > 290) && !free(x, z, 0.12) && r > 1.6) break;
				camera.position.set(
					x,
					Math.max(
						(contact(x, b.y, z)?.height ?? b.y) + 0.45,
						b.y + 1.13 + r * (0.23 - tilt - b.pitch * cos(angle - b.a)),
					),
					z,
				);
			}
		}
		camera.lookAt(target);
		if (!inside || !cockpit.head) {
			if (cockpit.head) {
				if (camera.view?.enabled) camera.clearViewOffset();
				cockpit.box.hidden = true;
			}
			camera.fov = inside ? fov : 61;
		}
		camera.near = 0.035;
		camera.updateProjectionMatrix();
		if (shake && inside) camera.position.y += b.tank.vibration || 0;
		host.aim(target);
		canvas.dataset.drive = JSON.stringify({
			id: b.c.id,
			park: !!b.park,
			fuel: b.fuel,
			ron: b.tank.blend(),
			reserve: b.tank.low,
			ignition: b.ignition,
			on: b.on,
			snow: intensity,
			wipers: cockpit.glass?.state,
			blade: cockpit.glass?.phase,
			wet: cockpit.glass?.wet,
			depth: b.wheels.map((q) => q.t?.depth),
			s: b.s,
			speed: b.u,
			gear: b.gear,
			rpm: b.rpm,
			cut: b.cutTime > 0,
			cam,
			wheels: model.pivots.map((p) => p.children[0].children.length),
		});
		glassDt+=dt
  if(inside||glassDt>=.12){
   cockpit.glass?.update(glassDt,night,intensity,b,inside?audio:null)
   glassDt=0
  }
		if (inside)
			cockpit.update(b, renderer, scene, root, dt, {
				mode,
				signal,
				time,
				hand: down("Space") || (cockpit.profile && (b.park || fuel.busy)),
				camera,
				night,
			});
	}
	function walkClear(x, z, y) {
		if (!b || abs(b.y - y) > 2) return true;
		const dx = x - b.x,
			dz = z - b.z;
		return (
			abs(dx * cos(b.a) + dz * sin(b.a)) > b.c.base * 0.5 + 1.15 ||
			abs(dz * cos(b.a) - dx * sin(b.a)) > b.c.track / 2 + 0.31
		);
	}
	return {
		precipitation(field, covered, economy) {
			sheltered = covered;
			const u = field.material.uniforms;
			u.storm.value = -1;
			u.motion.value.set(0, 0, 0);
			if (!active || !b) return;
			u.storm.value = covered ? 0 : intensity;
			u.motion.value.set(
				b.u * cos(b.a) - b.v * sin(b.a),
				0,
				b.u * sin(b.a) + b.v * cos(b.a),
			);
			u.alpha.value = covered
				? 0
				: Math.min(0.94, intensity * 5) * (0.94 - night * 0.24);
			field.geometry.setDrawRange(0, economy ? 15000 : 30000);
		},
		climate(dark, flakes = 1) {
			night = Number(dark);
			snow = flakes;
		},
		get view(){return cam},get lights(){return mode},get focusSubject() {
			if (!active || !model) return null;
			const inside = cockpit.root.visible;
			return {
				inside,
				warp: inside && cockpit.head ? cockpit.cfg.warp : 0,
				speed: hypot(b.u, b.v),
				distance: camera.position.distanceTo(model.root.position),
			};
		},
		renderLens() {
			return (
				active &&
				cockpit.head &&
				cockpit.root.visible &&
				lens(renderer, scene, camera, cockpit.cfg.warp)
			);
		},
		walkClear,
		floor: (p) => surface(p.x, p.y, p.z).height,
		tick,
		show,
		startCar,
		stop,
		get active() {
			return active;
		},
		get busy() {
			return loading;
		},
		get car() {
			return b;
		},
		free,
		select,
		place,
	};
}

// Road snapshots carry only rigid pose, wheel speeds and seven finish bytes.
// A shared pool emits local spray for all nearby replicas, even on foot.
export function remoteGarage(scene) {
	const cars = new Map(),
		spray = roadSpray(scene);
	let previous = performance.now() / 1000;
	function remove(peer) {
		if (!peer.model) return;
		scene.remove(peer.model.root);
		const disposed = new Set();
		peer.model.root.traverse((o) => {
			for (const a of [o.geometry, o.material, o.isInstancedMesh ? o : null])
				if (a && !disposed.has(a)) {
					disposed.add(a);
					a.dispose();
				}
			for (const t of Object.values(o.material || {}))
				if (t?.isTexture && !disposed.has(t)) {
					disposed.add(t);
					t.dispose();
				}
		});
	}
	return (packets, eye, now, night) => {
		const dt = clamp(now - previous, 0, 0.18),
			near = [];
		previous = now;
		const seen = new Set();
		for (const packet of packets) {
			const { id, pose, motion, winter, model } = packet;
			const [x, y, z, a, pitch, roll] = pose;
			const distance = hypot(eye.x - x, eye.y - y, eye.z - z);
			if (distance > 230) continue;
			const c = fleet.find((c) => c.id === model);
			if (!c) continue;
			seen.add(id);
			let peer = cars.get(id);
			if (!peer || peer.car.c !== c) {
				if (peer) remove(peer);
				const car = new Car(c);
				Object.assign(car, { x, y, z, a, remote: true });
				peer = { car, distance };
				cars.set(id, peer);
				exterior(c)
					.then((m) => {
						peer.model = m;
						if (cars.get(id) !== peer) {
							remove(peer);
							return;
						}
						for (const l of [...m.root.children])
							if (l.isLight) m.root.remove(l);
						scene.add(m.root);
					})
					.catch(() => {
						if (cars.get(id) === peer) cars.delete(id);
					});
			}
			if (!peer.model) continue;
			peer.distance = distance;
			const b = peer.car,
				blend = 1 - Math.exp(-dt * 18);
			b.x += (x - b.x) * blend;
			b.y += (y - b.y) * blend;
			b.z += (z - b.z) * blend;
			b.a += Math.atan2(sin(a - b.a), cos(a - b.a)) * blend;
			b.pitch = pitch;
			b.roll = roll;
			[b.u, b.v, b.w, b.steer] = motion;
			fields.forEach((k, i) => {
				b.tank.winter[k] = winter[i] / 255;
			});
			const C = cos(b.a),
				S = sin(b.a);
			b.wheels.forEach((q, i) => {
				q.omega = motion[i + 4];
				q.spin += q.omega * dt;
				q.angle = q.front ? b.steer : 0;
				if (distance < 100) {
					q.load = 1;
					q.t = surface(b.x + C * q.x - S * q.z, b.y, b.z + S * q.x + C * q.z);
				}
			});
			const root = peer.model.root;
			root.position.set(b.x, b.y, b.z);
			root.rotation.set(-roll, -b.a, pitch, "YZX");
			peer.model.update(b, night ? 1 : 0, 0, now, false, distance);
			if (distance < 100) near.push(peer);
		}
		for (const [id, peer] of cars)
			if (!seen.has(id)) {
				remove(peer);
				cars.delete(id);
			}
		spray(null, dt, Number(night), near);
	};
}
