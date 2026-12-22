import * as T from "/plateau-drive/three/build/three.module.js";
import { group, mesh, draw, block, ring } from "./e34.js?v=5.1";
const { PI, cos, sin, exp } = Math,
	rad = PI / 180;
function angle(curve, value) {
	for (let i = 1; i < curve.length; i++) {
		const [x, a] = curve[i - 1],
			[y, b] = curve[i];
		if (value <= y)
			return (
				(a + (b - a) * T.MathUtils.clamp((value - x) / (y - x), 0, 1)) * rad
			);
	}
	return curve.at(-1)[1] * rad;
}
export function instruments(frame, parts, p, m, cfg) {
	const gauges = [],
		lights = [],
		tint = new T.Color(p.accent);
	let computer;
	if (p.auto || p.id === "lada-priora") {
		const large = p.auto;
		const tex = draw(640, 320, () => {});
		tex.generateMipmaps = false;
		tex.minFilter = T.LinearFilter;
		const display = mesh(
			frame,
			new T.PlaneGeometry(large ? 0.14 : 0.144, large ? 0.081 : 0.032),
			new T.MeshBasicMaterial({ map: tex }),
			large ? -0.011 : 0.008,
			large ? 0.954 : 0.913,
			large ? -0.728 : -0.68,
		);
		display.rotation.x = large ? 0 : -0.29;
		let prior;
		computer = (b, gear, night) => {
			const range = b.tank.range,
				km = Math.round(Math.hypot(b.u, b.v) * 3.6),
				key = [range, km, gear, b.on, b.ignition].join("-");
			display.material.color.setScalar(1 - 0.38 * night);
			if (key === prior) return;
			prior = key;
			const g = tex.image.getContext("2d");
			g.fillStyle = large ? "#0e171c" : "#122820";
			g.fillRect(0, 0, 640, 320);
			if (b.ignition) {
				g.fillStyle = p.accent;
				if (large) {
					g.font = "bold 36px Arial";
					g.fillText("Поездка", 33, 56);
					g.fillText(gear, 532, 56);
					g.fillStyle = "#a08b69";
					g.fillRect(32, 74, 576, 4);
					g.fillStyle = p.accent;
					g.font = "bold 96px Arial";
					g.fillText(`${km} км/ч`, 32, 191);
					g.font = "38px Arial";
					g.fillText(`Запас хода    ${range} км`, 34, 274);
				} else {
					g.font = "bold 114px monospace";
					g.fillText(`${range} км`, 41, 207);
				}
			}
			tex.needsUpdate = true;
		};
	}
	function needle(node, key, offset = 0) {
		node.name = `Needle_${key}`;
		gauges.push({ node, key, offset, value: null });
	}
	let lcd, extra, odometer;
	if (p.auto) {
		for (const [name, key, x, y, offset] of [
			["Speed", "speed", -0.3615, 0.949, -115],
			["RPM", "rpm", -0.2168, 0.9286, -120],
			["Fuel", "fuel", -0.5005, 0.9286, -119],
			["Temp", "temp", -0.5005, 0.9286, 120],
		]) {
			const hub = group(frame, x, y, -0.747);
			hub.attach(parts[name]);
			for (const o of parts[name].children) {
				o.material = new T.MeshBasicMaterial({
					color: 0xff542f,
					side: T.DoubleSide,
				});
				if (name !== "Speed") {
					const pos = o.geometry.attributes.position;
					for (let i = 0; i < pos.count; i++) {
						const dx = pos.getX(i) - x,
							dy = pos.getY(i) - y;
						if (Math.hypot(dx, dy) < 0.0132)
							pos.setXY(i, x + dx * 0.53, y + dy * 0.53);
					}
				}
			}
			needle(hub, key, offset);
		}
		lcd = group(frame, -0.3615, 0.949, -0.747);
		mesh(
			lcd,
			new T.CircleGeometry(0.042, 72),
			new T.MeshBasicMaterial({ color: 0x0a0c0f }),
			0,
			0,
			-0.001,
		);
	} else {
		const niva = p.id === "lada-niva",
			classic = p.id === "vaz-2105";
		const needlePaint = new T.MeshBasicMaterial({
			color: classic ? 0xffdc92 : niva ? 0xf45524 : 0xff3220,
		});
		function face(x, y, z, r, key, tilt, unit, values, count, stand = false) {
			const base = group(frame, x, y, z);
			base.rotation.x = tilt;
			const paint = draw(640, 640, (c) => {
				c.translate(320, 320);
				const light = classic ? "#fff1c8" : niva ? "#eee8cd" : "#eefff7";
				const shade = c.createRadialGradient(40, 70, 10, 0, 0, 320);
				shade.addColorStop(
					0,
					classic ? "#2b2c27" : niva ? "#282724" : "#232930",
				);
				shade.addColorStop(1, "#070809");
				c.fillStyle = shade;
				c.fillRect(-320, -320, 640, 640);
				const curve = p[key],
					end = curve.at(-1)[0],
					start = curve[0][0];
				for (let i = 0; i <= count; i++) {
					const val = start + (i * (end - start)) / count,
						a = angle(curve, val),
						large = i % (count / (values.length - 1)) === 0;
					const danger =
						(key === "rpm" && val >= (niva || classic ? 5500 : 6000)) ||
						(key === "temp" && val > 105) ||
						(key === "fuel" && val < 0.15);
					c.save();
					c.rotate(a);
					c.fillStyle = danger ? "#ff4924" : light;
					if (danger) c.fillRect(-12, -305, 24, 17);
					c.fillRect(large ? -4 : -2, -286, large ? 8 : 4, large ? 39 : 19);
					c.restore();
				}
				c.fillStyle = light;
				c.textAlign = "center";
				c.textBaseline = "middle";
				c.font = niva
					? "bold 46px Georgia"
					: classic
						? "43px Arial"
						: "bold italic 46px Arial";
				for (let i = 0; i < values.length; i++) {
					const a = angle(
						curve,
						start + ((end - start) * i) / (values.length - 1),
					);
					c.fillText(values[i], 206 * sin(a), -206 * cos(a));
				}
				c.font = r < 0.035 ? "bold 75px Arial" : "bold 34px Arial";
				c.fillText(unit, 0, r < 0.035 ? 109 : 96);
				if (!niva && !classic) {
					c.beginPath();
					c.arc(0, 0, 299, 0, 2 * PI);
					c.strokeStyle = "#95ccc7";
					c.lineWidth = 5;
					c.stroke();
				}
			});
			const mat = new T.MeshBasicMaterial({ map: paint });
			if ((classic || niva) && r > 0.035) {
				// Front glass shares the dial geometry. Only the specular response
				// changes with the viewing angle.
				const glass = new T.MeshStandardMaterial({
					color: 0x101820,
					roughness: 0.21,
					metalness: 0.18,
					transparent: true,
					opacity: 0.18,
					depthWrite: false,
					envMapIntensity: 1.75,
				});
				mesh(base, new T.CircleGeometry(r, 80), glass, 0, 0, 0.004);
			}
			lights.push(mat);
			if (key === "speed" && (classic || niva)) {
				// Mechanical counters are printed into the dial map, behind the needle.
				const g = paint.image.getContext("2d");
				g.resetTransform();
				g.font = "bold 33px monospace";
				g.textAlign = "center";
				g.textBaseline = "middle";
				let last;
				const drums = (value, digits, y, trip) => {
					const text = String(value).padStart(digits, "0").slice(-digits);
					for (let i = 0; i < digits; i++) {
						const x = 320 + (i - (digits - 1) / 2) * 26;
						const tenth = trip && i === digits - 1;
						g.fillStyle = "#070808";
						g.fillRect(x - 13, y - 22, 26, 44);
						const shade = g.createLinearGradient(0, y - 20, 0, y + 20);
						shade.addColorStop(0, tenth ? "#767262" : "#090a09");
						shade.addColorStop(0.48, tenth ? "#e4dfc6" : "#363736");
						shade.addColorStop(1, tenth ? "#615e50" : "#0c0c0a");
						g.fillStyle = shade;
						g.fillRect(x - 12, y - 20, 24, 40);
						g.fillStyle = tenth ? "#252624" : "#eee8d3";
						g.fillText(text[i], x, y + 1);
					}
				};
				odometer = (distance, start, blink, headlights, low, brake) => {
					const total = Math.floor(distance / 1000),
						daily = Math.floor((distance - start) / 100);
					const key = [total, daily, blink, headlights, low, brake].join("/");
					if (key === last) return;
					last = key;
					drums(total, 6, 221, false);
					drums(daily, 4, 482, true);
					// Coloured tell-tale lenses are recessed into the speedometer.
					for (const [x, y, tone, on] of [
						[196, 468, "#66ee8b", blink],
						[444, 468, "#61baff", headlights],
						[250, 531, "#ff4a24", brake],
						[390, 531, "#ffb732", low],
					]) {
						g.fillStyle = "#040506";
						g.beginPath();
						g.arc(x, y, 16, 0, 2 * PI);
						g.fill();
						g.globalAlpha = on ? 1 : 0.17;
						g.fillStyle = tone;
						g.beginPath();
						g.arc(x, y, 12, 0, 2 * PI);
						g.fill();
						g.globalAlpha = 1;
					}
					paint.needsUpdate = true;
				};
			}
			const body = mesh(
				base,
				new T.CylinderGeometry(r + 0.003, r + 0.004, stand ? 0.046 : 0.011, 64),
				m.seal,
				0,
				0,
				stand ? -0.0238 : -0.006,
			);
			body.rotation.x = PI / 2;
			mesh(base, new T.CircleGeometry(r, 80), mat);
			ring(
				base,
				classic ? m.metal : niva ? m.trim : m.edge,
				0,
				0,
				0.001,
				r + 0.001,
				classic && r < 0.035 ? 0.0012 : 0.0024,
			);
			const arm = group(base, 0, 0, 0.002);
			const shape = new T.Shape();
			shape.moveTo(-0.035 * r, -0.23 * r);
			shape.lineTo(-0.008 * r, 0.905 * r);
			shape.lineTo(0.01 * r, 0.905 * r);
			shape.lineTo(0.035 * r, -0.23 * r);
			shape.closePath();
			mesh(
				arm,
				new T.ExtrudeGeometry(shape, { depth: 0.0008, bevelEnabled: false }),
				needlePaint,
			);
			mesh(arm, new T.CircleGeometry(r * 0.093, 32), m.edge, 0, 0, 0.0015);
			needle(arm, key);
			return base;
		}
		const speed = Array.from(
			{ length: niva || classic ? 9 : 11 },
			(_, i) => 20 * i,
		);
		const rpm = Array.from({ length: niva || classic ? 9 : 8 }, (_, i) =>
			niva ? i * 10 : i,
		);
		if (niva) {
			face(-0.411, 0.995, -0.496, 0.056, "speed", -0.21, "км/ч", speed, 80);
			face(-0.281, 0.995, -0.496, 0.056, "rpm", -0.21, "×100 мин⁻¹", rpm, 40);
			face(
				-0.516,
				1.034,
				-0.49,
				0.024,
				"temp",
				-0.21,
				"°С",
				["50", "90", "130"],
				8,
			);
			face(-0.188, 1.034, -0.49, 0.024, "fuel", -0.21, "Б", ["0", "½", "1"], 8);
		} else if (classic) {
			face(-0.213, 0.851, -0.874, 0.043, "speed", -0.19, "км/ч", speed, 80);
			const combo = group(frame, -0.402, 0.851, -0.872);
			combo.rotation.x = -0.19;
			mesh(combo, new T.CircleGeometry(0.044, 70), m.seal);
			face(
				-0.402,
				0.871,
				-0.867,
				0.019,
				"temp",
				-0.19,
				"°С",
				["50", "90", "130"],
				8,
			);
			face(
				-0.402,
				0.831,
				-0.863,
				0.018,
				"fuel",
				-0.19,
				"Б",
				["0", "½", "1"],
				8,
			);
			extra = face(
				-0.515,
				0.965,
				-0.835,
				0.037,
				"rpm",
				-0.25,
				"×1000",
				rpm,
				40,
				true,
			);
			block(extra, m.seal, 0, -0.041, -0.023, 0.039, 0.037, 0.045, 0.006);
		} else {
			face(-0.401, 0.892, -0.694, 0.053, "rpm", -0.197, "×1000", rpm, 35);
			face(-0.265, 0.892, -0.694, 0.053, "speed", -0.197, "км/ч", speed, 50);
			face(
				-0.464,
				0.858,
				-0.681,
				0.019,
				"temp",
				-0.197,
				"°C",
				["50", "90", "130"],
				8,
			);
			face(
				-0.201,
				0.858,
				-0.681,
				0.019,
				"fuel",
				-0.197,
				"Б",
				["0", "½", "1"],
				8,
			);
			lcd = group(frame, -0.334, 0.861, -0.667);
			lcd.rotation.x = -0.197;
			const panel = group(frame, 0, 0.84, -0.59);
			panel.rotation.x = -0.19;
			for (const side of [-1, 1]) {
				const g = group(panel, side * 0.057, 0, 0);
				block(g, m.black, 0, 0, 0, 0.094, 0.084, 0.013, 0.006);
				for (let j = -3; j <= 3; j++)
					block(g, m.edge, 0, j * 0.01, 0.01, 0.09, 0.003, 0.009, 0.001);
				block(g, m.trim, 0, 0.002, 0.016, 0.027, 0.009, 0.012);
			}
			const warning = draw(128, 128, (g) => {
				g.fillStyle = "#241817";
				g.fillRect(0, 0, 128, 128);
				g.fillStyle = "#ff4728";
				g.textAlign = "center";
				g.font = "bold 114px Arial";
				g.fillText("△", 64, 98);
			});
			mesh(
				panel,
				new T.PlaneGeometry(0.022, 0.023),
				new T.MeshBasicMaterial({ map: warning }),
				0,
				0.003,
				0.013,
			);
		}
	}
	let panel;
	if (lcd) {
		panel = draw(640, 384, () => {});
		panel.minFilter = T.LinearFilter;
		panel.generateMipmaps = false;
		const screen = mesh(
			lcd,
			new T.PlaneGeometry(...(p.auto ? [0.078, 0.047] : [0.042, 0.024])),
			new T.MeshBasicMaterial({
				map: panel,
				transparent: true,
				depthWrite: false,
				toneMapped: false,
			}),
		);
		screen.name = "ClusterLCD";
		screen.renderOrder = 2;
	}
	let previous = "";
	return (b, dt, { hand, mode, signal, time, night }, heat, trip) => {
		const speed = Math.hypot(b.u, b.v) * 3.6;
		const state = {
			speed,
			rpm: b.on ? b.rpm : 0,
			fuel: b.tank.gauge,
			temp: heat,
		};
		for (const g of gauges) {
			const t = angle(p[g.key], state[g.key]);
			g.value =
				g.value == null
					? t
					: g.value +
						(t - g.value) * (1 - exp(-dt * (g.key === "fuel" ? 5 : 17)));
			g.node.rotation.z = g.offset * rad - g.value;
		}
		if (extra) extra.visible = !!cfg.auxTach;
		for (const mat of lights)
			mat.color
				.set(0xffffff)
				.lerp(tint, night * 0.9)
				.multiplyScalar(b.ignition ? 0.82 - 0.21 * night : 0.18);
		if (!panel) {
			odometer(
				b.odo,
				trip,
				!!signal && time % 1 < 0.49,
				mode === 2,
				b.tank.low,
				hand,
			);
			return;
		}
		const gear = b.park
			? "P"
			: b.gear < 0
				? "R"
				: !b.gear
					? "N"
					: (p.auto ? (b.manual ? "M" : "D") : "") + b.gear;
		computer?.(b, gear, night);
		const blink = time % 1 < 0.49;
		const warnings = [
			hand || b.park ? "(!)" : "",
			b.tank.low ? "FUEL" : "",
			b.abs ? "ABS" : "",
			b.tc ? "TC" : "",
			b.ignition && !b.on ? "BAT OIL" : "",
		]
			.filter(Boolean)
			.join(" ");
		const km = (b.odo / 1000).toFixed(1),
			daily = ((b.odo - trip) / 1000).toFixed(1);
		const id = [
			km,
			daily,
			gear,
			b.ignition,
			mode,
			blink ? signal : 0,
			warnings,
		].join("/");
		if (id === previous) return;
		previous = id;
		const ctx = panel.image.getContext("2d");
		ctx.clearRect(0, 0, 640, 384);
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		function label(str, x, y, size, color = p.accent, font = "Arial") {
			ctx.fillStyle = color;
			ctx.font = `bold ${size}px ${font}`;
			ctx.fillText(str, x, y);
		}
		ctx.fillStyle = "#0a0c0f";
		ctx.beginPath();
		ctx.roundRect(0, 0, 640, 384, p.auto ? 74 : 12);
		ctx.fill();
		if (b.ignition) {
			label(`${km} km`, 320, 60, 54);
			label(daily, 320, 127, 53);
			ctx.fillStyle = p.accent;
			ctx.fillRect(97, 95, 446, 4);
			label(gear, 320, 224, 91);
			if (mode)
				label(
					mode === 1 ? "◖≋" : "◖≡",
					131,
					226,
					64,
					mode === 1 ? "#83ed85" : "#56abff",
				);
			if (blink && (signal === -1 || signal === 2))
				label("◀", 56, 138, 68, "#67ff76");
			if (blink && (signal === 1 || signal === 2))
				label("▶", 584, 138, 68, "#67ff76");
		}
		label(
			warnings,
			320,
			323,
			Math.min(55, 940 / (warnings.length || 1)),
			"#ff6339",
		);
		panel.needsUpdate = true;
	};
}
