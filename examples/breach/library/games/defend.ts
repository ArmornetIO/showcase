// Defend Northfield's data: the grade 12 capstone in one sitting. One district,
// drawn once, carries all four phases: the systems mapped in phase 1 are the
// ones the plan protects, the ones the attacker team walks through, and the
// ones the board asks about. Every attack is a chain of steps and every step
// names the controls that stop it, so how far an attack gets is computed from
// the plan and the response, never rolled (game bible TIE-5).
//
// Evidence map (game bible TIE-9), what each move shows:
//   Tags a system's data from its inventory row   → classifies data by what it is, not where it lives
//   Marks a system internet-facing from the scan  → reads exposure from raw evidence, finds the forgotten server
//   Spreads the budget across layers              → plans for one layer failing (defense in depth)
//   Leaves a layer empty and watches it get used  → sees why a single strong layer isn't enough
//   Closes ordinary alerts, escalates real ones   → triages a noisy queue where normal outnumbers bad
//   Picks a proportional response                 → contains without breaking the school or the evidence
//   Leads with the outcome, picks plain wording   → explains risk to people who aren't experts
//   Names risks that are still open, no overclaim → reports honestly, the way teams brief leadership
//   Answers a panelist with the specific gap      → ties an ask to evidence instead of to fear
import type { IconName } from 'showcase';

export type SysId =
	| 'portal'
	| 'grades'
	| 'email'
	| 'laptops'
	| 'chromebooks'
	| 'website'
	| 'badges'
	| 'cafe'
	| 'backups'
	| 'wifi'
	| 'bus'
	| 'oldsrv';
export type DataClass = 'records' | 'health' | 'payment' | 'public';

export const CLASSES: { id: DataClass; label: string; short: string; color: string }[] = [
	{ id: 'records', label: 'Student records', short: 'Records', color: 'var(--palette-blue)' },
	{ id: 'health', label: 'Health info', short: 'Health', color: 'var(--palette-rose)' },
	{ id: 'payment', label: 'Payment data', short: 'Payment', color: 'var(--palette-amber)' },
	{ id: 'public', label: 'Public info', short: 'Public', color: 'var(--palette-blue)' }
];

export interface Sys {
	id: SysId;
	name: string;
	host: string;
	x: number;
	y: number;
	/** The inventory row a team gets from district IT. */
	inventory: string;
	owner: string;
	/** What an outside scan of the district's addresses saw. */
	scan: string;
	data: DataClass[];
	exposed: boolean;
	why: string;
}

export const MAP = { w: 820, h: 430 };
export const INTERNET = { x: 62, y: 215 };
export const FIREWALL = { x: 168, y: 215 };
export const CORE = { x: 272, y: 215 };

const COL = [418, 568, 718];
const ROW = [55, 160, 270, 375];

