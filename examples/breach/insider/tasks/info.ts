import { OFFICE_DATA } from '../../internal/office.gen.js';
import type { TaskKey } from './types.js';

// What each task mini-game is and what it teaches. Names, stations, effect
// words and today's hold times are read from the office rules, so they stay
// the game's own.
//
// Written for players who have never worked in IT: one goal, one kind of
// move, a few hints, and every answer decidable from what is on screen. Each
// is how real IT, security and operations teams do the job, simplified, not
// changed.

export interface TaskInfo {
	key: TaskKey;
	side: 'loyal' | 'insider';
	/** The work as the station prompt names it. */
	title: string;
	/** The station it's played at (the first, where several host it). */
	at: string;
	/** Every station that hosts it. */
	stations: string[];
	/** The task's effect word in the rules; worm steps have none. */
	verb?: string;
	/** How long the hold takes in a real shift today, in seconds. */
	holdS?: number;
	/** The goal, as the game states it: one plain sentence. */
	goal: string;
	/** Two or three short hints: what to look for (or, for the insider, how to blend in). */
	tips: string[];
	/** How it plays, for the studio: a sentence or two. */
	idea: string;
	/** The one habit it teaches, shown when the game ends. */
	teaches: string;
}

interface Design {
	goal: string;
	tips: string[];
	idea: string;
	teaches: string;
}

function info(key: TaskKey, side: 'loyal' | 'insider', d: Design): TaskInfo {
	const task = OFFICE_DATA.tasks.find((t) => t.key === key);
	const step = OFFICE_DATA.milestones.find((m) => m.key === key);
	const stations = OFFICE_DATA.stations.filter((s) => (task ? s.tasks.includes(key) : s.kind === step?.stationKind)).map((s) => s.name);
	return {
		key,
		side,
		title: task?.name ?? step?.name ?? key,
		at: stations[0] ?? '',
		stations,
		verb: task?.verb,
		holdS: task?.channelS,
		...d
	};
}

