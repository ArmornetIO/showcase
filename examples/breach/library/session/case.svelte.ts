// The case loop: the level is fixed for one case, the student opens clues
// then answers the questions one at a time, and the level the case reaches
// sets the next one, at most one step away. Replay alternates the cases.
import type { CaseVerdict } from '../../minigames/round.js';
import type { Case, PackStage, Question, Tier } from '../../minigames/rounds.gen.js';
import { judgeQuestion } from '../../minigames/judge.js';
import type { Ladder } from '../games/ladder.svelte.js';
import { untrack } from 'svelte';
import type { Frame, Loop } from './frame.js';

export interface CaseRules {
	/** The cases played at a level, in the order replay alternates them. */
	casesAt: (level: number) => Case[];
	/** Whether the level moves between cases; an edition with one level
	 *  never moves, and its Ladder just records each answer. */
	leveled: boolean;
	kicker: (level: number) => string;
	/** The debrief's line on where the next case is played, when leveled. */
	next?: (level: number) => string;
	/** The case the pack opens on. */
	first?: number;
	/** The attempt's item id for a question of a case. */
	item: (which: number, q: Question) => string;
	big?: boolean;
}

export class CaseLoop implements Loop {
	caseLevel = $state(1);
	which = $state(0);
	opened = $state<number[]>([]);
	question = $state<number | null>(null);
	verdict = $state<CaseVerdict | null>(null);
	showHint = $state(false);
	/** Questions and cases shown over the mount, so each round draws fresh. */
	dealt = $state(0);

	constructor(
		readonly stage: PackStage,
		readonly rules: CaseRules,
		readonly ladder: Ladder,
		readonly end: () => void
	) {
		this.caseLevel = untrack(() => ladder.level);
		this.which = rules.first ?? 0;
	}

	get cases() {
		return this.rules.casesAt(this.caseLevel);
	}
	get item(): Case {
		return this.cases[this.which];
	}
	get q(): Question | null {
		return this.question === null ? null : this.item.questions[this.question];
	}
	get nextLevel() {
		return Math.max(this.caseLevel - 1, Math.min(this.caseLevel + 1, this.ladder.level));
	}

	get frame(): Frame {
		const c = this.item;
		const left = c.need - this.opened.length;
		const qi = this.question;
		const v = this.verdict;
		return {
			title: this.stage.title,
			kicker: this.rules.kicker(this.caseLevel),
			prompt:
				qi !== null
					? undefined
					: left > 0
						? `Examine at least ${left} more clue${left === 1 ? '' : 's'} to solve it.`
						: 'You have enough to solve it.',
			stats: [
				{ label: 'Clues', value: `${this.opened.length}/${c.clues.length}` },
				{ label: 'Solved', value: `${this.ladder.score}/${c.questions.length}` }
			],
			progress:
				qi === null
					? (Math.min(this.opened.length, c.need) / c.need) * 0.5
					: 0.5 + ((qi + (v ? 1 : 0)) / c.questions.length) * 0.5,
			verdict: v && {
				ok: v.ok,
				title: v.ok ? 'Right.' : 'Not quite.',
				next: qi! + 1 >= c.questions.length ? 'Close the case' : 'Next question',
				onnext: () => this.next()
			}
		};
	}

	/** The debrief's headline: the first tier when every call was right. */
	headline(tiers: Tier[]) {
		return (this.ladder.score === this.item.questions.length ? tiers[0] : tiers[tiers.length - 1])?.text ?? '';
	}

	get scoreLine() {
		const c = this.item;
		return `${this.ladder.score} of ${c.questions.length} calls right on “${c.title}”${
			this.rules.leveled && this.rules.next ? ` · ${this.rules.next(this.nextLevel)}` : ''
		}`;
	}

	start(level = this.caseLevel) {
		this.opened = [];
		this.question = null;
		this.verdict = null;
		this.caseLevel = level;
		this.ladder.reset(level);
		this.showHint = false;
		this.dealt += 1;
	}

	replay() {
		const level = this.rules.leveled ? this.nextLevel : this.caseLevel;
		this.which = (this.which + 1) % this.cases.length;
		this.start(level);
	}

	solve() {
		this.question = 0;
	}

	commit(i: number) {
		const q = this.q;
		if (!q || this.verdict) return;
		this.verdict = judgeQuestion(q, i);
		this.ladder.answer(this.rules.item(this.which, q), this.verdict.ok, this.showHint, this.caseLevel);
	}

	next() {
		if (this.question! + 1 >= this.item.questions.length) return this.end();
		this.question = this.question! + 1;
		this.verdict = null;
		this.showHint = false;
		this.dealt += 1;
	}
}