export const SYSTEMS: Sys[] = [
	{
		id: 'portal',
		name: 'Student portal',
		host: 'portal.northfieldusd.org',
		x: COL[0],
		y: ROW[0],
		owner: 'Student Services',
		inventory: 'Where students and parents sign in to see schedules, grades, attendance and report cards. Reads from the gradebook.',
		scan: '203.0.113.21 · port 443 open (web sign-in page)',
		data: ['records'],
		exposed: true,
		why: 'Families sign in from home, so it has to face the internet. It shows grades and attendance: student records.'
	},
	{
		id: 'grades',
		name: 'Gradebook',
		host: 'NFU-SIS-01',
		x: COL[1],
		y: ROW[0],
		owner: 'District office',
		inventory: 'The student information system: grades, addresses, attendance, plus nurse notes, allergies and 504 plans for 6,200 students.',
		scan: 'No public address. Reached only through the portal and staff network.',
		data: ['records', 'health'],
		exposed: false,
		why: 'The most sensitive system in the district holds records and health info, but nothing on the internet reaches it directly. The portal in front of it does.'
	},
	{
		id: 'email',
		name: 'Staff email',
		host: 'mail.northfieldusd.org',
		x: COL[1],
		y: ROW[1],
		owner: 'District IT',
		inventory: 'Hosted mail for 840 staff. Threads about students: IEP meetings, discipline, grade changes.',
		scan: '203.0.113.30 · port 443 open (webmail), port 25 open (incoming mail)',
		data: ['records'],
		exposed: true,
		why: 'Email takes messages from anyone on the internet, by design. Staff write about students all day, so it holds student records.'
	},
	{
		id: 'laptops',
		name: 'Staff laptops',
		host: '612 devices',
		x: COL[0],
		y: ROW[1],
		owner: 'District IT',
		inventory: 'Teacher and office laptops. Downloaded class rosters, saved report-card drafts, cached email.',
		scan: 'No public address. They reach out to the internet; nothing reaches in.',
		data: ['records'],
		exposed: false,
		why: 'Laptops go online but don’t accept connections from it. The rosters and drafts saved on them are student records.'
	},
	{
		id: 'chromebooks',
		name: 'Student Chromebooks',
		host: '4,900 devices',
		x: COL[1],
		y: ROW[2],
		owner: 'Instructional tech',
		inventory: 'Classroom laptops. Student work saves to the school’s cloud drive; nothing is kept on the device.',
		scan: 'No public address. They reach out to the internet; nothing reaches in.',
		data: [],
		exposed: false,
		why: 'Lots of devices, little data: everything syncs to the cloud, and nothing on the internet can connect to them.'
	},
	{
		id: 'website',
		name: 'District website',
		host: 'www.northfieldusd.org',
		x: COL[0],
		y: ROW[2],
		owner: 'Communications',
		inventory: 'News, the calendar, lunch menus, the board’s agendas, and the staff directory.',
		scan: '203.0.113.20 · port 443 open (web)',
		data: ['public'],
		exposed: true,
		why: 'Built to face the internet, and everything on it is meant to be public.'
	},
	{
		id: 'badges',
		name: 'Door badges',
		host: 'NFU-DOORS-CTL',
		x: COL[2],
		y: ROW[1],
		owner: 'Facilities',
		inventory: 'Controller for 140 exterior doors. Staff names and a log of who opened which door, when.',
		scan: '203.0.113.61 · port 8080 open (installer’s remote-access page, left on since 2022)',
		data: [],
		exposed: true,
		why: 'The installer’s remote page is still open to the internet. It holds staff door logs, not student data, but it controls who gets into buildings.'
	},
	{
		id: 'cafe',
		name: 'Cafeteria payments',
		host: '18 terminals',
		x: COL[0],
		y: ROW[3],
		owner: 'Food Services',
		inventory: 'Lunch accounts: student ID, balance, free and reduced-price lunch status. Card numbers when parents top up.',
		scan: 'No public address. Its own payment network, which only calls out to the card processor.',
		data: ['payment', 'records'],
		exposed: false,
		why: 'Card numbers are payment data, and free-lunch status is a protected student record. It sits on its own network that only calls out.'
	},
	{
		id: 'backups',
		name: 'Backups',
		host: 'NFU-BKP-01',
		x: COL[2],
		y: ROW[0],
		owner: 'District IT',
		inventory: 'Nightly copies of the gradebook and staff file shares, kept 30 days on a storage server in the district office.',
		scan: 'No public address.',
		data: ['records', 'health'],
		exposed: false,
		why: 'A copy of the gradebook holds everything the gradebook does. Backups are easy to forget and hold the most.'
	},
	{
		id: 'wifi',
		name: 'Wi-Fi',
		host: 'NFU-Staff · NFU-Guest',
		x: COL[2],
		y: ROW[2],
		owner: 'District IT',
		inventory: 'Staff and guest networks in every building. Passes traffic; stores nothing.',
		scan: 'No public address. The guest network can be joined from the parking lot.',
		data: [],
		exposed: false,
		why: 'Reachable from the parking lot, not from the internet. It carries data but keeps none.'
	},
	{
		id: 'bus',
		name: 'Bus tracking (vendor)',
		host: 'Kestrel Routes',
		x: COL[2],
		y: ROW[3],
		owner: 'Transportation · run by Kestrel Routes',
		inventory: 'The vendor’s app shows parents where the bus is. Kestrel keeps rider names, grades and home stop addresses, and has an always-on connection into the district for nightly route updates.',
		scan: '198.51.100.40 · port 443 open (Kestrel’s parent app and support sign-in)',
		data: ['records'],
		exposed: true,
		why: 'A vendor runs it on the internet, and it holds where students live. Your data, someone else’s system.'
	},
	{
		id: 'oldsrv',
		name: 'Old file server',
		host: 'NFU-FILES-OLD',
		x: COL[1],
		y: ROW[3],
		owner: 'Not on the inventory',
		inventory: 'Found by the scan, not on IT’s list. Last updated in 2019. A folder named “enrollment exports 2019”.',
		scan: '203.0.113.58 · port 445 open (file sharing)',
		data: ['records'],
		exposed: true,
		why: 'Nobody remembered it, and its file-sharing port is open to the whole internet. The old exports are student records.'
	}
];
export const sys = (id: SysId) => SYSTEMS.find((s) => s.id === id)!;

export const GLYPH: Record<SysId, string> = {
	portal: 'M4 4h16v16H4Z M12 8a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5 M7.5 18c1.2-2.6 7.8-2.6 9 0',
	grades: 'M4 4h16v16H4Z M4 10h16 M4 15h16 M10 4v16',
	email: 'M3 6h18v12H3Z M3 7l9 6 9-6',
	laptops: 'M5 5h14v10H5Z M2 19h20',
	chromebooks: 'M6 4h12v11H6Z M3 18h18 M10 18h4',
	website: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M3 12h18 M12 3c3.5 3 3.5 15 0 18 M12 3c-3.5 3-3.5 15 0 18',
	badges: 'M6 3h12v18H6Z M10 3v3h4V3 M12 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4 M9 18h6',
	cafe: 'M3 6h18v12H3Z M3 10h18 M7 15h3',
	backups: 'M5 6c0-3 14-3 14 0v12c0 3-14 3-14 0Z M5 6c0 3 14 3 14 0 M5 12c0 3 14 3 14 0',
	wifi: 'M2 9a15 15 0 0 1 20 0 M5 12.5a10 10 0 0 1 14 0 M8.5 16a5 5 0 0 1 7 0 M12 19.5h.01',
	bus: 'M5 4h14v13H5Z M5 11h14 M7.5 20v-3 M16.5 20v-3 M8 14h.01 M16 14h.01',
	oldsrv: 'M4 4h16v6H4Z M4 14h16v6H4Z M8 7h.01 M8 17h.01'
};

// ── Phase 2: the plan ───────────────────────────────────────────────────────

