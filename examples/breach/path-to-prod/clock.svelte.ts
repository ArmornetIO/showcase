// A countdown for the simulations: start, pause while a result is read, take
// time off for a wrong move, and call back when it runs out.
export class Clock {
	left = $state(0);
	readonly total: number;
	#onzero: () => void;
	#timer: ReturnType<typeof setInterval> | undefined;

	constructor(seconds: number, onzero: () => void) {
		this.total = seconds * 1000;
		this.left = this.total;
		this.#onzero = onzero;
	}

	get pct() {
		return this.left / this.total;
	}
	get secs() {
		return Math.ceil(this.left / 1000);
	}
	get running() {
		return this.#timer !== undefined;
	}

	start() {
		clearInterval(this.#timer);
		let last = performance.now();
		this.#timer = setInterval(() => {
			const now = performance.now();
			this.left = Math.max(0, this.left - (now - last));
			last = now;
			if (this.left <= 0) {
				this.stop();
				this.#onzero();
			}
		}, 100);
	}

	stop() {
		clearInterval(this.#timer);
		this.#timer = undefined;
	}

	take(ms: number) {
		this.left = Math.max(0, this.left - ms);
	}
}
