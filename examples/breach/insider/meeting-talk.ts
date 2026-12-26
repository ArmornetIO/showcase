// ── What can be said in a meeting ────────────────────────────────────────────
// The meeting chat's sentences, each with blanks the speaker fills from what
// they know: a person, a place, a worm sign, what somebody was doing. Fixed
// wording keeps it fast to say with a controller and safe for a workplace;
// the free-text field is the exception. The offline bots speak from the same
// list, so their lines read like a player's.
//
// Pure: no Svelte.

/** A place as said in a sentence: "Bay B3", "the bays", "the coffee machine". */
export const place = (p: string) => (/^Bay /.test(p) ? p : /^The /.test(p) ? `the ${p.slice(4)}` : `the ${p[0]?.toLowerCase()}${p.slice(1)}`);

/** The worm's signs, by the reaction that carries each, as a witness puts them. */
export const SIGNS: { key: string; text: string }[] = [
	{ key: 'lobby_flicker', text: 'the lobby lights flicker' },
	{ key: 'bay_screens', text: 'the bays’ screens glitch' },
	{ key: 'server_flicker', text: 'the server room lights flicker' },
	{ key: 'rack_amber', text: 'the racks turn amber' },
	{ key: 'all_green', text: 'every screen go green' }
];

/** What somebody was seen doing. */
export const DOINGS = ['working at a station', 'standing still', 'walking off', 'near the server room door', 'reaching for a badge'];

export type Blank = 'person' | 'place' | 'sign' | 'doing';

export interface Sentence {
	id: string;
	group: string;
	/** `{person}`, `{place}`, `{sign}`, `{doing}` are its blanks. */
	text: string;
}

export const SENTENCES: Sentence[] = [
	{ id: 'was_at', group: 'Where I was', text: 'I was at {place}.' },
	{ id: 'was_with', group: 'Where I was', text: 'I was with {person} at {place}.' },
	{ id: 'saw_near', group: 'What I saw', text: 'I saw {person} near {place}.' },
	{ id: 'saw_doing', group: 'What I saw', text: 'I saw {person} {doing}.' },
	{ id: 'saw_sign', group: 'What I saw', text: 'I saw {sign}.' },
	{ id: 'where', group: 'Questions', text: 'Where were you, {person}?' },
	{ id: 'what_doing', group: 'Questions', text: 'What were you doing at {place}, {person}?' },
	{ id: 'vouch', group: 'Who I trust', text: 'I vouch for {person}.' },
	{ id: 'suspect', group: 'Who I trust', text: 'I suspect {person}.' },
	{ id: 'sweep_found', group: 'My sweeps', text: 'My sweep found something at {place}.' },
	{ id: 'sweep_nothing', group: 'My sweeps', text: 'My sweep found nothing at {place}.' },
	{ id: 'voting_for', group: 'The vote', text: 'I’m voting for {person}.' },
	{ id: 'skip', group: 'The vote', text: 'Let’s skip this vote.' }
];

/** Short replies, one tap each. */
export const REPLIES = ['Agree', 'Disagree', 'Not sure', 'That’s true', 'I was there too'];

/** A sentence's pieces in order: plain words, and the blanks between them. */
export const partsOf = (s: Sentence): (string | { blank: Blank })[] =>
	s.text.split(/\{(\w+)\}/).map((p, i) => (i % 2 ? { blank: p as Blank } : p)).filter((p) => p !== '');

const BLANK_SAY: Record<Blank, string> = { person: '[who]', place: '[where]', sign: '[what sign]', doing: '[doing what]' };
/** A sentence as the type menu lists it: "I saw [who] near [where]." */
export const labelOf = (s: Sentence) => s.text.replace(/\{(\w+)\}/g, (_, b: Blank) => BLANK_SAY[b] ?? '…');

export interface Filled {
	/** The person's name as said. */
	person?: string;
	/** A place's name, as its station or area is called. */
	place?: string;
	/** A sign's words. */
	sign?: string;
	doing?: string;
}

/** The sentence said with its blanks filled; a blank left empty stays "…". */
export function say(id: string, f: Filled): string {
	const s = SENTENCES.find((x) => x.id === id);
	if (!s) return '';
	return partsOf(s)
		.map((p) => (typeof p === 'string' ? p : p.blank === 'place' ? (f.place ? place(f.place) : '…') : (f[p.blank] ?? '…')))
		.join('');
}
