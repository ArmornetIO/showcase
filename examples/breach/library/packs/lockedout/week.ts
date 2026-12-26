// Locked Out's one rule that isn't data: how Friday plays out from Monday's
// settings and the attacker's level. Whether they get in, the first moves
// open to the student, and the week's activity log are worked out here, from
// the weeks and attackers in lockedout.yaml (LOCKEDOUT), so every setting
// changes what happens and nothing is rolled.
import {
	LOCKEDOUT,
	type CodesId,
	type Level,
	type MethodId,
	type RecoveryId,
	type Week
} from './lockedout.gen.js';

/** What the level-3 attacker had, with the week's lookalike filled in. */
export const had = (level: Level, w: Week) => LOCKEDOUT.attacks[level].had.replace('{lookalike}', w.lookalike);

export interface Setup {
	method: MethodId;
	codes: CodesId;
	recovery: RecoveryId;
	removed: string[];
}

export interface Outcome {
	inside: boolean;
	via: 'attack' | 'device' | null;
	codesWork: boolean;
	codesBurned: boolean;
	alertReaches: boolean;
	sim: boolean;
}

export function outcome(s: Setup, level: Level): Outcome {
	const a = LOCKEDOUT.attacks[level];
	const remote = !a.beatenBy.includes(s.method);
	const device = !s.removed.includes('shared');
	const inside = remote || device;
	return {
		inside,
		via: remote ? 'attack' : device ? 'device' : null,
		codesWork: s.codes === 'manager' || s.codes === 'drawer',
		codesBurned: inside && s.codes === 'photos',
		alertReaches: s.recovery === 'mine' || s.recovery === 'parent',
		sim: inside && a.sim && s.method === 'text'
	};
}

export interface Option {
	id: string;
	label: string;
	right: boolean;
	why: string;
	/** How the account came back, for the activity log. */
	back?: 'codes' | 'alert' | 'form';
}

/** Friday's first move, from what Monday left in place. */
export function fridayOptions(w: Week, o: Outcome, s: Setup): Option[] {
	if (!o.inside)
		return [
			{
				id: 'change',
				label: `Change the ${w.brand} password, and on every site where I reused it`,
				right: true,
				why: 'Two-step held, but they still have the password and will try it everywhere else you used it.'
			},
			{
				id: 'support',
				label: `Reply to ${w.support.name} on ${LOCKEDOUT.dmApp} with the code they asked for`,
				right: false,
				why: `That’s the attacker asking for the one thing they’re missing. ${w.brand} never asks for a code in a DM.`
			},
			{
				id: 'nothing',
				label: 'Nothing. Two-step stopped them, so I’m fine',
				right: false,
				why: 'This time. The password still works, and on any site where you reused it, it’s the only lock.'
			},
			{
				id: 'off',
				label: 'Turn off two-step so the alerts stop',
				right: false,
				why: 'The alerts mean it’s working. Turning it off opens the one door they couldn’t get through.'
			}
		];
	const codesWhy = o.codesWork
		? `One code from ${s.codes === 'drawer' ? 'the drawer' : 'your password manager'} proves it’s you, and you set a new password in minutes.`
		: o.codesBurned
			? 'They found your screenshot in your cloud photos and used the codes up first.'
			: 'You never saved any on Monday, so there are no codes to enter.';
	const alertWhy = o.alertReaches
		? s.recovery === 'parent'
			? 'The alert went to your parent, who forwarded it. The link undoes the change and signs everyone else out.'
			: 'The alert reached your inbox. Its link undoes the change and signs everyone else out.'
		: s.recovery === 'old'
			? 'The alert went to an inbox nobody checks. There’s nothing to tap.'
			: 'The alert went to your friend, who thought it was spam. There’s nothing to tap.';
	return [
		{ id: 'codes', label: 'Enter one of my backup codes', right: o.codesWork, why: codesWhy, back: 'codes' },
		{
			id: 'alert',
			label: 'Tap “This wasn’t me” in the alert sent to my recovery email',
			right: o.alertReaches,
			why: alertWhy,
			back: 'alert'
		},
		{
			id: 'text',
			label: 'Have a reset code texted to my phone',
			right: false,
			why: o.sim
				? 'Your number rings on their SIM now. The code went straight to them.'
				: 'They swapped in their own recovery phone overnight. The code went to them.'
		},
		{
			id: 'scam',
			label: `Message ${w.scam.name}, the recovery service in my ${LOCKEDOUT.dmApp} DMs`,
			right: false,
			why: 'Recovery services in DMs are scams. They want money, your other passwords, or the account itself. Real recovery only happens on the company’s own site.'
		},
		{
			id: 'form',
			label: `Fill in the official recovery form on ${w.host.split('/')[0]}, with a parent`,
			right: true,
			why: 'Always works, just slowly: a few days of proving it’s you. Telling a parent is never the wrong move.',
			back: 'form'
		}
	];
}

