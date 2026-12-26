// Plays a verb's beats before its view is drawn: the wheel settling, each
// space walked, a beat on arrival. The timings are the page's own from before
// the rules moved to the engine (game.svelte.ts), so a turn feels the same.

import type { FxKind } from './landmarks.js';
import type { Beat } from './engine.js';

const SPIN_MS = 1700;
const STEP_MS = 520;
const ARRIVE_MS = 550;
/** The opening shot holds on the whole board, then comes down to the Start. */
const INTRO_MS = 3200;

export class Beats {
	spinning = $state(false);
	/** The number the wheel shows while it settles. */
	spin = $state<number | null>(null);
	/** Spaces left to walk, while walking. */
	left = $state(0);
	/** The walking seat and where it stands now, while walking. */
	walker = $state<{ seat: number; pos: string } | null>(null);
	playing = $state(false);
	intro = $state(false);
	/** What the board animates, oldest first. Not reactive: Board3D reads it
	 *  each frame and plays what is new. */
	fx: { kind: FxKind; at: number }[] = [];

	#timers: ReturnType<typeof setTimeout>[] = [];

	/** The opening look at the whole board, for a game just dealt. */
	opening() {
		this.intro = true;
		// Its own timer: stopping a verb's beats must not hold the opening shot.
		setTimeout(() => (this.intro = false), INTRO_MS);
	}

	/** Runs fn once the board has played for ms: the launch before the tally. */
	after(ms: number, fn: () => void) {
		setTimeout(fn, ms);
	}

	/** Plays beats, then calls done. */
	play(beats: Beat[], done: () => void) {
		this.stop();
		const steps: { ms: number; run: () => void }[] = [];
		for (const b of beats) {
			if (b.kind === 'spun') {
				steps.push({ ms: 0, run: () => ((this.spinning = true), (this.spin = b.n ?? null)) });
				steps.push({ ms: SPIN_MS, run: () => (this.spinning = false) });
			} else if (b.kind === 'moved' && b.path) {
				const path = b.path;
				path.forEach((pos, i) =>
					steps.push({ ms: STEP_MS, run: () => ((this.walker = { seat: b.seat, pos }), (this.left = path.length - i - 1)) })
				);
				steps.push({ ms: ARRIVE_MS, run: () => {} });
			} else if (b.kind === 'fx' && b.fx) {
				steps.push({ ms: 0, run: () => this.fx.push({ kind: b.fx as FxKind, at: performance.now() }) });
			}
		}
		if (!steps.length) return done();
		this.playing = true;
		let at = 0;
		for (const s of steps) {
			at += s.ms;
			this.#timers.push(setTimeout(s.run, at));
		}
		this.#timers.push(
			setTimeout(() => {
				this.playing = false;
				this.walker = null;
				this.left = 0;
				done();
			}, at)
		);
	}

	stop() {
		for (const t of this.#timers) clearTimeout(t);
		this.#timers = [];
		this.playing = false;
		this.spinning = false;
		this.walker = null;
	}
}
