// ── Halyard's tower, as maps ──────────────────────────────────────────────────
// Every floor is its own `MapDef`, drawn by game/map-gl the way Insider Threat
// draws its office, from the office's own props (desks, racks, the reception
// desk) plus a few this tower needs (wall screens, whiteboards, sticky notes).
// A floor is composed once, in its own frame, and the tower stacks them by
// model matrix, so a floor can be lifted off the one below without rebuilding
// anything.
//
// Floor frame: y-up metres, the open front at +z (the camera's side), the
// window wall at −z, the elevator door in the +x wall. Every prop faces +z.
import { cuboid, octagon, prism, text3d, textWidth, type MapDef, type MapMaterial, type MapProp, type Put } from 'showcase';
import { OFFICE } from '../insider/office.js';
import { FLOOR, type Side } from './data/building.js';
import type { CastId, FloorId } from './data/types.js';

export const W = 13; // half width
export const D = 8; // half depth
export const WALL = 4.0;
export const LEVEL = 4.8; // floor to floor
const SLAB = 0.4;

/** The elevator shaft, beside the +x wall. */
export const SHAFT = { x0: W + 0.25, x1: W + 3.05, z0: -1.4, z1: 1.4 };

/** Where each stop sits in the world. The café is across the street. */
export const ORIGIN: Record<FloorId, { x: number; y: number; z: number }> = {
	B1: { x: 0, y: -LEVEL, z: 0 },
	G: { x: 0, y: 0, z: 0 },
	'1': { x: 0, y: LEVEL, z: 0 },
	'2': { x: 0, y: 2 * LEVEL, z: 0 },
	'3': { x: 0, y: 3 * LEVEL, z: 0 },
	'4': { x: 0, y: 4 * LEVEL, z: 0 },
	'5': { x: 0, y: 5 * LEVEL, z: 0 },
	'6': { x: 0, y: 6 * LEVEL, z: 0 },
	'7': { x: 0, y: 7 * LEVEL, z: 0 },
	out: { x: -22, y: 0, z: 3.8 }
};

/** The tower's stops in stacking order, for the lift: B1 is level −1. */
export const LEVEL_OF: Record<FloorId, number> = { B1: -1, G: 0, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, out: 0 };

const SIDE_TOKEN: Record<Side, string> = {
	dev: '--cc-dev',
	hub: '--cc-hub',
	security: '--cc-sec',
	risk: '--cc-risk',
	outside: '--cc-out'
};

// ── Props this tower adds to the office's ─────────────────────────────────────
function screen(w: number, h: number, stand = false): MapProp {
	const legs = stand ? [cuboid(-0.05, 0.05, 0, 0.9, -0.05, 0.05), cuboid(-0.4, 0.4, 0, 0.04, -0.25, 0.25)] : [];
	const y0 = stand ? 0.9 : 0;
	return {
		ghost: true,
		solids: [...legs, cuboid(-w / 2, w / 2, y0, y0 + h, -0.06, 0), cuboid(-w / 2 + 0.05, w / 2 - 0.05, y0 + 0.05, y0 + h - 0.05, 0, 0.012)],
		material: [...legs.map(() => 'metal'), 'metal', 'screen']
	};
}

