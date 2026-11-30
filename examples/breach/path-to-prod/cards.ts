// Card art, built the way BREACH builds its card faces (cards/card-scene.ts):
// the player's own character standing in front of a piece of the board (the
// laptop, the assembly line, the lighthouse, the mailbox…) painted in the
// card's hue, on a patch of ground seeded off the card. Same camera, same
// backdrop spacing, so a Path to Prod card sits in a hand of BREACH cards.
import { ALL_PIECES, type IconName, type Piece, type Pose, type SceneSpec } from 'showcase';
import { cardPiece, shipPiece } from './landmarks.js';
import type { FigureLook } from '../insider/figures.js';

/** Whose character stands in the art. */
type Who = FigureLook | null;
import {
	BOARDS,
	CAREERS,
	CONTROLS,
	CONTROL_COST,
	TRUST_ALL,
	TRUST_HALF,
	TRUST_RULE,
	EVENTS,
	KIND,
	MINI_GAMES,
	SALARY,
	SIDE,
	SIMULATIONS,
	THREATS,
	VENDORS,
	type BoardId,
	type CareerId,
	type ControlId,
	type EventId,
	type MiniGameId,
	type ThreatId,
	type VendorId,
	levelOf,
	xpNeeded
} from './game.js';

/** Weight on one leg, arms almost still: BREACH's `watch`. */
const WATCH: Pose = { legL: -0.06, legR: 0.09, armL: 0.06, armR: -0.04, bob: 0 };
const BACKDROP = { tint: 0.42, size: 1.6, e: 1.9, n: 3.4, face: 0.42 };
const CAMERA = { pitch: 0.26, look: { e: 0.15, n: 1.4, h: 1.5, width: 4.3 } };

const seedOf = (key: string): number => {
	let h = 2166136261;
	for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
	return h >>> 0;
};

// A board piece, scaled to sit in a card where a BREACH building would:
// as wide as one, or as tall, whichever it reaches first.
const REF = extent(ALL_PIECES.keep);
const pieces = new Map<string, Piece>();
function extent(p: Piece) {
	const vs = p.flatMap((s) => s.verts);
	const w = Math.max(Math.max(...vs.map((v) => v.e)) - Math.min(...vs.map((v) => v.e)), Math.max(...vs.map((v) => v.n)) - Math.min(...vs.map((v) => v.n)));
	return { w, h: Math.max(...vs.map((v) => v.h)) - Math.min(...vs.map((v) => v.h)) };
}
function boardPiece(id: string): Piece {
	const had = pieces.get(id);
	if (had) return had;
	const raw = id === 'ship' ? shipPiece() : cardPiece(id);
	if (!raw) return ALL_PIECES[id] ?? ALL_PIECES.hut;
	const x = extent(raw);
	const k = Math.min(REF.w / Math.max(x.w, 1e-6), (REF.h * 1.25) / Math.max(x.h, 1e-6));
	const out = raw.map((s) => ({ ...s, verts: s.verts.map((v) => ({ e: v.e * k, n: v.n * k, h: v.h * k })) }));
	pieces.set(id, out);
	return out;
}

export function scene(key: string, piece: string, hue: string, look: Who): SceneSpec {
	return {
		actors: look
			? [{ who: look.skin, worn: look.art.worn, trim: look.art.trim, pose: WATCH, e: -0.75, n: -0.3, face: -0.5 }]
			: [],
		ground: { color: hue, tint: 0.2, seed: seedOf(key) },
		props: [{ piece: boardPiece(piece), color: hue, ...BACKDROP }],
		pitch: CAMERA.pitch,
		look: CAMERA.look
	};
}

export interface Stat {
	value: string;
	unit: string;
	tone?: string;
	hint?: string;
}

/** Everything a face prints. */
export interface Face {
	key: string;
	hue: string;
	name: string;
	/** The byline: left part in the owner's colour, right part in chrome. */
	who?: { text: string; color: string };
	kind: string;
	gem?: string;
	gemHint?: string;
	corner?: IconName;
	stats: Stat[];
	/** Each value above its unit: for words like Medium, too long to sit beside one. */
	stack?: boolean;
	scene: SceneSpec;
}


