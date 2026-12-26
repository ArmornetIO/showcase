// ── The boards' landmarks ─────────────────────────────────────────────────────
// Everything that stands on a board besides its path. Each board has one hero
// at its back edge, big enough to read as a silhouette alone; three or four
// props that each stand for a tile, a route or a mechanic; and a landmark on
// each route. The Start and The Exit have their own pieces.
//
// One material language throughout: glass in the board's colour, a neon edge.
// Tile colours stay on tiles. Only parts that move glow, and they move slowly,
// or for a second or two when something happens in the game (`FxKind`).
//
// Static pieces are baked into the map like any prop. Moving parts are
// `Mover`s: a few solids round a pivot, posed every frame by `move`.
import { cuboid, gable, type MapMaterial, type MapProp, type Solid, type Tone } from 'showcase';
import { BOARDS, EXIT, FRAMES, ISLANDS, START, boardSquare, spaceById, toWorld, type BoardId, type Frame, type Theme } from './game.js';
import { spaceMovers } from './space.js';

// ── What happens in the game, as the board shows it ─────────────────────────

export type FxKind =
	| 'crate'
	| 'phish'
	| 'retag'
	| 'leak'
	| 'rotated'
	| 'sign'
	| 'offboard'
	| 'horn'
	| 'incident'
	| 'vendor-down'
	| 'slop'
	| 'badge'
	| 'launch';

/** What each event is, in the game's words, for the studio's preview buttons. */
export const FX_LABEL: Record<FxKind, string> = {
	crate: 'A hijacked package is opened',
	phish: 'A phish arrives',
	retag: 'A CI action’s tag is rewritten',
	leak: 'A secret leaks',
	rotated: 'The secret is rotated',
	sign: 'A vendor is signed',
	offboard: 'A vendor is offboarded',
	horn: 'Vendor renewal',
	incident: 'An incident',
	'vendor-down': 'Vendor Down!',
	slop: 'An AI invents a package name',
	badge: 'An agent’s badge is checked',
	launch: 'Everyone is out: lift-off'
};

/** The piece each event plays at: where the board flashes and the camera looks. */
export const FX_AT: Record<FxKind, string> = {
	crate: 'ws-chute',
	phish: 'ws-mailbox',
	retag: 'pl-line',
	leak: 'pl-pipes',
	rotated: 'pl-pipes',
	sign: 'vn-docks',
	offboard: 'vn-docks',
	horn: 'vn-lighthouse',
	incident: 'pr-skyline',
	'vendor-down': 'pr-bridge',
	slop: 'ai-lot',
	badge: 'ai-agent-0',
	launch: 'ex-rocket'
};

/** States that last, rather than happen: each eased 0..1 by the board. */
export type Flag = 'lockfile' | 'pinned' | 'leak';

/** Seconds into the launch when the rocket leaves the pad: after everyone has boarded. */
export const LIFT = 4.2;

/** Ships the harbor has room for: one per vendor held, up to this many. */
export const BERTH_COUNT = 3;

export interface Berth {
	/** A vendor is tied up here. */
	held: boolean;
	/** Seconds since `held` last changed. */
	age: number;
	/** 0 sound, 1 a vendor nobody offboarded. */
	rust: number;
}

/** Lasting states the game studio sets by hand, to see them without playing. */
export interface StudioScene {
	lockfile: boolean;
	pinned: boolean;
	leak: boolean;
	/** Vendors held, 0 to BERTH_COUNT. */
	ships: number;
	/** The last of them kept past its welcome. */
	rust: boolean;
}

/** What a mover can see. */
export interface WorldState {
	/** Seconds, for idle loops. Stands still when motion is reduced. */
	t: number;
	/** Seconds since that event last played; Infinity if it never has. */
	since: (kind: FxKind) => number;
	/** How many times it has played. */
	count: (kind: FxKind) => number;
	on: (flag: Flag) => number;
	berths: Berth[];
	/** Vendors held by anyone. */
	held: number;
}

/** A mover's pose, in its own frame: offsets, turns (radians) and scale. */
export interface Pose {
	x?: number;
	y?: number;
	z?: number;
	yaw?: number;
	/** About x: positive tips +y toward +z. */
	tilt?: number;
	/** About z: positive turns +x toward +y. */
	roll?: number;
	sx?: number;
	sy?: number;
	sz?: number;
	/** Multiplies its colour: 0 is out, 1 as made. */
	bright?: number;
}

export interface Mover {
	id: string;
	parts: { solids: Solid[]; material: string }[];
	at: { x: number; y: number; z: number; yaw?: number };
	/** Null hides it. */
	move: (w: WorldState) => Pose | null;
}

export type Place = BoardId | 'start' | 'exit';

/** A piece the studio can select: what it is and what it stands for. */
export interface Landmark {
	id: string;
	board: Place;
	name: string;
	means: string;
	plays: FxKind[];
	x: number;
	z: number;
	/** Half its footprint, and its height, for picking and the selection frame. */
	r: number;
	h: number;
}

// ── Solids ─────────────────────────────────────────────────────────────────
// `cuboid` is in the map's frame: x east, y up, z south. Everything below is
// written the same way, in a local frame with the front facing +z, then set
// down with `place`.

type Pt = [number, number];
const TAU = Math.PI * 2;
const box = cuboid;

/** Signed area of a footprint; positive is counter-clockwise. */
const area = (p: Pt[]) => p.reduce((s, [a, b], i) => s + a * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * b, 0) / 2;

/** Any convex footprint (in the pieces' east/north) carried from h0 to h1, or tapering to `top`. */
function loft(foot: Pt[], h0: number, h1: number, top: Pt[] = foot): Solid {
	if (area(foot) < 0) {
		foot = [...foot].reverse();
		top = [...top].reverse();
	}
	const k = foot.length;
	return {
		verts: [...foot.map(([e, n]) => ({ e, n, h: h0 })), ...top.map(([e, n]) => ({ e, n, h: h1 }))],
		faces: [
			Array.from({ length: k }, (_, i) => k - 1 - i),
			Array.from({ length: k }, (_, i) => k + i),
			...Array.from({ length: k }, (_, i) => [i, (i + 1) % k, k + ((i + 1) % k), k + i])
		]
	};
}

/** A regular footprint round (x, z), in east/north. */
const ngon = (x: number, z: number, r: number, sides = 8): Pt[] =>
	Array.from({ length: sides }, (_, i) => {
		const a = Math.PI / sides + (i / sides) * TAU;
		return [x + Math.cos(a) * r, -z + Math.sin(a) * r];
	});

const cyl = (x: number, z: number, r: number, y0: number, y1: number, sides = 8) => loft(ngon(x, z, r, sides), y0, y1);
const cone = (x: number, z: number, r0: number, r1: number, y0: number, y1: number, sides = 8) =>
	loft(ngon(x, z, r0, sides), y0, y1, ngon(x, z, Math.max(r1, 0.02), sides));

/** A flat ring round the origin, from rIn to rOut, h thick: an event's pulse
 *  across the glass. */
export function annulus(rIn: number, rOut: number, sides = 48, h = 0.03): Solid[] {
	return Array.from({ length: sides }, (_, i) => {
		const a0 = (i / sides) * TAU, a1 = ((i + 1) / sides) * TAU;
		const at = (a: number, r: number): Pt => [Math.cos(a) * r, Math.sin(a) * r];
		return loft([at(a0, rIn), at(a0, rOut), at(a1, rOut), at(a1, rIn)], 0, h);
	});
}
/** Solids written lying flat round the origin, stood up to face −z at
 *  (x, y, z): their flat (e, n) becomes the wall's (x, y), their height its
 *  depth toward +z. A rotation, so faces keep their winding. */
function standUp(solids: Solid[], x: number, y: number, z: number): Solid[] {
	return solids.map((so) => ({ faces: so.faces, verts: so.verts.map((v) => ({ e: x + v.e, n: -(z + v.h), h: y + v.n })) }));
}

/** The rocket at The Exit, round its pad's centre, standing on 0. */
const ROCKET = {
	body: [
		cyl(0, 0, 0.5, 0.6, 3.8),
		box(-0.05, 0.05, 0.35, 1.3, 0.45, 0.95),
		box(-0.05, 0.05, 0.35, 1.3, -0.95, -0.45),
		box(-0.95, -0.45, 0.35, 1.3, -0.05, 0.05),
		box(0.45, 0.95, 0.35, 1.3, -0.05, 0.05),
		disc(0, 2.8, 0.17, 0.48, 0.52)
	],
	nose: [cone(0, 0, 0.5, 0.04, 3.8, 5.0)]
};

/** A unit column, radius 1 and 1 tall: an event's beam of light. */
export const column = () => [cyl(0, 0, 1, 0, 1, 12)];

/** A disc standing up, facing +z: centre (x, y), from z0 to z1. */
function disc(x: number, y: number, r: number, z0: number, z1: number, sides = 8): Solid {
	const s = loft(ngon(x, -y, r, sides), z0, z1);
	return { faces: s.faces, verts: s.verts.map((v) => ({ e: v.e, n: -v.h, h: v.n })) };
}

/** A cross-section in (z, y) carried along x: a pipe, a roof ridge. */
function along(section: Pt[], x0: number, x1: number): Solid {
	const s = loft(section.map(([z, y]) => [-y, -z] as Pt), x0, x1);
	return { faces: s.faces, verts: s.verts.map((v) => ({ e: v.h, n: v.n, h: -v.e })) };
}
const pipe = (y: number, z: number, r: number, x0: number, x1: number) =>
	along(Array.from({ length: 8 }, (_, i) => [z + Math.cos((i / 8) * TAU) * r, y + Math.sin((i / 8) * TAU) * r] as Pt), x0, x1);

/** Eight corners, x y z: the bottom four then the top four, each front-left,
 *  front-right, back-right, back-left. A leaning screen, a wedge of light. */
function hexa(c: [number, number, number][]): Solid {
	return {
		verts: c.map(([x, y, z]) => ({ e: x, n: -z, h: y })),
		faces: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
	};
}

/** A pitched roof whose ridge runs along x. */
const roofX = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) =>
	along([[z0, y0], [z1, y0], [(z0 + z1) / 2, y1]], x0, x1);

/** Solids written round the origin, set down at (x, y, z) and turned by yaw
 *  (the map's sense: local +x heads to (cos, −sin)). */
function place(solids: Solid[], x: number, y: number, z: number, yaw = 0): Solid[] {
	const c = Math.cos(yaw), s = Math.sin(yaw);
	return solids.map((so) => ({
		faces: so.faces,
		verts: so.verts.map((v) => {
			const lx = v.e, lz = -v.n;
			return { e: x + lx * c + lz * s, n: -(z - lx * s + lz * c), h: y + v.h };
		})
	}));
}

// ── Easing ─────────────────────────────────────────────────────────────────

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => {
	const t = clamp01(v);
	return t * t * (3 - 2 * t);
};
/** 0 → 1 over [a, b] seconds. */
const span = (s: number, a: number, b: number) => smooth((s - a) / (b - a));
/** Up over [a, b], held, down over [c, d]. */
const pulse = (s: number, a: number, b: number, c: number, d: number) => (s < c ? span(s, a, b) : 1 - span(s, c, d));

// ── Materials ──────────────────────────────────────────────────────────────

const BLACK = '#000000';
const DARK = '#070c12';
const GOLD = '#F5C451';
const ORANGE = '#FB923C';
const PURPLE = '#A78BFA';
const FROST = '#e0f2fe';

/** Materials drawn added onto what is behind them, not over it. */
export const ADDITIVE = /^(glass|glass2|water|ghost|beam|ring|mist|zone|board)-/;
/** Whether a material is drawn added, in a theme. On winter's white snow
 *  glass added to it would vanish, so there the pieces are solid ice. */
export const additive = (id: string, theme: Theme) => ADDITIVE.test(id) && !(theme === 'winter' && /^(glass|glass2|water)-/.test(id));
/** Additive materials that light what they cross without hiding it. */
export const LIGHT = /^(beam|ring|mist)-/;
/** Materials drawn as scrolling code. */
export const CODE = /^screen-/;

/** One board's colour as the theme dresses it. */
export function toneOf(b: Place, theme: Theme, i = 0): string {
	if (b === 'start' || b === 'exit') return theme === 'halloween' ? ORANGE : GOLD;
	if (theme === 'halloween') return i % 2 ? PURPLE : ORANGE;
	return BOARDS[b].tone;
}

