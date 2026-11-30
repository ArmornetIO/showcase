// Path to Prod's printed rulebook, as the page draws it: names, numbers and
// the board, read from prod.gen.ts (generated from the engine's
// pathtoprod.yaml) and shaped the way the components look things up. No rule
// is decided here. What a spin, a threat or a mini-game DOES is the engine's
// (engine/breach/pathtoprod); a vendor's hidden stats and every question's
// answer never reach this file.
import type { IconName } from 'showcase';
import { PROD_DATA } from './prod.gen.js';

type D = typeof PROD_DATA;
type Row<K extends keyof D> = D[K] extends readonly (infer R)[] ? R : never;
const byId = <T extends { id: string }>(rows: readonly T[]) => Object.fromEntries(rows.map((r) => [r.id, r])) as Record<T['id'], T>;
const ids = <T extends { id: string }>(rows: readonly T[]) => rows.map((r) => r.id) as T['id'][];
const C = PROD_DATA.constants;

// ── Boards ──────────────────────────────────────────────────────────────────

export type BoardId = Row<'boards'>['id'];
export type Board = Row<'boards'>;
export const BOARDS = byId(PROD_DATA.boards);
export const BOARD_ORDER = ids(PROD_DATA.boards);

// ── Spaces ──────────────────────────────────────────────────────────────────

export type SpaceKind = Row<'kinds'>['id'];
export type StopKind = Row<'stops'>['id'];
export type MiniGameId = Row<'minigames'>['id'];
export type EventId = Row<'events'>['id'];
export type ForkId = Row<'forks'>['id'];

export interface Space {
	id: string;
	board: BoardId | 'start' | 'exit';
	kind: SpaceKind;
	stop?: StopKind;
	game?: MiniGameId;
	event?: EventId;
	/** A crossroads tile: which choice is made here. */
	fork?: ForkId;
	/** On a route that a crossroads opened: which one. */
	lane?: { fork: ForkId; key: string };
	/** Where it stands on the map, in metres: x east, z south. */
	x: number;
	z: number;
	/** Which way the path runs through it, for turning the tile. */
	yaw: number;
}

type Chip = { label: string; icon: IconName; color: string; gist: string; does: string };
export const KIND = Object.fromEntries(PROD_DATA.kinds.map((k) => [k.id, k])) as unknown as Record<SpaceKind, Chip>;
export const STOP = Object.fromEntries(PROD_DATA.stops.map((k) => [k.id, k])) as unknown as Record<StopKind, { label: string; icon: IconName; does: string }>;

export interface GameEvent {
	id: EventId;
	title: string;
	text: string;
	budget?: number;
	trust?: number;
	debt?: number;
	xp?: number;
}
export const EVENTS = byId(PROD_DATA.events) as unknown as Record<EventId, GameEvent>;

// ── Red vs Blue ──────────────────────────────────────────────────────────────

export type AttackId = D['duel']['attacks'][number]['id'];
export type DefenseId = D['duel']['defenses'][number]['id'];
export type Clash = 'red' | 'blue' | 'standoff';
export interface PlayCard<Id> {
	id: Id;
	name: string;
	icon: IconName;
	/** What the card is, in one line. */
	line: string;
}
export const ATTACKS = byId(PROD_DATA.duel.attacks) as unknown as Record<AttackId, PlayCard<AttackId>>;
export const DEFENSES = byId(PROD_DATA.duel.defenses) as unknown as Record<DefenseId, PlayCard<DefenseId>>;
export const ATTACK_ORDER = ids(PROD_DATA.duel.attacks);
export const DEFENSE_ORDER = ids(PROD_DATA.duel.defenses);
/** A defender who has adopted the matching control turns a stand-off into a block. */
export const BACKED_BY = Object.fromEntries(PROD_DATA.duel.defenses.map((d) => [d.id, d.backedBy])) as unknown as Record<DefenseId, ControlId[]>;
/** How every attack meets every defense, and why. */
export const CLASH = {} as Record<AttackId, Record<DefenseId, { result: Clash; why: string }>>;
for (const c of PROD_DATA.duel.clash) (CLASH[c.attack] ??= {} as Record<DefenseId, { result: Clash; why: string }>)[c.defense] = { result: c.result, why: c.why };
/** Stand-offs thrown before the duel is called a draw. */
export const MAX_THROWS = C.maxThrows;

