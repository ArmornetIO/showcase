<script lang="ts" module>
	import type { FloorId } from './data/types.js';

	/** Something clickable in the tower: a clue's object or a person. Placed in
	 *  its floor's own frame; the tower adds where the floor is. */
	export interface Marker {
		id: string;
		floor: FloorId;
		x: number;
		y: number;
		z: number;
		label: string;
		kind: 'object' | 'npc';
		/** new: not looked at yet. seen: done. locked: needs a toolkit item or the floor below. */
		state: 'new' | 'seen' | 'locked' | 'talk';
		color?: string;
	}

	/** Where the player is asked to walk: to a spot, or up to a person. */
	export interface WalkTo {
		id: string;
		floor: FloorId;
		x: number;
		z: number;
		/** Walking up to a person: stop in front of them rather than on them. */
		npc?: string;
	}
</script>

<script lang="ts">
	// ── The tower ───────────────────────────────────────────────────────────────
	// Halyard's floors drawn the way Insider Threat draws its office: each floor a
	// map composed by `composeMap`, drawn with game/map-gl's shaders, the cast as
	// BREACH figures. The tower is a stack of those maps cut open at the front,
	// like a section model. Going to a floor lifts every floor above it off, so
	// the camera can look down into it; the elevator car rides the shaft with
	// the camera.
	import {
		composeMap,
		createBuffer,
		createGlContext,
		createProgram,
		createVao,
		cuboid,
		FRAMES,
		IDENTITY,
		MAP_ATTRIBS,
		MAP_FRAG,
		MAP_VERT,
		MAX_LIGHTS,
		meshPiece,
		mul,
		orbitEye,
		perspective,
		PIECE_VERT_FLOATS,
		prefersReducedMotion,
		tokenRGB,
		toneRGB,
		tonesOf,
		view,
		type ComposedMap,
		type RGB,
		type Tone
	} from 'showcase';
	import { untrack } from 'svelte';
	import { meshFigure, STILL, STRIDE_M, type FigureLook } from '../insider/figures.js';
	import { navGrid, route, CELL, type NavGrid, type Point2 } from '../insider/nav.js';
	import { CAST, CAST_ORDER, lookOf } from './data/cast.js';
	import { FLOOR, SIDE_COLOR } from './data/building.js';
	import { CAFE, CAR, D, FLOOR_IDS, floorMap, LEVEL, LEVEL_OF, ORIGIN, peopleOf, SHAFT, towerMap, W } from './floors.js';

	interface Props {
		/** The floor the camera is on, or null for the whole tower. */
		focus: FloorId | null;
		markers?: Marker[];
		onmarker?: (id: string) => void;
		/** Floor name tags in the tower view, clickable. */
		tags?: boolean;
		/** Floors to mark in the tower view: the case's floors. */
		marked?: FloorId[];
		/** Stops whose tag is left off. */
		untagged?: FloorId[];
		onfloor?: (id: FloorId) => void;
		/** Shift the tower in the frame, in metres (negative moves it right). */
		shift?: number;
		/** The camera arrived where `focus` asked. */
		onarrive?: (id: FloorId | null) => void;
		/** People not drawn. */
		hidden?: string[];
		/** Metres to slide a floor view right, to make room for a panel. */
		offset?: number;
		/** A click on the canvas that wasn't a drag. */
		onbackground?: () => void;
		/** The player's look; they step out of the elevator on every floor. */
		player?: FigureLook;
		/** Walk the player somewhere; `onreach` fires once they're there and facing it. */
		walk?: WalkTo | null;
		onreach?: (id: string) => void;
		label: string;
	}

	let {
		focus,
		markers = [],
		onmarker,
		tags = false,
		marked = [],
		untagged = [],
		onfloor,
		shift = 0,
		onarrive,
		hidden = [],
		offset = 0,
		onbackground,
		player,
		walk = null,
		onreach,
		label
	}: Props = $props();

	let host = $state<HTMLDivElement | null>(null);
	let canvas = $state<HTMLCanvasElement | null>(null);
	let noGl = $state(false);
	const reduced = prefersReducedMotion();

	const markerEls: Record<string, HTMLElement> = $state({});
	const tagEls: Record<string, HTMLElement> = $state({});
	const nameEls: Record<string, HTMLElement> = $state({});
	let youEl = $state<HTMLElement | null>(null);

	/** Everything the frame reads that the page can change, kept current
	 *  without rebuilding the context. */
	const live = {
		focus: null as FloorId | null,
		markers: [] as Marker[],
		shift: 0,
		offset: 0,
		hidden: [] as string[],
		player: undefined as FigureLook | undefined,
		playerKey: '',
		walk: null as WalkTo | null
	};
	$effect(() => {
		live.focus = focus;
		live.markers = markers;
		live.shift = shift;
		live.offset = offset;
		live.hidden = hidden;
		live.walk = walk;
	});
	$effect(() => {
		live.player = player;
		live.playerKey = player ? JSON.stringify(player) : '';
	});

	const LIFT = 34;
	/** Metres a second the player walks, and the longest a walk may take: a
	 *  long walk across the floor is quickened to fit. */
	const SPEED = 4.2;
	const LONGEST_S = 3;
	/** The player's body, for the walk grid: what they bump into. */
	const HALF = { x: 0.26, y: 0.9, z: 0.26 };
	const FIGURE_H = 1.72;
	const FOV = 0.72;

	$effect(() => {
		const el = canvas;
		const root = host;
		if (!el || !root) return;

		let frameAsked = false;
		let raf = 0;
		const ask = () => {
			if (frameAsked) return;
			frameAsked = true;
			raf = requestAnimationFrame(frame);
		};

		const glc = createGlContext(el, { depth: true, alpha: false, onResize: () => ask() });
		if (!glc) {
			noGl = true;
			return;
		}
		const gl = glc.gl;
		const prog = createProgram(gl, MAP_VERT, MAP_FRAG);
		type Drawable = { vao: WebGLVertexArrayObject; count: number };
		const owned: (WebGLBuffer | WebGLVertexArrayObject)[] = [];
		const vao = (data: Float32Array): Drawable => {
			const buffer = createBuffer(gl, data);
			const v = createVao(gl, prog, [{ buffer, attribs: MAP_ATTRIBS }]);
			owned.push(buffer, v);
			return { vao: v, count: data.length / PIECE_VERT_FLOATS };
		};

		const T: Record<string, RGB> = {};
		const tone = (t: Tone): RGB => toneRGB(root, T, t);
		const bg = tokenRGB(root, ['--bg'])['--bg'];

		type Batch = { tris: Drawable; edges: Drawable | null; face: RGB; edge: RGB | null; lit: number; glow: boolean; code: boolean };
		function build(m: ComposedMap, code: boolean): Batch[] {
			Object.assign(T, tokenRGB(root!, tonesOf(m.def)));
			const mat = (id: string) => m.def.materials[id];
			return m.batches.map((b) => {
				const ma = mat(b.material);
				return {
					tris: vao(b.tris),
					edges: ma.edge ? vao(b.edges) : null,
					face: tone(ma.face),
					edge: ma.edge ? tone(ma.edge) : null,
					lit: ma.lit ?? 1,
					glow: !!ma.glow,
					code: code && b.material === 'screen'
				};
			});
		}

		const floors = FLOOR_IDS.map((id) => {
			const m = composeMap(floorMap(id), 7);
			const side = FLOOR[id].side;
			return { id, batches: build(m, side === 'dev' || side === 'security'), lights: m.lights, world: m.world };
		});
		const tower = composeMap(towerMap(), 3);
		const towerBatches = build(tower, false);
		const ROOF = new Set(['roof-glow', 'fascia-top', 'unit', 'slab', 'sign', 'wall']);
		const roof = towerBatches.filter((_, i) => ROOF.has(tower.batches[i].material));
		const ground = towerBatches.filter((_, i) => !ROOF.has(tower.batches[i].material));
		const lights = [
			...tower.lights.map((l) => ({ ...l, rgb: tone(l.tone) })),
			...floors.flatMap((f) => f.lights.map((l) => ({ ...l, id: f.id, rgb: tone(l.tone) })))
		];

		// The car: a lit box with a glass front, ridden by the camera.
		const carMesh = meshPiece([cuboid(-CAR.w / 2, CAR.w / 2, 0, CAR.h, -CAR.d / 2, CAR.d / 2)]);
		const carLight = meshPiece([cuboid(-CAR.w / 2 + 0.1, CAR.w / 2 - 0.1, CAR.h - 0.08, CAR.h - 0.02, -CAR.d / 2 + 0.1, CAR.d / 2 - 0.1)]);
		const car = { tris: vao(carMesh.verts), edges: vao(carMesh.edges), light: vao(carLight.verts) };
		const carFace = tone(['--palette-zinc', '--bg', 0.35]);
		const carEdge = tone('--cc-dev');
		const white = tone('--fg');

		// People: one meshed body each, standing.
		const people = CAST_ORDER.flatMap((id) => {
			const p = CAST[id];
			const at = peopleOf(p.floor)[id];
			if (!at) return [];
			const groups = meshFigure(lookOf(p));
			let tall = 0;
			for (const g of groups) for (let i = 2; i < g.count * PIECE_VERT_FLOATS; i += PIECE_VERT_FLOATS) tall = Math.max(tall, g.verts[i]);
			return [
				{
					id,
					floor: p.floor,
					at,
					k: FIGURE_H / Math.max(tall, 0.01),
					phase: id.length * 1.7,
					groups: groups.map((g) => ({ ...vao(g.verts), per: g.count, rgb: tone(g.color), emits: g.emits }))
				}
			];
		});

		// ── Walking ───────────────────────────────────────────────────────────
		// Each floor's walk grid, from the same hulls the floor is drawn from, with
		// the floor's people blocked out so nobody walks through Jordan.
		const navs = new Map<FloorId, NavGrid>();
		for (const fl of floors) {
			const g = navGrid(fl.world, HALF, 0.35);
			for (const [, at] of Object.entries(peopleOf(fl.id))) {
				if (!at) continue;
				for (let r = 0; r < g.rows; r++)
					for (let c = 0; c < g.cols; c++) {
						const x = g.x0 + (c + 0.5) * CELL, z = g.z0 + (r + 0.5) * CELL;
						if (Math.hypot(x - at.x, z - at.z) < 0.55) g.blocked[r * g.cols + c] = 1;
					}
			}
			navs.set(fl.id, g);
		}
		/** Where the player comes and goes: the elevator door, or the café's front. */
		const doorOf = (id: FloorId): Point2 => (id === 'out' ? { x: 0, z: CAFE.d + 0.7 } : { x: W - 0.6, z: 0 });
		const arriveAt = (id: FloorId): Point2 => (id === 'out' ? { x: -0.4, z: 2.2 } : { x: W - 2.8, z: 1.8 });
		const yawTo = (dx: number, dz: number) => Math.atan2(dx, -dz);
		const turn = (from: number, to: number, k: number) => from + (((to - from + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, k);

		const pl = {
			floor: null as FloorId | null,
			x: 0,
			z: 0,
			yaw: -Math.PI / 2,
			path: [] as Point2[],
			phase: 0,
			shown: false,
			leaving: false,
			ask: null as WalkTo | null,
			target: null as string | null,
			faceAt: null as Point2 | null,
			facing: 0,
			speed: SPEED
		};
		const setPath = (goal: Point2) => {
			const g = pl.floor ? navs.get(pl.floor) : undefined;
			pl.path = (g && route(g, { x: pl.x, z: pl.z }, goal)) || [];
			let len = 0;
			pl.path.reduce((a, b) => ((len += Math.hypot(b.x - a.x, b.z - a.z)), b), { x: pl.x, z: pl.z });
			pl.speed = Math.max(SPEED, len / LONGEST_S);
		};
		let body: { key: string; groups: { vao: WebGLVertexArrayObject; count: number; per: number; rgb: RGB; emits: boolean }[]; k: number } | null = null;
		function bodyFor() {
			if (!live.player) return null;
			if (body?.key === live.playerKey) return body;
			const groups = meshFigure(live.player);
			let tall = 0;
			for (const g of groups) for (let i = 2; i < g.count * PIECE_VERT_FLOATS; i += PIECE_VERT_FLOATS) tall = Math.max(tall, g.verts[i]);
			body = {
				key: live.playerKey,
				groups: groups.map((g) => ({ ...vao(g.verts), per: g.count, rgb: tone(g.color), emits: g.emits })),
				k: FIGURE_H / Math.max(tall, 0.01)
			};
			return body;
		}
		/** Each person's own turn, toward the player when they come close. */
		const look = new Map(people.map((p) => [p.id, p.at.yaw]));

		const u = (n: string) => gl.getUniformLocation(prog, n);
		const U = {
			vp: u('uVP'), model: u('uModel'), eye: u('uEye'), color: u('uColor'), fog: u('uFog'), lit: u('uLit'), far: u('uFar'),
			code: u('uCode'), time: u('uTime'), glow: u('uGlow'), amb: u('uAmb'), ln: u('uLN'), l: u('uL'), lc: u('uLC')
		};
		const lightPos = new Float32Array(MAX_LIGHTS * 4);
		const lightRGB = new Float32Array(MAX_LIGHTS * 3);
		const FAR = 320;
		const M = new Float32Array(16);
		const translate = (x: number, y: number, z: number) => {
			M.set(IDENTITY);
			M[12] = x;
			M[13] = y;
			M[14] = z;
			return M;
		};

		const draw = (g: Drawable, mode: number, color: RGB, lit: number, glow = false, first = 0, count = g.count) => {
			gl.bindVertexArray(g.vao);
			gl.uniform3fv(U.color, color);
			gl.uniform1f(U.lit, lit);
			gl.uniform1f(U.glow, glow ? 1 : 0);
			gl.drawArrays(mode, first, count);
		};
		const drawBatches = (bs: Batch[]) => {
			gl.enable(gl.POLYGON_OFFSET_FILL);
			gl.polygonOffset(1, 1);
			for (const b of bs) {
				gl.uniform1f(U.code, b.code ? 1 : 0);
				draw(b.tris, gl.TRIANGLES, b.face, b.lit, b.glow);
			}
			gl.uniform1f(U.code, 0);
			gl.disable(gl.POLYGON_OFFSET_FILL);
			for (const b of bs) if (b.edges && b.edge) draw(b.edges, gl.LINES, b.edge, 0);
		};

		// ── The camera ────────────────────────────────────────────────────────
		// Five springs: the point looked at (x, y, z), how far a floor view
		// stands off, and `c`, how close in it is (0 the whole tower, 1 a floor).
		// A ride pulls `c` back while the point travels, then dives in.
		type Spring = { x: number; v: number };
		const s = (x: number): Spring => ({ x, v: 0 });
		const start = untrack(() => focus);
		const o0 = ORIGIN[start ?? 'G'];
		const cam = { fx: s(o0.x), fy: s(o0.y + 1.2), fz: s(o0.z + 1.0), fd: s(start === 'out' ? 15 : 26), c: s(start ? 1 : 0) };
		const step = (sp: Spring, to: number, k: number, dt: number) => {
			sp.v += (-k * k * (sp.x - to) - 2 * k * sp.v) * dt;
			sp.x += sp.v * dt;
		};
		let arrived: FloorId | null | undefined = undefined;
		let dragYaw = 0;
		const yawSpring = s(0);
		const slide = s(0);
		/** 1 at the café, whose awning hides it from the floors' angle. */
		const cafe = s(0);
		/** The camera leans a little toward wherever the player is. */
		const lean = { x: s(0), z: s(0) };

		const t0 = performance.now();
		let last = t0;
		function frame(now: number) {
			frameAsked = false;
			if (glc!.lost) return;
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			const t = (now - t0) / 1000;

			// ── Where the camera wants to be ──────────────────────────────────
			const f = live.focus;
			const o = f ? ORIGIN[f] : null;
			const goal = o ? { x: o.x, y: o.y + 1.2, z: o.z + 1.0 } : { x: cam.fx.x, y: cam.fy.x, z: cam.fz.x };
			const away = Math.abs(cam.fy.x - goal.y) + Math.abs(cam.fx.x - goal.x) * 0.5;
			const cGoal = !f ? 0 : away > 1.2 ? 0.34 : 1;
			const K = reduced ? 40 : 2.6;
			step(cam.fx, goal.x, K, dt);
			step(cam.fy, goal.y, K, dt);
			step(cam.fz, goal.z, K, dt);
			step(cam.fd, f === 'out' ? 15 : 26, K, dt);
			step(cam.c, cGoal, reduced ? 40 : 2.2, dt);
			step(yawSpring, dragYaw, 6, dt);
			step(slide, live.offset, reduced ? 40 : 4, dt);
			step(cafe, f === 'out' ? 1 : 0, K, dt);
			const c = Math.max(0, Math.min(1, cam.c.x));
			const settled = Math.abs(cam.c.x - cGoal) < 0.01 && away < 0.05 && Math.abs(cam.c.v) < 0.02;
			if (settled && arrived !== f) {
				arrived = f;
				onarrive?.(f);
			}

			// ── The player ────────────────────────────────────────────────────
			// Off to the elevator when the floor changes; out of it once the
			// camera has arrived on the next one.
			if (!f) {
				pl.shown = false;
				pl.floor = null;
			} else if (pl.shown && pl.floor && pl.floor !== f && !pl.leaving) {
				pl.leaving = true;
				pl.target = null;
				setPath(doorOf(pl.floor));
			}
			if (f && arrived === f && pl.floor !== f) {
				pl.floor = f;
				const d = doorOf(f);
				pl.x = d.x;
				pl.z = d.z;
				pl.yaw = f === 'out' ? 0 : -Math.PI / 2;
				pl.shown = true;
				pl.leaving = false;
				pl.target = null;
				setPath(arriveAt(f));
			}
			const w = live.walk;
			if (w && w !== pl.ask && pl.shown && !pl.leaving && pl.floor === w.floor) {
				pl.ask = w;
				let goal: Point2 = { x: w.x, z: w.z };
				if (w.npc) {
					// Stop a step in front of them, on the side the player comes from.
					const dx = pl.x - w.x, dz = pl.z - w.z, d = Math.hypot(dx, dz);
					goal = d > 0.01 ? { x: w.x + (dx / d) * 1.15, z: w.z + (dz / d) * 1.15 } : { x: w.x, z: w.z + 1.15 };
				}
				setPath(goal);
				pl.target = w.id;
				pl.faceAt = { x: w.x, z: w.z };
				pl.facing = 0;
			}
			const walking = pl.shown && pl.path.length > 0;
			if (walking) {
				let left = pl.speed * (reduced ? 3 : 1) * dt;
				while (left > 0 && pl.path.length) {
					const nx = pl.path[0], dx = nx.x - pl.x, dz = nx.z - pl.z, d = Math.hypot(dx, dz);
					if (d > 0.001) pl.yaw = turn(pl.yaw, yawTo(dx, dz), dt * 12);
					const stepM = Math.min(d, left);
					if (d > 0.001) {
						pl.x += (dx / d) * stepM;
						pl.z += (dz / d) * stepM;
					}
					pl.phase += stepM / STRIDE_M;
					left -= stepM;
					if (stepM >= d) pl.path.shift();
				}
			} else if (pl.shown && pl.leaving) {
				pl.shown = false;
			} else if (pl.shown && pl.target && pl.faceAt) {
				// Turn to what was clicked, then open it.
				pl.yaw = turn(pl.yaw, yawTo(pl.faceAt.x - pl.x, pl.faceAt.z - pl.z), dt * 10);
				pl.facing += dt;
				if (pl.facing > (reduced ? 0 : 0.28)) {
					const id = pl.target;
					pl.target = null;
					onreach?.(id);
				}
			}
			// People turn toward a player who comes up to them.
			for (const p of people) {
				const near = pl.shown && pl.floor === p.floor && Math.hypot(pl.x - p.at.x, pl.z - p.at.z) < 2.8;
				const want = near ? yawTo(pl.x - p.at.x, pl.z - p.at.z) : p.at.yaw;
				look.set(p.id, turn(look.get(p.id) ?? p.at.yaw, want, dt * 5));
			}
			step(lean.x, pl.shown && pl.floor === f ? pl.x * 0.22 : 0, 2, dt);
			step(lean.z, pl.shown && pl.floor === f ? pl.z * 0.22 : 0, 2, dt);

			const aspect = glc!.cssWidth / Math.max(1, glc!.cssHeight);
			const tanH = Math.tan(FOV / 2);
			// The whole tower fits, café and shaft included.
			const towerDist = Math.max(27.5 / tanH, 24 / (tanH * aspect));
			const sway = reduced ? 0 : Math.sin(t / 7) * 0.16;
			const e = c * c * (3 - 2 * c);
			const towerShot = { x: -5.4 + live.shift, y: 17.6, z: 0, dist: towerDist, pitch: -0.1, yaw: sway };
			const floorShot = {
				x: cam.fx.x + slide.x + lean.x.x,
				y: cam.fy.x,
				z: cam.fz.x + lean.z.x,
				dist: cam.fd.x + Math.abs(slide.x) * 0.8,
				pitch: -0.68 - cafe.x * 0.34,
				yaw: 0
			};
			const shot = {
				x: towerShot.x + (floorShot.x - towerShot.x) * e,
				y: towerShot.y + (floorShot.y - towerShot.y) * e,
				z: towerShot.z + (floorShot.z - towerShot.z) * e,
				dist: towerShot.dist + (floorShot.dist - towerShot.dist) * e,
				pitch: towerShot.pitch + (floorShot.pitch - towerShot.pitch) * e,
				yaw: towerShot.yaw * (1 - e) + yawSpring.x * e
			};
			const eye = orbitEye({ target: { x: shot.x, y: shot.y, z: shot.z }, yaw: shot.yaw, pitch: shot.pitch, dist: shot.dist });

			// Every floor above the one looked at is lifted off, more the closer in.
			const level = cam.fx.x < -W ? 0 : (cam.fy.x - 1.2) / LEVEL;
			const liftOf = (id: FloorId) => {
				if (id === 'out') return 0;
				const k = Math.max(0, Math.min(1, LEVEL_OF[id] - level));
				return c * LIFT * k * k * (3 - 2 * k);
			};
			const roofLift = c * LIFT * Math.max(0, Math.min(1, 8 - level));

			glc!.resize();
			gl.useProgram(prog);
			gl.uniform3fv(U.amb, [1, 1, 1]);
			// The nearest lamps to where the camera looks.
			const near = lights
				.map((l) => {
					const lift = 'id' in l ? liftOf(l.id as FloorId) + ORIGIN[l.id as FloorId].y : 0;
					const ox = 'id' in l ? ORIGIN[l.id as FloorId].x : 0;
					return { l, x: l.x + ox, y: l.y + lift, z: l.z, d: Math.hypot(l.x + ox - shot.x, l.y + lift - shot.y) };
				})
				.sort((a, b) => a.d - b.d)
				.slice(0, MAX_LIGHTS);
			near.forEach((n, j) => {
				lightPos.set([n.x, n.y, n.z, n.l.radius], j * 4);
				lightRGB.set(n.l.rgb, j * 3);
			});
			gl.uniform1i(U.ln, near.length);
			gl.uniform4fv(U.l, lightPos);
			gl.uniform3fv(U.lc, lightRGB);

			gl.clearColor(bg[0], bg[1], bg[2], 1);
			gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
			const VP = mul(perspective(FOV, aspect, 0.5, FAR), view(eye.x, eye.y, eye.z, shot.yaw, shot.pitch));
			gl.uniformMatrix4fv(U.vp, false, VP);
			gl.uniform3f(U.eye, eye.x, eye.y, eye.z);
			gl.uniform3fv(U.fog, bg);
			gl.uniform1f(U.far, FAR);
			gl.uniform1f(U.time, t * 0.35);
			gl.enable(gl.DEPTH_TEST);
			gl.depthFunc(gl.LEQUAL);
			gl.enable(gl.CULL_FACE);

			// The ground and the shaft stay; the roof lifts with the top floor.
			gl.uniformMatrix4fv(U.model, false, IDENTITY);
			drawBatches(ground);
			gl.uniformMatrix4fv(U.model, false, translate(0, roofLift, 0));
			drawBatches(roof);

			for (const fl of floors) {
				const or = ORIGIN[fl.id];
				gl.uniformMatrix4fv(U.model, false, translate(or.x, or.y + liftOf(fl.id), or.z));
				drawBatches(fl.batches);
			}

			// The car rides the level the camera is at.
			const carY = Math.max(-LEVEL, Math.min(7 * LEVEL, cam.fx.x < -W ? 0 : cam.fy.x - 1.2));
			gl.uniformMatrix4fv(U.model, false, translate((SHAFT.x0 + SHAFT.x1) / 2, carY + 0.02, (SHAFT.z0 + SHAFT.z1) / 2));
			gl.enable(gl.POLYGON_OFFSET_FILL);
			draw(car.tris, gl.TRIANGLES, carFace, 1);
			draw(car.light, gl.TRIANGLES, white, 0, true);
			gl.disable(gl.POLYGON_OFFSET_FILL);
			draw(car.edges, gl.LINES, carEdge, 0);

			// People. A figure faces its local +z; this turns that to (sin, 0, −cos) of its yaw.
			for (const p of people) {
				if (live.hidden.includes(p.id)) continue;
				const or = ORIGIN[p.floor];
				const turned = look.get(p.id) ?? p.at.yaw;
				const yaw = turned + (reduced || Math.abs(turned - p.at.yaw) > 0.05 ? 0 : Math.sin(t * 0.4 + p.phase) * 0.18);
				const cc = Math.cos(yaw) * p.k, sn = Math.sin(yaw) * p.k;
				M.set([-cc, 0, -sn, 0, 0, p.k, 0, 0, sn, 0, -cc, 0, or.x + p.at.x, or.y + liftOf(p.floor), or.z + p.at.z, 1]);
				gl.uniformMatrix4fv(U.model, false, M);
				for (const g of p.groups) {
					gl.bindVertexArray(g.vao);
					gl.uniform3fv(U.color, g.rgb);
					gl.uniform1f(U.lit, 1);
					gl.uniform1f(U.glow, g.emits ? 1 : 0);
					gl.drawArrays(gl.TRIANGLES, STILL * g.per, g.per);
				}
			}
			// The player.
			const me = pl.shown && pl.floor ? bodyFor() : null;
			if (me && pl.floor) {
				const or = ORIGIN[pl.floor];
				const cc = Math.cos(pl.yaw) * me.k, sn = Math.sin(pl.yaw) * me.k;
				M.set([-cc, 0, -sn, 0, 0, me.k, 0, 0, sn, 0, -cc, 0, or.x + pl.x, or.y + liftOf(pl.floor), or.z + pl.z, 1]);
				gl.uniformMatrix4fv(U.model, false, M);
				const fr = walking ? Math.floor((pl.phase % 1) * FRAMES) % FRAMES : STILL;
				for (const g of me.groups) {
					gl.bindVertexArray(g.vao);
					gl.uniform3fv(U.color, g.rgb);
					gl.uniform1f(U.lit, 1);
					gl.uniform1f(U.glow, g.emits ? 1 : 0);
					gl.drawArrays(gl.TRIANGLES, fr * g.per, g.per);
				}
			}
			gl.bindVertexArray(null);

			// ── Labels over the canvas ────────────────────────────────────────
			const Wpx = glc!.cssWidth, Hpx = glc!.cssHeight;
			const project = (x: number, y: number, z: number) => {
				const cw = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
				if (cw <= 0.1) return null;
				const cx = (VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / cw;
				const cy = (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / cw;
				return { x: ((cx + 1) / 2) * Wpx, y: ((1 - cy) / 2) * Hpx };
			};
			const place = (node: HTMLElement | undefined, x: number, y: number, z: number, opacity: number) => {
				if (!node) return;
				const q = opacity > 0.02 ? project(x, y, z) : null;
				if (!q) {
					node.style.opacity = '0';
					node.style.pointerEvents = 'none';
					return;
				}
				node.style.opacity = opacity.toFixed(3);
				node.style.pointerEvents = opacity > 0.6 ? 'auto' : 'none';
				node.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`;
			};
			const close = Math.max(0, (c - 0.82) / 0.18);
			for (const mk of live.markers) {
				const or = ORIGIN[mk.floor];
				const on = mk.floor === f && arrived === f ? close : 0;
				place(markerEls[mk.id], or.x + mk.x, or.y + liftOf(mk.floor) + mk.y + (reduced ? 0 : Math.sin(t * 2 + mk.x) * 0.06), or.z + mk.z, on);
			}
			const far = Math.max(0, 1 - c / 0.3);
			for (const id of FLOOR_IDS) {
				const or = ORIGIN[id];
				if (id === 'out') place(tagEls[id], or.x, or.y + 4.6, or.z + 1, far);
				else place(tagEls[id], -W - 0.6, or.y + 1.7, D, far);
			}
			if (pl.floor) {
				const or = ORIGIN[pl.floor];
				place(youEl ?? undefined, or.x + pl.x, or.y + liftOf(pl.floor) + 2.15, or.z + pl.z, pl.shown && pl.floor === f ? close : 0);
			}
			for (const p of people) {
				const or = ORIGIN[p.floor];
				const on = p.floor === f && arrived === f && !live.hidden.includes(p.id) && !live.markers.some((m) => m.id === `npc:${p.id}` || m.id === `idle:${p.id}`) ? close : 0;
				place(nameEls[p.id], or.x + p.at.x, or.y + liftOf(p.floor) + 2.25, or.z + p.at.z, on);
			}

			ask();
		}
		ask();

		// A drag turns the view a little around the floor; it springs back on
		// release so the markers stay where they were authored to be seen.
		let downX = 0;
		let moved = 0;
		let dragging = false;
		const down = (e: PointerEvent) => {
			downX = e.clientX;
			moved = 0;
			dragging = true;
			el.setPointerCapture(e.pointerId);
		};
		const move = (e: PointerEvent) => {
			if (!dragging) return;
			moved = Math.max(moved, Math.abs(e.clientX - downX));
			dragYaw = Math.max(-0.55, Math.min(0.55, (e.clientX - downX) * 0.004));
		};
		const up = () => {
			if (dragging && moved < 5) onbackground?.();
			dragging = false;
			dragYaw = 0;
		};
		el.addEventListener('pointerdown', down);
		el.addEventListener('pointermove', move);
		el.addEventListener('pointerup', up);
		el.addEventListener('pointercancel', up);

		return () => {
			cancelAnimationFrame(raf);
			el.removeEventListener('pointerdown', down);
			el.removeEventListener('pointermove', move);
			el.removeEventListener('pointerup', up);
			el.removeEventListener('pointercancel', up);
			for (const ob of owned) {
				if (ob instanceof WebGLBuffer) gl.deleteBuffer(ob);
				else gl.deleteVertexArray(ob);
			}
			glc.dispose();
		};
	});

	const tagName = (id: FloorId) => (id === 'out' ? 'Corner Café' : FLOOR[id].name);
</script>

<div class="tower" bind:this={host} role="img" aria-label={label}>
	<canvas bind:this={canvas}></canvas>
	<div class="overlay">
		{#each FLOOR_IDS as id (id)}
			<button
				class="tag"
				class:marked={marked.includes(id)}
				class:hidden-tag={!tags || untagged.includes(id)}
				style:--c={SIDE_COLOR[FLOOR[id].side]}
				bind:this={tagEls[id]}
				onclick={() => onfloor?.(id)}
				tabindex={tags ? 0 : -1}
			>
				<span class="num">{FLOOR[id].button}</span>
				<span class="nm">{tagName(id)}</span>
				{#if marked.includes(id)}<span class="dot" aria-label="On this case"></span>{/if}
			</button>
		{/each}
		<span class="name you" bind:this={youEl}>You</span>
		{#each CAST_ORDER as id (id)}
			<span class="name" bind:this={nameEls[id]} style:--c={CAST[id].color}>{CAST[id].name.split(' ')[0]}</span>
		{/each}
		{#each markers as m (m.id)}
			<button
				class="marker {m.kind} {m.state}"
				style:--c={m.color ?? '#22D3EE'}
				bind:this={markerEls[m.id]}
				onclick={() => onmarker?.(m.id)}
				aria-label={m.label}
			>
				<span class="pin">
					{#if m.kind === 'npc'}
						<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v10H9l-5 4z" /></svg>
					{:else if m.state === 'locked'}
						<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="1.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
					{:else if m.state === 'seen'}
						<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
					{:else}
						<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m20 20-4.5-4.5" /></svg>
					{/if}
				</span>
				<span class="lbl">{m.label}</span>
			</button>
		{/each}
	</div>
	{#if noGl}
		<p class="nogl">This browser can't draw the tower in 3D.</p>
	{/if}
</div>

<style>
	/* The map's tones are read off this element, so the dark palette is pinned
	   here: the showcase's light theme would otherwise light the tower in
	   daylight colors. */
	.tower {
		--bg: #05070c;
		--bg-elev: #0b0e15;
		--fg: #eef4f6;
		--fg-dim: #97a3aa;
		--border: rgba(255, 255, 255, 0.08);
		--border-strong: rgba(255, 255, 255, 0.16);
		--accent: #22d3ee;
		--palette-emerald: #34d399;
		--palette-green: #4ade80;
		--palette-sky: #60a5fa;
		--palette-slate: #64748b;
		--palette-zinc: #a1a1aa;
		--palette-yellow: #facc15;
		--palette-amber: #fcd34d;
		--palette-orange: #fb923c;
		--palette-red: #f87171;
		--cc-dev: #22d3ee;
		--cc-hub: #e2e8f0;
		--cc-sec: #a78bfa;
		--cc-risk: #f5c451;
		--cc-out: #4ade80;
		position: absolute;
		inset: 0;
		background: var(--bg);
	}
	canvas {
		display: block;
		width: 100%;
		height: 100%;
		touch-action: pan-y;
		cursor: grab;
	}
	.overlay {
		position: absolute;
		inset: 0;
		pointer-events: none;
		overflow: hidden;
	}
	.tag,
	.marker,
	.name {
		position: absolute;
		left: 0;
		top: 0;
		opacity: 0;
		will-change: transform, opacity;
	}
	.tag {
		display: flex;
		align-items: center;
		gap: 8px;
		translate: -100% -50%;
		padding: 4px 10px 4px 4px;
		border: 1px solid color-mix(in srgb, var(--c) 40%, transparent);
		border-radius: 999px;
		background: rgba(6, 9, 15, 0.78);
		backdrop-filter: blur(6px);
		color: #e2e8f0;
		font: 600 12px/1 var(--font-sans, system-ui);
		white-space: nowrap;
		cursor: pointer;
	}
	.tag .num {
		display: grid;
		place-items: center;
		min-width: 24px;
		height: 24px;
		padding: 0 4px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--c) 22%, transparent);
		color: var(--c);
		font: 700 11px/1 var(--font-mono, ui-monospace);
	}
	.tag.marked {
		border-color: var(--c);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 18%, transparent);
	}
	.tag .dot {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--c);
		box-shadow: 0 0 8px var(--c);
	}
	.tag:hover {
		border-color: var(--c);
	}
	.hidden-tag {
		visibility: hidden;
	}
	.name.you {
		color: #05070c;
		background: #f8fafc;
		font-weight: 700;
	}
	.name {
		translate: -50% -100%;
		padding: 3px 8px;
		border-radius: 6px;
		background: rgba(6, 9, 15, 0.7);
		color: var(--c);
		font: 600 11px/1 var(--font-sans, system-ui);
		white-space: nowrap;
	}
	.marker {
		display: flex;
		align-items: center;
		gap: 6px;
		translate: -16px -50%;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		font: 600 12px/1 var(--font-sans, system-ui);
	}
	.pin {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: 50%;
		background: rgba(6, 9, 15, 0.85);
		border: 2px solid var(--c);
		color: var(--c);
		box-shadow: 0 0 14px color-mix(in srgb, var(--c) 45%, transparent);
	}
	.pin svg {
		width: 16px;
		height: 16px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.marker.new .pin {
		animation: pulse 1.8s ease-in-out infinite;
	}
	.marker.talk .pin {
		background: var(--c);
		color: #05070c;
		animation: pulse 1.8s ease-in-out infinite;
	}
	.marker.npc.seen .pin {
		background: rgba(6, 9, 15, 0.85);
		color: var(--c);
	}
	.marker.seen .pin {
		border-color: rgba(255, 255, 255, 0.35);
		color: rgba(255, 255, 255, 0.6);
		box-shadow: none;
	}
	.marker.locked .pin {
		border-style: dashed;
		color: rgba(255, 255, 255, 0.55);
		border-color: rgba(255, 255, 255, 0.4);
		box-shadow: none;
	}
	.lbl {
		padding: 5px 9px;
		border-radius: 6px;
		background: rgba(6, 9, 15, 0.82);
		color: #e2e8f0;
		white-space: nowrap;
		opacity: 0.9;
	}
	.marker.seen .lbl {
		color: rgba(226, 232, 240, 0.6);
	}
	.marker:hover .lbl,
	.marker:focus-visible .lbl {
		opacity: 1;
		background: #0b1220;
		outline: 1px solid var(--c);
	}
	@keyframes pulse {
		0%,
		100% {
			box-shadow: 0 0 0 0 color-mix(in srgb, var(--c) 55%, transparent);
		}
		50% {
			box-shadow: 0 0 0 8px color-mix(in srgb, var(--c) 0%, transparent);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.marker .pin {
			animation: none !important;
		}
	}
	.nogl {
		position: absolute;
		inset: auto 0 12px;
		margin: 0;
		text-align: center;
		font-size: 0.75rem;
		color: var(--fg-dim);
	}
</style>
