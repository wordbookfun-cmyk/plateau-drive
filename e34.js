import { mergeGeometries } from "/plateau-drive/three/examples/jsm/utils/BufferGeometryUtils.js";
import { vertices, indices } from "./e34-glove.js?v=5.1";
import { drawMirrors } from "./drive-cabin.js?v=5.1";
import * as T from "/plateau-drive/three/build/three.module.js";
import { RoundedBoxGeometry } from "/plateau-drive/three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { start, opening } from "./highway-model.js?v=5.1";
import { glasshouse } from "./e34-glass.js?v=5.1";
import { controls, headRig } from "./e34-view.js?v=5.1";
const { PI, sin, cos, abs, min, max, hypot } = Math,
	tau = 2 * PI,
	V = T.Vector3;
// Cockpit frame in metres, relative to the nominal eye. Local +Z points aft.
function place(parent, obj, x = 0, y = 0, z = 0) {
	parent.add(obj);
	obj.position.set(x, y, z);
	return obj;
}
function group(p, ...xyz) {
	return place(p, new T.Group(), ...xyz);
}
function mesh(p, geo, mat, ...xyz) {
	return place(p, new T.Mesh(geo, mat), ...xyz);
}
function block(p, m, x, y, z, w, h, d, r = 0.002) {
	return mesh(p, new RoundedBoxGeometry(w, h, d, window.ride.compact?1:2, r), m, x, y, z);
}
function round(p, m, x, y, z, r, d, r2 = r) {
	const a = mesh(p, new T.CylinderGeometry(r, r2, d, window.ride.compact?32:56), m, x, y, z);
	a.rotation.x = PI / 2;
	return a;
}
function ring(p, m, x, y, z, r, t) {
	return mesh(p, new T.TorusGeometry(r, t, window.ride.compact?7:10, window.ride.compact?52:88), m, x, y, z);
}
function line(p, m, r, points) {
	const c = new T.CatmullRomCurve3(points.map((v) => new V(...v)));
	return mesh(p, new T.TubeGeometry(c, points.length * 4, r, 8), m);
}
function shape(points, smooth = true) {
	const s = new T.Shape();
	s.moveTo(...points[0]);
	if (smooth)
		s.splineThru(
			[...points.slice(1), points[0]].map((v) => new T.Vector2(...v)),
		);
	else for (const v of points.slice(1)) s.lineTo(...v);
	s.closePath();
	return s;
}
function mold(p, m, points, z, d, r = 0.003, smooth = true) {
	return mesh(
		p,
		new T.ExtrudeGeometry(shape(points, smooth), {
			depth: d,
			bevelSize: r,
			bevelThickness: r,
			bevelSegments: window.ride.compact?2:4,
			curveSegments: 3,
		}),
		m,
		0,
		0,
		z,
	);
}
function sheet(p, m, n, k, fn) {
	const g = new T.PlaneGeometry(1, 1, n, k),
		a = g.attributes.position,
		u = g.attributes.uv;
	for (let i = 0; i < a.count; i++) a.setXYZ(i, ...fn(u.getX(i), u.getY(i)));
	g.computeVertexNormals();
	return mesh(p, g, m);
}
function draw(w, h, fn) {
	const c = document.createElement("canvas");
	c.width = w;
	c.height = h;
	fn(c.getContext("2d"), w, h);
	const tex = new T.CanvasTexture(c);
	tex.colorSpace = T.SRGBColorSpace;
	tex.anisotropy = 4;
	return tex;
}
function graphic(p, m, x, y, z, w, h) {
	return mesh(p, new T.PlaneGeometry(w, h), m, x, y, z);
}
function unlit(map) {
	return new T.MeshBasicMaterial({
		map,
		transparent: true,
		depthWrite: false,
		toneMapped: false,
	});
}
function noise() {
	let seed = 432;
	const tex = draw(512, 512, (c, w, h) => {
		const d = c.createImageData(w, h);
		for (let i = 0; i < d.data.length; i += 4) {
			seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
			const v = 162 + (seed >>> 24) * 0.36;
			d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
			d.data[i + 3] = 255;
		}
		c.putImageData(d, 0, 0);
	});
	tex.wrapS = tex.wrapT = T.RepeatWrapping;
	return tex;
}
function materials() {
	const local = new T.Matrix4(),
		wash = { value: 0 },
		dusk = { value: 0 },
		amber = { value: 1 };
	const grain = noise(),
		list = [];
	function surface(color, roughness, scale = 0, metalness = 0) {
		const m = new T.MeshStandardMaterial({
			color,
			roughness,
			metalness,
			side: T.DoubleSide,
			envMapIntensity: 0.28,
		});
		{
			// Project leather grain in part-local space, independent of the extrusion UVs.
			m.onBeforeCompile = (s) => {
				s.uniforms.grainScale = { value: scale };
				s.uniforms.wash = wash;
				s.uniforms.dusk = dusk;
				s.uniforms.amber = amber;
				s.uniforms.pebble = { value: grain };
				s.uniforms.cabinLocal = { value: local };
				s.vertexShader =
					"uniform mat4 cabinLocal; varying vec3 cp;varying vec3 grainP;\n" +
					s.vertexShader.replace(
						"#include <begin_vertex>",
						"#include <begin_vertex>\ngrainP=position;cp=(cabinLocal*modelMatrix*vec4(position,1.)).xyz;",
					);
				s.fragmentShader =
					"uniform float grainScale,dusk,amber,wash;uniform sampler2D pebble;varying vec3 cp;varying vec3 grainP;\n" +
					s.fragmentShader
						.replace(
							"#include <color_fragment>",
							`#include <color_fragment>
 float grainV=texture2D(pebble,(grainP.xy+grainP.z*vec2(.74,-.65))*grainScale).r-.65;
 diffuseColor.rgb*=1.+grainV*.48;`,
						)
						.replace(
							"#include <normal_fragment_maps>",
							`#include <normal_fragment_maps>
 normal=normalize(normal+vec3(dFdx(grainV),dFdy(grainV),0.)*.26);`,
						)
						.replace(
							"#include <opaque_fragment>",
							`float ao=.15+.8*smoothstep(-.68,-.16,cp.y);
 float floorMask=1.-smoothstep(-.68,-.49,cp.y);
 float footLight=.06+.17*exp(-16.*pow(abs(cp.x+.08),2.))+.18*exp(-22.*pow(abs(cp.x-.84),2.));
 ao+=floorMask*footLight;
 ao*=1.-.61*exp(-dot(cp.xy-vec2(0.,-.285),cp.xy-vec2(0.,-.285))*26.)*smoothstep(.59,.75,-cp.z);
 ao*=1.-.5*exp(-abs(cp.x-.37)*7.)*exp(-abs(cp.y+.49)*7.);
 // Local light spill from the instrument binnacle and the centre stack.
 vec3 dial=(cp-vec3(0.,-.224,-.818))*vec3(5.,10.,3.7);
 vec3 radio=(cp-vec3(.348,-.369,-.73))*vec3(7.,6.,5.);
 float bounce=exp(-dot(dial,dial))+.52*exp(-dot(radio,radio));
 float skyEdge=smoothstep(-.32,-.165,cp.y)*smoothstep(.12,.8,normal.y);
 outgoingLight+=floorMask*diffuseColor.rgb*.1;
 vec2 under=cp.xz-vec2(-.06,-.62);
 float shadow=smoothstep(.56,.72,-cp.z)*.54+.28*exp(-dot(under,under)*22.);
 outgoingLight*=1.-floorMask*shadow*smoothstep(.64,.74,-cp.z);
 outgoingLight*=1.-floorMask*.51*smoothstep(.78,.85,-cp.y)*exp(-dot(under,under)*28.);
 
 outgoingLight*=ao*mix(1.,.24+.43*skyEdge,dusk);
 float upper=smoothstep(-.42,-.16,cp.y)*(1.-smoothstep(-.12,.09,cp.y));
 outgoingLight+=wash*upper*(.05+.95*skyEdge)*diffuseColor.rgb*vec3(.68,.39,.18);
 outgoingLight+=dusk*amber*bounce*vec3(.013,.0023,.00038)*ao;
 #include <opaque_fragment>`,
						);
			};
			m.customProgramCacheKey = () => "e34-surface";
		}
		list.push([m, m.color.clone()]);
		return m;
	}
	const wood = surface(0x714332, 0.31);
	wood.map = draw(512, 64, (c, w, h) => {
		for (let j = 0; j < h; j++)
			for (let i = 0; i < w; i++) {
				const f =
					j + 0.8 * sin(i * 0.043 + j * 0.04) + sin(i * 0.009 + j * 0.13) * 2;
				const v =
					183 +
					23 * sin(f * 1.31) +
					32 * sin(f * 0.47) +
					15 * sin(i * 7.34 + f * 5);
				c.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
				c.fillRect(i, j, 1, 1);
			}
	});
	return {
		local,
		wash,
		dusk,
		amber,
		surface,
		list,
		wood,
		top: surface(0x303236, 0.84, 2.1),
		trim: surface(0x282b2f, 0.79, 2),
		skin: surface(0x222428, 0.49, 1.55),
		hub: surface(0x26282b, 0.7, 1.8),
		seat: surface(0x414149, 0.84, 1.4),
		felt: surface(0x535457, 0.93, 1.3),
		seal: surface(0x151719, 0.87),
		black: surface(0x0a0c0f, 0.94),
		edge: surface(0x38393a, 0.52),
		metal: surface(0x969896, 0.35, 0, 0.65),
		thread: surface(0x55504c, 0.88),
	};
}
function inscriptions() {
	const list = [],
		halos = [];
	function face(p, x, y, z, w, h, painter, lit = true) {
		const mat = unlit(
			draw(window.ride.compact?256:512, Math.max(48, Math.round(((window.ride.compact?256:512) * h) / w)), (ctx, W, H) => {
				ctx.scale(W, H);
				ctx.textAlign = "center";
				ctx.textBaseline = "middle";
				ctx.fillStyle = "#fff";
				ctx.strokeStyle = "#fff";
				painter(ctx);
			}),
		);
		list.push({ mat, lit });
		// Blur the actual markings so the glow follows the numbers and legends.
		if (lit && w > 0.06) {
			const halo = unlit(
				draw(window.ride.compact?128:256, Math.max(32, Math.round(((window.ride.compact?128:256) * h) / w)), (c, W, H) => {
					for (const blur of [3, 10]) {
						c.filter = "blur(" + blur + "px)";
						c.drawImage(mat.map.image, 0, 0, W, H);
					}
				}),
			);
			halo.color.set(0xff6015);
			halo.blending = T.AdditiveBlending;
			graphic(p, halo, x, y, z + 0.00015, w, h);
			halos.push(halo);
		}
		return graphic(p, mat, x, y, z, w, h);
	}
	function label(p, x, y, z, w, h, str, lit = true) {
		return face(
			p,
			x,
			y,
			z,
			w,
			h,
			(c) => {
				c.scale(1, w / h);
				c.font = "bold " + (0.73 * h) / w + "px Arial";
				c.fillText(str, 0.5, (0.54 * h) / w, 0.97);
			},
			lit,
		);
	}
	return {
		face,
		label,
		light(n, gain) {
			for (const halo of halos) halo.opacity = Math.min(1, n * gain * 0.88);
			for (const { mat, lit } of list)
				mat.color
					.set(lit ? 0xff782b : 0x191e29)
					.lerp(new T.Color(0xdddcd6), 1 - n)
					.multiplyScalar(lit ? gain * (1 + n * 0.72) : 0.62);
		},
	};
}
// Two independent major dials, auxiliary gauges, separate pointers and telltales.
function binnacle(p, m, print) {
	const g = group(p, 0, -0.222, -0.845);
	g.rotation.x = -0.23;
	g.scale.set(0.94, 0.89, 1);
	const cap = [
		[-0.211, -0.068],
		[-0.212, 0.013],
		[-0.177, 0.068],
		[-0.116, 0.088],
		[0, 0.096],
		[0.115, 0.088],
		[0.175, 0.068],
		[0.207, 0.021],
		[0.21, -0.067],
		[0.178, -0.083],
		[-0.18, -0.083],
	];
	const arch = cap.slice(0, 9);
	const curve = new T.CatmullRomCurve3(arch.map(([x, y]) => new V(x, y, 0)));
	sheet(g, m.top, 84, 28, (u, v) => {
		const a = curve.getPoint(u);
		return [
			a.x * (1 - 0.09 * v),
			a.y + 0.013 - 0.125 * v * v,
			0.108 - 0.39 * v,
		];
	});
	const brow = arch.map(([x, y]) => [x, y + 0.003, 0.109]);
	line(g, m.top, 0.012, brow);
	line(
		g,
		m.seal,
		0.004,
		brow.map(([x, y, z]) => [x * 0.98, y - 0.011, z - 0.003]),
	);
	sheet(g, m.seal, 84, 4, (u, v) => {
		const a = curve.getPoint(u);
		return [a.x * 0.98, a.y - 0.006, 0.103 * v];
	});
	mold(g, m.black, cap, -0.05, 0.05, 0.001);
	const needles = [];
	function gauge(x, y, r, title, div, major, small = false) {
		const z = 0.005;
		round(g, m.seal, x, y, z, r + 0.003, 0.009);
		ring(g, m.edge, x, y, 0.012, r + 0.001, 0.0011);
		ring(g, m.black, x, y, 0.011, r - 0.001, 0.0017);
		const a0 = small ? -1.15 : -2.28;
		print.face(g, x, y, 0.011, r * 2, r * 2, (c) => {
			c.translate(0.5, 0.5);
			c.scale(0.5, 0.5);
			for (let i = 0; i <= div * major; i++) {
				const a = a0 - (2 * a0 * i) / (major * div),
					big = i % div === 0;
				c.save();
				c.rotate(a);
				if (title === "1/min × 1000" && i >= div * 6.4) c.fillStyle = "#ef321c";
				if (title === "°C" && (i < 2 || i >= major * div - 1))
					c.fillStyle = i < 2 ? "#39aaff" : "#ff4028";
				const w = big ? 0.023 : 0.012;
				c.fillRect(-w / 2, -0.91, w, big ? 0.148 : 0.073);
				c.restore();
				if (big) {
					const text =
						title === "km/h"
							? String((i / div) * 20)
							: small
								? title === "L"
									? ["0", "20", "40", "60", "80"][i / div]
									: ""
								: String(i / div);
					c.font =
						"bold " +
						(small ? 0.18 : title === "km/h" ? 0.143 : 0.176) +
						"px Arial";
					c.fillText(
						text,
						sin(a) * 0.641,
						-cos(a) * 0.641,
						small ? 0.36 : 0.181,
					);
				}
			}
			c.font = "bold " + (small ? 0.22 : 0.115) + "px Arial";
			c.fillText(title, 0, small ? 0.39 : 0.29);
			if (!small && x > 0) {
				for (let i = 0; i <= 20; i++) {
					c.save();
					c.rotate((i - 10) * 0.056);
					c.fillRect(0, 0.82, 0.012, i % 5 ? 0.045 : 0.095);
					c.restore();
				}
				c.font = ".098px Arial";
				c.fillText("30    20    10     0", 0, 0.68);
			}
		});
		const arm = group(g, x, y, 0.015);
		const paint = new T.MeshBasicMaterial({
			color: 0xffeee1,
			toneMapped: false,
		});
		mold(
			arm,
			paint,
			[
				[-0.0014, -0.009],
				[0.0014, -0.009],
				[0.0005, r * 0.9],
				[-0.0005, r * 0.9],
			],
			0,
			0.0007,
			0.00016,
			false,
		);
		round(g, m.black, x, y, 0.018, small ? 0.004 : 0.007, 0.006);
		round(g, m.edge, x, y, 0.021, small ? 0.003 : 0.005, 0.001);
		needles.push({ arm, paint, a0, value: 0 });
	}
	gauge(-0.065, 0.001, 0.06, "km/h", 4, 13);
	gauge(0.065, 0.001, 0.06, "1/min × 1000", 5, 7);
	gauge(-0.154, -0.019, 0.027, "L", 2, 4, true);
	gauge(0.154, -0.019, 0.027, "°C", 3, 4, true);
	const lcd = draw(768, 92, () => {}),
		lm = unlit(lcd);
	graphic(g, lm, 0, -0.062, 0.012, 0.159, 0.019);
	const icons = ["◀", "▶", "( ! )", "ABS", "▰≡", "▣", "⛽"].map((s, i) => {
		const mat = unlit(
			draw(128, 72, (c) => {
				c.fillStyle = [
					"#52ff63",
					"#52ff63",
					"#ff3219",
					"#ffa12a",
					"#55aaff",
					"#ff3518",
					"#ff9e22",
				][i];
				c.font = "bold 54px Arial";
				c.textAlign = "center";
				c.fillText(s, 64, 55, 125);
			}),
		);
		graphic(
			g,
			mat,
			[-0.099, 0.099, -0.109, 0.109, 0, -0.14, -0.168][i],
			[0.058, 0.058, -0.063, -0.063, 0.044, -0.063, -0.054][i],
			0.024,
			0.027,
			0.015,
		);
		return mat;
	});
	const lens = new T.MeshPhysicalMaterial({
		color: 0x485665,
		roughness: 0.21,
		transparent: true,
		opacity: 0.054,
		depthWrite: false,
		clearcoat: 0.14,
		envMapIntensity: 0.24,
	});
	mold(g, lens, cap, 0.025, 0.001, 0.0002);
	let last = "";
	return (b, dt, n, gain, mode, signal, time, hand, heat) => {
		const values = [
			(hypot(b.u, b.v) * 3.6) / 260,
			b.rpm / 7000,
			b.tank.gauge,
			heat,
		];
		needles.forEach((a, i) => {
			a.value +=
				(max(0, min(1, values[i])) - a.value) * (1 - Math.exp(-dt * 12));
			a.arm.rotation.z = a.a0 * (2 * a.value - 1);
			a.paint.color
				.set(0xfff6e9)
				.lerp(new T.Color(0xff672c), n)
				.multiplyScalar(gain);
		});
		const blink = time % 1 < 0.49;
		const states = [
			blink && (signal === -1 || signal === 2),
			blink && signal > 0,
			hand,
			b.abs,
			mode === 2,
			!b.on,
			b.ignition && b.tank.low,
		];
		icons.forEach((a, i) => {
			a.opacity = states[i] ? 1 : 0.055;
		});
		const key = [Math.floor(b.odo / 100), b.gear, b.manual, b.on].join();
		if (key !== last) {
			const c = lcd.image.getContext("2d");
			c.fillStyle = "#160e08";
			c.fillRect(0, 0, 768, 92);
			c.fillStyle = "#ff8939";
			c.font = "bold 71px monospace";
			c.fillText(
				String(Math.floor(b.odo / 1000)).padStart(6, "0") +
					"  " +
					(b.odo / 1000).toFixed(1) +
					"  " +
					(b.gear < 0
						? "R"
						: b.gear === 0
							? "N"
							: (b.manual ? "M" : "D") + b.gear),
				18,
				73,
				740,
			);
			lcd.needsUpdate = true;
			last = key;
		}
		lm.color.setScalar(gain);
	};
}
function steering(p, m, print) {
	const col = group(p, 0, -0.281, -0.558);
	col.rotation.x = -0.245;
	round(col, m.black, 0, 0, -0.112, 0.033, 0.16, 0.039);
	block(col, m.trim, 0, -0.026, -0.129, 0.132, 0.123, 0.174, 0.029);
	for (const s of [-1, 1]) {
		line(col, m.seal, 0.009, [
			[0, 0, -0.092],
			[s * 0.085, 0.006, -0.082],
			[s * 0.155, 0.029, -0.061],
			[s * 0.205, 0.04, -0.045],
		]);
		const sw = group(col, s * 0.194, 0.04, -0.047);
		sw.rotation.z = s * 0.13;
		sw.rotation.y = -s * 0.23;
		block(sw, m.trim, 0, 0, 0, 0.072, 0.033, 0.038, 0.009);
		block(sw, m.seal, s * 0.031, 0, 0, 0.012, 0.035, 0.039, 0.004);
		print.label(
			sw,
			0,
			0.006,
			0.0192,
			0.048,
			0.012,
			s < 0 ? "◀   ▷≡   ▶" : "II    I    0",
			false,
		);
		print.label(
			sw,
			0,
			-0.007,
			0.0192,
			0.047,
			0.011,
			s < 0 ? "BC     ↕" : "INT   ◠",
			false,
		);
	}
	const wheel = group(col);
	// Vary rim thickness near the spoke roots. Oval section, recessed lacing.
	sheet(wheel, m.skin, 180, 26, (u, v) => {
		const a = u * tau,
			b = v * tau,
			t = 0.0148 + 0.0035 * Math.exp(-((abs(sin(a)) - 0.41) ** 2) / 0.013);
		const r = 0.184 + t * cos(b);
		return [r * cos(a), r * sin(a), t * 1.18 * sin(b)];
	});
	const stitch = [];
	for (let i = 0; i < 212; i++)
		for (const [off, r, z] of [
			[0, 0.168, 0.007],
			[0.65, 0.172, 0.012],
		]) {
			const a = ((i + off) * tau) / 212;
			stitch.push(r * sin(a), r * cos(a), z);
		}
	wheel.add(
		new T.LineSegments(
			new T.BufferGeometry().setAttribute(
				"position",
				new T.Float32BufferAttribute(stitch, 3),
			),
			new T.LineBasicMaterial({ color: 0x6c6561 }),
		),
	);
	for (const s of [-1, 1]) {
		const pts = [
			[0.048, 0.066],
			[0.106, 0.058],
			[0.165, 0.081],
			[0.174, 0.053],
			[0.12, 0.009],
			[0.111, -0.018],
			[0.124, -0.041],
			[0.169, -0.066],
			[0.152, -0.098],
			[0.094, -0.067],
			[0.05, -0.062],
		];
		mold(
			wheel,
			m.skin,
			pts.map(([x, y]) => [s * x, y]),
			-0.031,
			0.027,
			0.006,
		);
		for (const k of [-1, 1]) {
			const a = group(wheel, s * 0.137, k * 0.057, 0.003);
			a.rotation.z = k * s * 0.42;
			block(a, m.hub, 0, 0, 0, 0.043, 0.031, 0.01, 0.004);
			for (let j = -1; j < 2; j++)
				for (let i = -2; i <= 2; i++)
					round(a, m.edge, i * 0.0065, j * 0.006, 0.005, 0.00155, 0.001);
		}
	}
	const pad = [
		[-0.123, 0.056],
		[-0.066, 0.078],
		[0, 0.083],
		[0.066, 0.078],
		[0.123, 0.056],
		[0.099, 0.011],
		[0.099, -0.023],
		[0.119, -0.058],
		[0.057, -0.078],
		[0, -0.082],
		[-0.057, -0.078],
		[-0.119, -0.058],
		[-0.099, -0.023],
		[-0.099, 0.011],
	].map(([x, y]) => [x * 0.92, y * 0.77]);
	mold(wheel, m.black, pad, -0.049, 0.04, 0.009);
	mold(wheel, m.hub, pad, -0.002, 0.02, 0.008);
	const inner = pad.map(([x, y]) => [x * 0.925, y * 0.902]);
	mold(wheel, m.seal, inner, 0.026, 0.001, 0.001);
	mold(wheel, m.hub, inner, 0.027, 0.001, 0.00055);
	ring(wheel, m.seal, 0, 0, 0.029, 0.032, 0.0018);
	round(wheel, m.skin, 0, 0, 0.028, 0.03, 0.004);
	// Unbranded embossed horn insert.
	ring(wheel, m.edge, 0, 0, 0.031, 0.022, 0.0009);
	ring(wheel, m.edge, 0, 0, 0.031, 0.028, 0.0006);
	for (const s of [-1, 1])
		line(wheel, m.edge, 0.0006, [
			[s * 0.021, 0, 0.031],
			[0, 0, 0.031],
			[0, 0.021 * s, 0.031],
		]);
	print.label(wheel, 0, -0.045, 0.0292, 0.053, 0.007, "S R S   AIRBAG", false);
	return { col, wheel };
}
function vent(p, m, x, y, z, width, height) {
	const g = group(p, x, y, z);
	block(g, m.seal, 0, 0, 0, width + 0.007, height + 0.006, 0.013, 0.005);
	block(g, m.black, 0, 0, 0.005, width, height, 0.009, 0.003);
	for (let i = -3; i <= 3; i++) {
		block(
			g,
			m.trim,
			(i * width) / 8,
			0,
			0.011,
			0.0014,
			height * 0.9,
			0.004,
			0.0007,
		);
		block(
			g,
			m.trim,
			0,
			(i * height) / 8,
			0.015,
			width * 0.97,
			0.0023,
			0.008,
			0.0009,
		).rotation.x = -0.16;
	}
	block(g, m.trim, 0, 0, 0.021, 0.027, 0.007, 0.01, 0.002);
	block(g, m.metal, 0, 0.001, 0.026, 0.019, 0.00085, 0.001);
}
function dash(p, m, print) {
	// Continuous soft pad swept between the door tops, with an open instrument well.
	const fac = (x) =>
		-0.763 +
		0.084 * Math.exp(-((x - 0.38) ** 2) / 0.042) +
		0.075 * (x - 0.38) ** 2;
	for (const [l, r] of [
		[-0.48, -0.18],
		[0.18, 1.23],
	]) {
		sheet(p, m.top, 76, 48, (u, v) => {
			const x = l + (r - l) * u,
				t = v * 1.57;
			return [
				x,
				-0.205 - 0.116 * (1 - sin(t)) ** 3 - 0.027 * (x - 0.23) ** 2,
				fac(x) - 0.46 * (1 - cos(t)),
			];
		});
	}
	block(p, m.trim, 0.37, -0.426, -0.934, 1.71, 0.282, 0.385, 0.058);
	block(p, m.black, 0.005, -0.313, -0.79, 0.445, 0.057, 0.167, 0.01);
	for (const x of [-0.276, 0.01, 0.305, 0.685, 0.97]) {
		const v = group(p, x, -0.222 - 0.022 * (x - 0.23) ** 2, -0.925);
		v.rotation.x = -PI / 2;
		vent(v, m, 0, 0, 0, x === 0.305 ? 0.253 : 0.177, 0.053);
	}
	block(p, m.seal, 0.029, -0.252, -1.054, 0.524, 0.081, 0.238, 0.039);
	const driver = group(p, -0.279, -0.277, -0.701);
	driver.rotation.y = 0.135;
	// Radiused dash end cap and the recessed shut line against the door seal.
	block(driver, m.top, -0.083, -0.031, -0.061, 0.024, 0.169, 0.111, 0.012);
	block(driver, m.seal, -0.092, -0.021, -0.064, 0.006, 0.128, 0.095, 0.003);
	block(driver, m.edge, -0.081, -0.006, 0.002, 0.003, 0.09, 0.003, 0.0014);
	block(driver, m.black, 0.004, -0.061, -0.021, 0.174, 0.009, 0.058, 0.003);
	block(driver, m.wood, 0.004, -0.08, -0.023, 0.174, 0.034, 0.052, 0.005);
	block(driver, m.trim, 0.004, -0.127, -0.037, 0.175, 0.072, 0.076, 0.012);
	block(driver, m.top, 0.006, 0, -0.041, 0.173, 0.117, 0.1, 0.016);
	block(driver, m.seal, -0.025, 0, 0.008, 0.108, 0.087, 0.014, 0.009);
	block(driver, m.black, -0.025, 0, 0.015, 0.096, 0.075, 0.004, 0.003);
	for (let i = -3; i <= 3; i++) {
		block(driver, m.trim, -0.025 + i * 0.011, 0, 0.018, 0.0018, 0.071, 0.003);
		block(
			driver,
			m.edge,
			-0.025,
			i * 0.009,
			0.021,
			0.093,
			0.0027,
			0.007,
			0.001,
		).rotation.x = -0.31;
	}
	block(driver, m.trim, -0.026, 0, 0.026, 0.031, 0.009, 0.008);
	block(driver, m.metal, -0.026, 0.001, 0.03, 0.021, 0.001, 0.001);
	block(driver, m.trim, 0.035, 0, 0.019, 0.012, 0.063, 0.012, 0.004);
	for (let i = -6; i <= 6; i++)
		block(driver, m.edge, 0.035, i * 0.004, 0.026, 0.01, 0.001, 0.002);
	block(driver, m.black, 0.065, 0, 0.01, 0.052, 0.081, 0.01);
	round(driver, m.edge, 0.066, 0, 0.022, 0.021, 0.02);
	block(driver, m.seal, 0.066, 0, 0.036, 0.012, 0.042, 0.017);
	print.label(driver, 0.064, 0.029, 0.016, 0.046, 0.011, "0   ☼    ≡");
	const panel = group(p, 0.372, -0.278, -0.671);
	panel.rotation.set(-0.127, -0.206, 0, "YXZ");
	const profile = [
		[-0.162, 0.057],
		[-0.13, 0.066],
		[0.126, 0.065],
		[0.16, 0.046],
		[0.162, -0.056],
		[0.142, -0.284],
		[-0.14, -0.284],
		[-0.163, -0.053],
	];
	mold(panel, m.trim, profile, -0.161, 0.148, 0.01, false);
	block(panel, m.black, 0, -0.104, 0, 0.305, 0.337, 0.024, 0.011);
	for (const s of [-1, 1]) vent(panel, m, s * 0.07, 0.01, 0.008, 0.117, 0.072);
	for (const x of [-0.14, 0, 0.14]) {
		block(panel, m.edge, x, 0.01, 0.018, 0.014, 0.062, 0.016, 0.005);
		for (let j = -6; j <= 6; j++)
			block(panel, m.black, x, 0.01 + j * 0.004, 0.026, 0.012, 0.0013, 0.002);
		block(panel, m.metal, x, 0.022, 0.027, 0.01, 0.002, 0.001);
	}
	for (let i = -3; i <= 3; i++) {
		const x = i * 0.041;
		block(panel, m.trim, x, -0.051, 0.016, 0.038, 0.031, 0.015, 0.004);
		print.label(
			panel,
			x,
			-0.051,
			0.024,
			0.029,
			0.016,
			["▤", "ASC", "▥", "▲", "◉", "S", "▥"][i + 3],
		);
	}
	block(
		panel,
		new T.MeshBasicMaterial({ color: 0xbc240d }),
		0,
		-0.051,
		0.024,
		0.031,
		0.022,
		0.001,
	);
	print.label(panel, 0, -0.051, 0.0255, 0.02, 0.016, "△");
	const radio = group(panel, -0.047, -0.106, 0.016);
	block(radio, m.seal, 0, 0, 0, 0.198, 0.069, 0.014);
	round(radio, m.edge, -0.081, 0.003, 0.011, 0.011, 0.013);
	print.label(radio, -0.081, 0.023, 0.008, 0.026, 0.008, "VOL");
	block(radio, m.black, 0.011, 0.018, 0.009, 0.121, 0.014, 0.003);
	print.label(radio, 0.013, 0.018, 0.011, 0.111, 0.01, "◀   BMW  BUSINESS   ▶");
	print.label(radio, 0.009, -0.001, 0.009, 0.106, 0.015, "FM     101.6     ST");
	for (let i = 0; i < 8; i++) {
		const x = (i - 3.5) * 0.023;
		block(radio, m.edge, x, -0.022, 0.009, 0.021, 0.012, 0.007);
		print.label(
			radio,
			x,
			-0.022,
			0.013,
			0.015,
			0.009,
			["◀", "1", "2", "3", "4", "5", "6", "▶"][i],
		);
	}
	for (let i = 0; i < 12; i++) {
		const x = 0.071 + (i % 4) * 0.021,
			y = -0.097 - Math.floor(i / 4) * 0.016;
		block(panel, m.trim, x, y, 0.017, 0.018, 0.014, 0.013);
		print.label(
			panel,
			x,
			y,
			0.024,
			0.014,
			0.008,
			[
				"1000",
				"100",
				"10",
				"1",
				"TEMP",
				"RANGE",
				"TIMER",
				"AVG",
				"SET",
				"km",
				"Ø",
				"S/R",
			][i],
		);
	}
	print.label(panel, 0.102, -0.079, 0.015, 0.076, 0.013, "CHECK  CONTROL");
	for (let s = -1; s <= 1; s++) {
		const x = 0.095 * s,
			y = -0.196;
		round(panel, m.seal, x, y, 0.022, 0.043, 0.019);
		print.face(panel, x, y, 0.032, 0.085, 0.085, (c) => {
			c.translate(0.5, 0.5);
			for (let i = 0; i <= 26; i++) {
				c.save();
				c.rotate(-2.2 + (4.4 * i) / 26);
				c.fillStyle = !s
					? "white"
					: i < 10
						? "#297af9"
						: i > 16
							? "#ff351b"
							: "white";
				c.fillRect(-0.009, -0.49, 0.018, 0.068);
				c.restore();
			}
		});
		const dial = group(panel, x, y, 0.041);
		dial.rotation.z = 0.55 * s - 0.27;
		round(dial, m.trim, 0, 0, 0, 0.03, 0.019, 0.035);
		block(dial, m.edge, 0, 0, 0.012, 0.009, 0.053, 0.007);
		block(dial, m.metal, 0, 0.021, 0.016, 0.005, 0.009, 0.002);
	}
	for (const y of [-0.252, -0.27]) {
		block(panel, m.black, 0, y, 0.014, 0.253, 0.014, 0.013);
		for (let i = 0; i < 25; i++)
			block(panel, m.edge, (i - 12) * 0.009, y, 0.021, 0.001, 0.006, 0.001);
		block(
			panel,
			m.trim,
			y === -0.252 ? 0.036 : -0.063,
			y,
			0.027,
			0.031,
			0.013,
			0.023,
		);
	}
	const passenger = group(p, 0.825, -0.322, -0.708);
	passenger.rotation.y = -0.095;
	block(passenger, m.trim, 0, -0.087, -0.048, 0.579, 0.177, 0.121, 0.029);
	block(passenger, m.black, 0, 0, 0, 0.602, 0.06, 0.02, 0.01);
	block(passenger, m.wood, 0, 0, 0.01, 0.591, 0.045, 0.007, 0.003);
	block(passenger, m.metal, 0, -0.025, 0.011, 0.588, 0.002, 0.002);
	block(passenger, m.black, -0.027, -0.064, 0.016, 0.124, 0.043, 0.012, 0.006);
	block(passenger, m.trim, -0.027, -0.061, 0.024, 0.117, 0.029, 0.014, 0.005);
	round(passenger, m.metal, 0.008, -0.061, 0.032, 0.008, 0.003);
	block(passenger, m.top, 0.213, 0.067, -0.042, 0.149, 0.091, 0.085, 0.012);
	vent(passenger, m, 0.213, 0.067, 0.003, 0.118, 0.063);

	const tunnel = group(p, 0.38, -0.565, -0.395);
	tunnel.rotation.x = -1.43;
	block(tunnel, m.wood, 0, 0, 0, 0.29, 0.401, 0.021, 0.011);
	block(tunnel, m.seal, 0, 0, 0.013, 0.177, 0.176, 0.03, 0.014);
	return gearbox(tunnel, m);
}