// ── The map ──────────────────────────────────────────────────────────────────

export interface Lane {
	key: string;
	label: string;
	gist: string;
	upside: string;
	downside: string;
	/** The route's first space. */
	first: string;
	/** Every space on it, in order. */
	spaces: string[];
}
export interface Fork {
	id: ForkId;
	/** Where the choice is made. */
	at: string;
	title: string;
	prompt: string;
	lanes: Lane[];
}
export const FORKS = byId(PROD_DATA.forks) as unknown as Record<ForkId, Fork>;

export const PITCH = C.pitch;

/** A board's own frame: where its first tile sits and the way its path runs. */
export interface Frame {
	x: number;
	z: number;
	yaw: number;
}
export const FRAMES = Object.fromEntries(PROD_DATA.boards.map((b) => [b.id, b.frame])) as Record<BoardId, Frame>;
/** A point in a board's frame (u along its path, v toward its loop), on the map. */
export function toWorld(f: Frame, u: number, v: number): { x: number; z: number } {
	const c = Math.cos(f.yaw),
		s = Math.sin(f.yaw);
	return { x: f.x + u * c + v * s, z: f.z - u * s + v * c };
}

export const SPACES = PROD_DATA.spaces as unknown as Space[];
/** Every link in the path, from one space to the next. */
export const EDGES = PROD_DATA.edges as unknown as [string, string][];
const NEXT: Record<string, string[]> = {};
for (const [a, b] of EDGES) (NEXT[a] ??= []).push(b);
const BY_ID = new Map(SPACES.map((s) => [s.id, s]));
export const START: Space = BY_ID.get('start')!;
export const EXIT: Space = BY_ID.get('exit')!;
export const spaceById = (id: string): Space => BY_ID.get(id) ?? START;
/** Where you can go from here. */
export const exitsOf = (id: string): string[] => NEXT[id] ?? [];
export const boardSpaces = (b: BoardId) => SPACES.filter((s) => s.board === b);

/** A raised platform: x0..x1 east, z0..z1 south, in metres. */
export interface Island {
	board: BoardId | 'start' | 'exit';
	x0: number;
	x1: number;
	z0: number;
	z1: number;
}
export const ISLANDS = PROD_DATA.islands as unknown as Island[];

/** The glass board: a square round every board's zone, with a margin. */
export function boardSquare(): { x0: number; x1: number; z0: number; z1: number } {
	const x0 = Math.min(...ISLANDS.map((i) => i.x0)),
		x1 = Math.max(...ISLANDS.map((i) => i.x1));
	const z0 = Math.min(...ISLANDS.map((i) => i.z0)),
		z1 = Math.max(...ISLANDS.map((i) => i.z1));
	const half = Math.max(x1 - x0, z1 - z0) / 2 + 2.6;
	const cx = (x0 + x1) / 2,
		cz = (z0 + z1) / 2;
	return { x0: cx - half, x1: cx + half, z0: cz - half, z1: cz + half };
}

export function spaceLabel(s: Space): string {
	if (s.kind === 'stop' && s.stop) return STOP[s.stop].label;
	if (s.kind === 'scenario' && s.game) return MINI_GAMES[s.game].name;
	if (s.kind === 'event' && s.event) return EVENTS[s.event].title;
	return KIND[s.kind].label;
}

// ── Map themes ──────────────────────────────────────────────────────────────
// A skin: the board is the same, the dressing changes. The page's own.

export type Theme = 'standard' | 'halloween' | 'winter' | 'space';

export const THEMES: Record<Theme, { label: string; gist: string; icon: IconName; swatch: [string, string, string] }> = {
	standard: { label: 'Armornet', gist: 'Dark glass, lit edges', icon: 'shield', swatch: ['#04070b', '#5eead4', '#F5C451'] },
	halloween: { label: 'Halloween', gist: 'Pumpkins, candles, gravestones', icon: 'flame', swatch: ['#08040d', '#FB923C', '#A78BFA'] },
	winter: { label: 'Winter Wonderland', gist: 'Snowmen, sleds, snowfall', icon: 'snowflake', swatch: ['#0a1a2c', '#e0f2fe', '#67e8f9'] },
	space: { label: 'Space', gist: 'A moon, astronauts, aliens, UFOs', icon: 'star', swatch: ['#03040b', '#cbd5e1', '#bef264'] }
};
export const THEME_ORDER: Theme[] = ['standard', 'halloween', 'winter', 'space'];

