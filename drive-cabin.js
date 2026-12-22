import * as T from "/plateau-drive/three/build/three.module.js";
import { RoundedBoxGeometry } from "/plateau-drive/three/examples/jsm/geometries/RoundedBoxGeometry.js";
const V = T.Vector3;
function panel(w, h) {
	const canvas = document.createElement("canvas");
	canvas.width = w;
	canvas.height = h;
	const map = new T.CanvasTexture(canvas);
	map.colorSpace = T.SRGBColorSpace;
	return [canvas.getContext("2d"), map];
}
export function cabin(c) {
	const root = new T.Group(),
		lux = c.id === "mercedes-w212",
		bm = c.id === "bmw-e34",
		old = c.torque < 120,
		niva = c.drive === "AWD";
	const accent = lux ? "#e5f5ff" : bm ? "#ff872e" : old ? "#ffbc70" : "#97e7bd";
	const dash = lux ? 0x241c1b : bm ? 0x11131a : niva ? 0x211e1b : 0x191a21;
	const trim = lux ? 0x965335 : old ? 0x584638 : 0x424751;
	const black = 0x141519,
		metal = 0x96979b;
	const mesh = (g, m, x, y, z, parent = root) => {
		const o = new T.Mesh(g, m);
		o.position.set(x, y, z);
		parent.add(o);
		return o;
	};
	const box = (x, y, z, l, h, w, col, r = 0.009, p = root) =>
		mesh(
			new RoundedBoxGeometry(l, h, w, 2, r),
			new T.MeshStandardMaterial({
				color: col,
				roughness: col === metal ? 0.29 : 0.69,
				envMapIntensity: 0.19,
				metalness: col === metal ? 0.6 : 0.06,
			}),
			x,
			y,
			z,
			p,
		);
	const display = (x, y, z, w, h, map) => {
		const o = mesh(
			new T.PlaneGeometry(w, h),
			new T.MeshBasicMaterial({ map, toneMapped: false }),
			x,
			y,
			z,
		);
		o.rotation.y = -Math.PI / 2;
		return o;
	};
	const [ctx, tex] = panel(1024, 384);
	const [radio, rt] = panel(512, 300);
	radio.fillStyle = "#0a0e12";
	radio.fillRect(0, 0, 512, 300);
	radio.fillStyle = accent;
	radio.font = "32px monospace";
	radio.fillText(lux ? "NAV   РОЗА ХУТОР" : "FM 1    103.5", 48, 62);
	for (let i = 0; i < 6; i++) {
		radio.fillRect(40 + 73 * i, 103, 55, 4);
		radio.fillText(i + 1, 54 + 73 * i, 153);
	}
	radio.font = "26px monospace";
	radio.fillText("−   22°    AUTO   22°   +", 41, 252);
	box(0.91, -0.475, 0.37, 0.59, 0.36, 1.63, dash, old ? 0.019 : 0.076);
	box(0.604, -0.427, 0.37, 0.032, 0.059, 1.61, trim);
	box(0.579, -0.399, 0.37, 0.012, 0.006, 1.59, metal);
	for (const z of [-0.225, 0.19, 0.58, 0.927]) {
		box(1.057, -0.293, z, 0.052, 0.012, 0.302, black);
		for (let k = -2; k < 3; k++)
			box(1.057 + k * 0.009, -0.285, z, 0.004, 0.006, 0.295, dash);
	}
	for (const z of [-0.12, 0.53]) {
		const wiper = box(1.12, -0.256, z, 0.017, 0.017, 0.579, black);
		wiper.rotation.x = 0.032;
		box(1.113, -0.267, z + 0.111, 0.019, 0.014, 0.319, black).rotation.x =
			-0.09;
	}
	box(0.77, -0.321, 0, 0.36, 0.206, 0.49, dash, old ? 0.022 : 0.067);
	box(0.591, -0.327, 0, 0.027, 0.171, 0.46, black, 0.024);
	display(0.574, -0.317, 0, 0.422, 0.158, tex);
	const center = box(0.615, -0.485, 0.409, 0.22, 0.38, 0.302, black, 0.027);
	center.rotation.z = -0.12;
	display(0.49, -0.465, 0.409, 0.248, 0.145, rt);
	for (const z of [-0.344, 0.344, 0.48, 1.07]) {
		box(0.55, -0.334, z, 0.13, 0.088, 0.119, metal);
		box(0.481, -0.334, z, 0.014, 0.079, 0.112, black);
		for (let j = -2; j <= 2; j++)
			box(0.472, -0.332 + j * 0.013, z, 0.013, 0.004, 0.101, 0x373941);
	}
	for (const z of [0.33, 0.406, 0.482]) {
		const knob = mesh(
			new T.CylinderGeometry(0.027, 0.027, 0.036, 32),
			new T.MeshStandardMaterial({ color: metal }),
			0.487,
			-0.578,
			z,
		);
		knob.rotation.z = Math.PI / 2;
		box(0.467, -0.566, z, 0.008, 0.013, 0.003, 0xffecd3);
	}
	box(0.12, 0.343, 0.38, 1.38, 0.12, 1.72, black, 0.045);
	box(0.51, 0.252, 0.38, 0.33, 0.072, 1.69, dash, 0.02);
	for (const z of [-0.458, 1.218]) {
		const pillar = box(0.746, -0.027, z, 0.113, 0.837, 0.092, dash, 0.024);
		pillar.rotation.z = old ? 0.48 : 0.74;
		box(0.1, 0.235, z, 1.18, 0.106, 0.098, black);
		box(0.11, -0.565, z, 1.72, 0.563, 0.14, dash, 0.05);
		box(0.13, -0.349, z, 1.61, 0.034, 0.163, trim);
		box(0.05, -0.505, z, 0.56, 0.092, 0.265, black, 0.04);
		box(0.292, -0.417, z, 0.174, 0.026, 0.177, metal);
		box(-0.38, -0.023, z, 0.19, 0.7, 0.105, dash);
	}
	box(0.05, -0.86, 0.38, 1.9, 0.16, 1.68, black);
	box(0.13, -0.693, 0.395, 0.91, 0.179, 0.298, black, 0.035);
	box(0.23, -0.61, 0.395, 0.21, 0.033, 0.171, trim);
	box(0.25, -0.555, 0.395, 0.032, 0.14, 0.032, metal);
	box(0.25, -0.495, 0.395, 0.077, 0.07, 0.064, black, 0.028);
	box(-0.143, -0.392, 0.784, 0.21, 0.78, 0.478, dash, 0.073);
	box(-0.13, 0.029, 0.784, 0.161, 0.194, 0.278, black, 0.052);
	const wheel = new T.Group();
	wheel.position.set(0.395, -0.356, 0);
	wheel.rotation.order = "ZXY";
	wheel.rotation.z = -0.31;
	root.add(wheel);
	const rim = mesh(
		new T.TorusGeometry(old ? 0.195 : 0.181, old ? 0.013 : 0.019, 16, 96),
		new T.MeshStandardMaterial({ color: 0x171619, roughness: 0.47 }),
		0,
		0,
		0,
		wheel,
	);
	rim.rotation.y = Math.PI / 2;
	for (const angle of old
		? [0, Math.PI]
		: bm
			? [0.22, Math.PI - 0.22, Math.PI / 2]
			: [0, Math.PI, 1.34, 1.8]) {
		const arm = new T.Group();
		arm.rotation.x = angle;
		wheel.add(arm);
		box(0, 0, 0.112, 0.031, old ? 0.03 : 0.05, 0.135, black, 0.009, arm);
		box(-0.017, 0, 0.134, 0.009, 0.014, 0.071, lux ? metal : trim, 0.004, arm);
	}
	box(
		-0.021,
		0,
		0,
		0.076,
		old ? 0.073 : 0.137,
		old ? 0.179 : 0.171,
		black,
		0.027,
		wheel,
	);
	box(-0.062, 0, 0, 0.01, 0.027, 0.044, metal, 0.006, wheel);
	const mirrors = [];
	for (const [x, y, z, w, h] of [
		[0.57, 0.137, 0.377, 0.249, 0.077],
		[0.617, -0.118, -0.619, 0.189, 0.109],
		[0.617, -0.118, 1.36, 0.189, 0.109],
	]) {
		box(x, y, z, 0.049, h + 0.018, w + 0.018, black, 0.017);
		const target = new T.WebGLRenderTarget(384, 144);
		target.texture.repeat.x = -1;
		target.texture.offset.x = 1;
		const mirror = display(x - 0.026, y, z, w, h, target.texture);
		const cam = new T.PerspectiveCamera(39, w / h, 0.1, 270);
		mirrors.push({ cam, target, mirror, aim: new V(-8, 0, z * 2) });
	}
	let last = "";
	return {
		root,
		update(b, renderer, scene, _body, _dt, { camera }) {
			wheel.rotation.x = -b.steer * 10;
			const speed = Math.round(Math.abs(b.u) * 3.6),
				rpm = Math.round(b.rpm / 50) * 50;
			const key = [
				speed,
				rpm,
				b.gear,
				b.on,
				b.ignition,
				b.tank.low,
				Math.round(b.tank.gauge * 250),
				b.tank.range,
			].join();
			if (key !== last) {
				last = key;
				ctx.fillStyle = "#090c10";
				ctx.fillRect(0, 0, 1024, 384);
				ctx.textAlign = "center";
				const dial = (x, r, n, div, value, title) => {
					ctx.lineWidth = lux ? 9 : 4;
					ctx.strokeStyle = lux ? "#abb4bf" : "#454648";
					ctx.beginPath();
					ctx.arc(x, 193, r, 0, 7);
					ctx.stroke();
					ctx.fillStyle = accent;
					for (let i = 0; i <= div * 5; i++) {
						const a = 2.36 + (4.7 * i) / (div * 5);
						ctx.save();
						ctx.translate(x, 193);
						ctx.rotate(a);
						ctx.fillRect(r - 21, -2, i % 5 ? 8 : 16, 4);
						ctx.restore();
						if (i % 5 === 0) {
							ctx.font = "bold " + Math.round(r * 0.145) + "px Arial";
							ctx.fillText(
								x === 184
									? ["0", "¼", "½", "¾", "1"][i / 5]
									: Math.round((n * i) / (div * 5)),
								x + Math.cos(a) * (r - (r > 100 ? 36 : 31)),
								200 + Math.sin(a) * (r - (r > 100 ? 36 : 31)),
							);
						}
					}
					ctx.font = "bold " + (r > 100 ? 21 : 16) + "px Arial";
					ctx.fillText(title, x, 193 + r * 0.59);
					ctx.save();
					ctx.translate(x, 193);
					ctx.rotate(2.36 + 4.7 * Math.min(1, value / n));
					ctx.fillStyle = "#fe4826";
					ctx.fillRect(-17, -4, r - 4, 8);
					ctx.restore();
					ctx.beginPath();
					ctx.arc(x, 193, 11, 0, 7);
					ctx.fillStyle = "#878889";
					ctx.fill();
				};
				dial(345, 122, old ? 160 : 260, old ? 8 : 13, speed, "км/ч");
				dial(679, 122, 8, 8, rpm / 1000, "×1000");
				ctx.save();
				ctx.translate(0, 104);
				dial(184, 67, 1, 4, b.tank.gauge, "");
				dial(840, 67, 120, 3, b.on ? 85 : 0, "°C");
				ctx.restore();
				if (b.ignition && b.tank.low) {
					ctx.fillStyle = "#ff9815";
					ctx.font = "bold 36px Arial";
					ctx.fillText("⛽", 258, 342);
				}
				if (b.ignition && !old) {
					ctx.fillStyle = accent;
					ctx.font = "bold 24px monospace";
					ctx.fillText(b.tank.range + " км", 512, 305);
				}

				ctx.fillStyle = accent;
				ctx.font = "bold 43px monospace";
				ctx.fillText(b.gear < 0 ? "R" : b.gear || "N", 512, 216);
				tex.needsUpdate = true;
			}
			drawMirrors(root, mirrors, camera, renderer, scene);
		},
	};
}

