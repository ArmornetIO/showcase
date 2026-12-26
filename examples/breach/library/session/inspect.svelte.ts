// The inspect loop: pick an item for the student's level, take the call from
// the round, judge it against the item, say what the Ladder changed, and on
// to the next until the stage's rounds are done. The pack supplies only what
// can't be data (its own picker, a call that depends on more than the
// answer); the words are the stage's.
import type { InspectAnswer, InspectVerdict } from '../../minigames/round.js';
import type { Call } from '../../minigames/parts/Calls.svelte';
import type { InspectItem, InspectPart, InspectStage } from '../../minigames/rounds.gen.js';
import { judgeInspect } from '../../minigames/judge.js';
import type { Ladder } from '../games/ladder.svelte.js';
import type { Voice } from '../games/voice.svelte.js';
import { onward, type Frame, type Loop } from './frame.js';
import { fill, ladderNotes, tier, type Note } from './words.js';

/** What the student flagged over a play, for the debrief. */
export interface Tally {
	found: number;
	reds: number;
	falseFlags: number;
}

/** An inspect stage's behaviour past its words. */
export interface InspectRules<T extends InspectItem> {
	items: T[];
	parts?: InspectPart[];
	/** The calls for one item, when they change from item to item. */
	callsOf?: (item: T) => Call[];
	/** The parts of one item, when they change from item to item. */
	partsOf?: (item: T) => InspectPart[];
	/** Whether a call is right, when more than the answer is. */
	accepts?: (item: T, call: string) => boolean;
	/** Which half a round plays, in place of the stage's topics (a unit's half). */
	topicAt?: (round: number) => string;
	/** A miss steers the next picks toward items with the same key. */
	steer?: (item: T) => string;
	/** The pack picks its own next item, from the ids already shown. */
	pick?: (used: string[], round: number) => T;
	ondecide?: (item: T, call: string, right: boolean) => void;
	onround?: (item: T) => void;
	good?: (item: T, part: string) => boolean;
	/** Calls wait until this is true: the item needs a look first. */
	ready?: (item: T) => boolean;
	kicker?: (round: number, item: T) => string;
	task?: (item: T) => string;
	verdict?: (item: T, call: string, right: boolean) => string;
	why?: (item: T, call: string) => string;
	miss?: (item: T) => Note;
	/** Read aloud, for a stage with a voice. */
	read?: (item: T, hint: boolean) => string;
}

export class InspectLoop<T extends InspectItem> implements Loop {
	started = $state(true);
	showHint = $state(false);
	misses = $state<Record<string, number>>({});
	used = $state<string[]>([]);
	notes = $state<Note[]>([]);
	cur = $state() as T;
	answer = $state<InspectAnswer | null>(null);
	verdict = $state<InspectVerdict | null>(null);
	/** Rounds answered this stage. */
	n = $state(0);
	tally = $state<Tally>({ found: 0, reds: 0, falseFlags: 0 });
	/** Items dealt over the mount, so each round draws fresh. */
	dealt = $state(0);

	constructor(
		readonly stage: InspectStage,
		readonly rules: InspectRules<T>,
		readonly ladder: Ladder,
		readonly voice: Voice,
		readonly more: boolean,
		readonly end: () => void
	) {
		this.cur = rules.items[0];
		// A browser only speaks after a tap, so a read-aloud stage opens on Start.
		this.started = !stage.voice;
	}

	get rounds() {
		return this.stage.rounds;
	}
	get support() {
		const h = this.stage.hint;
		return !!h?.stays || (this.ladder.support && (!h?.afterMiss || this.n > 0));
	}
	get calls(): Call[] {
		return this.rules.callsOf ? this.rules.callsOf(this.cur) : (this.stage.calls ?? []);
	}
	get parts(): InspectPart[] {
		return this.rules.partsOf ? this.rules.partsOf(this.cur) : (this.rules.parts ?? []);
	}
	get ready() {
		return !this.rules.ready || this.rules.ready(this.cur);
	}
	get task() {
		return this.rules.task ? this.rules.task(this.cur) : fill(this.stage.task ?? '', this.cur);
	}
	topicAt(r: number): string | undefined {
		return this.rules.topicAt ? this.rules.topicAt(r) : this.stage.topics?.[r];
	}

	get frame(): Frame {
		const s = this.stage;
		const round = Math.min(this.n - (this.answer === null ? 0 : 1), this.rounds - 1);
		const v = this.verdict;
		return {
			title: s.title,
			kicker: this.rules.kicker ? this.rules.kicker(round, this.cur) : fill(s.kicker, this.cur),
			stats: [
				{
					label: s.labels?.round ?? 'Round',
					value: `${Math.min(this.n + (this.answer === null && this.started ? 1 : 0), this.rounds)}/${this.rounds}`
				},
				...(s.labels?.level ? [{ label: 'Level', value: `${this.ladder.level}` }] : []),
				{ label: s.labels?.score ?? (s.voice ? 'Stars' : 'Score'), value: `${this.ladder.score}` }
			],
			progress: this.n / this.rounds,
			verdict:
				this.answer === null || v === null
					? null
					: {
							ok: v.ok,
							title: this.title(this.answer.call, v.ok),
							text: this.why(this.answer.call),
							notes: this.notes,
							next: this.n >= this.rounds ? onward(this.more, s.done) : (s.next ?? 'Next'),
							onnext: () => this.next()
						}
		};
	}