// ── Careers ─────────────────────────────────────────────────────────────────

export type Side = Row<'sides'>['id'];
export type Pay = keyof D['constants']['salary'];
export type CareerId = Row<'careers'>['id'];
export interface Career {
	id: CareerId;
	name: string;
	side: Side;
	adjacent?: boolean;
	pay: Pay;
	ability: string;
	strongest: MiniGameId[];
}
export const SALARY = C.salary as Record<Pay, number>;
export const JUNIOR_SALARY = C.juniorSalary;
export const CAREERS = byId(PROD_DATA.careers) as unknown as Record<CareerId, Career>;
export const CAREER_ORDER = ids(PROD_DATA.careers);
export const LEVEL = C.level as Record<Pay, number>;
/** Experience each level asks for, by level (index 0 unused). */
export const LEVEL_XP = C.levelXp as readonly number[];
/** The highest level a first career can be. */
export const ENTRY_LEVEL = C.entryLevel;
export const levelOf = (id: CareerId): number => LEVEL[CAREERS[id].pay];
/** Experience this career needs at a Promotion Review. */
export const xpNeeded = (id: CareerId, certified = false): number => {
	const n = LEVEL_XP[levelOf(id)];
	return n && certified ? n - 1 : n;
};
/** The careers one level below on the same side: where this one is promoted from. */
export const promotedFrom = (id: CareerId): CareerId[] =>
	CAREER_ORDER.filter((o) => CAREERS[o].side === CAREERS[id].side && levelOf(o) === levelOf(id) - 1);
/** The careers one level above on the same side: where this one leads. */
export const promotesTo = (id: CareerId): CareerId[] =>
	CAREER_ORDER.filter((o) => CAREERS[o].side === CAREERS[id].side && levelOf(o) === levelOf(id) + 1);
export const SIDE = Object.fromEntries(PROD_DATA.sides.map((s) => [s.id, s])) as unknown as Record<Side, { label: string; tone: string; who: string }>;
export type JuniorId = Row<'juniors'>['id'];
export const JUNIOR = Object.fromEntries(PROD_DATA.juniors.map((j) => [j.id, j])) as unknown as Record<JuniorId, { name: string; grows: CareerId[] }>;
export type Track = 'cert' | 'entry';

// ── Controls ────────────────────────────────────────────────────────────────

export type ControlId = Row<'controls'>['id'];
export interface Control {
	id: ControlId;
	name: string;
	sub?: string;
	icon: IconName;
	does: string;
	doesNot: string;
	/** Every way it pays off, for the shop. */
	payoffs: string[];
}
export const CONTROL_COST = C.controlCost;
export const BLOCK_TRUST = C.blockTrust;
export const CONTROLS = byId(PROD_DATA.controls) as unknown as Record<ControlId, Control>;
export const CONTROL_ORDER = ids(PROD_DATA.controls);
export const CONTROL_EDGE = PROD_DATA.controlEdge as unknown as Partial<Record<MiniGameId, ControlId[]>>;
/** Every way a control pays off, for the shop: what it is worth buying for. */
export const controlPayoffs = (id: ControlId): string[] => CONTROLS[id].payoffs;

// ── Vendors ─────────────────────────────────────────────────────────────────
// The printed card only. Criticality, posture and signal stay hidden in the
// rules: a seat sees them in its view once a control or a career reveals them.

export type Level = 'Low' | 'Medium' | 'High';
export type VendorId = Row<'vendors'>['id'];
export interface Vendor {
	id: VendorId;
	name: string;
	category: string;
	cost: number;
	ability: string;
	ai?: boolean;
}
export const VENDORS = byId(PROD_DATA.vendors) as unknown as Record<VendorId, Vendor>;
export const VENDOR_ORDER = ids(PROD_DATA.vendors);

