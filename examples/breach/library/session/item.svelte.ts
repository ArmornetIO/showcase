// The loop for a mechanic whose stage carries its own items (order, match,
// trace, editor): one item a round, judged against itself. A stage that sets
// rounds deals that many by the student's level and says what the Ladder
// changed; one that doesn't plays every item in turn.
import type { Component } from 'svelte';
import type { Meta, Stage } from '../../minigames/rounds.gen.js';
import type { Scored } from '../../minigames/round.js';
import type { Ladder } from '../games/ladder.svelte.js';
import { onward, type Frame, type Loop } from './frame.js';
import { ladderNotes, type Note } from './words.js';

/** One mechanic the loop can play: its items on a stage, its judge and its round. */
export interface Mechanic<I, A, V extends { ok: boolean }> {
	items: (stage: Stage) => I[];
	judge: (item: I, answer: A) => Scored<V>;
	// The rounds differ in their extra props, so the map holds them loosely.
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	round: Component<any>;
}

export interface ItemRules {
	/** Said on the verdict past the item's lesson. */
	text?: (item: Meta, ok: boolean) => string | undefined;
	onanswer?: (item: Meta, ok: boolean, right: number, total: number) => void;
}

export class ItemLoop<I extends Meta, A, V extends { ok: boolean }> implements Loop {
	cur = $state() as I;
	verdict = $state<V | null>(null);
	notes = $state<Note[]>([]);
	n = $state(0);
	right = $state(0);
	used: string[] = [];
	/** Items dealt over the mount, so each round draws fresh. */
	dealt = $state(0);
	readonly items: I[];

	constructor(
		readonly stage: Stage,
		readonly mechanic: Mechanic<I, A, V>,
		readonly ladder: Ladder,
		readonly rules: ItemRules,
		readonly more: boolean,
		readonly end: () => void
	) {
		this.items = mechanic.items(stage);
		this.cur = this.items[0];
	}

	get leveled() {
		return !!this.stage.rounds;
	}
	get total() {
		return this.stage.rounds || this.items.length;
	}
	get round() {
		return this.mechanic.round;
	}

	get frame(): Frame {
		const s = this.stage;
		const v = this.verdict;
		const last = this.n + 1 >= this.total;
		const stats = [
			{ label: s.labels?.round ?? 'Round', value: `${Math.min(this.n + 1, this.total)}/${this.total}` },
			// Every item answers the Ladder, so the score is the whole play's.
			{ label: s.labels?.score ?? 'Score', value: `${this.ladder.score}` }
		];
		if (s.labels?.level) stats.push({ label: 'Level', value: `${this.ladder.level}` });
		const extra = v ? this.rules.text?.(this.cur, v.ok) : undefined;
		return {
			title: this.cur.title ?? s.title,
			kicker: s.kicker,
			prompt: v ? undefined : s.task,
			stats,
			progress: (this.n + (v ? 1 : 0)) / this.total,
			verdict: v && {
				ok: v.ok,
				title: v.ok ? 'Right.' : 'Not quite.',
				text: [this.cur.lesson, extra].filter(Boolean).join(' ') || undefined,
				notes: this.notes,
				next: last ? onward(this.more, s.done) : (s.next ?? 'Next'),
				onnext: () => this.next()
			}
		};
	}

	start() {
		this.n = 0;
		this.right = 0;
		this.used = [];
		this.deal();
	}

	deal() {
		const fresh = this.leveled
			? this.ladder.pick(
					this.items.map((it, i) => ({ id: it.id ?? String(i), level: it.level ?? 1, it })),
					this.used
				).it
			: this.items[this.n];
		this.cur = fresh;
		this.used.push(fresh.id ?? String(this.items.indexOf(fresh)));
		this.verdict = null;
		this.notes = [];
		this.dealt += 1;
	}

	commit(answer: A) {
		if (this.verdict) return;
		const { verdict, right, total } = this.mechanic.judge(this.cur, answer);
		if (verdict.ok) this.right += 1;
		const id = this.cur.id ?? `${this.stage.kind}-${this.n}`;
		this.notes = ladderNotes(this.ladder.answer(id, verdict.ok, false, this.cur.level ?? this.ladder.level), this.stage.ladder, this.ladder.level);
		this.rules.onanswer?.(this.cur, verdict.ok, right, total);
		this.verdict = verdict;
	}

	next() {
		if (this.n + 1 >= this.total) return this.end();
		this.n += 1;
		this.deal();
	}
}