export const TASK_INFO: Record<TaskKey, TaskInfo> = {
	// ── Shift tasks: the loyal staff's work ────────────────────────────────
	sort_mail: info('sort_mail', 'loyal', {
		goal: 'Deliver each parcel, or report the one nobody ordered.',
		tips: ['Sender not on today’s list', 'Sender’s name spelled wrong', 'A free USB stick'],
		idea: 'Three parcels, one at a time, beside today’s delivery list (sender and order number). Each is Deliver or Report.',
		teaches: 'A delivery nobody ordered goes to security, not to a desk. Never plug in a USB stick that turned up by itself.'
	}),
	greet_visitor: info('greet_visitor', 'loyal', {
		goal: 'Sign in visitors on today’s list. Call the host for anyone who isn’t.',
		tips: ['Not on today’s list', 'Booked for another day', 'Someone tagging along'],
		idea: 'Three visitors, one at a time, beside today’s visitor list (name, company, who they’re here to see). Each is Sign in or Call host.',
		teaches: 'Every visitor is checked against the list and met by the person they came to see, including anyone “with” them.'
	}),
	review_code: info('review_code', 'loyal', {
		goal: 'Flag the risky line in this code change (a “pull request”), or approve it if every line is safe.',
		tips: ['A brand-new package named like a popular one', 'Downloads something and runs it', 'Sends data somewhere new'],
		idea: 'A short code change (five lines). Each line has a plain-English note saying what it does. Flag the risky line, or Approve if nothing is.',
		teaches: 'Read every line of a change, especially new packages, install steps and new outside addresses.'
	}),
	patch_laptop: info('patch_laptop', 'loyal', {
		goal: 'Install the real updates. Skip the fake one.',
		tips: ['Not from the Company Software app', 'Asks for your password', 'A pop-up from a website'],
		idea: 'Three pending updates, each showing where it came from. Each is Install or Skip.',
		teaches: 'Real updates come from the Company Software app, which never asks for your password. An update from a website, an email or a chat link is fake.'
	}),
	swap_drive: info('swap_drive', 'loyal', {
		goal: 'Pull the failed drive on the ticket, then decide where the old drive goes.',
		tips: ['Amber light and the exact serial', 'Serials can differ by one character', 'Old drives still hold data'],
		idea: 'Eight drives with status lights and serial numbers, and a ticket naming one serial. Two lights are amber and several serials are nearly the same, so read carefully. Then pick where the old drive goes: Locked shred bin, Send back to the vendor, E-waste recycling, or Keep as a spare.',
		teaches: 'Match the exact serial on the ticket before you pull anything. A failed drive still holds data, so it is shredded on site, not sent back to the vendor or recycled.'
	}),
	read_build_logs: info('read_build_logs', 'loyal', {
		goal: 'Find the line in the build log that isn’t part of the build plan.',
		tips: ['A step not in the plan', 'Downloads or sends something', 'Turns off a safety check'],
		idea: 'The build plan (four plain steps) above a short build log. Each log line has a plain-English note. Tap the line that doesn’t belong.',
		teaches: 'A build should only do what its plan says. A download, an upload or a skipped safety check that nobody planned is a warning sign.'
	}),
	rotate_keys: info('rotate_keys', 'loyal', {
		goal: 'Put the steps in order to replace the old signing key with a new one.',
		tips: ['Get the new key trusted before using it', 'Retire the old key last', 'Never share the key itself'],
		idea: 'Five step cards: four real steps and one that should never be done. Tap the real steps in order.',
		teaches: 'Swap a signing key in order: make it, get it trusted, start using it, then retire the old one. The key itself is never shared.'
	}),
	trace_cable: info('trace_cable', 'loyal', {
		goal: 'Trace each cable to its device. Report and unplug the one that isn’t on the network list.',
		tips: ['Not on the network list', 'No label', 'Leave listed devices alone'],
		idea: 'A network switch with six cables. Tap a cable to trace it and see what is at the other end; the network list says what should be there. Report and unplug the one that shouldn’t be.',
		teaches: 'Anything plugged into the network that isn’t on the list is reported to security, then unplugged.'
	}),
	check_uplink: info('check_uplink', 'loyal', {
		goal: 'Report the connection on the office’s internet line (its “uplink”) that looks like a hidden program calling home.',
		tips: ['An address that’s new or one letter off', 'Small messages on a steady beat', 'A device with no reason to send'],
		idea: 'Four connections leaving the office: which device sends it, where it goes, how much, and when. The hidden program changes from round to round: at night, during the day to blend in, or through a service the office trusts.',
		teaches: 'A hidden program sends small messages on a steady beat, sometimes at night, often in the daytime to blend in, through an address that’s new, one letter off, or a trusted service used by a device that has no reason to.'
	}),
	brew_coffee: info('brew_coffee', 'loyal', {
		goal: 'While the coffee brews, say yes to fine favors and no to risky ones.',
		tips: ['Codes sent to your phone', 'Your badge or login', 'Doors to locked rooms'],
		idea: 'Three coworkers ask a favor while the pot fills. Each is Sure or No.',
		teaches: 'Attackers often ask for what sounds like a small favor. Codes, badges, logins and locked doors are never favors: say no, and tell security who asked.'
	}),

	// ── Worm steps: the insider's work, built to look like work ─────────────
	drop: info('drop', 'insider', {
		goal: 'The worm is on a USB stick inside this parcel. Make the parcel look like an expected delivery.',
		tips: ['Copy a delivery that’s due today', 'Spell the sender right', 'Use a real order number'],
		idea: 'Today’s delivery list, and three shipping labels for the parcel carrying the worm’s USB stick. Pick the label that blends in, so the parcel gets delivered to a desk and plugged in, and place it on the shelf.',
		teaches: 'Attackers really have mailed companies USB devices dressed up as expected deliveries or gifts. Reception checks the order with the team, and nobody plugs in a device that arrived unasked.'
	}),
	commit: info('commit', 'insider', {
		goal: 'Hide one line of the worm in a code change the reviewer won’t read closely.',
		tips: ['Reviewers skim huge automatic updates', 'Small changes get read', 'Help files never run'],
		idea: 'Three places the line could go, each with how big the change is and whether it runs. Pick one and watch the reviewer.',
		teaches: 'A bad line hides best in a huge, boring change, which is why teams check big automatic updates with tools, not just eyes.'
	}),
	build: info('build', 'insider', {
		goal: 'Add a build step that downloads the worm without looking out of place.',
		tips: ['Match the other steps’ wording', 'Use an address that looks familiar', 'Don’t name it anything odd'],
		idea: 'The build plan with an empty slot, and three steps to put in it. Pick the one that blends in.',
		teaches: 'A build step that downloads from an address that is almost right, one letter off, is a classic warning sign.'
	}),
	sign: info('sign', 'insider', {
		goal: 'Sign the worm with the key that computers will trust.',
		tips: ['Official updates use the release key', 'Test keys only work on the tester’s laptop', 'A cancelled key gets refused'],
		idea: 'Three keys you copied off the build server. Each card says what its key is for. Pick one and sign.',
		teaches: 'A signature proves which key signed, not that the software is safe. That’s why signing keys are locked away and replaced on a schedule.'
	}),
	call: info('call', 'insider', {
		goal: 'Get a message out to the attacker without the security team noticing.',
		tips: ['Use a service the office already uses', 'Send during work hours', 'Keep it small'],
		idea: 'Three plans for the message: where it goes, when, and how big. Pick one and send.',
		teaches: 'Attackers hide in normal traffic, so security teams watch for familiar services sending data they shouldn’t.'
	})
};

export const SHIFT_ORDER: TaskKey[] = ['sort_mail', 'greet_visitor', 'review_code', 'patch_laptop', 'swap_drive', 'read_build_logs', 'rotate_keys', 'trace_cable', 'check_uplink', 'brew_coffee'];
export const WORM_ORDER: TaskKey[] = ['drop', 'commit', 'build', 'sign', 'call'];