export interface Row {
	/** Minutes since Monday 00:00. */
	t: number;
	event: string;
	device: string;
	place: string;
	ip: string;
	mine: boolean;
	why: string;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const at = (d: number, h: number, m: number) => d * 1440 + h * 60 + m;
export function when(t: number): string {
	const d = Math.floor(t / 1440);
	const m = t % 1440;
	const h = Math.floor(m / 60);
	const ampm = h >= 12 ? 'PM' : 'AM';
	return `${DAYS[d]} ${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${ampm}`;
}

/** The week's security activity: the student's own rows outnumber the attacker's. */
export function activity(w: Week, s: Setup, level: Level, o: Outcome, back: Option['back'] | null): Row[] {
	const a = LOCKEDOUT.attacks[level];
	const shared = w.devices.find((d) => d.shared)!;
	const you = (t: number, event: string, device: string, why: string, place = 'Northfield', ip = LOCKEDOUT.homeIp): Row => ({
		t,
		event,
		device,
		place,
		ip,
		mine: true,
		why
	});
	const rows: Row[] = [
		you(at(0, 16, 5), 'Signed in', 'Riley’s phone', 'You, Monday after school.'),
		you(at(0, 16, 9), 'Security settings changed', 'Riley’s phone', 'That’s Monday’s setup.'),
		you(
			at(1, 12, 40),
			'Signed in',
			'Riley’s phone',
			'The class trip. A new town, but your own phone.',
			LOCKEDOUT.trip.place,
			LOCKEDOUT.trip.ip
		),
		you(at(2, 7, 15), 'Signed in', 'Riley’s phone', 'You, before school.'),
		you(at(2, 19, 51), 'Signed in', 'Home laptop', 'You, at home.'),
		you(at(3, 15, 32), 'Signed in', 'Family desktop', 'Your family’s computer, at home.')
	];
	const them = (t: number, event: string, why: string, device = a.device, place = a.place, ip = a.ip): Row => ({
		t,
		event,
		device,
		place,
		ip,
		mine: false,
		why
	});
	if (!o.inside) {
		rows.push(
			them(
				at(3, 23, 48),
				s.method === 'passkey' ? 'Right password, no passkey · Blocked' : 'Right password, wrong code · Blocked',
				level === 3
					? `The lookalike page tried your password and ${s.method === 'passkey' ? 'your passkey wouldn’t work on its domain' : 'code'}.`
					: 'Your password, from somewhere you’ve never been. Two-step stopped it.'
			)
		);
		if (level === 2)
			rows.push(
				them(at(4, 2, 6), 'Text code requested · Refused, method not allowed', 'They had your number, but codes don’t go by text on this account.')
			);
		return rows.sort((x, y) => x.t - y.t);
	}
	const t0 = o.via === 'device' ? at(3, 16, 12) : at(3, 23, 48);
	if (o.via === 'device')
		rows.push(
			them(
				t0,
				'Signed in · Trusted device, no code asked',
				`Someone found you still signed in on ${shared.called ?? shared.name}. Same town, not your device.`,
				shared.name,
				shared.where,
				'198.51.100.77'
			)
		);
	else
		rows.push(
			them(
				t0,
				s.method === 'off'
					? 'Signed in with password'
					: s.method === 'text'
						? 'Signed in with text code'
						: 'Signed in with authenticator code',
				level === 3
					? 'The lookalike page, passing on what you typed. Nearby, but not your device or your network.'
					: level === 2
						? 'Your password and your own number, on a phone that isn’t yours.'
						: 'Your leaked password, from somewhere you’ve never been.'
			)
		);
	const dev = o.via === 'device' ? shared.name : a.device;
	const place = o.via === 'device' ? shared.where : a.place;
	const ip = o.via === 'device' ? '198.51.100.77' : a.ip;
	rows.push(them(t0 + 3, 'Password changed', 'They locked you out first.', dev, place, ip));
	rows.push(
		them(t0 + 5, 'Recovery email changed', 'So the next reset goes to them, not you.', dev, place, ip),
		them(t0 + 6, 'Recovery phone changed', 'And the next text code.', dev, place, ip)
	);
	if (o.codesBurned)
		rows.push(
			them(t0 + 21, 'Backup codes used (10 of 10)', 'Found in your cloud photos and used up.', dev, place, ip)
		);
	if (back === 'codes')
		rows.push(you(at(4, 7, 14), 'Signed in with a backup code', 'Riley’s phone', 'You, getting back in.'));
	else if (back === 'alert')
		rows.push(you(at(4, 7, 14), 'Change undone from recovery alert', 'Riley’s phone', 'You, using the alert’s link.'));
	else rows.push(you(at(5, 10, 30), 'Restored through recovery form', 'Family desktop', 'You and a parent, a day later.'));
	return rows.sort((x, y) => x.t - y.t);
}
