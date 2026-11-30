// ── The board as a map ───────────────────────────────────────────────────────
// Path to Prod's board built as a `MapDef`, the data the BREACH and Insider
// Threat maps are made of, so `composeMap` and game/map-gl draw it exactly as
// they draw the office. Dark slabs with lit edges: the Armornet look. Each
// tile is tinted by its kind, so what a roll lands on can be read off the
// board. What stands beside the path is in landmarks.ts.
import { cuboid, octagon, prism, type MapDef, type MapMaterial, type MapProp, type Piece, type Put } from 'showcase';
import { HALLOWEEN } from '../insider/halloween.js';
import type { Theme } from './game.js';
import { landmarks, type Landmark, type Landmarks, type Mover } from './landmarks.js';
import { CHIP_KINDS } from './chips.js';
import { SMALL_SNOWMEN, SNOWMEN, WINTER_MATERIALS, WINTER_PROPS } from './winter.js';
import { ALIENS, ASTRONAUTS, BOULDERS, ROVERS, SPACE_MATERIALS, SPACE_PROPS, launchSites, moonDisc, moonParts, planets, rng, roverMovers, starfield } from './space.js';
import {
	BOARDS,
	BOARD_ORDER,
	EDGES,
	EXIT,
	FORKS,
	FRAMES,
	ISLANDS,
	KIND,
	SPACES,
	START,
	boardSquare,
	spaceById,
	toWorld,
	type BoardId,
	type SpaceKind
} from './game.js';

const GOLD = '#F5C451';
const BLACK = '#000000';
const DARK = '#070c12';

/** Top of an island, where tiles stand. */
export const DECK = 0.3;
/** Top of a tile, where figures stand. */
export const TILE_TOP = 0.56;

/** Free ground on each board, away from its hero and props: where a theme
 *  sets down its one extra piece. */
const NOOK: Record<BoardId, { x: number; z: number }> = {
	workstation: toWorld(FRAMES.workstation, 1.2, -6.8),
	pipeline: toWorld(FRAMES.pipeline, 25.6, -6.6),
	vendors: toWorld(FRAMES.vendors, 26.4, -2.6),
	production: toWorld(FRAMES.production, 23.0, -6.6),
	ai: toWorld(FRAMES.ai, 21.5, 4.2)
};

/** A tile, or a landmark by its id (landmarks.ts). */
export type StudioPick = { kind: 'space'; id: string } | { kind: 'prop'; id: string };

/** A map, with what moves on it and what the studio can pick. */
export type World = MapDef & Pick<Landmarks, 'movers' | 'marks' | 'titles' | 'exitTitle'>;
export type { Landmark, Mover };
export { boardSquare };

/** A strip from one point to the next, as its own prop turned to face along it. */
function segment(a: { x: number; z: number }, b: { x: number; z: number }) {
	const dx = b.x - a.x, dz = b.z - a.z;
	return { len: Math.hypot(dx, dz), yaw: Math.atan2(-dz, dx) };
}

const TINTED: SpaceKind[] = ['release', 'scenario', 'vendor', 'threat', 'moment', 'event', 'versus', 'fork', 'study'];

const ORANGE = '#FB923C';
const PURPLE = '#A78BFA';
/** Insider Threat's Halloween dressing, borrowed whole: its materials and props. */
const SPOOKY_MATERIALS = [
	'pumpkin', 'stem', 'ember', 'flame', 'wax', 'bone', 'socket', 'stone', 'dirt', 'iron', 'coffin', 'coffin-lid', 'glass-bowl', 'slime', 'web', 'cloth-black'
];

const ICE = '#7dd3fc';
const FROST = '#e0f2fe';
const NAVY = '#0a1a2c';

/** How each theme is lit: the map's ambient, a tint on it, and the clear colour. */
export const THEME_LIGHT: Record<Theme, { ambient: number; tint: [number, number, number]; bg: string }> = {
	standard: { ambient: 1, tint: [1, 1, 1], bg: '#04070b' },
	halloween: { ambient: 0.62, tint: [0.78, 0.68, 1], bg: '#08040d' },
	winter: { ambient: 0.92, tint: [0.88, 0.95, 1.08], bg: '#071322' },
	space: { ambient: 1, tint: [0.95, 0.97, 1.04], bg: '#02030a' }
};