const marker = (x0: number, x1: number, y: number) => cuboid(x0, x1, y, y + 0.025, 0.02, 0.03);
const props: Record<string, MapProp> = {
	whiteboard: {
		solids: [
			cuboid(-0.9, -0.85, 0, 2.0, -0.04, 0.04),
			cuboid(0.85, 0.9, 0, 2.0, -0.04, 0.04),
			cuboid(-0.9, 0.9, 0.9, 2.0, -0.02, 0.02),
			marker(-0.7, 0.1, 1.75),
			marker(-0.7, 0.45, 1.6),
			marker(-0.7, -0.2, 1.45),
			marker(-0.2, 0.6, 1.25),
			marker(-0.7, 0.3, 1.1)
		],
		material: ['metal', 'metal', 'board', 'ink', 'ink', 'ink', 'ink-2', 'ink']
	},
	// Six notes, stuck to whatever stands behind them.
	sticky: {
		ghost: true,
		solids: [
			[-0.2, 0.25],
			[0, 0.27],
			[0.2, 0.24],
			[-0.1, 0.05],
			[0.12, 0.06],
			[0.02, -0.14]
		].map(([x, y]) => cuboid(x - 0.08, x + 0.08, 1.3 + y - 0.08, 1.3 + y + 0.08, 0, 0.012)),
		material: 'sticky'
	},
	printer: {
		solids: [
			cuboid(-0.35, 0.35, 0, 0.7, -0.3, 0.3),
			cuboid(-0.32, 0.32, 0.7, 1.05, -0.28, 0.28),
			cuboid(-0.22, 0.22, 1.05, 1.07, -0.05, 0.3),
			cuboid(0.15, 0.25, 0.95, 1.0, 0.28, 0.29)
		],
		material: ['metal', 'unit', 'paper', 'led']
	},
	cabinet: {
		solids: [
			cuboid(-0.3, 0.3, 0, 1.3, -0.3, 0.3),
			...[0.25, 0.55, 0.85, 1.15].map((y) => cuboid(-0.12, 0.12, y, y + 0.03, 0.3, 0.32))
		],
		material: ['metal', 'trim', 'trim', 'trim', 'trim']
	},
	kiosk: {
		solids: [cuboid(-0.2, 0.2, 0, 0.05, -0.2, 0.2), cuboid(-0.04, 0.04, 0.05, 1.0, -0.04, 0.04), cuboid(-0.22, 0.22, 1.0, 1.32, -0.03, 0.02), cuboid(-0.19, 0.19, 1.03, 1.29, 0.02, 0.03)],
		material: ['metal', 'metal', 'metal', 'screen']
	},
	'big-plant': {
		solids: [prism(octagon(0.2, 0.2), 0, 0.42), prism(octagon(0.3, 0.3), 0.42, 0.95), prism(octagon(0.2, 0.2), 0.95, 1.2)],
		material: ['ceramic', 'leaf', 'leaf']
	},
	sofa: {
		solids: [cuboid(-1.1, 1.1, 0, 0.42, -0.4, 0.4), cuboid(-1.1, 1.1, 0.42, 0.85, -0.4, -0.22), cuboid(-1.1, -0.95, 0.42, 0.62, -0.4, 0.4), cuboid(0.95, 1.1, 0.42, 0.62, -0.4, 0.4)],
		material: 'sofa'
	},
	'long-desk': {
		solids: [cuboid(-2.4, 2.4, 0.72, 0.76, -0.45, 0.45), cuboid(-2.35, -2.3, 0, 0.72, -0.4, 0.4), cuboid(2.3, 2.35, 0, 0.72, -0.4, 0.4)],
		material: 'desk',
		slots: [-1.6, 0, 1.6].flatMap((x) => [
			{ kind: 'desk-computer', x, y: 0.76, z: -0.15, jitter: 0.04 },
			{ kind: 'chair', x, z: 0.85, jitter: 0.4 }
		])
	},
	'soc-desk': {
		solids: [
			cuboid(-3.2, 3.2, 0.72, 0.76, -0.5, 0.5),
			cuboid(-3.15, -3.1, 0, 0.72, -0.45, 0.45),
			cuboid(3.1, 3.15, 0, 0.72, -0.45, 0.45),
			...[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].flatMap((x) => [cuboid(x - 0.36, x + 0.36, 0.95, 1.4, -0.3, -0.26), cuboid(x - 0.33, x + 0.33, 0.98, 1.37, -0.26, -0.25)])
		],
		material: ['desk', 'desk', 'desk', ...[0, 1, 2, 3, 4, 5, 6].flatMap(() => ['metal', 'screen'])],
		slots: [-2.4, -0.8, 0.8, 2.4].map((x) => ({ kind: 'chair', x, z: 0.95, jitter: 0.3 }))
	},
	'board-table': {
		solids: [cuboid(-3.4, 3.4, 0.74, 0.8, -0.8, 0.8), cuboid(-2.6, -2.4, 0, 0.74, -0.35, 0.35), cuboid(2.4, 2.6, 0, 0.74, -0.35, 0.35)],
		material: ['wood', 'trim', 'trim'],
		slots: [-2.4, -1.2, 0, 1.2, 2.4].flatMap((x) => [
			{ kind: 'chair', x, z: 1.2, jitter: 0.12 },
			{ kind: 'chair', x, z: -1.2, yaw: Math.PI, jitter: 0.12 }
		])
	},
	'exec-desk': {
		solids: [cuboid(-1.3, 1.3, 0.74, 0.8, -0.5, 0.5), cuboid(-1.3, 1.3, 0, 0.74, -0.5, -0.4), cuboid(-1.3, -1.2, 0, 0.74, -0.5, 0.5), cuboid(1.2, 1.3, 0, 0.74, -0.5, 0.5)],
		material: 'wood',
		slots: [
			{ kind: 'desk-computer', x: 0.2, y: 0.8, z: -0.15 },
			{ kind: 'desk-item', x: -0.8, y: 0.8, z: 0.1 },
			{ kind: 'chair', x: 0, z: -0.95, yaw: Math.PI }
		]
	},
	shelf: {
		solids: [
			cuboid(-0.9, 0.9, 0, 2.0, -0.2, -0.17),
			cuboid(-0.9, -0.86, 0, 2.0, -0.2, 0.2),
			cuboid(0.86, 0.9, 0, 2.0, -0.2, 0.2),
			...[0.5, 1.0, 1.5].map((y) => cuboid(-0.86, 0.86, y, y + 0.03, -0.2, 0.2)),
			...[-0.7, -0.55, -0.4, -0.2, 0.3, 0.45, 0.6].map((x, i) => cuboid(x, x + 0.1, 0.53 + (i % 3) * 0.5, 0.86 + (i % 3) * 0.5, -0.15, 0.15))
		],
		material: ['wood', 'wood', 'wood', 'wood', 'wood', 'wood', 'folder', 'binder-2', 'folder', 'binder-2', 'folder', 'binder-2', 'folder']
	},
	'signing-station': {
		solids: [
			cuboid(-0.6, 0.6, 0, 1.0, -0.35, 0.35),
			cuboid(-0.25, 0.25, 1.0, 1.1, -0.2, 0.2),
			prism(octagon(0.08, 0.08), 1.1, 1.24),
			cuboid(-0.45, 0.45, 0.6, 0.66, 0.35, 0.37)
		],
		material: ['metal', 'unit', 'key-glow', 'led']
	},
	'cafe-table': {
		solids: [prism(octagon(0.4, 0.4), 0.72, 0.76), prism(octagon(0.05, 0.05), 0, 0.72), prism(octagon(0.25, 0.25), 0, 0.03)],
		material: ['wood', 'metal', 'metal'],
		slots: [
			{ kind: 'stool', x: 0, z: 0.65 },
			{ kind: 'stool', x: 0, z: -0.65 },
			{ kind: 'desk-item', x: 0.1, y: 0.76, z: 0.05, chance: 0.8, jitter: 1 }
		]
	},
	stool: { kind: 'stool', solids: [prism(octagon(0.18, 0.18), 0.42, 0.48), prism(octagon(0.04, 0.04), 0, 0.42)], material: ['sofa', 'metal'] },
	noticeboard: {
		ghost: true,
		solids: [
			cuboid(-0.8, 0.8, 1.0, 2.0, -0.03, 0),
			...[
				[-0.5, 1.75, 'paper'],
				[0.1, 1.7, 'sticky'],
				[0.5, 1.4, 'paper'],
				[-0.3, 1.3, 'sticky'],
				[0.25, 1.2, 'paper']
			].map(([x, y]) => cuboid((x as number) - 0.15, (x as number) + 0.15, (y as number) - 0.13, (y as number) + 0.13, 0, 0.01))
		],
		material: ['cork', 'paper', 'sticky', 'paper', 'sticky', 'paper']
	},
	pipes: {
		ghost: true,
		solids: [prism(octagon(0.12, 0.12), -W, W), prism(octagon(0.08, 0.08), -W, W)].map((s, i) => ({
			// Laid along x: the prism stands on h, so swap h into e.
			...s,
			verts: s.verts.map((v) => ({ e: v.h, n: v.e + (i ? 0.35 : 0), h: v.n + 2.55 }))
		})),
		material: ['duct', 'steel']
	},
	ups: {
		solids: [cuboid(-0.4, 0.4, 0, 1.6, -0.4, 0.4), cuboid(-0.25, 0.25, 1.2, 1.35, 0.4, 0.41), cuboid(-0.25, -0.15, 0.9, 0.95, 0.4, 0.41)],
		material: ['unit', 'screen', 'led']
	},
	phone: {
		ghost: true,
		kind: 'phone',
		solids: [cuboid(-0.12, 0.12, 0, 0.05, -0.1, 0.1), cuboid(-0.13, -0.03, 0.05, 0.09, -0.1, 0.1), cuboid(0.0, 0.1, 0.05, 0.07, -0.06, 0.06)],
		material: ['metal', 'chair', 'screen']
	},
	bin: { solids: [prism(octagon(0.2, 0.2), 0, 0.62), prism(octagon(0.22, 0.22), 0.62, 0.66)], material: ['bin', 'metal'] },
	rug: { ghost: true, solids: [cuboid(-2.8, 2.8, 0, 0.012, -1.8, 1.8)], material: 'rug' }
};

