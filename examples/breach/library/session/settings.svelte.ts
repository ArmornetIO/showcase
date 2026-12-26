// The settings loop: the pack builds each step when it's reached (a step can
// depend on every call before it); the student sets the device and commits;
// the pack's judge says what it came to; the Ladder's notes are said in the
// stage's words. After the last step, the recap if the pack has one.
import type { SettingsItem } from '../../minigames/settings/SettingsRound.svelte';
import type { PackStage } from '../../minigames/rounds.gen.js';
import type { Ladder } from '../games/ladder.svelte.js';
import { onward, type Frame, type Loop } from './frame.js';
import { ladderNotes, type Note } from './words.js';

/** What a committed step came to: the verdict bar's content. */
export interface Call {
	ok: boolean;
	title: string;
	text: string;
	notes?: Note[];
	/** The Ladder's item id. A call without one isn't scored (a page the
	 *  student only reviews). */
	item?: string;
}

/** One step of a play: a page the student sets, or a moment they read. */
export interface SettingsStep extends SettingsItem {
	hint?: string;
	/** The hint is on offer whatever the Ladder says. */
	hintStays?: boolean;
	/** The call, made on Continue. Null moves straight on with no verdict. */
	judge: () => Call | null;
	/** The verdict's button. */
	next?: string;
}

export interface SettingsRules {
	stats: () => { label: string; value: string }[];
	/** 0 to 1. */
	progress: () => number;
	/** Puts the pack back to its first step. */
	start: () => void;
	/** The next step, or null once the play is over. */
	next: () => SettingsStep | null;
	/** Said first on a miss; hadSupport is whether the hint was on offer. */
	miss?: (hadSupport: boolean) => Note | null;
	/** The brief column's width beside the device. */
	width?: string;
}

export class SettingsLoop implements Loop {
	cur = $state<SettingsStep | null>(null);
	call = $state<Call | null>(null);
	showHint = $state(false);
	recap = $state(false);

	constructor(
		readonly stage: PackStage,
		readonly rules: SettingsRules,
		readonly ladder: Ladder,
		readonly hasRecap: boolean,
		readonly more: boolean,
		readonly end: () => void
	) {}

	get frame(): Frame {
		const c = this.call;
		return {
			title: this.stage.title,
			kicker: this.stage.kicker,
			stats: this.rules.stats(),
			progress: this.cur && !this.recap ? this.rules.progress() : 1,
			verdict:
				c && this.cur
					? { ok: c.ok, title: c.title, text: c.text, notes: c.notes, next: this.cur.next ?? 'Next', onnext: () => this.advance() }
					: null
		};
	}

	get hint(): string | undefined {
		const cur = this.cur;
		return cur?.hint && (this.ladder.support || cur.hintStays) && !this.call ? cur.hint : undefined;
	}

	/** The recap's button. */
	get onward() {
		return onward(this.more, this.stage.done);
	}

	start() {
		this.recap = false;
		this.rules.start();
		this.advance();
	}

	advance() {
		this.call = null;
		this.showHint = false;
		this.cur = this.rules.next();
		if (this.cur) return;
		if (this.hasRecap) this.recap = true;
		else this.end();
	}

	commit() {
		const cur = this.cur;
		if (!cur || this.call || (cur.ready && !cur.ready())) return;
		const c = cur.judge();
		if (!c) return this.advance();
		const notes: Note[] = [];
		if (c.item) {
			const hadSupport = this.ladder.support;
			notes.push(...ladderNotes(this.ladder.answer(c.item, c.ok, this.showHint), this.stage.ladder, this.ladder.level));
			const m = !c.ok && this.rules.miss?.(hadSupport);
			if (m) notes.unshift(m);
		}
		this.call = { ...c, notes: [...(c.notes ?? []), ...notes] };
	}

	alt() {
		this.cur?.alt?.run();
		this.advance();
	}
}