export function buildWorld(theme: Theme = 'standard'): World {
	const spooky = theme === 'halloween';
	const snowy = theme === 'winter';
	const spacey = theme === 'space';
	const materials: Record<string, MapMaterial> = {
		floor: { face: '#04070b', lit: 0 },
		grid: { face: '#0b1a22', lit: 0 },
		stop: { face: '#dfe7ec', edge: '#ffffff' },
		gold: { face: GOLD, edge: '#fff1c2' },
		'gold-glow': { face: GOLD, lit: 0, glow: true },
		trace: { face: [GOLD, DARK, 0.3], lit: 0, glow: true },
		post: { face: '#0e171f', edge: '#22d3ee' },
		'tile-plain': { face: '#0e171f', edge: '#2a3b46' }
	};
	// One glass board under everything, and each board a tinted zone on it,
	// outlined in its colour. All of it is glass: added onto the table below.
	const glassTone = spooky ? '#c4b5fd' : snowy ? FROST : '#a5f3fc';
	Object.assign(materials, {
		'board-glass': { face: [glassTone, BLACK, snowy ? 0.9 : 0.94], edge: [glassTone, DARK, 0.25] },
		'board-rim': { face: [glassTone, BLACK, 0.8], edge: glassTone },
		'board-inset': { face: BLACK, edge: [glassTone, DARK, 0.55] }
	});
	const zone = (tone: string, gold = false): MapMaterial =>
		snowy
			// Snow lies on every zone; its own colour stays on the edge.
			? { face: [FROST, BLACK, 0.8], edge: [tone, FROST, gold ? 0.2 : 0.35] }
			: { face: [tone, BLACK, 0.9], edge: [tone, DARK, 0.3] };
	const goldTone = spooky ? ORANGE : GOLD;
	materials['zone-start'] = zone(goldTone, true);
	materials['zone-exit'] = zone(goldTone, true);
	for (const [i, b] of BOARD_ORDER.entries()) materials[`zone-${b}`] = zone(spooky ? (i % 2 ? PURPLE : ORANGE) : BOARDS[b].tone);
	// Winter: the board is under snow. Solid white, not glass; each board's
	// zone is snow too, washed with its colour and outlined in it.
	const SNOW = '#eef5fa';
	Object.assign(materials, {
		'snow-board': { face: SNOW, edge: '#ffffff' },
		'snow-rim': { face: '#f7fbfd', edge: '#ffffff' },
		'snow-start': { face: [SNOW, GOLD, 0.16], edge: [GOLD, NAVY, 0.15] },
		'snow-exit': { face: [SNOW, GOLD, 0.16], edge: [GOLD, NAVY, 0.15] }
	});
	for (const b of BOARD_ORDER) materials[`snow-${b}`] = { face: [SNOW, BOARDS[b].tone, 0.14], edge: [BOARDS[b].tone, NAVY, 0.1] };
	// Space: the boards are patches of moon, washed with their colour.
	if (spacey) {
		const MOON = SPACE_MATERIALS.moon.face as string;
		Object.assign(materials, SPACE_MATERIALS, {
			'moon-start': { face: [MOON, GOLD, 0.16], edge: [GOLD, MOON, 0.2] },
			'moon-exit': { face: [MOON, GOLD, 0.16], edge: [GOLD, MOON, 0.2] }
		});
		for (const b of BOARD_ORDER) materials[`moon-${b}`] = { face: [MOON, BOARDS[b].tone, 0.13], edge: [BOARDS[b].tone, MOON, 0.25] };
	}
	if (spooky) {
		Object.assign(materials, {
			floor: { face: '#06030a', lit: 0 },
			grid: { face: '#1d1029', lit: 0 },
			trace: { face: [ORANGE, DARK, 0.25], lit: 0, glow: true }
		});
		for (const m of SPOOKY_MATERIALS) if (HALLOWEEN.materials[m]) materials[m] = HALLOWEEN.materials[m];
	}
	if (snowy) {
		Object.assign(materials, {
			floor: { face: '#081526', lit: 0 },
			grid: { face: '#13304a', lit: 0 },
			// Deep blue on the snow, where a lit ice trace would vanish.
			trace: { face: '#1d4ed8', lit: 0, glow: true },
			...WINTER_MATERIALS
		});
	}
	// Every kind of tile in its own colour: the slab tinted, the inlay lit.
	for (const k of TINTED) {
		const c = KIND[k].color;
		materials[`tile-${k}`] = { face: [DARK, c, 0.24], edge: [c, DARK, 0.2] };
		materials[`inlay-${k}`] = { face: c, lit: 0, glow: true };
	}

	const props: Record<string, MapProp> = {};
	const puts: Put[] = [];
	const put = (id: string, prop: MapProp, at: Put = { x: 0, z: 0 }) => {
		props[id] ??= { ghost: true, ...prop };
		puts.push({ ...at, prop: id });
	};

	// The glass board: a square slab the whole spiral stands on, a raised rim
	// round it, and a line set in from the rim like a printed border.
	const B = boardSquare();
	if (spacey) {
		// Space: a moon, round, floating among the stars, with no table under it.
		for (const [m, solids] of moonParts(DECK)) put(`moon-body-${m}`, { solids, material: m });
		put('stars', starfield());
		for (const p of planets()) put(p.id, p.prop, { x: p.x, y: p.y, z: p.z, yaw: p.yaw });
	} else {
		put('board', { solids: [cuboid(B.x0, B.x1, 0, DECK, B.z0, B.z1)], material: snowy ? 'snow-board' : 'board-glass' });
		const RIM = 0.8, LIP = DECK + 0.32;
		put('board-rim', {
			solids: [
				cuboid(B.x0 - RIM, B.x1 + RIM, 0, LIP, B.z0 - RIM, B.z0),
				cuboid(B.x0 - RIM, B.x1 + RIM, 0, LIP, B.z1, B.z1 + RIM),
				cuboid(B.x0 - RIM, B.x0, 0, LIP, B.z0, B.z1),
				cuboid(B.x1, B.x1 + RIM, 0, LIP, B.z0, B.z1)
			],
			material: snowy ? 'snow-rim' : 'board-rim'
		});
		put('board-inset', { solids: [cuboid(B.x0 + 1.4, B.x1 - 1.4, DECK, DECK + 0.01, B.z0 + 1.4, B.z1 - 1.4)], material: 'board-inset' });
	}
	// Each board's zone, a sheet on the glass.
	for (const isl of ISLANDS) {
		put(`zone-${isl.board}`, {
			solids: [cuboid(isl.x0, isl.x1, DECK, DECK + 0.02, isl.z0, isl.z1)],
			material: snowy ? `snow-${isl.board}` : spacey ? `moon-${isl.board}` : `zone-${isl.board}`
		});
	}

	// The path: a gold trace along every link, straight across the glass where
	// it runs from one board to the next.
	EDGES.forEach(([from, to], n) => {
		const a = spaceById(from), b = spaceById(to);
		const { len, yaw } = segment(a, b);
		put(`trace-${n}`, { solids: [cuboid(0, len, DECK, DECK + 0.05, -0.1, 0.1)], material: 'trace' }, { x: a.x, z: a.z, yaw });
	});

	// Tiles: a slab tinted by its kind with a lit frame; the kind's icon chip
	// floats over it (Board3D).
	// Checkpoints are white plinths; a Board Gate is a gold arch; a crossroads
	// carries a signpost pointing down each route.
	const T = 1;
	const frame = (y: number, r: number, w: number): Piece => [
		cuboid(-r, r, y, y + 0.03, -r, -r + w),
		cuboid(-r, r, y, y + 0.03, r - w, r),
		cuboid(-r, -r + w, y, y + 0.03, -r + w, r - w),
		cuboid(r - w, r, y, y + 0.03, -r + w, r - w)
	];
	for (const s of SPACES) {
		if (s.kind === 'start' || s.kind === 'exit') continue;
		const at = { x: s.x, z: s.z, yaw: s.yaw };
		const tinted = TINTED.includes(s.kind);
		const k = s.kind;
		put(`tile-${tinted ? k : 'plain'}`, { solids: [cuboid(-T, T, DECK, TILE_TOP, -T, T)], material: `tile-${tinted ? k : 'plain'}` }, at);
		if (k === 'stop') {
			if (s.stop === 'gate') {
				put('gate', {
					solids: [
						cuboid(-1.12, -0.86, TILE_TOP, 2.7, -0.18, 0.18),
						cuboid(0.86, 1.12, TILE_TOP, 2.7, -0.18, 0.18),
						cuboid(-1.25, 1.25, 2.5, 2.82, -0.22, 0.22)
					],
					material: 'gold'
				}, at);
				put('gate-glow', { solids: [cuboid(-0.86, 0.86, 2.56, 2.68, 0.22, 0.25), ...frame(TILE_TOP, 0.85, 0.1)], material: 'gold-glow' }, at);
			} else {
				put('plinth', { solids: [cuboid(-0.72, 0.72, TILE_TOP, 0.98, -0.72, 0.72)], material: 'stop' }, at);
				put('plinth-band', { solids: frame(0.98, 0.72, 0.1), material: 'gold-glow' }, at);
			}
			continue;
		}
		// A lit frame; a kind without a chip floating over it gets a lit centre too.
		const chipped = CHIP_KINDS.includes(k);
		put(`inlay-${k}`, {
			solids: [...frame(TILE_TOP, 0.8, 0.09), ...(chipped ? [] : [cuboid(-0.26, 0.26, TILE_TOP, TILE_TOP + 0.03, -0.26, 0.26)])],
			material: `inlay-${k}`
		}, at);
		if (k === 'fork' && s.fork) {
			const f = FORKS[s.fork];
			put('signpost', { solids: [cuboid(-0.07, 0.07, TILE_TOP, 2.4, -0.07, 0.07)], material: 'post' }, { x: s.x, z: s.z });
			f.lanes.forEach((l, i) => {
				const to = spaceById(l.first);
				const { yaw } = segment(s, to);
				put(`sign-${s.id}-${i}`, {
					solids: [cuboid(0.05, 1.05, 1.75 + i * 0.36, 2.03 + i * 0.36, -0.05, 0.05)],
					material: 'inlay-fork'
				}, { x: s.x, z: s.z, yaw });
			});
		}
	}

	// Start: a gold pad. The Exit: a gold platform; its two endings, and a
	// gold trace out to each, are in landmarks.ts.
	put('start-pad', { solids: [prism(octagon(1.75, 1.75), DECK, 0.62)], material: 'gold' }, { x: START.x, z: START.z });
	put('start-ring', { solids: frame(0.62, 1.5, 0.12), material: 'gold-glow' }, { x: START.x, z: START.z });
	put('exit-base', { solids: [prism(octagon(2.1, 2.1), DECK, 0.66)], material: 'gold' }, { x: EXIT.x, z: EXIT.z });
	put('exit-glow', { solids: frame(0.66, 1.8, 0.14), material: 'gold-glow' }, { x: EXIT.x, z: EXIT.z });

	const lm = landmarks(theme, DECK);
	Object.assign(materials, lm.materials);
	for (const [id, p] of Object.entries(lm.props)) put(id, p);

	if (spooky) dress(props, puts);
	if (snowy) dressWinter(props, puts);
	const roving = spacey ? dressSpace(props, puts, lm.marks) : [];

	const xs = SPACES.map((s) => s.x), zs = SPACES.map((s) => s.z);
	const pad = 40;
	const bounds = { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, z0: Math.min(...zs) - pad, z1: Math.max(...zs) + pad };
	return {
		id: 'chain-of-trust',
		label: 'Path to Prod',
		materials,
		props,
		puts,
		// In space nothing is under the moon: the stars show all round it.
		floor: spacey ? [] : [{ material: 'floor', rects: [[bounds.x0, bounds.x1, bounds.z0, bounds.z1]] }],
		grid: spacey ? undefined : { step: 2.6, material: 'grid' },
		spawn: { x: START.x, y: 1, z: START.z },
		bounds,
		ambient: THEME_LIGHT[theme].ambient,
		movers: [...lm.movers, ...roving],
		marks: lm.marks,
		titles: lm.titles,
		exitTitle: lm.exitTitle
	};
}