// Each card's piece of the board (landmarks.ts): a vendor is what it does,
// a threat is where it strikes, a control is what it guards.
const VENDOR_PIECE: Record<VendorId, string> = {
	keyhaven: 'st-campus',
	ledgerline: 'vn-store',
	tidepool: 'pl-line',
	cinder: 'ai-tower',
	tinyparse: 'pl-board',
	parcelpost: 'ws-mailbox',
	northgate: 'st-helpdesk'
};
const THREAT_PIECE: Record<ThreatId, string> = {
	'maintainer-phish': 'ws-mailbox',
	'tag-rewrite': 'pl-line',
	typosquat: 'ws-chute',
	slopsquat: 'ai-lot',
	'dep-confusion': 'pl-rack',
	'vendor-down': 'pr-bridge'
};
const CONTROL_PIECE: Record<ControlId, string> = {
	lockfile: 'ws-chute',
	'release-age': 'pl-rack',
	pinned: 'pl-press',
	mfa: 'st-campus',
	dmarc: 'ws-mailbox',
	'ext-allow': 'ws-pegboard',
	questionnaire: 'vn-office',
	monitoring: 'vn-lighthouse',
	rotation: 'pr-clock',
	registry: 'vn-crane'
};
/** Each board's hero. */
export const BOARD_PIECE: Record<BoardId, string> = {
	workstation: 'ws-laptop',
	pipeline: 'pl-line',
	vendors: 'vn-lighthouse',
	production: 'pr-skyline',
	ai: 'ai-tower'
};
/** Each challenge at the piece it's played beside. */
const GAME_PIECE: Record<MiniGameId, string> = {
	'should-install': 'ws-chute',
	'extension-check': 'ws-pegboard',
	'phish-or-legit': 'ws-mailbox',
	'pipeline-plumber': 'pl-pipes',
	'dependency-tower': 'pl-rack',
	'risk-register': 'vn-office',
	'vendor-check': 'vn-lighthouse',
	'contract-clause': 'vn-store',
	'vendor-down': 'pr-bridge',
	'ai-should-install': 'ai-tower',
	'ai-vendor-check': 'ai-antenna-0',
	'commit-check': 'ws-laptop',
	'least-privilege': 'st-campus'
};
/** The spaces' own cards. */
export const SPACE_PIECE = {
	release: 'ex-rocket',
	moment: 'pl-board',
	audit: 'vn-office',
	renewal: 'ship',
	duel: 'pr-substation',
	exit: 'ex-house',
	event: 'pr-clock'
} as const;

const TEAL = '#5eead4';

/** `seen`: the stats this seat's view let through; an absent one shows as ?. */
export function vendorFace(id: VendorId, look: Who, seen: { criticality?: string; posture?: string; signal?: string }, price: number): Face {
	const v = VENDORS[id];
	const tone = (x: string) => (['High', 'Weak', 'Alert'].includes(x) ? '#FB7185' : ['Low', 'Strong', 'Quiet'].includes(x) ? '#34D399' : '#FBBF24');
	const stat = (value: string | undefined, unit: string): Stat => (value ? { value, unit, tone: tone(value), hint: value } : { value: '?', unit, tone: 'var(--fg-dim)' });
	return {
		key: `vendor-${id}`,
		hue: KIND.vendor.color,
		name: v.name,
		kind: v.category,
		gem: String(price),
		gemHint: `${price} Chips to sign`,
		stats: [stat(seen.criticality, 'crit'), stat(seen.posture, 'post'), stat(seen.signal, 'sig')],
		stack: true,
		scene: scene(`vendor-${id}`, VENDOR_PIECE[id], KIND.vendor.color, look)
	};
}

export function threatFace(id: ThreatId, look: Who, loss?: number): Face {
	const t = THREATS[id];
	return {
		key: `threat-${id}`,
		hue: KIND.threat.color,
		name: t.name,
		kind: 'threat',
		gem: String(t.loss),
		gemHint: `Recovery costs ${t.loss} Chips, more with Tech Debt`,
		corner: 'alert-triangle',
		stats: [
			{ value: `−${loss ?? t.loss}`, unit: 'chips', tone: '#FB7185' },
			{ value: String(t.stops.length + (t.halves?.length ?? 0)), unit: 'counters', tone: TEAL, hint: [...t.stops, ...(t.halves ?? [])].map((c) => CONTROLS[c].name).join(', ') }
		],
		scene: scene(`threat-${id}`, THREAT_PIECE[id], KIND.threat.color, null)
	};
}

export function controlFace(id: ControlId, look: Who): Face {
	const c = CONTROLS[id];
	return {
		key: `control-${id}`,
		hue: TEAL,
		name: c.name,
		kind: 'control',
		gem: String(CONTROL_COST),
		gemHint: `${CONTROL_COST} Chips to adopt`,
		corner: 'shield',
		stats: [{ value: '1', unit: 'layer', tone: TEAL, hint: c.does }],
		scene: scene(`control-${id}`, CONTROL_PIECE[id], TEAL, look)
	};
}

