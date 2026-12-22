import { buildings, roads, parking, slots } from "./plateau-model.js?v=6";
import { points } from "./highway-model.js?v=6";
// Local schematic; never requests a third-party map while playing.
export function guide(lots) {
	const map = document.createElement("canvas"),
		g = map.getContext("2d");
	map.width = 1;
	map.height = 1;
	map.style.cssText =
		"position:fixed;right:12px;top:8vh;max-width:94vw;height:min(78vh,110vw);border-radius:15px;box-shadow:0 8px 44px #0007;z-index:70;pointer-events:none";
	map.hidden = true;
	document.body.append(map);
	window.addEventListener(
		"keydown",
		(event) => {
			if (
				event.code !== "F2" ||
				event.repeat ||
				event.target?.matches?.("input,textarea") ||
				document.querySelector("dialog[open]")
			)
				return;
			event.preventDefault();
			map.hidden = !map.hidden;if(!map.hidden){map.width=920;map.height=1140}
		},
		true,
	);
	const label = (x, z, s, size = 20, c = "#fafaff") => {
		g.font = "bold " + size + "px Arial";
		g.textAlign = "center";
		g.lineWidth = 5;
		g.strokeStyle = "#101c29";
		g.strokeText(s, x, z);
		g.fillStyle = c;
		g.fillText(s, x, z);
	};
	function draw(p, color, w = 0) {
		g.beginPath();
		for (const [x, z] of p) g.lineTo(x, z);
		if (!w) {
			g.fillStyle = color;
			g.fill();
		} else {
			g.strokeStyle = color;
			g.lineWidth = w;
			g.stroke();
		}
	}
	let last = -1;
	return (eye, time) => {
		if (map.hidden || (time - last < 0.1 && time >= last)) return;
		last = time;
		g.save();
		g.fillStyle = "#112331f5";
		g.fillRect(0, 0, 920, 1140);
		g.lineJoin = "round";
		g.translate(-1400, -664);
		draw(
			points.filter((p) => p[0] > 8020).map((p) => [p[1], p[3]]),
			"#f7bf65",
			10,
		);
		for (const r of roads)
			draw(
				r.p,
				r.tunnel ? "#988ad8" : r.car ? "#efb966" : "#618b92",
				r.car ? Math.max(4, r.w) : 2,
			);
		for (const b of buildings) draw(b.p, b.open ? "#ac8871" : "#627583");
		for (const p of parking) {
			draw(p.p, "#1e7183");
			const n = slots.filter(
				(s) => s.id.startsWith("P" + p.id + "-") && lots.state(s.id) === "free",
			).length;
			label(p.x, p.z + 6, p.under ? "P −1" : "P " + n, 18, "#95edfd");
		}
		for (const b of buildings.filter((b) =>
			[
				7689029, 7689032, 7689043, 113147777, 113147804, 113150964, 7689054,
				1252534151, 7706373,
			].includes(b.id),
		))
			label(b.x, b.z, b.name, 17);
		for (const [x, z, name] of [
			[1750, 981, "Сулимовка"],
			[2114, 1262, "Медовея"],
			[1760, 1357, "Пихтовая аллея"],
			[2150, 1442, "Пасека"],
			[1528, 1161, "← Долина"],
		])
			label(x, z, name, 17, "#ffe5a5");
		if (eye.x >= 1410 && eye.z >= 740 && eye.z < 1755) {
			g.beginPath();
			g.arc(eye.x, eye.z, 10, 0, Math.PI * 2);
			g.fillStyle = "#fe6957";
			g.fill();
			g.lineWidth = 4;
			g.strokeStyle = "white";
			g.stroke();
		}
		g.restore();
		label(198, 49, "РОЗА ПЛАТО", 34);
		label(703, 47, "F2   Свернуть      С ↑", 22);
		label(
			460,
			1089,
			"P  Свободные места     •     Фиолетовый — тоннель     •     Линии троп",
			19,
		);
		label(
			460,
			1123,
			"© OpenStreetMap contributors   ·   ODbL   ·   Игровая реконструкция",
			16,
			"#9ab4c4",
		);
	};
}