function materialsFor(b: Place, tone: string, theme: Theme): Record<string, MapMaterial> {
	const t: Tone = theme === 'winter' ? [tone, FROST, 0.35] : tone;
	// Additive: a face's colour is what it adds, so glass is the tone, faint.
	const faint = (amount: number): Tone => [typeof t === 'string' ? t : tone, BLACK, 1 - amount];
	const edge: Tone = theme === 'winter' ? [tone, FROST, 0.45] : [tone, '#ffffff', 0.12];
	// Winter: solid ice in the board's colour, with a deep outline to read on snow.
	const ice = theme === 'winter';
	const deep: Tone = [tone, '#0a1a2c', 0.3];
	return {
		[`glass-${b}`]: ice ? { face: [tone, FROST, 0.55], edge: deep } : { face: faint(0.16), edge },
		[`glass2-${b}`]: ice ? { face: [tone, FROST, 0.38], edge: deep } : { face: faint(0.3), edge },
		[`water-${b}`]: ice ? { face: [tone, FROST, 0.78], edge: deep } : { face: faint(0.07), edge: [tone, DARK, 0.4] },
		[`ghost-${b}`]: { face: BLACK, edge: [tone, DARK, 0.35] },
		[`beam-${b}`]: { face: faint(0.32), lit: 0 },
		[`ring-${b}`]: { face: BLACK, edge: [tone, '#ffffff', 0.45] },
		[`mist-${b}`]: { face: ['#eef6f8', BLACK, 0.3], lit: 0 },
		// What moves is lit: the board's colour, lifted toward white, so it reads
		// as light against the glass round it.
		[`glow-${b}`]: { face: [tone, '#ffffff', 0.3], lit: 0, glow: true },
		[`soft-${b}`]: { face: [tone, '#ffffff', 0.12], lit: 0, glow: true },
		[`screen-${b}`]: { face: t, lit: 0, glow: true },
		// Halloween's bats: dark, with the board's colour on their edges.
		[`bat-${b}`]: { face: '#0b0812', edge: [tone, DARK, 0.25] }
	};
}

// ── The boards ─────────────────────────────────────────────────────────────


export interface Landmarks {
	materials: Record<string, MapMaterial>;
	props: Record<string, MapProp>;
	movers: Mover[];
	marks: Landmark[];
	/** Each board's title sits over its hero. */
	titles: Record<BoardId, { x: number; y: number; z: number }>;
	exitTitle: { x: number; y: number; z: number };
}