export type Layer = 'identity' | 'devices' | 'network' | 'data' | 'vendors' | 'people' | 'backups';
export const LAYERS: { id: Layer; label: string; icon: IconName }[] = [
	{ id: 'identity', label: 'Identity', icon: 'fingerprint' },
	{ id: 'devices', label: 'Devices', icon: 'monitor' },
	{ id: 'network', label: 'Network', icon: 'network' },
	{ id: 'data', label: 'Data', icon: 'lock' },
	{ id: 'vendors', label: 'Vendors', icon: 'package' },
	{ id: 'people', label: 'People', icon: 'users' },
	{ id: 'backups', label: 'Backups', icon: 'save' }
];

export type CtrlId =
	| 'mfa'
	| 'lockout'
	| 'leastpriv'
	| 'patch'
	| 'edr'
	| 'segment'
	| 'firewall'
	| 'encrypt'
	| 'dlp'
	| 'vendorreview'
	| 'vendordata'
	| 'training'
	| 'oncall'
	| 'offline';

export interface Control {
	id: CtrlId;
	layer: Layer;
	name: string;
	detail: string;
	/** Thousands of dollars. */
	cost: number;
	hours: number;
	practiced?: string;
}

export const BUDGET = 36;
export const HOURS = 110;

export const CONTROLS: Control[] = [
	{
		id: 'mfa',
		layer: 'identity',
		name: 'Two-step sign-in',
		detail: 'Staff, the portal and every admin account need a second step, like a code or a passkey.',
		cost: 6,
		hours: 20,
		practiced: 'Passphrase Lab'
	},
	{
		id: 'lockout',
		layer: 'identity',
		name: 'Stop password guessing',
		detail: 'Slow down repeated failed sign-ins and ban the passwords everyone picks, like the season and year.',
		cost: 1,
		hours: 6,
		practiced: 'Log Hunt'
	},
	{
		id: 'leastpriv',
		layer: 'identity',
		name: 'Least privilege',
		detail: 'Teachers see only their own classes, nobody works from an admin account, and old accounts are removed.',
		cost: 0,
		hours: 24,
		practiced: 'Who gets the keys?'
	},
	{
		id: 'patch',
		layer: 'devices',
		name: 'Patch what’s exposed first',
		detail: 'Update everything that faces the internet this month, and retire anything too old to update.',
		cost: 2,
		hours: 22,
		practiced: 'Patch Priority'
	},
	{
		id: 'edr',
		layer: 'devices',
		name: 'Endpoint protection',
		detail: 'Software on staff laptops and servers that spots and stops attack tools, and alerts the team.',
		cost: 12,
		hours: 10,
		practiced: 'Harden the Lab'
	},
	{
		id: 'segment',
		layer: 'network',
		name: 'Separate networks',
		detail: 'Payments, door badges, servers, staff and students each on their own network, with rules between them.',
		cost: 9,
		hours: 24,
		practiced: 'Home Network Map'
	},
	{
		id: 'firewall',
		layer: 'network',
		name: 'Close what doesn’t need to be open',
		detail: 'At the firewall, allow in only the website, the portal and email. Everything else from the internet is blocked.',
		cost: 1,
		hours: 8,
		practiced: 'Harden the Lab'
	},
	{
		id: 'encrypt',
		layer: 'data',
		name: 'Encrypt student data',
		detail: 'The gradebook database and every staff laptop are encrypted, so a stolen copy can’t be read.',
		cost: 3,
		hours: 12,
		practiced: 'Cipher Room'
	},
	{
		id: 'dlp',
		layer: 'data',
		name: 'Alert on bulk downloads',
		detail: 'Flag and pause anyone pulling hundreds of student records at once.',
		cost: 5,
		hours: 10,
		practiced: 'Log Hunt'
	},
	{
		id: 'vendorreview',
		layer: 'vendors',
		name: 'Review vendor access',
		detail: 'Every vendor account gets two-step sign-in and only the access its job needs. Always-on connections are cut.',
		cost: 0,
		hours: 10,
		practiced: 'Threat Model the Club App'
	},
	{
		id: 'vendordata',
		layer: 'vendors',
		name: 'Share less with vendors',
		detail: 'A data agreement: Kestrel keeps stop names and rider IDs, not home addresses.',
		cost: 1,
		hours: 6,
		practiced: 'What Can a Stranger Learn?'
	},
	{
		id: 'training',
		layer: 'people',
		name: 'Phishing practice',
		detail: 'Short monthly practice for staff and a one-click Report button in email.',
		cost: 4,
		hours: 14,
		practiced: 'Phish or Legit'
	},
	{
		id: 'oncall',
		layer: 'people',
		name: 'Weekend on-call and a written plan',
		detail: 'Someone watches alerts nights and weekends, with a one-page plan for who does what.',
		cost: 3,
		hours: 12,
		practiced: 'Log Hunt'
	},
	{
		id: 'offline',
		layer: 'backups',
		name: 'Offline backups, tested',
		detail: 'A copy nobody can change or delete from the network, and a practice restore every term.',
		cost: 8,
		hours: 14
	}
];
export const ctrl = (id: CtrlId) => CONTROLS.find((c) => c.id === id)!;

// ── Phase 3: the attacker team ──────────────────────────────────────────────

export interface Step {
	text: string;
	sys: SysId;
	/** Any one of these, in the plan, stops the attack at this step. */
	blockers: CtrlId[];
	/** True when this step takes data out. */
	takes?: boolean;
	/** How the brief reports data taken by an attack that was stopped later. */
	took?: string;
	/** The layer that fails at this step in this attack: bought, it still doesn't hold. */
	bypass?: { ctrl: CtrlId; why: string };
}

