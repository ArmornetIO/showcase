// Space: the board as a moon floating among the stars. Its pieces are in the
// blocky style of the Winter and Halloween sets: astronauts, aliens, rockets,
// craters, boulders and beacons stand on it; UFOs, drifting astronauts,
// shooting stars and launching rockets move (`spaceMovers`). Map frame,
// metres, standing on y = 0; +z faces the camera.
import { cuboid, prism, type MapMaterial, type MapProp, type Solid } from 'showcase';
import { ISLANDS, boardSquare } from './game.js';
import type { Mover } from './landmarks.js';

type Pt = [number, number];
type Parts = [string, Solid[]][];
const TAU = Math.PI * 2;

// ── Shapes ─────────────────────────────────────────────────────────────────

/** A circle of points round (x, z), counter-clockwise in the pieces' frame. */
const ring = (r: number, sides: number, x = 0, z = 0): Pt[] =>
	Array.from({ length: sides }, (_, i) => {
		const a = (i / sides) * TAU;
		return [x + Math.cos(a) * r, -z + Math.sin(a) * r];
	});

/** One footprint at h0 joined to another of as many corners at h1 (h0 < h1). */
function loft(a: Pt[], h0: number, b: Pt[], h1: number): Solid {
	const k = a.length;
	return {
		verts: [...a.map(([e, n]) => ({ e, n, h: h0 })), ...b.map(([e, n]) => ({ e, n, h: h1 }))],
		faces: [
			Array.from({ length: k }, (_, i) => k - 1 - i),
			Array.from({ length: k }, (_, i) => k + i),
			...Array.from({ length: k }, (_, i) => {
				const j = (i + 1) % k;
				return [i, j, k + j, k + i];
			})
		]
	};
}

const round = (x: number, z: number, r: number, y0: number, y1: number, sides = 10) => prism(ring(r, sides, x, z), y0, y1);
const cone = (x: number, z: number, r0: number, r1: number, y0: number, y1: number, sides = 10) =>
	loft(ring(Math.max(0.004, r0), sides, x, z), y0, ring(Math.max(0.004, r1), sides, x, z), y1);

/** A ball as bands, from latitude `from` to `to` (−1 bottom, 1 top); `squash` flattens it. */
function ball(x: number, y: number, z: number, r: number, bands = 6, sides = 12, squash = 1, from = -1, to = 1): Solid[] {
	const out: Solid[] = [];
	for (let i = 0; i < bands; i++) {
		const t0 = from + ((to - from) * i) / bands, t1 = from + ((to - from) * (i + 1)) / bands;
		const r0 = r * Math.sqrt(Math.max(0, 1 - t0 * t0)), r1 = r * Math.sqrt(Math.max(0, 1 - t1 * t1));
		out.push(cone(x, z, r0, r1, y + t0 * r * squash, y + t1 * r * squash, sides));
	}
	return out;
}

/** A flat ring, in segments (each must be convex). */
function annulus(rIn: number, rOut: number, y0: number, y1: number, sides = 24, x = 0, z = 0): Solid[] {
	const p = (r: number, a: number): Pt => [x + Math.cos(a) * r, -z + Math.sin(a) * r];
	return Array.from({ length: sides }, (_, i) => {
		const a0 = (i / sides) * TAU, a1 = ((i + 1) / sides) * TAU;
		return prism([p(rIn, a0), p(rOut, a0), p(rOut, a1), p(rIn, a1)], y0, y1);
	});
}

/** Turned about the east–west axis through height `cy`: positive tips the top toward the camera. */
const tip = (solids: Solid[], angle: number, cy = 0): Solid[] =>
	solids.map((s) => ({
		faces: s.faces,
		verts: s.verts.map((v) => {
			const c = Math.cos(angle), sn = Math.sin(angle), h = v.h - cy;
			return { e: v.e, n: v.n * c - h * sn, h: cy + v.n * sn + h * c };
		})
	}));

const toProp = (parts: Parts, extra: Partial<MapProp> = {}): MapProp => ({
	ghost: true,
	solids: parts.flatMap(([, s]) => s),
	material: parts.flatMap(([m, s]) => s.map(() => m)),
	...extra
});
const toParts = (parts: Parts): Mover['parts'] => parts.map(([material, solids]) => ({ material, solids }));