/** What the studio can select, without building a whole map. */
export const LANDMARKS: Landmark[] = landmarks('standard', DECK).marks;

/** Beside a tile, off to one side of the way the path runs. */
const beside = (s: { x: number; z: number; yaw: number }, side: number, d = 1.55) => ({
	x: s.x - Math.sin(s.yaw) * d * side,
	z: s.z - Math.cos(s.yaw) * d * side
});

/** Beside a tile on the side away from its board's loop: behind the path on
 *  a board, south of the Start's straight track. */
function offPath(s: { x: number; z: number; id: string; board: string }, d: number) {
	if (s.board === 'start') return { x: s.x, z: s.z + d };
	if (s.board === 'exit') return { x: s.x - d, z: s.z };
	// Behind the path: toward the board's back edge, away from its loop.
	const f = FRAMES[s.board as keyof typeof FRAMES];
	const k = s.board === 'ai' ? -d : d;
	return { x: s.x - Math.sin(f.yaw) * k, z: s.z - Math.cos(f.yaw) * k };
}

/** Spots along the inside of the board's rim, every `step` metres, each
 *  turned to face into the board (a prop's front is its +z). The strip
 *  between the rim and the boards' zones is clear all the way round. */
function rimSpots(step: number): { x: number; z: number; yaw: number; k: number }[] {
	const B = boardSquare(), IN = 1.35;
	const out: { x: number; z: number; yaw: number; k: number }[] = [];
	let k = 0;
	const side = (x0: number, z0: number, x1: number, z1: number, yaw: number) => {
		const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / step);
		for (let i = 1; i < n; i++) out.push({ x: x0 + ((x1 - x0) * i) / n, z: z0 + ((z1 - z0) * i) / n, yaw, k: k++ });
	};
	side(B.x0 + IN, B.z0 + IN, B.x1 - IN, B.z0 + IN, 0);
	side(B.x1 - IN, B.z0 + IN, B.x1 - IN, B.z1 - IN, -Math.PI / 2);
	side(B.x1 - IN, B.z1 - IN, B.x0 + IN, B.z1 - IN, Math.PI);
	side(B.x0 + IN, B.z1 - IN, B.x0 + IN, B.z0 + IN, Math.PI / 2);
	return out;
}

