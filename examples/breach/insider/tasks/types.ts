// ── Task mini-games ─────────────────────────────────────────────────────────
// Each piece of work at a station, as a short game a player plays instead of
// holding still while a ring fills. Shift tasks (office.gen.ts `tasks`) are the
// loyal staff's work; worm steps (`milestones`) are the insider's, and are
// built to look like work to anyone watching.
//
// Not wired into the match yet: the server times every task by `channelS`
// (engine/breach/office), so playing one of these in a real shift needs a
// rules change. Until then they are played in the Game studio.

export type ShiftTask =
	| 'sort_mail'
	| 'greet_visitor'
	| 'review_code'
	| 'patch_laptop'
	| 'swap_drive'
	| 'read_build_logs'
	| 'rotate_keys'
	| 'trace_cable'
	| 'check_uplink'
	| 'brew_coffee';

export type WormStep = 'drop' | 'commit' | 'build' | 'sign' | 'call';

export type TaskKey = ShiftTask | WormStep;

export interface TaskResult {
	ok: boolean;
	/** What happened, in one plain sentence: shown when the game ends. */
	line: string;
}

/** Set by whatever hosts a task mini-game (the shift HUD, the studio) to hear
 *  when the player stops it: the work is dropped, as walking off a station
 *  drops a hold today. */
export interface TaskHost {
	onstop?: () => void;
	/** Extra time the player's character earns at this kind of work, and the
	 *  words that say why: "Architect · Tech +3". Read when the game opens. */
	perk?: { seconds: number; label: string };
}
export const TASK_HOST = Symbol('task-host');

export interface TaskGameProps {
	/** Called once, when the game is won, botched or runs out of time. */
	onfinish?: (r: TaskResult) => void;
	/** Holds the clock still, for the studio. */
	frozen?: boolean;
	/** Picks which round of content is dealt, so replays differ. */
	seed?: number;
}
