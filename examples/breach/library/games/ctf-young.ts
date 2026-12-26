// Northfield CTF's beginner set (grades 6–8, unit M8): the same board and the
// same challenges, cut to the 100- and 200-point tiles a first event can
// finish, with plainer words. Flags, pages and files stay exactly as ctf.ts
// makes them, so a beginner is solving the real thing, not a lookalike.

import { CHALLENGES, ODD_IP, SHIFT_N, SHIFT_TEXT, type Challenge } from './ctf.js';

/** The decoder tab the toolbox opens on, or the tool button to point at. */
export type StartTool = 'base64' | 'shift' | 'source' | 'info' | null;

interface Beginner {
	brief: string;
	hints: [string, string];
	lesson?: string;
	tool: StartTool;
}

// The unit's line, said on the rules card and in the scope call.
export const PERMISSION_LINE = 'Only test what you’ve been given permission to test.';

/** A first event shouldn't cost points to get unstuck once. */
export const FREE_HINTS = 1;

const BEGINNER: Record<string, Beginner> = {
	source: {
		tool: 'source',
		brief:
			'The robotics club just put its new website online. Someone left a secret flag on this page, but you can’t see it. Look behind the page.',
		hints: [
			'Every web page is really text. Click View source to read that text.',
			'In the source, look for a line that starts with <!--. That’s a note the builder left.'
		]
	},
	exif: {
		tool: 'info',
		brief:
			'Someone posted this bake sale photo. The flag isn’t in the picture itself. Photos carry hidden facts about themselves.',
		hints: [
			'Click Get info to see what the photo knows about itself.',
			'Read every line, all the way to the bottom. One of them is the flag.'
		],
		lesson:
			'Phones save the time, the phone’s name and often the exact place into every photo. Check before you post.'
	},
	base64: {
		tool: 'base64',
		brief:
			'This note was taped inside the parts locker. It looks like nonsense, but it’s only written in a code computers use. The toolbox is open for you.',
		hints: [
			'Mixed letters and numbers that end with = are usually base64.',
			'Click Send to toolbox. The Base64 tab is already picked, so read the Output.'
		]
	},
	shift: {
		tool: 'shift',
		brief:
			'A message from the club’s group chat. Every flag starts with NFH, but this one starts with different letters. Every letter moved the same number of steps.',
		hints: [
			`Send the message to the toolbox. Press + one step at a time and watch the first three letters.`,
			`Stop when the Output starts with NFH. (It’s ${26 - SHIFT_N} steps, the same as ${SHIFT_N} back.) The message begins ${SHIFT_TEXT.slice(0, 3)}.`
		]
	},
	scope: {
		tool: null,
		brief: `Your teammate found something while exploring. Remember the rule: ${PERMISSION_LINE} What does your team do?`,
		hints: [
			'Look at the rules card again. Is the grades portal inside the sandbox?',
			'If it isn’t yours to test, don’t touch it. But a problem you noticed is still worth telling a grown-up about.'
		]
	},
	night: {
		tool: null,
		brief:
			'This is a list of everyone who signed in to the library computer’s admin page for one week. Staff sign in during the school day. One sign-in happened in the middle of the night. The flag is NFH{ plus the number after src= on that line, plus }.',
		hints: [
			'Each line starts with the date and time. Times like 22:00 and 03:00 are night.',
			`Type admin in the search box. One admin sign-in is at 03:07. Its address is the one that isn’t 198.51.100.x.`
		],
		lesson: `Investigators look for the line that doesn’t fit: the wrong time, the wrong place. That 3 a.m. sign-in from ${ODD_IP} is where a real case would start.`
	}
};

export const BEGINNER_SET: Challenge[] = CHALLENGES.filter((c) => c.id in BEGINNER).map((c) => {
	const b = BEGINNER[c.id];
	return { ...c, brief: b.brief, hints: b.hints, lesson: b.lesson ?? c.lesson };
});
export const startTool = (id: string): StartTool => BEGINNER[id]?.tool ?? null;

/** The practice team leaves room at the top, so a beginner can win. */
export const BEGINNER_RIVAL = ['source', 'exif', 'base64', 'scope'];
