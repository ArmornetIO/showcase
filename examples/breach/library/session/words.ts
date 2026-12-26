// Saying a stage's words: filling {field} from an item, reading a list of
// tiers against a score, and putting the Ladder's notes in the stage's words.
import type { IconName } from 'showcase';
import type { LadderWords, Tier } from '../../minigames/rounds.gen.js';
import type { LevelNote } from '../games/ladder.svelte.js';

export interface Note {
	icon: IconName;
	text: string;
}

/** Fills each {key} in text from vars; an unknown key is left as written. */
export function fill(text: string, vars: object): string {
	const v = vars as Record<string, unknown>;
	return text.replace(/\{(\w+)\}/g, (m, k: string) =>
		typeof v[k] === 'string' || typeof v[k] === 'number' ? String(v[k]) : m
	);
}

/** The first tier the score reaches; the last tier has no `at`. */
export function tier(tiers: Tier[], score: number): string {
	return (tiers.find((t) => score >= (t.at ?? -Infinity)) ?? tiers[tiers.length - 1])?.text ?? '';
}

const KEY: Partial<Record<IconName, 'hand' | 'up' | 'down'>> = { hand: 'hand', 'arrow-up': 'up', 'arrow-down': 'down' };

/** The Ladder's notes as the stage words them: its own words for a note the
 *  stage doesn't reword, none for one it keeps quiet. */
export function ladderNotes(notes: LevelNote[], words: LadderWords | undefined, level: number): Note[] {
	return notes.flatMap((n) => {
		const key = KEY[n.icon];
		if (!key || !words) return [n];
		if (words.quiet?.includes(key)) return [];
		const said = (key === 'up' && words.upAt?.[level]) || words[key];
		return [{ ...n, text: said ? fill(said, { level }) : n.text }];
	});
}
