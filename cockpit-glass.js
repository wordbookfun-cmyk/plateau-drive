import * as T from "/plateau-drive/three/build/three.module.js";
import { draw, sheet, block } from "./e34.js?v=5.1";
const { sin, cos, hypot, PI, max, min, exp } = Math;
// Blade and clearing mask share the same coordinates on the curved windscreen.
export function windscreen(frame, parts, p, m, cfg) {
	const [width, top, base, high, front, back, bow] = p.glass,
		height = hypot(high - base, front - back);
	function pane(u, v) {
		return [
			(u - 0.5) * (width + (top - width) * v),
			base + (high - base) * v,
			-front + (front - back) * v + bow * (u * 2 - 1) ** 2 * (1 - 0.52 * v),
		];
	}
	const W = window.ride.touch ? 800 : 1280,
		H = window.ride.touch ? 440 : 704;
	let seed = 737;
	function rand() {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296;
	}
	const frost = draw(W, H, (c, w, h) => {
		c.fillStyle = "#7297ad0a";
		c.fillRect(0, 0, w, h);
		for (let i = 0; i < 11000; i++) {
			const x = rand() * w,
				y = rand() * h;
			c.fillStyle = i % 3 ? "#dce6ec20" : "#806c551b";
			c.fillRect(x, y, 1, 1);
		}
		for (let i = 0; i < 21000; i++) {
			let x = rand() * w,
				y = rand() * h;
			const a = rand() ** 3;
			if (i < 11000)
				y = h - a * (92 + 11 * sin(x * 0.053) + 22 * sin(x * 0.014));
			else if (i < 15000) y = a * (68 + 11 * cos(x * 0.049));
			else x = (i % 2 ? w : 0) + (i % 2 ? -1 : 1) * a * 74;
			c.fillStyle = i % 4 ? "#f1f8ff78" : "#a8bcd98c";
			c.beginPath();
			c.ellipse(x, y, rand() * 4 + 1, rand() * 3 + 1, rand() * 3, 0, 7);
			c.fill();
		}
		for (const [x, a, b, limit] of p.blades) {
			c.save();
			c.translate((x / width + 0.5) * W, 0.968 * H);
			c.scale(W / width, H / height);
			for (let i = 0; i < 62; i++) {
				c.beginPath();
				c.arc(0, 0, a + rand() * (b - a), -limit, -0.055);
				c.lineWidth = 0.0006 + rand() * 0.001;
				c.strokeStyle = "#c1d9e715";
				c.stroke();
			}
			c.restore();
		}
		const g = c.createLinearGradient(0, 0.63 * h, 0, h);
		g.addColorStop(0, "#262c3200");
		g.addColorStop(1, "#222b3280");
		c.fillStyle = g;
		c.fillRect(0, 0.63 * h, w, h * 0.37);
		c.filter = "blur(8px)";
		c.globalAlpha = 0.115;
		c.strokeStyle = p.accent;
		c.lineWidth = 4;
		for (const x of [w * 0.2, w * 0.29]) {
			c.beginPath();
			c.arc(x, h * 0.98, 50, Math.PI, 2 * Math.PI);
			c.stroke();
		}
	});
	const tex = draw(W, H, (c) => c.drawImage(frost.image, 0, 0)),
		ctx = tex.image.getContext("2d");
	tex.generateMipmaps = false;
	tex.minFilter = T.LinearFilter;
	const film = new T.MeshBasicMaterial({
		map: tex,
		transparent: true,
		side: T.DoubleSide,
		depthWrite: false,
		forceSinglePass: true,
	});
	sheet(frame, film, 38, 12, pane).renderOrder = 5;
	const layer = document.createElement("canvas");
	layer.width = W;
	layer.height = H;
	const snow = layer.getContext("2d");
	function wipe(c, x, a, b, l, r) {
		c.save();
		c.globalCompositeOperation = "destination-out";
		c.fillStyle = "black";
		c.translate((x / width + 0.5) * W, 0.968 * H);
		c.scale(W / width, H / height);
		c.beginPath();
		c.arc(0, 0, b, -max(l, r) - 0.007, -min(l, r) + 0.007);
		c.arc(0, 0, a, -min(l, r) + 0.007, -max(l, r) - 0.007, true);
		c.closePath();
		c.fill();
		c.restore();
	}
	const blades = p.blades.map(([x, a, b, limit], i) => {
		// Map the two islands of each source arm and rubber strip into tangent space.
		let group = parts[i ? "WiperR" : "WiperL"];
		if (!group) {
			group = new T.Group();
			frame.add(group);
			block(group, m.seal, 0.5 * (b + a), 0.016, 0, b - a, 0.017, 0.011);
			block(group, m.seal, (a + b) * 0.25, 0, 0, (a + b) * 0.5, 0.012, 0.014);
		}
		for (const o of group.children) {
			o.geometry.translate(...o.position.toArray());
			o.position.set(0, 0, 0);
		}
		const bounds = new T.Box3().setFromObject(group, true),
			size = bounds.getSize(new T.Vector3());
		const verts = group.children.map((obj) => {
			const attr = obj.geometry.attributes.position,
				arr = [],
				lift = p.id === "lada-niva" ? 0.5 : 0;
			for (let j = 0; j < attr.count; j++) {
				let t = (attr.getX(j) - bounds.min.x) / size.x;
				const y = (attr.getY(j) - bounds.min.y) / size.y;
				if (lift) t = 0.46 * t + 0.54 * y;
				arr.push([
					t * b,
					(y - t * lift - 0.48) * 0.024,
					((attr.getZ(j) - bounds.min.z) / size.z) * 0.014,
				]);
			}
			attr.setUsage(T.DynamicDrawUsage);
			obj.frustumCulled = false;
			return { attr, arr };
		});
		wipe(frost.image.getContext("2d"), x, a, b, 0.052, limit);
		// A flexible rubber lip follows the same path as the mask.
		const rubber = block(group, m.seal, 0, 0, 0, b - a, 0.009, 0.01, 0.002);
		const spine = block(
			group,
			m.trim,
			0,
			0,
			0,
			(a + b) * 0.5,
			0.008,
			0.012,
			0.002,
		);
		for (const [o, center] of [
			[rubber, (a + b) * 0.5],
			[spine, (a + b) * 0.25],
		]) {
			const attr = o.geometry.attributes.position,
				arr = [];
			for (let j = 0; j < attr.count; j++)
				arr.push([
					attr.getX(j) + center,
					attr.getY(j) + (o === spine ? -0.007 : 0),
					attr.getZ(j) + 0.009,
				]);
			o.frustumCulled = false;
			verts.push({ attr, arr });
		}
		let last = -1;
		return (k, peak) => {
			const angle = 0.052 + (limit - 0.052) * k;
			if (angle === last) return false;
			if (last >= 0) {
				wipe(snow, x, a, b, last, angle);
				if (peak) wipe(snow, x, a, b, angle, limit);
			}
			for (const { attr, arr } of verts) {
				for (let j = 0; j < arr.length; j++) {
					const [r, d, z] = arr[j],
						u = 0.5 + (x + cos(angle) * r - sin(angle) * d) / width,
						v = 0.032 + (sin(angle) * r + cos(angle) * d) / height;
					const point = pane(u, v);
					attr.setXYZ(j, point[0], point[1] + z * 0.44, point[2] - 0.01 - z);
				}
				attr.needsUpdate = true;
			}
			last = angle;
			return true;
		};
	});
	let phase = 0,
		mode = 3,
		rest = 0,
		deposit = 0,
		load = 0,
		fade = 0,
		once = false;
	function land(x, y, r) {
		snow.beginPath();
		snow.ellipse(x, y, r, r * 0.75, 0, 0, 7);
		snow.fillStyle = r < 2 ? "#7b9cb456" : "#eff8ffbb";
		snow.fill();
		snow.strokeStyle = "#e3f5ff9f";
		snow.lineWidth = 0.86;
		snow.stroke();
		load += r * r;
	}
	let upload = 0,
		pending = false;
	function update(dt, n, weather, b, audio) {
		const speed = min(35, Math.abs(b.u));
		rest += dt;
		fade += dt;
		let dirty = false;
		if (fade > 0.22 && load > 0.01) {
			snow.globalCompositeOperation = "destination-out";
			snow.fillStyle = `rgba(0,0,0,${1 - exp(-fade / 10)})`;
			snow.fillRect(0, 0, W, H);
			snow.globalCompositeOperation = "source-over";
			fade = 0;
			dirty = true;
		}
		load *= exp(-dt / 10);
		deposit += dt * weather * (16 + speed * 8);
		while (deposit >= 1) {
			deposit--;
			land(rand() * W, rand() * H, 1 + rand() ** 2 * 5);
			dirty = true;
		}
		for (const q of b.wheels)
			if (q.front && q.load) {
				for (
					let j = Math.floor(
						dt * speed * max(0, (q.t?.depth ?? 0) - 0.015) * 96 + rand(),
					);
					j > 0;
					j--
				) {
					land(
						W * (q.z < 0 ? rand() * 0.45 : 1 - rand() * 0.45),
						H * (0.96 - rand() ** 2 * 0.65),
						rand() * 6 + 2,
					);
					dirty = true;
				}
			}
		const prev = phase;
		if (
			phase ||
			once ||
			mode === 2 ||
			(mode === 1 && rest > 3.1) ||
			(mode === 3 && rest > 0.4 && load > 1450)
		) {
			const rate = mode === 3 && load > 3300 ? 1.32 : 0.91;
			if (!phase) audio?.wipe(false, rate);
			once = false;
			phase += dt * rate;
			if (prev < 0.5 && phase >= 0.5) audio?.wipe(true, rate);
			if (phase >= 1) {
				phase = rest = 0;
				load *= 0.09;
			}
		}
		for (const blade of blades)
			dirty =
				blade(0.5 - 0.5 * cos(2 * PI * phase), prev < 0.5 && phase >= 0.5) ||
				dirty;
		upload += dt;
		pending ||= dirty;
		if (pending && (upload >= 1 / 30 || prev !== phase)) {
			pending = false;
			upload = 0;
			ctx.clearRect(0, 0, W, H);
			ctx.drawImage(frost.image, 0, 0);
			ctx.drawImage(layer, 0, 0);
			tex.needsUpdate = true;
		}
		film.color.setScalar(1 - 0.7 * n);
		film.opacity = min(1, cfg.grime);
	}
	return {
		update,
		dispose: () => frost.dispose(),
		get phase() {
			return phase;
		},
		get wet() {
			return load;
		},
		get state() {
			return ["выкл", "прерывисто", "постоянно", "авто"][mode];
		},
		once() {
			once = true;
		},
		toggle(auto) {
			mode = auto ? (mode === 3 ? 0 : 3) : mode === 3 ? 1 : (mode + 1) % 3;
		},
	};
}
