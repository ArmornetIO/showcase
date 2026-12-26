// ── Lobby characters, meshed for the first-person street ─────────────────────
// The lobby draws a player by projecting `figureParts` to SVG. The street needs
// the same solids as triangles, so they go through `meshPiece`, the kernel the
// map's props go through, and a player looks the same in the lobby as in the
// office: one assembler, two cameras.
//
// A figure is meshed once per look: every frame of the walk cycle plus a
// standing frame, concatenated per colour, so drawing one is choosing a slice
// rather than re-meshing a posed body every frame.
//
// Pure: no GL.
import {
	FRAMES,
	PIECE_VERT_FLOATS,
	REST,
	figureParts,
	meshPiece,
	poseAt,
	type ArtOpts,
	type CharacterSkin,
	type Pose
} from 'showcase';

/** A seat's look, as `resolve()` hands it back. */
export interface FigureLook {
	skin: CharacterSkin;
	art: ArtOpts;
}

/** Every vertex of one colour across all frames, frame after frame. */
export interface FigureGroup {
	color: string;
	/** A light source: drawn at full colour however dark the room. */
	emits: boolean;
	verts: Float32Array;
	/** Vertices per frame; the same every frame, since a pose moves solids
	 *  without changing their faces. */
	count: number;
}

/** The standing frame's index, after the walk's. */
export const STILL = FRAMES;

/** Metres walked per walk cycle: two steps. */
export const STRIDE_M = 1.4;

/** Your own arms' colours, for the first-person view: the arm mass and the plate. */
export function armColors({ skin, art }: FigureLook): { sleeve: string; hand: string } {
	return { sleeve: figureParts(skin, art).find((p) => p.name === 'arm')?.color ?? skin.color, hand: skin.color };
}

export function meshFigure(look: FigureLook): FigureGroup[] {
	return meshPoses(look, [...Array.from({ length: FRAMES }, (_, i) => poseAt('walk', i / FRAMES)), REST]);
}

/** One look in each of `poses`, frame after frame, per colour. */
function meshPoses({ skin, art }: FigureLook, poses: Pose[]): FigureGroup[] {
	const frames = poses.map((pose) => figureParts(skin, { ...art, pose }));
	// Grouped by what it is painted, as the map batches by material.
	const keyOf = (p: { color: string; emits: boolean }) => `${p.emits ? 'lamp' : 'body'}|${p.color}`;
	const keys = [...new Set(frames[0].map(keyOf))];
	// Measured standing, whatever the poses: an arm raised overhead must not
	// relight the whole body.
	const tall = Math.max(...figureParts(skin, { ...art, pose: REST }).flatMap((p) => p.solid.verts.map((v) => v.h)));
	return keys.map((key) => {
		const chunks = frames.map((parts) => {
			const verts = meshPiece(parts.filter((p) => keyOf(p) === key).map((p) => p.solid)).verts;
			// Height shading across the whole body, not per colour: `meshPiece`
			// normalises to its own pile, which would light a boot like a crown.
			for (let i = 0; i < verts.length; i += PIECE_VERT_FLOATS) verts[i + 6] = verts[i + 2] / tall;
			return verts;
		});
		const all = new Float32Array(chunks.reduce((n, c) => n + c.length, 0));
		chunks.reduce((o, c) => (all.set(c, o), o + c.length), 0);
		const [, color] = key.split('|');
		return { color, emits: key.startsWith('lamp'), verts: all, count: chunks[0].length / PIECE_VERT_FLOATS };
	});
}

// ── What a coworker is seen doing ────────────────────────────────────────────
// Every client draws every coworker from the poses the office relays, so a
// motion keyed off what those poses already say is one everybody nearby sees.
// The rig is four limbs swinging forward and back plus a bob (showcase's
// `Pose`), so each motion is big, on its own rhythm, and plain from across a
// room. Work is keyed by the STATION, never the task: a worm step and the job
// beside it are meant to look the same to anyone watching.
//
// Meshed on first use, per figure and motion (`meshMotion`), so a shift where
// nobody works costs what it did before.

export type Motion =
	| 'type'
	| 'parcels'
	| 'rack'
	| 'cables'
	| 'coffee'
	| 'lift'
	| 'hazard'
	| 'drawer'
	| 'wave'
	| 'vote'
	| 'sweep'
	| 'point'
	| 'seal'
	| 'escorted';

export interface MotionDef {
	id: Motion;
	label: string;
	/** What it should read as, from across the room. */
	hint: string;
	/** Seconds per cycle, or end to end for a one-off. */
	seconds: number;
	frames: number;
	/** Round and round while it lasts; a one-off plays once and is done. */
	loop: boolean;
}

