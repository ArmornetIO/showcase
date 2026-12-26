// Passphrase Lab's guess counter. It counts guesses the way cracking tools
// actually guess: leaked passwords first, then words with the usual tweaks (a
// capital, a number on the end, 0 for o), and only then every combination of
// characters. Counting character types instead, as most strength meters do,
// would teach the opposite of the lesson: that a short jumble beats a long run
// of plain words. A teaching estimate, not a strength checker.
import type { IconName } from 'showcase';

/** A stolen password file and one gaming computer. */
export const GUESSES_PER_SECOND = 1e10;
export const YEAR = 365.25 * 24 * 3600;
export const GOAL_SECONDS = 100 * YEAR;

const LEAKED_RANK = 100;
const COMMON_RANK = 2_000;
const DICTIONARY = 50_000;

const LEAKED = new Set([
	'123456',
	'12345678',
	'123456789',
	'1234567890',
	'111111',
	'000000',
	'123123',
	'654321',
	'password',
	'qwerty',
	'qwertyuiop',
	'asdf',
	'asdfgh',
	'zxcvbnm',
	'abc',
	'abcdef',
	'iloveyou',
	'letmein',
	'welcome',
	'admin',
	'login',
	'monkey',
	'dragon',
	'football',
	'baseball',
	'soccer',
	'sunshine',
	'princess',
	'master',
	'shadow',
	'superman',
	'batman',
	'starwars',
	'trustno',
	'hello',
	'freedom',
	'whatever',
	'summer',
	'charlie'
]);

// The words a student reaches for first, so the words a guesser tries first.
const COMMON = new Set([
	'i',
	'a',
	'my',
	'me',
	'you',
	'the',
	'and',
	'is',
	'love',
	'like',
	'best',
	'cool',
	'happy',
	'life',
	'home',
	'dog',
	'cat',
	'puppy',
	'kitty',
	'fish',
	'horse',
	'tiger',
	'lion',
	'bear',
	'eagle',
	'wolf',
	'winter',
	'spring',
	'fall',
	'basketball',
	'hockey',
	'tennis',
	'dance',
	'music',
	'game',
	'gamer',
	'player',
	'ninja',
	'pizza',
	'taco',
	'chocolate',
	'cookie',
	'candy',
	'rainbow',
	'star',
	'angel',
	'lucky',
	'magic',
	'secret',
	'blue',
	'red',
	'green',
	'purple',
	'pink',
	'black',
	'white',
	'orange',
	'yellow',
	'friend',
	'family',
	'mom',
	'dad',
	'baby',
	'school',
	'north',
	'northfield',
	'money',
	'apple',
	'banana',
	'flower',
	'beach',
	'ocean',
	'sky',
	'moon',
	'sun',
	'fire',
	'ice',
	'snow',
	'king',
	'queen',
	'boss',
	'winner',
	'forever',
	'always',
	'max',
	'bella',
	'luna',
	'daisy',
	'buddy',
	'jordan',
	'michael'
]);

const LEET: Record<string, string> = {
	'0': 'o',
	'1': 'i',
	'3': 'e',
	'4': 'a',
	'5': 's',
	'7': 't',
	'@': 'a',
	$: 's'
};

const POOLS: [RegExp, number][] = [
	[/[a-z]/, 26],
	[/[A-Z]/, 26],
	[/[0-9]/, 10],
	[/[^a-zA-Z0-9\s]/, 33],
	[/\s/, 1]
];
const pool = (s: string) => POOLS.reduce((n, [re, k]) => (re.test(s) ? n + k : n), 0);
const everyCombo = (s: string) => pool(s) ** s.length;

const isCommon = (w: string) => COMMON.has(w) || (w.endsWith('s') && COMMON.has(w.slice(0, -1)));
// A real guesser holds every English word. Without shipping a dictionary,
// "has a vowel and no long consonant run" tells words from keyboard mash.
const looksLikeWords = (w: string) => /[aeiouy]/.test(w) && !/[^aeiouy]{5}/.test(w);

export interface Reading {
	guesses: number;
	seconds: number;
	/** Why it falls when it does, in the order a guesser would get there. */
	reasons: string[];
}

