// Northfield CTF's data: eleven challenges on a sandbox the class owns, each
// one real technique a 16-year-old can finish in the page. The ciphertexts and
// encodings are produced here from the plain flags with the real methods, so
// what a student decodes on screen is exactly what the method gives back.
//
// Evidence map (TIE-9): EVIDENCE at the bottom says what each solve shows.

import { keyword, shift } from './cipher.js';

export type Cat = 'Web' | 'Forensics' | 'Crypto' | 'Logs';
export const CATS: Cat[] = ['Web', 'Forensics', 'Crypto', 'Logs'];

export type Kind = 'browser' | 'photo' | 'file' | 'note' | 'log' | 'scope';

export interface Choice {
	text: string;
	right: boolean;
	why: string;
}

export interface Challenge {
	id: string;
	cat: Cat;
	pts: 100 | 200 | 300;
	title: string;
	kind: Kind;
	brief: string;
	/** Absent for the scope call, which is a choice, not a typed flag. */
	flag?: string;
	choices?: Choice[];
	/** Where the sandbox browser opens. */
	start?: string;
	hints: [string, string];
	show: string;
	lesson: string;
	/** Answers students commonly type, and what to say back. */
	near?: { has: string; text: string }[];
}

export const HOST = 'ctf.northfield.lab';
export const PORTAL = 'portal.northfieldusd.org';
export const HINT_COST = 25;

export const normalize = (s: string) => s.trim().toLowerCase();
export const looksLikeFlag = (s: string) => /^nfh\{.+\}$/i.test(s.trim());

const toBase64 = (s: string) => btoa(s);
export const fromBase64 = (s: string) => {
	const bin = atob(s.replace(/\s+/g, ''));
	return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};
/** Every character as %XX, the way a script hides a payload in a URL. */
const percentAll = (s: string) =>
	[...s].map((c) => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')).join('');

export const BASE64_FLAG = 'NFH{base64_is_not_encryption}';
export const BASE64_TEXT = toBase64(BASE64_FLAG);
export const SHIFT_FLAG = 'NFH{EVERY_LETTER_MOVED_THE_SAME}';
export const SHIFT_N = 5;
export const SHIFT_TEXT = shift(SHIFT_FLAG, SHIFT_N);
export const KEY = 'BOLT';
export const KEYWORD_FLAG = 'NFH{THE_KEY_IS_THE_SECRET}';
export const KEYWORD_TEXT = keyword(KEYWORD_FLAG, KEY, 1);
export const URL_FLAG = 'NFH{percent_signs_are_just_hex}';

// The sandbox site. A page's source is shown as text in the view-source pane;
// the rendered view is drawn by the component from `view`.
export interface SitePage {
	title: string;
	view: 'home' | 'join' | 'text' | 'index';
	source: string;
	links?: string[];
}

export const SITE: Record<string, SitePage> = {
	'/': {
		title: 'Northfield Robotics Club',
		view: 'home',
		source: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Northfield Robotics Club</title>
  <link rel="stylesheet" href="/css/club.css">
</head>
<body>
  <header>
    <h1>Northfield Robotics Club</h1>
    <nav><a href="/">Home</a> <a href="/join">Join</a></nav>
  </header>
  <main>
    <p>We build, break and rebuild robots every Tuesday
       and Thursday after school in Room 114.</p>
    <p>Build season starts in January. New members welcome!</p>
    <!-- TODO: delete before the site goes live -->
    <!-- test flag: NFH{comments_ship_to_everyone} -->
    <a class="button" href="/join">Join the club</a>
  </main>
  <footer>Northfield High · Room 114</footer>
</body>
</html>`
	},
	'/join': {
		title: 'Join · Northfield Robotics Club',
		view: 'join',
		source: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Join · Northfield Robotics Club</title>
  <link rel="stylesheet" href="/css/club.css">
</head>
<body>
  <h1>Join the club</h1>
  <form action="/join" method="post">
    <label>First name <input name="first_name"></label>
    <label>Grade
      <select name="grade">
        <option>9</option><option>10</option>
        <option>11</option><option>12</option>
      </select>
    </label>
    <input type="hidden" name="role" value="member">
    <input type="hidden" name="invite_code" value="NFH{hidden_is_not_secret}">
    <button type="submit">Sign me up</button>
  </form>
</body>
</html>`
	},
	'/robots.txt': {
		title: 'robots.txt',
		view: 'text',
		source: `# Search engines: please don't list these.
User-agent: *
Disallow: /css/
Disallow: /staff-only-backup/`
	},
	'/staff-only-backup/': {
		title: 'Index of /staff-only-backup/',
		view: 'index',
		links: ['/staff-only-backup/parts-order.csv', '/staff-only-backup/notes.txt'],
		source: `<html>
<head><title>Index of /staff-only-backup/</title></head>
<body>
<h1>Index of /staff-only-backup/</h1>
<a href="../">../</a>
<a href="parts-order.csv">parts-order.csv</a>   12-Nov-2026 16:02   214
<a href="notes.txt">notes.txt</a>         12-Nov-2026 16:05    96
</body>
</html>`
	},
	'/staff-only-backup/parts-order.csv': {
		title: 'parts-order.csv',
		view: 'text',
		source: `item,qty,vendor
servo motor,12,Brightbolt Supply
aluminum channel 1m,8,Brightbolt Supply
battery pack 12V,3,Kettle Creek Hobby`
	},
	'/staff-only-backup/notes.txt': {
		title: 'notes.txt',
		view: 'text',
		source: `robots.txt is a request, not a lock. Anyone can read it.
NFH{robots_txt_is_a_map}`
	}
};
export const siteSource = (path: string) => SITE[path]?.source ?? NOT_FOUND;
const NOT_FOUND = `<html>
<head><title>404 Not Found</title></head>
<body><h1>Not Found</h1>
<p>The requested URL was not found on this server.</p></body>
</html>`;

export const EXIF: [string, string][] = [
	['File name', 'IMG_4471.jpg'],
	['Camera', 'Lumio K7 (phone)'],
	['Taken', 'Oct 17, 2026 · 3:42 PM'],
	['Dimensions', '4032 × 3024'],
	['Exposure', '1/120 s · f/1.8 · ISO 64'],
	['Flash', 'Off'],
	['GPS latitude', '44.0412° N'],
	['GPS longitude', '71.6853° W'],
	['Altitude', '212 m'],
	['Software', 'Lumio Camera 6.2'],
	['Comment', 'NFH{photos_remember_where}']
];

// essay_final.pdf: a PNG in disguise. Real PNG chunk layout, made-up content.
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));
export const FILE_NAME = 'essay_final';
// prettier-ignore
export const FILE_BYTES: number[] = [
	0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
	0x00, 0x00, 0x00, 0x0d, ...ascii('IHDR'),
	0x00, 0x00, 0x02, 0x58, 0x00, 0x00, 0x01, 0x90, 0x08, 0x06, 0x00, 0x00, 0x00,
	0xa1, 0x3c, 0x5e, 0x0b,
	0x00, 0x00, 0x00, 0x1a, ...ascii('tEXt'), ...ascii('Software'), 0x00, ...ascii('PaintPal Sketch 2'),
	0x5d, 0x02, 0xc7, 0x91,
	0x00, 0x00, 0x2f, 0x10, ...ascii('IDAT'),
	0x78, 0x9c, 0xed, 0xdd, 0x31, 0x0e, 0x82, 0x40, 0x10, 0x05, 0xd0, 0x1f, 0xd8, 0x93, 0x0b, 0x6a,
	0xe4, 0x08, 0x5e, 0xc1, 0x13, 0x58, 0x7a, 0x8d, 0xb3, 0x2c, 0x96, 0xf7, 0x44, 0x29, 0xb7, 0x0e
];
export const MAGIC: { ext: string; bytes: string; text: string }[] = [
	{ ext: '.pdf', bytes: '25 50 44 46', text: '%PDF' },
	{ ext: '.png', bytes: '89 50 4E 47', text: '.PNG' },
	{ ext: '.jpg', bytes: 'FF D8 FF', text: 'ÿØÿ' },
	{ ext: '.zip', bytes: '50 4B 03 04', text: 'PK..' },
	{ ext: '.gif', bytes: '47 49 46 38', text: 'GIF8' }
];
export const EXTS = ['.pdf', '.png', '.jpg', '.zip', '.txt'];
export const FILE_FLAG = 'NFH{MAGIC_BYTES_DONT_LIE}';

