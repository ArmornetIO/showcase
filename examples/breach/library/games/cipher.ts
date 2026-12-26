// Cipher Room's codes, done for real: the shift and keyword ciphers are the
// classic ones, and the hash is SHA-256 from the browser's own crypto, so what
// a student sees on screen is what the method actually produces.
import type { IconName } from 'showcase';

const A = 65;
const letter = (n: number) => String.fromCharCode((((n % 26) + 26) % 26) + A);

/** Moves every capital letter n places along the alphabet. */
export const shift = (text: string, n: number) =>
	text.replace(/[A-Z]/g, (c) => letter(c.charCodeAt(0) - A + n));

const keyLetters = (key: string) => key.toUpperCase().replace(/[^A-Z]/g, '');

/** A keyword cipher: each letter moves by the next letter of the key. */
export function keyword(text: string, key: string, dir: 1 | -1): string {
	const k = keyLetters(key);
	if (!k) return text;
	let i = 0;
	return text.replace(/[A-Z]/g, (c) =>
		letter(c.charCodeAt(0) - A + dir * (k.charCodeAt(i++ % k.length) - A))
	);
}

export interface Cell {
	cipher: string;
	key: string;
	plain: string;
}

/** The message as words of letter cells, the key letter under each, so a
 * student sees every letter move by a different amount. Letters and single
 * spaces only. */
export function cells(cipher: string, key: string): Cell[][] {
	const k = keyLetters(key);
	const plain = keyword(cipher, key, -1);
	let n = 0;
	let at = 0;
	return cipher.split(' ').map((word) => {
		const out = [...word].map((c, j) => ({
			cipher: c,
			key: k ? k[(n + j) % k.length] : '',
			plain: plain[at + j]
		}));
		n += word.length;
		at += word.length + 1;
		return out;
	});
}