export function read(pw: string): Reading {
	const leaked: string[] = [];
	const common: string[] = [];
	const dictionary: string[] = [];
	const runs: string[] = [];
	const jumble: string[] = [];
	const endings: string[] = [];
	let random = 0;
	let leet = false;
	let capital = false;
	let total = 1;

	for (const t of pw.split(/\s+/).filter(Boolean)) {
		if (LEAKED.has(t.toLowerCase())) {
			leaked.push(t.toLowerCase());
			total *= LEAKED_RANK;
			continue;
		}
		const first = t.search(/[a-zA-Z]/);
		if (first < 0) {
			jumble.push(t);
			total *= everyCombo(t);
			continue;
		}
		const last = t.length - 1 - [...t].reverse().findIndex((c) => /[a-zA-Z]/.test(c));
		const core = t.slice(first, last + 1);
		const affix = t.slice(0, first) + t.slice(last + 1);
		const plain = core.toLowerCase().replace(/[013457@$]/g, (c) => LEET[c]);

		let g: number;
		if (!/^[a-z]+$/.test(plain)) {
			jumble.push(core);
			g = everyCombo(core);
		} else {
			if (LEAKED.has(plain)) {
				leaked.push(plain);
				g = LEAKED_RANK;
			} else if (isCommon(plain)) {
				common.push(plain);
				g = COMMON_RANK;
			} else if (looksLikeWords(plain)) {
				const n = Math.max(1, Math.round(plain.length / 6));
				(n > 1 ? runs : dictionary).push(plain);
				random += n;
				g = DICTIONARY ** n;
			} else {
				jumble.push(core);
				g = 26 ** plain.length;
			}
			if (plain !== core.toLowerCase()) {
				leet = true;
				g *= 4;
			}
			const upper = core.replace(/[^A-Z]/g, '').length;
			if (upper) {
				const easy = /^[A-Z][^A-Z]*$/.test(core) || upper === core.length;
				capital ||= easy;
				g *= easy ? 2 : 2 ** upper;
			}
		}
		if (affix) {
			endings.push(affix);
			g *= everyCombo(affix);
		}
		total *= g;
	}

	const guesses = Math.min(total, everyCombo(pw));
	const q = (xs: string[]) => xs.map((x) => `“${x}”`).join(', ');
	const one = (xs: string[], a: string, b: string) => (xs.length === 1 ? a : b);
	const reasons = [
		leaked.length &&
			`${q(leaked)} ${one(leaked, 'is', 'are')} on every leaked-password list, so ${one(leaked, 'it’s', 'they’re')} among the very first guesses.`,
		jumble.length &&
			`${q(jumble)} ${one(jumble, 'isn’t', 'aren’t')} made of words, so the guesser has to try every combination of ${one(jumble, 'its', 'their')} characters.`,
		common.length &&
			(common.length === 1
				? `${q(common)} is a common word, one of the first few thousand a guesser tries.`
				: `${q(common)} are common words, each one of the first few thousand a guesser tries. A sentence about your life is easy to guess.`),
		dictionary.length &&
			`${q(dictionary)} ${one(dictionary, 'is a dictionary word', 'are dictionary words')}, ${one(dictionary, 'one', 'each one')} of about 50,000.`,
		runs.length &&
			`${q(runs)} ${one(runs, 'reads', 'read')} as words run together, each one of about 50,000.`,
		leet &&
			'Look-alike swaps, like 0 for o or @ for a, are among the first tricks a guesser tries.',
		capital && 'A capital first letter is one of the first things a guesser tries.',
		endings.length &&
			(endings.every((e) => /^\d+$/.test(e))
				? `Numbers on the end come next: ${q(endings)} ${one(endings, 'is', 'are')} tried right after the words.`
				: `Numbers and symbols on the ends add a little: they’re tried right after the words.`),
		random >= 2 &&
			'Every random word you add multiplies the guesses by about 50,000. That’s why length wins.'
	].filter((r): r is string => !!r);

	return { guesses, seconds: guesses / GUESSES_PER_SECOND, reasons: reasons.slice(0, 4) };
}

export type Band = 'weak' | 'fair' | 'strong';
export const band = (seconds: number): Band =>
	seconds < 86_400 ? 'weak' : seconds < GOAL_SECONDS ? 'fair' : 'strong';

/** 0 to 1 on a log scale, full at a million years. */
export const meter = (seconds: number) =>
	Math.min(1, Math.log10(seconds + 1) / Math.log10(1e6 * YEAR));

function plural(n: number, unit: string) {
	const v = Number(n.toPrecision(2));
	return `${v.toLocaleString('en-US')} ${unit}${v === 1 ? '' : 's'}`;
}

export function timeText(seconds: number): string {
	if (seconds < 1) return 'Instantly';
	if (seconds < 60) return plural(seconds, 'second');
	if (seconds < 3_600) return plural(seconds / 60, 'minute');
	if (seconds < 86_400) return plural(seconds / 3_600, 'hour');
	if (seconds < YEAR) return plural(seconds / 86_400, 'day');
	const years = seconds / YEAR;
	if (years > 1.38e10) return 'Longer than the universe has existed';
	if (years >= 1e9) return `${Number((years / 1e9).toPrecision(2))} billion years`;
	if (years >= 1e6) return `${Number((years / 1e6).toPrecision(2))} million years`;
	return plural(years, 'year');
}