function gearbox(tunnel, m) {
	tunnel.updateMatrix();
	const stick = group(tunnel, 0, 0, 0.03);
	const boot = sheet(tunnel, m.skin, 64, 16, (u, v) => {
		const a = u * tau,
			r =
				0.081 -
				0.064 * v +
				0.004 * sin(15 * v + 2 * cos(a)) +
				0.003 * cos(7 * a);
		return [r * cos(a), r * sin(a), 0.029 + 0.085 * v];
	});
	boot.userData.deforms = true;
	const pos = boot.geometry.attributes.position,
		base = pos.array.slice();
	round(stick, m.trim, 0, 0, 0.093, 0.014, 0.072);
	round(stick, m.edge, 0, 0, 0.108, 0.018, 0.006);
	const knob = mesh(
		stick,
		new T.LatheGeometry(
			[
				[0.013, 0.103],
				[0.018, 0.111],
				[0.028, 0.125],
				[0.034, 0.144],
				[0.033, 0.156],
				[0.028, 0.166],
				[0.023, 0.17],
				[0.021, 0.17],
			].map(([r, y]) => new T.Vector2(r, y)),
			64,
		),
		m.skin,
	);
	knob.rotation.x = PI / 2;
	const pattern = draw(512, 512, (c) => {
		c.fillStyle = "#141518";
		c.fillRect(0, 0, 512, 512);
		c.strokeStyle = c.fillStyle = "#ede7d9";
		c.lineWidth = 9;
		c.font = "600 78px Arial";
		c.textAlign = "center";
		c.textBaseline = "middle";
		for (const [i, label] of ["R", "1", "3", "5"].entries()) {
			const x = 97 + 106 * i;
			c.fillText(label, x, 145);
			if (i === 1 || i === 2) c.fillText(i === 1 ? "2" : "4", x, 365);
			c.beginPath();
			c.moveTo(x, 195);
			c.lineTo(x, i === 1 || i === 2 ? 313 : 254);
			c.stroke();
		}
		c.fillRect(93, 250, 326, 9);
	});
	const enamel = new T.MeshStandardMaterial({
		map: pattern,
		roughness: 0.34,
		bumpMap: pattern,
		bumpScale: -0.00025,
	});
	round(stick, m.black, 0, 0, 0.168, 0.022, 0.003);
	ring(stick, m.edge, 0, 0, 0.1699, 0.021, 0.0011);
	mesh(stick, new T.CircleGeometry(0.021, 64), enamel, 0, 0, 0.16965);
	const gate = [
		[0, 0],
		[-0.18, 0.21],
		[-0.18, -0.21],
		[0, 0.21],
		[0, -0.21],
		[0.18, 0.21],
	];
	const slot = (g) => (g === -1 ? [-0.33, 0.21] : gate[g]);
	const ease = T.MathUtils.smoothstep;
	const grip = new V();
	let last, from, to, lastX, lastY;
	return (gear, phase) => {
		if (last !== gear) {
			from = last === undefined || phase >= 1 ? slot(gear) : slot(last);
			to = slot(gear);
			last = gear;
		}
		const x = T.MathUtils.lerp(from[0], to[0], ease(phase, 0.41, 0.55)),
			y =
				from[1] * (1 - ease(phase, 0.29, 0.43)) +
				to[1] * ease(phase, 0.53, 0.7);
		stick.rotation.set(-y, x, 0);
		if (x !== lastX || y !== lastY) {
			lastX = x;
			lastY = y;
			for (let j = 0; j < pos.count; j++) {
				const i = j * 3,
					h = base[i + 2] - 0.029;
				pos.setXYZ(j, base[i] + h * x, base[i + 1] + h * y, base[i + 2]);
			}
			pos.needsUpdate = true;
			boot.geometry.computeVertexNormals();
		}
		stick.updateMatrix();
		return grip
			.set(0, 0, 0.145)
			.applyMatrix4(stick.matrix)
			.applyMatrix4(tunnel.matrix);
	};
}