/** Winter Wonderland: the season, not a holiday. A snowman pair at every
 *  crossroads, ice pillars hung with icicles flanking each Board Gate, a lamp
 *  post at each checkpoint, one snowman and a plain pine in each board's free
 *  corner, and snowman families at the Start and The Exit. */
function dressWinter(props: Record<string, MapProp>, puts: Put[]) {
	const at = (id: string, x: number, z: number, scale = 1, yaw = 0) => {
		if (!props[`wt-${id}`]) props[`wt-${id}`] = WINTER_PROPS[id];
		puts.push({ prop: `wt-${id}`, x, y: DECK, z, scale, yaw });
	};
	let n = 0;
	const snowman = (x: number, z: number, scale = 1.15) => at(SNOWMEN[n++ % SNOWMEN.length], x, z, scale, facing(x, z));
	const small = (x: number, z: number) => at(SMALL_SNOWMEN[n++ % SMALL_SNOWMEN.length], x, z, 1.1, facing(x, z));
	SPACES.forEach((s, i) => {
		const main = !s.lane && s.board !== 'start' && s.board !== 'exit';
		if (s.kind === 'fork' && s.id !== 'start') {
			const p = offPath(s, 1.6);
			snowman(p.x, p.z, 1.25);
			small(p.x + 1.1, p.z - 0.4);
		} else if (s.kind === 'release' && main) {
			// A sled parked by every Release Day.
			const p = offPath(s, 1.5);
			at('sled', p.x, p.z, 1.2, s.yaw + 0.4);
		} else if ((s.kind === 'event' || s.kind === 'moment') && s.lane) {
			// Snowmen watching the routes go by.
			const p = offPath(s, 1.4);
			if (i % 2) small(p.x, p.z);
			else snowman(p.x, p.z, 1.05);
		} else if (s.kind === 'stop' && s.stop === 'gate') {
			const a = beside(s, 1, 1.4), b = beside(s, -1, 1.4);
			at('ice-pillar', a.x, a.z, 1.2);
			at('ice-pillar', b.x, b.z, 1.2);
		} else if (s.kind === 'stop' || (i % 4 === 2 && main)) {
			// Street lights along each board's main path, and at every checkpoint.
			const p = offPath(s, 1.45);
			at('lamppost', p.x, p.z, 1);
		} else if (main && i % 4 === 0) {
			const p = offPath(s, 1.5);
			at('snowballs', p.x, p.z, 1.2, i);
		}
	});
	for (const b of BOARD_ORDER) {
		const k = NOOK[b];
		snowman(k.x, k.z, 1.3);
		at('pine', k.x + 1.5, k.z - 0.8, 1.1);
	}
	// A snowman family at the Start, and a welcoming party at The Exit.
	snowman(START.x - 1.2, START.z + 2.6, 1.6);
	small(START.x + 0.2, START.z + 2.9);
	snowman(EXIT.x + 1.8, EXIT.z + 3.2, 1.6);
	small(EXIT.x + 1.8, EXIT.z + 4.9);
	// All round the rim: pines, snowmen, sleds, snowballs and drifts.
	for (const r of rimSpots(4.2)) {
		const pick = r.k % 6;
		if (pick === 0 || pick === 3) at('pine', r.x, r.z, 1 + (r.k % 3) * 0.15, r.yaw);
		else if (pick === 1) snowman(r.x, r.z, 1.2);
		else if (pick === 2) at('sled', r.x, r.z, 1.2, r.yaw + Math.PI / 2);
		else if (pick === 4) at('snowballs', r.x, r.z, 1.3, r.k);
		else small(r.x, r.z);
		if (r.k % 2) at('drift', r.x + Math.cos(r.yaw) * 2, r.z - Math.sin(r.yaw) * 2, 1.3, r.yaw);
	}
}

