// The rank loop: the pack's stages in turn, a plan locked in, then the
// outcome it met, which the pack has already worked out; past the last
// outcome, on. The pack builds the stages from its own state, so it hears
// every stage change.
import type { RankStage } from '../../minigames/rank/RankRound.svelte';
import type { PackStage } from '../../minigames/rounds.gen.js';
import { onward, type Frame, type Loop } from './frame.js';

export interface RankRules {
	stages: () => RankStage[];
	stats: () => { label: string; value: string }[];
	/** The kicker, when it names the pack's own level. */
	kicker?: () => string;
	/** Called on every stage change, with the new stage. */
	onstage: (stage: number) => void;
	/** Scores the plan being locked in. */
	onlock: (stage: number) => void;
	/** Sets the pack up for a new play. */
	onstart: () => void;
	/** A refusal (a pick that won't fit) or a hint, under the board. */
	note: () => { ok: boolean; text: string } | null;
	onhint: () => void;
}

export class RankLoop implements Loop {
	at = $state(0);

	constructor(
		readonly stage: PackStage,
		readonly rules: RankRules,
		readonly more: boolean,
		readonly end: () => void
	) {}

	get item(): RankStage {
		return this.rules.stages()[this.at];
	}

	get frame(): Frame {
		const s = this.item;
		const n = this.rules.stages().length;
		return {
			title: this.stage.title,
			kicker: this.rules.kicker?.() ?? this.stage.kicker,
			prompt: s.kind === 'outcome' ? undefined : s.prompt,
			stats: this.rules.stats(),
			progress: (this.at + (s.kind === 'outcome' ? 1 : 0)) / n,
			verdict:
				s.kind !== 'outcome'
					? null
					: {
							...s.verdict,
							next: this.at + 1 >= n ? onward(this.more, this.stage.done) : s.verdict.next,
							onnext: () => (this.at + 1 >= n ? this.end() : this.go(this.at + 1))
						}
		};
	}

	go(next: number) {
		this.at = next;
		this.rules.onstage(next);
	}

	start() {
		this.rules.onstart();
		this.go(0);
	}

	commit() {
		this.rules.onlock(this.at);
		this.go(this.at + 1);
	}
}
