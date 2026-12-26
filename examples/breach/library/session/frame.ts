// What a stage shows in the game frame around its round, and what every
// stage's loop gives the Library host.
import type { Note } from './words.js';

export interface FrameVerdict {
	ok: boolean;
	title: string;
	text?: string;
	notes?: Note[];
	next: string;
	onnext: () => void;
}

export interface Frame {
	title: string;
	kicker: string;
	prompt?: string;
	stats: { label: string; value: string }[];
	/** 0 to 1. */
	progress: number;
	verdict: FrameVerdict | null;
}

/** A stage's loop: its frame, and how it begins. `end` is the host's, called
 *  when the stage's last verdict is passed. */
export interface Loop {
	readonly frame: Frame;
	start(): void;
}

/** What the last verdict's button says: on to the next stage, or the debrief. */
export const onward = (more: boolean, done: string | undefined) => (more ? (done ?? 'Next') : 'See your debrief');