/** A jumble: no spaces, and every kind of character a password rule asks for. */
export const isJumble = (pw: string) =>
	/^\S+$/.test(pw) &&
	/[a-z]/.test(pw) &&
	/[A-Z]/.test(pw) &&
	/\d/.test(pw) &&
	/[^a-zA-Z0-9]/.test(pw);
/** Plain words: lowercase letters and spaces, at least two words. */
export const isPlainWords = (pw: string) => /^[a-z]+( [a-z]+)+$/.test(pw.trim());

export const SAMPLES = [
	'P@ssw0rd!',
	'summer2025',
	'Tr0ub4dor&3',
	'Xk9#mQ2!',
	'my dog loves pizza',
	'velvet cactus orbit tuba'
];

// ── Levels ────────────────────────────────────────────────────────────────
// The same three stages at every level, in the same order: guessing, reuse,
// the fake page. Level 2 is the lab as it was first built. Level 1 compares two
// passwords instead of asking for a jumble and has fewer accounts; level 3 has
// a site with odd password rules and reuse the student has to spot in a
// password manager, tweaks included, because attackers try the tweaks first.

export type LabLevel = 1 | 2 | 3;
export const LEVEL_NAME: Record<LabLevel, string> = {
	1: 'Two passwords side by side',
	2: 'Length, then reuse',
	3: 'Odd rules and hidden reuse'
};

/** Level 1's comparison: the jumble looks stronger and isn't. */
export const COMPARE = ['Xk9#mQ2!', 'velvet cactus orbit tuba'] as const;
export const COMPARE_RIGHT = COMPARE[1];

/** Level 3: the student portal's rules, as odd as real sign-up forms get. */
export const RULES: { label: string; ok: (pw: string) => boolean }[] = [
	{ label: 'No spaces', ok: (pw) => !!pw && !/\s/.test(pw) },
	{ label: 'At least one number', ok: (pw) => /\d/.test(pw) },
	{ label: '32 characters at most', ok: (pw) => !!pw && pw.length <= 32 }
];
/** Words still, at least three of them, however the rules make you join them. */
export const isRulePhrase = (pw: string) =>
	RULES.every((r) => r.ok(pw)) && pw.split(/[^a-zA-Z]+/).filter((w) => w.length >= 3).length >= 3;

export interface Site {
	name: string;
	what: string;
	icon: IconName;
	twoStep: boolean;
	/** Level 3: what the password manager shows is saved for this account. */
	saved?: string;
}

const STORE: Site = { name: 'Kicks Club', what: 'Sneaker store', icon: 'package', twoStep: false };
const EMAIL: Site = {
	name: 'Your email',
	what: 'Where every reset link goes',
	icon: 'send',
	twoStep: true
};
const PORTAL: Site = {
	name: 'Northfield student portal',
	what: 'Grades and assignments',
	icon: 'file-text',
	twoStep: true
};
const GAME: Site = { name: 'Pixel Arena', what: 'Game account', icon: 'play', twoStep: true };

/** The first site is the one that gets breached. */
export const SITES: Record<LabLevel, Site[]> = {
	1: [STORE, EMAIL, PORTAL],
	2: [STORE, EMAIL, PORTAL, GAME],
	// Three accounts reuse the store's password: one exactly, two with the
	// tweaks people think make a new one. Two have their own already.
	3: [
		{ ...STORE, saved: 'maple-orbit-42' },
		{ ...EMAIL, saved: 'Maple-Orbit-42!' },
		{ ...PORTAL, saved: 'tidal-quiver-spoon-8' },
		{ ...GAME, saved: 'maple-orbit-42' },
		{
			name: 'Loopline',
			what: 'Photo sharing',
			icon: 'share-2',
			twoStep: false,
			saved: 'mapleorbit43'
		},
		{
			name: 'Northfield Public Library',
			what: 'Library card',
			icon: 'clipboard-list',
			twoStep: false,
			saved: 'R7#kx!pLm2q'
		}
	]
};

/** What a guesser does with a leaked password: drops the capitals, numbers and
 * symbols and tries the rest, so a tweak opens the account like a copy. */
const stem = (pw: string) => pw.toLowerCase().replace(/[^a-z]/g, '');
export const sameAs = (a: string, b: string) => stem(a) === stem(b);