/** Turned to look at the nearest tile: a figure's face is its +z. */
function facing(x: number, z: number) {
	let best = SPACES[0], d = Infinity;
	for (const s of SPACES) {
		const k = Math.hypot(s.x - x, s.z - z);
		if (k < d) (d = k), (best = s);
	}
	return Math.atan2(best.x - x, best.z - z);
}

/** How far (x, z) is from the segment a–b. */
function toSegment(x: number, z: number, a: { x: number; z: number }, b: { x: number; z: number }) {
	const dx = b.x - a.x, dz = b.z - a.z, len = dx * dx + dz * dz || 1;
	const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len));
	return Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t));
}

/** Space: mostly aliens, a few astronauts. Aliens (and now and then an
 *  astronaut) meet at every crossroads, a rocket on its
 *  pad by every Release Day, radio beacons flanking each Board Gate, a gold
 *  flag at each checkpoint and in each board's free corner, astronauts and
 *  aliens watching the routes, boulders along the path, launch pads round the
 *  moon's edge, rovers parked there and driving loops on bare ground, and
 *  craters wherever the moon is bare. Returns the driving rovers. */
function dressSpace(props: Record<string, MapProp>, puts: Put[], marks: Landmark[]): Mover[] {
	const M = moonDisc();
	const taken: { x: number; z: number; r: number }[] = [];
	const at = (id: string, x: number, z: number, scale = 1, yaw = 0, r = 0.6) => {
		if (!props[`sp-${id}`]) props[`sp-${id}`] = SPACE_PROPS[id];
		puts.push({ prop: `sp-${id}`, x, y: DECK, z, scale, yaw });
		taken.push({ x, z, r: r * scale });
	};
	let n = 0;
	const astronaut = (x: number, z: number, scale = 1.25) => at(ASTRONAUTS[n++ % ASTRONAUTS.length], x, z, scale, facing(x, z));
	const alien = (x: number, z: number, scale = 1.25) => at(ALIENS[n++ % ALIENS.length], x, z, scale, facing(x, z));
	const boulder = (x: number, z: number, scale: number, yaw: number) => at(BOULDERS[n++ % BOULDERS.length], x, z, scale, yaw);
	let forks = 0;
	SPACES.forEach((s, i) => {
		const main = !s.lane && s.board !== 'start' && s.board !== 'exit';
		if (s.kind === 'fork' && s.id !== 'start') {
			const p = offPath(s, 1.6);
			if (forks++ % 3 === 0) astronaut(p.x, p.z, 1.3);
			else alien(p.x, p.z, 1.3);
			alien(p.x + 1.0, p.z - 0.35, 1.3);
		} else if (s.kind === 'release' && main) {
			const p = offPath(s, 1.7);
			at(i % 2 ? 'rocket-red' : 'rocket-teal', p.x, p.z, 1.05, s.yaw, 0.85);
		} else if ((s.kind === 'event' || s.kind === 'moment') && s.lane) {
			const p = offPath(s, 1.4);
			if (i % 3) alien(p.x, p.z, 1.2);
			else astronaut(p.x, p.z, 1.15);
		} else if (s.kind === 'stop' && s.stop === 'gate') {
			const a = beside(s, 1, 1.4), b = beside(s, -1, 1.4);
			at('beacon', a.x, a.z, 1.1);
			at('beacon', b.x, b.z, 1.1);
		} else if (s.kind === 'stop') {
			const p = offPath(s, 1.45);
			at('flag', p.x, p.z, 1, s.yaw + 0.3);
		} else if (main && i % 4 === 0) {
			const p = offPath(s, 1.5);
			boulder(p.x, p.z, 1 + (i % 3) * 0.25, i);
		}
	});
	BOARD_ORDER.forEach((b, i) => {
		const k = NOOK[b];
		at('flag', k.x, k.z, 1.25, 0.4);
		if (i % 2) astronaut(k.x + 1.2, k.z + 0.6, 1.35);
		else alien(k.x + 1.2, k.z + 0.6, 1.35);
	});
	// An astronaut and an alien seeing everyone off at the Start; aliens waiting at The Exit.
	astronaut(START.x - 1.2, START.z + 2.6, 1.5);
	alien(START.x + 0.3, START.z + 2.9, 1.4);
	alien(EXIT.x + 1.8, EXIT.z + 3.2, 1.5);
	alien(EXIT.x + 1.8, EXIT.z + 4.7, 1.3);
	// Launch pads on the moon's edge: their rockets are movers (space.ts).
	const sites = launchSites();
	for (const s of sites) at('pad', s.x, s.z, 1.25, 0, 1.2);

	/** Whether a piece `r` across fits here: on the moon, off the path, clear of the landmarks. */
	const clear = (x: number, z: number, r: number) =>
		Math.hypot(x - M.x, z - M.z) + r < M.r - 1.1 &&
		SPACES.every((s) => Math.hypot(s.x - x, s.z - z) > r + 1.9) &&
		EDGES.every(([a, b]) => toSegment(x, z, spaceById(a), spaceById(b)) > r + 1.0) &&
		marks.every((m) => Math.hypot(m.x - x, m.z - z) > m.r + r + 0.6) &&
		taken.every((t) => Math.hypot(t.x - x, t.z - z) > t.r + r + 0.3);

	// Round the moon's edge: boulders, astronauts, aliens and parked rockets.
	const ring = M.r - 2.3, count = Math.floor((Math.PI * 2 * ring) / 4.4);
	for (let k = 0; k < count; k++) {
		const a = (k / count) * Math.PI * 2;
		const x = M.x + Math.cos(a) * ring, z = M.z + Math.sin(a) * ring;
		if (!clear(x, z, 0.8)) continue;
		const pick = k % 7;
		if (pick === 0) at(k % 2 ? 'rocket-red' : 'rocket-teal', x, z, 1.1, a, 0.85);
		else if (pick === 2 && k % 3 === 0) astronaut(x, z, 1.3);
		else if (pick === 2) alien(x, z, 1.25);
		else if (pick === 3) at(ROVERS[k % ROVERS.length], x, z, 1.35, a + Math.PI / 2, 0.8);
		else if (pick === 5) alien(x, z, 1.25);
		else boulder(x, z, 1.1 + (k % 3) * 0.35, a);
	}

	// Rovers driving little loops on bare ground, kept clear of everything.
	const ground = rng(99);
	const loops: { x: number; z: number; r: number }[] = [];
	for (let i = 0; i < 1500 && loops.length < 7; i++) {
		const lr = 1.5 + ground() * 0.8;
		const a = ground() * Math.PI * 2, d = Math.sqrt(ground()) * M.r;
		const x = M.x + Math.cos(a) * d, z = M.z + Math.sin(a) * d;
		if (!clear(x, z, lr + 0.9)) continue;
		loops.push({ x, z, r: lr });
		taken.push({ x, z, r: lr + 0.9 });
	}

	// Craters where the moon is bare: sizes from pits to basins, and only
	// small ones on the boards, so the moon reads without crowding the play.
	const r = rng(42);
	const onBoard = (x: number, z: number, pad: number) =>
		ISLANDS.some((i) => x > i.x0 - pad && x < i.x1 + pad && z > i.z0 - pad && z < i.z1 + pad);
	let craters = 0;
	for (let i = 0; i < 3000 && craters < 64; i++) {
		const u = r();
		const size = u < 0.45 ? 0.45 + r() * 0.35 : u < 0.8 ? 0.9 + r() * 0.8 : u < 0.94 ? 1.9 + r() * 1.3 : 3.4 + r() * 1.8;
		const a = r() * Math.PI * 2, d = Math.sqrt(r()) * M.r;
		const x = M.x + Math.cos(a) * d, z = M.z + Math.sin(a) * d;
		if (onBoard(x, z, size) && (size > 0.8 || r() < 0.5)) continue;
		if (!clear(x, z, size * 1.28)) continue;
		at('crater', x, z, size, 0, 1.28);
		craters++;
	}
	return roverMovers(loops, DECK);
}