export interface Alert {
	id: string;
	t: string;
	source: string;
	rule: string;
	sev: 'Low' | 'Medium' | 'High';
	entity: string;
	detail: string;
	/** Set on the attack's own alerts: the step whose signal it is. */
	step?: number;
	/** What gives it away, for a hint. */
	clue?: string;
	/** Added to the queue only when the student levels up. */
	extra?: boolean;
}

export interface Response {
	id: string;
	text: string;
	/** The step the response stops the attack at; null stops nothing. */
	stopAt: number | null;
	best?: boolean;
	/** What a heavy-handed response costs the school. */
	cost?: string;
	why: string;
}

export interface Attack {
	id: string;
	day: string;
	name: string;
	threat: string;
	steps: Step[];
	alerts: Alert[];
	responses: Response[];
	/** Shown when the attack reached its goal. */
	impact: string;
	/** The weekend attack waits for whoever is watching. */
	needsOnCall?: boolean;
}

export const ATTACKS: Attack[] = [
	{
		id: 'phish',
		day: 'Mon Dec 7 · 9:40 AM',
		name: 'Phishing campaign',
		threat: 'Phishing',
		steps: [
			{ text: 'A fake “benefits update” email reaches 46 staff', sys: 'email', blockers: [] },
			{ text: 'Three staff type their password into the fake page', sys: 'email', blockers: ['training'] },
			{ text: 'The attacker signs in as a teacher', sys: 'portal', blockers: ['mfa'] },
			{ text: 'Exports every student record that teacher can see', sys: 'grades', blockers: ['leastpriv', 'dlp'], takes: true }
		],
		alerts: [
			{
				id: 'p1',
				t: '09:41',
				source: 'Mail gateway',
				rule: 'Same message to many recipients',
				sev: 'Medium',
				entity: 'hr@nfusd-benefits.org → 46 staff',
				detail: 'Subject “Action needed: confirm your 2027 benefits”. Sender domain registered 3 days ago. Link goes to nfusd-benefits.org/login.',
				step: 0,
				clue: 'The sender’s domain is three days old and isn’t northfieldusd.org.'
			},
			{
				id: 'p2',
				t: '10:06',
				source: 'Sign-in log',
				rule: 'Sign-in from a new location',
				sev: 'Low',
				entity: 'l.brandt',
				detail: 'Portal sign-in from 198.51.100.23 (a hosting company, not a home or school network). Ms. Brandt is teaching 3rd period in Room 208.',
				step: 2,
				clue: 'She’s in class in Room 208, but the sign-in came from a hosting company.'
			},
			{
				id: 'p3',
				t: '09:15',
				source: 'Mail gateway',
				rule: 'Same message to many recipients',
				sev: 'Medium',
				entity: 'newsletter@northfieldusd.org → 1,912 families',
				detail: '“Northfield Weekly”, sent from the district’s newsletter tool, same as every Monday.'
			},
			{
				id: 'p4',
				t: '09:52',
				source: 'Sign-in log',
				rule: 'Sign-in from a new device',
				sev: 'Medium',
				entity: 'm.hughes',
				detail: 'Webmail sign-in from a new phone on 192.0.2.77 (Northfield High staff Wi-Fi). Passed two-step.'
			},
			{
				id: 'p5',
				t: '10:02',
				source: 'Backup',
				rule: 'Job finished late',
				sev: 'Low',
				entity: 'NFU-BKP-01',
				detail: 'Nightly gradebook backup finished at 6:12 AM instead of 3:00 AM. 4.1 GB, verified.'
			},
			{
				id: 'p6',
				t: '09:30',
				source: 'Wi-Fi',
				rule: 'Many new devices',
				sev: 'Low',
				entity: 'NFU-Guest · Northfield High',
				detail: '61 new devices joined guest Wi-Fi between 9:00 and 9:30. Calendar: college fair in the gym.',
				extra: true
			},
			{
				id: 'p7',
				t: '09:58',
				source: 'Endpoint',
				rule: 'Scheduled restart',
				sev: 'Low',
				entity: '14 Chromebooks · Room 114',
				detail: 'Restarted to finish an update pushed by instructional tech.',
				extra: true
			}
		],
		responses: [
			{
				id: 'a',
				text: 'Pull the email from every inbox, reset the three passwords and sign out their sessions',
				stopAt: 2,
				best: true,
				why: 'Removes the bait and makes the stolen passwords useless before they’re used.'
			},
			{
				id: 'b',
				text: 'Block the fake domain at the mail gateway',
				stopAt: null,
				why: 'Stops new copies, but the three passwords already typed still work.'
			},
			{
				id: 'c',
				text: 'Shut off email for the whole district until tomorrow',
				stopAt: 2,
				cost: 'Email down for 840 staff for a school day.',
				why: 'It works, but a whole day without email to stop three accounts is more than the job needs.'
			},
			{
				id: 'd',
				text: 'Nothing here needs action',
				stopAt: null,
				why: 'A new domain sending to 46 staff, then a sign-in from a hosting company, is a phishing campaign.'
			}
		],
		impact: 'The attacker downloaded the records of 180 students from Ms. Brandt’s classes.'
	},
	{
		id: 'spray',
		day: 'Tue Dec 8 · 11:20 PM',
		name: 'Password spraying on the portal',
		threat: 'Password guessing',
		steps: [
			{ text: 'Tries “Northfield2026!” against 2,300 portal accounts', sys: 'portal', blockers: [] },
			{ text: 'Seven accounts use that exact password', sys: 'portal', blockers: ['lockout'] },
			{ text: 'Signs in as those seven students', sys: 'portal', blockers: ['mfa'] },
			{ text: 'One is an office aide who can see the gradebook. Pulls class rosters', sys: 'grades', blockers: ['leastpriv', 'dlp'], takes: true }
		],
		alerts: [
			{
				id: 's1',
				t: '23:21',
				source: 'Sign-in log',
				rule: 'Many failed sign-ins',
				sev: 'Medium',
				entity: '203.0.113.140 · 2,300 accounts',
				detail: 'One failed attempt per account, 2,300 different accounts in 40 minutes, all from one address. Same password tried each time.',
				step: 0,
				clue: 'One address, one guess per account, thousands of accounts: that’s spraying, not a forgetful student.'
			},
			{
				id: 's2',
				t: '00:04',
				source: 'Sign-in log',
				rule: 'Successful sign-ins',
				sev: 'Low',
				entity: '203.0.113.140 · 7 accounts',
				detail: 'Seven student accounts signed in from the same address that just failed 2,300 times.',
				step: 2,
				clue: 'The successes came from the same address as the failures.'
			},
			{
				id: 's3',
				t: '22:48',
				source: 'Sign-in log',
				rule: 'Many failed sign-ins',
				sev: 'High',
				entity: 'j.pruitt',
				detail: 'Four failed sign-ins from 192.0.2.140 (home internet, seen 30 times before), then a password reset by email and a success.'
			},
			{
				id: 's4',
				t: '21:05',
				source: 'Website',
				rule: 'Traffic spike',
				sev: 'Medium',
				entity: 'www.northfieldusd.org',
				detail: '9× normal visits in 20 minutes. Communications posted “Two-hour delay tomorrow” at 9:02 PM.'
			},
			{
				id: 's5',
				t: '22:10',
				source: 'Door badges',
				rule: 'Door held open',
				sev: 'Low',
				entity: 'Gym east door',
				detail: 'Held open 6 minutes. Badge used: custodian night shift.'
			},
			{
				id: 's6',
				t: '23:40',
				source: 'Mail gateway',
				rule: 'Auto-forward rule',
				sev: 'Medium',
				entity: 'a.lindqvist',
				detail: 'Out-of-office reply turned on until Monday. No forwarding address.',
				extra: true
			},
			{
				id: 's7',
				t: '23:55',
				source: 'Endpoint',
				rule: 'Unusual hours',
				sev: 'Low',
				entity: 'NFU-LT-2207 · r.alvarez',
				detail: 'Laptop active at midnight from 192.0.2.150 (her home internet, seen nightly). Gradebook open: entering grades.',
				extra: true
			}
		],
		responses: [
			{
				id: 'a',
				text: 'Block 203.0.113.140, force a reset on the seven accounts and check what they opened',
				stopAt: 3,
				best: true,
				why: 'Ends the attacker’s sessions before anything is pulled, and finds out what they saw.'
			},
			{
				id: 'b',
				text: 'Lock every portal account in the district until Thursday',
				stopAt: 3,
				cost: '2,300 students and parents locked out of the portal for a day.',
				why: 'It contains it, but locks out every family to stop seven accounts.'
			},
			{
				id: 'c',
				text: 'Email students a reminder to pick stronger passwords',
				stopAt: null,
				why: 'Good advice for next month. Tonight the attacker is already signed in.'
			},
			{
				id: 'd',
				text: 'Nothing here needs action',
				stopAt: null,
				why: '2,300 accounts tried from one address, then seven successes from it, is password spraying that worked.'
			}
		],
		impact: 'The attacker downloaded class rosters for the whole office aide’s school: names, schedules and ID numbers.'
	},
	{
		id: 'oldsrv',
		day: 'Wed Dec 9 · 2:15 PM',
		name: 'The forgotten server',
		threat: 'Exposed old systems',
		steps: [
			{
				text: 'A scanner finds the old file server open to the internet',
				sys: 'oldsrv',
				blockers: [],
				bypass: { ctrl: 'firewall', why: 'Its port was forwarded by the building’s own router, which goes around the main firewall.' }
			},
			{ text: 'Uses a 2019 flaw that was never patched', sys: 'oldsrv', blockers: ['patch'] },
			{ text: 'Hops from the old server toward the gradebook', sys: 'grades', blockers: ['segment'] },
			{ text: 'Copies the gradebook database', sys: 'grades', blockers: ['encrypt', 'dlp'], takes: true }
		],
		alerts: [
			{
				id: 'o1',
				t: '14:15',
				source: 'Firewall',
				rule: 'Inbound file sharing',
				sev: 'Low',
				entity: '203.0.113.58:445',
				detail: 'Connections to the old file server’s sharing port from 12 countries in an hour. This server isn’t on IT’s inventory.',
				step: 0,
				clue: 'A server nobody listed, reached on its file-sharing port from 12 countries.'
			},
			{
				id: 'o2',
				t: '14:31',
				source: 'Server log',
				rule: 'New admin account',
				sev: 'High',
				entity: 'NFU-FILES-OLD',
				detail: 'Account “svc_bkp2” created and added to Administrators. No change ticket.',
				step: 1,
				clue: 'A new admin account with no change ticket, right after the scan.'
			},
			{
				id: 'o3',
				t: '13:50',
				source: 'Firewall',
				rule: 'Blocked probes',
				sev: 'Medium',
				entity: 'www.northfieldusd.org',
				detail: '1,240 blocked probes against the website today. The daily average is 1,180.'
			},
			{
				id: 'o4',
				t: '14:05',
				source: 'Sign-in log',
				rule: 'Sign-in from another state',
				sev: 'Medium',
				entity: 'k.okafor',
				detail: 'Webmail from 203.0.113.9 (a hotel network). She filed a travel note: state teachers’ conference, Dec 8–10. Passed two-step.'
			},
			{
				id: 'o5',
				t: '14:20',
				source: 'Printer',
				rule: 'Device offline',
				sev: 'Low',
				entity: 'NFH-LIB-PRN2',
				detail: 'Library printer stopped answering. Facilities ticket: paper jam.'
			},
			{
				id: 'o6',
				t: '14:40',
				source: 'Endpoint',
				rule: 'New software installed',
				sev: 'Medium',
				entity: '32 staff laptops',
				detail: 'Gradebook client 11.3 installed by District IT’s update tool, as scheduled in the change calendar.',
				extra: true
			},
			{
				id: 'o7',
				t: '14:44',
				source: 'Cafeteria',
				rule: 'Terminal restarted',
				sev: 'Low',
				entity: 'NFM-CAF-POS4',
				detail: 'Payment terminal restarted after a power blip. Back online in 3 minutes.',
				extra: true
			}
		],
		responses: [
			{
				id: 'a',
				text: 'Unplug the old server from the network and keep it powered on for evidence',
				stopAt: 2,
				best: true,
				why: 'Cuts the attacker off and keeps what’s in memory, so you can learn what they took.'
			},
			{
				id: 'b',
				text: 'Wipe and reinstall the old server tonight',
				stopAt: 2,
				cost: 'The evidence of what was taken is gone.',
				why: 'It stops the attacker, but erases the only record of what they did and took.'
			},
			{
				id: 'c',
				text: 'Add the server to next month’s patch list',
				stopAt: null,
				why: 'Someone already has an admin account on it today.'
			},
			{
				id: 'd',
				text: 'Nothing here needs action',
				stopAt: null,
				why: 'An unlisted server reached from 12 countries, then a new admin account, is a break-in.'
			}
		],
		impact: 'The attacker copied the gradebook database: 6,200 students’ records and health notes.'
	},
	{
		id: 'vendor',
		day: 'Thu Dec 10 · 2:14 AM',
		name: 'A vendor’s account',
		threat: 'Vendors',
		steps: [
			{
				text: 'Signs in with Kestrel’s support account',
				sys: 'bus',
				blockers: [],
				bypass: { ctrl: 'vendorreview', why: 'The account had two-step, but the attacker tricked a Kestrel employee into reading out the code.' }
			},
			{
				text: 'Downloads riders’ home addresses',
				sys: 'bus',
				blockers: ['vendordata'],
				takes: true,
				took: 'Riders’ home addresses were downloaded first.'
			},
			{ text: 'Uses Kestrel’s always-on connection into the district', sys: 'laptops', blockers: ['vendorreview', 'segment'] },
			{ text: 'Plants a remote-control tool on a staff laptop', sys: 'laptops', blockers: ['edr'] }
		],
		alerts: [
			{
				id: 'v1',
				t: '02:14',
				source: 'Bus app admin',
				rule: 'Vendor sign-in',
				sev: 'Low',
				entity: 'kestrel-support',
				detail: 'Support account signed in from 198.51.100.61 and passed two-step. Kestrel’s usual address is 198.51.100.40, and its support desk opens at 7 AM.',
				step: 0,
				clue: 'Kestrel’s support desk is closed at 2 AM, and the address isn’t its usual one.'
			},
			{
				id: 'v2',
				t: '02:19',
				source: 'Bus app admin',
				rule: 'Large export',
				sev: 'Medium',
				entity: 'kestrel-support',
				detail: 'Export of 3,112 rider records, all fields.',
				step: 1,
				clue: 'A full export of every rider, five minutes after an odd sign-in.'
			},
			{
				id: 'v3',
				t: '04:00',
				source: 'Bus app admin',
				rule: 'Vendor connection',
				sev: 'Medium',
				entity: '198.51.100.40',
				detail: 'Nightly route sync from Kestrel. Same time, same size every night this year.'
			},
			{
				id: 'v4',
				t: '01:30',
				source: 'Backup',
				rule: 'Large file change',
				sev: 'High',
				entity: 'NFU-BKP-01',
				detail: 'Monthly cleanup removed backups older than 30 days, as scheduled. 42 GB freed.'
			},
			{
				id: 'v5',
				t: '03:12',
				source: 'Door badges',
				rule: 'Door forced',
				sev: 'Medium',
				entity: 'Middle school, door 7',
				detail: 'Door sensor reported forced open; video shows wind caught the door. Facilities closed it at 6:40 AM.'
			},
			{
				id: 'v6',
				t: '05:50',
				source: 'Sign-in log',
				rule: 'Early sign-in',
				sev: 'Low',
				entity: 'p.nakamura',
				detail: 'Transportation director signed in from 192.0.2.88 (bus depot network), as every school day.',
				extra: true
			},
			{
				id: 'v7',
				t: '03:30',
				source: 'Website',
				rule: 'Content changed',
				sev: 'Medium',
				entity: 'www.northfieldusd.org',
				detail: 'The calendar plugin updated itself overnight. Change log matches the plugin’s release notes.',
				extra: true
			}
		],
		responses: [
			{
				id: 'a',
				text: 'Disable Kestrel’s account and cut its connection, then call Kestrel on the number in the contract',
				stopAt: 2,
				best: true,
				why: 'Shuts the door now and checks with the vendor through a channel the attacker doesn’t control.'
			},
			{
				id: 'b',
				text: 'Email kestrel-support to ask if the sign-in was them',
				stopAt: null,
				why: 'If the account is stolen, the attacker may read that email. Verify on a number you already have.'
			},
			{
				id: 'c',
				text: 'Cancel the bus-tracking contract',
				stopAt: 2,
				cost: 'Families lose bus tracking for the rest of the year.',
				why: 'It ends the access, but drops a service families use. Disabling the account is enough tonight.'
			},
			{
				id: 'd',
				text: 'Nothing here needs action',
				stopAt: null,
				why: 'A 2 AM sign-in from a new address, then a full export, isn’t Kestrel’s nightly sync.'
			}
		],
		impact: 'The attacker controls a staff laptop inside the district, and has 3,112 students’ home addresses.'
	},
	{
		id: 'ransom',
		day: 'Fri Dec 11 · 11:40 PM',
		name: 'Ransomware on a Friday night',
		threat: 'Ransomware',
		needsOnCall: true,
		steps: [
			{
				text: 'A staff member opens a booby-trapped “invoice” attachment',
				sys: 'laptops',
				blockers: ['edr'],
				bypass: { ctrl: 'training', why: 'It came from a real supplier’s hacked account, replying to a real order.' }
			},
			{ text: 'The attacker takes an admin account', sys: 'laptops', blockers: ['leastpriv'] },
			{ text: 'Spreads from the laptop to the servers', sys: 'grades', blockers: ['segment'] },
			{ text: 'Locks the gradebook and deletes the backups', sys: 'backups', blockers: ['offline'] }
		],
		alerts: [
			{
				id: 'r1',
				t: '23:41',
				source: 'Mail gateway',
				rule: 'Macro attachment opened',
				sev: 'Medium',
				entity: 'r.castillo · invoice_8841.docm',
				detail: 'Attachment with a macro opened on NFU-LT-2231. Sender: billing@harbor-supply-co.net, a real supplier, but replying from a server it has never used before.',
				step: 0,
				clue: 'A macro file, from a supplier’s usual address but an unusual server, opened at 11:41 PM on a Friday.'
			},
			{
				id: 'r2',
				t: '23:52',
				source: 'Directory',
				rule: 'Added to admin group',
				sev: 'High',
				entity: 'r.castillo',
				detail: 'Account added to Domain Admins. Mr. Castillo is a business office clerk. No change ticket.',
				step: 1,
				clue: 'A clerk’s account became a domain admin at midnight, with no ticket.'
			},
			{
				id: 'r3',
				t: '23:00',
				source: 'Backup',
				rule: 'Large job started',
				sev: 'Medium',
				entity: 'NFU-BKP-01',
				detail: 'Weekly full backup started on schedule.'
			},
			{
				id: 'r4',
				t: '22:30',
				source: 'Door badges',
				rule: 'After-hours entry',
				sev: 'Medium',
				entity: 'Northfield High, door 2',
				detail: 'Custodian night-shift badge. Same door, same time, every weeknight.'
			},
			{
				id: 'r5',
				t: '23:15',
				source: 'Website',
				rule: 'Software updated',
				sev: 'Low',
				entity: 'www.northfieldusd.org',
				detail: 'Website software installed a security update automatically.'
			},
			{
				id: 'r6',
				t: '23:30',
				source: 'Wi-Fi',
				rule: 'Many new devices',
				sev: 'Low',
				entity: 'NFU-Guest · Northfield High',
				detail: '210 devices joined during the basketball game; 190 left by 10:15 PM.',
				extra: true
			},
			{
				id: 'r7',
				t: '23:48',
				source: 'Sign-in log',
				rule: 'Sign-in at night',
				sev: 'Medium',
				entity: 'd.kim',
				detail: 'Assistant principal signed in to webmail from 192.0.2.201 (home internet, seen weekly). Passed two-step.',
				extra: true
			}
		],
		responses: [
			{
				id: 'a',
				text: 'Isolate the laptop, disable the account it used and start the incident plan',
				stopAt: 2,
				best: true,
				why: 'Boxes the attacker in on one laptop before it reaches the servers.'
			},
			{
				id: 'b',
				text: 'Restart the laptop remotely to clear it',
				stopAt: null,
				why: 'The admin account is already taken. A restart doesn’t take it back.'
			},
			{
				id: 'c',
				text: 'Take the whole district offline for the weekend',
				stopAt: 2,
				cost: 'Door badges and the alarm panel go offline with everything else.',
				why: 'It contains it, but turns off building safety systems to stop one laptop.'
			},
			{
				id: 'd',
				text: 'Nothing here needs action',
				stopAt: null,
				why: 'A macro from an odd server, then a clerk turned domain admin, is how ransomware starts.'
			}
		],
		impact: 'The gradebook and its backups are locked. Grades, attendance and health notes are unavailable for weeks.'
	}
];