export function landmarks(theme: Theme, deck: number): Landmarks {
	const materials: Record<string, MapMaterial> = {};
	const props: Record<string, MapProp> = {};
	const movers: Mover[] = [];
	const marks: Landmark[] = [];
	const places: Place[] = ['start', 'workstation', 'pipeline', 'vendors', 'production', 'ai', 'exit'];
	places.forEach((b, i) => Object.assign(materials, materialsFor(b, toneOf(b, theme, i - 1), theme)));
	const snowy = theme === 'winter';
	// Halloween's own: witches on broomsticks.
	if (theme === 'halloween')
		Object.assign(materials, {
			'witch-robe': { face: '#1c1028', edge: '#a78bfa' },
			'witch-skin': { face: '#65a30d', edge: '#bef264' },
			broom: { face: '#7c4a1e', edge: '#d6a26a' },
			bristle: { face: '#ca8a04', edge: '#fde68a' }
		} satisfies Record<string, MapMaterial>);
	// Winter's own: ribbon and bows, a wreath, and a steam train round the board.
	if (snowy)
		Object.assign(materials, {
			ribbon: { face: '#dc2626', edge: '#fecaca' },
			wreath: { face: '#166534', edge: '#4ade80' },
			berry: { face: '#f87171', lit: 0, glow: true },
			'train-red': { face: '#991b1b', edge: '#fca5a5' },
			'train-green': { face: '#14532d', edge: '#86efac' },
			'train-black': { face: '#111827', edge: '#64748b' },
			'train-brass': { face: '#ca8a04', edge: '#fde68a' },
			'train-lamp': { face: '#fde68a', lit: 0, glow: true },
			rail: { face: '#94a3b8', edge: '#e2e8f0' },
			tie: { face: '#3f2a1d' },
			snowcap: { face: '#f8fbfd', edge: '#ffffff' }
		} satisfies Record<string, MapMaterial>);

	/** A static piece: solids in pairs with their material. */
	const piece = (id: string, parts: [string, Solid[]][]) => {
		props[id] = { ghost: true, solids: parts.flatMap(([, s]) => s), material: parts.flatMap(([m, s]) => s.map(() => m)) };
	};
	const mover = (m: Mover) => movers.push(m);
	const mark = (m: Landmark) => marks.push(m);
	const D = deck;
	/** A board's own frame: its pieces are written along its path (x, from its
	 *  first tile) and across it (z: its loop is +z, its back edge −z), then
	 *  turned into place round the spiral. */
	const on = (f: Frame) => ({
		piece: (id: string, parts: [string, Solid[]][]) => piece(id, parts.map(([m, so]) => [m, place(so, f.x, 0, f.z, f.yaw)] as [string, Solid[]])),
		mover: (m: Mover) => {
			const p = toWorld(f, m.at.x, m.at.z);
			mover({ ...m, at: { x: p.x, y: m.at.y, z: p.z, yaw: (m.at.yaw ?? 0) + f.yaw } });
		},
		mark: (m: Landmark) => mark({ ...m, ...toWorld(f, m.x, m.z) }),
		title: (x: number, y: number, z: number) => ({ ...toWorld(f, x, z), y })
	});

	/** Halloween's drones are bats: a dark body with lit eyes, and two wings
	 *  that flap, flying the path the drone would. Returns false in any other
	 *  theme, so the drone is built instead. */
	const spooky = theme === 'halloween';
	function bat(add: (m: Mover) => void, id: string, b: Place, at: Mover['at'], move: Mover['move'], size = 1): boolean {
		if (!spooky) return false;
		const k = size;
		const wing = (side: 1 | -1): Solid[] =>
			[
				[[0.08, -0.07], [0.34, -0.15], [0.3, 0.1], [0.08, 0.08]],
				[[0.34, -0.15], [0.62, -0.08], [0.55, 0.06], [0.3, 0.1]]
			].map((quad) => loft(quad.map(([x, z]) => [side * x * k, -z * k] as Pt), -0.012, 0.012));
		add({
			id: `${id}-body`,
			parts: [
				{ solids: [box(-0.09 * k, 0.09 * k, -0.08 * k, 0.1 * k, -0.12 * k, 0.12 * k), box(-0.07 * k, -0.03 * k, 0.1 * k, 0.19 * k, -0.03 * k, 0.03 * k), box(0.03 * k, 0.07 * k, 0.1 * k, 0.19 * k, -0.03 * k, 0.03 * k)], material: `bat-${b}` },
				{ solids: [box(-0.06 * k, -0.02 * k, 0.02 * k, 0.05 * k, 0.12 * k, 0.13 * k), box(0.02 * k, 0.06 * k, 0.02 * k, 0.05 * k, 0.12 * k, 0.13 * k)], material: `glow-${b}` }
			],
			at,
			move
		});
		for (const side of [1, -1] as const)
			add({
				id: `${id}-wing${side}`,
				parts: [{ solids: wing(side), material: `bat-${b}` }],
				at,
				move: (w) => {
					const p = move(w);
					if (!p) return null;
					const flap = 0.15 + Math.sin(w.t * 9 + (id.length % 3)) * 0.55;
					return { ...p, roll: (p.roll ?? 0) + side * flap };
				}
			});
		return true;
	}

	// ── 01 · The Workstation: a late-night dev desk ───────────────────────
	{
		const b = 'workstation', g = `glass-${b}`, g2 = `glass2-${b}`, z0 = 0;
		const { piece, mover, mark } = on(FRAMES[b]);
		// Hero: an open laptop the size of a building. The screen is the facade,
		// scrolling code; the keyboard's rows of keys step up toward it in terraces.
		const L = { x: 16.6, z: z0 - 6.2 };
		const lean = (y: number) => -1.25 - ((y - 0.6) / 5.8) * 1.2;
		const keys: Solid[] = [];
		[[1.3, 2.1], [0.3, 1.1], [-0.7, 0.1]].forEach(([zA, zB], r) => {
			for (let k = 0; k < 7; k++) {
				const x = -4.04 + k * 1.18;
				keys.push(box(x, x + 1, 0.4, 0.62 + r * 0.22, zA, zB));
			}
		});
		const screenAt = (y: number, d: number) => lean(y) + d;
		piece('ws-laptop', [
			[g2, place([box(-4.6, 4.6, 0, 0.4, -1.6, 2.4), box(-4.4, 4.4, 0.4, 0.75, -1.6, -1.15)], L.x, D, L.z)],
			[g, place(keys, L.x, D, L.z)],
			[g2, place([hexa([
				[-4.6, 0.6, -1.25], [4.6, 0.6, -1.25], [4.6, 0.6, -1.6], [-4.6, 0.6, -1.6],
				[-4.6, 6.4, -2.45], [4.6, 6.4, -2.45], [4.6, 6.4, -2.8], [-4.6, 6.4, -2.8]
			])], L.x, D, L.z)],
			[`screen-${b}`, place([hexa([
				[-4.2, 1.0, screenAt(1.0, 0.07)], [4.2, 1.0, screenAt(1.0, 0.07)], [4.2, 1.0, screenAt(1.0, 0.02)], [-4.2, 1.0, screenAt(1.0, 0.02)],
				[-4.2, 6.05, screenAt(6.05, 0.07)], [4.2, 6.05, screenAt(6.05, 0.07)], [4.2, 6.05, screenAt(6.05, 0.02)], [-4.2, 6.05, screenAt(6.05, 0.02)]
			])], L.x, D, L.z)]
		]);
		mark({ id: 'ws-laptop', board: b, name: 'The laptop', means: 'The Workstation itself: where code is written and packages are installed.', plays: [], x: L.x, z: L.z, r: 4.8, h: 6.4 });

		// A delivery chute dropping package crates by the Should This Install? tile,
		// onto a shelf. The lockfile locks crates to the shelf; a hijacked crate
		// glows only once it is opened.
		const C = { x: 5.6, z: z0 - 3.1 };
		piece('ws-chute', [
			[g, place([box(-1.55, -0.65, 0.55, 4.0, -0.45, 0.45)], C.x, D, C.z)],
			[g2, place([
				hexa([[-1.55, 4.0, 0.45], [-0.65, 4.0, 0.45], [-0.65, 4.0, -0.45], [-1.55, 4.0, -0.45], [-1.9, 4.6, 0.8], [-0.3, 4.6, 0.8], [-0.3, 4.6, -0.8], [-1.9, 4.6, -0.8]]),
				box(-1.85, -0.35, 0, 0.55, -0.75, 0.75),
				box(0, 0.12, 0, 2.5, -0.6, 0.6), box(2.1, 2.22, 0, 2.5, -0.6, 0.6), box(0, 2.22, 0, 2.5, -0.62, -0.55),
				box(0, 2.22, 0.8, 0.88, -0.6, 0.6), box(0, 2.22, 1.6, 1.68, -0.6, 0.6)
			], C.x, D, C.z)],
			[g, place([box(0.3, 0.85, 0.88, 1.43, -0.3, 0.25), box(1.25, 1.8, 0.88, 1.43, -0.3, 0.25), box(0.3, 0.85, 1.68, 2.23, -0.3, 0.25), box(1.25, 1.8, 1.68, 2.23, -0.3, 0.25)], C.x, D, C.z)]
		]);
		const crate = (s: number) => [box(-s, s, -s, s, -s, s)];
		mover({
			id: 'ws-drop',
			parts: [{ solids: crate(0.27), material: `soft-${b}` }],
			at: { x: C.x - 1.1, y: D, z: C.z },
			move: (w) => {
				const s = w.t % 9;
				if (s > 4.5) return null;
				return { y: 4.3 - 3.45 * Math.min(1, (s / 0.8) ** 2), bright: 1 - span(s, 3.4, 4.5) };
			}
		});
		// The crate in the bin: its lid lifts when a hijacked package is opened.
		piece('ws-bin-crate', [[g, place([box(-0.3, 0.3, 0.55, 1.05, -0.3, 0.3)], C.x - 1.1, D, C.z)]]);
		mover({
			id: 'ws-lid',
			parts: [{ solids: [box(-0.32, 0.32, 0, 0.06, 0, 0.62)], material: g2 }],
			at: { x: C.x - 1.1, y: D + 1.05, z: C.z - 0.31 },
			move: (w) => ({ tilt: -1.9 * pulse(w.since('crate'), 0, 0.35, 2.4, 3.0) })
		});
		mover({
			id: 'ws-hijacked',
			parts: [{ solids: crate(0.22), material: `glow-${b}` }],
			at: { x: C.x - 1.1, y: D + 0.8, z: C.z },
			move: (w) => {
				const s = w.since('crate');
				if (s >= 3) return null;
				// It rises out of the crate and swells, so the whole board sees it.
				const k = 1 + 0.9 * pulse(s, 0.2, 0.7, 2.0, 2.8);
				return { bright: pulse(s, 0.2, 0.5, 2.2, 3.0), y: 1.1 * span(s, 0.2, 0.9), yaw: s * 2, sx: k, sy: k, sz: k };
			}
		});
		mover({
			id: 'ws-locks',
			parts: [{ solids: [box(0, 2.22, 1.12, 1.18, 0.62, 0.7), box(0, 2.22, 1.92, 1.98, 0.62, 0.7), box(0.95, 1.27, 1.0, 1.3, 0.66, 0.78), box(0.95, 1.27, 1.8, 2.1, 0.66, 0.78)], material: `glow-${b}` }],
			at: { x: C.x, y: D, z: C.z },
			move: (w) => {
				const k = w.on('lockfile');
				return k < 0.01 ? null : { x: -2.3 * (1 - k), bright: k };
			}
		});
		mark({ id: 'ws-chute', board: b, name: 'Delivery chute', means: 'Packages arriving: Should This Install? is played beside it. The lockfile locks crates to their shelf.', plays: ['crate'], x: C.x, z: C.z, r: 2.2, h: 4.6 });

		// A pegboard of tool-extensions, by Extension Check.
		const P = { x: 8.1, z: z0 + 6.5 };
		piece('ws-pegboard', [
			[g2, place([box(-1.2, -1.08, 0, 1.0, -0.06, 0.06), box(1.08, 1.2, 0, 1.0, -0.06, 0.06), box(-1.3, 1.3, 0.9, 2.6, -0.08, 0.02)], P.x, D, P.z, 0.75)],
			[g, place([
				box(-0.98, -0.88, 1.15, 1.95, 0.02, 0.1), box(-1.12, -0.74, 1.9, 2.15, 0.02, 0.1),
				box(-0.42, -0.32, 1.1, 1.95, 0.02, 0.1), box(-0.5, -0.24, 1.9, 2.25, 0.02, 0.1),
				box(0.16, 0.26, 1.1, 1.6, 0.02, 0.1), box(0.1, 0.32, 1.6, 2.1, 0.02, 0.1),
				box(0.62, 1.04, 1.5, 1.92, 0.02, 0.1), box(0.76, 0.9, 1.92, 2.06, 0.02, 0.1), box(1.04, 1.16, 1.64, 1.78, 0.02, 0.1)
			], P.x, D, P.z, 0.75)]
		]);
		mark({ id: 'ws-pegboard', board: b, name: 'Pegboard of extensions', means: 'Tools you can add to an editor or browser: Extension Check is played beside it.', plays: [], x: P.x, z: P.z, r: 1.4, h: 2.6 });

		// A mailbox by Phish or Legit: its flag pops up when a phish arrives.
		const M = { x: 22.3, z: z0 - 2.2 };
		piece('ws-mailbox', [
			[g2, place([box(-0.08, 0.08, 0, 1.0, -0.08, 0.08)], M.x, D, M.z)],
			[g, place([box(-0.32, 0.32, 1.0, 1.42, -0.5, 0.5), along([[-0.5, 1.42], [0.5, 1.42], [0.5, 1.5], [0, 1.74], [-0.5, 1.5]].map(([zz, y]) => [zz, y] as Pt), -0.32, 0.32)], M.x, D, M.z)]
		]);
		mover({
			id: 'ws-flag',
			parts: [{ solids: [box(0, 0.08, 0, 0.95, -0.04, 0.04), box(0, 0.08, 0.45, 0.95, 0.04, 0.62)], material: `glow-${b}` }],
			at: { x: M.x + 0.33, y: D + 1.15, z: M.z - 0.25 },
			move: (w) => {
				const s = w.since('phish');
				const up = s < 8 ? pulse(s, 0, 0.45, 6.5, 7.3) : 0;
				const wob = s < 1.2 ? Math.sin(s * 14) * 0.18 * (1 - s / 1.2) : 0;
				const pop = 1 + 0.5 * pulse(s, 0.3, 0.55, 0.9, 1.4);
				return { tilt: (1 - up) * (Math.PI / 2) + wob, bright: 0.35 + 0.65 * up, sx: pop, sy: pop, sz: pop };
			}
		});
		mark({ id: 'ws-mailbox', board: b, name: 'Mailbox', means: 'Phish or Legit is played beside it. Its flag pops up when a phish arrives.', plays: ['phish'], x: M.x, z: M.z, r: 0.7, h: 1.8 });

		// Startup: a garage. Enterprise: a glass office tower, inside the loop.
		const G = { x: 10.6, z: z0 - 2.9 };
		piece('ws-garage', [
			[g, place([box(-1.1, 1.1, 0, 1.3, -0.9, 0.9)], G.x, D, G.z)],
			[g2, place([gable(1.25, -1.0, 1.0, 1.3, 2.0), ...[0.1, 0.36, 0.62, 0.88].map((y) => box(-0.75, 0.75, y, y + 0.16, 0.9, 0.96))], G.x, D, G.z)]
		]);
		mark({ id: 'ws-garage', board: b, name: 'Garage', means: 'The Startup route: three tiles, funding early, shortcuts in the code.', plays: [], x: G.x, z: G.z, r: 1.3, h: 2 });
		const T = { x: 13.0, z: z0 + 3.0 };
		piece('ws-tower', [
			[g2, place([box(-0.95, 0.95, 0, 0.5, -0.95, 0.95), ...[1.0, 1.6, 2.2, 2.8].map((y) => box(-0.86, 0.86, y, y + 0.06, -0.86, 0.86)), box(-0.6, 0.6, 3.4, 3.7, -0.6, 0.6), box(-0.04, 0.04, 3.7, 4.3, -0.04, 0.04)], T.x, D, T.z)],
			[g, place([box(-0.8, 0.8, 0.5, 3.4, -0.8, 0.8)], T.x, D, T.z)]
		]);
		mark({ id: 'ws-tower', board: b, name: 'Office tower', means: 'The Enterprise route: five tiles of training, review and a steady paycheck.', plays: [], x: T.x, z: T.z, r: 1.1, h: 4.3 });
	}

	// ── 02 · The Pipeline: a night-shift factory ──────────────────────────
	{
		const b = 'pipeline', g = `glass-${b}`, g2 = `glass2-${b}`, z0 = 0;
		const { piece, mover, mark } = on(FRAMES[b]);
		// Hero: an assembly line beside the path. Build, Test and Sign are arches
		// the tokens pass through, joined by a gantry along the top.
		const zc = z0 - 4.0;
		const ARCH = [{ x: 5.8, name: 'Build' }, { x: 12.3, name: 'Test' }, { x: 18.8, name: 'Sign' }];
		piece('pl-line', [
			[g2, [
				box(1.4, 22.6, D, D + 0.6, zc - 0.7, zc + 0.7),
				box(1.4, 22.6, D + 0.6, D + 0.75, zc + 0.65, zc + 0.75),
				box(1.4, 22.6, D + 0.6, D + 0.75, zc - 0.75, zc - 0.65),
				box(5.8, 18.8, D + 4.5, D + 4.8, zc - 0.2, zc + 0.2),
				...ARCH.flatMap(({ x }) => [
					box(x - 0.45, x + 0.45, D + 3.9, D + 4.5, zc - 1.6, zc + 1.6),
					box(x - 0.25, x + 0.25, D + 1.3, D + 2.0, zc - 0.25, zc + 0.25)
				])
			]],
			[g, ARCH.flatMap(({ x }) => [
				box(x - 0.3, x + 0.3, D, D + 3.9, zc + 1.0, zc + 1.5),
				box(x - 0.3, x + 0.3, D, D + 3.9, zc - 1.5, zc - 1.0),
				box(x - 0.9, x + 0.9, D + 2.0, D + 3.9, zc - 0.9, zc + 0.9)
			])]
		]);
		// Tokens riding the line, through each arch in turn.
		for (let i = 0; i < 6; i++)
			mover({
				id: `pl-token-${i}`,
				parts: [{ solids: [box(-0.25, 0.25, 0, 0.5, -0.25, 0.25)], material: `soft-${b}` }],
				at: { x: 1.8, y: D + 0.6, z: zc },
				move: (w) => ({ x: (w.t * 0.55 + i * 3.4) % 20.4 })
			});
		// The Build machine's nameplate flips when an action's tag is rewritten:
		// the plate changes, the machine doesn't.
		mover({
			id: 'pl-nameplate',
			parts: [{ solids: [box(-1.0, 1.0, -0.3, 0.3, -0.04, 0.04)], material: `soft-${b}` }],
			at: { x: ARCH[0].x, y: D + 4.2, z: zc + 1.7 },
			move: (w) => {
				const s = w.since('retag');
				if (s >= 2.4) return { bright: 0.6 };
				// Flips twice, swelling as it turns: the plate changes, the machine doesn't.
				const k = 1 + 0.5 * pulse(s, 0, 0.3, 1.6, 2.2);
				return { tilt: 2 * TAU * span(s, 0, 1.6), bright: 1, sx: k, sy: k };
			}
		});
		// Pinned machines show glowing bolts.
		const bolts = ARCH.flatMap(({ x }) => [
			box(x - 0.09, x + 0.09, D + 0.4, D + 0.58, zc + 1.5, zc + 1.6),
			box(x - 0.09, x + 0.09, D + 3.5, D + 3.68, zc + 1.5, zc + 1.6),
			box(x - 0.36, x - 0.2, D + 4.12, D + 4.28, zc + 1.6, zc + 1.7),
			box(x + 0.2, x + 0.36, D + 4.12, D + 4.28, zc + 1.6, zc + 1.7)
		]);
		piece('pl-bolts', [[g2, bolts]]);
		mover({ id: 'pl-pins', parts: [{ solids: bolts, material: `glow-${b}` }], at: { x: 0, y: 0, z: 0 }, move: (w) => (w.on('pinned') > 0.01 ? { bright: w.on('pinned'), z: 0.01 } : null) });
		mark({ id: 'pl-line', board: b, name: 'Assembly line', means: 'The build pipeline: every artifact passes through Build, Test and Sign. Pinned actions show glowing bolts; a rewritten tag flips the nameplate.', plays: ['retag'], x: 12.1, z: zc, r: 10.8, h: 4.8 });

		// A stamping press seals finished artifacts.
		const S = { x: 23.6, z: zc };
		piece('pl-press', [
			[g2, place([box(-0.9, 0.9, 0, 0.65, -1.0, 1.0), box(-0.95, 0.95, 3.2, 3.6, -1.05, 1.05)], S.x, D, S.z)],
			[g, place([box(-0.85, -0.55, 0.65, 3.2, -1.0, 1.0), box(0.55, 0.85, 0.65, 3.2, -1.0, 1.0)], S.x, D, S.z)]
		]);
		mover({
			id: 'pl-ram',
			parts: [{ solids: [box(-0.5, 0.5, -0.45, 0, -0.6, 0.6)], material: `soft-${b}` }],
			at: { x: S.x, y: D + 3.2, z: S.z },
			move: (w) => {
				const s = w.t % 6;
				const down = s < 0.7 ? (s / 0.7) ** 2 : s < 0.9 ? 1 : 1 - span(s, 0.9, 2.3);
				return { y: -2.05 * down, bright: 0.55 + 0.45 * (s > 0.6 && s < 1.1 ? 1 : 0) };
			}
		});
		mark({ id: 'pl-press', board: b, name: 'Stamping press', means: 'Seals what the line has built: a signed artifact, ready to ship.', plays: [], x: S.x, z: S.z, r: 1.1, h: 3.6 });

		// A holding rack with a countdown: the release-age delay.
		const R = { x: -0.4, z: zc - 0.2 };
		piece('pl-rack', [
			[g2, place([box(-1.0, -0.88, 0, 2.05, -0.7, 0.7), box(0.88, 1.0, 0, 2.05, -0.7, 0.7), box(-1.0, 1.0, 0.7, 0.77, -0.7, 0.7), box(-1.0, 1.0, 1.4, 1.47, -0.7, 0.7), box(-0.06, 0.06, 2.05, 2.15, -0.06, 0.06), disc(0, 3.05, 0.95, -0.08, 0)], R.x, D, R.z)],
			[g, place([box(-0.8, -0.25, 0.77, 1.25, -0.3, 0.3), box(0.15, 0.7, 0.77, 1.25, -0.3, 0.3), box(-0.5, 0.05, 1.47, 1.95, -0.3, 0.3)], R.x, D, R.z)]
		]);
		for (let i = 0; i < 12; i++) {
			const a = Math.PI / 2 - (i / 12) * TAU;
			mover({
				id: `pl-timer-${i}`,
				parts: [{ solids: [box(-0.09, 0.09, -0.09, 0.09, 0, 0.06)], material: `glow-${b}` }],
				at: { x: R.x + Math.cos(a) * 0.72, y: D + 3.05 + Math.sin(a) * 0.72, z: R.z },
				move: (w) => {
					const phase = (w.t % 14) / 12;
					return { bright: phase >= 1 ? 0.5 + 0.5 * Math.cos((w.t % 14 - 12) * 9) : i < Math.floor(phase * 12) ? 1 : 0.12 };
				}
			});
		}
		mark({ id: 'pl-rack', board: b, name: 'Holding rack', means: 'The release-age delay: new versions wait out the clock before they ship.', plays: [], x: R.x, z: R.z, r: 1.1, h: 4 });

		// Pipes and valves along the back. Steam vents from one while a secret
		// is leaked, until it is rotated.
		const zp = z0 - 8.6;
		const V = [16.8, 7.6];
		piece('pl-pipes', [
			[g, [pipe(D + 0.55, zp, 0.24, -0.6, 25.2), ...V.map((x) => cyl(x, zp, 0.2, D + 0.55, D + 2.2))]],
			[g2, [
				...V.flatMap((x) => [cone(x, zp, 0.3, 0.18, D + 2.2, D + 2.5), disc(x, D + 1.5, 0.34, zp + 0.24, zp + 0.3), disc(x, D + 1.5, 0.1, zp + 0.3, zp + 0.36)]),
				...[3, 8, 13, 18, 23].map((x) => box(x - 0.15, x + 0.15, D, D + 0.32, zp - 0.2, zp + 0.2))
			]]
		]);
		for (let i = 0; i < 6; i++)
			mover({
				id: `pl-steam-${i}`,
				parts: [{ solids: [box(-0.4, 0.4, -0.4, 0.4, -0.4, 0.4)], material: `mist-${b}` }],
				at: { x: V[0], y: D + 2.6, z: zp },
				move: (w) => {
					const k = w.on('leak');
					if (k < 0.01) return null;
					const p = (w.t * 0.45 + i / 6) % 1;
					const s = 0.35 + p * 1.1;
					return { x: p * 0.5, y: p * 2.8, sx: s, sy: s, sz: s, yaw: p * 2, bright: (1 - p) * k };
				}
			});
		mark({ id: 'pl-pipes', board: b, name: 'Pipes and valves', means: 'The secrets a pipeline runs on. Steam vents while a secret is leaked, and stops once it is rotated.', plays: ['leak', 'rotated'], x: 12.3, z: zp, r: 1.2, h: 2.5 });

		// The open source path: a community bulletin board, inside its loop.
		const N = { x: 13.0, z: z0 + 2.8 };
		piece('pl-board', [
			[g2, place([box(-1.25, -1.13, 0, 2.05, -0.06, 0.06), box(1.13, 1.25, 0, 2.05, -0.06, 0.06), box(-1.3, 1.3, 0.7, 2.1, -0.08, 0.02), roofX(-1.45, 1.45, -0.3, 0.3, 2.1, 2.4)], N.x, D, N.z)],
			[g, place([[-1.05, 1.5], [-0.5, 1.7], [0.1, 1.45], [0.6, 1.75], [-0.75, 0.95], [0.3, 0.95], [0.85, 1.15]].map(([x, y]) => box(x, x + 0.4, y, y + 0.32, 0.02, 0.06)), N.x, D, N.z)]
		]);
		mark({ id: 'pl-board', board: b, name: 'Community bulletin board', means: 'The Open source path: maintaining a package other people depend on.', plays: [], x: N.x, z: N.z, r: 1.4, h: 2.4 });
	}

	// ── 03 · The Vendor Network: a harbor ─────────────────────────────────
	const BERTHS = [14.3, 18.5, 22.7].slice(0, BERTH_COUNT);
	{
		const b = 'vendors', g = `glass-${b}`, g2 = `glass2-${b}`, z0 = 0;
		const { piece, mover, mark } = on(FRAMES[b]);
		const quay = z0 - 4.6, back = z0 - 9.6;
		piece('vn-basin', [
			[`water-${b}`, [box(5.4, 27.7, D, D + 0.03, back, quay)]],
			[g2, [box(5.4, 27.7, D, D + 0.14, quay - 0.12, quay + 0.08), ...[16.4, 20.6].map((x) => box(x - 0.25, x + 0.25, D, D + 0.24, quay - 2.8, quay))]]
		]);
		// Hero: a lighthouse whose beam sweeps the board. Continuous monitoring.
		const H = { x: 9.9, z: z0 - 7.6 };
		const rAt = (y: number) => 1.05 - ((y - 0.8) / 6.2) * 0.37;
		piece('vn-lighthouse', [
			[g2, [cyl(H.x, H.z, 1.5, D, D + 0.8), cyl(H.x, H.z, rAt(3.0) + 0.06, D + 3.0, D + 3.2), cyl(H.x, H.z, rAt(5.2) + 0.06, D + 5.2, D + 5.4), cyl(H.x, H.z, 1.0, D + 7.0, D + 7.18), cone(H.x, H.z, 0.8, 0.05, D + 8.1, D + 8.8)]],
			[g, [cone(H.x, H.z, 1.05, 0.68, D + 0.8, D + 7.0), cyl(H.x, H.z, 0.6, D + 7.18, D + 8.1)]]
		]);
		mover({
			id: 'vn-lamp',
			parts: [{ solids: [cyl(0, 0, 0.32, -0.3, 0.3)], material: `glow-${b}` }],
			at: { x: H.x, y: D + 7.65, z: H.z },
			move: (w) => ({ bright: 0.8 + 0.2 * Math.sin(w.t * 0.8) })
		});
		mover({
			id: 'vn-beam',
			parts: [{ solids: [hexa([[0.3, -0.1, 0.14], [12, -0.22, 1.3], [12, -0.22, -1.3], [0.3, -0.1, -0.14], [0.3, 0.12, 0.14], [12, 0.26, 1.3], [12, 0.26, -1.3], [0.3, 0.12, -0.14]])], material: `beam-${b}` }],
			at: { x: H.x, y: D + 7.65, z: H.z },
			move: (w) => ({ yaw: w.t * 0.3 })
		});
		// Renewal sounds the horn: rings go out from the lamp.
		for (let i = 0; i < 2; i++)
			mover({
				id: `vn-horn-${i}`,
				parts: [{ solids: [cyl(0, 0, 1, -0.02, 0.02, 16)], material: `ring-${b}` }],
				at: { x: H.x, y: D + 7.65, z: H.z },
				move: (w) => {
					const s = w.since('horn') - i * 0.35;
					if (s < 0 || s > 1.8) return null;
					const k = 1 + span(s, 0, 1.8) * 8;
					return { sx: k, sz: k, bright: 1 - span(s, 0.4, 1.8) };
				}
			});
		mark({ id: 'vn-lighthouse', board: b, name: 'Lighthouse', means: 'Continuous monitoring: its beam sweeps every vendor. Renewal sounds its horn.', plays: ['horn'], x: H.x, z: H.z, r: 1.6, h: 9 });

		// A container crane over the water.
		const K = { x: 6.6, z: z0 - 5.6 };
		piece('vn-crane', [
			[g, place([box(-0.75, -0.55, 0, 4.0, 0.9, 1.1), box(0.55, 0.75, 0, 4.0, 0.9, 1.1), box(-0.75, -0.55, 0, 4.0, -1.1, -0.9), box(0.55, 0.75, 0, 4.0, -1.1, -0.9), box(-0.6, 0.6, 4.75, 5.4, 1.2, 2.2)], K.x, D, K.z)],
			[g2, place([box(-0.85, 0.85, 4.0, 4.4, -1.2, 1.2), box(-0.35, 0.35, 4.4, 4.75, -3.8, 2.4)], K.x, D, K.z)]
		]);
		mover({
			id: 'vn-trolley',
			parts: [
				{ solids: [box(-0.4, 0.4, -0.3, 0, -0.35, 0.35)], material: `soft-${b}` },
				{ solids: [box(-0.03, 0.03, -1.7, -0.3, -0.03, 0.03), box(-0.4, 0.4, -2.2, -1.7, -0.6, 0.6)], material: g2 }
			],
			at: { x: K.x, y: D + 4.4, z: K.z },
			move: (w) => ({ z: -1.0 - 2.2 * Math.cos(w.t * 0.42) })
		});
		mark({ id: 'vn-crane', board: b, name: 'Container crane', means: 'Cargo coming in from vendors: what you take on when you sign one.', plays: [], x: K.x, z: K.z, r: 1.4, h: 5.4 });

		// Ships: one for each vendor held. Signing brings one in to dock;
		// offboarding sends it out; one nobody offboarded rusts and dims.
		const hull: Solid[] = [
			hexa([[-1.5, -0.15, 0.5], [1.5, -0.15, 0.5], [1.5, -0.15, -0.5], [-1.5, -0.15, -0.5], [-1.7, 0.45, 0.75], [1.7, 0.45, 0.75], [1.7, 0.45, -0.75], [-1.7, 0.45, -0.75]]),
			loft([[-1.5, -0.5], [-2.3, 0], [-1.5, 0.5]], -0.1, 0.45, [[-1.7, -0.75], [-2.5, 0], [-1.7, 0.75]])
		];
		BERTHS.forEach((bx, i) =>
			mover({
				id: `vn-ship-${i}`,
				parts: [
					{ solids: hull, material: g },
					{ solids: [box(0.4, 1.3, 0.45, 1.05, -0.5, 0.5), box(-1.4, -0.5, 0.45, 0.85, -0.45, 0.45), box(-0.4, 0.3, 0.45, 0.85, -0.45, 0.45), box(-0.6, -0.52, 0.45, 1.9, -0.04, 0.04)], material: g2 },
					{ solids: [box(0.36, 0.4, 0.75, 0.92, -0.4, 0.4)], material: `soft-${b}` }
				],
				at: { x: bx, y: D + 0.12, z: z0 - 6.1 },
				move: (w) => {
					const berth = w.berths[i];
					if (!berth) return null;
					const bob = Math.sin(w.t * 0.9 + i * 2) * 0.04;
					const rust = 1 - 0.6 * berth.rust;
					if (berth.held) {
						const k = span(berth.age, 0, 2.6);
						return { x: (1 - k) * (31 - bx), y: bob, roll: Math.sin(w.t * 0.7 + i) * 0.02 + berth.rust * 0.06, bright: rust * Math.min(1, 0.3 + k) };
					}
					if (berth.age > 2.6) return null;
					const k = span(berth.age, 0, 2.6);
					return { z: -3.2 * k, yaw: 0.5 * k, y: bob, bright: rust * (1 - k) };
				}
			})
		);
		mark({ id: 'vn-docks', board: b, name: 'Docks', means: 'Each vendor you hold is a ship tied up here. Signing brings one in; offboarding sends it out; one kept too long rusts.', plays: ['sign', 'offboard'], x: 18.5, z: z0 - 6.1, r: 5, h: 2 });

		// The harbor master's office: the risk register is its manifest board.
		const O = { x: 1.3, z: z0 - 6.5 };
		piece('vn-office', [
			[g, place([box(-1.2, 1.2, 0, 1.6, -1.0, 1.0)], O.x, D, O.z)],
			[g2, place([box(-0.9, 0.9, 1.6, 2.8, -0.8, 0.8), box(-1.05, 1.05, 2.8, 2.95, -0.95, 0.95), box(0.8, 0.86, 2.95, 4.0, -0.03, 0.03)], O.x, D, O.z)]
		]);
		const MB = { x: 1.6, z: z0 - 3.0 };
		piece('vn-manifest', [[g2, place([box(-1.15, -1.03, 0, 2.05, -0.05, 0.05), box(1.03, 1.15, 0, 2.05, -0.05, 0.05), box(-1.1, 1.1, 0.6, 2.05, -0.06, 0.04)], MB.x, D, MB.z)]]);
		for (let i = 0; i < 5; i++)
			mover({
				id: `vn-row-${i}`,
				parts: [{ solids: [box(-0.95, 0.95, 0, 0.13, 0.04, 0.09)], material: `glow-${b}` }],
				at: { x: MB.x, y: D + 1.8 - i * 0.26, z: MB.z },
				move: (w) => {
					const lit = i === 0 || i <= w.held;
					const flash = i === w.held && w.since('sign') < 1.4 ? 0.5 * (1 + Math.cos(w.since('sign') * 12)) : 0;
					return { bright: lit ? Math.min(1, 0.85 + flash) : 0.12 };
				}
			});
		mark({ id: 'vn-office', board: b, name: 'Harbor master’s office', means: 'The Risk Register Draft is played beside it. Its manifest board lists each vendor held.', plays: ['sign'], x: O.x, z: O.z, r: 1.3, h: 4 });

		// Buy: a storefront with crates arriving. Build: scaffolding and a workbench.
		const F = { x: 12.6, z: z0 - 2.9 };
		piece('vn-store', [
			[g, place([box(-1.2, 1.2, 0, 1.7, -0.8, 0.8)], F.x, D, F.z)],
			[g2, place([hexa([[-1.3, 1.45, 1.25], [1.3, 1.45, 1.25], [1.3, 1.72, 0.8], [-1.3, 1.72, 0.8], [-1.3, 1.52, 1.25], [1.3, 1.52, 1.25], [1.3, 1.79, 0.8], [-1.3, 1.79, 0.8]]), box(-0.9, 0.9, 1.8, 2.2, 0.6, 0.72)], F.x, D, F.z)]
		]);
		for (let i = 0; i < 2; i++)
			mover({
				id: `vn-delivery-${i}`,
				parts: [{ solids: [box(-0.22, 0.22, 0, 0.44, -0.22, 0.22)], material: g2 }],
				at: { x: F.x + 0.7, y: D, z: F.z + 1.15 },
				move: (w) => {
					const s = (w.t + i * 3.5) % 7;
					return { x: 2.6 * (1 - span(s, 0, 2.4)), bright: 1 - span(s, 5.2, 6.6) };
				}
			});
		mark({ id: 'vn-store', board: b, name: 'Storefront', means: 'The Buy route: vendors and contracts, with crates arriving.', plays: [], x: F.x, z: F.z, r: 1.4, h: 2.2 });
		const W = { x: 13.0, z: z0 + 3.0 };
		piece('vn-scaffold', [
			[g, place([box(-0.9, 0.5, 0, 1.2, -0.7, 0.7)], W.x, D, W.z)],
			[g2, place([
				...[[-1.2, -0.95], [0.8, -0.95], [-1.2, 0.95], [0.8, 0.95]].map(([x, zz]) => box(x - 0.05, x + 0.05, 0, 2.4, zz - 0.05, zz + 0.05)),
				...[1.2, 2.3].flatMap((y) => [box(-1.25, 0.85, y, y + 0.06, 0.75, 1.02), box(-1.25, 0.85, y + 0.48, y + 0.53, 0.97, 1.02)]),
				box(1.2, 2.4, 0.7, 0.8, -0.45, 0.45), box(1.25, 1.31, 0, 0.7, -0.4, -0.34), box(2.29, 2.35, 0, 0.7, -0.4, -0.34), box(1.25, 1.31, 0, 0.7, 0.34, 0.4), box(2.29, 2.35, 0, 0.7, 0.34, 0.4), box(1.35, 1.6, 0.8, 1.0, -0.2, 0.2)
			], W.x, D, W.z)]
		]);
		mark({ id: 'vn-scaffold', board: b, name: 'Scaffolding and workbench', means: 'The Build route: running it yourself, one fewer vendor.', plays: [], x: W.x + 0.5, z: W.z, r: 1.8, h: 2.5 });
	}

	// ── 04 · Production: a city at night ─────────────────────────────────
	{
		const b = 'production', g = `glass-${b}`, g2 = `glass2-${b}`, z0 = 0;
		const { piece, mover, mark } = on(FRAMES[b]);
		// Hero: a skyline whose lit windows show uptime. In an incident one
		// district goes dark, then comes back block by block.
		const TOWERS: [number, number, number, number, number, number][] = [
			[18.6, 20.4, -8.6, -5.2, 4.6, 0], [16.7, 18.3, -9.2, -6.0, 6.4, 0],
			[14.5, 16.3, -8.0, -4.8, 5.6, 1], [12.1, 14.1, -9.4, -5.6, 9.2, 1],
			[10.1, 11.7, -8.4, -5.0, 7.2, 2], [8.4, 9.8, -9.0, -6.2, 5.0, 2],
			[6.2, 8.0, -8.2, -4.8, 6.0, 3]
		];
		// Winter: every tower wrapped like a present, ribbon both ways and a bow on top.
		if (snowy)
			piece('pr-bows', [
				[
					'ribbon',
					TOWERS.flatMap(([x0, x1, a, c, h]) => {
						// Strips on the outside of each face, a cross on the roof, a bow on the cap.
						const cx = (x0 + x1) / 2, cz = z0 + (a + c) / 2, za = z0 + a, zc = z0 + c;
						const roof = D + h, cap = D + h + 0.35, w = 0.11, t = 0.05;
						return [
							box(cx - w, cx + w, D, roof, zc, zc + t),
							box(cx - w, cx + w, D, roof, za - t, za),
							box(x0 - t, x0, D, roof, cz - w, cz + w),
							box(x1, x1 + t, D, roof, cz - w, cz + w),
							box(cx - w, cx + w, roof, roof + t, za, zc),
							box(x0, x1, roof, roof + t, cz - w, cz + w),
							box(cx - 0.55, cx - 0.12, cap, cap + 0.42, cz - 0.15, cz + 0.15),
							box(cx + 0.12, cx + 0.55, cap, cap + 0.42, cz - 0.15, cz + 0.15),
							box(cx - 0.13, cx + 0.13, cap, cap + 0.24, cz - 0.13, cz + 0.13)
						];
					})
				]
			]);
		piece('pr-skyline', [
			[g, TOWERS.map(([x0, x1, a, c, h]) => box(x0, x1, D, D + h, z0 + a, z0 + c))],
			[g2, [
				...TOWERS.map(([x0, x1, a, c, h]) => box(x0 + 0.25, x1 - 0.25, D + h, D + h + 0.35, z0 + a + 0.25, z0 + c - 0.25)),
				box(13.05, 13.15, D + 9.55, D + 10.8, z0 - 7.55, z0 - 7.45)
			]]
		]);
		const ROW = 0.7;
		const rows: Solid[][][] = [[], [], [], []];
		for (const [x0, x1, , c, h, d] of TOWERS)
			for (let r = 0; 0.9 + r * ROW < h - 0.5; r++) {
				const y = D + 0.9 + r * ROW;
				(rows[d][r] ??= []).push(box(x0 + 0.2, x1 - 0.2, y, y + 0.22, z0 + c + 0.01, z0 + c + 0.06));
			}
		rows.forEach((dist, d) =>
			dist.forEach((solids, r) =>
				mover({
					id: `pr-win-${d}-${r}`,
					parts: [{ solids, material: `soft-${b}` }],
					at: { x: 0, y: 0, z: 0 },
					move: (w) => {
						const s = w.since('incident');
						const out = (w.count('incident') - 1) % 4 === d && s < 4;
						if (!out) return { bright: 1 };
						const back = span(s, 1.0 + r * 0.22, 1.3 + r * 0.22);
						return { bright: 0.06 + 0.94 * back };
					}
				})
			)
		);
		mark({ id: 'pr-skyline', board: b, name: 'Skyline', means: 'Production: its lit windows are uptime. An incident darkens a district until it recovers.', plays: ['incident'], x: 13.3, z: z0 - 7, r: 7.2, h: 10.8 });

		// A power substation.
		const P = { x: 0.5, z: z0 - 6.0 };
		piece('pr-substation', [
			[g2, place([box(-1.9, 1.9, 0, 0.12, -1.6, 1.6), box(-1.3, -0.2, 0.12, 1.2, -0.8, 0.6), box(0.2, 1.3, 0.12, 1.2, -0.8, 0.6), box(-0.15, 0.15, 0, 4.6, -1.35, -1.05), box(-1.1, 1.1, 4.2, 4.35, -1.27, -1.13)], P.x, D, P.z)],
			[g, place([
				box(-1.9, 1.9, 0.12, 0.7, 1.55, 1.6), box(-1.9, 1.9, 0.12, 0.7, -1.6, -1.55), box(-1.9, -1.85, 0.12, 0.7, -1.55, 1.55), box(1.85, 1.9, 0.12, 0.7, -1.55, 1.55),
				...[-0.95, -0.55, 0.55, 0.95].map((x) => cyl(x, -0.1, 0.1, 1.2, 1.6))
			], P.x, D, P.z)],
			[g2, [box(1.6, 6.2, D + 4.24, D + 4.3, z0 - 7.25, z0 - 7.19)]]
		]);
		mark({ id: 'pr-substation', board: b, name: 'Power substation', means: 'What keeps the city running: the infrastructure every service shares.', plays: [], x: P.x, z: P.z, r: 2, h: 4.6 });

		// A status billboard: uptime bars that drop in an incident.
		const B = { x: 4.4, z: z0 - 3.2 };
		piece('pr-billboard', [[g2, place([box(-1.25, -1.1, 0, 2.05, -0.05, 0.05), box(1.1, 1.25, 0, 2.05, -0.05, 0.05), box(-1.45, 1.45, 2.0, 3.55, -0.1, 0.0)], B.x, D, B.z)]]);
		[1.0, 0.92, 1.05, 0.86, 0.98].forEach((h, i) =>
			mover({
				id: `pr-bar-${i}`,
				parts: [{ solids: [box(-0.16, 0.16, 0, 1, 0, 0.05)], material: `glow-${b}` }],
				at: { x: B.x - 1.0 + i * 0.5, y: D + 2.12, z: B.z },
				move: (w) => {
					const s = w.since('incident');
					const drop = s < 4 ? pulse(s, 0, 0.4, 1.4 + i * 0.15, 2.6 + i * 0.15) : 0;
					return { sy: Math.max(0.08, h * 1.15 * (1 - 0.85 * drop) + Math.sin(w.t * 0.5 + i) * 0.03) };
				}
			})
		);
		mark({ id: 'pr-billboard', board: b, name: 'Status billboard', means: 'Uptime at a glance. Its bars drop in an incident and climb back.', plays: ['incident'], x: B.x, z: B.z, r: 1.5, h: 3.6 });

		// A bridge back toward the harbor, across the spiral's corner to the
		// Vendor Network. Vendor Down! raises its middle; repair drones work on
		// it until the co-op round is over.
		const BV = 6.0, uN = -6.2, gap0 = -3.8, gap1 = -1.7, uS = 1.6;
		piece('pr-bridge', [
			[g2, [
				box(uN, gap0, D, D + 0.25, BV - 0.7, BV + 0.7), box(gap1, uS, D, D + 0.25, BV - 0.7, BV + 0.7),
				...[gap0 - 0.25, gap1 + 0.25].flatMap((u) => [box(u - 0.1, u + 0.1, D, D + 2.6, BV - 0.85, BV - 0.65), box(u - 0.1, u + 0.1, D, D + 2.6, BV + 0.65, BV + 0.85), box(u - 0.1, u + 0.1, D + 2.4, D + 2.6, BV - 0.85, BV + 0.85)])
			]],
			[g, [uN, gap1].flatMap((u0, k) => {
				const u1 = k ? uS : gap0;
				return [box(u0, u1, D + 0.25, D + 0.75, BV - 0.72, BV - 0.66), box(u0, u1, D + 0.25, D + 0.75, BV + 0.66, BV + 0.72)];
			})]
		]);
		const closed = (w: WorldState) => pulse(w.since('vendor-down'), 0, 0.7, 4.2, 5.0);
		mover({
			id: 'pr-leaf',
			parts: [{ solids: [box(-(gap1 - gap0), 0, -0.25, 0, -0.7, 0.7)], material: g }],
			at: { x: gap1, y: D + 0.25, z: BV },
			move: (w) => ({ roll: -1.05 * closed(w) })
		});
		for (let i = 0; i < 2; i++) {
			const at = { x: (gap0 + gap1) / 2, y: D + 1.5, z: BV };
			const move = (w: WorldState): Pose | null => {
				const k = span(w.since('vendor-down'), 0.6, 1.4) * (1 - span(w.since('vendor-down'), 4.0, 4.8));
				if (k < 0.01) return null;
				const a = w.t * 1.1 + i * Math.PI;
				return { x: Math.cos(a) * 0.7, z: Math.sin(a) * 1.1, y: Math.sin(w.t * 2.3 + i) * 0.12 + (1 - k) * 2, yaw: -a, bright: k };
			};
			if (!bat(mover, `pr-drone-${i}`, b, at, move))
				mover({
					id: `pr-drone-${i}`,
					parts: [
						{ solids: [box(-0.25, 0.25, -0.06, 0.06, -0.25, 0.25)], material: g2 },
						{ solids: [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]].map(([x, zz]) => cyl(x, zz, 0.15, 0.06, 0.09)), material: `glow-${b}` }
					],
					at,
					move: (w) => {
						const p = move(w);
						return p && { ...p, yaw: 0 };
					}
				});
		}
		mark({ id: 'pr-bridge', board: b, name: 'Bridge to the harbor', means: 'Production depends on its vendors. Vendor Down! raises it while repair drones work.', plays: ['vendor-down'], x: (gap0 + gap1) / 2, z: BV, r: 1.2, h: 2.6 });

		// Normal rotation: a clock tower with a pager on top.
		const CT = { x: 14.4, z: z0 - 2.9 };
		piece('pr-clock', [
			[g, place([box(-0.5, 0.5, 0, 3.4, -0.5, 0.5), disc(0, 3.95, 0.42, 0.65, 0.69)], CT.x, D, CT.z)],
			[g2, place([box(-0.65, 0.65, 3.4, 4.5, -0.65, 0.65), box(-0.32, 0.32, 4.5, 4.85, -0.22, 0.22), box(0.18, 0.24, 4.85, 5.3, -0.03, 0.03)], CT.x, D, CT.z)]
		]);
		mover({ id: 'pr-minute', parts: [{ solids: [box(-0.03, 0.03, 0, 0.36, 0, 0.03)], material: `glow-${b}` }], at: { x: CT.x, y: D + 3.95, z: CT.z + 0.7 }, move: (w) => ({ roll: -w.t * 0.12 }) });
		mover({ id: 'pr-hour', parts: [{ solids: [box(-0.035, 0.035, 0, 0.24, 0, 0.03)], material: `glow-${b}` }], at: { x: CT.x, y: D + 3.95, z: CT.z + 0.73 }, move: (w) => ({ roll: -w.t * 0.01 - 1.2 }) });
		mover({
			id: 'pr-pager',
			parts: [{ solids: [box(-0.2, 0.2, -0.08, 0.08, 0, 0.04)], material: `glow-${b}` }],
			at: { x: CT.x, y: D + 4.68, z: CT.z + 0.22 },
			move: (w) => {
				const s = w.since('incident');
				return { bright: s < 1.8 ? (Math.sin(s * 11) > 0 ? 1 : 0.2) : 0.25 };
			}
		});
		mark({ id: 'pr-clock', board: b, name: 'Clock tower', means: 'The Normal rotation route: business as usual, with the pager on top.', plays: ['incident'], x: CT.x, z: CT.z, r: 0.8, h: 5.3 });

		// Incident commander: a command tent with screens, inside the loop.
		const CM = { x: 13.0, z: z0 + 3.0 };
		piece('pr-tent', [
			[g2, place([gable(1.3, -1.0, 1.0, 0, 1.7), box(-0.7, 0.7, 0.5, 0.58, 1.15, 1.6), ...[-0.62, 0.62].map((x) => box(x - 0.04, x + 0.04, 0, 0.75, 1.5, 1.56))], CM.x, D, CM.z)],
			[`screen-${b}`, place([-0.62, 0.62].map((x) => box(x - 0.42, x + 0.42, 0.75, 1.3, 1.5, 1.55)), CM.x, D, CM.z)]
		]);
		mark({ id: 'pr-tent', board: b, name: 'Command tent', means: 'The Incident commander route: leading the response, screens and all.', plays: [], x: CM.x, z: CM.z + 0.3, r: 1.5, h: 1.8 });
	}

	// ── 05 · The AI Frontier: a construction frontier ────────────────────
	// Across the middle of the spiral. Its loop bulges toward the Workstation
	// (−z here), so its hero strip (+z) is the heart of the spiral. The east
	// end of the strip stays clear: the path runs down it to The Exit.
	{
		const b = 'ai', g = `glass-${b}`, g2 = `glass2-${b}`, gh = `ghost-${b}`;
		const { piece, mover, mark } = on(FRAMES[b]);
		// Hero: an unfinished glass tower, and the autonomous tower crane
		// building it.
		const T = { x: 14.5, z: 5.6 };
		piece('ai-tower', [
			[g, place([box(-1.6, 1.6, 0, 5.4, -1.6, 1.6)], T.x, D, T.z)],
			[g2, place([
				...[0.9, 1.8, 2.7, 3.6, 4.5, 5.4].map((y) => box(-1.66, 1.66, y, y + 0.08, -1.66, 1.66)),
				...[[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]].map(([x, zz]) => box(x - 0.1, x + 0.1, 5.4, 8.1, zz - 0.1, zz + 0.1)),
				box(-1.6, 0.2, 7.0, 7.1, -1.6, 1.6)
			], T.x, D, T.z)],
			[gh, place([box(-1.6, 1.6, 5.4, 8.1, -1.6, 1.6)], T.x, D, T.z)]
		]);
		const MAST = { x: 9.5, z: 6.4, top: D + 10.5 };
		piece('ai-crane', [[g2, [box(MAST.x - 0.9, MAST.x + 0.9, D, D + 0.4, MAST.z - 0.9, MAST.z + 0.9), box(MAST.x - 0.3, MAST.x + 0.3, D + 0.4, MAST.top, MAST.z - 0.3, MAST.z + 0.3)]]]);
		// The ghost of a building that doesn't exist, on an empty lot, with a
		// crate addressed to it: a package name an AI invented.
		const LOT = { x: 3.8, z: 6.0 };
		piece('ai-lot', [
			[g2, [box(LOT.x - 1.6, LOT.x + 1.6, D, D + 0.05, LOT.z - 1.4, LOT.z + 1.4)]],
			[gh, [box(LOT.x - 1.3, LOT.x + 1.3, D + 0.05, D + 3.2, LOT.z - 1.1, LOT.z + 1.1), ...place([gable(1.3, -1.1, 1.1, 0, 1.0)], LOT.x, D + 3.2, LOT.z)]],
			[g, [box(LOT.x - 0.3, LOT.x + 0.3, D + 0.05, D + 0.65, LOT.z - 0.3, LOT.z + 0.3)]]
		]);
		const toward = (x: number, z: number) => Math.atan2(-(z - MAST.z), x - MAST.x);
		const reachTo = { yaw: toward(LOT.x, LOT.z), d: Math.hypot(LOT.x - MAST.x, LOT.z - MAST.z) };
		const idle = { yaw: toward(T.x, T.z), d: Math.hypot(T.x - MAST.x, T.z - MAST.z) };
		/** Where the crane is: its slew, the trolley's reach and the hook's drop. */
		const crane = (w: WorldState) => {
			const k = pulse(w.since('slop'), 0, 1.1, 2.6, 3.8);
			const yaw = idle.yaw + Math.sin(w.t * 0.12) * 0.45 * (1 - k) + (reachTo.yaw - idle.yaw) * k;
			const d = idle.d + Math.sin(w.t * 0.09) * 1.2 * (1 - k) + (reachTo.d - idle.d) * k;
			const drop = 3.2 + (MAST.top - D - 0.7 - 3.2) * span(w.since('slop'), 0.9, 1.7) * (1 - span(w.since('slop'), 2.6, 3.4));
			return { yaw, d, drop };
		};
		mover({
			id: 'ai-jib',
			parts: [
				{ solids: [box(-0.45, 0.45, 0, 0.3, -0.45, 0.45), box(0, 8.0, 0.3, 0.6, -0.18, 0.18), box(-3.2, 0, 0.3, 0.6, -0.2, 0.2), box(-3.2, -2.4, -0.4, 0.3, -0.35, 0.35), box(-0.12, 0.12, 0.6, 2.2, -0.12, 0.12)], material: g2 },
				{ solids: [box(0.3, 0.9, -0.6, 0.1, 0.3, 0.8)], material: g }
			],
			at: { x: MAST.x, y: MAST.top, z: MAST.z },
			move: (w) => ({ yaw: crane(w).yaw })
		});
		const atReach = (w: WorldState) => {
			const c = crane(w);
			return { x: Math.cos(c.yaw) * c.d, z: -Math.sin(c.yaw) * c.d, c };
		};
		mover({
			id: 'ai-trolley',
			parts: [{ solids: [box(-0.3, 0.3, 0, 0.3, -0.3, 0.3)], material: `soft-${b}` }],
			at: { x: MAST.x, y: MAST.top, z: MAST.z },
			move: (w) => {
				const r = atReach(w);
				return { x: r.x, z: r.z, yaw: r.c.yaw };
			}
		});
		mover({
			id: 'ai-cable',
			parts: [{ solids: [box(-0.03, 0.03, -1, 0, -0.03, 0.03)], material: g2 }],
			at: { x: MAST.x, y: MAST.top, z: MAST.z },
			move: (w) => {
				const r = atReach(w);
				return { x: r.x, z: r.z, sy: r.c.drop };
			}
		});
		mover({
			id: 'ai-hook',
			parts: [{ solids: [box(-0.2, 0.2, -0.3, 0, -0.2, 0.2)], material: `soft-${b}` }],
			at: { x: MAST.x, y: MAST.top, z: MAST.z },
			move: (w) => {
				const r = atReach(w);
				return { x: r.x, z: r.z, y: -r.c.drop };
			}
		});
		mover({
			id: 'ai-crate-glow',
			parts: [{ solids: [box(-0.22, 0.22, 0, 0.44, -0.22, 0.22)], material: `glow-${b}` }],
			at: { x: LOT.x, y: D + 0.13, z: LOT.z },
			move: (w) => {
				const s = w.since('slop');
				return s < 4 ? { bright: pulse(s, 1.2, 1.6, 2.6, 3.6) } : null;
			}
		});
		mark({ id: 'ai-tower', board: b, name: 'Unfinished tower and crane', means: 'The AI Frontier, still being built. When an AI invents a package name, the crane reaches for a crate addressed to an empty lot.', plays: ['slop'], x: (T.x + MAST.x) / 2, z: (T.z + MAST.z) / 2, r: 3.4, h: 11 });
		mark({ id: 'ai-lot', board: b, name: 'Empty lot', means: 'The ghost of a building that doesn’t exist: where a package name an AI invented points.', plays: ['slop'], x: LOT.x, z: LOT.z, r: 1.6, h: 4.2 });

		// Relay antennas for MCP servers.
		for (const [i, A] of [{ x: 19.2, z: 7.8 }, { x: 0.2, z: 8.2 }].entries()) {
			piece(`ai-antenna-${i}`, [
				[g2, place([box(-0.4, 0.4, 0, 0.3, -0.4, 0.4), cone(0, 0, 0.14, 0.06, 0.3, 4.2)], A.x, D, A.z)],
				[`ghost-${b}`, place([2.4, 3.0, 3.6].map((y, k) => cyl(0, 0, 0.5 - k * 0.12, y, y + 0.04)), A.x, D, A.z)]
			]);
			mover({
				id: `ai-blink-${i}`,
				parts: [{ solids: [box(-0.09, 0.09, 0, 0.18, -0.09, 0.09)], material: `glow-${b}` }],
				at: { x: A.x, y: D + 4.2, z: A.z },
				move: (w) => ({ bright: ((w.t + i * 1.5) % 3) < 0.35 ? 1 : 0.18 })
			});
			mark({ id: `ai-antenna-${i}`, board: b, name: 'Relay antenna', means: 'An MCP server: how agents reach the tools and data around them.', plays: [], x: A.x, z: A.z, r: 0.6, h: 4.4 });
		}

		// The Hosted model route: a drone pad where models are delivered.
		const DP = { x: 11.2, z: 2.8 };
		piece('ai-pad', [
			[g2, [cyl(DP.x, DP.z, 1.1, D, D + 0.12)]],
			[`ghost-${b}`, [cyl(DP.x, DP.z, 0.8, D + 0.12, D + 0.14, 12)]]
		]);
		const droneAt = { x: DP.x, y: D + 0.55, z: DP.z };
		const droneMove = (w: WorldState): Pose => {
			const s = w.t % 16;
			const high = 1 - pulse(s, 4, 7, 9.5, 12.5);
			return { y: high * 2.6 + Math.sin(w.t * 1.7) * 0.05, x: Math.sin(w.t * 0.3) * 0.6 * high, yaw: w.t * 0.2 };
		};
		if (!bat(mover, 'ai-drone', b, droneAt, droneMove, 1.4))
			mover({
				id: 'ai-drone',
				parts: [
					{ solids: [box(-0.3, 0.3, -0.08, 0.08, -0.3, 0.3), box(-0.22, 0.22, -0.42, -0.08, -0.22, 0.22)], material: g2 },
					{ solids: [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]].map(([x, zz]) => cyl(x, zz, 0.17, 0.08, 0.11)), material: `glow-${b}` }
				],
				at: droneAt,
				move: droneMove
			});
		mark({ id: 'ai-pad', board: b, name: 'Drone pad', means: 'The Hosted model route: where models are delivered. A model is a vendor too.', plays: [], x: DP.x, z: DP.z, r: 1.2, h: 3.2 });

		// The Your own agents route: small agent robots wearing ID badges,
		// inside its loop. A badge flashes when it is checked.
		for (const [i, A] of [{ x: 11.9, z: -3.2 }, { x: 14.2, z: -3.5 }].entries()) {
			mover({
				id: `ai-agent-${i}`,
				parts: [
					{ solids: [box(-0.18, -0.06, 0, 0.35, -0.08, 0.08), box(0.06, 0.18, 0, 0.35, -0.08, 0.08), box(-0.25, 0.25, 0.35, 0.95, -0.18, 0.18), box(-0.03, 0.03, 1.3, 1.5, -0.03, 0.03)], material: g2 },
					{ solids: [box(-0.2, 0.2, 0.98, 1.3, -0.18, 0.18)], material: g }
				],
				at: { x: A.x, y: D, z: A.z },
				move: (w) => ({ yaw: Math.sin(w.t * 0.35 + i * 2) * 0.6 })
			});
			mover({
				id: `ai-badge-${i}`,
				// Centred on itself, so it swells in place when it flashes.
				parts: [{ solids: [box(-0.1, 0.1, -0.1, 0.1, 0.18, 0.22)], material: `glow-${b}` }],
				at: { x: A.x, y: D + 0.7, z: A.z },
				move: (w) => {
					const s = w.since('badge');
					const flash = s < 1.8;
					const k = flash ? 1 + 1.2 * pulse(s, 0, 0.25, 1.4, 1.8) : 1;
					return { yaw: Math.sin(w.t * 0.35 + i * 2) * 0.6, bright: flash ? (Math.sin(s * 12) > 0 ? 1 : 0.35) : 0.5, sx: k, sy: k, sz: k };
				}
			});
			mark({ id: `ai-agent-${i}`, board: b, name: 'Agent', means: 'An AI agent at work. Its ID badge flashes when it is checked.', plays: ['badge'], x: A.x, z: A.z, r: 0.5, h: 1.5 });
		}
	}

	// ── Start: two ways in ────────────────────────────────────────────────
	{
		const b = 'start', g = `glass-${b}`, g2 = `glass2-${b}`;
		// The Certification Track: a campus gate. The Entry-Level Track: a help desk.
		const CG = { x: START.x + 3.4, z: START.z - 8.2 };
		piece('st-campus', [
			[g, place([box(-1.6, -1.15, 0.25, 2.8, -0.25, 0.25), box(1.15, 1.6, 0.25, 2.8, -0.25, 0.25), disc(0, 3.42, 0.17, 0.42, 0.46)], CG.x, D, CG.z)],
			[g2, place([box(-1.75, -1.0, 0, 0.25, -0.4, 0.4), box(1.0, 1.75, 0, 0.25, -0.4, 0.4), box(-1.9, 1.9, 2.8, 3.2, -0.42, 0.42), roofX(-1.9, 1.9, -0.42, 0.42, 3.2, 3.75)], CG.x, D, CG.z)]
		]);
		mark({ id: 'st-campus', board: b, name: 'Campus gate', means: 'The Certification Track: study first, for the widest choice of careers.', plays: [], x: CG.x, z: CG.z, r: 1.9, h: 3.8 });
		const HD = { x: START.x + 2.8, z: START.z + 3.0 };
		piece('st-helpdesk', [
			[g, place([box(-1.1, 1.1, 0, 1.6, -0.9, 0.9)], HD.x, D, HD.z, Math.PI)],
			[g2, place([box(-1.2, 1.2, 1.6, 1.75, -1.0, 1.0), box(-0.6, 0.6, 1.75, 2.2, 0.3, 0.38), box(-0.6, 0.6, 0.5, 0.6, -0.2, 0.3)], HD.x, D, HD.z, Math.PI)],
			[`screen-${b}`, place([box(-0.3, 0.3, 0.6, 0.98, -0.2, -0.15)], HD.x, D, HD.z, Math.PI)]
		]);
		mark({ id: 'st-helpdesk', board: b, name: 'Help desk', means: 'The Entry-Level Track: a junior role, paid from the first Release Day.', plays: [], x: HD.x, z: HD.z, r: 1.2, h: 2.2 });
	}

	// ── The Exit: two endings ─────────────────────────────────────────────
	{
		const b = 'exit', g = `glass-${b}`, g2 = `glass2-${b}`;
		// Founder: a launch pad and rocket. Stable Career: a house with a lit window.
		const LP = { x: EXIT.x - 4.8, z: EXIT.z + 3.0 };
		// The pad and its tower stay; the rocket is a mover, so it can lift off
		// when the last player is out (`launch`): everyone walks in (Board3D),
		// it shakes, lights up, and climbs out of sight.
		piece('ex-rocket', [
			[g2, [cyl(LP.x, LP.z, 1.5, D, D + 0.35), box(LP.x + 1.0, LP.x + 1.35, D + 0.35, D + 5.2, LP.z - 0.2, LP.z + 0.15), box(LP.x + 0.5, LP.x + 1.0, D + 3.0, D + 3.12, LP.z - 0.06, LP.z + 0.06), box(LP.x + 0.5, LP.x + 1.0, D + 4.2, D + 4.32, LP.z - 0.06, LP.z + 0.06)]]
		]);
		/** Seconds since lift-off began: −1 until it does. */
		const sinceLaunch = (w: WorldState) => (Number.isFinite(w.since('launch')) ? w.since('launch') : -1);
		/** How high the rocket is: still while they board, then faster and faster. */
		const climb = (s: number) => (s < LIFT ? 0 : (s - LIFT) ** 2 * 2.2);
		const shake = (s: number) => (s > LIFT - 0.8 && s < LIFT + 1.2 ? Math.sin(s * 60) * 0.04 : 0);
		mover({
			id: 'ex-ship',
			parts: [
				{ solids: ROCKET.body, material: g },
				{ solids: ROCKET.nose, material: g2 }
			],
			at: { x: LP.x, y: D, z: LP.z },
			move: (w) => {
				const s = sinceLaunch(w);
				return s < 0 ? {} : { y: climb(s), x: shake(s) };
			}
		});
		mover({
			id: 'ex-exhaust',
			parts: [{ solids: [cone(0, 0, 0.12, 0.38, -1, 0)], material: `glow-${b}` }],
			at: { x: LP.x, y: D + 0.6, z: LP.z },
			move: (w) => {
				const s = sinceLaunch(w);
				const lit = s < 0 ? 0 : span(s, LIFT - 0.8, LIFT);
				// A pilot light while it waits; a long flame at lift-off.
				return { y: climb(Math.max(0, s)), sy: 0.25 + lit * 3.5, sx: 1 + lit * 0.6, sz: 1 + lit * 0.6, bright: 0.4 + 0.6 * lit + (lit ? Math.sin(w.t * 30) * 0.1 : Math.sin(w.t * 0.9) * 0.15) };
			}
		});
		mark({ id: 'ex-rocket', board: b, name: 'Launch pad', means: 'Founder: a spin decides it, from a hard landing to a breakout.', plays: [], x: LP.x, z: LP.z, r: 1.6, h: 5.2 });
		const HS = { x: EXIT.x - 0.4, z: EXIT.z + 6.2 };
		piece('ex-house', [
			[g, place([box(-1.2, 1.2, 0, 1.5, -1.0, 1.0)], HS.x, D, HS.z, Math.PI)],
			[g2, place([roofX(-1.35, 1.35, -1.15, 1.15, 1.5, 2.45), box(0.5, 0.85, 1.8, 2.7, -0.6, -0.25), box(-0.25, 0.25, 0, 0.9, 1.0, 1.04), box(-0.95, -0.45, 0.6, 1.1, 1.0, 1.04)], HS.x, D, HS.z, Math.PI)],
			[`glow-${b}`, place([box(0.45, 0.95, 0.6, 1.1, 1.0, 1.05)], HS.x, D, HS.z, Math.PI)]
		]);
		/** A gold trace from the Exit's platform out to one of its endings. */
		const way = (a: { x: number; z: number }, to: { x: number; z: number }) => {
			const len = Math.hypot(to.x - a.x, to.z - a.z);
			return place([box(0, len, D, D + 0.05, -0.1, 0.1)], a.x, 0, a.z, Math.atan2(-(to.z - a.z), to.x - a.x));
		};
		piece('ex-ways', [['trace', [...way({ x: EXIT.x - 1.6, z: EXIT.z + 1.4 }, { x: LP.x + 1.1, z: LP.z - 1.0 }), ...way({ x: EXIT.x - 0.3, z: EXIT.z + 2.1 }, { x: HS.x, z: HS.z - 1.1 })]]]);
		mark({ id: 'ex-house', board: b, name: 'House with a lit window', means: 'Stable Career: a guaranteed payout, no spin.', plays: [], x: HS.x, z: HS.z, r: 1.4, h: 2.7 });
		// Winter: a wreath on each long side of the house, with a red bow: one over
		// the door, toward The Exit, and one on the side the overview sees.
		if (snowy) {
			const wy = D + 1.18;
			/** A wreath facing −z, round the origin. */
			const wreath = (): [string, Solid[]][] => [
				['wreath', standUp(annulus(0.2, 0.36, 14, 0.06), 0, wy, -0.07)],
				['ribbon', standUp([box(-0.15, -0.02, -0.04, 0.06, -0.38, -0.28), box(0.02, 0.15, -0.04, 0.06, -0.38, -0.28), box(-0.04, 0.04, -0.04, 0.07, -0.48, -0.3), box(-0.09, -0.04, -0.04, 0.06, -0.56, -0.36), box(0.04, 0.09, -0.04, 0.06, -0.56, -0.36)], 0, wy, -0.09)],
				['berry', standUp([[0.24, 0.12], [-0.26, 0.08], [0.1, 0.27], [-0.14, 0.25], [0.29, -0.1]].map(([x, y]) => box(x - 0.035, x + 0.035, -0.02, 0.05, y - 0.035, y + 0.035)), 0, wy, -0.1)]
			];
			piece('ex-wreath', [
				...wreath().map(([m, so]) => [m, place(so, HS.x, 0, HS.z - 1.0, 0)] as [string, Solid[]]),
				...wreath().map(([m, so]) => [m, place(so, HS.x, 0, HS.z + 1.0, Math.PI)] as [string, Solid[]])
			]);
		}
		// Halloween: bats circle the haunted house's roof.
		for (let i = 0; i < 3; i++)
			bat(mover, `ex-bat-${i}`, b, { x: HS.x, y: D + 3.3 + i * 0.35, z: HS.z }, (w) => {
				const a = w.t * (0.7 + i * 0.15) + (i * TAU) / 3;
				const r = 1.7 + i * 0.4;
				return { x: Math.cos(a) * r, z: -Math.sin(a) * r, y: Math.sin(w.t * 1.3 + i) * 0.2, yaw: a + Math.PI / 2 };
			}, 0.9);
	}

	// ── Halloween: witches overhead, and bats over every board ──────────
	if (spooky) {
		const B = boardSquare();
		const cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, half = (B.x1 - B.x0) / 2;
		// A witch on a broomstick, flying along +x: bristles behind, hat on top.
		const witch: Mover['parts'] = [
			{ solids: [box(-1.1, 1.0, 0, 0.07, -0.04, 0.04)], material: 'broom' },
			{ solids: [loft([[-1.1, -0.12], [-1.1, 0.12], [-1.55, 0.2], [-1.55, -0.2]], -0.14, 0.14)], material: 'bristle' },
			{
				solids: [
					hexa([[-0.4, 0.05, 0.28], [0.25, 0.05, 0.28], [0.25, 0.05, -0.28], [-0.4, 0.05, -0.28], [-0.12, 0.85, 0.16], [0.12, 0.85, 0.16], [0.12, 0.85, -0.16], [-0.12, 0.85, -0.16]]),
					box(-0.45, -0.05, 0.2, 0.75, -0.3, 0.3),
					cone(0, 0, 0.42, 0.4, 1.08, 1.12, 10),
					cone(0, 0, 0.2, 0.02, 1.12, 1.75, 8)
				],
				material: 'witch-robe'
			},
			{ solids: [box(-0.13, 0.13, 0.85, 1.1, -0.12, 0.12), box(0.13, 0.2, 0.92, 0.98, -0.03, 0.03), box(0.2, 0.55, 0.42, 0.5, -0.05, 0.05)], material: 'witch-skin' }
		];
		for (let i = 0; i < 2; i++)
			mover({
				id: `witch-${i}`,
				parts: witch,
				at: { x: cx, y: D + 9 + i * 1.6, z: cz },
				move: (w) => {
					const dir = i ? -1 : 1;
					const a = dir * w.t * 0.09 + i * Math.PI;
					const r = half * (0.82 - i * 0.22);
					// Heading along the circle: the tangent, the way it turns.
					return { x: Math.cos(a) * r, z: -Math.sin(a) * r, y: Math.sin(w.t * 0.7 + i) * 0.5, yaw: a + (dir * Math.PI) / 2, roll: dir * 0.12 };
				}
			});
		// Three bats over every board, looping lazily above it.
		for (const isl of ISLANDS) {
			if (isl.board === 'start' || isl.board === 'exit') continue;
			const bx = (isl.x0 + isl.x1) / 2, bz = (isl.z0 + isl.z1) / 2, r = Math.min(isl.x1 - isl.x0, isl.z1 - isl.z0) * 0.32;
			for (let i = 0; i < 3; i++)
				bat(mover, `flock-${isl.board}-${i}`, isl.board as Place, { x: bx, y: D + 4.5 + i * 0.9, z: bz }, (w) => {
					const a = w.t * (0.5 + i * 0.13) + (i * TAU) / 3 + bx * 0.1;
					const rr = r * (0.6 + 0.4 * Math.sin(w.t * 0.3 + i));
					return { x: Math.cos(a) * rr, z: -Math.sin(a) * rr * 0.7, y: Math.sin(w.t * 1.1 + i * 2) * 0.4, yaw: a + Math.PI / 2 };
				}, 1.1);
		}
	}

	// ── Winter: a steam train round the board ───────────────────────────
	// On a loop of track just outside the rim, all the way round, slowly.
	if (snowy) {
		const B = boardSquare();
		const OUT = 2.8, R = 4;
		const X0 = B.x0 - OUT, X1 = B.x1 + OUT, Z0 = B.z0 - OUT, Z1 = B.z1 + OUT;
		// The loop as points: straight sides, quarter circles at the corners.
		const pts: [number, number][] = [];
		const corner = (cx: number, cz: number, from: number) => {
			for (let k = 0; k <= 8; k++) {
				const a = from + (k / 8) * (Math.PI / 2);
				pts.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]);
			}
		};
		corner(X1 - R, Z0 + R, -Math.PI / 2);
		corner(X1 - R, Z1 - R, 0);
		corner(X0 + R, Z1 - R, Math.PI / 2);
		corner(X0 + R, Z0 + R, Math.PI);
		const cum = [0];
		for (let i = 1; i <= pts.length; i++) {
			const [ax, az] = pts[i - 1], [bx, bz] = pts[i % pts.length];
			cum.push(cum[i - 1] + Math.hypot(bx - ax, bz - az));
		}
		const LOOP = cum[pts.length];
		/** Where the loop is `s` metres round, and which way it heads. */
		const along = (s: number) => {
			s = ((s % LOOP) + LOOP) % LOOP;
			let i = 1;
			while (cum[i] < s) i++;
			const [ax, az] = pts[i - 1], [bx, bz] = pts[i % pts.length];
			const k = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
			return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, yaw: Math.atan2(-(bz - az), bx - ax) };
		};
		// The track: two rails and ties, segment by segment.
		const rails: Solid[] = [], ties: Solid[] = [];
		for (let i = 0; i < pts.length; i++) {
			const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
			const len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
			rails.push(...place([box(0, len, 0.08, 0.16, -0.5, -0.42), box(0, len, 0.08, 0.16, 0.42, 0.5)], ax, 0, az, yaw));
			for (let t = 0.4; t < len; t += 1.1) ties.push(...place([box(t - 0.12, t + 0.12, 0, 0.08, -0.7, 0.7)], ax, 0, az, yaw));
		}
		piece('train-track', [['tie', ties], ['rail', rails]]);
		const wheel = (x: number, r = 0.26) => [disc(x, r, r, 0.46, 0.54), disc(x, r, r, -0.54, -0.46)];
		const CARS: { at: number; parts: Mover['parts'] }[] = [
			{
				at: 0,
				parts: [
					{ solids: [pipe(0.78, 0, 0.42, -0.2, 1.35), cyl(1.05, 0, 0.13, 1.15, 1.75), box(-1.4, 1.55, 0.22, 0.38, -0.52, 0.52)], material: 'train-black' },
					{ solids: [box(-1.35, -0.2, 0.38, 1.6, -0.52, 0.52), box(-1.45, -0.1, 1.6, 1.74, -0.6, 0.6)], material: 'train-red' },
					{ solids: [cone(1.05, 0, 0.24, 0.16, 1.75, 1.95), box(0.25, 0.4, 1.2, 1.32, -0.18, 0.18), hexa([[1.55, 0.12, 0.5], [1.95, 0.12, 0.5], [1.95, 0.12, -0.5], [1.55, 0.12, -0.5], [1.55, 0.45, 0.45], [1.6, 0.45, 0.45], [1.6, 0.45, -0.45], [1.55, 0.45, -0.45]])], material: 'train-brass' },
					{ solids: [box(1.34, 1.42, 0.95, 1.15, -0.12, 0.12), box(-1.15, -0.45, 1.0, 1.35, 0.52, 0.55), box(-1.15, -0.45, 1.0, 1.35, -0.55, -0.52)], material: 'train-lamp' },
					{ solids: [...wheel(-0.9), ...wheel(0.1, 0.34), ...wheel(0.95, 0.34)], material: 'train-black' }
				]
			},
			{
				at: -3.1,
				parts: [
					{ solids: [box(-0.8, 0.8, 0.25, 1.05, -0.5, 0.5)], material: 'train-green' },
					{ solids: [box(-0.7, 0.7, 1.05, 1.2, -0.42, 0.42), ...wheel(-0.45, 0.22), ...wheel(0.45, 0.22)], material: 'train-black' }
				]
			},
			...[-5.9, -8.9].map((at) => ({
				at,
				parts: [
					{ solids: [box(-1.3, 1.3, 0.28, 1.3, -0.52, 0.52)], material: 'train-green' },
					{ solids: [box(-1.38, 1.38, 1.3, 1.44, -0.6, 0.6), box(-1.3, 1.3, 0.28, 0.4, -0.55, 0.55), ...wheel(-0.85, 0.22), ...wheel(0.85, 0.22)], material: 'train-black' },
					{ solids: [-0.9, -0.3, 0.3, 0.9].flatMap((x) => [box(x - 0.2, x + 0.2, 0.75, 1.08, 0.52, 0.55), box(x - 0.2, x + 0.2, 0.75, 1.08, -0.55, -0.52)]), material: 'train-lamp' }
				]
			}))
		];
		const SPEED = 2.2;
		CARS.forEach((car, i) =>
			mover({
				id: `train-${i}`,
				parts: car.parts,
				at: { x: 0, y: 0, z: 0 },
				move: (w) => {
					const p = along(w.t * SPEED + car.at);
					return { x: p.x, z: p.z, yaw: p.yaw };
				}
			})
		);
		// Steam from the stack, rising and drifting back.
		for (let i = 0; i < 6; i++)
			mover({
				id: `train-steam-${i}`,
				parts: [{ solids: [box(-0.3, 0.3, -0.3, 0.3, -0.3, 0.3)], material: 'mist-start' }],
				at: { x: 0, y: 0, z: 0 },
				move: (w) => {
					const age = (w.t * 0.5 + i / 6) % 1;
					const p = along(w.t * SPEED + 1.05 - age * 2.4);
					const k = 0.5 + age * 1.3;
					return { x: p.x, z: p.z, y: 2.0 + age * 2.2, yaw: p.yaw + age * 3, sx: k, sy: k, sz: k, bright: 1 - age };
				}
			});
	}

	// ── Space: UFOs, spacewalks, shooting stars and rocket launches ─────
	if (theme === 'space') for (const m of spaceMovers(D)) mover(m);

	// ── Winter: snow on every roof and ledge ────────────────────────────
	// Every flat top of a standing piece gets a cap, a little proud of its
	// edges; every pitched roof gets a layer of snow just above it, a touch
	// larger so its gable ends don't flicker against the roof's.
	if (snowy) {
		const caps: Solid[] = [];
		for (const [id, prop] of Object.entries(props)) {
			if (/^(train-|pr-bows|ex-wreath)/.test(id)) continue;
			for (const so of prop.solids) {
				const top = Math.max(...so.verts.map((v) => v.h));
				// Ground-level slabs (water, pads) stay as they are.
				if (top < D + 0.45) continue;
				const up = so.verts.filter((v) => top - v.h < 0.005);
				if (up.length >= 3) {
					const e0 = Math.min(...up.map((v) => v.e)), e1 = Math.max(...up.map((v) => v.e));
					const n0 = Math.min(...up.map((v) => v.n)), n1 = Math.max(...up.map((v) => v.n));
					// Bolts, pegs and cone tips are too small to hold snow.
					if ((e1 - e0) * (n1 - n0) < 0.12) continue;
					caps.push(box(e0 - 0.03, e1 + 0.03, top, top + 0.08, -n1 - 0.03, -n0 + 0.03));
				} else if (up.length === 2) {
					const ce = so.verts.reduce((a, v) => a + v.e, 0) / so.verts.length;
					const cn = so.verts.reduce((a, v) => a + v.n, 0) / so.verts.length;
					caps.push({ faces: so.faces, verts: so.verts.map((v) => ({ e: ce + (v.e - ce) * 1.05, n: cn + (v.n - cn) * 1.05, h: v.h + 0.07 })) });
				}
			}
		}
		piece('snow-caps', [['snowcap', caps]]);
	}

	const titles = {
		workstation: on(FRAMES.workstation).title(16.6, D + 7.4, -8.6),
		pipeline: on(FRAMES.pipeline).title(12.3, D + 5.6, -4.0),
		vendors: on(FRAMES.vendors).title(9.9, D + 9.9, -7.6),
		production: on(FRAMES.production).title(13.1, D + 11.2, -7.5),
		ai: on(FRAMES.ai).title(14.5, D + 9.2, 5.6)
	};
	return { materials, props, movers, marks, titles, exitTitle: { x: EXIT.x - 2.6, y: D + 7.6, z: EXIT.z + 4.6 } };
}