/** Small, fast, seedable: the same sky every game. */
export function rng(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// ── Materials ──────────────────────────────────────────────────────────────

export const SPACE_MATERIALS: Record<string, MapMaterial> = {
	moon: { face: '#4a505b' },
	'moon-side': { face: '#3a3f48' },
	'moon-rim': { face: '#646b78', edge: '#8a92a0' },
	'moon-light': { face: '#6b7280', edge: '#7f8794' },
	'moon-dark': { face: '#363b44' },
	'moon-deep': { face: '#272b32' },
	'moon-dust': { face: '#555b67' },
	rock: { face: '#5b616d', edge: '#7c8492' },
	suit: { face: '#eef2f7', edge: '#ffffff' },
	'suit-dark': { face: '#8b95a5', edge: '#cbd5e1' },
	'trim-orange': { face: '#fb923c' },
	'trim-teal': { face: '#2dd4bf' },
	'trim-blue': { face: '#60a5fa' },
	'trim-red': { face: '#ef4444', edge: '#fca5a5' },
	visor: { face: '#f5c451', lit: 0, glow: true },
	'rover-body': { face: '#d7dde6', edge: '#ffffff' },
	'rover-wheel': { face: '#1f2530', edge: '#4b5563' },
	'rover-eye': { face: '#67e8f9', lit: 0, glow: true },
	solar: { face: '#1e3a8a', edge: '#60a5fa' },
	'alien-green': { face: '#4ade80', edge: '#bbf7d0' },
	'alien-violet': { face: '#a78bfa', edge: '#ddd6fe' },
	'alien-pink': { face: '#f472b6', edge: '#fbcfe8' },
	'alien-eye': { face: '#0b0f14' },
	'alien-glow': { face: '#d9f99d', lit: 0, glow: true },
	'rocket-white': { face: '#e5e7eb', edge: '#ffffff' },
	'rocket-dark': { face: '#374151', edge: '#6b7280' },
	'rocket-window': { face: '#7dd3fc', lit: 0, glow: true },
	pad: { face: '#2b3038', edge: '#f5c451' },
	flame: { face: '#fb923c', lit: 0, glow: true },
	'flame-core': { face: '#fef3c7', lit: 0, glow: true },
	metal: { face: '#9aa3b2', edge: '#d1d5db' },
	beacon: { face: '#f87171', lit: 0, glow: true },
	flag: { face: '#f5c451', edge: '#fff1c2' },
	'ufo-metal': { face: '#a8b2c1', edge: '#e2e8f0' },
	'ufo-dome': { face: '#67e8f9', lit: 0, glow: true },
	'ufo-light': { face: '#bef264', lit: 0, glow: true },
	// Drawn added, so the moon shows through the tractor beam.
	'beam-ufo': { face: ['#bef264', '#000000', 0.72], lit: 0 },
	star: { face: '#ffffff', lit: 0, glow: true },
	'star-dim': { face: '#7c8799', lit: 0, glow: true },
	'star-blue': { face: '#bfdbfe', lit: 0, glow: true },
	'star-gold': { face: '#fde68a', lit: 0, glow: true },
	'planet-a': { face: '#c4b5fd' },
	'planet-b': { face: '#8b5cf6' },
	'planet-ring': { face: '#e9d5ff', edge: '#f5f3ff' },
	'planet-red': { face: '#f97316' },
	'planet-red-dark': { face: '#c2410c' }
};

// ── Pieces ─────────────────────────────────────────────────────────────────

/** An astronaut: suit, boots, backpack, a round helmet with a gold visor, and
 *  a coloured chest panel. Waving lifts the right arm. */
function astronaut(trim: string, wave = false): Parts {
	return [
		[
			'suit',
			[
				cuboid(-0.2, -0.03, 0.1, 0.48, -0.1, 0.1),
				cuboid(0.03, 0.2, 0.1, 0.48, -0.1, 0.1),
				cuboid(-0.25, 0.25, 0.46, 0.88, -0.15, 0.15),
				cuboid(-0.37, -0.25, 0.5, 0.84, -0.08, 0.08),
				wave ? cuboid(0.25, 0.37, 0.8, 1.22, -0.08, 0.08) : cuboid(0.25, 0.37, 0.5, 0.84, -0.08, 0.08),
				cuboid(-0.21, 0.21, 0.5, 0.92, -0.32, -0.15),
				...ball(0, 1.04, 0, 0.22, 5, 12)
			]
		],
		[
			'suit-dark',
			[
				cuboid(-0.21, -0.02, 0, 0.12, -0.12, 0.15),
				cuboid(0.02, 0.21, 0, 0.12, -0.12, 0.15),
				cuboid(-0.38, -0.24, 0.42, 0.52, -0.09, 0.09),
				wave ? cuboid(0.24, 0.38, 1.2, 1.3, -0.09, 0.09) : cuboid(0.24, 0.38, 0.42, 0.52, -0.09, 0.09)
			]
		],
		[trim, [cuboid(-0.11, 0.11, 0.62, 0.76, 0.15, 0.17), cuboid(-0.22, 0.22, 0.7, 0.76, -0.33, -0.31)]],
		['visor', [cuboid(-0.15, 0.15, 0.95, 1.12, 0.12, 0.225)]]
	];
}

/** A little alien: big head, two black eyes (or one big one), antennae with lit tips. */
function alien(skin: string, cyclops = false): Parts {
	return [
		[
			skin,
			[
				cuboid(-0.1, -0.03, 0, 0.18, -0.05, 0.05),
				cuboid(0.03, 0.1, 0, 0.18, -0.05, 0.05),
				cone(0, 0, 0.17, 0.11, 0.16, 0.46, 10),
				cuboid(-0.25, -0.13, 0.26, 0.32, -0.03, 0.03),
				cuboid(0.13, 0.25, 0.26, 0.32, -0.03, 0.03),
				...ball(0, 0.62, 0, 0.26, 5, 12, 0.75),
				...(cyclops
					? [cuboid(-0.015, 0.015, 0.78, 1.02, -0.015, 0.015)]
					: [cuboid(-0.12, -0.09, 0.76, 0.98, -0.015, 0.015), cuboid(0.09, 0.12, 0.76, 0.98, -0.015, 0.015)])
			]
		],
		[
			'alien-eye',
			cyclops ? [cuboid(-0.1, 0.1, 0.55, 0.72, 0.15, 0.28)] : [cuboid(-0.18, -0.04, 0.57, 0.7, 0.15, 0.27), cuboid(0.04, 0.18, 0.57, 0.7, 0.15, 0.27)]
		],
		[
			'alien-glow',
			cyclops
				? [cuboid(-0.045, 0.045, 1.0, 1.09, -0.045, 0.045)]
				: [cuboid(-0.145, -0.065, 0.96, 1.04, -0.04, 0.04), cuboid(0.065, 0.145, 0.96, 1.04, -0.04, 0.04)]
		]
	];
}

/** A rocket on its fins: white body, a coloured band, nose and fins, a lit porthole. */
function rocket(trim: string): Parts {
	return [
		['rocket-white', [round(0, 0, 0.3, 0.32, 1.75, 10)]],
		[
			trim,
			[
				round(0, 0, 0.315, 1.08, 1.18, 10),
				cone(0, 0, 0.3, 0.02, 1.75, 2.45, 10),
				cuboid(0.22, 0.56, 0.2, 0.8, -0.03, 0.03),
				cuboid(-0.56, -0.22, 0.2, 0.8, -0.03, 0.03),
				cuboid(-0.03, 0.03, 0.2, 0.8, 0.22, 0.56),
				cuboid(-0.03, 0.03, 0.2, 0.8, -0.56, -0.22)
			]
		],
		['rocket-dark', [cone(0, 0, 0.17, 0.24, 0.12, 0.32, 10)]],
		['rocket-window', [cuboid(-0.1, 0.1, 1.36, 1.56, 0.25, 0.33)]]
	];
}

/** The pad a rocket stands on, its edge lit gold. */
const padParts = (): Parts => [['pad', [round(0, 0, 0.78, 0, 0.1, 12)]]];

/** A crater a metre across at scale 1: a raised rim, a dark floor, the
 *  shadow of the rim lying across the side the light comes from. */
function crater(): MapProp {
	return toProp([
		['moon-dust', annulus(1.0, 1.28, 0, 0.05, 20)],
		['moon-light', annulus(0.76, 1.0, 0, 0.17, 20)],
		['moon-dark', [round(0, 0, 0.8, 0, 0.03, 18)]],
		['moon-deep', [round(0.16, 0.12, 0.52, 0.03, 0.04, 16)]]
	]);
}

/** A boulder: a lumpy footprint, narrower at the top. */
function boulder(seed: number, w = 0.45, d = 0.38, h = 0.5): MapProp {
	const r = rng(seed);
	const k = 7;
	const foot: Pt[] = Array.from({ length: k }, (_, i) => {
		const a = ((i + (r() - 0.5) * 0.5) / k) * TAU;
		return [Math.cos(a) * w, Math.sin(a) * d];
	});
	const dx = (r() - 0.5) * 0.1, dz = (r() - 0.5) * 0.1;
	const top = foot.map(([e, n]) => [e * 0.55 + dx, n * 0.55 + dz] as Pt);
	return toProp([['rock', [loft(foot, 0, top, h)]]]);
}

/** A radio mast with a dish and a red light on top: what flanks a Board Gate. */
function beacon(): MapProp {
	return toProp(
		[
			['metal', [cuboid(-0.26, 0.26, 0, 0.12, -0.26, 0.26), cuboid(-0.05, 0.05, 0.12, 2.3, -0.05, 0.05), cuboid(-0.32, 0.32, 1.45, 1.51, -0.03, 0.03), cuboid(-0.03, 0.03, 1.45, 1.51, -0.32, 0.32)]],
			['suit-dark', tip([cone(0, 0, 0.06, 0.36, 1.78, 1.96, 12)], 0.5, 1.87)],
			['beacon', [cuboid(-0.08, 0.08, 2.3, 2.46, -0.08, 0.08)]]
		],
		{ light: { y: 2.38, tone: '#f87171', radius: 2.4, flicker: 0.5, group: 'beacon' } }
	);
}

/** A flag on a pole, in Armornet gold. */
const flag = (): MapProp =>
	toProp([
		['metal', [cuboid(-0.025, 0.025, 0, 2.0, -0.025, 0.025)]],
		['flag', [cuboid(0.025, 0.8, 1.5, 1.96, -0.012, 0.012)]]
	]);

/** A wheel at (x, z), its axle across the rover (along z), resting on y = 0. */
function wheel(x: number, z: number, r: number, w: number): Solid {
	// Built standing up, then tipped onto its side: (n, h) → (−h, n).
	const s = prism(ring(r, 8, 0, 0), -w / 2, w / 2);
	return { faces: s.faces, verts: s.verts.map((v) => ({ e: x + v.e, n: -z - v.h, h: r + v.n })) };
}

/** A rover's body, driving along +x: six wheels, a chassis with a coloured
 *  stripe, a solar deck and a whip antenna with a lit tip. Its head is apart
 *  (`roverHead`) so a driving rover can look about. */
function roverBody(trim: string): Parts {
	return [
		['rover-wheel', [-0.34, 0, 0.34].flatMap((x) => [wheel(x, 0.38, 0.14, 0.11), wheel(x, -0.38, 0.14, 0.11)])],
		['rover-body', [cuboid(-0.44, 0.44, 0.18, 0.38, -0.3, 0.3), cuboid(-0.42, 0.42, 0.1, 0.18, -0.06, 0.06)]],
		[trim, [cuboid(-0.4, 0.4, 0.24, 0.3, 0.3, 0.32), cuboid(-0.4, 0.4, 0.24, 0.3, -0.32, -0.3)]],
		['solar', [cuboid(-0.5, 0.2, 0.38, 0.42, -0.36, 0.36)]],
		['metal', [cuboid(-0.4, -0.37, 0.42, 1.0, -0.015, 0.015), cuboid(0.22, 0.28, 0.38, 0.84, -0.03, 0.03)]],
		['ufo-light', [cuboid(-0.42, -0.35, 1.0, 1.07, -0.035, 0.035)]]
	];
}

/** A rover's head on its mast, round the mast's axis: a box with two lit eyes facing +x. */
function roverHead(): Parts {
	return [
		['rover-body', [cuboid(-0.12, 0.12, 0.84, 0.99, -0.13, 0.13)]],
		['rover-eye', [cuboid(0.12, 0.15, 0.88, 0.95, -0.1, -0.025), cuboid(0.12, 0.15, 0.88, 0.95, 0.025, 0.1)]]
	];
}

/** A parked rover, head turned a little toward the camera. */
const rover = (trim: string): Parts => [
	...roverBody(trim),
	...roverHead().map(([m, so]) => [m, so.map((s) => ({ faces: s.faces, verts: s.verts.map((v) => {
		const c = Math.cos(0.6), sn = Math.sin(0.6);
		return { e: 0.25 + v.e * c - v.n * sn, n: v.e * sn + v.n * c, h: v.h };
	}) }))] as [string, Solid[]])
];

export const SPACE_PROPS: Record<string, MapProp> = {
	'astronaut-orange': toProp(astronaut('trim-orange')),
	'astronaut-teal': toProp(astronaut('trim-teal', true)),
	'astronaut-blue': toProp(astronaut('trim-blue')),
	'astronaut-wave': toProp(astronaut('trim-orange', true)),
	'alien-green': toProp(alien('alien-green')),
	'alien-violet': toProp(alien('alien-violet')),
	'alien-cyclops': toProp(alien('alien-pink', true)),
	'rocket-red': toProp([...rocket('trim-red'), ...padParts()]),
	'rocket-teal': toProp([...rocket('trim-teal'), ...padParts()]),
	pad: toProp(padParts()),
	crater: crater(),
	'boulder-a': boulder(3),
	'boulder-b': boulder(11, 0.36, 0.42, 0.38),
	'boulder-c': boulder(29, 0.6, 0.5, 0.62),
	beacon: beacon(),
	flag: flag(),
	'rover-orange': toProp(rover('trim-orange')),
	'rover-teal': toProp(rover('trim-teal'))
};

export const ASTRONAUTS = ['astronaut-orange', 'astronaut-teal', 'astronaut-blue', 'astronaut-wave'];
export const ALIENS = ['alien-green', 'alien-violet', 'alien-cyclops'];
export const BOULDERS = ['boulder-a', 'boulder-b', 'boulder-c'];
export const ROVERS = ['rover-orange', 'rover-teal'];

/** Rovers driving loops round bare ground, each looking about as it goes.
 *  `r` is how wide its loop is; `world.ts` finds the spots. */
export function roverMovers(spots: { x: number; z: number; r: number }[], deck: number): Mover[] {
	const trims = ['trim-orange', 'trim-teal', 'trim-blue'];
	return spots.flatMap((s, i) => {
		const dir = i % 2 ? -1 : 1, speed = 0.55 / s.r, K = 1.35;
		/** Where it is on its loop (a little oval), and which way it heads. */
		const where = (t: number) => {
			const a = dir * t * speed + i * 2.1;
			const x = s.x + Math.cos(a) * s.r, z = s.z + Math.sin(a) * s.r * 0.75;
			// Heading along the loop, the way it drives.
			const dx = -Math.sin(a) * s.r * dir, dz = Math.cos(a) * s.r * 0.75 * dir;
			return { x, z, yaw: Math.atan2(-dz, dx) };
		};
		const origin = { x: 0, y: deck, z: 0 };
		return [
			{
				id: `rover-${i}`,
				parts: toParts(roverBody(trims[i % trims.length])),
				at: origin,
				move: (w) => {
					const p = where(w.t);
					// A little bounce over the rough ground.
					return { ...p, y: Math.abs(Math.sin(w.t * 6 + i)) * 0.02, sx: K, sy: K, sz: K };
				}
			},
			{
				id: `rover-head-${i}`,
				parts: toParts(roverHead()),
				at: origin,
				move: (w) => {
					const p = where(w.t);
					// On its mast, 0.25 m ahead of the middle, looking side to side.
					const m = 0.25 * K;
					return { x: p.x + Math.cos(p.yaw) * m, z: p.z - Math.sin(p.yaw) * m, y: Math.abs(Math.sin(w.t * 6 + i)) * 0.02, yaw: p.yaw + Math.sin(w.t * 0.7 + i) * 0.9, sx: K, sy: K, sz: K };
				}
			}
		] satisfies Mover[];
	});
}

// ── The moon ───────────────────────────────────────────────────────────────

/** The moon: a disc round the board's middle, wide enough to hold every board. */
export function moonDisc(): { x: number; z: number; r: number } {
	const B = boardSquare();
	const x = (B.x0 + B.x1) / 2, z = (B.z0 + B.z1) / 2;
	let r = 0;
	for (const i of ISLANDS)
		for (const [px, pz] of [[i.x0, i.z0], [i.x1, i.z0], [i.x0, i.z1], [i.x1, i.z1]]) r = Math.max(r, Math.hypot(px - x, pz - z));
	return { x, z, r: r + 3.2 };
}

/** The moon's body: a slab the boards stand on, a rounded underside, and a
 *  raised lip round its edge. */
export function moonParts(deck: number): Parts {
	const M = moonDisc();
	const SIDES = 96;
	const under: Solid[] = [];
	const depth = M.r * 0.32, bands = 7;
	for (let i = 0; i < bands; i++) {
		// Latitude down the underside: a flattened half ball.
		const t0 = 1 - (i + 1) / bands, t1 = 1 - i / bands;
		const r0 = M.r * Math.sqrt(1 - (1 - t0) ** 2), r1 = M.r * Math.sqrt(1 - (1 - t1) ** 2);
		under.push(loft(ring(Math.max(0.5, r0), SIDES, M.x, M.z), -depth * (1 - t0) - 0.2, ring(r1, SIDES, M.x, M.z), -depth * (1 - t1) - 0.2));
	}
	return [
		['moon', [prism(ring(M.r, SIDES, M.x, M.z), -0.2, deck)]],
		['moon-side', under],
		['moon-rim', annulus(M.r - 0.9, M.r, deck, deck + 0.26, SIDES, M.x, M.z)]
	];
}

/** Stars all round, near and far, so the moon floats among them whichever
 *  way the camera looks. One prop: it costs nothing to draw each frame. */
export function starfield(): MapProp {
	const M = moonDisc();
	const r = rng(7);
	const parts: Parts = [['star', []], ['star-dim', []], ['star-blue', []], ['star-gold', []]];
	for (let i = 0; i < 1400; i++) {
		// Even over the sphere: height uniform, angle uniform.
		const y = r() * 2 - 1, a = r() * TAU, k = Math.sqrt(1 - y * y);
		const d = 210 + r() * 70;
		const pick = r();
		const s = 0.28 + r() * r() * 0.7;
		const which = pick < 0.5 ? 1 : pick < 0.8 ? 0 : pick < 0.92 ? 2 : 3;
		const cx = M.x + Math.cos(a) * k * d, cy = y * d, cz = M.z + Math.sin(a) * k * d;
		parts[which][1].push(cuboid(cx - s, cx + s, cy - s, cy + s, cz - s, cz + s));
	}
	return toProp(parts);
}

/** A banded giant with a tilted ring, and a small red planet: far out, so
 *  they sit in the dark beyond the moon's edge. */
export function planets(): { id: string; prop: MapProp; x: number; y: number; z: number; yaw: number }[] {
	const M = moonDisc();
	const bands = ball(0, 0, 0, 20, 10, 28);
	const giant: Parts = [
		['planet-a', bands.filter((_, i) => i % 2 === 0)],
		['planet-b', bands.filter((_, i) => i % 2 === 1)],
		['planet-ring', tip(annulus(27, 40, -0.4, 0.4, 48), 0.42)]
	];
	const red = ball(0, 0, 0, 9, 8, 20);
	const mars: Parts = [
		['planet-red', red.filter((_, i) => i !== 2 && i !== 5)],
		['planet-red-dark', red.filter((_, i) => i === 2 || i === 5)]
	];
	return [
		{ id: 'planet-giant', prop: toProp(giant), x: M.x - 150, y: -60, z: M.z - 120, yaw: 0.5 },
		{ id: 'planet-red', prop: toProp(mars), x: M.x + 170, y: -45, z: M.z - 70, yaw: 0 }
	];
}

/** Where rockets stand on the moon's edge, ready to launch. */
export function launchSites(): { x: number; z: number }[] {
	const M = moonDisc();
	return [0.55, 2.35, 3.9, 5.4].map((a) => ({ x: M.x + Math.cos(a) * (M.r - 2.6), z: M.z + Math.sin(a) * (M.r - 2.6) }));
}

// ── What moves ─────────────────────────────────────────────────────────────

/** A shooting star along +x: a tapering tail, a bright head at x = 0. */
const streak = (len: number, w: number): Mover['parts'] => [
	{ solids: [cuboid(-len, -len * 0.55, -w * 0.35, w * 0.35, -w * 0.35, w * 0.35), cuboid(-len * 0.55, -len * 0.2, -w * 0.65, w * 0.65, -w * 0.65, w * 0.65), cuboid(-len * 0.2, 0, -w, w, -w, w)], material: 'star-blue' },
	{ solids: [cuboid(-w * 1.8, w * 1.8, -w * 1.8, w * 1.8, -w * 1.8, w * 1.8)], material: 'star' }
];

/** UFOs over every board (one now and then shining a tractor beam down),
 *  astronauts drifting overhead, shooting stars, and rockets that launch from
 *  the moon's edge and are rolled back out. */
export function spaceMovers(deck: number): Mover[] {
	const D = deck;
	const out: Mover[] = [];
	const M = moonDisc();
	const origin = { x: 0, y: 0, z: 0 };

	// UFOs: a saucer with a glowing dome and a ring of lights, spinning.
	const saucer: Mover['parts'] = [
		{ solids: [cone(0, 0, 0.45, 1.25, -0.12, 0.08, 16), cone(0, 0, 1.25, 0.6, 0.08, 0.3, 16)], material: 'ufo-metal' },
		{ solids: ball(0, 0.3, 0, 0.52, 3, 14, 1, 0, 1), material: 'ufo-dome' },
		{ solids: Array.from({ length: 8 }, (_, i) => {
			const a = (i / 8) * TAU, x = Math.cos(a) * 1.1, z = Math.sin(a) * 1.1;
			return cuboid(x - 0.08, x + 0.08, 0.02, 0.14, z - 0.08, z + 0.08);
		}), material: 'ufo-light' }
	];
	ISLANDS.filter((isl) => isl.board !== 'start' && isl.board !== 'exit').forEach((isl, i) => {
		const bx = (isl.x0 + isl.x1) / 2, bz = (isl.z0 + isl.z1) / 2;
		const r = Math.min(isl.x1 - isl.x0, isl.z1 - isl.z0) * 0.3;
		const where = (t: number) => {
			const a = t * 0.16 + i * 1.7;
			return { x: bx + Math.cos(a) * r, z: bz - Math.sin(a) * r * 0.7, y: D + 7.4 + Math.sin(t * 0.9 + i) * 0.35 };
		};
		out.push({
			id: `ufo-${i}`,
			parts: saucer,
			at: origin,
			move: (w) => ({ ...where(w.t), yaw: w.t * 0.9, roll: Math.sin(w.t * 0.7 + i) * 0.08 })
		});
		// The beam: on for a few seconds in every fourteen, each UFO in its turn.
		out.push({
			id: `ufo-beam-${i}`,
			parts: [{ solids: [cone(0, 0, 1.4, 0.34, -7.4, -0.1, 16)], material: 'beam-ufo' }],
			at: origin,
			move: (w) => {
				const s = (w.t + i * 2.8) % 14;
				if (s > 3.4) return null;
				const k = Math.min(1, s / 0.4, (3.4 - s) / 0.4);
				return { ...where(w.t), bright: k, sx: 0.6 + 0.4 * k, sz: 0.6 + 0.4 * k };
			}
		});
	});

	// Two astronauts out for a spacewalk, turning slowly as they drift: high
	// enough to be above the camera in play, seen from the overview.
	const walker = toParts(astronaut('trim-orange', true));
	const walker2 = toParts(astronaut('trim-teal'));
	for (let i = 0; i < 2; i++)
		out.push({
			id: `spacewalk-${i}`,
			parts: i ? walker2 : walker,
			at: origin,
			move: (w) => {
				const t = w.t + i * 40;
				return {
					x: M.x + Math.sin(t * 0.045 + i * 2) * M.r * 0.45,
					z: M.z + Math.sin(t * 0.06 + 1 + i) * M.r * 0.35,
					y: D + 20 + i * 5 + Math.sin(t * 0.4) * 0.8,
					yaw: t * 0.12,
					tilt: Math.sin(t * 0.17) * 0.5,
					roll: Math.sin(t * 0.23 + i) * 0.6,
					sx: 2.4,
					sy: 2.4,
					sz: 2.4
				};
			}
		});

	// Shooting stars: some across the sky over the moon, more far out among the stars.
	const over = [
		{ a: [-0.9, -0.3], b: [0.7, 0.5], y: 24, every: 9, at: 0 },
		{ a: [0.8, -0.8], b: [-0.6, 0.4], y: 20, every: 11, at: 4 },
		{ a: [-0.4, 0.9], b: [0.6, -0.5], y: 28, every: 13, at: 8 }
	];
	over.forEach((s, i) => {
		const ax = M.x + s.a[0] * M.r, az = M.z + s.a[1] * M.r, bx = M.x + s.b[0] * M.r, bz = M.z + s.b[1] * M.r;
		const yaw = Math.atan2(-(bz - az), bx - ax);
		out.push({
			id: `meteor-${i}`,
			parts: streak(5, 0.09),
			at: origin,
			move: (w) => {
				const p = ((w.t + s.at) % s.every) / 1.3;
				if (p > 1) return null;
				return { x: ax + (bx - ax) * p, z: az + (bz - az) * p, y: D + s.y - p * 6, yaw, roll: -0.2, bright: Math.min(1, p * 5, (1 - p) * 3) };
			}
		});
	});
	for (let i = 0; i < 6; i++) {
		const a0 = (i / 6) * TAU + 0.4;
		const R = 165, y0 = -18 - (i % 3) * 22;
		out.push({
			id: `meteor-far-${i}`,
			parts: streak(22, 0.4),
			at: origin,
			move: (w) => {
				const p = ((w.t + i * 2.3) % 12) / 1.6;
				if (p > 1) return null;
				const a = a0 + p * 0.28;
				const x = M.x + Math.cos(a) * R, z = M.z + Math.sin(a) * R;
				// Heading along the circle, the way it moves.
				const yaw = Math.atan2(-Math.cos(a), -Math.sin(a));
				return { x, z, y: y0 - p * 14, yaw, roll: -0.3, bright: Math.min(1, p * 5, (1 - p) * 3) };
			}
		});
	}

	// Rockets on the moon's edge: each in its turn shakes, lights and climbs
	// out of sight, then the next is rolled out onto the pad.
	const ships = [toParts(rocket('trim-red')), toParts(rocket('trim-teal'))];
	const CYCLE = 36, IGNITE = 26, LIFT = 27.5;
	launchSites().forEach((site, i) => {
		const phase = (t: number) => (t + i * 9) % CYCLE;
		const climb = (s: number) => (s < LIFT ? 0 : (s - LIFT) ** 2 * 2.4);
		const shake = (s: number) => (s > IGNITE && s < LIFT + 1 ? Math.sin(s * 70) * 0.035 : 0);
		out.push({
			id: `launch-${i}`,
			parts: ships[i % 2],
			at: { x: site.x, y: D + 0.1, z: site.z },
			move: (w) => {
				const s = phase(w.t);
				if (climb(s) > 160) return null;
				// Rolled out: it fades up onto the pad.
				return { y: climb(s), x: shake(s), sx: 1.25, sy: 1.25, sz: 1.25, bright: Math.min(1, s / 1.5) };
			}
		});
		out.push({
			id: `launch-flame-${i}`,
			parts: [
				{ solids: [cone(0, 0, 0.03, 0.3, -1.8, 0.14, 10)], material: 'flame' },
				{ solids: [cone(0, 0, 0.02, 0.17, -1.0, 0.14, 10)], material: 'flame-core' }
			],
			at: { x: site.x, y: D + 0.1, z: site.z },
			move: (w) => {
				const s = phase(w.t);
				if (s < IGNITE || climb(s) > 160) return null;
				const lit = Math.min(1, (s - IGNITE) / 1.2);
				return { y: climb(s) + 0.15, x: shake(s), sx: 1.25, sz: 1.25, sy: 0.3 + lit * 1.6, bright: 0.6 + 0.4 * Math.abs(Math.sin(w.t * 25)) };
			}
		});
	});
	return out;
}