// Cache a reflection between ticks. Stagger visible mirrors at high frame
// rates and refresh immediately after camera cuts or abrupt changes in yaw.
// Use separate origins for the side mirrors to preserve near-field parallax.
const frustum = new T.Frustum(),
	vp = new T.Matrix4(),
	aim = new V(),
	orientation = new T.Quaternion();
export function drawMirrors(root, items, camera, renderer, scene) {
	camera.updateMatrixWorld();
	root.updateWorldMatrix(true, false);
	const now = performance.now();
	const gap = now - (items.lastFrame ?? -Infinity);
	items.lastFrame = now;
	const cut =
		gap > (window.ride.economy?350:100) ||
		!items.lastPose ||
		items.lastPose.distanceToSquared(
			aim.setFromMatrixPosition(root.matrixWorld),
		) > 144;
	items.lastPose ??= new V();
	items.lastPose.setFromMatrixPosition(root.matrixWorld);
	frustum.setFromProjectionMatrix(
		vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
	);
	const prev = renderer.getRenderTarget(),
		shadows = renderer.shadowMap;
	const auto = shadows.autoUpdate,
		dirty = shadows.needsUpdate;
	const visible = root.visible,
		updateWorld = scene.matrixWorldAutoUpdate;
	root.visible = false;
	shadows.autoUpdate = shadows.needsUpdate = false;
	try {
		// Mirrors precede the map tick. Reuse the last scene transforms until
		// the main pass, refreshing the moving car's lights and mirror mounts.
		if (!cut) {
			scene.matrixWorldAutoUpdate = false;
			for (const child of root.parent.children)
				if (child.isLight || child.type === "Object3D")
					child.updateWorldMatrix(false, false);
		}
		let refreshed = 0;
		const rotation = root.getWorldQuaternion(orientation);
		for (const item of [...items].sort(
			(a, b) => (a.updated ?? 0) - (b.updated ?? 0),
		)) {
			const { cam, target, mirror, aim: localAim } = item;
			mirror.updateWorldMatrix(true, false);
			if (!frustum.intersectsObject(mirror)) {
				item.updated = undefined;
				continue;
			}
			cam.userData.reflection = true;
			const age = now - (item.updated ?? -Infinity);
   if(window.ride.economy&&!cut&&item.updated!==undefined){
    if(refreshed)continue
    if(age<76&&Math.abs(rotation.dot(item.rotation))>.998)continue
   }
			// Oldest visible mirror first. Budget one view per frame in motion,
			// with immediate refresh on cuts, newly visible mirrors and hard turns.
			if (!cut && refreshed && item.updated !== undefined &&
				age < 90 && Math.abs(rotation.dot(item.rotation)) > 0.995) continue;
			if (!cut && age < 45) {
				const motion = cam.position.distanceToSquared(
					aim.setFromMatrixPosition(mirror.matrixWorld),
				);
				const turn = 1 - Math.abs(rotation.dot(item.rotation));
				if (motion < 1e-6 && turn < 1e-7 && age < 40) continue;
				if (refreshed && age < 24 && motion < 0.36 && turn < 0.0001) continue;
			}
			item.rotation ??= new T.Quaternion();
			item.rotation.copy(rotation);
			item.updated = now;
			refreshed++;
			cam.position.setFromMatrixPosition(mirror.matrixWorld);
			cam.up.set(0, 1, 0).transformDirection(root.matrixWorld);
			cam.lookAt(aim.copy(localAim).applyMatrix4(root.matrixWorld));
			renderer.setRenderTarget(target);
			renderer.render(scene, cam);
			// The remaining mirror passes share this frame's world transforms.
			scene.matrixWorldAutoUpdate = false;
		}
	} finally {
		renderer.setRenderTarget(prev);
		root.visible = visible;
		scene.matrixWorldAutoUpdate = updateWorld;
		shadows.autoUpdate = auto;
		shadows.needsUpdate = dirty;
	}
}