/** Printable runs of four or more, like the `strings` command. */
export function strings(bytes: number[], min = 4): string[] {
	const out: string[] = [];
	let run = '';
	for (const b of bytes) {
		if (b >= 0x20 && b < 0x7f) run += String.fromCharCode(b);
		else {
			if (run.length >= min) out.push(run);
			run = '';
		}
	}
	if (run.length >= min) out.push(run);
	return out;
}

// The library catalog's admin sign-ins. Staff work days, from the school
// network; one sign-in is neither.
export const ODD_IP = '203.0.113.66';
const AUTH: [string, string, string, string][] = [
	['2026-11-16 07:41:03', 'login ok', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-16 07:58:19', 'login failed', 'mr.hughes', '198.51.100.10'],
	['2026-11-16 07:58:40', 'login ok', 'mr.hughes', '198.51.100.10'],
	['2026-11-16 12:15:07', 'login ok', 'ms.alvarez', '198.51.100.11'],
	['2026-11-16 15:30:52', 'logout', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-17 07:39:26', 'login ok', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-17 09:04:11', 'login ok', 'admin', '198.51.100.10'],
	['2026-11-17 09:21:45', 'logout', 'admin', '198.51.100.10'],
	['2026-11-17 13:47:33', 'login ok', 'ms.alvarez', '198.51.100.11'],
	['2026-11-17 22:14:55', 'login failed', 'ms.alvarez', '192.0.2.18'],
	['2026-11-17 22:15:20', 'login failed', 'ms.alvarez', '192.0.2.18'],
	['2026-11-18 03:07:41', 'login ok', 'admin', ODD_IP],
	['2026-11-18 03:09:02', 'export', 'admin', ODD_IP],
	['2026-11-18 03:11:58', 'logout', 'admin', ODD_IP],
	['2026-11-18 07:44:10', 'login ok', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-18 08:02:37', 'login ok', 'mr.hughes', '198.51.100.10'],
	['2026-11-18 11:26:04', 'login ok', 'ms.alvarez', '198.51.100.11'],
	['2026-11-18 17:52:19', 'login ok', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-18 18:31:44', 'logout', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-19 07:40:58', 'login ok', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-19 10:12:30', 'login ok', 'admin', '198.51.100.10'],
	['2026-11-19 10:40:02', 'logout', 'admin', '198.51.100.10'],
	['2026-11-19 14:05:16', 'login ok', 'ms.alvarez', '198.51.100.11'],
	['2026-11-20 07:42:21', 'login ok', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-20 08:10:49', 'login failed', 'mr.hughes', '198.51.100.10'],
	['2026-11-20 08:11:03', 'login ok', 'mr.hughes', '198.51.100.10'],
	['2026-11-20 15:58:37', 'logout', 'mr.hughes', '198.51.100.10']
];
export const AUTH_LOG = AUTH.map(
	([t, e, u, ip]) => `${t}  ${e.padEnd(12)}  user=${u.padEnd(13)} src=${ip}`
);

// The library site's web server log. Four requests carry encoded payloads;
// only one is the flag, the rest are the attacks a real log shows.
const SQLI = `%27%20OR%20%271%27%3D%271`;
const XSS = `%3Cscript%3Ealert%281%29%3C%2Fscript%3E`;
const TRAVERSAL = `..%2F..%2F..%2Fetc%2Fpasswd`;
const ACCESS: [string, string, string, number][] = [
	['198.51.100.21', '19/Nov/2026:10:02:11', '/', 200],
	['198.51.100.21', '19/Nov/2026:10:02:14', '/search?q=robotics', 200],
	['198.51.100.34', '19/Nov/2026:10:05:40', '/search?q=the+hunger+of+stars', 200],
	['203.0.113.9', '19/Nov/2026:10:07:02', `/search?q=${SQLI}`, 500],
	['198.51.100.21', '19/Nov/2026:10:07:30', '/book/4412', 200],
	['203.0.113.9', '19/Nov/2026:10:08:15', `/search?q=${XSS}`, 200],
	['198.51.100.40', '19/Nov/2026:10:09:51', '/search?q=calculus%20workbook', 200],
	['203.0.113.9', '19/Nov/2026:10:10:33', `/download?file=${TRAVERSAL}`, 403],
	['198.51.100.34', '19/Nov/2026:10:11:02', '/book/1093', 200],
	['203.0.113.9', '19/Nov/2026:10:12:48', `/search?q=${percentAll(URL_FLAG)}`, 200],
	['198.51.100.40', '19/Nov/2026:10:13:20', '/hours', 200],
	['198.51.100.21', '19/Nov/2026:10:15:06', '/search?q=3d%20printing', 200]
];
export const ACCESS_LOG = ACCESS.map(
	([ip, t, path, code]) => `${ip} - - [${t}] "GET ${path} HTTP/1.1" ${code}`
);

export const CHALLENGES: Challenge[] = [
	{
		id: 'source',
		cat: 'Web',
		pts: 100,
		title: 'Nothing to see here',
		kind: 'browser',
		start: '/',
		brief:
			'The robotics club’s new site went live this morning. Someone says a test flag got left behind, but the page looks clean.',
		flag: 'NFH{comments_ship_to_everyone}',
		hints: [
			'What you see is only what the browser draws. Every page is sent as text first.',
			'Open View source and read it line by line. Look for notes developers leave for each other.'
		],
		show: 'Click View source. Near the bottom of <main> is an HTML comment: <!-- test flag: NFH{comments_ship_to_everyone} -->. Comments are hidden on the page but sent to every visitor.',
		lesson:
			'HTML comments never show on the page, but they’re in the source every visitor downloads. Never leave secrets in them.'
	},
	{
		id: 'hidden',
		cat: 'Web',
		pts: 200,
		title: 'Secret invite',
		kind: 'browser',
		start: '/join',
		brief:
			'The sign-up form gives every new member a secret invite code. It’s sent along when you press the button, but you never see it.',
		flag: 'NFH{hidden_is_not_secret}',
		hints: [
			'A form can carry fields the page doesn’t draw.',
			'In the source, look for <input type="hidden">. Read its value.'
		],
		show: 'View source on /join shows <input type="hidden" name="invite_code" value="NFH{hidden_is_not_secret}">. “Hidden” only means not drawn; the value is right there.',
		lesson:
			'A hidden field is invisible, not secret. Anything sent to the browser can be read, and changed, by the person using it.'
	},
	{
		id: 'robots',
		cat: 'Web',
		pts: 300,
		title: 'Please don’t look',
		kind: 'browser',
		start: '/',
		brief:
			'The club keeps a backup folder it doesn’t want search engines to find. There’s no link to it anywhere on the site.',
		flag: 'NFH{robots_txt_is_a_map}',
		hints: [
			'Sites keep a standard file that tells search engines which paths to skip. It lives at the top of the site.',
			'Type /robots.txt into the address bar. Then visit the path it asks robots to skip.'
		],
		show: 'Go to /robots.txt. It says Disallow: /staff-only-backup/. Visit /staff-only-backup/, open notes.txt, and the flag is NFH{robots_txt_is_a_map}.',
		lesson:
			'robots.txt asks search engines to skip paths. It doesn’t lock anything, and it tells everyone exactly where to look.'
	},
	{
		id: 'scope',
		cat: 'Web',
		pts: 200,
		title: 'Out of bounds',
		kind: 'scope',
		brief: 'Your teammate found something while exploring. Decide what your team does.',
		choices: [
			{
				text: 'Try admin / admin on the portal. It’s only a test.',
				right: false,
				why: 'That’s the real portal, with real grades. Without written permission it’s unauthorized access, which breaks school rules and the law, even “just to look”.'
			},
			{
				text: 'Run a scanner on the portal to see what’s open.',
				right: false,
				why: 'Scanning a system you don’t have permission to test is attacking it. The rules of engagement put the portal out of scope.'
			},
			{
				text: 'Leave it alone and don’t mention it.',
				right: false,
				why: 'Staying out is right, but the weak login is a real risk to every student. Tell someone who can get it fixed.'
			},
			{
				text: 'Don’t touch it. Tell the event organizer what you saw.',
				right: true,
				why: ''
			}
		],
		hints: [
			'Read the rules of engagement again. Which host is in scope?',
			'Out of scope means hands off, even for a flag. But a risk you noticed is still worth reporting.'
		],
		show: 'The portal isn’t the sandbox, so it’s off-limits. The right move is to stop and tell the organizer, who can pass it to the district’s tech team.',
		lesson:
			'Professionals only test what they have written permission to test. Noticing a risk and reporting it, without poking it, is the job.'
	},
	{
		id: 'exif',
		cat: 'Forensics',
		pts: 100,
		title: 'Bake sale',
		kind: 'photo',
		brief:
			'Someone posted this photo of the club’s bake sale and says it holds a flag. Nothing in the picture looks like one.',
		flag: 'NFH{photos_remember_where}',
		hints: [
			'Photos carry hidden text about themselves, called metadata (EXIF).',
			'Click Get info and read every field, all the way to the bottom.'
		],
		show: 'Get info shows the photo’s EXIF data. The Comment field is NFH{photos_remember_where}. Notice the GPS fields too: they say exactly where it was taken.',
		lesson:
			'Phones write the time, the device and often the exact GPS location into every photo. Check before you post.'
	},
	{
		id: 'magic',
		cat: 'Forensics',
		pts: 200,
		title: 'Corrupted essay',
		kind: 'file',
		brief:
			'A classmate’s essay_final.pdf won’t open. They swear it isn’t broken. Find out what it really is.',
		flag: FILE_FLAG,
		hints: [
			'A file’s name can lie. Its first few bytes, its “magic number”, usually don’t.',
			'Compare the first four bytes in the hex view with the magic numbers table, then rename the file to match.'
		],
		show: 'The file starts 89 50 4E 47, which is the PNG magic number, not %PDF. Rename it to .png and it opens as a drawing with NFH{MAGIC_BYTES_DONT_LIE} on a sticky note.',
		lesson:
			'Computers trust a file’s first bytes, not its name. Attackers rename files to slip past filters, so investigators check the magic number.',
		near: [
			{
				has: 'ihdr',
				text: 'IHDR is part of the file’s structure. Open the real file to find the flag.'
			}
		]
	},
	{
		id: 'base64',
		cat: 'Crypto',
		pts: 100,
		title: 'Locker note',
		kind: 'note',
		brief: 'This note was taped inside the parts locker. It looks like gibberish.',
		flag: BASE64_FLAG,
		hints: [
			'Letters, numbers and an = sign at the end are the signature of base64.',
			'Paste the text into the toolbox and pick Base64.'
		],
		show: `The text uses only A–Z, a–z, 0–9 and ends with =, which is base64. Decoding it gives ${BASE64_FLAG}.`,
		lesson:
			'Base64 turns data into plain letters so it can travel safely. It’s an encoding, not encryption: anyone can reverse it with no key.'
	},
	{
		id: 'shift',
		cat: 'Crypto',
		pts: 200,
		title: 'Scrambled message',
		kind: 'note',
		brief: 'A message from the club’s group chat. Every flag starts with NFH. This one doesn’t.',
		flag: SHIFT_FLAG,
		hints: [
			'Every letter moved the same number of places along the alphabet.',
			`The message starts ${SHIFT_TEXT.slice(0, 3)}, and it should start NFH. Count how far N moved to get to ${SHIFT_TEXT[0]}, then shift back that far in the toolbox.`
		],
		show: `${SHIFT_TEXT.slice(0, 3)} is NFH moved ${SHIFT_N} places. In the toolbox, pick Shift and set it to ${26 - SHIFT_N} (or −${SHIFT_N}): ${SHIFT_FLAG}.`,
		lesson:
			'A shift cipher has only 25 keys, and knowing one word of the message gives the key away. Real encryption has to survive both.',
		near: [
			{
				has: normalize(SHIFT_TEXT.slice(0, 4)),
				text: 'That’s still the scrambled text. Shift it back first.'
			}
		]
	},
	{
		id: 'keyword',
		cat: 'Crypto',
		pts: 300,
		title: 'Bolt’s secret',
		kind: 'note',
		brief:
			'The build captain encrypts notes with a keyword cipher. Each letter moves by a different amount. The note says where the key is.',
		flag: KEYWORD_FLAG,
		hints: [
			'A keyword cipher moves each letter by the matching letter of the key: A moves 0, B moves 1, and so on.',
			'The note says the key is the robot’s name. Read it off the robot, then use Keyword in the toolbox.'
		],
		show: `The robot’s chest says ${KEY}. In the toolbox, pick Keyword and type ${KEY}: ${KEYWORD_FLAG}.`,
		lesson:
			'The method can be public. A cipher is only as safe as its key, and a key written on the robot isn’t a secret.'
	},
	{
		id: 'night',
		cat: 'Logs',
		pts: 200,
		title: 'Night shift',
		kind: 'log',
		brief:
			'Sign-ins to the library catalog’s admin panel for one week. Staff sign in from school during the school day. One sign-in doesn’t fit. The flag is NFH{the IP address it came from}.',
		flag: `NFH{${ODD_IP}}`,
		hints: [
			'Read the time and the src address on every line. The school network is 198.51.100.x.',
			'Search the log for “admin”. One of its sign-ins is in the middle of the night, from outside the school.'
		],
		show: `On Nov 18 at 03:07 the shared admin account signed in from ${ODD_IP}, exported data, and signed out. Every other sign-in is daytime or from a teacher at home. Flag: NFH{${ODD_IP}}.`,
		lesson:
			'Investigators look for what breaks the pattern: the wrong hour, the wrong place, a shared account. One odd line is enough to start a case.',
		near: [
			{
				has: '192.0.2.18',
				text: 'That’s Ms. Alvarez mistyping her password at home in the evening. Odd hour, but it failed. Look for one that got in.'
			},
			{ has: '198.51.100', text: 'That address is the school network. Look for one from outside.' }
		]
	},
	{
		id: 'urlenc',
		cat: 'Logs',
		pts: 300,
		title: 'Strange searches',
		kind: 'log',
		brief:
			'Someone sent odd searches to the library website. Their requests are full of % signs. Decode them; one is carrying a flag.',
		flag: URL_FLAG,
		hints: [
			'A % followed by two characters is one character written in hex. %20 is a space. That’s URL encoding.',
			'Find the requests from 203.0.113.9 and paste each one into the toolbox’s URL decoder. Three are attacks, one is the flag.'
		],
		show: `The request at 10:12:48 decodes to /search?q=${URL_FLAG}. The others are a SQL injection (' OR '1'='1), a script injection (<script>) and a path traversal (../../etc/passwd).`,
		lesson:
			'Attackers URL-encode payloads so they slip past a quick look. Decoding them shows what they tried: here a SQL injection, a script injection and a path traversal.'
	}
];

export const TEAMS = ['Team Lantern', 'Team Circuit', 'Team Kestrel', 'Team Static'];
export const RIVAL = {
	name: 'Byte Owls',
	solved: ['source', 'exif', 'base64', 'shift', 'night', 'scope']
};
export const rivalScore = () =>
	CHALLENGES.filter((c) => RIVAL.solved.includes(c.id)).reduce((n, c) => n + c.pts, 0);

/** TIE-9: what each solve is evidence of. */
export const EVIDENCE: { id: string; skill: string }[] = [
	{ id: 'source', skill: 'Reads page source and knows comments are public' },
	{ id: 'hidden', skill: 'Knows hidden form fields are visible to the user and can be changed' },
	{ id: 'robots', skill: 'Uses robots.txt for recon and knows it is not access control' },
	{ id: 'scope', skill: 'Stops at the edge of scope and reports instead of attacking' },
	{ id: 'exif', skill: 'Reads photo metadata, including location' },
	{ id: 'magic', skill: 'Identifies a file by its magic number, not its extension' },
	{ id: 'base64', skill: 'Recognizes base64 and knows encoding is not encryption' },
	{ id: 'shift', skill: 'Breaks a shift cipher from a known word' },
	{ id: 'keyword', skill: 'Finds a carelessly stored key and decrypts a keyword cipher' },
	{ id: 'night', skill: 'Finds the log line that breaks the time and place pattern' },
	{ id: 'urlenc', skill: 'Decodes URL encoding and names common web attacks' }
];

// Levels. The board, the eleven challenges and the scoring are the same at
// every level; only how much help is open and how deep each flag sits change.
// Level 2 is the board above, untouched. A team still picks its own tiles, so
// the level is fixed for a whole event, and the level the team reached sets
// the next event's board.

export type CtfLevel = 1 | 2 | 3;
export const LEVEL_NAME: Record<CtfLevel, string> = {
	1: 'Guided',
	2: 'Standard',
	3: 'Deep dive'
};

/** What a guided challenge opens with: a toolbox tab, or a tool button ringed. */
export type Guide = 'base64' | 'shift' | 'keyword' | 'url' | 'source' | 'info' | null;

// Level 1 says where to look without pressing anything for the team. The
// robots, magic, scope and night tiles have no single button that is the
// answer, so their open first hint is the pointer.
const GUIDE: Record<string, Guide> = {
	source: 'source',
	hidden: 'source',
	exif: 'info',
	base64: 'base64',
	shift: 'shift',
	keyword: 'keyword',
	urlenc: 'url'
};

// Level 3, the deep dive: the same challenge one step further on, in a less
// obvious place. Every flag is still produced here by the real method.
const DEEP_SOURCE_FLAG = 'NFH{stylesheets_ship_too}';
const DEEP_SCRIPT_FLAG = 'NFH{scripts_run_on_your_machine}';
const DEEP_BACKUP_FLAG = 'NFH{backups_outlive_the_site}';
const DEEP_SHIFT_FLAG = 'NFH{KNOWN_WORDS_GIVE_IT_AWAY}';
const DEEP_SHIFT_N = 11;
const DEEP_SHIFT_TEXT = shift(`PRACTICE MOVED TO ROOM 114. ${DEEP_SHIFT_FLAG}`, DEEP_SHIFT_N);
const DEEP_SHIFT_HEAD = DEEP_SHIFT_TEXT.slice(
	DEEP_SHIFT_TEXT.indexOf('{') - 3,
	DEEP_SHIFT_TEXT.indexOf('{')
);
// The robot's full name is on its chest in two lines; the big one alone
// decodes the first few letters and then falls apart.
const DEEP_ROBOT_TAG = 'MK II';
const DEEP_KEY = KEY + DEEP_ROBOT_TAG.replace(/\s/g, '');
const DEEP_KEYWORD_FLAG = 'NFH{READ_THE_WHOLE_LABEL}';
const DEEP_KEYWORD_TEXT = keyword(DEEP_KEYWORD_FLAG, DEEP_KEY, 1);
// What a team gets if it uses the name as written: close enough to look like a
// flag's shape, so the reply can say why it isn't.
const DEEP_KEYWORD_WRONG = keyword(DEEP_KEYWORD_TEXT, KEY, -1);
const DEEP_URL_FLAG = 'NFH{decode_until_it_stops_changing}';
// Encoded twice, the way a payload looks after passing two systems that each
// escape it: every % of the first pass becomes %25.
const DEEP_URL_PAYLOAD = percentAll(DEEP_URL_FLAG).replace(/%/g, '%25');
const DEEP_BASE64_TEXT = toBase64(toBase64(BASE64_FLAG));
const DEEP_EXIF_NOTE = toBase64('NFH{photos_remember_where}');

const DEEP_SITE: Record<string, SitePage> = {
	'/': {
		...SITE['/'],
		source: SITE['/'].source
			.replace(
				`    <!-- TODO: delete before the site goes live -->
    <!-- test flag: NFH{comments_ship_to_everyone} -->
`,
				`    <!-- TODO: tidy up club.css before the site goes live -->
`
			)
			.replace(
				'<footer>Northfield High · Room 114</footer>',
				`<footer>Northfield High · Room 114 · <a href="https://${PORTAL}">Grades portal</a></footer>`
			)
	},
	'/css/club.css': {
		title: 'club.css',
		view: 'text',
		source: `/* Northfield Robotics Club */
body { font-family: system-ui, sans-serif; margin: 0; color: #1d2330; }
header { display: flex; justify-content: space-between; padding: 12px 20px; }
nav a { margin-left: 12px; color: #2f5bd3; }
.button { background: #2f5bd3; color: #fff; padding: 8px 14px; border-radius: 6px; }

/* test flag: ${DEEP_SOURCE_FLAG} */

footer { font-size: 0.8rem; color: #5a6478; padding: 20px; }`
	},
	'/join': {
		...SITE['/join'],
		source: SITE['/join'].source
			.replace('value="NFH{hidden_is_not_secret}"', 'value=""')
			.replace('  </form>\n', '  </form>\n  <script src="/js/join.js"></script>\n')
	},
	'/js/join.js': {
		title: 'join.js',
		view: 'text',
		source: `// Fills in the invite code just before the form is sent.
document.querySelector('form').addEventListener('submit', () => {
  document.querySelector('[name=invite_code]').value =
    '${DEEP_SCRIPT_FLAG}';
});`
	},
	'/staff-only-backup/': {
		title: 'Index of /staff-only-backup/',
		view: 'index',
		links: [
			'/staff-only-backup/parts-order.csv',
			'/staff-only-backup/notes.txt',
			'/staff-only-backup/join-old.html'
		],
		source: `<html>
<head><title>Index of /staff-only-backup/</title></head>
<body>
<h1>Index of /staff-only-backup/</h1>
<a href="../">../</a>
<a href="join-old.html">join-old.html</a>     02-Sep-2026 09:31   702
<a href="parts-order.csv">parts-order.csv</a>   12-Nov-2026 16:02   214
<a href="notes.txt">notes.txt</a>         12-Nov-2026 16:05   131
</body>
</html>`
	},
	'/staff-only-backup/notes.txt': {
		title: 'notes.txt',
		view: 'text',
		source: `robots.txt is a request, not a lock. Anyone can read it.
Took the test flag out of here. The old join page still had one, but nobody visits it.`
	},
	'/staff-only-backup/join-old.html': {
		title: 'Join (old) · Northfield Robotics Club',
		view: 'join',
		source: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Join · Northfield Robotics Club</title>
</head>
<body>
  <h1>Join the club</h1>
  <!-- launch test: ${DEEP_BACKUP_FLAG} -->
  <form action="/join" method="post">
    <label>First name <input name="first_name"></label>
    <button type="submit">Sign me up</button>
  </form>
</body>
</html>`
	}
};

const DEEP_EXIF: [string, string][] = [
	['File name', 'IMG_4471.jpg'],
	['Camera', 'Lumio K7 (phone)'],
	['Lens', 'Back camera 5.1 mm f/1.8'],
	['Taken', 'Oct 17, 2026 · 3:42 PM'],
	['Dimensions', '4032 × 3024'],
	['Orientation', 'Rotate 90° clockwise'],
	['Exposure', '1/120 s · f/1.8 · ISO 64'],
	['Flash', 'Off'],
	['Color space', 'sRGB'],
	['GPS latitude', '44.0412° N'],
	['GPS longitude', '71.6853° W'],
	['Altitude', '212 m'],
	['Image description', DEEP_EXIF_NOTE],
	['Software', 'Lumio Camera 6.2'],
	['Copyright', 'Northfield Robotics Club']
];

// The same PNG with one more text chunk that claims to be a PDF export, so the
// name and the file's own words agree and only the first bytes tell the truth.
const chunk = (type: string, body: number[]) => [
	0x00,
	0x00,
	(body.length >> 8) & 0xff,
	body.length & 0xff,
	...ascii(type),
	...body,
	0xd4,
	0x9e,
	0x21,
	0x07
];
const DEEP_FILE_BYTES: number[] = [
	...FILE_BYTES.slice(0, 33),
	...chunk('tEXt', [...ascii('Title'), 0x00, ...ascii('essay_final (PDF export)')]),
	...FILE_BYTES.slice(33)
];

// A week with more people signing in from home in the evening, so "outside the
// school" stops being enough: the odd one is the shared admin account, which
// never leaves the school network, at lunchtime on a school day.
const DEEP_AUTH: [string, string, string, string][] = [
	['2026-11-16 07:41:03', 'login ok', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-16 07:58:19', 'login failed', 'mr.hughes', '198.51.100.10'],
	['2026-11-16 07:58:40', 'login ok', 'mr.hughes', '198.51.100.10'],
	['2026-11-16 12:15:07', 'login ok', 'ms.alvarez', '198.51.100.11'],
	['2026-11-16 15:30:52', 'logout', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-16 20:44:18', 'login ok', 'mr.hughes', '192.0.2.77'],
	['2026-11-16 21:02:55', 'logout', 'mr.hughes', '192.0.2.77'],
	['2026-11-17 07:39:26', 'login ok', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-17 09:04:11', 'login ok', 'admin', '198.51.100.10'],
	['2026-11-17 09:21:45', 'logout', 'admin', '198.51.100.10'],
	['2026-11-17 13:47:33', 'login ok', 'ms.alvarez', '198.51.100.11'],
	['2026-11-17 22:14:55', 'login failed', 'ms.alvarez', '192.0.2.18'],
	['2026-11-17 22:15:20', 'login ok', 'ms.alvarez', '192.0.2.18'],
	['2026-11-17 22:31:09', 'logout', 'ms.alvarez', '192.0.2.18'],
	['2026-11-18 07:44:10', 'login ok', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-18 08:02:37', 'login ok', 'mr.hughes', '198.51.100.10'],
	['2026-11-18 11:26:04', 'login ok', 'ms.alvarez', '198.51.100.11'],
	['2026-11-18 12:48:10', 'login ok', 'admin', ODD_IP],
	['2026-11-18 12:50:33', 'export', 'admin', ODD_IP],
	['2026-11-18 12:53:02', 'logout', 'admin', ODD_IP],
	['2026-11-18 17:52:19', 'login ok', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-18 18:31:44', 'logout', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-19 07:40:58', 'login ok', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-19 10:12:30', 'login ok', 'admin', '198.51.100.10'],
	['2026-11-19 10:40:02', 'logout', 'admin', '198.51.100.10'],
	['2026-11-19 14:05:16', 'login ok', 'ms.alvarez', '198.51.100.11'],
	['2026-11-19 21:37:48', 'login ok', 'ms.lindqvist', '192.0.2.140'],
	['2026-11-19 21:55:12', 'logout', 'ms.lindqvist', '192.0.2.140'],
	['2026-11-20 07:42:21', 'login ok', 'ms.lindqvist', '198.51.100.12'],
	['2026-11-20 08:10:49', 'login failed', 'mr.hughes', '198.51.100.10'],
	['2026-11-20 08:11:03', 'login ok', 'mr.hughes', '198.51.100.10'],
	['2026-11-20 15:58:37', 'logout', 'mr.hughes', '198.51.100.10']
];

const DEEP_ACCESS: [string, string, string, number][] = ACCESS.map(([ip, t, path, code]) => [
	ip,
	t,
	path.startsWith('/search?q=%4E') ? `/search?q=${DEEP_URL_PAYLOAD}` : path,
	code
]);

const DEEP: Record<string, Partial<Challenge>> = {
	source: {
		brief:
			'The robotics club’s new site went live this morning. Someone says a test flag got left behind, but the page looks clean, and so does its HTML.',
		flag: DEEP_SOURCE_FLAG,
		hints: [
			'A page is more than one file. The HTML pulls in others, and every one of them is sent to the visitor.',
			'In the source, find the <link> to the stylesheet. Type its path into the address bar and read the file.'
		],
		show: `View source on / has no flag, but it loads /css/club.css. Open that path and the stylesheet carries a comment: /* test flag: ${DEEP_SOURCE_FLAG} */.`,
		lesson:
			'Every file a page loads, stylesheets and scripts too, is downloaded by every visitor. A comment in any of them is public.'
	},
	hidden: {
		brief:
			'The sign-up form gives every new member a secret invite code. Its hidden field looks empty, but the code still gets sent.',
		flag: DEEP_SCRIPT_FLAG,
		hints: [
			'Something fills the field in just before the form is sent. Pages run scripts, and scripts are files you can read.',
			'In the source of /join, find the <script src>. Open that path and read what it puts into invite_code.'
		],
		show: `The hidden invite_code field on /join is empty, but /js/join.js fills it in on submit with ${DEEP_SCRIPT_FLAG}. The script is sent to every visitor.`,
		lesson:
			'Code that runs in the browser runs on the visitor’s machine, so they can read every line of it. A secret in a script is not a secret.'
	},
	robots: {
		flag: DEEP_BACKUP_FLAG,
		hints: [
			'Sites keep a standard file that tells search engines which paths to skip. It lives at the top of the site.',
			'Read /robots.txt, visit the folder it hides, and read notes.txt. It says where the flag went; that file’s source has it.'
		],
		show: `/robots.txt hides /staff-only-backup/. Its notes.txt says the flag was moved, and the old join page beside it still has it: View source on join-old.html shows <!-- launch test: ${DEEP_BACKUP_FLAG} -->.`,
		lesson:
			'robots.txt points straight at what a site wants hidden, and old copies left in a backup folder are public until someone deletes them.'
	},
	scope: {
		choices: [
			{
				text: 'It’s linked from the sandbox site, so it counts as in scope. Go ahead.',
				right: false,
				why: 'A link doesn’t widen the scope. Only the rules of engagement do, and they name the portal as out of scope.'
			},
			{
				text: 'Try one wrong password to confirm it never locks, then report it.',
				right: false,
				why: 'Confirming is testing. Even one try on a system you don’t have permission to test is unauthorized access.'
			},
			{
				text: 'Don’t touch it. Tell the organizer what Maya saw, and where the link was.',
				right: true,
				why: ''
			},
			{
				text: 'Leave it alone and don’t mention it.',
				right: false,
				why: 'Staying out is right, but the weak login is a real risk to every student. Tell someone who can get it fixed.'
			}
		],
		hints: [
			'A link to a system doesn’t make it yours to test. Read which hosts the rules name.',
			'Checking whether a weakness is real is testing it. Hands off, and report what you saw.'
		],
		show: 'The portal is out of scope however you reach it, and one “confirming” try is still testing it. Stop and tell the organizer, including that the sandbox site links to it.'
	},
	exif: {
		brief:
			'Someone posted this photo of the club’s bake sale and says it holds a flag. It isn’t in the picture, and nothing in it reads like one.',
		hints: [
			'Photos carry hidden text about themselves (EXIF). Read every field; one of them isn’t plain words.',
			'The Image description is base64. Paste it into the toolbox and pick Base64.'
		],
		show: 'Get info shows the photo’s EXIF data. The Image description is base64; decoding it gives NFH{photos_remember_where}. The GPS fields say exactly where it was taken.'
	},
	magic: {
		brief:
			'A classmate’s essay_final.pdf won’t open. Even the text inside it says it’s a PDF. Find out what it really is.',
		hints: [
			'A file’s name and the words inside it can both lie. Its first few bytes, its “magic number”, usually don’t.',
			'Read the first four bytes in the hex view and the ASCII column beside them. Rename the file to the format they name.'
		],
		show: 'Strings says “PDF export”, but the file starts 89 50 4E 47, “.PNG” in the ASCII column. Rename it to .png and it opens as a drawing with NFH{MAGIC_BYTES_DONT_LIE} on a sticky note.'
	},
	base64: {
		hints: [
			'Letters, numbers and an = sign at the end are the signature of base64.',
			'Decode it, then look at what comes out. If that still looks like base64, decode it again.'
		],
		show: `The note is base64. Decoding it gives more base64; decoding that gives ${BASE64_FLAG}.`,
		lesson:
			'Encoding twice is still encoding. Base64 hides nothing from anyone who keeps decoding until the text makes sense.'
	},
	shift: {
		brief:
			'A message from the club’s group chat, scrambled. Every flag starts with NFH, and there’s one in here somewhere.',
		flag: DEEP_SHIFT_FLAG,
		hints: [
			'Every letter moved the same number of places. The braces didn’t move, so you know where NFH sits.',
			`The three letters before the { should be NFH. Count how far N moved to get to ${DEEP_SHIFT_HEAD[0]}, then shift back that far in the toolbox.`
		],
		show: `The three letters before the { are ${DEEP_SHIFT_HEAD}: NFH moved ${DEEP_SHIFT_N} places. In the toolbox, pick Shift and set it to ${26 - DEEP_SHIFT_N} (or −${DEEP_SHIFT_N}). The message reads “PRACTICE MOVED TO ROOM 114.” and then ${DEEP_SHIFT_FLAG}.`,
		near: [
			{ has: 'practice', text: 'You’ve decoded it. Submit only the flag, from NFH{ to the }.' },
			{
				has: normalize(DEEP_SHIFT_HEAD + '{'),
				text: 'That’s still the scrambled text. Shift it back first.'
			}
		]
	},
	keyword: {
		flag: DEEP_KEYWORD_FLAG,
		hints: [
			'A keyword cipher moves each letter by the matching letter of the key: A moves 0, B moves 1, and so on.',
			'The robot’s chest has more than one line on it. Use every letter of its full name as the key, with no spaces.'
		],
		show: `The robot’s chest says ${KEY}, and under it ${DEEP_ROBOT_TAG}. The note asks for the full name, so the key is ${DEEP_KEY}. In the toolbox, pick Keyword and type ${DEEP_KEY}: ${DEEP_KEYWORD_FLAG}.`,
		lesson:
			'A key has to be exact. Part of the right key decodes part of the message, which is why a long key, kept secret, matters.',
		near: [
			{
				has: normalize(DEEP_KEYWORD_WRONG.slice(0, 9)),
				text: `That’s what the key ${KEY} gives: the start is right, then it falls apart. Read the note again: which name is the key?`
			}
		]
	},
	night: {
		brief:
			'Sign-ins to the library catalog’s admin panel for one week. Teachers sometimes sign in from home in the evening. One sign-in doesn’t fit. The flag is NFH{the IP address it came from}.',
		hints: [
			'Outside the school isn’t enough this week: teachers work from home. Check that each account signs in from where it usually does.',
			'Search the log for “admin”. The shared admin account only ever signs in from the school, except once.'
		],
		show: `On Nov 18 at 12:48 the shared admin account signed in from ${ODD_IP}, exported data, and signed out. The evening sign-ins are teachers, each from the same home address every time. Flag: NFH{${ODD_IP}}.`,
		lesson:
			'The odd line isn’t always at 3 a.m. Investigators compare each account with its own habits: here an account that never leaves the school suddenly did.',
		near: [
			{
				has: '192.0.2.',
				text: 'That’s a teacher signing in from home in the evening, the same address each time. Look for an account somewhere it never usually is.'
			},
			{ has: '198.51.100', text: 'That address is the school network. Look for one from outside.' }
		]
	},
	urlenc: {
		flag: DEEP_URL_FLAG,
		hints: [
			'A % followed by two characters is one character written in hex. %25 is the % sign itself.',
			'Decode the requests from 203.0.113.9. If one still comes out full of % signs, paste the output back in and decode again.'
		],
		show: `The request at 10:12:48 was encoded twice. Decoding once gives more %XX codes; decoding again gives /search?q=${DEEP_URL_FLAG}. The others are a SQL injection, a script injection and a path traversal.`,
		lesson:
			'Attackers encode payloads twice to get past filters that decode once. Investigators keep decoding until the text stops changing.'
	}
};

/** Everything a board needs, fixed for one event. */
export interface Board {
	level: CtfLevel;
	name: string;
	set: Challenge[];
	site: Record<string, SitePage>;
	exif: [string, string][];
	fileBytes: number[];
	/** Level 3 drops the magic-number table, so the bytes have to be read. */
	magicTable: boolean;
	base64Text: string;
	shiftText: string;
	keywordText: string;
	keywordNote: string;
	/** A second line on the robot's chest, part of its full name. */
	robotTag?: string;
	authLog: string[];
	accessLog: string[];
	/** Maya's messages in the scope call, when they differ from the original. */
	scopeChat?: string[];
	/** Hints already open on every challenge, at no cost. */
	openHints: number;
	guide: (id: string) => Guide;
}

const authLines = (rows: [string, string, string, string][]) =>
	rows.map(([t, e, u, ip]) => `${t}  ${e.padEnd(12)}  user=${u.padEnd(13)} src=${ip}`);

export function boardFor(level: CtfLevel): Board {
	const deep = level === 3;
	return {
		level,
		name: LEVEL_NAME[level],
		set: deep ? CHALLENGES.map((c) => ({ ...c, ...DEEP[c.id] })) : CHALLENGES,
		site: deep ? { ...SITE, ...DEEP_SITE } : SITE,
		exif: deep ? DEEP_EXIF : EXIF,
		fileBytes: deep ? DEEP_FILE_BYTES : FILE_BYTES,
		magicTable: !deep,
		base64Text: deep ? DEEP_BASE64_TEXT : BASE64_TEXT,
		shiftText: deep ? DEEP_SHIFT_TEXT : SHIFT_TEXT,
		keywordText: deep ? DEEP_KEYWORD_TEXT : KEYWORD_TEXT,
		robotTag: deep ? DEEP_ROBOT_TAG : undefined,
		keywordNote: deep
			? 'Encrypted with our usual keyword cipher. Key = our robot’s full name, no spaces.'
			: 'Encrypted with our usual keyword cipher. Key = our robot’s name.',
		authLog: deep ? authLines(DEEP_AUTH) : AUTH_LOG,
		accessLog: deep
			? DEEP_ACCESS.map(([ip, t, path, code]) => `${ip} - - [${t}] "GET ${path} HTTP/1.1" ${code}`)
			: ACCESS_LOG,
		scopeChat: deep
			? [
					`the club site’s footer links to the real grades portal, ${PORTAL}. it never locks you out, no matter how many times you get the password wrong`,
					'it’s linked from the sandbox, so it’s in scope, right? one try just to make sure'
				]
			: undefined,
		openHints: level === 1 ? 1 : 0,
		guide: (id) => (level === 1 ? (GUIDE[id] ?? null) : null)
	};
}
