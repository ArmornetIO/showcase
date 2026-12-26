// The steps loop: one step at a time from the stage, judged against its
// options, its lesson in the verdict. A pack that counts these steps in its
// debrief hears each answer through onanswer. A stage with rounds deals that
// many steps with a level by the student's level instead, says what the
// Ladder changed, and follows a picked option's next to the step it leads to
// before dealing the next one: a conversation that branches on what was said.
import type { StepsVerdict } from '../../minigames/round.js';
import type { Step, StepsStage } from '../../minigames/rounds.gen.js';
import { judgeSteps } from '../../minigames/judge.js';
import type { Ladder } from '../games/ladder.svelte.js';
import type { Voice } from '../games/voice.svelte.js';
import { onward, type Frame, type Loop } from './frame.js';
import { fill, ladderNotes, tier, type Note } from './words.js';

export interface StepsRules {
	/** The meters, given the step about to be answered. */
	stats?: (at: number) => { label: string; value: string }[];
	/** 0 to 1, given the step and whether it's answered. */
	progress?: (at: number, answered: boolean) => number;
	onanswer?: (step: Step, ok: boolean, at: number) => void;
	/** Restarts the whole pack from the frame's button. */
	restart?: () => void;
	/** The pack deals its own next step, from the ids already dealt. */
	pick?: (used: string[], round: number) => Step;
	/** Whether the picks are right, when more than the options decide (telling
	 *  a grown-up always is). */
	ok?: (step: Step, picks: number[], ok: boolean) => boolean;
	/** The verdict's title, when it depends on more than right or wrong. */
	title?: (step: Step, ok: boolean, picks: number[]) => string;
}

export class StepsLoop implements Loop {
	at = $state(0);
	verdict = $state<StepsVerdict | null>(null);
	right = $state(0);
	/** Steps shown over the mount, so each round draws fresh. */
	dealt = $state(0);
	cur = $state() as Step;
	notes = $state<Note[]>([]);
	/** A read-aloud stage waits for Start: a browser only speaks after a tap. */
	started = $state(true);
	showHint = $state(false);
	#picks: number[] = [];
	#used: string[] = [];

	constructor(
		readonly stage: StepsStage,
		readonly rules: StepsRules,
		readonly more: boolean,
		readonly end: () => void,
		readonly ladder?: Ladder,
		readonly voice?: Voice
	) {
		this.cur = stage.steps[0];
		this.started = !stage.voice;
	}

	get leveled() {
		return !!this.stage.rounds && !!this.ladder;
	}
	get step(): Step {
		return this.cur;
	}
	get total() {
		return this.leveled ? this.stage.rounds! : this.#sequence.length;
	}
	get label() {
		return this.stage.label ? fill(this.stage.label, { n: this.at + 1, total: this.total }) : undefined;
	}

	get frame(): Frame {
		const s = this.stage;
		const v = this.verdict;
		const last = this.at + 1 >= this.total;
		return {
			title: s.title,
			kicker: s.kicker,
			prompt: v ? undefined : s.task,
			stats: this.rules.stats?.(this.at) ?? [
				{ label: s.labels?.round ?? 'Step', value: `${this.at + 1}/${this.total}` },
				// A levelled stage counts the whole play, as the Ladder does.
				{ label: s.labels?.score ?? 'Score', value: `${this.leveled ? this.ladder!.score : this.right}` },
				...(s.labels?.level && this.ladder ? [{ label: 'Level', value: `${this.ladder.level}` }] : [])
			],
			progress: this.rules.progress?.(this.at, v !== null) ?? (this.at + (v ? 1 : 0)) / this.total,
			verdict: v && {
				ok: v.ok,
				title: this.title,
				text: this.step.lesson,
				notes: this.notes,
				next: last && !this.follow ? onward(this.more, s.done) : (s.next ?? 'Next step'),
				onnext: () => this.next()
			}
		};
	}

	/** The step the picked option leads to, if any. */
	get follow(): Step | undefined {
		if (this.#picks.length !== 1) return undefined;
		const id = this.cur.options[this.#picks[0]]?.next;
		return id ? this.stage.steps.find((x) => x.id === id) : undefined;
	}

	/** The steps played in turn: every step no option leads to. */
	get #sequence(): Step[] {
		const targets = new Set(this.stage.steps.flatMap((x) => x.options.flatMap((o) => (o.next ? [o.next] : []))));
		return this.stage.steps.filter((x) => !x.id || !targets.has(x.id));
	}

	get title() {
		const ok = !!this.verdict?.ok;
		return this.rules.title?.(this.cur, ok, this.#picks) ?? (ok ? 'Right move.' : 'Not quite.');
	}

	/** Start on a read-aloud stage. */
	begin() {
		this.started = true;
		this.start();
	}

	/** Reads the step aloud, on a stage with a voice. */
	read() {
		if (!this.stage.voice || !this.started) return;
		const s = this.cur;
		this.voice?.say(`${s.set ?? ''} ${s.ask} You can: ${s.options.map((o) => o.text).join('. ')}.`);
	}

	start() {
		this.at = 0;
		this.right = 0;
		this.#used = [];
		this.deal();
	}

	deal() {
		const pool = this.stage.steps.flatMap((x, i) => (x.level ? [{ id: x.id ?? String(i), level: x.level, x }] : []));
		if (this.rules.pick) {
			const x = this.rules.pick(this.#used, this.at);
			this.#used.push(x.id ?? x.ask);
			this.show(x);
		} else if (this.leveled && pool.length) {
			const got = this.ladder!.pick(pool, this.#used);
			this.#used.push(got.id);
			this.show(got.x);
		} else this.show(this.#sequence[this.at]);
	}

	show(step: Step) {
		// A levelled stage shows an option only from its level up.
		const lv = this.ladder?.level ?? 1;
		this.cur = this.leveled ? { ...step, options: step.options.filter((o) => (o.level ?? 0) <= lv) } : step;
		this.#picks = [];
		this.showHint = false;
		this.notes = [];
		this.verdict = null;
		this.dealt += 1;
		this.read();
	}

	commit(picks: number[]) {
		if (this.verdict) return;
		const judged = judgeSteps(this.step, picks).verdict;
		const verdict = { ...judged, ok: this.rules.ok?.(this.step, picks, judged.ok) ?? judged.ok };
		if (verdict.ok) this.right += 1;
		this.#picks = picks;
		if (this.leveled) {
			const l = this.ladder!;
			this.notes = ladderNotes(l.answer(this.step.id ?? this.step.ask, verdict.ok, this.showHint, this.step.level || l.level), this.stage.ladder, l.level);
		}
		this.rules.onanswer?.(this.step, verdict.ok, this.at);
		this.verdict = verdict;
		if (this.stage.voice) {
			const said = [this.title, this.step.lesson ?? '', ...this.notes.map((n) => n.text)];
			this.voice?.say(said.join(' '));
		}
	}

	next() {
		const follow = this.follow;
		if (follow) return this.show(follow);
		if (this.at + 1 >= this.total) {
			const v = this.stage.voice;
			if (v && !this.more && this.ladder) this.voice?.say(tier(v.finish, this.ladder.score));
			return this.end();
		}
		this.at += 1;
		this.deal();
	}
}