export const MOTIONS: Record<Motion, MotionDef> = {
	type: { id: 'type', label: 'Typing', hint: 'Both hands at desk height, tapping in quick turns.', seconds: 1, frames: 16, loop: true },
	parcels: { id: 'parcels', label: 'Handling parcels', hint: 'Reach forward and down to the shelf, bring it back to the chest.', seconds: 1.8, frames: 12, loop: true },
	rack: { id: 'rack', label: 'Working the rack', hint: 'Both arms forward at chest height, pushing in and pulling out, feet braced.', seconds: 1.3, frames: 12, loop: true },
	cables: { id: 'cables', label: 'Pulling cables', hint: 'Both arms up, hand over hand.', seconds: 1.6, frames: 12, loop: true },
	coffee: { id: 'coffee', label: 'Coffee', hint: 'Pour with one hand at the counter, then the other cup up to the mouth.', seconds: 3.6, frames: 18, loop: true },
	lift: { id: 'lift', label: 'Lifting a badge', hint: 'A quick step in and a snatch at waist height.', seconds: 0.8, frames: 10, loop: false },
	hazard: { id: 'hazard', label: 'Dealing with a hazard', hint: 'A crouch, one arm reaching down to it.', seconds: 1.6, frames: 12, loop: false },
	drawer: { id: 'drawer', label: 'At a drawer', hint: 'Crouched at desk-drawer height, both hands fiddling with the lock.', seconds: 1.2, frames: 12, loop: true },
	wave: { id: 'wave', label: 'Calling a meeting', hint: 'One arm up, waving everybody over.', seconds: 2.4, frames: 16, loop: false },
	vote: { id: 'vote', label: 'Voting', hint: 'One hand raised and held.', seconds: 1.6, frames: 10, loop: false },
	sweep: { id: 'sweep', label: 'Sweeping', hint: 'One arm out at chest height, raised and lowered slowly, like holding a scanner.', seconds: 2, frames: 12, loop: true },
	point: { id: 'point', label: 'Pointing someone out', hint: 'An arm thrown straight out at them, with a jab.', seconds: 1.4, frames: 10, loop: false },
	seal: { id: 'seal', label: 'Sealing an area', hint: 'Both arms up, then chopped down level: closed.', seconds: 1.4, frames: 10, loop: false },
	escorted: { id: 'escorted', label: 'Escorted out', hint: 'Arms hanging, a slow, heavy shuffle.', seconds: 2.2, frames: 12, loop: true }
};

/** The work a station's fixture asks for, by station kind (office.yaml). */
export const STATION_MOTION: Record<string, Motion> = {
	dev_desk: 'type',
	delivery_shelf: 'parcels',
	desk: 'parcels',
	build_rack: 'rack',
	registry_rack: 'rack',
	comms_closet: 'cables',
	kitchen: 'coffee'
};

type Key = [t: number, pose: Partial<Pose>];
const ease = (u: number) => u * u * (3 - 2 * u);

/** Between keyed poses, eased; a loop runs from its last key back round to
 *  its first. Keys are sorted on `t` and start at 0. */
function keyed(keys: Key[], t: number, loop: boolean): Pose {
	const full = keys.map(([k, p]) => [k, { ...REST, ...p }] as const);
	const ends = loop ? [...full, [1, full[0][1]] as const] : full;
	let i = ends.findIndex(([k]) => k > t) - 1;
	if (i < 0) i = ends.length - 1;
	const [k0, a] = ends[i];
	const [k1, b] = ends[Math.min(i + 1, ends.length - 1)];
	const u = k1 > k0 ? ease(Math.min(1, (t - k0) / (k1 - k0))) : 0;
	const mix = (x: number, y: number) => x + (y - x) * u;
	return { legL: mix(a.legL, b.legL), legR: mix(a.legR, b.legR), armL: mix(a.armL, b.armL), armR: mix(a.armR, b.armR), bob: mix(a.bob, b.bob) };
}

/** A lunge: one leg forward, one back, the body lowered so neither foot
 *  leaves the floor by much. The rig has no knees; this is its crouch. */
const CROUCH: Partial<Pose> = { legL: 0.7, legR: -0.3, bob: -0.08 };

/** The pose `t` (0..1) through a motion. Angles swing forward, as `Pose`'s do:
 *  π/2 is an arm held straight out in front, π straight up. An arm "up" stops
 *  near 2.4: hung from the shoulder of a big-headed figure, straight up is
 *  behind the head, and forward of the face is where it reads. */