/** Letters on the back wall's top band: the floor's number and name. */
function signProp(text: string): MapProp {
	const size = 0.38;
	const letters = text3d(text, { size, y: 3.48, z: -D + 0.01, depth: 0.02, align: 'left', x: -W + 0.6 });
	return { ghost: true, solids: letters, material: letters.map(() => 'sign-glow') };
}

// ── The shell every floor shares ──────────────────────────────────────────────
/** Slab, fascia, window wall, side walls, the elevator door. */
function shell(id: FloorId, windows: boolean): { props: Record<string, MapProp>; puts: Put[] } {
	const p: Record<string, MapProp> = {};
	const puts: Put[] = [];
	let n = 0;
	const add = (solid: ReturnType<typeof cuboid>, material: string) => {
		const key = `shell-${n++}`;
		p[key] = { solids: [solid], material };
		puts.push({ prop: key, x: 0, z: 0 });
	};
	add(cuboid(-W - 0.25, W + 0.25, -SLAB, 0, -D - 0.25, D), 'slab');
	add(cuboid(-W - 0.25, W + 0.25, -0.16, 0.02, D - 0.03, D + 0.03), 'fascia');
	// The window wall: a sill, glass between mullions, a head band for the sign.
	add(cuboid(-W, W, 0, windows ? 0.85 : WALL, -D - 0.25, -D), 'wall');
	if (windows) {
		add(cuboid(-W, W, 3.35, WALL, -D - 0.25, -D), 'wall');
		add(cuboid(-W, W, 0.85, 3.35, -D - 0.2, -D - 0.12), 'glass');
		for (let x = -W; x <= W + 0.01; x += 2.6) add(cuboid(x - 0.05, x + 0.05, 0.85, 3.35, -D - 0.25, -D), 'mullion');
	}
	add(cuboid(-W - 0.25, -W, 0, WALL, -D - 0.25, D), 'wall');
	// The +x wall with the elevator door in it.
	add(cuboid(W, W + 0.25, 0, WALL, -D - 0.25, SHAFT.z0), 'wall');
	add(cuboid(W, W + 0.25, 0, WALL, SHAFT.z1, D), 'wall');
	add(cuboid(W, W + 0.25, 2.5, WALL, SHAFT.z0, SHAFT.z1), 'wall');
	add(cuboid(W - 0.02, W + 0.27, 0, 2.5, SHAFT.z0, SHAFT.z0 + 0.08), 'door-frame');
	add(cuboid(W - 0.02, W + 0.27, 0, 2.5, SHAFT.z1 - 0.08, SHAFT.z1), 'door-frame');
	add(cuboid(W - 0.02, W + 0.27, 2.42, 2.5, SHAFT.z0, SHAFT.z1), 'door-frame');
	const f = FLOOR[id];
	p.sign = signProp(id === 'G' ? `G  LOBBY` : id === 'B1' ? 'B1  INFRASTRUCTURE' : `${id}  ${f.name.toUpperCase().replace('&', '&')}`);
	puts.push({ prop: 'sign', x: 0, z: 0 });
	return { props: p, puts };
}

const put = (prop: string, x: number, z: number, yaw = 0, y = 0): Put => ({ prop, x, z, yaw, y });
const chunk = (name: string, x: number, z: number, yaw = 0): Put => ({ chunk: name, x, z, yaw });

/** A glass partition for a room inside a floor, drawn as its frame: a low
 *  frosted band, posts and a head rail. A full pane would be opaque here (the
 *  map shader has no alpha) and hide the room from a camera looking down.
 *  Solid, so the walker goes round it; `door` leaves a gap along its length. */
function glassWall(x0: number, x1: number, z0: number, z1: number, h = 2.5, door?: [number, number]): MapProp {
	const alongX = x1 - x0 > z1 - z0;
	const [a, b] = alongX ? [x0, x1] : [z0, z1];
	const runs: [number, number][] = door ? [[a, door[0]], [door[1], b]] : [[a, b]];
	const solids = runs.flatMap(([ra, rb]) => {
		const n = Math.max(1, Math.round((rb - ra) / 2.2));
		const posts = Array.from({ length: n + 1 }, (_, i) => ra + ((rb - ra) * i) / n).map((p) =>
			alongX ? cuboid(p - 0.04, p + 0.04, 0, h, z0 - 0.01, z1 + 0.01) : cuboid(x0 - 0.01, x1 + 0.01, 0, h, p - 0.04, p + 0.04)
		);
		const band = alongX ? cuboid(ra, rb, 0.3, 0.75, z0, z1) : cuboid(x0, x1, 0.3, 0.75, ra, rb);
		return [{ s: band, m: 'glass-low' }, ...posts.map((s) => ({ s, m: 'mullion' }))];
	});
	const rail = { s: cuboid(x0 - 0.02, x1 + 0.02, h, h + 0.06, z0 - 0.02, z1 + 0.02), m: 'mullion' };
	return { solids: [...solids, rail].map((x) => x.s), material: [...solids, rail].map((x) => x.m) };
}