/** How far an attack gets: the first step a control or the response stops, or steps.length if none. */
export function reach(a: Attack, plan: CtrlId[], stopAt: number | null): { at: number; by: 'plan' | 'response' | null } {
	const planAt = a.steps.findIndex((s) => s.blockers.some((b) => plan.includes(b)));
	const p = planAt < 0 ? a.steps.length : planAt;
	const r = stopAt ?? a.steps.length;
	if (p >= a.steps.length && r >= a.steps.length) return { at: a.steps.length, by: null };
	return p <= r ? { at: p, by: 'plan' } : { at: r, by: 'response' };
}

/** How many of an attack's steps have something in the plan standing in them, counting the one that will fail: nobody knows which beforehand. */
export const depth = (a: Attack, plan: CtrlId[]) =>
	a.steps.filter((s) => [...s.blockers, ...(s.bypass ? [s.bypass.ctrl] : [])].some((b) => plan.includes(b))).length;

// ── Phase 4: the board ──────────────────────────────────────────────────────

export interface Opt {
	text: string;
	clear: boolean;
	honest: boolean;
	why: string;
}

export const TRANSLATE: { jargon: string; opts: Opt[] }[] = [
	{
		jargon: 'We enforced MFA on all IdP-federated accounts.',
		opts: [
			{
				text: 'We turned on multi-factor authentication through our identity provider.',
				clear: false,
				honest: true,
				why: 'Still the same jargon, in a longer sentence.'
			},
			{
				text: 'Signing in now takes a second step, like a code on your phone, so a stolen password alone isn’t enough.',
				clear: true,
				honest: true,
				why: 'Plain, and says what it protects against.'
			},
			{
				text: 'Accounts can’t be hacked anymore.',
				clear: true,
				honest: false,
				why: 'Plain, but not true. Two-step makes stolen passwords far less useful; it doesn’t end hacking.'
			}
		]
	},
	{
		jargon: 'Lateral movement was constrained by network segmentation.',
		opts: [
			{
				text: 'Our networks are separated now, so an attacker can never get anywhere.',
				clear: true,
				honest: false,
				why: '“Never” overclaims. Separation slows and limits an attacker; it doesn’t make them stop trying.'
			},
			{
				text: 'Because our networks are separated, someone who breaks into one system can’t easily reach the others.',
				clear: true,
				honest: true,
				why: 'Plain, with a fair “easily”.'
			},
			{
				text: 'East-west traffic is filtered between VLANs.',
				clear: false,
				honest: true,
				why: 'Accurate, and meaningless to a parent.'
			}
		]
	},
	{
		jargon: 'Our RPO is 24 hours with immutable offline backups.',
		opts: [
			{
				text: 'If we’re hit, we can bring everything back the way it was the night before, from copies nobody can change or delete.',
				clear: true,
				honest: true,
				why: 'Plain, and says what a family would lose: at most a day.'
			},
			{
				text: 'We can’t lose data.',
				clear: true,
				honest: false,
				why: 'Up to a day of work could still be lost. Say so.'
			},
			{
				text: 'Our recovery point objective is one day, with write-once storage.',
				clear: false,
				honest: true,
				why: 'Spelling out the acronym doesn’t make it plain.'
			}
		]
	}
];

