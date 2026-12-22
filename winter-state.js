import { zones } from "./road-control.js?v=5.1";

const unit = (x) => Math.max(0, Math.min(1, x));
export const fields = [
	"snowAccumulation",
	"wheelSnow",
	"archSnow",
	"dirtAccumulation",
	"saltResidue",
	"wetness",
	"roofSnow",
];
export function winterState(data) {
	return Object.fromEntries(
		fields.map((k) => [k, Number.isFinite(data?.[k]) ? unit(data[k]) : 0]),
	);
}
// Relative powder, grime, water, road salt, spray density.
const mix = (snow, dirt, water, salt, spray) => ({
	snow,
	dirt,
	water,
	salt,
	spray,
});
const clean = mix(0, 0, 0, 0, 0),
	wet = mix(0, 0.085, 1, 0.28, 0.31),
	ice = mix(0.08, 0.05, 0.19, 0.25, 0.13),
	packed = mix(0.35, 0.14, 0.17, 0.16, 0.48),
	fresh = mix(0.82, 0.1, 0.11, 0.08, 0.84),
	deep = mix(1, 0.16, 0.15, 0.09, 1),
	slush = mix(0.34, 0.82, 0.86, 0.84, 0.77),
	dirt = mix(0.03, 1, 0.4, 0, 0.64),
	works = mix(0.14, 0.95, 0.51, 0.39, 0.71);
export function coating(t) {
	if (!t) return clean;
	if (t.cover === "REPAIR" || zones.some((z) => Math.abs(t.s - z.s) < z.half))
		return works;
	if (t.cover === "DIRT" || t.cover === "GRAVEL") return dirt;
	if (t.cover === "SLUSH" || t.cover === "ASPHALT_SNOW") return slush;
	if (t.depth > 0.12) return deep;
	if (t.depth > 0.064 || t.cover === "FRESH_SNOW") return fresh;
	if (t.depth > 0.012 || t.cover === "PACKED_SNOW") return packed;
	if (t.type === "лёд") return ice;
	return t.cover === "ASPHALT_WET" && !t.tunnel ? wet : clean;
}
export function wheelMotion(b, q) {
	const u = b.u - q.z * b.w,
		v = b.v + q.x * b.w,
		a = q.angle || 0;
	const long = u * Math.cos(a) + v * Math.sin(a),
		side = v * Math.cos(a) - u * Math.sin(a);
	const driven = b.c.drive === "AWD" || q.front === (b.c.drive === "FWD");
	const spin = Math.abs(q.omega * b.c.radius - long) * (driven ? 1 : 0.32);
	return {
		long,
		side,
		spin,
		energy:
			Math.abs(long) +
			Math.abs(side) * 1.8 +
			spin * 2.4 +
			Math.max(0, b.ax) * 0.45,
	};
}
export function weatherCar(b, h, fall, active) {
	const s = b.tank.winter;
	let snow = 0,
		mud = 0,
		salt = 0,
		water = 0;
	const speed = active ? Math.hypot(b.u, b.v) : 0;
	if (active)
		for (const q of b.wheels) {
			if (!q.t || !q.load) continue;
			const m = coating(q.t),
				amount = Math.min(42, wheelMotion(b, q).energy) * 0.25;
			snow += amount * m.snow;
			mud += amount * m.dirt;
			salt += amount * m.salt;
			water += amount * m.water;
		}
	const wind = Math.max(0, speed - 13),
		shake = active
			? Math.max(0, Math.abs(b.dy) - 0.23) + Math.abs(b.az) * 0.055
			: 0;
	function step(k, gain, loss) {
		const rate = gain + loss;
		if (rate > 0)
			s[k] = unit(s[k] + (gain / rate - s[k]) * -Math.expm1(-rate * h));
	}
	step(
		"roofSnow",
		speed < 0.25 ? fall / 230 : 0,
		speed * 0.002 + water * 0.001,
	);
	step(
		"snowAccumulation",
		snow / 115,
		wind * 0.002 + water / 300 + shake * 0.012,
	);
	step("wheelSnow", snow / 57, wind * 0.017 + water / 115 + shake * 0.054);
	step("archSnow", snow / 48, wind * 0.0015 + water / 560 + shake * 0.048);
	step(
		"dirtAccumulation",
		mud / 530 + (water * s.snowAccumulation) / 680,
		water / 7200,
	);
	step("saltResidue", salt / 1250 + s.wetness * 0.0006, water / 3100);
	step("wetness", water / 60 + snow / 310, 0.008 + wind * 0.0015);
}

export function vehiclePacket(b) {
	if (!b) return null;
	const round = (n) => Math.round(n * 1000) / 1000;
	return {
		model: b.c.id,
		pose: [
			b.x,
			b.y + b.lift + 0.016,
			b.z,
			b.a % (Math.PI * 2),
			b.pitch,
			b.roll,
		].map(round),
		motion: [b.u, b.v, b.w, b.steer, ...b.wheels.map((q) => q.omega)].map(
			round,
		),
		winter: fields.map((k) => Math.round(unit(b.tank.winter[k]) * 255)),
	};
}