// ── Each floor ────────────────────────────────────────────────────────────────
interface Layout {
	puts: Put[];
	props?: Record<string, MapProp>;
	/** Where each clickable spot is, in the floor's frame: where its marker floats. */
	spots: Record<string, { x: number; y: number; z: number }>;
	/** Where each of the floor's people stands, and which way they face. */
	people: Partial<Record<CastId, { x: number; z: number; yaw: number }>>;
	windows?: boolean;
}

/** Facing the camera. A figure faces local +z at yaw π (see Tower3D). */
const OUT = Math.PI;

const LAYOUTS: Record<FloorId, Layout> = {
	B1: {
		windows: false,
		puts: [
			...[-11, -9.8, -8.6, -7.4, -6.2].map((x) => put('rack', x, -6.6)),
			...[-11, -9.8, -8.6, -7.4, -6.2].map((x) => put('rack', x, -3.4, Math.PI)),
			put('cabinet', -5.4, -6.6, Math.PI / 2),
			put('sticky', -5.08, -6.6, Math.PI / 2),
			put('comms-cabinets', -1.6, -7.4),
			put('ups', 1.4, -7.4),
			put('ups', 2.4, -7.4),
			put('pipes', 0, -7.6),
			put('shelf', 5.2, -7.75),
			put('kiosk', -3.6, -0.4, 0.3),
			put('desk', 6.8, 3.0),
			put('whiteboard', 9.8, -5.2, -0.5),
			put('cabinet', 12.4, -6.0, -Math.PI / 2),
			put('delivery-shelf', -12.4, 3.4, Math.PI / 2),
			put('cabinet', 12.4, 5.6, -Math.PI / 2)
		],
		spots: {
			racks: { x: -8.6, y: 2.6, z: -5.0 },
			console: { x: -3.6, y: 1.9, z: -0.4 },
			network: { x: -1.6, y: 2.7, z: -7.2 },
			desk: { x: 6.8, y: 1.6, z: 2.8 },
			whiteboard: { x: 9.8, y: 2.6, z: -5.2 },
			sticky: { x: -5.0, y: 2.2, z: -6.6 },
			ups: { x: 1.9, y: 2.1, z: -7.2 },
			shelf: { x: 5.2, y: 2.4, z: -7.5 },
			log: { x: 12.3, y: 1.8, z: -6.0 }
		},
		people: { gus: { x: 4.6, z: 4.6, yaw: OUT - 0.4 } }
	},
	G: {
		props: {
			'glass-front': glassWall(2.0, W, 3.0, 3.08, 2.5, [5.4, 6.8]),
			'glass-side': glassWall(2.0, 2.08, -D, 3.0)
		},
		puts: [
			put('reception', -6.6, -2.0),
			put('delivery-shelf', -12.4, -5.2, Math.PI / 2),
			put('kiosk', -3.0, 3.6, -0.3),
			put('sofa', -8.4, 5.2, Math.PI),
			put('sofa', -11.8, 3.2, Math.PI / 2),
			put('cabinet', -12.4, 0.8, Math.PI / 2),
			put('coffee-counter', -0.4, -7.4),
			put('big-plant', -12.2, 7.0),
			put('big-plant', 1.2, -7.2),
			put('glass-front', 0, 0),
			put('glass-side', 0, 0),
			put('rug', 7.4, -2.6),
			put('conference-table', 7.4, -2.6),
			put('screen-wide', 7.4, -7.95, 0, 1.2),
			put('whiteboard', 3.4, -6.4, 0.35)
		],
		spots: {
			reception: { x: -6.6, y: 2.0, z: -2.0 },
			visitors: { x: -3.0, y: 1.9, z: 3.6 },
			mail: { x: -12.3, y: 2.4, z: -5.2 },
			screen: { x: 7.4, y: 3.3, z: -7.8 },
			table: { x: 5.2, y: 1.3, z: -2.4 },
			whiteboard: { x: 3.4, y: 2.6, z: -6.4 },
			coffee: { x: -0.4, y: 2.0, z: -7.2 },
			lost: { x: -12.3, y: 1.8, z: 0.8 },
			sofa: { x: -8.4, y: 1.4, z: 5.2 }
		},
		people: { morgan: { x: 10.6, z: 0.2, yaw: OUT + 0.5 } }
	},
	'1': {
		puts: [
			...[-11.2, -8.6, -6.0, -3.4].map((x) => chunk('cubicle', x, -4.6)),
			...[-11.2, -8.6, -6.0, -3.4].map((x) => chunk('cubicle', x, 0.4)),
			put('long-desk', 5.6, -3.8),
			put('phone', 7.8, -3.95, 0, 0.76),
			put('screen-wide', 1.6, -7.95, 0, 1.2),
			put('sticky', -5.4, -7.99, 0, 0.55),
			put('kiosk', 11.0, 5.0, -0.6),
			put('printer', 0.6, 5.6),
			put('whiteboard', 10.8, -5.8, -0.6),
			put('bin', -1.2, 4.4),
			put('desk', 5.6, 3.2),
			put('cabinet', 12.4, -3.6, -Math.PI / 2),
			put('big-plant', 12.2, -7.2),
			put('big-plant', -12.2, 6.8)
		],
		spots: {
			queue: { x: 1.6, y: 3.3, z: -7.8 },
			phone: { x: 7.8, y: 1.5, z: -3.8 },
			monitor: { x: 4.0, y: 1.9, z: -4.0 },
			directory: { x: 11.0, y: 2.0, z: 5.0 },
			sticky: { x: -5.4, y: 2.6, z: -7.8 },
			printer: { x: 0.6, y: 1.8, z: 5.6 },
			whiteboard: { x: 10.8, y: 2.6, z: -5.8 },
			bin: { x: -1.2, y: 1.2, z: 4.4 },
			desk: { x: 5.6, y: 1.6, z: 3.0 }
		},
		people: { jordan: { x: 8.6, z: -1.0, yaw: OUT + 0.3 } }
	},
	'2': {
		puts: [
			put('long-desk', -8.4, -4.6),
			put('long-desk', -8.4, 0.4),
			put('long-desk', 1.0, -4.6),
			put('desk', 2.6, 1.6),
			put('desk', 6.6, -4.4),
			put('screen-wide', 9.6, -7.95, 0, 1.2),
			put('whiteboard', 11.2, 4.8, -0.7),
			put('sticky', -2.2, -7.99, 0, 0.55),
			put('printer', -12.2, 5.6, Math.PI / 2),
			put('coffee-counter', 6.8, 6.8, Math.PI),
			put('bin', -3.6, 4.6),
			put('big-plant', -0.8, 5.8),
			put('big-plant', 12.2, -7.2)
		],
		spots: {
			laptop: { x: 2.6, y: 1.8, z: 1.5 },
			monitors: { x: 2.6, y: 1.9, z: -4.8 },
			tv: { x: 9.6, y: 3.3, z: -7.8 },
			whiteboard: { x: 11.2, y: 2.6, z: 4.8 },
			sticky: { x: -2.2, y: 2.6, z: -7.8 },
			printer: { x: -12.1, y: 1.8, z: 5.6 },
			kitchen: { x: 6.8, y: 2.0, z: 6.8 },
			bin: { x: -3.6, y: 1.2, z: 4.6 },
			desk: { x: 6.6, y: 1.6, z: -4.6 }
		},
		people: { sam: { x: 4.8, z: -2.0, yaw: OUT + 0.6 }, devi: { x: -0.4, z: 3.4, yaw: OUT - 0.3 } }
	},
	'3': {
		puts: [
			...[-11.4, -10.2, -9.0, -7.8].map((x) => put('rack', x, -7.0)),
			put('cabinet', -6.9, -7.0, Math.PI / 2),
			put('sticky', -6.58, -7.0, Math.PI / 2),
			put('rack', -12.4, -1.2, Math.PI / 2),
			put('screen-wide', -1.6, -7.95, 0, 1.2),
			put('screen-wide', 2.6, -7.95, 0, 1.2),
			put('signing-station', -8.4, 1.8),
			put('long-desk', 5.0, -3.6),
			put('desk', 5.6, 2.8),
			put('whiteboard', 11.2, 4.8, -0.7),
			put('printer', -12.2, 5.4, Math.PI / 2),
			put('bin', 1.0, 4.8),
			put('big-plant', 12.2, -7.2)
		],
		spots: {
			pipeline: { x: 0.5, y: 3.3, z: -7.8 },
			runners: { x: -9.6, y: 2.7, z: -7.0 },
			signing: { x: -8.4, y: 1.9, z: 1.8 },
			monitor: { x: 5.0, y: 1.9, z: -3.8 },
			whiteboard: { x: 11.2, y: 2.6, z: 4.8 },
			sticky: { x: -6.5, y: 2.2, z: -7.0 },
			printer: { x: -12.1, y: 1.8, z: 5.4 },
			bin: { x: 1.0, y: 1.2, z: 4.8 },
			desk: { x: 5.6, y: 1.6, z: 2.6 }
		},
		people: { rosa: { x: -4.4, z: 3.6, yaw: OUT + 0.4 } }
	},
	'4': {
		puts: [
			put('screen-wall', 0, -7.95, 0, 0.6),
			put('soc-desk', 0, -3.0),
			put('desk', 8.6, 3.6),
			put('desk', -4.0, 3.4),
			put('kiosk', -10.4, 2.4, 0.4),
			put('whiteboard', -11.2, -4.2, Math.PI / 2 - 0.3),
			put('printer', 12.2, -6.4, -Math.PI / 2),
			put('coffee-counter', -6.6, 6.8, Math.PI),
			put('bin', 3.6, 5.6),
			put('big-plant', 12.2, 6.8)
		],
		spots: {
			wall: { x: 0, y: 3.4, z: -7.8 },
			feed: { x: -10.4, y: 2.0, z: 2.4 },
			dns: { x: -1.6, y: 2.0, z: -3.2 },
			monitor: { x: 8.6, y: 1.8, z: 3.4 },
			whiteboard: { x: -11.2, y: 2.6, z: -4.2 },
			printer: { x: 12.1, y: 1.8, z: -6.4 },
			coffee: { x: -6.6, y: 2.0, z: 6.8 },
			bin: { x: 3.6, y: 1.2, z: 5.6 },
			desk: { x: -4.0, y: 1.6, z: 3.2 }
		},
		people: { theo: { x: 5.6, z: 1.2, yaw: OUT - 0.2 } }
	},
	'5': {
		props: {
			'glass-legal': glassWall(-4.0, -3.92, -D, 1.2),
			'glass-legal-front': glassWall(-W, -4.0, 1.2, 1.28, 2.5, [-8.4, -7.0])
		},
		puts: [
			put('glass-legal', 0, 0),
			put('glass-legal-front', 0, 0),
			put('exec-desk', -8.6, -4.6, Math.PI),
			put('shelf', -8.6, -7.75),
			put('cabinet', -12.4, -2.0, Math.PI / 2),
			put('big-plant', -12.2, -7.2),
			put('screen-wide', 4.6, -7.95, 0, 1.2),
			put('desk', 1.6, -3.6),
			put('desk', 5.6, -3.6),
			put('desk', 1.6, 2.8),
			put('cabinet', 12.4, -6.6, -Math.PI / 2),
			put('cabinet', 12.4, -5.9, -Math.PI / 2),
			put('printer', 9.6, 5.6),
			put('printer', -1.4, 5.8),
			put('whiteboard', -1.6, -6.4, 0.3),
			put('bin', 4.0, 5.6),
			put('big-plant', 12.2, 6.8)
		],
		spots: {
			vendors: { x: 4.6, y: 3.0, z: -7.8 },
			inbox: { x: 5.6, y: 1.8, z: -3.7 },
			cabinet: { x: 12.3, y: 2.0, z: -6.2 },
			legal: { x: -8.6, y: 1.8, z: -4.6 },
			invoices: { x: 9.6, y: 1.8, z: 5.6 },
			whiteboard: { x: -1.6, y: 2.6, z: -6.4 },
			printer: { x: -1.4, y: 1.8, z: 5.8 },
			bin: { x: 4.0, y: 1.2, z: 5.6 },
			desk: { x: 1.6, y: 1.6, z: 2.6 }
		},
		people: { marisol: { x: 3.6, z: -0.6, yaw: OUT + 0.2 }, ken: { x: -6.0, z: -1.8, yaw: OUT - 0.2 } }
	},
	'6': {
		puts: [
			put('screen-wide', -6.4, -7.95, 0, 1.2),
			put('long-desk', -6.4, -3.4),
			put('shelf', 2.6, -7.75),
			put('shelf', 4.6, -7.75),
			put('whiteboard', 11.0, -4.8, -0.6),
			put('conference-table', 4.6, 2.8),
			put('cabinet', -12.4, 1.2, Math.PI / 2),
			put('cabinet', -12.4, 1.9, Math.PI / 2),
			put('sticky', -12.98, 4.6, Math.PI / 2, 0.35),
			put('printer', 10.0, 5.8),
			put('bin', -3.0, 5.4),
			put('big-plant', 12.2, -7.2)
		],
		spots: {
			register: { x: -6.4, y: 3.0, z: -7.8 },
			bia: { x: 3.6, y: 2.4, z: -7.6 },
			heatmap: { x: 11.0, y: 2.6, z: -4.8 },
			monitor: { x: -4.8, y: 1.9, z: -3.6 },
			files: { x: -12.3, y: 1.9, z: 1.6 },
			sticky: { x: -12.8, y: 2.3, z: 4.6 },
			table: { x: 2.4, y: 1.3, z: 2.8 },
			printer: { x: 10.0, y: 1.8, z: 5.8 },
			bin: { x: -3.0, y: 1.2, z: 5.4 }
		},
		people: { ada: { x: -1.0, z: 0.4, yaw: OUT + 0.3 } }
	},
	'7': {
		props: {
			'glass-ciso': glassWall(-4.6, -4.52, -D, -1.8),
			'glass-ciso-front': glassWall(-W, -4.6, -1.8, -1.72, 2.5, [-7.4, -6.0]),
			'glass-ceo': glassWall(4.52, 4.6, -D, -1.8),
			'glass-ceo-front': glassWall(4.6, W, -1.8, -1.72, 2.5, [6.0, 7.4])
		},
		puts: [
			put('glass-ciso', 0, 0),
			put('glass-ciso-front', 0, 0),
			put('glass-ceo', 0, 0),
			put('glass-ceo-front', 0, 0),
			put('exec-desk', -9.0, -5.4, Math.PI),
			put('exec-desk', 9.0, -5.4, Math.PI),
			put('shelf', 11.2, -7.75),
			put('big-plant', -12.2, -7.2),
			put('rug', 0, 3.4),
			put('board-table', 0, 3.4),
			put('screen-wide', 0, -7.95, 0, 1.2),
			put('whiteboard', -2.4, -6.0, 0.3),
			put('printer', -11.8, 5.6),
			put('coffee-counter', 9.6, 6.6, Math.PI),
			put('big-plant', 12.2, 3.6)
		],
		spots: {
			boardroom: { x: 0, y: 3.3, z: -7.8 },
			dana: { x: -9.8, y: 1.6, z: -5.8 },
			elliot: { x: 8.2, y: 1.6, z: -5.8 },
			pack: { x: 1.6, y: 1.5, z: 3.4 },
			whiteboard: { x: -2.4, y: 2.6, z: -6.0 },
			printer: { x: -11.8, y: 1.8, z: 5.6 },
			shelf: { x: 11.2, y: 2.4, z: -7.5 },
			coffee: { x: 9.6, y: 2.0, z: 6.6 }
		},
		people: { dana: { x: -6.8, z: -3.6, yaw: OUT + 0.3 }, elliot: { x: 6.8, z: -3.6, yaw: OUT - 0.3 } }
	},
	out: {
		puts: [
			put('coffee-counter', -2.2, -2.6),
			put('cafe-table', 1.8, 0.2),
			put('cafe-table', -2.0, 1.4),
			put('cafe-table', 3.4, 2.4),
			put('noticeboard', 2.8, -3.55, 0, 0),
			put('big-plant', -4.0, 3.2)
		],
		spots: {
			laptop: { x: 1.8, y: 1.4, z: 0.2 },
			phone: { x: -2.0, y: 1.4, z: 1.4 },
			board: { x: 2.8, y: 2.4, z: -3.4 },
			counter: { x: -2.2, y: 2.0, z: -2.6 },
			table: { x: 3.4, y: 1.4, z: 2.4 }
		},
		people: { lena: { x: 1.6, z: -1.4, yaw: OUT + 0.2 } }
	}
};