export interface Risk {
	id: string;
	text: string;
	/** Bigger is worse. Zero means it isn’t a security risk at all. */
	weight: number;
	/** The control that closes it, if any. Always-open risks have none. */
	closedBy?: CtrlId[];
	fix?: CtrlId;
}

export const RISKS: Risk[] = [
	{ id: 'backup', text: 'Ransomware could lock the gradebook and its backups together', weight: 5, closedBy: ['offline'], fix: 'offline' },
	{ id: 'vendor', text: 'A vendor’s account can still get into district systems', weight: 4, closedBy: ['vendorreview'], fix: 'vendorreview' },
	{ id: 'password', text: 'A stolen password is still enough to sign in', weight: 4, closedBy: ['mfa'], fix: 'mfa' },
	{ id: 'flat', text: 'Once inside, an attacker can move from system to system', weight: 3, closedBy: ['segment'], fix: 'segment' },
	{ id: 'exposed', text: 'Old, unpatched systems are still reachable from the internet', weight: 3, closedBy: ['firewall', 'patch'], fix: 'firewall' },
	{ id: 'weekend', text: 'Nobody watches alerts at night or on weekends', weight: 3, closedBy: ['oncall'], fix: 'oncall' },
	{ id: 'people', text: 'Some staff will still click a convincing phishing email', weight: 2 },
	{ id: 'inventory', text: 'There may be more systems nobody has listed, like the old file server', weight: 2 },
	{ id: 'website', text: 'The district website’s design looks dated', weight: 0 },
	{ id: 'chromebooks', text: 'Students use Chromebooks in class', weight: 0 }
];

