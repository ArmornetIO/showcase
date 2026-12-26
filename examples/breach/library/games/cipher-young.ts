// Cipher Room's first lock for grades 3–5 (unit E8, "Secret codes"): only the
// shift-dial lock, played on a cipher wheel like the unplugged one, so the
// paper wheel a class builds and the one on screen turn the same way. Shifts
// stay small so a student finds each one by turning, not by working it out.
import type { IconName } from 'showcase';

export const YOUNG_STAGES: { name: string; icon: IconName; lesson: string }[] = [
	{ name: 'Note 1', icon: 'file-text', lesson: 'Every letter moved 1 place.' },
	{ name: 'Note 2', icon: 'file-text', lesson: 'Every letter moved 2 places.' },
	{ name: 'Note 3', icon: 'file-text', lesson: 'Every letter moved 3 places.' },
	{ name: 'Your code', icon: 'lock', lesson: 'Your friend turned back by your secret number.' }
];

export const YOUNG_NOTES: { plain: string; key: number; prompt: string }[] = [
	{
		plain: 'MEET ME AT THE SWINGS',
		key: 1,
		prompt: 'Maya passed you a note in code. Turn the wheel until it reads as words.'
	},
	{
		plain: 'BRING A SNACK FOR THE BUS',
		key: 2,
		prompt: 'Here is another note from Maya. Turn the wheel again.'
	},
	{
		plain: 'SEE YOU AT NORTHFIELD PARK',
		key: 3,
		prompt: 'One more note. This one is a little harder.'
	}
];

export const YOUNG_WRITE_PROMPT =
	'Now write a secret note for a friend. Tap words, then turn the wheel to pick your secret number.';

/** One hint each: younger players reach "Show me" after a single hint. */
export const YOUNG_HINTS: string[][] = [
	['Turn the wheel one click at a time. Stop when the note shows real words.'],
	['Each click changes every letter. Keep turning until you can read it.'],
	['Look for a short word you know, like AT or SEE.'],
	['Tap a few words to make your note. Then turn the wheel to any number from 1 to 25.']
];

/** Tiles to build a note from, so nobody has to type. */
export const YOUNG_WORDS = [
	'MEET',
	'ME',
	'AT',
	'THE',
	'LIBRARY',
	'PARK',
	'GYM',
	'LUNCH',
	'AFTER',
	'SCHOOL',
	'BRING',
	'YOUR',
	'BOOK',
	'BALL'
];
export const YOUNG_MAX_WORDS = 5;
/** What "Show me" writes when the note is still empty. */
export const YOUNG_SAMPLE = ['MEET', 'ME', 'AT', 'LUNCH'];

export interface FriendPick {
	text: string;
	ok: boolean;
	why: string;
}
export const YOUNG_FRIEND: { ask: string; options: FriendPick[] } = {
	ask: 'Your friend gets the note. How will they read it?',
	options: [
		{
			text: 'Read it just as it is',
			ok: false,
			why: 'It still looks like jumbled letters. Your friend needs your secret number.'
		},
		{ text: 'Turn the wheel back by my secret number', ok: true, why: '' },
		{
			text: 'Guess every letter, one by one',
			ok: false,
			why: 'That would take a long time. If you tell them your secret number, it’s quick.'
		}
	]
};

export const YOUNG_VERDICTS = [
	{
		title: 'You cracked it!',
		text: 'Every letter moved 1 place along the alphabet. The secret number was 1.'
	},
	{
		title: 'Cracked again.',
		text: 'This time every letter moved 2 places. Trying each number is how code breakers start.'
	},
	{
		title: 'Three for three.',
		text: 'This one moved 3 places. A computer can try all 25 numbers in a blink, so real codes use much bigger secrets.'
	},
	{
		title: 'Your friend read it.',
		text: 'They turned the wheel back by your secret number. Without that number, your note is just jumbled letters.'
	}
];