export async function sha256(s: string): Promise<string> {
	const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
	return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ── Levels ────────────────────────────────────────────────────────────────
// The same four locks and the same story at every level; only how much the
// room gives away changes. Level 2 is the room as it was first built. The two
// hints and "Show me" stay at every level, so no level can stall a class.

export type CipherLevel = 1 | 2 | 3;
export const LEVEL_NAME: Record<CipherLevel, string> = {
	1: 'Clues pointed out',
	2: 'Clues in the room',
	3: 'Fewer clues'
};

export interface RoomThing {
	icon: IconName;
	name: string;
	text: string;
}

export interface Pet {
	name: string;
	what: string;
}

export interface CipherSetup {
	level: CipherLevel;
	name: string;
	/** Lock 1: the first letter decoded for them, as a worked example. */
	firstLetter: boolean;
	/** Lock 1: the code-to-reading strip under the dial. */
	strip: boolean;
	/** Lock 1: a bigger dial and strip, easier to read and to hit. */
	bigDial: boolean;
	/** Lock 2. */
	keyword: string;
	room: RoomThing[];
	/** Every clue already turned over, so nothing is missed by not clicking. */
	roomOpen: boolean;
	/** The keyword's length, in the box, so a wrong guess shows early. */
	keyLength: boolean;
	keyHints: string[];
	/** Lock 3. */
	pets: Pet[];
	petNote: string;
	/** Whether a pet's button hashes the name as written, capital and all,
	 * so the student has to try the lowercase themselves. */
	petsAsWritten: boolean;
	hashHints: string[];
}

const TROPHY: RoomThing = {
	icon: 'star',
	name: 'Trophy',
	text: '“Regional Science Bowl, second place”'
};
const PENNANT: RoomThing = {
	icon: 'flag',
	name: 'Pennant',
	text: '“GO HAWKS! Northfield Science Club”'
};
const MASCOT_ROOM: RoomThing[] = [
	TROPHY,
	{
		icon: 'file-text',
		name: 'Sticky note',
		text: '“Keyword = our mascot. Don’t tell the juniors.”'
	},
	PENNANT
];
const MASCOT_HINTS = [
	'Look around the room. One of these things tells you the keyword.',
	'The sticky note says the keyword is the mascot. The pennant shows it.'
];
const PETS: Pet[] = [
	{ name: 'Pixel', what: 'hamster' },
	{ name: 'Nova', what: 'gecko' },
	{ name: 'Bolt', what: 'goldfish' },
	{ name: 'Mango', what: 'parrot' }
];
const PET_NOTE = '“Password is one of the class pets. All lowercase!”';
const HASH_HINTS = [
	'There’s no undo for a hash. Hash a guess, then compare it with the stored one.',
	'The note says it’s one of the class pets, in lowercase. Hash each name.'
];

const SETUPS: Record<CipherLevel, CipherSetup> = {
	1: {
		level: 1,
		name: LEVEL_NAME[1],
		firstLetter: true,
		strip: true,
		bigDial: true,
		keyword: 'HAWKS',
		room: MASCOT_ROOM,
		roomOpen: true,
		keyLength: true,
		keyHints: MASCOT_HINTS,
		pets: PETS,
		petNote: PET_NOTE,
		petsAsWritten: false,
		hashHints: HASH_HINTS
	},
	2: {
		level: 2,
		name: LEVEL_NAME[2],
		firstLetter: false,
		strip: true,
		bigDial: false,
		keyword: 'HAWKS',
		room: MASCOT_ROOM,
		roomOpen: false,
		keyLength: false,
		keyHints: MASCOT_HINTS,
		pets: PETS,
		petNote: PET_NOTE,
		petsAsWritten: false,
		hashHints: HASH_HINTS
	},
	// The mascot is still on the wall, now as the wrong answer, and the note
	// only points at the motto: the student has to connect the two.
	3: {
		level: 3,
		name: LEVEL_NAME[3],
		firstLetter: false,
		strip: false,
		bigDial: false,
		keyword: 'THINKFIRST',
		room: [
			TROPHY,
			{
				icon: 'file-text',
				name: 'Sticky note',
				text: '“Keyword: what we say before every experiment. No spaces.”'
			},
			PENNANT,
			{
				icon: 'message-square',
				name: 'Banner',
				text: '“Northfield Science Club. Our motto: Think first.”'
			}
		],
		roomOpen: false,
		keyLength: false,
		keyHints: [
			'Look around the room. The mascot is on the wall, but the note asks for something else.',
			'The note means the club motto. The banner shows it: type it with no space.'
		],
		pets: [...PETS, { name: 'Ziggy', what: 'turtle' }, { name: 'Biscuit', what: 'rabbit' }],
		petNote: '“Password is one of the class pets.”',
		petsAsWritten: true,
		hashHints: [
			'There’s no undo for a hash. Hash a guess, then compare it with the stored one.',
			'It’s one of the class pets. A hash changes completely with one capital letter, so try the names in lowercase.'
		]
	}
};

export const setupFor = (level: CipherLevel): CipherSetup => SETUPS[level];

// Lock 4: a public key, as a padlock passed across a watched hall.
export interface Pass {
	text: string;
	ok: boolean;
	/** What Riley gets to see, if anything. */
	riley?: string;
	/** What Riley now holds, when this goes wrong. */
	takes?: string;
	why: string;
}
export const HALL: { ask: string; options: Pass[] }[] = [
	{
		ask: 'What do you pass to Sam first?',
		options: [
			{
				text: 'A note asking Sam to send the code',
				ok: false,
				riley: 'The exit code, in Sam’s reply',
				takes: 'the exit code',
				why: 'Sam’s reply crossed the hall as plain writing, and Riley copied it.'
			},
			{
				text: 'The key to your padlock',
				ok: false,
				riley: 'A copy of your key',
				takes: 'your key',
				why: 'Riley copied the key. Anything locked with your padlock, Riley can now open too.'
			},
			{
				text: 'An open padlock. You keep its only key.',
				ok: true,
				riley: 'An open padlock',
				why: ''
			}
		]
	},
	{
		ask: 'Sam puts the code in a box. What should Sam do with it?',
		options: [
			{
				text: 'Lock it with your padlock and pass it back',
				ok: true,
				riley: 'A box locked with your padlock',
				why: ''
			},
			{
				text: 'Pass it back unlocked. Riley probably won’t look.',
				ok: false,
				riley: 'The exit code',
				takes: 'the exit code',
				why: 'Riley always looks. That’s the whole job.'
			},
			{
				text: 'Lock it with Sam’s own padlock, then pass Sam’s key across too',
				ok: false,
				riley: 'Sam’s key, then the box',
				takes: 'the exit code',
				why: 'The key crossed the hall as well, so Riley copied it and opened the box.'
			}
		]
	},
	{
		ask: 'The locked box is back with you. How do you open it?',
		options: [
			{ text: 'With the key that never left your hands', ok: true, why: '' },
			{
				text: 'Ask Sam to pass over a key that opens it',
				ok: false,
				riley: 'A key that opens the box',
				takes: 'the exit code',
				why: 'Any key that crosses the hall gets copied, and Riley opens the box first.'
			}
		]
	}
];
export const EXIT_CODE = '4 1 7';