/** Each career at the piece of the board it works at. */
const CAREER_PIECE: Record<CareerId, string> = {
	developer: 'ws-laptop',
	platform: 'pl-line',
	appsec: 'pl-press',
	researcher: 'vn-lighthouse',
	maintainer: 'pl-board',
	tprm: 'vn-office',
	procurement: 'vn-store',
	responder: 'pr-tent',
	architect: 'ws-tower',
	ciso: 'pr-skyline'
};

/** The art for a career: the player in front of that career's building. */
export const careerScene = (id: CareerId, look: Who) => scene(`career-${id}`, CAREER_PIECE[id], SIDE[CAREERS[id].side].tone, look);

export function careerFace(id: CareerId, look: Who): Face {
	const c = CAREERS[id];
	const side = SIDE[c.side];
	return {
		key: `career-${id}`,
		hue: side.tone,
		name: c.name,
		who: { text: side.label, color: side.tone },
		kind: c.adjacent ? 'cyber-adjacent' : 'career',
		gem: String(SALARY[c.pay]),
		gemHint: `Salary ${SALARY[c.pay]} on Release Day`,
		stats: [
			{ value: c.pay === 'Mid-high' ? 'MID+' : c.pay.toUpperCase(), unit: 'pay', tone: side.tone },
			{ value: `L${levelOf(id)}`, unit: 'level', tone: '#e6eef1', hint: `Level ${levelOf(id)} of 5` },
			...(xpNeeded(id) ? [{ value: String(xpNeeded(id)), unit: 'exp', tone: '#FBBF24', hint: `Needs ${xpNeeded(id)} Experience` }] : [])
		],
		scene: scene(`career-${id}`, CAREER_PIECE[id], side.tone, look)
	};
}

export function scenarioFace(game: MiniGameId, board: BoardId | null, look: Who): Face {
	const g = MINI_GAMES[game];
	const b = board ?? (game.startsWith('ai-') ? 'ai' : 'workstation');
	const hue = KIND.scenario.color;
	const register = game === 'risk-register';
	const sim = SIMULATIONS.includes(game);
	return {
		key: `scenario-${game}`,
		hue,
		name: g.name,
		kind: g.coop ? 'co-op' : 'mini-game',
		corner: sim ? 'play' : undefined,
		stats: [
			register
				? { value: '★', unit: 'win', tone: '#34D399', hint: g.win! }
				: g.coop
					? { value: '+1', unit: 'Trust each', tone: '#34D399', hint: g.win! }
					: { value: `+${TRUST_ALL}`, unit: 'Trust', tone: '#34D399', hint: TRUST_RULE },
			register
				? { value: '+1', unit: 'Debt if skipped', tone: '#FB7185', hint: g.lose! }
				: g.coop
					? { value: '−1', unit: 'Chip if wrong', tone: '#FB7185', hint: g.lose! }
					: g.lose
						? { value: '+1', unit: 'Debt if lost', tone: '#FB7185', hint: g.lose }
						: // One question is all or nothing: no half.
							sim
							? { value: `+${TRUST_HALF}`, unit: 'if half right', tone: '#34D399', hint: TRUST_RULE }
							: null
		].filter((s) => s !== null),
		scene: scene(`scenario-${game}`, GAME_PIECE[game] ?? BOARD_PIECE[b], hue, look)
	};
}

/** A plain event card: Release Day, a stop, a moment, the Exit. */
export function eventFace(key: string, name: string, kind: string, piece: string, hue: string, look: Who, stats: Stat[], gem?: string): Face {
	return { key, hue, name, kind, gem, stats, scene: scene(key, piece, hue, look) };
}

/** An event tile's card: its title, and what it changes. */
export function eventCard(id: EventId, look: Who): Face {
	const e = EVENTS[id];
	const stats = [
		e.budget ? { value: `${e.budget > 0 ? '+' : '−'}${Math.abs(e.budget)}`, unit: 'chips', tone: e.budget > 0 ? '#F5C451' : '#FB7185' } : null,
		e.trust ? { value: `+${e.trust}`, unit: 'trust', tone: '#F5C451' } : null,
		e.xp ? { value: `+${e.xp}`, unit: 'exp', tone: '#60a5fa' } : null,
		e.debt ? { value: `+${e.debt}`, unit: 'debt', tone: '#FB7185' } : null
	].filter((x) => x !== null);
	return eventFace(`event-${e.id}`, e.title, 'event', SPACE_PIECE.event, KIND.event.color, look, stats.slice(0, 3));
}
