// Local X runs along the carriageway, Z goes into the forecourt.
export const landmarks = {
	repair1: 3060,
	stall: { s: 5540, fuel: 0 },
	repair2: 7250,
};
export function sites(at) {
	return [
		["VALLEY", "Долина", 886, -1, 35, 51, 4, 18, 11, 7],
		["MOUNTAIN", "Серпантин", 4890, -1, 26, 36, 2, 12, 8, 3],
		["PLATEAU", "Плато", 8338, -1, 30, 44, 3, 15, 9, 5],
	].map(([key, name, s, side, w, end, n, width, depth, parking]) => {
		const [, X, Y, Z, angle] = at(s),
			a = angle + (side < 0 ? Math.PI : 0),
			c = Math.cos(a),
			d = Math.sin(a);
		const rows = Array.from({ length: n }, (_, i) => 14 + i * 7.5);
		const shopX = -width * 0.55,
			shopZ = end - depth + 0.5;
		const pumps = rows.flatMap((z, i) =>
			[-1, 1].map((face) => ({
				z,
				i,
				face,
				id:
					"ROSNEFT_" +
					key +
					"_PUMP_0" +
					(i + 1) +
					(face < 0 ? "_LEFT" : "_RIGHT"),
			})),
		);
		// Forecourt waypoints are local. Traffic must still yield before ROAD_REJOIN.
		function path(slot) {
			const dir = -slot.face;
			const z = slot.z + 2.32 * slot.face;
			return {
				STATION_APPROACH: [-dir * (w + 10), 1.78],
				STATION_ENTRY: [-dir * (w - 4), 5],
				PUMP_SELECTION: [-dir * (w - 7), 10],
				PUMP_QUEUE: [-dir * 12, z],
				PUMP_APPROACH: [-dir * 6, z],
				REFUELING: [1.5 * dir, z],
				PUMP_EXIT: [dir * (w - 7), z],
				ROAD_REJOIN: [dir * (w + 5), 1.78],
			};
		}
		return {
			path,
			id: "ROSNEFT_" + key,
			name,
			s,
			side,
			w,
			end,
			rows,
			width,
			depth,
			parking,
			shopX,
			shopZ,
			pumps,
			X,
			Y,
			Z,
			a,
			c,
			d,
			world(x, z, h = 0) {
				return [X + x * c - z * d, Y + h, Z + x * d + z * c];
			},
			local(x, z) {
				return [(x - X) * c + (z - Z) * d, (z - Z) * c - (x - X) * d];
			},
			blocked(x, z, r) {
				const box = (u, v, l, b) =>
					Math.abs(u - x) < l + r && Math.abs(v - z) < b + r;
				return (
					Math.abs(x) > w - r ||
					z > end + 0.7 - r ||
					box(-w + 4, 9, 1.3, 1.3) ||
					rows.some((v) => box(0, v, 3, 0.68)) ||
					(z > shopZ - r &&
						Math.abs(x - shopX) < width / 2 + r &&
						(r > 0.4 ||
							Math.abs(x - shopX) > width / 2 - r ||
							z > end - r ||
							(Math.abs(z - shopZ) < r + 0.15 && Math.abs(x - shopX) > 1 - r) ||
							(z > shopZ + 2 && Math.abs(x - shopX) > 1.4)))
				);
			},
		};
	});
}