/** The café's half-extents. */
export const CAFE = { w: 4.8, d: 3.8 };

/** The café's own small shell: no elevator, an awning over the front. */
function cafeShell(): { props: Record<string, MapProp>; puts: Put[] } {
	const { w: CW, d: CD } = CAFE;
	const p: Record<string, MapProp> = {
		'cafe-slab': { solids: [cuboid(-CW, CW, -0.06, 0, -CD, CD)], material: 'tile' },
		'cafe-walls': {
			solids: [cuboid(-CW, CW, 0, 3.2, -CD - 0.2, -CD), cuboid(-CW - 0.2, -CW, 0, 3.2, -CD - 0.2, CD), cuboid(CW, CW + 0.2, 0, 3.2, -CD - 0.2, CD)],
			material: 'wall-warm'
		},
		awning: {
			solids: [-3.6, -1.8, 0, 1.8, 3.6].map((x) => cuboid(x - 0.9, x + 0.9, 2.75, 2.95, CD - 0.2, CD + 0.9)),
			material: ['awning', 'awning-2', 'awning', 'awning-2', 'awning']
		},
		'cafe-sign': (() => {
			const letters = text3d('CORNER CAFE', { size: 0.3, y: 3.25, z: CD + 0.95 - 0.04, depth: 0.03 });
			const w = textWidth('CORNER CAFE', 0.3) / 2 + 0.2;
			return { ghost: true, solids: [cuboid(-w, w, 3.12, 3.7, CD + 0.82, CD + 0.92), ...letters], material: ['sign', ...letters.map(() => 'sign-glow')] };
		})()
	};
	return {
		props: p,
		puts: [put('cafe-slab', 0, 0), put('cafe-walls', 0, 0), put('awning', 0, 0), put('cafe-sign', 0, 0)]
	};
}