// A single continuous leather shell, mirrored across the steering column.
function drivingGlove() {
	const unpack = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
	const packed = new Int16Array(unpack(vertices)),
		geo = new T.BufferGeometry();
	const xyz = [],
		rgb = [],
		open = [],
		knob = [];
	for (let i = 0; i < packed.length; i += 4) {
		const x = packed[i] * 0.00001,
			y = packed[i + 1] * 0.00001,
			z = packed[i + 2] * 0.00001,
			ao = packed[i + 3] / 255;
		xyz.push(x, y, z);
		rgb.push(ao, ao, ao);
		const curl = 1 - T.MathUtils.smoothstep(z, -0.024, 0.025);
		const thumb = 1 - T.MathUtils.smoothstep(x, -0.022, -0.011);
		for (const target of [open, knob]) {
			const amount = target === open ? 0.54 : 0.36;
			target.push(
				x + amount * (0.057 * curl * (1 - thumb) - 0.017 * thumb),
				y * (1 + amount * 0.09 * curl),
				z - amount * 0.024 * curl,
			);
		}
	}
	geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
	geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
	geo.setIndex(new T.BufferAttribute(new Uint16Array(unpack(indices)), 1));
	geo.computeVertexNormals();
	geo.morphAttributes.position = [open, knob].map(
		(arr) => new T.Float32BufferAttribute(arr, 3),
	);
	geo.morphAttributes.normal = geo.morphAttributes.position.map((position) => {
		const shape = new T.BufferGeometry();
		shape.setIndex(geo.index);
		shape.setAttribute("position", position);
		shape.computeVertexNormals();
		return shape.attributes.normal;
	});
	return geo;
}
function driverHands(root, m, col, gearbox) {
	const hide = m.surface(0x1d1c1c, 0.63, 3.8),
		cloth = m.surface(0x202630, 0.93, 3.4);
	hide.vertexColors = true;
	// Stitched leather panels in glove space, including the folds over each joint.
	const leather = hide.onBeforeCompile;
	hide.customProgramCacheKey = () => "E34-stitched";
	hide.onBeforeCompile = (shader) => {
		leather(shader);
		shader.fragmentShader = shader.fragmentShader.replace(
			"#include <roughnessmap_fragment>",
			`
 #include <roughnessmap_fragment>
 vec3 mm=grainP*1000.;
 float lane=mm.y+.55*(mm.z-29.);
 float edge=abs(abs(lane)-21.);
 float panel=smoothstep(23.,31.,mm.x)*smoothstep(20.,27.,mm.z)*(1.-smoothstep(69.,72.,mm.z));
 float seam=min(edge,abs(mm.z-26.));
 float perforation=length(mod(vec2(lane,mm.z)*.24,1.)-.5);
 diffuseColor.rgb*=mix(1.,.79+.21*smoothstep(.12,.25,perforation),panel);
 diffuseColor.rgb*=1.-panel*.69*(1.-smoothstep(.48,1.35,seam));
 diffuseColor.rgb+=vec3(.058,.051,.041)*panel*(1.-smoothstep(.19,.62,abs(seam-1.42)))*smoothstep(-.4,.15,sin(mm.z*1.83));
 float valley=abs(mod(mm.y+.21*max(mm.z-21.,0.)+11.,21.5)-10.75);
 float fold=(1.-smoothstep(0.,2.15,valley))*smoothstep(24.,32.,mm.x)*(1.-smoothstep(21.,43.,mm.z));
 diffuseColor.rgb*=1.-.78*fold;
 roughnessFactor+=.09*panel;`,
		);
	};

	const piping = m.surface(0x161719, 0.62, 2),
		welt = m.surface(0x373738, 0.6, 3),
		shell = drivingGlove();
	function hand(side) {
		const joint = group(root),
			g = group(joint);
		g.scale.x = side;
		const glove = mesh(g, shell, hide);

		const sleeve = group(root);
		const fabric = mesh(
			sleeve,
			new T.CylinderGeometry(0.039, 0.068, 1, 40, 42),
			cloth,
		);
		const attr = fabric.geometry.attributes.position;
		for (let j = 0; j < attr.count; j++) {
			const k =
				1 +
				0.075 * sin(attr.getY(j) * 56 + attr.getX(j) * 53) +
				0.027 * cos(attr.getY(j) * 87 - attr.getZ(j) * 42);
			attr.setXYZ(j, attr.getX(j) * k, attr.getY(j), attr.getZ(j) * k);
		}
		fabric.geometry.computeVertexNormals();
		const cuff = mesh(
			sleeve,
			new T.CylinderGeometry(0.034, 0.042, 0.036, 48),
			piping,
		);
		for (let i = 0; i < 5; i++)
			ring(
				cuff,
				welt,
				0,
				0.015 - i * 0.007,
				0,
				0.0348 + i * 0.00152,
				0.00062,
			).rotation.x = PI / 2;
		const wrist = new V(),
			elbow = new V(0.272 * side, -0.66, 0.015),
			axis = new V(0, 1, 0);
		const pose = new T.Quaternion().setFromEuler(
			new T.Euler(-1.37, 0.14, -0.23),
		);
		return (turn, grip, t) => {
			// Offset the return stroke by half a cycle. One palm pulls while the
			// other opens and lifts off the leather to take a fresh grip.
			const cycle = 1.84;
			const direction = Math.sign(turn);
			const travel = abs(turn);
			// The lower hand releases first. Both hold the wheel through small corrections.
			const startReturn = side * direction < 0 ? 0.42 : 0.99;
			const strokes = max(0, (travel - startReturn) / cycle);
			const count = Math.floor(strokes);
			const slide = T.MathUtils.smoothstep((strokes - count) * cycle, 0, 0.56);
			const lift = activity * sin(PI * slide) * (1 - t);
			const a = 0.19 + side * (turn - direction * cycle * (count + slide));
			glove.morphTargetInfluences[0] = max(lift, sin(PI * t));
			glove.morphTargetInfluences[1] = t * t;
			g.rotation.y = -side * 0.56 * (1 - t);
			joint.position
				.set(
					side * (0.184 + 0.011 * lift) * cos(a),
					(0.184 + 0.011 * lift) * sin(a),
					0.028 * lift,
				)
				.applyMatrix4(col.matrix);
			joint.quaternion
				.setFromAxisAngle(new V(0, 0, 1), side * a)
				.premultiply(col.quaternion);
			if (t) {
				joint.position.lerp(grip, t);
				joint.position.y += 0.083 * sin(PI * t);
				joint.position.z += 0.067 * sin(PI * t);
				joint.quaternion.slerp(pose, t);
			}
			wrist
				.set(side * 0.014, -0.041, 0.084)
				.applyQuaternion(g.quaternion)
				.applyQuaternion(joint.quaternion)
				.add(joint.position);
			const len = wrist.distanceTo(elbow);
			sleeve.position.lerpVectors(elbow, wrist, 0.5);
			sleeve.quaternion.setFromUnitVectors(axis, wrist.sub(elbow).normalize());
			fabric.scale.y = len - 0.018;
			fabric.position.y = -0.016;
			cuff.position.y = len * 0.5 - 0.012;
		};
	}
	let activity = 0;
	const left = hand(-1),
		right = hand(1);
	return (b, angle, dt) => {
		activity +=
			(T.MathUtils.smoothstep(abs(b.steerRate), 0.01, 0.26) - activity) *
			(1 - Math.exp(-dt * 20));
		col.updateMatrix();
		const phase = 1 - b.shift / 0.5;
		const grip = gearbox(b.gear, phase);
		const reach =
			T.MathUtils.smoothstep(phase, 0, 0.3) *
			(1 - T.MathUtils.smoothstep(phase, 0.71, 1));
		left(angle, grip, 0);
		right(angle, grip, reach);
	};
}
function footwell(p, m) {
	const pile = m.surface(0x44464a, 0.98, 2.4),
		mat = m.surface(0x393c42, 0.96, 2.7),
		rubber = m.surface(0x25272a, 0.76, 3),
		tread = m.surface(0x414347, 0.74, 2.6);
	// Continuous carpet up the firewall with a rounded transition under the heels.
	for (const x of [-0.07, 0.812]) {
		block(p, pile, x, -0.89, -0.298, 0.625, 0.065, 1.04, 0.028);
		block(p, pile, x, -0.709, -0.767, 0.624, 0.43, 0.121, 0.052).rotation.x =
			-0.26;
		block(p, pile, x, -0.783, -0.703, 0.62, 0.19, 0.135, 0.062).rotation.x =
			-0.52;
		const rug = group(p, x, -0.852, -0.36);
		block(rug, mat, 0, 0, 0, 0.517, 0.014, 0.565, 0.007);
		const path = new T.Shape();
		path.moveTo(-0.22, -0.27);
		path.lineTo(0.22, -0.27);
		path.quadraticCurveTo(0.25, -0.27, 0.25, -0.24);
		path.lineTo(0.25, 0.24);
		path.quadraticCurveTo(0.25, 0.27, 0.22, 0.27);
		path.lineTo(-0.22, 0.27);
		path.quadraticCurveTo(-0.25, 0.27, -0.25, 0.24);
		path.lineTo(-0.25, -0.24);
		path.quadraticCurveTo(-0.25, -0.27, -0.22, -0.27);
		line(
			rug,
			pile,
			0.003,
			path.getPoints(8).map((v) => [v.x, 0.007, v.y]),
		);
		for (const s of [-1, 1]) {
			block(p, pile, x + 0.303 * s, -0.732, -0.36, 0.055, 0.294, 0.805, 0.025);
			round(rug, rubber, s * 0.19, 0.007, 0.155, 0.014, 0.005).rotation.x = 0;
		}
	}
	block(p, rubber, 0, -0.842, -0.47, 0.31, 0.009, 0.202, 0.004);
	for (let i = -6; i <= 6; i++)
		block(p, mat, 0, -0.836, -0.47 + i * 0.014, 0.291, 0.003, 0.006, 0.001);
	const rest = group(p, -0.263, -0.749, -0.618);
	rest.rotation.x = -0.64;
	block(rest, rubber, 0, 0, 0, 0.089, 0.222, 0.037, 0.014);
	for (let j = -2; j <= 2; j++)
		block(rest, tread, 0.014 * j, 0, 0.019, 0.006, 0.195, 0.005);
	const arms = [-0.132, 0.012].map((x) => {
		const pivot = group(p, x, -0.523, -0.655);
		line(pivot, m.edge, 0.011, [
			[0.022, 0.025, -0.03],
			[0.022, -0.081, -0.014],
			[0, -0.169, 0.018],
			[0, -0.216, 0.026],
		]);
		const pad = group(pivot, 0, -0.216, 0.032);
		pad.rotation.x = -0.38;
		block(pad, m.edge, 0, 0, 0, 0.078, 0.084, 0.013, 0.006);
		block(pad, rubber, 0, 0, 0.009, 0.084, 0.091, 0.013, 0.006);
		for (let i = -3; i <= 3; i++)
			for (const s of [-1, 1])
				block(
					pad,
					tread,
					s * 0.018,
					i * 0.011,
					0.016,
					0.034,
					0.004,
					0.004,
					0.0015,
				).rotation.z = s * 0.11;
		return pivot;
	});
	const gas = group(p, 0.127, -0.837, -0.558);
	block(gas, rubber, 0, 0, 0, 0.068, 0.018, 0.042, 0.007);
	block(gas, rubber, 0, 0.094, 0, 0.056, 0.195, 0.02, 0.009);
	for (let j = -2; j <= 2; j++)
		block(gas, tread, 0.009 * j, 0.095, 0.011, 0.004, 0.171, 0.004);
	line(p, m.edge, 0.007, [
		[0.125, -0.682, -0.69],
		[0.125, -0.702, -0.627],
		[0.125, -0.74, -0.618],
	]);
	// Tunnel side panels and parking brake with pivot boot, grip and release button.
	block(p, mat, 0.369, -0.745, -0.202, 0.333, 0.311, 1.02, 0.054);
	block(p, m.trim, 0.369, -0.61, -0.135, 0.307, 0.083, 0.815, 0.029);
	block(p, m.skin, 0.288, -0.559, 0.019, 0.094, 0.078, 0.171, 0.032);
	const lever = group(p, 0.288, -0.536, 0.062);
	block(lever, m.edge, 0, 0, -0.101, 0.031, 0.026, 0.228, 0.012);
	block(lever, m.skin, 0, 0, -0.21, 0.041, 0.039, 0.159, 0.019);
	block(lever, m.metal, 0, 0, -0.292, 0.018, 0.016, 0.014, 0.006);
	return (b, hand, dt) => {
		arms[0].rotation.x =
			0.32 * sin(PI * T.MathUtils.clamp(b.shift / 0.5, 0, 1));
		arms[1].rotation.x = 0.24 * b.brake;
		gas.rotation.x = -0.42 - 0.27 * b.gas;
		lever.rotation.x +=
			((hand ? 0.4 : 0.063) - lever.rotation.x) * (1 - Math.exp(-14 * dt));
	};
}