/** The Halloween skin: Insider Threat's props, scaled from an office to a board.
 *  Jack-o'-lanterns light each checkpoint and every few tiles (their light
 *  comes with them), candles flank each crossroads and Board Gate, a cauldron
 *  and a pumpkin patch sit in each board's free corner, candles ring the Start
 *  and The Exit, and The Exit's house is haunted: webs, gravestones, a dead
 *  tree, a broken fence and a flickering window. Its bats are in landmarks.ts. */
function dress(props: Record<string, MapProp>, puts: Put[]) {
	const take = (id: string) => {
		const p = HALLOWEEN.props[id];
		// Kinds and slots kept: a pumpkin patch fills itself with lanterns by kind.
		if (p && !props[`hw-${id}`]) props[`hw-${id}`] = { ...p, ghost: true };
		return p ? `hw-${id}` : null;
	};
	const at = (id: string, x: number, z: number, scale: number, yaw = 0, y = DECK) => {
		const prop = take(id);
		if (prop) puts.push({ prop, x, y, z, scale, yaw });
	};
	SPACES.forEach((s, i) => {
		const p = offPath(s, 1.5);
		const along = { x: Math.cos(s.yaw) * 0.95, z: -Math.sin(s.yaw) * 0.95 };
		if (s.kind === 'stop') {
			at('lantern', p.x, p.z, 2.6, s.yaw);
			if (s.stop === 'gate') {
				at('candles', p.x + along.x, p.z + along.z, 3.5);
				at('candles', p.x - along.x, p.z - along.z, 3.5);
			}
		} else if (s.kind === 'fork' && s.id !== 'start') {
			at('candles', p.x, p.z, 3.5);
		} else if (i % 5 === 1 && !s.lane && s.board !== 'start' && s.board !== 'exit') {
			// A witch's cauldron bubbling beside the path.
			at('cauldron', p.x, p.z, 1.3);
		} else if (i % 3 === 0 && s.kind !== 'start' && s.kind !== 'exit') {
			// A jack-o'-lantern every few tiles, grinning at the path.
			at('lantern', p.x, p.z, 2.1, s.yaw + Math.PI);
		}
	});
	for (const b of BOARD_ORDER) {
		at('cauldron', NOOK[b].x, NOOK[b].z, 1.5);
		at('pumpkin-patch', NOOK[b].x + 1.9, NOOK[b].z + 0.5, 1.3);
	}
	// Candles round the Start's pad, and round The Exit's platform away from its paths.
	for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) at('candles', START.x + dx, START.z + dz, 3.5);
	for (const [dx, dz] of [[2.3, -0.6], [2.3, 1.6], [-2.6, -1.0], [2.5, -2.2], [-1.4, -2.6]]) at('candles', EXIT.x + dx, EXIT.z + dz, 3.5);
	at('pumpkin-patch', START.x - 1.6, START.z + 2.6, 1.3);
	at('pumpkin-patch', EXIT.x + 2.0, EXIT.z + 3.6, 1.3);
	// All round the rim: cauldrons, gravestones, pumpkins and candles.
	for (const r of rimSpots(4.2)) {
		const pick = r.k % 6;
		if (pick === 0) at('cauldron', r.x, r.z, 1.4);
		else if (pick === 1 || pick === 4) at('gravestone', r.x, r.z, 1.1, r.yaw + ((r.k % 3) - 1) * 0.2);
		else if (pick === 2) at('pumpkin-patch', r.x, r.z, 1.2);
		else if (pick === 3) at('candles', r.x, r.z, 3.5);
		else at('lantern', r.x, r.z, 2.2, r.yaw);
	}

	// The haunted house: the Stable Career house, south of The Exit, its door
	// toward it (−z). Webs hang in its front corners.
	const H = { x: EXIT.x - 0.4, z: EXIT.z + 6.2 };
	const front = H.z - 1.03;
	at('web', H.x + 1.18, front, 1.7, Math.PI, DECK + 1.5);
	at('web', H.x - 1.18, front, 1.7, 0, DECK + 1.5);
	at('web', H.x + 0.35, front - 0.02, 1.1, Math.PI, DECK + 0.9);
	for (const [dx, dz, yaw] of [[-2.4, -1.2, 0.15], [-3.1, 0.2, -0.2], [-2.6, 1.6, 0.3], [2.3, 0.6, -0.15]]) at('gravestone', H.x + dx, H.z + dz, 1.2, yaw);
	// A dead tree beside it, and a fence with boards missing.
	props['hw-dead-tree'] ??= {
		ghost: true,
		solids: [
			cuboid(-0.12, 0.12, 0, 2.2, -0.12, 0.12),
			cuboid(0.1, 0.9, 1.5, 1.62, -0.05, 0.05),
			cuboid(0.78, 0.9, 1.62, 2.3, -0.05, 0.05),
			cuboid(-0.75, -0.1, 1.15, 1.26, -0.05, 0.05),
			cuboid(-0.75, -0.64, 1.26, 1.85, -0.05, 0.05),
			cuboid(-0.05, 0.05, 2.2, 2.75, -0.05, 0.05),
			cuboid(-0.05, 0.05, 1.9, 2.0, 0.05, 0.6)
		],
		material: 'iron'
	};
	puts.push({ prop: 'hw-dead-tree', x: H.x + 2.4, y: DECK, z: H.z + 1.4, yaw: 0.4 });
	props['hw-fence'] ??= {
		ghost: true,
		solids: [
			cuboid(-2.4, 2.4, 0.45, 0.52, -0.03, 0.03),
			...[-2.3, -1.7, -1.1, 0.4, 1.0, 2.2].map((x) => cuboid(x - 0.06, x + 0.06, 0, 0.75, -0.03, 0.03)),
			cuboid(1.5, 1.62, 0, 0.35, -0.03, 0.03)
		],
		material: 'stone'
	};
	puts.push({ prop: 'hw-fence', x: H.x - 0.2, y: DECK, z: front - 1.5 });
	// The lit window, guttering like a candle.
	props['hw-window-light'] ??= {
		ghost: true,
		solids: [],
		material: [],
		light: { y: 0, tone: '--palette-amber', radius: 3.4, flicker: 0.75, group: 'candle' }
	};
	puts.push({ prop: 'hw-window-light', x: H.x - 0.7, y: DECK + 0.9, z: front - 0.25 });
}

/** The middle of the map and how far it reaches, for the camera's overview. */
export function mapExtent() {
	const s = SPACES;
	const xs = s.map((p) => p.x), zs = s.map((p) => p.z);
	const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
	return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
}