export function motionPose(m: Motion, t: number): Pose {
	const τ = 2 * Math.PI * t;
	switch (m) {
		case 'type': {
			const tap = Math.sin(4 * τ);
			return { ...REST, armL: 1.3 + 0.16 * tap, armR: 1.3 - 0.16 * tap, bob: 0.004 * Math.sin(8 * τ) };
		}
		case 'parcels':
			return keyed([[0, { armL: 0.55, armR: 0.5 }], [0.35, { armL: 1.3, armR: 1.35, bob: -0.035, legL: 0.15 }], [0.55, { armL: 1.3, armR: 1.35, bob: -0.035, legL: 0.15 }], [0.85, { armL: 0.6, armR: 0.55 }]], t, true);
		case 'rack': {
			const push = Math.sin(τ);
			return { legL: 0.18, legR: -0.12, armL: 1.5 + 0.22 * push, armR: 1.5 + 0.22 * push, bob: -0.012 - 0.01 * push };
		}
		case 'cables': {
			const pull = Math.sin(τ);
			return { ...REST, armL: 2.25 + 0.32 * pull, armR: 2.25 - 0.32 * pull, bob: 0.012 * (1 - Math.cos(2 * τ)) };
		}
		case 'coffee':
			return keyed([[0, { armL: 1.2, armR: 0.25 }], [0.12, { armL: 1.5, armR: 0.25 }], [0.3, { armL: 1.5, armR: 0.25 }], [0.4, { armL: 1.15, armR: 0.3 }], [0.52, { armL: 0.35, armR: 2.4 }], [0.75, { armL: 0.35, armR: 2.5 }], [0.9, { armL: 1.1, armR: 0.3 }]], t, true);
		case 'lift':
			return keyed([[0, {}], [0.3, { armR: 1.4, legR: 0.3, bob: -0.02 }], [0.5, { armR: 1.3, legR: 0.25, bob: -0.02 }], [0.8, { armR: 0.15 }], [1, {}]], t, false);
		case 'hazard':
			return keyed([[0, {}], [0.3, { ...CROUCH, armR: 0.8, armL: 0.3 }], [0.5, { ...CROUCH, armR: 1, armL: 0.35 }], [0.75, { ...CROUCH, armR: 0.85, armL: 0.3 }], [1, {}]], t, false);
		case 'drawer': {
			const jiggle = Math.sin(3 * τ);
			return { ...REST, ...CROUCH, armL: 0.9 + 0.08 * jiggle, armR: 0.9 - 0.08 * jiggle };
		}
		case 'wave': {
			const up = t < 0.15 ? ease(t / 0.15) : t > 0.85 ? ease((1 - t) / 0.15) : 1;
			const wag = t >= 0.15 && t <= 0.85 ? 0.38 * Math.sin(((t - 0.15) / 0.7) * 5 * 2 * Math.PI) : 0;
			return { ...REST, armR: up * 2.3 + wag, bob: 0.01 * up };
		}
		case 'vote':
			return keyed([[0, {}], [0.22, { armR: 2.45, bob: 0.01 }], [0.8, { armR: 2.4, bob: 0.01 }], [1, {}]], t, false);
		case 'sweep':
			return { ...REST, armL: 0.15, armR: 1.45 + 0.4 * Math.sin(τ) };
		case 'point':
			return keyed([[0, {}], [0.2, { armR: 1.6, armL: -0.25, legR: 0.2 }], [0.35, { armR: 1.4, armL: -0.25, legR: 0.2 }], [0.5, { armR: 1.6, armL: -0.25, legR: 0.2 }], [0.8, { armR: 1.6, armL: -0.25, legR: 0.2 }], [1, {}]], t, false);
		case 'seal':
			return keyed([[0, {}], [0.3, { armL: 2.45, armR: 2.45, bob: 0.015 }], [0.55, { armL: 1.35, armR: 1.35, bob: -0.02 }], [0.85, { armL: 1.45, armR: 1.45 }], [1, {}]], t, false);
		case 'escorted': {
			const s = Math.sin(τ);
			return { legL: s * 0.16, legR: -s * 0.16, armL: -0.12 - s * 0.03, armR: -0.12 + s * 0.03, bob: -0.02 - Math.abs(Math.cos(τ)) * 0.05 };
		}
	}
}

/** A motion's frames for one look, laid out as `meshFigure`'s are. */
export const meshMotion = (look: FigureLook, m: Motion): FigureGroup[] =>
	meshPoses(look, Array.from({ length: MOTIONS[m].frames }, (_, i) => motionPose(m, MOTIONS[m].loop ? i / MOTIONS[m].frames : i / (MOTIONS[m].frames - 1))));

/** The frame of a motion `s` seconds in: round and round for a loop, held on
 *  its last for a one-off that has finished (null then). */
export function motionFrame(m: Motion, s: number): number | null {
	const d = MOTIONS[m];
	if (d.loop) return Math.floor((((s / d.seconds) % 1) + 1) % 1 * d.frames) % d.frames;
	if (s < 0 || s >= d.seconds) return null;
	return Math.min(d.frames - 1, Math.round((s / d.seconds) * (d.frames - 1)));
}
