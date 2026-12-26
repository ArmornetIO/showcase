// One plan under a limit: which option each picked item takes, and how much of
// the limit that uses. A rank game holds one per planning stage, so its own
// rules (what a pick covers, what a hint suggests) read the same picks the
// engine draws. Picks keep the order they were made in: the plan shows them
// that way.

/** What drawing a plan needs: its picks and room, not how to change them. */
export interface PlanView {
	readonly picks: Readonly<Record<string, string>>;
	readonly limit: number;
	readonly used: number;
	readonly free: number;
	costOf(id: string): number;
	ids(option?: string): string[];
	has(id: string, option?: string): boolean;
}

export class Plan<O extends string = string> implements PlanView {
	picks = $state<Record<string, O>>({});
	#limit: () => number;
	#cost: (id: string, option: O) => number;

	/** limit is read live, so a plan's room can change before it's locked in.
	 *  cost is what an option takes of it; an option that takes none, like a
	 *  mitigation, still counts as a pick. */
	constructor(limit: () => number, cost: (id: string, option: O) => number) {
		this.#limit = limit;
		this.#cost = cost;
	}

	get limit() {
		return this.#limit();
	}
	get used() {
		return Object.keys(this.picks).reduce((n, id) => n + this.costOf(id), 0);
	}
	get free() {
		return this.limit - this.used;
	}
	/** What id's current pick takes of the limit; 0 when it isn't picked. */
	costOf(id: string) {
		return this.has(id) ? this.#cost(id, this.picks[id]) : 0;
	}
	/** The ids picked, in the order picked; only those taking option, if given. */
	ids(option?: O): string[] {
		return Object.keys(this.picks).filter((id) => option === undefined || this.picks[id] === option);
	}
	has(id: string, option?: O) {
		return id in this.picks && (option === undefined || this.picks[id] === option);
	}
	/** What option would take beyond what's free; 0 when it fits. */
	short(id: string, option: O) {
		return Math.max(0, this.#cost(id, option) - this.costOf(id) - this.free);
	}
	/** Picks option for id, or takes id out when it already has it. Refuses,
	 *  returning false, when the option doesn't fit what's free. */
	choose(id: string, option: O): boolean {
		if (this.picks[id] === option) {
			delete this.picks[id];
			return true;
		}
		if (this.short(id, option) > 0) return false;
		// Switching an item's option keeps its place in the plan.
		this.picks[id] = option;
		return true;
	}
	clear() {
		this.picks = {};
	}
}