// ── Materials ─────────────────────────────────────────────────────────────────
function materials(side: Side): Record<string, MapMaterial> {
	const tok = SIDE_TOKEN[side];
	return {
		...OFFICE.materials,
		slab: { face: ['--bg-elev', '--palette-slate', 0.16], edge: ['--border-strong', tok, 0.4] },
		fascia: { face: tok, lit: 0, glow: true },
		wall: { face: ['--border-strong', '--bg-elev', 0.62], edge: '--border-strong' },
		'wall-warm': { face: ['--palette-amber', '--bg-elev', 0.82], edge: '--border-strong' },
		glass: { face: ['--palette-sky', '--bg', 0.82], edge: ['--palette-sky', '--bg', 0.5] },
		'glass-low': { face: ['--palette-sky', '--bg', 0.86], edge: ['--palette-sky', '--fg', 0.3] },
		screen: { face: [tok, '--bg', 0.3], lit: 0, glow: true },
		'sign-glow': { face: tok, lit: 0, glow: true },
		'door-frame': { face: ['--palette-zinc', '--bg', 0.4], edge: tok },
		board: { face: ['--fg', '--bg', 0.1] },
		ink: { face: ['--bg', '--palette-sky', 0.4], lit: 0 },
		'ink-2': { face: '--palette-red', lit: 0 },
		sticky: { face: '--palette-yellow', lit: 0, glow: true },
		sofa: { face: ['--palette-slate', '--bg', 0.45] },
		rug: { face: [tok, '--bg', 0.84], lit: 0 },
		'binder-2': { face: ['--palette-sky', '--bg', 0.4] },
		bin: { face: ['--palette-slate', '--bg', 0.5], edge: '--border-strong' },
		'key-glow': { face: '--palette-amber', lit: 0, glow: true },
		cork: { face: ['--palette-amber', '--bg', 0.55] },
		awning: { face: ['--cc-out', '--bg', 0.35] },
		'awning-2': { face: ['--fg', '--bg', 0.25] }
	};
}

