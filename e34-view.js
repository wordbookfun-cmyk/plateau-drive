import * as T from "/plateau-drive/three/build/three.module.js";
const { abs, min, max, exp, atan, atan2, sin, cos, PI, hypot } = Math,
	rad = PI / 180,
	clamp = T.MathUtils.clamp;
const fields = {
	ex: ["Глаза · вправо", 0, -0.05, 0.05, 0.002],
	ey: ["Глаза · высота", 0, -0.055, 0.06, 0.002],
	ez: ["Глаза · назад", 0, -0.06, 0.08, 0.002],
	pitch: ["Наклон вниз · °", 4, -6, 20, 0.25],
	lens: ["Фокус · мм", 18, 13, 38, 0.25],
	lower: ["Нижняя граница", 0.08, -0.14, 0.25, 0.005],
	wx: ["Руль · вправо", 0, -0.045, 0.045, 0.001],
	wy: ["Руль · высота", 0, -0.04, 0.04, 0.001],
	wz: ["Руль · назад", 0, -0.045, 0.045, 0.001],
	mx: ["Центральное · вправо", 0, -0.06, 0.06, 0.002],
	my: ["Центральное · высота", 0, -0.053, 0.035, 0.001],
	side: ["Боковые · вылет", 0, -0.03, 0.042, 0.001],
	sy: ["Боковые · высота", 0, -0.045, 0.035, 0.001],
	inertia: ["Инерция", 1, 0, 1.5, 0.05],
	bank: ["Наклон головы", 1, 0, 1.5, 0.05],
	heave: ["Подвеска", 1, 0, 1.5, 0.05],
	lead: ["Взгляд в поворот", 1, 0, 1.5, 0.05],
	slip: ["Взгляд при заносе", 1, 0, 1.4, 0.05],
	zoom: ["Расширение · мм", 2, 0, 4, 0.1],
	warp: ["Дисторсия", 0, -0.12, 0.12, 0.005],
	reflect: ["Отражения", 1, 0, 2, 0.05],
	grime: ["Следы на стекле", 1, 0, 2, 0.05],
	instruments: ["Приборы", 1, 0.2, 2, 0.05],
	light: ["Обивка", 1, 0.3, 2, 0.05],
};
export function controls() {
	const key = "lolztown.e34.2",
		defaults = Object.fromEntries(
			Object.entries(fields).map(([k, v]) => [k, v[1]]),
		),
		cfg = { ...defaults };
	try {
		const data = JSON.parse(localStorage.getItem(key));
		for (const [k, [, , a, b]] of Object.entries(fields))
			if (Number.isFinite(data?.[k])) cfg[k] = clamp(data[k], a, b);
	} catch {}
	const box = document.createElement("aside");
	box.hidden = true;
	box.style.cssText =
		"position:fixed;top:76px;right:16px;z-index:150;background:#101419f5;color:#f0e9df;padding:16px;font:13px/1.95 system-ui;border:1px solid #ffffff26;border-radius:10px;max-height:calc(100vh - 130px);overflow:auto;box-shadow:0 8px 36px #0005";
	box.innerHTML = "<strong>525i　 /　 Водительское место</strong>　 ·　 K";
	document.body.append(box);
	const reflect = [];
	for (const [k, [title, , a, b, step]] of Object.entries(fields)) {
		const label = document.createElement("label");
		label.style.cssText =
			"display:grid;grid-template-columns:150px 115px 56px;align-items:center";
		label.textContent = title;
		const input = document.createElement("input"),
			value = document.createElement("output");
		input.type = "range";
		input.min = a;
		input.max = b;
		input.step = step;
		input.style.accentColor = "#f99653";
		input.oninput = () => {
			cfg[k] = Number(input.value);
			value.value = input.value;
		};
		input.onchange = () => input.blur();
		value.style.cssText = "text-align:right;font:12px monospace";
		reflect.push(() => {
			input.value = value.value = cfg[k];
		});
		label.append(input, value);
		box.append(label);
	}
	function button(label, fn) {
		const b = document.createElement("button");
		b.textContent = label;
		b.onclick = () => fn(b);
		b.style.cssText =
			"background:#34393e;color:white;border:0;border-radius:6px;padding:8px 14px;margin:10px 6px 0 0;cursor:pointer";
		box.append(b);
	}
	const refresh = () => {
		for (const f of reflect) f();
	};
	refresh();
	button("Сохранить", (b) => {
		try {
			localStorage.setItem(key, JSON.stringify(cfg));
			b.textContent = "Сохранено";
		} catch {
			b.textContent = "Нет доступа";
		}
		setTimeout(() => (b.textContent = "Сохранить"), 1400);
	});
	button("Сброс", () => {
		Object.assign(cfg, defaults);
		refresh();
		localStorage.removeItem(key);
	});
	button("Экспорт", () => {
		const a = document.createElement("a");
		a.href = URL.createObjectURL(
			new Blob([JSON.stringify(cfg, null, 2)], { type: "application/json" }),
		);
		a.download = "e34-view.json";
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 1000);
	});
	return { box, cfg, refresh };
}
// Exact critically damped spring for a piecewise constant target on every simulation step.
export function spring(q, target, omega, h) {
	const d = q.x - target,
		f = q.v + omega * d,
		e = exp(-omega * h);
	q.x = target + (d + f * h) * e;
	q.v = (q.v - f * omega * h) * e;
	return q.x;
}
export function headRig(cfg) {
	const channels = {},
		state = {};
	let bump = 0,
		manual = 0,
		lastVertical = 0;
	function step(b, h, shake) {
		const speed = hypot(b.u, b.v),
			k = shake ? min(1, speed * 0.8 + b.impact * 5) : 0;
		const slip = atan2(b.v, max(2, abs(b.u)));
		const travel = b.wheels.reduce((s, q) => s + q.travel, 0) / 4;
		const a = clamp((b.dy - lastVertical) / h, -8, 8);
		lastVertical = b.dy;
		if (b.impact > 0.273) bump = max(bump, b.impactScale ?? 1);
		bump *= exp(-h * 10);
		function channel(key, t, w) {
			channels[key] ??= { x: 0, v: 0 };
			state[key] = spring(channels[key], t, w, h);
		}
		channel("x", k * clamp(-b.az * 0.005, -0.038, 0.038), 12);
		channel("z", k * clamp(b.ax * 0.005 - bump * 0.04, -0.047, 0.029), 13);
		channel(
			"y",
			k * clamp(-a * 0.002 - 0.19 * travel - 0.008 * bump, -0.015, 0.015),
			19,
		);
		channel(
			"roll",
			k * clamp(0.006 * b.az - 0.22 * b.roll + 0.012 * b.dr, -0.052, 0.052),
			11,
		);
		channel(
			"nod",
			k * clamp(0.003 * b.ax - 0.023 * b.dp - 0.06 * bump, -0.051, 0.035),
			14,
		);
		channel("yaw", k * clamp(b.w * 0.25, -0.12, 0.12), 8);
		channel("slide", k * clamp(slip * 0.79, -0.305, 0.305), 10);
		channel("zoom", T.MathUtils.smoothstep(speed * 3.6, 75, 120), 4);
	}
	function apply(camera, root, target, look, tilt, held, dt) {
		manual += (Number(held) - manual) * (1 - exp(-dt * 9));
		const yaw = clamp(
			look +
				((state.yaw || 0) * cfg.lead + (state.slide || 0) * cfg.slip) *
					(1 - manual),
			-0.95,
			1.07,
		);
		const pitch = tilt - cfg.pitch * rad + (state.nod || 0) * cfg.inertia;
		const eye = new T.Vector3(
			cfg.ex + (state.x || 0) * cfg.inertia,
			cfg.ey + (state.y || 0) * cfg.heave,
			cfg.ez + (state.z || 0) * cfg.inertia,
		);
		const q = root.getWorldQuaternion(new T.Quaternion()),
			dir = new T.Vector3(
				sin(yaw) * cos(pitch),
				sin(pitch),
				-cos(yaw) * cos(pitch),
			);
		camera.position.copy(root.localToWorld(eye));
		camera.up
			.set(0, 1, 0)
			.applyAxisAngle(dir, (state.roll || 0) * cfg.bank)
			.applyQuaternion(q);
		target.copy(camera.position).add(dir.applyQuaternion(q));
		const focal = cfg.lens - cfg.zoom * (state.zoom || 0);
		camera.fov = (2 * atan(18 / (focal * camera.aspect))) / rad;
		camera.setViewOffset(camera.aspect, 1, 0, cfg.lower, camera.aspect, 1);
	}
	return {
		step,
		apply,
		reset() {
			for (const q of Object.values(channels)) q.x = q.v = 0;
			for (const k in state) state[k] = 0;
			manual = bump = lastVertical = 0;
		},
	};
}
// Optional radial pass, bypassed at zero. Keep instrument geometry and scene on the same lens.
export function lensPass() {
	let buffer, quad, cam;
	const size = new T.Vector2();
	return (renderer, scene, camera, warp) => {
		if (!warp) return false;
		if (!buffer) {
			buffer = new T.WebGLRenderTarget(1, 1, { samples: window.ride.touch ? 0 : 2 });
			cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
			quad = new T.Mesh(
				new T.PlaneGeometry(2, 2),
				new T.ShaderMaterial({
					uniforms: { tex: { value: buffer.texture }, k: { value: 0 } },
					vertexShader:
						"varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}",
					fragmentShader: `uniform sampler2D tex;uniform float k; varying vec2 st;
 void main(){vec2 d=st-.5;gl_FragColor=texture2D(tex,.5+d*(1.+k*dot(d,d)*2.)/(1.+max(0.,k)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
				}),
			);
		}
		renderer.getDrawingBufferSize(size);
		buffer.setSize(size.x, size.y);
		quad.material.uniforms.k.value = warp;
		const prev = renderer.getRenderTarget();
		try {
			renderer.setRenderTarget(buffer);
			renderer.render(scene, camera);
		} finally {
			renderer.setRenderTarget(prev);
		}
		renderer.render(quad, cam);
		return true;
	};
}