// ── Pieces for card art ──────────────────────────────────────────────────────
// The cards show the board's own pieces, not stand-in buildings. A landmark,
// lifted out of the board: turned back into its board's own frame so its
// front faces the card's camera (−n), centred, standing on h = 0. Long pieces
// (the assembly line, the skyline, the pipes) are cropped to their middle.

let cardSet: Landmarks | null = null;
/** Landmarks drawn with a neighbour: the tower with its crane, the office with its board. */
/** Movers drawn with a landmark on its card, standing where they rest. */
const CARD_MOVERS: Record<string, string[]> = { 'ex-rocket': ['ex-ship'] };
const CARD_PARTS: Record<string, string[]> = {
	'ai-tower': ['ai-tower', 'ai-crane'],
	'vn-office': ['vn-office', 'vn-manifest']
};
const CROP = 4.8;

export function cardPiece(id: string): Solid[] | null {
	cardSet ??= landmarks('standard', 0.3);
	const mark = cardSet.marks.find((m) => m.id === id);
	const solids = [
		...(CARD_PARTS[id] ?? [id]).flatMap((k) => cardSet!.props[k]?.solids ?? []),
		...(CARD_MOVERS[id] ?? []).flatMap((k) => {
			const mv = cardSet!.movers.find((m) => m.id === k);
			return mv ? mv.parts.flatMap((p) => p.solids).map((so) => ({ faces: so.faces, verts: so.verts.map((v) => ({ e: v.e + mv.at.x, n: v.n - mv.at.z, h: v.h + mv.at.y })) })) : [];
		})
	];
	if (!mark || !solids.length) return null;
	const f: Frame = mark.board in FRAMES ? FRAMES[mark.board as BoardId] : { x: 0, z: 0, yaw: 0 };
	const c = Math.cos(f.yaw), sn = Math.sin(f.yaw);
	// World (e, n) → the board's own (u along its path, v toward its loop).
	const local = (e: number, n: number) => {
		const dx = e - f.x, dz = -n - f.z;
		return { u: dx * c - dz * sn, v: dx * sn + dz * c };
	};
	const mid = local(mark.x, -mark.z);
	// Long runs (a conveyor, a pipe, a gantry) are cut down to the stretch
	// round the piece's middle; anything wholly outside it is left off.
	const kept = solids
		.filter((so) => {
			const us = so.verts.map((v) => local(v.e, v.n).u - mid.u);
			return Math.max(...us) > -CROP && Math.min(...us) < CROP;
		})
		.map((so) => ({
			faces: so.faces,
			verts: so.verts.map((v) => {
				const l = local(v.e, v.n);
				const u = Math.max(mid.u - CROP, Math.min(mid.u + CROP, l.u));
				// Back to the world frame, clamped along the path.
				return { e: f.x + u * c + l.v * sn, n: -(f.z - u * sn + l.v * c), h: v.h };
			})
		}));
	const use = kept.length ? kept : solids;
	const h0 = Math.min(...use.flatMap((so) => so.verts.map((v) => v.h)));
	return use.map((so) => ({
		faces: so.faces,
		verts: so.verts.map((v) => {
			const l = local(v.e, v.n);
			return { e: l.u - mid.u, n: -(l.v - mid.v), h: v.h - h0 };
		})
	}));
}

/** A ship, as the docks berth them: a vendor's card piece. */
export function shipPiece(): Solid[] {
	return [
		hexa([[-1.5, 0, 0.5], [1.5, 0, 0.5], [1.5, 0, -0.5], [-1.5, 0, -0.5], [-1.7, 0.6, 0.75], [1.7, 0.6, 0.75], [1.7, 0.6, -0.75], [-1.7, 0.6, -0.75]]),
		loft([[-1.5, -0.5], [-2.3, 0], [-1.5, 0.5]], 0.05, 0.6, [[-1.7, -0.75], [-2.5, 0], [-1.7, 0.75]]),
		box(0.4, 1.3, 0.6, 1.2, -0.5, 0.5),
		box(-1.4, -0.5, 0.6, 1.0, -0.45, 0.45),
		box(-0.4, 0.3, 0.6, 1.0, -0.45, 0.45),
		box(-0.6, -0.52, 0.6, 2.05, -0.04, 0.04)
	];
}