	title(call: string, ok: boolean): string {
		if (this.rules.verdict) return this.rules.verdict(this.cur, call, ok);
		const w = this.stage.verdict ?? {};
		const cell = w.cells?.[`${call}/${this.cur.answer}`];
		if (cell) return cell;
		const head = ok ? (w.right ?? 'Right.') : (w.wrong ?? 'Not quite.');
		const tail = w.answers?.[this.cur.answer];
		return tail ? `${head} ${tail}` : head;
	}

	why(call: string): string {
		return this.rules.why ? this.rules.why(this.cur, call) : this.cur.why;
	}

	start() {
		this.started = true;
		this.n = 0;
		this.misses = {};
		this.used = [];
		this.notes = [];
		this.tally = { found: 0, reds: 0, falseFlags: 0 };
		this.deal();
	}

	/** On to the next round, or past the last one. */
	next() {
		if (this.n >= this.rounds) {
			const v = this.stage.voice;
			if (v && !this.more) this.voice.say(tier(v.finish, this.ladder.score));
			return this.end();
		}
		this.deal();
	}

	deal() {
		this.answer = null;
		this.verdict = null;
		this.showHint = !!this.stage.hint?.auto && this.support;
		this.cur = this.pick();
		this.dealt += 1;
		this.used = [...this.used, this.cur.id];
		this.rules.onround?.(this.cur);
		this.read();
	}

	read() {
		if (this.stage.voice && this.rules.read) this.voice.say(this.rules.read(this.cur, this.showHint));
	}

	openHint() {
		this.showHint = true;
		if (this.stage.voice) this.voice.say(`Hint: ${this.cur.hint}`);
	}

	// Narrow only while something is left, so a short pool never stalls a round.
	#narrow(from: T[], keep: (t: T) => boolean) {
		const n = from.filter(keep);
		return n.length ? n : from;
	}

	get focus(): string | null {
		const keys = Object.entries(this.misses).sort((a, b) => b[1] - a[1]);
		return keys.length && (keys.length === 1 || keys[0][1] > keys[1][1]) ? keys[0][0] : null;
	}

	pick(): T {
		const { rules, ladder } = this;
		const r = this.n;
		if (rules.pick) return rules.pick(this.used, r);
		let fresh = rules.items.filter((t) => !this.used.includes(t.id));
		const want = this.stage.pattern?.[r];
		if (want) fresh = this.#narrow(fresh, (t) => t.answer === want);
		const topic = this.topicAt(r);
		if (topic) fresh = this.#narrow(fresh, (t) => (t.topic ?? topic) === topic);
		const at = (lv: number) => fresh.filter((t) => t.level === lv);
		let pool = at(ladder.level);
		if (!pool.length) pool = [...at(ladder.level + 1), ...at(ladder.level - 1)];
		if (!pool.length) pool = fresh.length ? fresh : rules.items;
		const focus = this.focus;
		const aimed = focus && rules.steer ? pool.filter((t) => rules.steer!(t) === focus) : [];
		const from = aimed.length ? aimed : pool;
		return from[Math.floor(Math.random() * from.length)];
	}

	commit(a: InspectAnswer) {
		if (this.answer !== null || !this.ready) return;
		const { cur, stage, rules } = this;
		const v = judgeInspect(cur, a, this.calls.map((c) => c.id), rules.accepts, stage.alwaysRight);
		this.answer = a;
		rules.ondecide?.(cur, a.call, v.ok);
		if (stage.flags) {
			const reds = Object.keys(cur.red);
			this.tally = {
				found: this.tally.found + reds.filter((p) => a.flagged.includes(p)).length,
				reds: this.tally.reds + reds.length,
				falseFlags: this.tally.falseFlags + a.flagged.filter((p) => !cur.red[p]).length
			};
		}
		const stepBack = stage.hint?.stepBack ?? 'Got it with a hint, so the hints step back.';
		const said: Note[] = ladderNotes(this.ladder.answer(cur.id, v.ok, this.showHint), stage.ladder, this.ladder.level).flatMap(
			(n) => (n.icon !== 'hand' || stage.ladder?.hand ? [n] : stage.hint?.stays ? [] : [{ ...n, text: stepBack }])
		);
		this.n += 1;
		if (!v.ok) {
			if (rules.steer) {
				const k = rules.steer(cur);
				this.misses = { ...this.misses, [k]: (this.misses[k] ?? 0) + 1 };
			}
			const m = rules.miss?.(cur) ?? stage.miss?.[cur.answer] ?? stage.miss?.any;
			if (m) said.unshift({ ...m, text: fill(m.text, cur) });
		}
		const r = this.n;
		if (stage.topic && r < this.rounds && this.topicAt(r) !== this.topicAt(r - 1))
			said.push({ icon: 'arrow-right', text: stage.topic });
		if (r >= this.rounds && stage.end) said.push(stage.end);
		this.notes = said;
		this.verdict = v;
		if (stage.voice) this.voice.say(`${this.title(a.call, v.ok)} ${this.why(a.call)} ${said.map((n) => n.text).join(' ')}`);
	}
}