export const isOpen = (r: Risk, plan: CtrlId[]) =>
	r.weight > 0 && !(r.closedBy ?? []).some((c) => plan.includes(c));

export interface Panelist {
	id: string;
	name: string;
	role: string;
	initials: string;
	color: string;
}

export const PANEL: Panelist[] = [
	{ id: 'supt', name: 'Dr. Renata Howell', role: 'Superintendent', initials: 'RH', color: 'var(--palette-violet)' },
	{ id: 'parent', name: 'Marcus Bell', role: 'Board member, parent of a 7th grader', initials: 'MB', color: 'var(--palette-amber)' },
	{ id: 'teacher', name: 'Lila Brandt', role: 'English teacher, Northfield High', initials: 'LB', color: 'var(--palette-emerald)' },
	{ id: 'alum', name: 'Jae Moreno', role: 'Security engineer, Northfield High class of 2015', initials: 'JM', color: 'var(--palette-blue)' }
];

export const DEBRIEF = {
	realLife:
		'Every district and company has this job: know what you have and what it holds, spread protection across layers because any one can fail, sort a noisy alert queue without panicking, and explain the result to people who decide the budget. Security teams brief boards a few times a year, and the ones that are trusted lead with the outcome, say what’s still open and ask for something specific.',
	action:
		'Pick one account you’d hate to lose, like your school email, and check what would stop someone who had its password. If the answer is nothing, turn on two-step sign-in for it tonight.'
};
