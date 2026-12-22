import * as T from "/plateau-drive/three/build/three.module.js";
// Common windscreen coordinates for the glass, blade joints, wipe mask and deposits.
export function glasshouse(root, m, { sheet, line, block, mesh, draw }, cfg) {
	const { sin, cos, max, min, PI } = Math;
	const at = (u, v) => [
		0.37 + (1.64 - 0.26 * v) * (u - 0.5),
		-0.229 + 0.485 * v,
		-1.135 + 0.76 * v + 0.52 * (u - 0.5) ** 2 * (1 - 0.65 * v),
	];
	let seed = 5732;
	function rnd() {
		seed = Math.imul(1664525, seed) + 1013904223;
		return (seed >>> 0) / 4294967296;
	}
	const W = window.ride.touch ? 800 : 1280,
		H = window.ride.touch ? 440 : 704;
	function drop(c, x, y, r) {
		c.beginPath();
		c.ellipse(x, y, r, r * 1.25, 0, 0, 7);
		c.fillStyle = "#25334439";
		c.fill();
		c.strokeStyle = "#fafbff91";
		c.lineWidth = r * 0.42;
		c.beginPath();
		c.arc(x, y, r * 0.8, 0.33, 2.3);
		c.stroke();
	}
	const frost = draw(W, H, (c, w, h) => {
		for (let i = 0; i < 11500; i++) {
			const x = rnd() * w,
				y = rnd() * h,
				r = rnd() * 1.6;
			c.fillStyle = "rgba(221,231,237," + (0.025 + rnd() * 0.1) + ")";
			c.fillRect(x, y, r, r);
		}
		for (let j = 0; j < 140; j++)
			drop(c, rnd() * w, rnd() * h, 0.75 + 1.7 * rnd());
		// Snow packed against seals, scalloped by the last sweep.
		for (let i = 0; i < 19000; i++) {
			const t = rnd(),
				side = i % 3,
				spread = rnd() ** 2;
			const edge =
				(side === 0 ? 157 : 93) +
				10 * sin(t * 37) +
				7 * cos(t * 103) +
				4 * sin(t * 231);
			const x =
				side === 0 ? t * w : side === 1 ? edge * spread : w - edge * spread;
			const y = side === 0 ? edge * spread : t * h;
			c.fillStyle = rnd() < 0.25 ? "#97afc948" : "#eff6ff78";
			c.beginPath();
			c.ellipse(x, y, 1 + 4 * rnd(), 1 + 3 * rnd(), rnd() * PI, 0, 7);
			c.fill();
		}
		for (let i = 0; i < 8000; i++) {
			const x = rnd() * w,
				y =
					h - 67 - rnd() ** 3 * (40 + 14 * sin(x * 0.05) + 13 * cos(x * 0.024));
			c.fillStyle = "rgba(232,239,248," + (0.12 + 0.42 * rnd()) + ")";
			c.fillRect(x, y, 1 + 6 * rnd(), 3 + 26 * rnd());
		}
		for (const [x, y] of [
			[0, 1],
			[0, -1],
			[1, 0],
			[-1, 0],
		]) {
			const a = (w * (1 - x)) / 2,
				b = (h * (1 - y)) / 2;
			const g = c.createLinearGradient(a, b, a + 115 * x, b + 124 * y);
			g.addColorStop(0, "#cadbea8c");
			g.addColorStop(1, "#c6dbed00");
			c.fillStyle = g;
			c.fillRect(0, 0, w, h);
		}
	});
	const wet = draw(W, H, (c, w, h) => c.drawImage(frost.image, 0, 0, w, h)),
		ctx = wet.image.getContext("2d");
	const film = new T.MeshBasicMaterial({
		map: wet,
		transparent: true,
		opacity: 0.88,
		depthWrite: false,
		side: T.DoubleSide,
		toneMapped: false,
	});
	film.forceSinglePass = true;
	sheet(root, film, 32, 6, at).renderOrder = 5;
	const reflection = draw(1024, 512, (c, w, h) => {
		c.filter = "blur(4px)";
		c.fillStyle = "#889599";
		c.fillRect(0, 0, w, h * 0.056);
		c.fillStyle = "#222831";
		c.beginPath();
		c.ellipse(288, 469, 136, 51, 0, 0, 7);
		c.fill();
		for (let i = 0; i < 12; i++) c.fillRect(464, 404 + i * 2.6, 146, 1.45);
		c.strokeStyle = "#f89550";
		c.lineWidth = 3;
		for (const x of [243, 315]) {
			c.beginPath();
			c.arc(x, 477, 32, 0, 7);
			c.stroke();
		}
	});
	const sheen = new T.MeshPhysicalMaterial({
		color: 0x97bcce,
		roughness: 0.36,
		transparent: true,
		opacity: 0.036,
		depthWrite: false,
		side: T.DoubleSide,
		envMapIntensity: 0.18,
	});
	sheen.forceSinglePass = true;
	sheet(root, sheen, 32, 4, at);
	const ghost = new T.MeshBasicMaterial({
		map: reflection,
		transparent: true,
		depthWrite: false,
		side: T.DoubleSide,
	});
	ghost.forceSinglePass = true;
	sheet(root, ghost, 32, 4, at).renderOrder = 6;
	// Tangential rubber streaks in physical blade coordinates. The fresh film
	// trails the moving edge and dries into weaker, uneven concentric marks.
	const haze = new T.ShaderMaterial({
		transparent: true,
		depthWrite: false,
		side: T.DoubleSide,
		forceSinglePass: true,
		uniforms: {
			blade: { value: 0 },
			direction: { value: 1 },
			moisture: { value: 0 },
			dark: { value: 0 },
			strength: { value: 1 },
		},
		vertexShader: `varying vec2 st;
 void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
		fragmentShader: `varying vec2 st;
 uniform float blade,direction,moisture,dark,strength;
 float streak(float pivot){
 vec2 p=(st-vec2(pivot,.092))*vec2(1.64,.9);
 float r=length(p),a=atan(p.y,p.x);
 float swept=smoothstep(.137,.15,r)*(1.-smoothstep(.715,.727,r))*smoothstep(.056,.08,a)*(1.-smoothstep(1.584,1.598,a));
 float behind=direction*(blade-a);
 float water=moisture*smoothstep(-.012,.012,behind)*exp(-max(0.,behind)*2.);
 float d=r+.00052*sin(17.*a+42.*r);
 float ridges=.47+.17*sin(d*174.+pivot)+.14*sin(d*389.)+.12*sin(d*745.)+.10*sin(d*1447.);
 return swept*(.26+.74*ridges)*(.56+.44*cos(5.*a+13.*r))*(.115+.28*water);
 }
 void main(){
 float arcs=max(streak(.078),streak(.49));
 float edge=smoothstep(.53,.81,st.y)+1.-smoothstep(.018,.135, min(st.x,1.-st.x));
 float opacity=.038+.043*dark+.097*edge+arcs;
 gl_FragColor=vec4(mix(vec3(.56,.66,.72),vec3(.32,.37,.42),dark)+arcs*.55,opacity*strength);
 }`,
	});
	sheet(root, haze, 32, 6, at).renderOrder = 4;
	const beads = unlitSide();
	function unlitSide() {
		const map = draw(1024, 512, (c, w, h) => {
			for (let j = 0; j < 1100; j++) {
				const x = rnd() * w,
					y = rnd() * h;
				drop(c, x, y, 0.45 + 2.5 * rnd() ** 4);
				if (j < 48) {
					c.strokeStyle = "#ecf6ff52";
					c.lineWidth = 1 + rnd() * 1.6;
					c.beginPath();
					c.moveTo(x, y);
					c.quadraticCurveTo(
						x + 6,
						y + 3,
						x + 14 + rnd() * 16,
						y + 4 - rnd() * 12,
					);
					c.stroke();
				}
			}
		});
		return new T.MeshBasicMaterial({
			map,
			transparent: true,
			side: T.DoubleSide,
			depthWrite: false,
		});
	}
	for (const v of [0.016, 0.975])
		line(
			root,
			m.seal,
			0.021,
			Array.from({ length: 21 }, (_, i) => at(i / 20, v)),
		);
	block(root, m.trim, 0.37, 0.289, 0.03, 1.6, 0.106, 1.05, 0.043);
	block(root, m.felt, 0.37, 0.202, -0.395, 1.54, 0.095, 0.198, 0.041);
	for (const side of [-1, 1]) {
		const x = 0.37 + side * 0.804;
		const lower = [x, -0.246, -0.952],
			upper = [x - side * 0.128, 0.202, -0.384];
		const edge = [lower, [x - side * 0.056, -0.021, -0.694], upper];
		line(root, m.seal, 0.042, edge);
		line(
			root,
			m.felt,
			0.035,
			edge.map(([x, y, z]) => [x - side * 0.022, y, z + 0.009]),
		);
		line(
			root,
			m.black,
			0.01,
			edge.map(([x, y, z]) => [x - side * 0.053, y, z - 0.008]),
		);
		line(root, m.seal, 0.025, [
			upper,
			[x - side * 0.082, 0.239, -0.098],
			[x - side * 0.064, 0.237, 0.35],
		]);
		const sidePane = sheet(root, sheen, 7, 4, (u, v) => [
			x - side * v * 0.102,
			-0.235 + v * 0.474,
			-0.962 + 0.595 * v + u * (1.4 - 0.595 * v),
		]);
		mesh(root, sidePane.geometry, beads, 0, 0, 0).renderOrder = 5;
		block(
			root,
			m.trim,
			x - side * 0.084,
			0.22,
			0.01,
			0.128,
			0.078,
			0.82,
			0.028,
		);
	}
	const drives = [0.078, 0.49],
		blades = [];
	for (const x of drives) {
		const nodes = [];
		for (const [a, b, r] of [
			[0.001, 0.43, 0.006],
			[0.144, 0.3, 0.004],
			[0.3, 0.46, 0.004],
			[0.46, 0.6, 0.004],
			[0.6, 0.72, 0.004],
			[0.27, 0.43, 0.005],
			[0.43, 0.61, 0.005],
		]) {
			const rod = mesh(root, new T.CylinderGeometry(r, r, 1, 8), m.seal);
			nodes.push({ a, b, rod });
		}
		blades.push({ x, nodes });
	}
	const pos = (x, r, angle) => [
		x + (cos(angle) * r) / 1.64,
		0.092 + (sin(angle) * r) / 0.9,
	];
	function sweep(c, x, a, b) {
		c.save();
		c.scale(W, H);
		c.translate(x, 0.908);
		c.scale(1 / 1.64, 1 / 0.9);
		c.beginPath();
		c.arc(0, 0, 0.724, -max(a, b), -min(a, b));
		c.arc(0, 0, 0.14, -min(a, b), -max(a, b), true);
		c.closePath();
		c.globalCompositeOperation = "destination-out";
		c.fillStyle = "#000";
		c.fill();
		c.restore();
	}
	for (const x of drives) {
		sweep(ctx, x, 0, 1.705);
		ctx.save();
		ctx.translate(W * x, H * 0.908);
		ctx.scale(W / 1.64, H / 0.9);
		for (let j = 0; j < 45; j++) {
			ctx.beginPath();
			ctx.arc(0, 0, 0.15 + rnd() * 0.575, -1.7, -0.014);
			ctx.lineWidth = 0.0009;
			ctx.strokeStyle = "#e3efff0b";
			ctx.stroke();
		}
		ctx.restore();
	}
	for (let j = 0; j < 1300; j++) {
		const x = rnd() * W,
			y = H * (0.22 + rnd() * 0.64);
		const missed = drives.every((p) => {
			const dx = (x / W - p) * 1.64,
				dy = (0.908 - y / H) * 0.9;
			return Math.hypot(dx, dy) > 0.727 || Math.atan2(dy, dx) > 1.6;
		});
		if (missed) drop(ctx, x, y, 0.75 + 2 * rnd());
	}
	for (let j = 0; j < 92; j++)
		drop(ctx, rnd() * W, rnd() * H, 1.25 + 2.5 * rnd());
	const base = document.createElement("canvas"),
		layer = document.createElement("canvas");
	for (const a of [base, layer]) {
		a.width = W;
		a.height = H;
	}
	base.getContext("2d").drawImage(wet.image, 0, 0);
	const slush = layer.getContext("2d");
	wet.generateMipmaps = false;
	wet.minFilter = T.LinearFilter;
	// Accumulate every deposit but coalesce texture transfers. During a wipe
	// the clearing mask must follow the blades on every frame.
	let upload = 0,
		pending = false;
	let mode = 3,
		phase = 0,
		last = 0.061,
		deposit = 0,
		load = 0,
		age = 0,
		rest = 0,
		fade = 0;
	function flake(x, y, r) {
		slush.save();
		slush.translate(x, y);
		slush.rotate(rnd() * PI);
		slush.fillStyle = "#52678048";
		slush.beginPath();
		slush.ellipse(0, 1, r, r * 0.8, 0, 0, 7);
		slush.fill();
		for (let j = 0; j < 10; j++) {
			const a = rnd() * PI * 2,
				d = r * rnd();
			slush.fillStyle = j < 5 ? "#cfdfed99" : "#f7fbffda";
			slush.beginPath();
			slush.arc(d * cos(a), d * sin(a) * 0.76, r * (0.18 + rnd() * 0.46), 0, 7);
			slush.fill();
		}
		slush.restore();
	}
	function update(dt, n, weather, b, audio) {
		const speed = min(34, max(0, b.u));
		let dirty = false;
		fade += dt;
		rest += dt;
		if (fade > 0.18) {
			if (age > 0) {
				slush.globalCompositeOperation = "destination-out";
				slush.fillStyle = "rgba(0,0,0," + (1 - Math.exp(-fade / 8)) + ")";
				slush.fillRect(0, 0, W, H);
				slush.globalCompositeOperation = "source-over";
				dirty = true;
			}
			age -= fade;
			fade = 0;
		}
		load *= Math.exp(-dt / 8);
		function land(x, y, r) {
			if (r < 2) drop(slush, x, y, r);
			else flake(x, y, r);
			dirty = true;
			age = 35;
			if (x > W * 0.1 && x < W * 0.84 && y > H * 0.18 && y < H * 0.83)
				load += r * r;
		}
		deposit += dt * weather * (7 + speed * 6);
		while (deposit >= 1) {
			deposit--;
			land(rnd() * W, rnd() * H, 1.2 + 5.9 * rnd() ** 2);
		}
		for (const q of b.wheels) {
			if (!q.front || !q.load) continue;
			const hits = dt * max(0, (q.t?.depth ?? 0) - 0.015) * speed * 95;
			for (let j = Math.floor(hits + rnd()); j > 0; j--) {
				const u = rnd() ** 1.6 * 0.42;
				land(
					W * (q.z < 0 ? u : 1 - u),
					H * (0.89 - rnd() ** 1.7 * 0.56),
					1.6 + rnd() * 7,
				);
			}
		}
		let turned = false;
		const continuous = mode === 1 || mode === 2;
		if (phase > 0 || continuous || (mode === 3 && rest > 0.34 && load > 1100)) {
			const rate = mode === 2 || (mode === 3 && load > 2600) ? 1.42 : 0.84;
			if (!phase) audio?.wipe(false, rate);
			const prev = phase;
			phase += dt * rate;
			turned = prev < 0.5 && phase >= 0.5;
			if (turned) audio?.wipe(true, rate);
			if (phase >= 1) {
				phase = 0;
				rest = 0;
			}
		}
		const angle = 0.061 + 0.765 * (1 - cos(PI * 2 * phase));
		if (angle !== last) load *= Math.exp(-Math.abs(angle - last) * 1.8);
		for (const { x, nodes } of blades) {
			if (turned || last !== angle) {
				if (turned) sweep(slush, x, Math.min(last, angle), 1.591);
				sweep(slush, x, last - 0.002 * (angle > last ? 1 : -1), angle);
				dirty = true;
			}
			for (const { a, b, rod } of nodes) {
				const point = (r) => {
					const v = new T.Vector3(...at(...pos(x, r, angle)));
					v.z -= a === 0.001 || a === 0.27 || a === 0.43 ? 0.024 : 0.008;
					return v;
				};
				const u = point(a),
					v = point(b);
				rod.position.lerpVectors(u, v, 0.5);
				rod.scale.y = u.distanceTo(v);
				rod.quaternion.setFromUnitVectors(
					new T.Vector3(0, 1, 0),
					v.sub(u).normalize(),
				);
			}
		}
		const u = haze.uniforms;
		u.blade.value = angle;
		if (angle !== last) {
			u.direction.value = angle > last ? 1 : -1;
			u.moisture.value = min(1, 0.24 + weather + load * 0.001);
		} else u.moisture.value *= Math.exp(-dt * 1.9);
		u.dark.value = n;
		u.strength.value = cfg.reflect;
		beads.opacity = 0.54 * min(1, cfg.grime);
		beads.color.setScalar(1 - 0.56 * n);
		const swept = last !== angle;
		last = angle;
		upload += dt;
		pending ||= dirty;
		if (pending && (upload >= 1 / 30 || swept)) {
			pending = false;
			upload = 0;
			ctx.clearRect(0, 0, W, H);
			ctx.drawImage(base, 0, 0);
			ctx.drawImage(layer, 0, 0);
			wet.needsUpdate = true;
		}
		film.opacity = min(1, cfg.grime * 0.98);
		film.color.setScalar(1 - 0.67 * n);
		ghost.opacity = (0.115 + 0.095 * n) * cfg.reflect;
		sheen.opacity = 0.028 * cfg.reflect;
	}
	return {
		update,
		get state() {
			return ["выкл", "обычный", "быстрый", "авто"][mode];
		},
		get wet() {
			return load;
		},
		get phase() {
			return phase;
		},
		toggle(auto) {
			mode = auto ? (mode === 3 ? 0 : 3) : mode === 3 ? 1 : (mode + 1) % 3;
		},
	};
}
