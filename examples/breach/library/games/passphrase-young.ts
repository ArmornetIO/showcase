// Passphrase Lab's Level 1 (grades 3–5): the same lab, built by tapping word
// tiles instead of typing, with the guess time said in kid terms. The guess
// counter is the real one (passphrase.ts), so a tile passphrase scores exactly
// as it would typed in the full game.
import { YEAR } from './passphrase.js';

// Every tile is a word the counter treats as one of ~50,000 (not a common
// word, eight letters or fewer), so each tap multiplies the guesses the same
// amount and the lesson is plainly "one more word".
export const TILE_ROWS: { label: string; words: string[] }[] = [
	{ label: 'Animals', words: ['walrus', 'gecko', 'llama', 'otter', 'badger'] },
	{ label: 'Things', words: ['tuba', 'cactus', 'pickle', 'kettle', 'rocket'] },
	{ label: 'Silly words', words: ['wobbly', 'sleepy', 'crunchy', 'velvet', 'zigzag'] }
];
export const MAX_WORDS = 6;

/** Jumbles to compare, each with the one reason a 9-year-old needs. */
export const JUMBLES: { pw: string; why: string }[] = [
	{ pw: 'P@ssw0rd!', why: 'Lots of people use this one, so a computer tries it first.' },
	{
		pw: 'Tr0ub4dor&3',
		why: 'It’s one word with a few letters swapped. Computers try those swaps right away.'
	},
	{ pw: 'Xk9#mQ2!', why: 'A jumble is hard to remember, and it still isn’t very long.' }
];

const STEPS: [number, string][] = [
	[1, 'Before you finish blinking'],
	[3_600, 'Before recess is over'],
	[86_400, 'Before bedtime'],
	[YEAR, 'Before your next birthday'],
	[12 * YEAR, 'Before you’re grown up'],
	[100 * YEAR, 'Longer than you’ll be a kid'],
	[300_000 * YEAR, 'Longer than anyone has ever lived'],
	[165e6 * YEAR, 'Longer than people have been on Earth']
];

export function kidTime(seconds: number): string {
	for (const [under, text] of STEPS) if (seconds < under) return text;
	return 'Longer than dinosaurs were around';
}

/** One short reason for a tile passphrase, where the full game lists up to four. */
export function kidReason(words: number): string {
	if (words === 1) return 'One word is easy to guess. Add more words!';
	return words < 5
		? 'Each new word makes the computer try about 50,000 times more guesses. Keep going!'
		: 'Each new word makes the computer try about 50,000 times more guesses. Long, and easy to remember!';
}