function doors(p, m, print) {
	for (const side of [-1, 1]) {
		const x = 0.37 + side * 0.783,
			g = group(p, x, -0.269, -0.22);
		g.rotation.y = (-side * PI) / 2;
		block(g, m.trim, 0, -0.277, -0.024, 1.285, 0.618, 0.094, 0.044);
		block(g, m.top, 0, 0.015, -0.004, 1.269, 0.092, 0.083, 0.032);
		block(g, m.black, 0, 0.06, -0.032, 1.29, 0.018, 0.028, 0.005);
		block(g, m.metal, 0, 0.044, -0.02, 1.28, 0.004, 0.005);
		block(g, m.wood, 0, -0.059, 0.023, 1.22, 0.049, 0.011);
		block(g, m.seat, 0, -0.258, 0.025, 0.965, 0.331, 0.048, 0.031);
		for (let j = 0; j < 9; j++)
			line(g, m.trim, 0.0015, [
				[-0.4, -0.125 - j * 0.028, 0.047],
				[0, -0.141 - j * 0.028, 0.05],
				[0.39, -0.122 - j * 0.028, 0.048],
			]);
		const h = group(g, -side * 0.295, -0.12, 0.047);
		block(h, m.black, 0, 0, 0, 0.206, 0.075, 0.022, 0.013);
		block(h, m.edge, 0, 0.007, 0.011, 0.135, 0.029, 0.016, 0.009);
		line(h, m.metal, 0.005, [
			[-0.066, 0.01, 0.013],
			[0, 0.009, 0.022],
			[0.066, 0.01, 0.015],
		]);
		block(g, m.skin, side * 0.055, -0.295, 0.074, 0.714, 0.083, 0.107, 0.034);
		line(g, m.hub, 0.025, [
			[-side * 0.303, -0.279, 0.085],
			[-side * 0.354, -0.229, 0.107],
			[-side * 0.395, -0.111, 0.048],
			[-side * 0.431, -0.085, 0.004],
		]);
		// Rear door card, window seal and belt behind the B pillar.
		block(p, m.trim, x, -0.548, 0.828, 0.096, 0.694, 0.95, 0.036);
		block(p, m.skin, x, -0.23, 0.828, 0.095, 0.076, 0.93, 0.022);
		block(p, m.wood, x - side * 0.049, -0.321, 0.83, 0.008, 0.042, 0.92);
		block(p, m.seal, x, -0.184, 0.83, 0.052, 0.023, 0.94);
		block(p, m.felt, x - side * 0.046, 0.014, 1.183, 0.14, 0.56, 0.276, 0.045);
		block(
			p,
			m.seal,
			x - side * 0.119,
			-0.145,
			0.346,
			0.009,
			0.608,
			0.052,
			0.004,
		);
		if (side < 0) {
			block(g, m.seal, 0.37, -0.247, 0.081, 0.099, 0.025, 0.078, 0.01);
			round(g, m.trim, 0.37, -0.239, 0.116, 0.021, 0.015);
			print.label(g, 0.37, -0.238, 0.125, 0.03, 0.011, "◀ ▶", false);
		}
		const b = group(p, x - side * 0.045, 0.01, 0.339);
		block(b, m.felt, 0, 0, 0, 0.125, 0.61, 0.143, 0.036);
		block(b, m.seal, 0, 0, -0.077, 0.121, 0.52, 0.017);
	}
	block(p, m.trim, 0.37, 0.291, 0.925, 1.6, 0.11, 0.91, 0.032);
	block(p, m.seat, 0.37, -0.38, 1.156, 1.52, 0.64, 0.22, 0.073);
	block(p, m.skin, 0.37, -0.66, 0.86, 1.54, 0.21, 0.59, 0.072);
	block(p, m.seal, 0.37, -0.108, 1.32, 1.54, 0.074, 0.38);
	block(p, m.black, 0.37, -0.917, 0.905, 1.7, 0.136, 1);
	for (const x of [0, 0.765])
		block(p, m.skin, x, -0.007, 1.159, 0.31, 0.17, 0.14, 0.052);
	// Close footwells and sills behind the contoured trim.
	block(p, m.black, 0.37, -0.943, -0.18, 1.75, 0.14, 1.92, 0.065);
	block(p, m.seal, 0.37, -0.672, -0.87, 1.72, 0.543, 0.248, 0.055);
	block(p, m.black, 0.37, -0.762, 0.464, 1.7, 0.57, 0.188, 0.052);
	block(p, m.trim, 0.37, -0.629, -0.675, 0.316, 0.166, 0.259, 0.039);
	for (const x of [-0.439, 1.179])
		block(p, m.seal, x, -0.62, -0.283, 0.115, 0.617, 1.55, 0.047);
	const seat = group(p, 0.795, -0.376, 0.211);
	block(seat, m.skin, 0, 0, 0, 0.548, 0.644, 0.19, 0.079);
	block(seat, m.seat, 0, 0.023, -0.087, 0.357, 0.562, 0.09, 0.04);
	for (const s of [-1, 1]) {
		block(seat, m.skin, s * 0.219, 0, -0.093, 0.112, 0.64, 0.216, 0.054);
		block(seat, m.metal, 0.081 * s, 0.386, 0.004, 0.014, 0.17, 0.014);
		block(seat, m.skin, s * 0.208, -0.284, -0.31, 0.125, 0.167, 0.5, 0.059);
	}
	block(seat, m.skin, 0, 0.538, 0, 0.326, 0.198, 0.173, 0.07);
	block(seat, m.seat, 0, -0.31, -0.306, 0.47, 0.144, 0.482, 0.043);
}
function mirrors(root, m, cfg) {
	const items = [0, -1, 1].map((s) => {
		const groupRoot = group(root);
		const w = s ? 0.174 : 0.209,
			h = s ? 0.1 : 0.049;
		groupRoot.rotation.y = s ? -s * 0.34 : -0.207;
		const pts = [];
		// Radiused glass inside a rolled lip, with a slight taper at the base.
		const r = s ? 0.019 : 0.009;
		for (let i = 0; i < 4; i++) {
			const cx = (i === 0 || i === 3 ? 1 : -1) * (w * 0.5 - r),
				cy = (i < 2 ? 1 : -1) * (h * 0.5 - r);
			for (let j = 0; j <= 8; j++) {
				const a = (i + j / 8) * PI * 0.5,
					y = cy + r * sin(a);
				pts.push([(cx + r * cos(a)) * (1 + (y / h) * (s ? 0.095 : 0.026)), y]);
			}
		}
		mold(groupRoot, m.seal, pts, -0.027, 0.025, 0.0055, false);
		mold(groupRoot, m.black, pts, 0.003, 0.001, 0.0016, false);
		if (!s) {
			line(groupRoot, m.seal, 0.012, [
				[0, 0.005, -0.017],
				[0, 0.053, -0.007],
				[0, 0.117, 0.052],
			]);
			block(groupRoot, m.black, 0, -0.031, -0.015, 0.027, 0.011, 0.024);
		} else {
			line(groupRoot, m.seal, 0.018, [
				[0, -0.032, -0.023],
				[-0.064 * s, -0.055, -0.05],
				[-0.156 * s, -0.065, -0.052],
			]);
			block(
				groupRoot,
				m.seal,
				-0.154 * s,
				-0.063,
				-0.06,
				0.045,
				0.098,
				0.095,
				0.021,
			);
		}
		const target = new T.WebGLRenderTarget(s ? 288 : 576, 144);
		const geo = new T.ShapeGeometry(shape(pts, false)),
			uv = geo.attributes.uv;
		// Rearward camera points along +Z. Mirror reverses its horizontal coordinate.
		for (let j = 0; j < uv.count; j++)
			uv.setXY(j, 0.5 - uv.getX(j) / w, 0.5 + uv.getY(j) / h);
		const mirror = mesh(
			groupRoot,
			geo,
			new T.MeshBasicMaterial({
				map: target.texture,
				color: 0xdbe1e6,
				side: T.DoubleSide,
			}),
			0,
			0,
			0.0068,
		);
		mirror.material.onBeforeCompile = (shader) => {
			shader.fragmentShader = shader.fragmentShader.replace(
				"#include <map_fragment>",
				`#include <map_fragment>
 vec2 p=vMapUv-.5;
 diffuseColor.rgb*=1.-.56*dot(p,p)-.13*smoothstep(.26,.5,abs(p.y));
 `,
			);
		};
		const cam = new T.PerspectiveCamera(s ? 29 : 15, w / h, 0.12, 260);
		return { s, groupRoot, target, cam, mirror, aim: new V() };
	});
	return (renderer, scene, camera) => {
		for (const { groupRoot: g, s, aim, mirror } of items) {
			mirror.material.color
				.set(0xd1dce4)
				.multiplyScalar(1 - m.dusk.value * (s ? 0.62 : 0.76));
			g.position.set(
				s ? 0.37 + s * (0.927 + cfg.side) : 0.267 + cfg.mx,
				s ? -0.103 + cfg.sy : 0.093 + cfg.my,
				s ? -0.727 : -0.492,
			);
			aim.set(g.position.x + s * 1.8, -0.65, 10);
		}
		drawMirrors(root, items, camera, renderer, scene);
	};
}
// Reuse only forward painted triangles from the approved GLB. No edits to the exterior.
function bonnet(root, shell) {
	shell.updateMatrixWorld(true);
	shell.traverse((o) => {
		if (!o.isMesh || o.material.userData.role !== "paint") return;
		const geo = o.geometry.clone().applyMatrix4(o.matrixWorld),
			p = geo.attributes.position,
			idx = geo.index,
			keep = [];
		for (let i = 0; i < (idx?.count ?? p.count); i += 3) {
			const t = [0, 1, 2].map((j) => (idx ? idx.getX(i + j) : i + j));
			if (
				t.every(
					(j) => p.getX(j) > 0.59 && p.getY(j) > 0.57 && p.getY(j) < 0.972,
				)
			)
				keep.push(...t);
		}
		if (!keep.length) return;
		geo.setIndex(keep);
		const part = mesh(root, geo, o.material);
		part.rotation.y = PI / 2;
		part.position.set(0.37, -1.168, -0.19);
	});
}
// Sibling trim pieces have fixed transforms in their parent (including the
// moving steering wheel). Retain part-local coordinates for the leather shader.
function batchTrim(root, materials) {
	const allowed = new Set(materials.map(([m]) => m));
	const batched = new Set();
	function visit(parent) {
		const buckets = new Map();
		for (const part of parent.children) {
			if (part.isGroup) visit(part);
			if (
				!part.isMesh ||
				!allowed.has(part.material) ||
				part.userData.deforms ||
				part.children.length ||
				part.material.transparent
			)
				continue;
			const key = part.material;
			if (!buckets.has(key)) buckets.set(key, []);
			buckets.get(key).push(part);
		}
		for (const [mat, parts] of buckets) {
			if (parts.length < 2) continue;
			const sections = parts.map((part) => {
				part.updateMatrix();
				const g = part.geometry;
				g.setAttribute("partOrigin", g.attributes.position.clone());
				if (!g.index)
					g.setIndex(
						Array.from({ length: g.attributes.position.count }, (_, i) => i),
					);
				return g.applyMatrix4(part.matrix);
			});
			const combined = mergeGeometries(sections);
			mesh(parent, combined, mat);
			batched.add(mat);
			for (const part of parts) part.removeFromParent();
		}
	}
	visit(root);
	for (const mat of batched) {
		const setup = mat.onBeforeCompile;
		mat.onBeforeCompile = (s) => {
			setup(s);
			s.vertexShader =
				"attribute vec3 partOrigin;\n" +
				s.vertexShader.replace("grainP=position;", "grainP=partOrigin;");
		};
		mat.customProgramCacheKey = () => "e34-batched";
	}
	return () =>
		root.traverse((part) => {
			if (!batched.has(part.material)) return;
			const geo = part.geometry;
			if (!geo.attributes.partOrigin)
				geo.setAttribute("partOrigin", geo.attributes.position);
		});
}
export function e34(shell) {
	const root = new T.Group();
	root.rotation.y = -PI / 2;
	root.position.set(-0.19, 1.17, -0.37);
	const { cfg, box, refresh } = controls(),
		head = headRig(cfg),
		m = materials(),
		print = inscriptions();
	bonnet(root, shell);
	const shifter = dash(root, m, print);
	doors(root, m, print);
	const feet = footwell(root, m);
	const { wheel, col } = steering(root, m, print),
		cluster = binnacle(root, m, print);
	const finishTrim = batchTrim(root, m.list);
	const windshield = glasshouse(
		root,
		m,
		{ sheet, line, block, mesh, draw },
		cfg,
	);
	const hands = driverHands(root, m, col, shifter);
	const reflect = mirrors(root, m, cfg);
	finishTrim();
	let heat = 0.18,
		n = 0;
	return {
		root,
		head,
		box,
		cfg,
		refresh,
		glass: windshield,
		toggle: (auto) => windshield.toggle(auto),
		step(b, h, shake) {
			head.step(b, h, shake);
			heat +=
				((b.on ? 0.48 + 0.045 * b.gas : 0) - heat) *
				(1 - Math.exp(-h / (b.on ? 85 : 360)));
		},
		update(
			b,
			renderer,
			scene,
			_body,
			dt,
			{ mode, signal, time, hand, camera, night },
		) {
			m.local.copy(root.matrixWorld).invert();
			n = night;
			m.dusk.value = n;
			m.amber.value = cfg.instruments;
			col.position.set(cfg.wx, -0.281 + cfg.wy, -0.558 + cfg.wz);
			wheel.rotation.z = -b.steer * 16;
			hands(b, wheel.rotation.z, dt);
			feet(b, hand, dt);
			const pole = Math.round(b.s / 40) * 40;
			const lamp =
				pole > start + 32 && !opening(pole, 1)
					? Math.exp(-(((b.s - pole) / 5) ** 2)) * n
					: 0;
			m.wash.value = lamp * cfg.light;
			for (const [mat, base] of m.list) {
				mat.color.copy(base).multiplyScalar(cfg.light * (1 - 0.74 * n));
				mat.envMapIntensity = 0.23 * (1 - 0.79 * n);
			}
			print.light(n, cfg.instruments);
			cluster(b, dt, n, cfg.instruments, mode, signal, time, hand, heat);

			reflect(renderer, scene, camera);
		},
	};
}

// Reuse existing driver rig and surface helpers without creating an E34.
export { materials, driverHands, draw, sheet, mesh, group, block, ring, line };
