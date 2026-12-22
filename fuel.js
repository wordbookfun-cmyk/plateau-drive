import {winterState} from "./winter-state.js?v=5.1";
export const fuels = {
	AI92: { name: "АИ-92", ron: 92, price: 58, color: "#79b768" },
	AI95: { name: "АИ-95", ron: 95, price: 64, color: "#ffbe24" },
	AI95_PULSAR: { name: "АИ-95 Pulsar", ron: 95, price: 68, color: "#27badd" },
	AI100_PULSAR: {
		name: "АИ-100 Pulsar",
		ron: 100,
		price: 82,
		color: "#ed5650",
	},
};
export const modes = {
	REALISTIC: 1,
	MODERATE: 2,
	GAMEPLAY: 3,
	HIGH: 5,
	DEBUG: 10,
};
export const settings = {
	globalConsumptionMultiplier: modes.GAMEPLAY,
	idleConsumptionMultiplier: 1,
	enableFuelQualityEffects: true,
	enablePermanentEngineDamage: false,
	rate: 2.5,
	deliveryFee: 350,
	initialKopecks: 1500000,
};
export const autonomy = {
	allowAutonomousDriving: false,
	allowAutomaticRefueling: false,
	preferredFuelType: "AI95",
	minimumReserveLiters: 8,
	maximumDailyFuelBudget: 0,
};
export function planTrip(tank, km, returnKm, spent, policy = autonomy) {
	if (!policy.allowAutonomousDriving) return false;
	const need =
		((km + returnKm) * tank.average) / 100 +
		policy.minimumReserveLiters -
		tank.liters;
	if (need <= 0) return { liters: 0 };
	const fuel = fuels[policy.preferredFuelType];
	return policy.allowAutomaticRefueling &&
		fuel &&
		need <= tank.free &&
		spent + need * fuel.price <= policy.maximumDailyFuelBudget
		? { liters: need, type: policy.preferredFuelType }
		: false;
}
// Port in exterior coordinates (+X forward, +Z passenger side).
function profile(capacity, idle, base, minimum, bsfc, port) {
	return {
		capacity,
		idle,
		base,
		minimum,
		bsfc,
		port,
		reserve: capacity === 80 ? 8 : 5,
		recommended: minimum === 1 ? 92 : 95,
	};
}
export const profiles = {
	"lada-niva": profile(42, 1, 12, 1, 0.36, [-1.28, 0.91, 0.82]),
	"vaz-2105": profile(39, 0.85, 9.6, 1, 0.3, [-1.39, 0.81, 0.803]),
	"lada-priora": profile(43, 0.74, 8.8, 0.96, 0.205, [-1.5, 0.85, 0.84]),
	"bmw-e34": profile(80, 1.2, 13, 0.94, 0.22, [-1.68, 0.85, 0.872]),
	"mercedes-w212": profile(80, 1.36, 13.8, 0.82, 0.175, [-1.59, 0.9, 0.917]),
};
const types = Object.keys(fuels);
export class Tank {
	constructor(model, id, data) {
		this.model = model;
		this.winter=winterState(data?.winter);
		this.id = id;
		this.p = profiles[model];
		this.contents = Object.fromEntries(types.map((k) => [k, 0]));
		this.consumed =
			this.refueled =
			this.lph =
			this.clock =
			this.miss =
			this.fault =
				0;
		this.average = this.p.base * settings.globalConsumptionMultiplier;
		this.lastStation = null;
		if (data) {
			if (
				data.model !== model ||
				!types.every(
					(k) => Number.isFinite(data.contents[k]) && data.contents[k] >= 0,
				)
			)
				throw Error("Повреждён бак");
			Object.assign(this, {
				contents: { ...data.contents },
				consumed: data.consumed,
				refueled: data.refueled,
				lastStation: data.lastStation,
				average: data.average,
			});
			if (this.free < -1e-6) throw Error("Переполнение");
		} else this.contents["AI" + this.p.recommended] = this.p.capacity * 0.72;
		this.gauge = this.ratio;
		this.low = this.liters <= this.p.reserve;
	}
	snapshot() {
		const { model, contents, consumed, refueled, lastStation, average } = this;
		return {
			winter:{...this.winter},
			model,
			contents: { ...contents },
			consumed,
			refueled,
			lastStation,
			average,
		};
	}
	get liters() {
		const c = this.contents;
		return c.AI92 + c.AI95 + c.AI95_PULSAR + c.AI100_PULSAR;
	}
	get free() {
		return this.p.capacity - this.liters;
	}
	get ratio() {
		return this.liters / this.p.capacity;
	}
	get range() {
		return Math.round((this.liters * 100) / Math.max(1, this.average));
	}
	blend(type, n = 0) {
		const v = this.liters + n;
		return v
			? (this.contents.AI92 * 92 +
					(this.contents.AI95 + this.contents.AI95_PULSAR) * 95 +
					this.contents.AI100_PULSAR * 100 +
					(n ? fuels[type].ron * n : 0)) /
					v
			: null;
	}
	power(ron = this.blend()) {
		return ron === null
			? 0
			: settings.enableFuelQualityEffects
				? 1 - (1 - this.p.minimum) * Math.max(0, Math.min(1, (95 - ron) / 3))
				: 1;
	}
	add(type, n, station) {
		if (
			!types.includes(type) ||
			!Number.isFinite(n) ||
			n <= 0 ||
			n > this.free + 1e-8
		)
			throw Error("Недопустимый объём");
		n = Math.min(n, this.free);
		this.contents[type] += n;
		this.refueled += n;
		this.lastStation = station;
	}
	burn(n) {
		const l = this.liters;
		if (!l || !(n > 0)) return;
		const left = Math.max(0, 1 - n / l);
		for (const k of types) this.contents[k] *= left;
		this.consumed += Math.min(n, l);
	}
	prepare(b, h) {
		if (!this.liters) b.on = false;
		this.low = this.liters <= this.p.reserve + (this.low ? 0.35 : 0);
		this.gauge +=
			((b.ignition ? this.ratio : 0) - this.gauge) *
			(1 - Math.exp(-h * (this.p.minimum === 1 ? 3 : 6)));
		this.clock += h;
		const t = this.clock;
		this.fault +=
			((b.on && this.model === "mercedes-w212"
				? (1 - this.power()) / 0.18
				: 0) -
				this.fault) *
			(1 - Math.exp(-h * 3));
		this.miss =
			this.fault *
			Math.max(0, Math.sin(1.74 * t + 0.65 * Math.sin(2.67 * t))) ** 65;
		this.vibration = this.fault * Math.sin(t * 53) * 0.0015 + this.miss * 0.002;
		return (
			this.fault * (34 * Math.sin(9 * t) + 21 * Math.sin(17 * t)) -
			this.miss * 77
		);
	}
	step(b, h, nm) {
		const speed = Math.hypot(b.u, b.v);
		const overrun =
			b.gear && !b.shift && b.gas < 0.01 && b.rpm > 1450 && this.p.minimum < 1;
		const idle = this.p.idle * (1 + Math.max(0, b.rpm - 850) * 0.00043);
		const kw = (nm * b.rpm) / 9549;
		this.lph =
			!b.on || overrun || b.cutTime
				? 0
				: idle * settings.idleConsumptionMultiplier +
					(this.p.bsfc * kw + (!b.gear ? b.gas * 2 : 0)) *
						settings.globalConsumptionMultiplier;
		this.burn((this.lph * h) / 3600);
		if (!this.liters) {
			b.on = false;
			this.lph = 0;
		}
		if (speed > 1)
			this.average +=
				((this.lph / (speed * 3.6)) * 100 - this.average) *
				(1 - Math.exp((-speed * h) / 1700));
		this.nm = b.on ? nm : 0;
		return this.nm;
	}
}