// ── Threats ─────────────────────────────────────────────────────────────────

export type ThreatId = Row<'threats'>['id'];
export interface Threat {
	id: ThreatId;
	name: string;
	pattern: string;
	exposed: string;
	stops: ControlId[];
	halves?: ControlId[];
	loss: number;
	recovery: string;
	source: { label: string; url?: string };
}
export const THREATS = byId(PROD_DATA.threats) as unknown as Record<ThreatId, Threat>;
export const THREAT_ORDER = ids(PROD_DATA.threats);

// ── Mini-games ──────────────────────────────────────────────────────────────

export interface MiniGame {
	id: MiniGameId;
	name: string;
	how: string;
	win?: string;
	lose?: string;
	grounded: string;
	built?: boolean;
	coop?: boolean;
}
export const MINI_GAMES = byId(PROD_DATA.minigames) as unknown as Record<MiniGameId, MiniGame>;
export const TRUST_ALL = C.trustAll;
export const TRUST_HALF = C.trustHalf;
/** The Trust a challenge pays, for the line a screen prints before the engine
 *  pays it: all right TRUST_ALL, at least half TRUST_HALF. */
export function trustFor(correct: number, total: number): number {
	if (total <= 0) return 0;
	if (correct >= total) return TRUST_ALL;
	return correct * 2 >= total ? TRUST_HALF : 0;
}
export const TRUST_RULE = `All right: +${TRUST_ALL} Trust. At least half right: +${TRUST_HALF}.`;
/** Challenges where a wrong call is a shortcut taken, so a loss adds Tech Debt. */
export const LOSS_DEBT = PROD_DATA.minigames.filter((m) => 'lossDebt' in m && m.lossDebt).map((m) => m.id) as MiniGameId[];
/** The line a simulation ends on: the Trust earned and any Tech Debt. */
export function payLine(game: MiniGameId, won: boolean, correct: number, total: number, noDebt = false): string {
	const trust = trustFor(correct, total);
	const debt = !won && LOSS_DEBT.includes(game) && !noDebt;
	if (!trust) return debt ? '1 Tech Debt, and no Trust this time.' : 'No Trust this time.';
	if (won) return `+${trust} Trust.`;
	return `+${trust} Trust for what you got right${debt ? ', but 1 Tech Debt' : ''}.`;
}
/** The simulations that live on no tile of their own. */
export const ROAMING = PROD_DATA.minigames.filter((m) => 'roaming' in m && m.roaming).map((m) => m.id) as MiniGameId[];
/** The mini-games with a screen of their own. */
export const SIMULATIONS = PROD_DATA.minigames.filter((m) => 'simulation' in m && m.simulation).map((m) => m.id) as MiniGameId[];

// ── Should This Install? ────────────────────────────────────────────────────

export type Fix = Row<'fixes'>['id'];
export const FIXES = Object.fromEntries(PROD_DATA.fixes.map((f) => [f.id, f])) as unknown as Record<Fix, { label: string; icon: IconName; control?: ControlId }>;
export type RequestKind = Row<'requestKinds'>['id'];
export const REQUEST_KIND = Object.fromEntries(PROD_DATA.requestKinds.map((k) => [k.id, k.label])) as Record<RequestKind, string>;

// ── Scoring and The Exit ────────────────────────────────────────────────────

export const WEIGHTS = C.weights;
export const WEIGHT_LABEL = {
	budget: 'Chips',
	trust: `Trust ×${WEIGHTS.trust}`,
	xp: `Experience ×${WEIGHTS.xp}`,
	debt: `Tech Debt ×−${WEIGHTS.debt}`
};
export const START_BUDGET = C.startBudget;
export const CERT_COST = C.certCost;
export const SPINNER = C.spinner;
export const STABLE_PAYOUT = PROD_DATA.exit.stable;
/** What a founder's spin pays, as the rulebook prints it. */
export const FOUNDER_PAYOUT = (spin: number): { amount: number; label: string } =>
	PROD_DATA.exit.founder.find((b) => spin <= b.max) ?? PROD_DATA.exit.founder[PROD_DATA.exit.founder.length - 1];
