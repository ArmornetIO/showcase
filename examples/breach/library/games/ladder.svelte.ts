// A mini game's place on the level rule every game shares (game bible, rung
// 4): two right in a row moves a student up a level, two misses moves them down
// with the hint back, and each change is said out loud. The rule is
// engine/edu's (rules.yaml), stepped through the rules engine; this class holds
// the game's state, says the change, and reports every answer for the adaptive
// engine. Render games inside RulesGate, which loads the engine first.
import type { IconName } from 'showcase';
import type { DemoId } from '../titles.js';
import { skillsFor } from '../skills.js';
import { levelsOf, step, type Edition } from '../rules.js';
import { LADDER } from '../rules.gen.js';

/** The four-level ladder on the AI Adaptive Learning tab. */
export type Level = 1 | 2 | 3 | 4;

/** One answer, in the shape the engine will store. Nothing the student typed. */
export interface Attempt {
	game: DemoId;
	item: string;
	level: number;
	right: boolean;
	hint: boolean;
	skills: string[];
	/** The level after this answer, so a student can resume where they got to. */
	next: number;
}

export interface LevelNote {
	icon: IconName;
	text: string;
}

export interface LadderOptions {
	/** The edition this game is playing; its level count comes from the rules.
	 *  Default main. */
	edition?: Edition;
	/** Where the student starts; the engine will set this. Default 1. */
	start?: number;
	/** Called after every answer, for the engine. */
	onanswer?: (a: Attempt) => void;
}

export class Ladder {
	level = $state(1);
	/** True while the student is getting extra help: after a miss, and at the start. */
	support = $state(true);
	history = $state<Attempt[]>([]);
	streak = 0;
	misses = 0;

	readonly top: number;
	readonly first: number;
	readonly skills: string[];
	readonly #onanswer?: (a: Attempt) => void;

	constructor(
		readonly game: DemoId,
		opts: LadderOptions
	) {
		this.top = Math.max(1, levelsOf(game, opts.edition));
		this.first = Math.min(Math.max(1, opts.start ?? 1), this.top);
		this.skills = skillsFor(game);
		this.#onanswer = opts.onanswer;
		this.level = this.first;
	}

	get score() {
		return this.history.filter((h) => h.right).length;
	}

	get rounds() {
		return this.history.length;
	}

	/** Starts over; a game that carries the level into its next round passes it. */
	reset(level = this.first) {
		this.level = Math.min(Math.max(1, level), this.top);
		this.support = true;
		this.history = [];
		this.streak = this.misses = 0;
	}

	/** Records one answer and applies the rule. Returns what changed, to say.
	 *  `at` is the level the item was really played at, for a game whose
	 *  content is fixed for a whole round while the ladder moves. */
	answer(item: string, right: boolean, hint = false, at = this.level): LevelNote[] {
		const a: Attempt = {
			game: this.game,
			item,
			level: at,
			right,
			hint,
			skills: this.skills,
			next: this.level
		};
		const { state, move } = step(
			{
				level: this.level,
				top: this.top,
				streak: this.streak,
				misses: this.misses,
				support: this.support,
				answers: this.history.length
			},
			right
		);
		this.level = state.level;
		this.streak = state.streak;
		this.misses = state.misses;
		this.support = state.support;
		const said: LevelNote[] = [];
		if (move.hints_step) said.push({ icon: 'hand', text: 'Got it, so the hints step back.' });
		if (move.up)
			said.push({
				icon: 'arrow-up',
				text: `${count(LADDER.up_after)} right in a row: moving up to level ${this.level}.`
			});
		if (move.down)
			said.push({
				icon: 'arrow-down',
				text: `${count(LADDER.down_after)} misses: back to level ${this.level} to rebuild.`
			});
		a.next = this.level;
		this.history = [...this.history, a];
		this.#onanswer?.(a);
		return said;
	}

	/** Picks an unused item at the current level, falling back to the levels
	 *  next to it, then to anything unused. */
	pick<T extends { id: string; level: number }>(pool: T[], used: string[]): T {
		const fresh = pool.filter((p) => !used.includes(p.id));
		const at = (lv: number) => fresh.filter((p) => p.level === lv);
		let from = at(this.level);
		if (!from.length) from = [...at(this.level - 1), ...at(this.level + 1)];
		if (!from.length) from = fresh.length ? fresh : pool;
		return from[Math.floor(Math.random() * from.length)];
	}
}

const count = (n: number) => ['None', 'One', 'Two', 'Three', 'Four'][n] ?? String(n);