/** Screen props are made by size; these are the ones the layouts use. */
const screens: Record<string, MapProp> = {
	'screen-wide': screen(3.4, 1.7),
	'screen-wall': { ...screen(8.4, 2.0), solids: [...screen(8.4, 2.0).solids, ...[-2.1, 0, 2.1].map((x) => cuboid(x - 0.02, x + 0.02, 0.05, 1.95, 0.012, 0.02))], material: ['metal', 'screen', 'metal', 'metal', 'metal'] }
};

/** One floor's map, in its own frame. */
export function floorMap(id: FloorId): MapDef {
	const f = FLOOR[id];
	const L = LAYOUTS[id];
	const sh = id === 'out' ? cafeShell() : shell(id, L.windows ?? true);
	return {
		id: `halyard-${id}`,
		label: f.name,
		dev: true,
		materials: materials(f.side),
		props: { ...OFFICE.props, ...props, ...screens, ...sh.props, ...(L.props ?? {}) },
		chunks: OFFICE.chunks,
		puts: [...sh.puts, ...L.puts],
		spawn: { x: 0, y: 0, z: 0 },
		bounds: id === 'out' ? { x0: -CAFE.w, x1: CAFE.w, z0: -CAFE.d, z1: CAFE.d + 1.2 } : { x0: -W, x1: W, z0: -D, z1: D },
		ambient: 1
	};
}

export const spotsOf = (id: FloorId) => LAYOUTS[id].spots;
export const peopleOf = (id: FloorId) => LAYOUTS[id].people;
export const FLOOR_IDS: FloorId[] = ['B1', 'G', '1', '2', '3', '4', '5', '6', '7', 'out'];

