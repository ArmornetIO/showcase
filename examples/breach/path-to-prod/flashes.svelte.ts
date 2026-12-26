import { untrack } from 'svelte';
import type { Game } from './game.svelte.js';

export const STATS = ['budget', 'trust', 'debt', 'xp'] as const;
export type Stat = (typeof STATS)[number];

/** Every change to a stat flashes on the plate (+2, −4), so a drop is seen as
 *  it happens rather than discovered later. Made with the table, not the
 *  board, so a change made while a simulation is up still flashes when the
 *  board comes back. Construct it while a component is being set up. */
export class StatFlashes {
	#deltas = $state<Record<string, { d: number; n: number }>>({});

	constructor(game: Game) {
		const was = new Map<string, number>();
		let flashes = 0;
		$effect(() => {
			const fresh = game.phase === 'intro';
			for (const pl of game.players)
				for (const k of STATS) {
					const key = `${pl.id}-${k}`;
					const v = pl[k];
					const before = was.get(key);
					was.set(key, v);
					if (fresh || before === undefined || before === v) continue;
					const n = ++flashes;
					untrack(() => (this.#deltas = { ...this.#deltas, [key]: { d: v - before, n } }));
					setTimeout(() => {
						if (this.#deltas[key]?.n !== n) return;
						const { [key]: _, ...rest } = this.#deltas;
						this.#deltas = rest;
					}, 2800);
				}
		});
	}

	of(id: number, k: Stat) {
		return this.#deltas[`${id}-${k}`];
	}
}