// ── The rest of the tower: the ground it is cut into, the shaft, the roof ─────
export function towerMap(): MapDef {
	const top = 7 * LEVEL + WALL;
	const GX = 46, GZ = 28;
	const B = -LEVEL - SLAB; // the basement slab's underside
	const p: Record<string, MapProp> = {
		// The ground, cut along z = D like a section model so the basement shows.
		earth: {
			solids: [
				cuboid(-GX, -W - 0.25, B - 1.2, 0, -GZ, D),
				cuboid(SHAFT.x1 + 0.1, GX, B - 1.2, 0, -GZ, D),
				cuboid(-W - 0.25, SHAFT.x1 + 0.1, B - 1.2, 0, -GZ, -D - 0.25),
				cuboid(-W - 0.25, SHAFT.x1 + 0.1, B - 1.2, B, -D - 0.25, D)
			],
			material: 'earth'
		},
		street: {
			ghost: true,
			solids: [cuboid(-GX, -W - 0.25, 0, 0.02, D - 3.2, D - 0.2), cuboid(SHAFT.x1 + 0.1, GX, 0, 0.02, D - 3.2, D - 0.2)],
			material: 'street'
		},
		kerb: {
			ghost: true,
			solids: [cuboid(-GX, -W - 0.25, 0, 0.06, D - 0.2, D), cuboid(SHAFT.x1 + 0.1, GX, 0, 0.06, D - 0.2, D)],
			material: 'kerb'
		},
		roof: {
			solids: [
				cuboid(-W - 0.25, W + 0.25, top, top + 0.4, -D - 0.25, D),
				cuboid(-W - 0.25, W + 0.25, top + 0.4, top + 1.0, -D - 0.25, -D + 0.05),
				cuboid(-W - 0.25, -W + 0.05, top + 0.4, top + 1.0, -D - 0.25, D),
				cuboid(W - 0.05, W + 0.25, top + 0.4, top + 1.0, -D - 0.25, D),
				cuboid(-W - 0.25, W + 0.25, top + 0.4, top + 1.0, D - 0.3, D)
			],
			material: ['slab', 'wall', 'wall', 'wall', 'wall']
		},
		'roof-fascia': { ghost: true, solids: [cuboid(-W - 0.25, W + 0.25, top + 0.92, top + 1.04, D - 0.33, D + 0.03)], material: 'fascia-top' },
		'roof-unit': { solids: [cuboid(-6, -2.5, top + 0.4, top + 2.0, -4.5, -1.5), cuboid(3, 5, top + 0.4, top + 1.3, -4, -2)], material: 'unit' },
		// Posts at the shaft's four corners, glass between, a frame at each floor.
		shaft: {
			ghost: true,
			solids: [
				...[
					[SHAFT.x0, SHAFT.z0],
					[SHAFT.x1, SHAFT.z0],
					[SHAFT.x0, SHAFT.z1],
					[SHAFT.x1, SHAFT.z1]
				].map(([x, z]) => cuboid(x - 0.08, x + 0.08, B, top + 1.6, z - 0.08, z + 0.08)),
				...Array.from({ length: 10 }, (_, i) => cuboid(SHAFT.x0, SHAFT.x1, -LEVEL - SLAB + i * LEVEL, -LEVEL + i * LEVEL, SHAFT.z0, SHAFT.z1)),
				cuboid(SHAFT.x0 - 0.08, SHAFT.x1 + 0.08, top + 1.6, top + 2.0, SHAFT.z0 - 0.08, SHAFT.z1 + 0.08)
			],
			material: [...Array(4).fill('mullion'), ...Array(10).fill('shaft-floor'), 'mullion']
		},
		'shaft-glass': {
			ghost: true,
			solids: [cuboid(SHAFT.x1 - 0.03, SHAFT.x1, B, top + 1.6, SHAFT.z0, SHAFT.z1), cuboid(SHAFT.x0, SHAFT.x1, B, top + 1.6, SHAFT.z0, SHAFT.z0 + 0.03)],
			material: 'glass-low'
		},
		'roof-sign': (() => {
			const text = 'HALYARD SYSTEMS';
			const size = 1.0;
			const letters = text3d(text, { size, y: top + 1.25, z: D - 0.28, depth: 0.06 });
			const w = textWidth(text, size) / 2 + 0.4;
			return {
				ghost: true,
				solids: [cuboid(-w, w, top + 1.0, top + 2.5, D - 0.42, D - 0.3), ...letters],
				material: ['sign', ...letters.map(() => 'roof-glow')]
			};
		})(),
		'street-lamp': {
			ghost: true,
			solids: [cuboid(-0.06, 0.06, 0, 4.2, -0.06, 0.06), cuboid(-0.06, 0.06, 4.1, 4.2, 0, 0.9), cuboid(-0.2, 0.2, 3.95, 4.1, 0.6, 1.0)],
			material: ['steel', 'steel', 'lamp'],
			light: { y: 3.9, z: 0.8, tone: '--palette-amber', radius: 7 }
		},
		tree: {
			ghost: true,
			solids: [prism(octagon(0.15, 0.15), 0, 1.6), prism(octagon(1.0, 1.0), 1.6, 3.4), prism(octagon(0.7, 0.7), 3.4, 4.2)],
			material: ['wood', 'leaf', 'leaf']
		}
	};
	return {
		id: 'halyard-tower',
		label: 'Halyard tower',
		dev: true,
		materials: {
			...materials('hub'),
			earth: { face: ['--bg', '--palette-zinc', 0.12], edge: ['--border', '--bg', 0.3] },
			street: { face: ['--bg', '--palette-zinc', 0.2], lit: 0 },
			kerb: { face: ['--palette-zinc', '--bg', 0.55] },
			'shaft-floor': { face: ['--palette-zinc', '--bg', 0.6], edge: '--border-strong' },
			'fascia-top': { face: '--cc-risk', lit: 0, glow: true },
			'roof-glow': { face: '--fg', lit: 0, glow: true }
		},
		props: { ...OFFICE.props, ...p },
		puts: [
			put('earth', 0, 0),
			put('street', 0, 0),
			put('kerb', 0, 0),
			put('roof', 0, 0),
			put('roof-fascia', 0, 0),
			put('roof-unit', 0, 0),
			put('shaft', 0, 0),
			put('shaft-glass', 0, 0),
			put('roof-sign', 0, 0),
			...[-34, -15.2, 19, 34].map((x) => put('street-lamp', x, D - 2.6)),
			...[-37, -27, 22, 40].map((x, i) => put('tree', x, -4 - (i % 2) * 6))
		],
		spawn: { x: 0, y: 0, z: 0 },
		bounds: { x0: -GX, x1: GX, z0: -GZ, z1: GZ },
		ambient: 1
	};
}

/** The elevator car, drawn on its own so it can ride the shaft. */
export const CAR = {
	w: SHAFT.x1 - SHAFT.x0 - 0.3,
	d: SHAFT.z1 - SHAFT.z0 - 0.3,
	h: 2.6
};
