<script lang="ts">
	// ── The board, in 3D ────────────────────────────────────────────────────────
	// The map from world.ts drawn the way BREACH and Insider Threat draw theirs:
	// `composeMap`, game/map-gl's shaders, and the players as BREACH figures
	// meshed by insider/figures.ts, walking tile to tile.
	//
	// Nobody steers the camera in play. Like BREACH's, it is directed by the
	// game: the whole board at the start, down to the Start for the first round,
	// close on whoever is moving, out over a crossroads while a route is chosen,
	// and out and back in between turns. Only the game studio hands it over.
	import {
		Figure,
		Icon,
		IDENTITY,
		MAP_ATTRIBS,
		MAP_FRAG,
		MAP_VERT,
		MAX_LIGHTS,
		box,
		octagon,
		prism,
		composeMap,
		createBuffer,
		createGlContext,
		createProgram,
		createVao,
		meshPiece,
		mix3,
		mul,
		orbitEye,
		perspective,
		prefersReducedMotion,
		tokenRGB,
		toneRGB,
		tonesOf,
		view,
		FRAMES,
		PIECE_VERT_FLOATS,
		type RGB,
		type Tone
	} from 'showcase';
	import { meshFigure, STILL, STRIDE_M } from '../insider/figures.js';
	import {
		BOARDS,
		BOARD_ORDER,
		EVENTS,
		EXIT,
		FRAMES as BOARD_FRAMES,
		FORKS,
		ISLANDS,
		KIND,
		SPACES,
		START,
		STOP,
		VENDORS,
		spaceById,
		type BoardId,
		type ForkId,
		type Space
	} from './game.js';
	import { boardSquare, buildWorld, mapExtent, DECK, LANDMARKS, THEME_LIGHT, TILE_TOP } from './world.js';
	import { CHIP_FRAG, CHIP_KINDS, CHIP_VERT, ICON_INK, chipAtlas } from './chips.js';
	import { BERTH_COUNT, CODE, FX_AT, LIFT, LIGHT, additive, annulus, column, toneOf, type Berth, type Flag, type FxKind, type Pose, type StudioScene, type WorldState } from './landmarks.js';
	import type { StudioPick as Pick } from './world.js';
	import type { Game, Player } from './game.svelte.js';

	interface Props {
		game: Game;
		/** Title backdrop: the whole board turning slowly, no pins. */
		preview?: boolean;
		/** The game studio's board: no players and no turns. The camera is the
		 *  user's (drag, scroll, the controls on the board, or keys) and a click
		 *  picks a tile or a building. */
		studio?: boolean;
		selected?: Pick | null;
		onpick?: (p: Pick | null) => void;
		/** Bumped by every edit, so the board is rebuilt with it. */
		rev?: number;
		showMarkers?: boolean;
		showLabels?: boolean;
		/** The studio's hand-set lasting states, in place of the game's. */
		scene?: StudioScene;
	}
	let {
		game,
		preview = false,
		studio = false,
		selected = null,
		onpick,
		rev = 0,
		showMarkers = true,
		showLabels = true,
		scene
	}: Props = $props();
	type Cam = { x: number; z: number; dist: number; pitch: number; yaw: number };
	/** The studio's camera, where it is headed: kept across rebuilds so an edit
	 *  doesn't move it. The drawn camera glides after it. */
	let free: Cam | null = null;
	/** The whole board, and how far the camera may wander from it. Set by each build. */
	let home: Cam | null = null;
	let bounds = { x0: -1e9, x1: 1e9, z0: -1e9, z1: 1e9 };
	const MIN_DIST = 5;
	const MAX_DIST = 240;
	/** Moves held down on the studio's buttons or keys, each −1, 0 or 1. */
	const held = { zoom: 0, side: 0, ahead: 0, turn: 0 };
	type Axis = keyof typeof held;
	let dragMode = $state<'move' | 'turn'>('move');
	let showKeys = $state(false);
	/** 0 is as far out as it goes, 100 as close. */
	let zoomPct = $state(0);

	// What the board has seen of the game, kept across rebuilds so an edit or a
	// theme change doesn't replay it: when each event played (in seconds of
	// page time), the lasting states eased 0..1, and which vendor each ship is.
	const played = new Map<FxKind, { at: number; n: number }>();
	let seen = 0;
	let leaking = false;
	const flags: Record<Flag, number> = { lockfile: 0, pinned: 0, leak: 0 };
	const berths: (Berth & { vendor: string | null; changed: number })[] = Array.from({ length: BERTH_COUNT }, () => ({
		held: false,
		age: 1e9,
		rust: 0,
		vendor: null,
		changed: -1e9
	}));
	let settled = false;
	/** When the last event began, in seconds: in play they take turns, so the
	 *  camera can show each one. */
	let lastPlayed = -1e9;
	/** Seconds between one event and the next, in play. */
	const FX_GAP = 3.2;
	/** Seconds the camera spends heading to an event before it plays, so it
	 *  arrives to watch rather than catching the end. */
	const FX_LEAD = 1.1;
	/** Which waiting event the camera is heading to, and since when. */
	let aimed = -1;
	let aimedAt = 0;
	const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
	/** A 4×4 column-major matrix's inverse, or null when it has none. */
	function invert(m: Float32Array): number[] | null {
		const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
		const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
		const b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
		const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
		const b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
		const det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
		if (!det) return null;
		const k = 1 / det;
		return [
			(a11 * b11 - a12 * b10 + a13 * b09) * k,
			(a02 * b10 - a01 * b11 - a03 * b09) * k,
			(a31 * b05 - a32 * b04 + a33 * b03) * k,
			(a22 * b04 - a21 * b05 - a23 * b03) * k,
			(a12 * b08 - a10 * b11 - a13 * b07) * k,
			(a00 * b11 - a02 * b08 + a03 * b07) * k,
			(a32 * b02 - a30 * b05 - a33 * b01) * k,
			(a20 * b05 - a22 * b02 + a23 * b01) * k,
			(a10 * b10 - a11 * b08 + a13 * b06) * k,
			(a01 * b08 - a00 * b10 - a03 * b06) * k,
			(a30 * b04 - a31 * b02 + a33 * b00) * k,
			(a21 * b02 - a20 * b04 - a23 * b00) * k,
			(a11 * b07 - a10 * b09 - a12 * b06) * k,
			(a00 * b09 - a01 * b07 + a02 * b06) * k,
			(a31 * b01 - a30 * b03 - a32 * b00) * k,
			(a20 * b03 - a21 * b01 + a22 * b00) * k
		];
	}
	const LOG_SPAN = Math.log(MAX_DIST) - Math.log(MIN_DIST);
	const pctOf = (d: number) => Math.round(((Math.log(MAX_DIST) - Math.log(d)) / LOG_SPAN) * 100);
	const distOf = (pct: number) => Math.exp(Math.log(MAX_DIST) - (pct / 100) * LOG_SPAN);

	function keepIn(c: Cam) {
		c.x = clamp(c.x, bounds.x0, bounds.x1);
		c.z = clamp(c.z, bounds.z0, bounds.z1);
		c.dist = clamp(c.dist, MIN_DIST, MAX_DIST);
		c.pitch = clamp(c.pitch, -1.5, -0.2);
	}
	/** Slide along the ground, in screen terms: right, and up the screen. */
	function pan(side: number, ahead: number, step: number) {
		if (!free) return;
		const c = Math.cos(free.yaw), sn = Math.sin(free.yaw);
		free.x += (c * side + sn * ahead) * step;
		free.z += (sn * side - c * ahead) * step;
		keepIn(free);
	}
	function flyTo(x: number, z: number, dist: number) {
		if (!free) return;
		Object.assign(free, { x, z, dist });
		keepIn(free);
	}
	function goHome() {
		if (free && home) Object.assign(free, home);
	}
	/** One step, for a tap or a key press. */
	function nudge(axis: Axis, dir: number) {
		if (!free) return;
		if (axis === 'zoom') free.dist = clamp(free.dist * Math.exp(-dir * 0.3), MIN_DIST, MAX_DIST);
		else if (axis === 'turn') free.yaw += dir * 0.3;
		else pan(axis === 'side' ? dir : 0, axis === 'ahead' ? dir : 0, free.dist * 0.15);
	}
	// A tap is one step; held past a beat it keeps going, smoothly.
	let holdTimer: ReturnType<typeof setTimeout> | undefined;
	function press(e: PointerEvent, axis: Axis, dir: number) {
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		nudge(axis, dir);
		clearTimeout(holdTimer);
		holdTimer = setTimeout(() => (held[axis] = dir), 220);
	}
	function release() {
		clearTimeout(holdTimer);
		held.zoom = held.side = held.ahead = held.turn = 0;
	}
	/** Hold handlers for one control button; a keyboard click is one step. */
	const hold = (axis: Axis, dir: number) => ({
		onpointerdown: (e: PointerEvent) => press(e, axis, dir),
		onpointerup: release,
		onpointercancel: release,
		onlostpointercapture: release,
		onclick: (e: MouseEvent) => e.detail === 0 && nudge(axis, dir)
	});
	/** Fly to whatever is selected: the studio's panel calls this too. */
	export function zoomToSelected() {
		if (!selected) return;
		const at = selected.kind === 'space' ? spaceById(selected.id) : LANDMARKS.find((l) => l.id === selected.id);
		if (at) flyTo(at.x, at.z, selected.kind === 'space' ? 15 : Math.max(15, ('r' in at ? at.r : 1) * 3.2));
	}

	/** Places to fly to: each board, the Start and The Exit. */
	const places = $derived(
		ISLANDS.filter((i) => i.board !== 'exit').map((i) => {
			const size = Math.max(i.x1 - i.x0, i.z1 - i.z0);
			return {
				id: i.board,
				label: i.board === 'start' || i.board === 'exit' ? 'Start' : BOARDS[i.board].name.replace(/^The /, ''),
				tone: i.board === 'start' || i.board === 'exit' ? '#e8eef2' : BOARDS[i.board].tone,
				x: (i.x0 + i.x1) / 2,
				z: (i.z0 + i.z1) / 2,
				dist: Math.max(18, size * 1.45)
			};
		})
	);

	// Keys, studio only: arrows or WASD move, + and − zoom, Q and E turn, 0 goes home.
	$effect(() => {
		if (!studio) return;
		const KEYS: Record<string, [Axis, number]> = {
			ArrowUp: ['ahead', 1],
			w: ['ahead', 1],
			ArrowDown: ['ahead', -1],
			s: ['ahead', -1],
			ArrowLeft: ['side', -1],
			a: ['side', -1],
			ArrowRight: ['side', 1],
			d: ['side', 1],
			'=': ['zoom', 1],
			'+': ['zoom', 1],
			'-': ['zoom', -1],
			_: ['zoom', -1],
			q: ['turn', -1],
			e: ['turn', 1]
		};
		const keyOf = (e: KeyboardEvent) => KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
		// Typing in the panel's fields and pickers keeps its own keys.
		const typing = (t: EventTarget | null) => t instanceof Element && !!t.closest('input, select, textarea, [contenteditable]');
		const down = (e: KeyboardEvent) => {
			if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
			const k = keyOf(e);
			if (k) {
				e.preventDefault();
				held[k[0]] = k[1];
			} else if (e.key === '0' || e.key === 'Home') goHome();
		};
		const up = (e: KeyboardEvent) => {
			const k = keyOf(e);
			if (k && held[k[0]] === k[1]) held[k[0]] = 0;
		};
		window.addEventListener('keydown', down);
		window.addEventListener('keyup', up);
		window.addEventListener('blur', release);
		return () => {
			window.removeEventListener('keydown', down);
			window.removeEventListener('keyup', up);
			window.removeEventListener('blur', release);
			release();
		};
	});

	let host = $state<HTMLDivElement | null>(null);
	let canvas = $state<HTMLCanvasElement | null>(null);
	let noGl = $state(false);
	const reduced = prefersReducedMotion();

	const FIGURE_H = 1.55;
	// Metres a second: a walk that keeps up with a space every STEP_MS.
	const SPEED = 5.4;
	/** Play looks across the current board toward its back edge, out of the
	 *  spiral, a little along the way it runs; the overview looks in over the
	 *  spiral from its south-east corner. */
	const PLAY_YAW = 0.35;
	const OVER_YAW = -0.16;
	/** The camera's turn for play on a space's board. The Start shares the
	 *  Workstation's. The AI Frontier's hero faces the middle, so its camera,
	 *  and The Exit's, look the other way. */
	function playYaw(id: string): number {
		return boardYaw(spaceById(id).board);
	}
	function boardYaw(board: string): number {
		if (board === 'start') return PLAY_YAW;
		if (board === 'exit' || board === 'ai') return PLAY_YAW + Math.PI;
		return PLAY_YAW - BOARD_FRAMES[board as keyof typeof BOARD_FRAMES].yaw;
	}
	/** A step toward what the camera faces, for leaning a shot. */
	const ahead = (yaw: number, d: number) => ({ x: Math.sin(yaw) * d, z: -Math.cos(yaw) * d });

	const theme = $derived(game.theme);

	// ── Billboards: HTML laid over the canvas, moved every frame ────────────
	// Re-read after every edit: a tile may have become a checkpoint or an event.
	const stops = $derived.by(() => {
		void rev;
		return SPACES.filter((s) => s.kind === 'stop');
	});
	const events = $derived.by(() => {
		void rev;
		return SPACES.filter((s) => s.kind === 'event');
	});
	const islands = ISLANDS.filter((i) => i.board !== 'start' && i.board !== 'exit') as { board: BoardId }[];
	/** A label on each route, at its middle tile. */
	const lanes = (Object.values(FORKS) as (typeof FORKS)[ForkId][]).flatMap((f) =>
		f.lanes.map((l) => ({ fork: f.id, key: l.key, label: l.label, at: spaceById(l.spaces[Math.floor(l.spaces.length / 2)]) }))
	);
	const islandEls: HTMLElement[] = [];
	const stopEls: HTMLElement[] = [];
	const eventEls: HTMLElement[] = [];
	const laneEls: HTMLElement[] = [];
	const pinEls: HTMLElement[] = [];
	let startEl: HTMLElement | null = null;
	/** Each label's own size, measured once: it never changes, and reading it every frame would force layout. */
	const sizes = new WeakMap<HTMLElement, { w: number; h: number }>();
	let exitEl: HTMLElement | null = null;


	$effect(() => {
		const el = canvas;
		const root = host;
		const skin = theme;
		void rev;
		if (!el || !root) return;

		let raf = 0;
		const glc = createGlContext(el, { depth: true, alpha: false, onResize: () => {} });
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

		const world = buildWorld(skin);
		const m = composeMap(world, 1);
		const T = tokenRGB(root, tonesOf(m.def));
		const tone = (t: Tone): RGB => toneRGB(root, T, t);
		const mat = (id: string) => m.def.materials[id];
		const bg = tokenRGB(root, ['--bg'])['--bg'];
		const floor = m.floor.map((l) => ({ g: vao(l.tris), color: tone(mat(l.material).face) }));
		const grid = m.grid && m.def.grid ? { g: vao(m.grid), color: tone(mat(m.def.grid.material).face) } : null;
		const look = (id: string) => {
			const ma = mat(id);
			return { face: tone(ma.face), edge: ma.edge ? tone(ma.edge) : null, lit: ma.lit ?? 1, glow: !!ma.glow, add: additive(id, skin), code: CODE.test(id) };
		};
		const batches = m.batches.map((b) => {
			const lk = look(b.material);
			return { ...lk, tris: vao(b.tris), edges: lk.edge ? vao(b.edges) : null };
		});
		// Moving parts: each meshed once, posed every frame.
		const movers = world.movers.map((mv) => ({
			mv,
			parts: mv.parts.map((p) => {
				const mesh = meshPiece(p.solids);
				const lk = look(p.material);
				return { ...lk, light: LIGHT.test(p.material), tris: vao(mesh.verts), edges: lk.edge ? vao(mesh.edges) : null };
			})
		}));
		const titles = world.titles;
		const exitTitle = world.exitTitle;
		const cube = vao(meshPiece([box(-0.5, 0.5, -0.5, 0.5, -0.5, 0.5)]).verts);

		const u = (n: string) => gl.getUniformLocation(prog, n);
		const U = {
			vp: u('uVP'), model: u('uModel'), eye: u('uEye'), color: u('uColor'), fog: u('uFog'), lit: u('uLit'), far: u('uFar'),
			code: u('uCode'), time: u('uTime'), glow: u('uGlow'), amb: u('uAmb'), ln: u('uLN'), sc: u('uSC'),
			l: u('uL'), lc: u('uLC')
		};
		// Prop lights (the Halloween lanterns): the nearest to where the camera
		// looks, guttering, as the office diorama lights its candles.
		const lights = m.lights.map((l) => ({ ...l, rgb: tone(l.tone) }));
		const lightPos = new Float32Array(MAX_LIGHTS * 4);
		const lightRGB = new Float32Array(MAX_LIGHTS * 3);
		const order: number[] = [];
		const ambient = (m.def.ambient ?? 1);
		const tint: RGB = THEME_LIGHT[skin].tint;

		// Snow, for Winter Wonderland: flakes in a box that follows the camera,
		// falling and drifting, wrapped so the box never empties.
		const flakes = skin === 'winter'
			? Array.from({ length: reduced ? 140 : 320 }, () => ({
					x: Math.random(),
					z: Math.random(),
					y: Math.random(),
					fall: 0.05 + Math.random() * 0.05,
					sway: Math.random() * Math.PI * 2,
					size: 0.7 + Math.random() * 0.6
				}))
			: [];
		const white = tone('#ffffff');
		// Space has no air: no haze, so the stars far out stay sharp.
		const FAR = skin === 'space' ? 900 : 320;
		const draw = (g: Drawable, mode: number, color: number[], lit: number, glow = false) => {
			gl.bindVertexArray(g.vao);
			gl.uniform3fv(U.color, color);
			gl.uniform1f(U.lit, lit);
			gl.uniform1f(U.glow, glow ? 1 : 0);
			gl.drawArrays(mode, 0, g.count);
		};

		const scale3 = (c: number[], k: number) => [c[0] * k, c[1] * k, c[2] * k];
		type Look = { face: number[]; lit: number; glow: boolean; code: boolean };
		/** A face batch; a screen scrolls its code slowly. */
		const drawFaces = (g: Drawable, lk: Look, k: number) => {
			if (lk.code) {
				gl.uniform1f(U.code, 1);
				gl.uniform1f(U.time, (performance.now() - t0) / 1000 * 0.35);
			}
			draw(g, gl.TRIANGLES, scale3(lk.face, k), lk.lit, lk.glow);
			if (lk.code) {
				gl.uniform1f(U.code, 0);
				gl.uniform1f(U.time, (performance.now() - t0) / 1000);
			}
		};
		/** A mover's pose, in the map's frame, as a model matrix. */
		function poseModel(mv: (typeof movers)[number]['mv'], p: Pose) {
			const ay = mv.at.yaw ?? 0, c = Math.cos(ay), sn = Math.sin(ay);
			const ox = p.x ?? 0, oy = p.y ?? 0, oz = p.z ?? 0;
			return model(mv.at.x + ox * c + oz * sn, mv.at.y + oy, mv.at.z - ox * sn + oz * c, ay + (p.yaw ?? 0), p.tilt ?? 0, p.roll ?? 0, p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
		}
		/** Moving parts: the solid ones, or the glass ones. Beams and rings light
		 *  what they cross without hiding it, so they leave depth alone. */
		function drawMovers(list: { mo: (typeof movers)[number]; p: Pose | null }[], glass: boolean) {
			for (const { mo, p } of list) {
				if (!p) continue;
				gl.uniformMatrix4fv(U.model, false, poseModel(mo.mv, p));
				for (const part of mo.parts) {
					if (part.add !== glass) continue;
					gl.depthMask(!part.light);
					drawFaces(part.tris, part, p.bright ?? 1);
				}
			}
			gl.depthMask(true);
		}

		// ── Events, as the board shows them ─────────────────────────────────
		// Each plays at its piece: two rings of light spread across the glass,
		// a beam rises, and the glass round it lights up. In play the camera
		// goes to look; in the studio it flies there.
		const ringG = vao(meshPiece(annulus(0.86, 1, 48, 0.04)).verts);
		const beamG = vao(meshPiece(column()).verts);
		const bursts: { at: number; x: number; z: number; r: number; h: number; rgb: RGB }[] = [];
		let focus: { until: number; x: number; z: number; dist: number; yaw: number } | null = null;
		/** The light an event gives, by seconds since it began: up fast, down slow. */
		const flash = (s: number) => (s < 0 || s > 2.6 ? 0 : s < 0.25 ? s / 0.25 : Math.pow(1 - (s - 0.25) / 2.35, 1.6));
		function burst(k: FxKind, now: number) {
			const lm = LANDMARKS.find((l) => l.id === FX_AT[k]);
			if (!lm) return;
			const rgb = tone(toneOf(lm.board, skin, BOARD_ORDER.indexOf(lm.board as BoardId)));
			bursts.push({ at: now / 1000, x: lm.x, z: lm.z, r: Math.min(lm.r, 3), h: lm.h, rgb });
			if (studio) flyTo(lm.x, lm.z, shotDist(lm));
			// Hold on it while it plays.
			else if (!preview) focus = { until: now + (FX_GAP - FX_LEAD) * 1000, ...aim(k)! };
		}
		const shotDist = (lm: { r: number; h: number }) => Math.min(30, Math.max(15, lm.r * 2.4 + lm.h * 1.1));
		/** Where the camera looks to watch an event. */
		function aim(k: FxKind) {
			const lm = LANDMARKS.find((l) => l.id === FX_AT[k]);
			return lm ? { x: lm.x, z: lm.z, dist: shotDist(lm), yaw: boardYaw(lm.board) } : null;
		}
		function drawBursts() {
			const now = performance.now() / 1000;
			gl.disable(gl.CULL_FACE);
			gl.depthMask(false);
			for (const b of bursts) {
				const s = now - b.at;
				// Two rings, a beat apart, spreading out and fading.
				for (const lag of [0, 0.4]) {
					const p = s - lag;
					if (p < 0 || p > 1.9) continue;
					const r = b.r + 0.6 + 6.5 * (1 - Math.pow(1 - p / 1.9, 2));
					const k = Math.pow(1 - p / 1.9, 1.2) * 1.4;
					gl.uniformMatrix4fv(U.model, false, model(b.x, DECK + 0.04, b.z, 0, 0, 0, r, 1, r));
					draw(ringG, gl.TRIANGLES, scale3(b.rgb, k), 0, true);
				}
				// A beam, rising past the piece and fading.
				const k = flash(s);
				if (k > 0) {
					const w = 0.35 + 0.25 * k;
					gl.uniformMatrix4fv(U.model, false, model(b.x, DECK, b.z, 0, 0, 0, w, (b.h + 9) * Math.min(1, s / 0.35), w));
					draw(beamG, gl.TRIANGLES, scale3(b.rgb, 0.55 * k), 0, true);
				}
			}
			gl.uniformMatrix4fv(U.model, false, IDENTITY);
			gl.enable(gl.CULL_FACE);
		}

		// ── What a mover can see, refreshed each frame ──────────────────────
		let sec = performance.now() / 1000;
		let heldCount = 0;
		let idle = 0;
		const ws: WorldState = {
			get t() {
				return idle;
			},
			since: (k) => {
				const p = played.get(k);
				return p ? sec - p.at : Infinity;
			},
			count: (k) => played.get(k)?.n ?? 0,
			on: (f) => flags[f],
			berths,
			get held() {
				return heldCount;
			}
		};
		/** Every vendor anyone holds; rusting if it sits outside its holder's appetite. */
		function heldVendors() {
			const out: { id: string; rust: number }[] = [];
			for (const p of game.players)
				for (const v of p.vendors) {
					const risky = v.fit === 'outside';
					const had = out.find((o) => o.id === v.id);
					if (had) had.rust = Math.max(had.rust, risky ? 1 : 0);
					else if (out.length < BERTH_COUNT) out.push({ id: v.id, rust: risky ? 1 : 0 });
				}
			return out;
		}

		// ── Figures: one meshed body per character, every walk frame ─────────
		const bodies = new Map<string, { groups: { vao: WebGLVertexArrayObject; count: number; rgb: RGB; emits: boolean }[]; k: number }>();
		/** By content: a player who changes clothes gets a new body, nobody else does. */
		function bodyFor(look: Player['look']) {
			const key = JSON.stringify(look);
			const had = bodies.get(key);
			if (had) return had;
			const groups = meshFigure(look);
			let tall = 0;
			for (const g of groups) for (let i = 2; i < g.count * PIECE_VERT_FLOATS; i += PIECE_VERT_FLOATS) tall = Math.max(tall, g.verts[i]);
			const body = {
				groups: groups.map((g) => {
					const buffer = createBuffer(gl, g.verts);
					const v = createVao(gl, prog, [{ buffer, attribs: MAP_ATTRIBS }]);
					owned.push(buffer, v);
					return { vao: v, count: g.count, rgb: tone(g.color), emits: g.emits };
				}),
				k: FIGURE_H / Math.max(tall, 0.01)
			};
			bodies.set(key, body);
			return body;
		}

		// ── Markers: each tile's kind as a token floating over it ─────────────
		// A rounded square, lying flat as meshed and stood up as it is drawn.
		const TOKEN = 0.42, THICK = 0.075;
		const tokenMesh = meshPiece([prism(octagon(TOKEN, TOKEN, 0.24), -THICK, THICK)]);
		const token = { tris: vao(tokenMesh.verts), edges: vao(tokenMesh.edges) };
		const ink = tone(ICON_INK);
		const atlas = chipAtlas(CHIP_KINDS.map((k) => KIND[k].icon));
		const markers = SPACES.filter((s) => CHIP_KINDS.includes(s.kind)).map((s, i) => ({
			s,
			rgb: tone(KIND[s.kind].color),
			cell: atlas.cells[CHIP_KINDS.indexOf(s.kind)],
			edge: mix3(tone(KIND[s.kind].color), [1, 1, 1], 0.45),
			phase: i * 0.7
		}));
		const chip = createProgram(gl, CHIP_VERT, CHIP_FRAG);
		const corners = createBuffer(gl, new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5]));
		const quad = createVao(gl, chip, [{ buffer: corners, attribs: [{ name: 'aCorner', size: 2 }] }]);
		owned.push(corners, quad);
		const C = Object.fromEntries(['uVP', 'uCenter', 'uRight', 'uUp', 'uSize', 'uCell', 'uEye', 'uTex', 'uColor', 'uFar'].map((n) => [n, gl.getUniformLocation(chip, n)]));
		const chipTex = gl.createTexture();
		let chipsReady = false;
		const chipImg = new Image();
		chipImg.onload = () => {
			if (glc.lost) return;
			gl.bindTexture(gl.TEXTURE_2D, chipTex);
			gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, chipImg);
			gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
			gl.generateMipmap(gl.TEXTURE_2D);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.bindTexture(gl.TEXTURE_2D, null);
			chipsReady = true;
		};
		chipImg.src = atlas.url;
		const gold = tone('#F5C451');
		const cyan = tone('#22d3ee');

		const M = new Float32Array(16);
		/** T · Ry · Rx · Rz · S, column-major. */
		function model(x: number, y: number, z: number, ry: number, rx: number, rz: number, sx: number, sy: number, sz: number) {
			const cy = Math.cos(ry), syy = Math.sin(ry), cx = Math.cos(rx), sxx = Math.sin(rx), cz = Math.cos(rz), szz = Math.sin(rz);
			const a = [cy, 0, -syy, syy * sxx, cx, cy * sxx, syy * cx, -sxx, cy * cx];
			const c0 = [a[0] * cz + a[3] * szz, a[1] * cz + a[4] * szz, a[2] * cz + a[5] * szz];
			const c1 = [-a[0] * szz + a[3] * cz, -a[1] * szz + a[4] * cz, -a[2] * szz + a[5] * cz];
			const c2 = [a[6], a[7], a[8]];
			M.set([c0[0] * sx, c0[1] * sx, c0[2] * sx, 0, c1[0] * sy, c1[1] * sy, c1[2] * sy, 0, c2[0] * sz, c2[1] * sz, c2[2] * sz, 0, x, y, z, 1]);
			return M;
		}

		// ── Where each player is DRAWN, eased toward their tile ───────────────
		const shown = new Map<number, { x: number; z: number; yaw: number; phase: number; moving: boolean }>();
		// ── The launch: once everyone is out, they walk from The Exit to the
		// rocket one after another and step aboard; then it lifts off.
		const PAD = LANDMARKS.find((l) => l.id === 'ex-rocket')!;
		const launchAt = () => (game.phase === 'launch' ? (played.get('launch')?.at ?? null) : null);
		/** When each player sets off for the rocket, in seconds into the launch. */
		const setsOff = (pid: number) => 0.3 + pid * 0.6;
		/** Aboard: at the rocket and out of sight. */
		const aboard = (pid: number) => {
			const at = launchAt(), sh = shown.get(pid);
			return at !== null && !!sh && sec - at > setsOff(pid) && Math.hypot(sh.x - PAD.x, sh.z - PAD.z) < 0.9;
		};
		function placeOf(pid: number) {
			const p = game.players[pid];
			const at = launchAt();
			if (at !== null && sec - at > setsOff(pid)) return { x: PAD.x, z: PAD.z };
			const s = game.spaceOf(p);
			const here = game.players.filter((o) => o.pos === s.id);
			const k = here.findIndex((o) => o.id === pid);
			const r = here.length > 1 ? (s.kind === 'start' ? 1.1 : 0.55) : 0;
			const a = (k / Math.max(1, here.length)) * Math.PI * 2 + 0.6;
			return { x: s.x + Math.cos(a) * r, z: s.z + Math.sin(a) * r };
		}

		// ── The director ──────────────────────────────────────────────────────
		const ex = mapExtent();
		// The whole glass board, rim and all.
		const sq = boardSquare();
		const OVER = { x: (sq.x0 + sq.x1) / 2, z: (sq.z0 + sq.z1) / 2, dist: (sq.x1 - sq.x0) * 1.22, pitch: -1.02, yaw: OVER_YAW };
		// The studio starts a little further back, and lower, clear of the camera
		// bar at the foot of the board.
		home = { ...OVER, x: OVER.x - ahead(OVER.yaw, 10).x, z: OVER.z - ahead(OVER.yaw, 10).z, dist: OVER.dist * 1.18 };
		const roam = 14;
		bounds = { x0: ex.x - ex.w / 2 - roam, x1: ex.x + ex.w / 2 + roam, z0: ex.z - ex.d / 2 - roam, z1: ex.z + ex.d / 2 + roam };
		if (studio && !free) free = { ...home };
		/** A flick of a drag carries on and slows, per second. */
		const fling = { x: 0, z: 0, yaw: 0, pitch: 0 };
		const cam = { ...(studio && free ? free : OVER) };
		let lastVP: Float32Array | null = null;
		let lastW = 1, lastH = 1;
		let lastTurn = -1;
		let handoff = { until: 0, x: 0, z: 0, dist: 30 };
		const t0 = performance.now();
		let last = t0;
		const ease = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
		/** The camera's speed on each axis, for the spring. */
		const vel = { x: 0, z: 0, dist: 0, pitch: 0, yaw: 0, y: 0 };
		/** The height the camera looks at: the ground, or a rocket on its way up. */
		let camY = 0.8;
		/** A critically damped spring toward `to`, settling in about `T` seconds. */
		function damp(from: number, to: number, k: keyof typeof vel, T: number, dt: number) {
			const w = 2 / Math.max(0.01, T), x = w * dt;
			const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
			const change = from - to;
			const temp = (vel[k] + w * change) * dt;
			vel[k] = (vel[k] - w * temp) * decay;
			return to + (change + temp) * decay;
		}
		const turnTo = (a: number, b: number, rate: number, dt: number) => {
			const d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
			return a + d * (1 - Math.exp(-rate * dt));
		};

		/** The shot the game is asking for right now. */
		function shot(now: number): { x: number; z: number; dist: number; pitch: number; yaw: number; y?: number } {
			if (studio && free) return free;
			if (preview || game.phase === 'intro') return OVER;
			// The launch: close on the pad while they board, then up after the rocket.
			const at = launchAt();
			if (at !== null) {
				const s = sec - at, up = s > LIFT ? (s - LIFT) ** 2 * 2.2 : 0;
				return { x: PAD.x, z: PAD.z, y: 1.5 + Math.min(up, 30), dist: 15 + Math.min(up, 30) * 0.5, pitch: s > LIFT ? -0.18 : -0.42, yaw: boardYaw('exit') };
			}
			const p = game.current;
			const f = p ? shown.get(p.id) : undefined;
			const px = f?.x ?? START.x, pz = f?.z ?? START.z;
			// An event on the board: go and look, then come back.
			if (focus && now < focus.until) return { x: focus.x, z: focus.z, dist: focus.dist, pitch: -0.7, yaw: focus.yaw };
			const yaw = playYaw(p?.pos ?? START.id);
			const lean = (d: number) => ahead(yaw, d);
			if (now < handoff.until) return { x: handoff.x, z: handoff.z, dist: handoff.dist, pitch: -0.95, yaw };
			const card = game.card;
			if (game.phase === 'setup') return { x: START.x + lean(0.6).x, z: START.z + lean(0.6).z, dist: 11, pitch: -0.5, yaw };
			if (card?.type === 'fork' && card.fork !== 'start') {
				// Pull back over the crossroads so both routes are in frame.
				const fk = FORKS[card.fork];
				const pts = fk.lanes.flatMap((l) => l.spaces.map(spaceById));
				const xs = pts.map((s) => s.x), zs = pts.map((s) => s.z);
				const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
				return { x: (Math.min(...xs) + Math.max(...xs)) / 2 - lean(1).x, z: (Math.min(...zs) + Math.max(...zs)) / 2 - lean(1).z, dist: span * 1.25 + 8, pitch: -0.95, yaw };
			}
			if (game.phase === 'card' || game.screen === 'minigame') return { x: px, z: pz, dist: 10.5, pitch: -0.5, yaw };
			if (game.phase === 'moving') return { x: px + lean(1.5).x, z: pz + lean(1.5).z, dist: 15, pitch: -0.62, yaw };
			if (game.phase === 'spin' && p) {
				// Lean toward what is ahead: where the spin could land.
				const ahead = game.ahead(p, 5).map((a) => a.space);
				const ax = ahead.length ? ahead.reduce((s, a) => s + a.x, 0) / ahead.length : px;
				const az = ahead.length ? ahead.reduce((s, a) => s + a.z, 0) / ahead.length : pz;
				return { x: (px + ax) / 2, z: (pz + az) / 2, dist: 21, pitch: -0.72, yaw };
			}
			return { x: px, z: pz, dist: 14, pitch: -0.6, yaw };
		}

		function frame(now: number) {
			raf = requestAnimationFrame(frame);
			if (glc!.lost) return;
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			const t = (now - t0) / 1000;

			// Players.
			for (const p of studio ? [] : game.players) {
				const goal = placeOf(p.id);
				let sh = shown.get(p.id);
				if (!sh) {
					sh = { x: goal.x, z: goal.z, yaw: cam.yaw + Math.PI, phase: 0, moving: false };
					shown.set(p.id, sh);
				}
				const dx = goal.x - sh.x, dz = goal.z - sh.z, d = Math.hypot(dx, dz);
				if (d > 12) {
					sh.x = goal.x;
					sh.z = goal.z;
					sh.moving = false;
				} else if (d > 0.02) {
					const step = Math.min(d, SPEED * dt * (d > 4 ? 2 : 1));
					sh.x += (dx / d) * step;
					sh.z += (dz / d) * step;
					sh.phase += step / STRIDE_M;
					const want = Math.atan2(dx, -dz);
					const turn = ((want - sh.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
					sh.yaw += turn * Math.min(1, dt * 14);
					sh.moving = d > 0.3;
				} else {
					sh.moving = false;
					// Standing still, face the camera.
					const turn = ((cam.yaw + Math.PI - sh.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
					sh.yaw += turn * Math.min(1, dt * 3);
				}
			}
			for (const id of shown.keys()) if (!game.players[id]) shown.delete(id);

			// Between turns: out over both players, then in on the next one.
			const cur = game.current?.id ?? -1;
			if (!preview && !studio && cur !== lastTurn) {
				// A turn ended: whatever was playing stops, and what was waiting
				// is dropped. The board shows the result, not the rest of the show.
				if (lastTurn >= 0) {
					bursts.length = 0;
					focus = null;
					aimed = -1;
					seen = game.fx.length;
					for (const [k, p] of played) if (sec - p.at < 8) played.set(k, { at: -1e9, n: p.n });
				}
				const prev = shown.get(lastTurn), next = shown.get(cur);
				if (lastTurn >= 0 && prev && next && game.phase === 'spin') {
					const gap = Math.hypot(prev.x - next.x, prev.z - next.z);
					handoff = { until: now + 1500, x: (prev.x + next.x) / 2, z: (prev.z + next.z) / 2, dist: Math.max(30, gap * 1.2 + 18) };
				}
				lastTurn = cur;
			}

			if (studio && free) {
				if (held.zoom) free.dist = clamp(free.dist * Math.exp(-held.zoom * 1.3 * dt), MIN_DIST, MAX_DIST);
				if (held.turn) free.yaw += held.turn * 1.4 * dt;
				if (held.side || held.ahead) pan(held.side, held.ahead, free.dist * 0.7 * dt);
				if (!drag && (fling.x || fling.z || fling.yaw || fling.pitch)) {
					free.x += fling.x * dt;
					free.z += fling.z * dt;
					free.yaw += fling.yaw * dt;
					free.pitch += fling.pitch * dt;
					keepIn(free);
					const slow = Math.exp(-4.5 * dt);
					for (const k of ['x', 'z', 'yaw', 'pitch'] as const) fling[k] = Math.abs(fling[k] * slow) < 0.002 ? 0 : fling[k] * slow;
				}
				const pct = pctOf(free.dist);
				if (pct !== zoomPct) zoomPct = pct;
			}

			// ── The game, as the board shows it ─────────────────────────────
			sec = now / 1000;
			const fx = game.fx;
			if (seen > fx.length) seen = 0;
			// New events wait until no card covers the board (straight away in the studio).
			// In play, new events wait until no card covers the board, and take
			// turns so the camera can show each. In the studio they play at once.
			const open = studio || preview || (!game.card && game.screen === 'board');
			const fire = () => {
				const k = fx[seen++].kind;
				played.set(k, { at: sec, n: (played.get(k)?.n ?? 0) + 1 });
				lastPlayed = sec;
				if (k === 'leak') leaking = true;
				if (k === 'rotated') leaking = false;
				burst(k, now);
			};
			if (studio || preview) while (seen < fx.length) fire();
			// The launch doesn't wait its turn: it is the end of the game.
			else if (open && seen < fx.length && fx[seen].kind === 'launch') fire();
			else if (open && seen < fx.length) {
				// Head for the next event a beat before it plays, straight from
				// the last one: back-to-back events chain, rather than the camera
				// going home in between.
				if (aimed !== seen && sec - lastPlayed >= FX_GAP - FX_LEAD) {
					const a = aim(fx[seen].kind);
					if (a) focus = { until: now + FX_LEAD * 1000 + 50, ...a };
					aimed = seen;
					aimedAt = sec;
				} else if (aimed === seen && sec - aimedAt >= FX_LEAD && sec - lastPlayed >= FX_GAP) fire();
			}
			for (let i = bursts.length - 1; i >= 0; i--) if (sec - bursts[i].at > 3) bursts.splice(i, 1);
			const has = (c: string) => game.players.some((p) => p.controls.includes(c as never));
			const goal: Record<Flag, boolean> = scene ? { lockfile: scene.lockfile, pinned: scene.pinned, leak: scene.leak } : { lockfile: has('lockfile'), pinned: has('pinned'), leak: leaking };
			for (const f of ['lockfile', 'pinned', 'leak'] as Flag[]) flags[f] = ease(flags[f], goal[f] ? 1 : 0, 2.4, dt);
			const holding = scene ? Array.from({ length: Math.min(BERTH_COUNT, scene.ships) }, (_, i) => ({ id: `ship-${i}`, rust: scene.rust && i === scene.ships - 1 ? 1 : 0 })) : heldVendors();
			for (const b of berths)
				if (b.vendor && !holding.some((h) => h.id === b.vendor)) Object.assign(b, { vendor: null, held: false, changed: sec });
			for (const h of holding) {
				const had = berths.find((b) => b.vendor === h.id);
				if (had) {
					had.rust = h.rust;
					continue;
				}
				const free = berths.find((b) => !b.vendor && sec - b.changed > 2.6) ?? berths.find((b) => !b.vendor);
				// Ships already in when the board first draws are simply there.
				if (free) Object.assign(free, { vendor: h.id, held: true, rust: h.rust, changed: settled ? sec : -1e9 });
			}
			settled = true;
			for (const b of berths) b.age = sec - b.changed;
			heldCount = holding.length;
			idle = reduced ? 0 : t;
			const posed = movers.map((mo) => ({ mo, p: mo.mv.move(ws) }));

			const want = shot(now);
			// A spring, not a snap: every move eases in and eases out, so a new
			// target bends the path the camera is already on instead of jerking
			// it. The studio's camera trails close behind a drag.
			const watching = !studio && !!focus && now < focus.until;
			const T = studio ? (drag ? 0.12 : 0.4) : game.phase === 'intro' ? 0.4 : watching ? 1.0 : game.phase === 'moving' ? 0.6 : 0.95;
			// A long trip rises over the board on the way and settles at the end.
			const trip = studio ? 0 : Math.hypot(want.x - cam.x, want.z - cam.z);
			const lift = trip > 6 ? Math.min(24, (trip - 6) * 0.45) : 0;
			cam.x = damp(cam.x, want.x, 'x', T, dt);
			cam.z = damp(cam.z, want.z, 'z', T, dt);
			cam.dist = damp(cam.dist, want.dist + lift, 'dist', T * 1.1, dt);
			cam.pitch = damp(cam.pitch, want.pitch - (lift ? Math.min(0.25, lift * 0.012) : 0), 'pitch', T * 1.1, dt);
			const dy = ((want.yaw - cam.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
			cam.yaw = damp(cam.yaw, cam.yaw + dy, 'yaw', T * 1.2, dt);
			const sway = !studio && (preview || game.phase === 'intro') && !reduced ? Math.sin(t / 7) * 0.12 : 0;
			const yaw = cam.yaw + sway;
			camY = damp(camY, want.y ?? 0.8, 'y', 0.5, dt);
			const eye = orbitEye({ target: { x: cam.x, y: camY, z: cam.z }, yaw, pitch: cam.pitch, dist: cam.dist });

			glc!.resize();
			const W = glc!.cssWidth, H = Math.max(1, glc!.cssHeight);
			gl.useProgram(prog);
			gl.uniform3fv(U.amb, tint.map((v) => v * ambient));
			// An event lights the glass round it first; prop lights fill the rest.
			let nl = 0;
			for (const b of bursts) {
				const k = flash(sec - b.at);
				if (k <= 0 || nl >= MAX_LIGHTS) continue;
				lightPos.set([b.x, DECK + 2.2, b.z, 11 + b.r], nl * 4);
				lightRGB.set([b.rgb[0] * 1.6 * k, b.rgb[1] * 1.6 * k, b.rgb[2] * 1.6 * k], nl * 3);
				nl++;
			}
			order.length = lights.length;
			for (let i = 0; i < lights.length; i++) order[i] = i;
			const reach = (i: number) => Math.hypot(lights[i].x - cam.x, lights[i].z - cam.z) - lights[i].radius;
			order.sort((a, b) => reach(a) - reach(b));
			for (let j = 0; j < lights.length && nl < MAX_LIGHTS; j++, nl++) {
				const l = lights[order[j]];
				const gutter = reduced ? 0 : Math.sin(t * 11 + l.phase) * Math.sin(t * 6.3 + l.phase * 1.7);
				const kk = 1 - l.flicker * 0.5 * (1 + gutter);
				lightPos.set([l.x, l.y, l.z, l.radius], nl * 4);
				lightRGB.set([l.rgb[0] * kk, l.rgb[1] * kk, l.rgb[2] * kk], nl * 3);
			}
			gl.uniform1i(U.ln, nl);
			gl.uniform4fv(U.l, lightPos);
			gl.uniform3fv(U.lc, lightRGB);
			gl.uniform3fv(U.sc, [0, 0, 0]);
			const fog = bg as RGB;
			gl.clearColor(...fog, 1);
			gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
			const VP = mul(perspective(0.7, W / H, 0.3, FAR), view(eye.x, eye.y, eye.z, yaw, cam.pitch));
			gl.uniformMatrix4fv(U.vp, false, VP);
			lastVP = VP;
			lastW = W;
			lastH = H;
			gl.uniform3f(U.eye, eye.x, eye.y, eye.z);
			gl.uniform3fv(U.fog, fog);
			gl.uniform1f(U.far, FAR);
			gl.uniform1f(U.code, 0);
			gl.uniform1f(U.time, t);
			gl.uniformMatrix4fv(U.model, false, IDENTITY);

			gl.disable(gl.DEPTH_TEST);
			gl.disable(gl.CULL_FACE);
			for (const l of floor) draw(l.g, gl.TRIANGLES, l.color, 0);
			if (grid) draw(grid.g, gl.LINES, grid.color, 0);
			gl.enable(gl.DEPTH_TEST);
			gl.depthFunc(gl.LEQUAL);
			gl.enable(gl.CULL_FACE);
			gl.enable(gl.POLYGON_OFFSET_FILL);
			gl.polygonOffset(1, 1);
			for (const b of batches) if (!b.add) drawFaces(b.tris, b, 1);
			drawMovers(posed, false);
			gl.disable(gl.POLYGON_OFFSET_FILL);
			gl.uniformMatrix4fv(U.model, false, IDENTITY);

			// Markers: each tile's token, low over its own tile so nobody reads one
			// as a prop beside it. It faces the camera, leaning back toward it, and
			// sways slowly from side to side so its thickness shows. Its icon is on
			// both faces; drawn before the glass, which then lies over them.
			if (showMarkers) {
				// −yaw turns a token's face to the camera; the sway keeps it short of edge-on.
				const turn = (phase: number) => -yaw + (reduced ? 0 : Math.sin(t * 0.6 + phase) * 0.5);
				const at = (phase: number) => TILE_TOP + 1.0 + (reduced ? 0 : Math.sin(t * 0.9 + phase) * 0.06);
				const lean = -cam.pitch * 0.45;
				// Standing up: the flat mesh tipped back from a quarter turn, then turned.
				const pose = (s: Space, phase: number) => model(s.x, at(phase), s.z, turn(phase), Math.PI / 2 - lean, 0, 1, 1, 1);
				gl.enable(gl.POLYGON_OFFSET_FILL);
				for (const { s, rgb, phase } of markers) {
					gl.uniformMatrix4fv(U.model, false, pose(s, phase));
					draw(token.tris, gl.TRIANGLES, rgb, 1, true);
				}
				gl.disable(gl.POLYGON_OFFSET_FILL);
				for (const { s, edge, phase } of markers) {
					gl.uniformMatrix4fv(U.model, false, pose(s, phase));
					draw(token.edges, gl.LINES, edge, 0);
				}
				gl.uniformMatrix4fv(U.model, false, IDENTITY);
				if (chipsReady) {
					gl.useProgram(chip);
					gl.uniformMatrix4fv(C.uVP, false, VP);
					gl.uniform3f(C.uEye, eye.x, eye.y, eye.z);
					gl.uniform1f(C.uSize, TOKEN * 1.45);
					gl.uniform1f(C.uFar, FAR);
					gl.uniform3fv(C.uColor, ink);
					gl.activeTexture(gl.TEXTURE0);
					gl.bindTexture(gl.TEXTURE_2D, chipTex);
					gl.uniform1i(C.uTex, 0);
					gl.enable(gl.BLEND);
					gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
					gl.depthMask(false);
					gl.disable(gl.CULL_FACE);
					gl.bindVertexArray(quad);
					const sl = Math.sin(lean), cl = Math.cos(lean);
					for (const { s, cell, phase } of markers) {
						// The token's face points along its normal: (sin, 0, cos) of its
						// turn, lifted by the lean. Its right, seen from in front, is
						// (cos, 0, −sin), and its up leans back. The back face runs right
						// the other way, so its icon reads true from behind.
						const a = turn(phase), y = at(phase);
						const sa = Math.sin(a), ca = Math.cos(a);
						const n = [sa * cl, sl, ca * cl];
						const d = THICK + 0.004;
						gl.uniform4fv(C.uCell, cell);
						gl.uniform3f(C.uUp, -sa * sl, cl, -ca * sl);
						for (const side of [1, -1]) {
							gl.uniform3f(C.uCenter, s.x + n[0] * d * side, y + n[1] * d * side, s.z + n[2] * d * side);
							gl.uniform3f(C.uRight, ca * side, 0, -sa * side);
							gl.drawArrays(gl.TRIANGLES, 0, 6);
						}
					}
					gl.enable(gl.CULL_FACE);
					gl.depthMask(true);
					gl.disable(gl.BLEND);
					gl.bindTexture(gl.TEXTURE_2D, null);
					gl.useProgram(prog);
				}
			}

			// The current player's tile: a gold frame that breathes.
			if (!preview && !studio && game.current && game.phase !== 'intro') {
				const s = game.spaceOf(game.current);
				const k = (s.kind === 'start' ? 2 : 1.18) + (reduced ? 0 : Math.sin(t * 4) * 0.06);
				for (const [ox, oz, sx, sz] of [[0, -1, 2, 0.1], [0, 1, 2, 0.1], [-1, 0, 0.1, 2], [1, 0, 0.1, 2]]) {
					gl.uniformMatrix4fv(U.model, false, model(s.x + ox * k, TILE_TOP + 0.08, s.z + oz * k, 0, 0, 0, sx * k, 0.06, sz * k));
					draw(cube, gl.TRIANGLES, gold, 0, true);
				}
			}

			// The studio's selection: a cyan frame that breathes round it.
			if (studio && selected) {
				const sel = selected;
				const at = sel.kind === 'space' ? spaceById(sel.id) : LANDMARKS.find((l) => l.id === sel.id);
				if (at) {
					const k = (sel.kind === 'space' ? 1.28 : ('r' in at ? at.r : 1) + 0.35) + (reduced ? 0 : Math.sin(t * 4) * 0.06);
					const y = sel.kind === 'space' ? TILE_TOP + 0.08 : DECK + 0.05;
					for (const [ox, oz, sx, sz] of [[0, -1, 2, 0.12], [0, 1, 2, 0.12], [-1, 0, 0.12, 2], [1, 0, 0.12, 2]]) {
						gl.uniformMatrix4fv(U.model, false, model(at.x + ox * k, y, at.z + oz * k, 0, 0, 0, sx === 2 ? sx * k : 0.12, 0.08, sz === 2 ? sz * k : 0.12));
						draw(cube, gl.TRIANGLES, cyan, 0, true);
					}
				}
			}

			// Figures. A figure faces its local +z; this turns that to (sin, 0, −cos) of its yaw.
			if (!preview && !studio)
				for (const p of game.players) {
					const sh = shown.get(p.id);
					if (!sh || aboard(p.id)) continue;
					const body = bodyFor(p.look);
					const c = Math.cos(sh.yaw) * body.k, sn = Math.sin(sh.yaw) * body.k;
					const base = spaceById(p.pos).kind === 'start' && !sh.moving ? 0.62 : TILE_TOP;
					M.set([-c, 0, -sn, 0, 0, body.k, 0, 0, sn, 0, -c, 0, sh.x, base, sh.z, 1]);
					gl.uniformMatrix4fv(U.model, false, M);
					const fr = sh.moving ? Math.floor(sh.phase * FRAMES) % FRAMES : STILL;
					for (const g of body.groups) {
						gl.bindVertexArray(g.vao);
						gl.uniform3fv(U.color, p.done ? g.rgb.map((v) => v * 0.55) : g.rgb);
						gl.uniform1f(U.lit, 1);
						gl.uniform1f(U.glow, g.emits ? 1 : 0);
						gl.drawArrays(gl.TRIANGLES, fr * g.count, g.count);
					}
				}
			// Glass, added onto whatever is behind it; then every lit edge on top.
			gl.uniformMatrix4fv(U.model, false, IDENTITY);
			gl.enable(gl.BLEND);
			gl.blendFunc(gl.ONE, gl.ONE);
			gl.enable(gl.POLYGON_OFFSET_FILL);
			for (const b of batches) if (b.add) drawFaces(b.tris, b, 1);
			drawMovers(posed, true);
			drawBursts();
			gl.depthMask(true);
			gl.disable(gl.POLYGON_OFFSET_FILL);
			gl.disable(gl.BLEND);
			gl.uniformMatrix4fv(U.model, false, IDENTITY);
			for (const b of batches) if (b.edges && b.edge) draw(b.edges, gl.LINES, b.edge, 0);
			for (const { mo, p } of posed) {
				if (!p) continue;
				gl.uniformMatrix4fv(U.model, false, poseModel(mo.mv, p));
				const k = p.bright ?? 1;
				for (const part of mo.parts) if (part.edges && part.edge) draw(part.edges, gl.LINES, scale3(part.edge, k), 0);
			}
			gl.uniformMatrix4fv(U.model, false, IDENTITY);
			if (flakes.length) {
				const span = Math.max(26, cam.dist * 1.3);
				const high = Math.max(10, cam.dist * 0.45);
				const k = (0.035 + cam.dist * 0.002) * (preview ? 1.4 : 1);
				const tt = reduced ? 0 : t;
				for (const f of flakes) {
					const y = (((f.y - tt * f.fall) % 1) + 1) % 1;
					const fx = cam.x + (((f.x + Math.sin(tt * 0.6 + f.sway) * 0.004 - cam.x / span) % 1) + 1) % 1 * span - span / 2;
					const fz = cam.z + (((f.z - cam.z / span) % 1) + 1) % 1 * span - span / 2;
					gl.uniformMatrix4fv(U.model, false, model(fx, 0.3 + y * high, fz, tt + f.sway, 0.6, 0.4, k * f.size, k * f.size, k * f.size));
					draw(cube, gl.TRIANGLES, white, 0, true);
				}
			}
			gl.bindVertexArray(null);
			gl.uniformMatrix4fv(U.model, false, IDENTITY);

			// Billboards.
			const project = (x: number, y: number, zz: number) => {
				const cw = VP[3] * x + VP[7] * y + VP[11] * zz + VP[15];
				if (cw <= 0.1) return null;
				const cx = (VP[0] * x + VP[4] * y + VP[8] * zz + VP[12]) / cw;
				const cy = (VP[1] * x + VP[5] * y + VP[9] * zz + VP[13]) / cw;
				return { x: ((cx + 1) / 2) * W, y: ((1 - cy) / 2) * H, d: cw };
			};
			const placeEl = (el: HTMLElement | null | undefined, x: number, y: number, zz: number, opacity = 1, scale = 1) => {
				if (!el) return null;
				const q = opacity > 0.01 ? project(x, y, zz) : null;
				if (!q) {
					el.style.opacity = '0';
					return null;
				}
				el.style.opacity = String(opacity);
				el.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) scale(${scale.toFixed(3)})`;
				return { x: q.x, y: q.y, s: scale };
			};
			// Titles win: a smaller label that would sit on a title steps aside.
			const titleBoxes: [number, number, number, number][] = [];
			const sizeOf = (el: HTMLElement) => {
				let z = sizes.get(el);
				if (!z) sizes.set(el, (z = { w: el.offsetWidth, h: el.offsetHeight }));
				return z;
			};
			const title = (el: HTMLElement | null | undefined, at: { x: number; y: number; s: number } | null, anchor: 'bottom' | 'middle') => {
				if (!el || !at) return;
				const { w, h } = sizeOf(el);
				const top = anchor === 'bottom' ? at.y - h * at.s : at.y - (h * at.s) / 2;
				titleBoxes.push([at.x - (w * at.s) / 2 - 6, top - 4, at.x + (w * at.s) / 2 + 6, top + h * at.s + 4]);
			};
			// …and so does one that would sit on a smaller label already shown.
			const yields = (el: HTMLElement | null | undefined, at: { x: number; y: number; s: number } | null) => {
				if (!el || !at || el.style.opacity === '0') return;
				const { w, h } = sizeOf(el);
				const x0 = at.x - (w * at.s) / 2, x1 = at.x + (w * at.s) / 2, y0 = at.y - (h * at.s) / 2, y1 = at.y + (h * at.s) / 2;
				if (titleBoxes.some(([a, b, c, dd]) => x0 < c && x1 > a && y0 < dd && y1 > b)) el.style.opacity = '0';
				else titleBoxes.push([x0 - 4, y0 - 2, x1 + 4, y1 + 2]);
			};
			const d = cam.dist;
			const near = Math.max(0, Math.min(1, (34 - d) / 10));
			const close = Math.max(0, Math.min(1, (24 - d) / 6));
			islands.forEach((isl, i) => {
				const tt = titles[isl.board];
				title(islandEls[i], placeEl(islandEls[i], tt.x, tt.y, tt.z, 1, 0.8 + Math.min(0.5, d / 120)), 'bottom');
			});
			title(startEl, placeEl(startEl, START.x, 0.7, START.z + 2.4, 1, 0.9), 'middle');
			title(exitEl, placeEl(exitEl, exitTitle.x, exitTitle.y, exitTitle.z, 1, 0.9 + Math.min(0.4, d / 150)), 'middle');
			stops.forEach((s, i) => yields(stopEls[i], placeEl(stopEls[i], s.x, 1.1, s.z + 1.05, near)));
			events.forEach((s, i) => yields(eventEls[i], placeEl(eventEls[i], s.x, 0.6, s.z + 1.35, close)));
			lanes.forEach((l, i) => yields(laneEls[i], placeEl(laneEls[i], l.at.x, 2.4, l.at.z, Math.max(near, 0.6))));
			if (!preview && !studio)
				game.players.forEach((p, i) => {
					const sh = shown.get(p.id);
					if (!sh || game.phase === 'intro' || aboard(p.id)) return placeEl(pinEls[i], 0, 0, 0, 0);
					const q = project(sh.x, TILE_TOP + FIGURE_H + 0.4, sh.z);
					const sc = q ? Math.min(1.15, Math.max(0.5, 16 / q.d)) : 1;
					placeEl(pinEls[i], sh.x, TILE_TOP + FIGURE_H + 0.4, sh.z, 1, sc);
				});
		}
		raf = requestAnimationFrame(frame);

		// ── The studio's hands: move, turn, zoom and pick ──────────────────
		type Sample = { t: number; x: number; z: number; yaw: number; pitch: number };
		let drag: { x: number; y: number; yaw: number; pitch: number; tx: number; tz: number; pan: boolean; moved: boolean; last: Sample; v: Omit<Sample, 't'> } | null = null;
		/** Where on the ground a point on screen falls, from the last frame's camera. */
		function groundAt(clientX: number, clientY: number): { x: number; z: number } | null {
			const inv = lastVP && invert(lastVP);
			if (!inv) return null;
			const rect = el!.getBoundingClientRect();
			const nx = ((clientX - rect.left) / lastW) * 2 - 1, ny = 1 - ((clientY - rect.top) / lastH) * 2;
			const un = (nz: number) => {
				const o = [0, 1, 2, 3].map((r) => inv[r] * nx + inv[4 + r] * ny + inv[8 + r] * nz + inv[12 + r]);
				return [o[0] / o[3], o[1] / o[3], o[2] / o[3]];
			};
			const a = un(-1), b = un(1);
			const t = (TILE_TOP - a[1]) / (b[1] - a[1]);
			return t > 0 && Number.isFinite(t) ? { x: a[0] + (b[0] - a[0]) * t, z: a[2] + (b[2] - a[2]) * t } : null;
		}
		function pickAt(e: PointerEvent) {
			if (!lastVP) return;
			const VP = lastVP;
			const rect = el!.getBoundingClientRect();
			const mx = e.clientX - rect.left, my = e.clientY - rect.top;
			const at = (x: number, y: number, zz: number) => {
				const cw = VP[3] * x + VP[7] * y + VP[11] * zz + VP[15];
				if (cw <= 0.1) return Infinity;
				const sx = (((VP[0] * x + VP[4] * y + VP[8] * zz + VP[12]) / cw + 1) / 2) * lastW;
				const sy = ((1 - (VP[1] * x + VP[5] * y + VP[9] * zz + VP[13]) / cw) / 2) * lastH;
				return Math.hypot(sx - mx, sy - my);
			};
			let best: Pick | null = null;
			let bd = 34;
			for (const s of SPACES) {
				const d = at(s.x, TILE_TOP, s.z);
				if (d < bd) {
					bd = d;
					best = { kind: 'space', id: s.id };
				}
			}
			if (!best) {
				// A landmark: within its own size on screen, the nearest middle wins.
				const proj = (x: number, y: number, zz: number) => {
					const cw = VP[3] * x + VP[7] * y + VP[11] * zz + VP[15];
					if (cw <= 0.1) return null;
					return { x: (((VP[0] * x + VP[4] * y + VP[8] * zz + VP[12]) / cw + 1) / 2) * lastW, y: ((1 - (VP[1] * x + VP[5] * y + VP[9] * zz + VP[13]) / cw) / 2) * lastH };
				};
				let score = 1;
				for (const l of LANDMARKS) {
					for (const y of [DECK + l.h * 0.25, DECK + l.h * 0.6]) {
						const c = proj(l.x, y, l.z), edge = proj(l.x + l.r, y, l.z);
						if (!c || !edge) continue;
						const reach = Math.max(26, Math.hypot(edge.x - c.x, edge.y - c.y) * 1.1);
						const k = Math.hypot(c.x - mx, c.y - my) / reach;
						if (k < score) {
							score = k;
							best = { kind: 'prop', id: l.id };
						}
					}
				}
			}
			onpick?.(best);
		}
		const down = (e: PointerEvent) => {
			if (!studio || !free) return;
			// The other hand (shift, or the right button) does what the toggle doesn't.
			const other = e.shiftKey || e.button === 2;
			const sample = { t: performance.now(), x: free.x, z: free.z, yaw: free.yaw, pitch: free.pitch };
			drag = { x: e.clientX, y: e.clientY, yaw: free.yaw, pitch: free.pitch, tx: free.x, tz: free.z, pan: (dragMode === 'move') !== other, moved: false, last: sample, v: { x: 0, z: 0, yaw: 0, pitch: 0 } };
			fling.x = fling.z = fling.yaw = fling.pitch = 0;
			el.setPointerCapture(e.pointerId);
		};
		const move = (e: PointerEvent) => {
			if (!drag || !free) return;
			const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
			if (!drag.moved && Math.hypot(dx, dy) < 5) return;
			drag.moved = true;
			if (drag.pan) {
				const k = free.dist * 0.0016;
				const c = Math.cos(free.yaw), sn = Math.sin(free.yaw);
				free.x = drag.tx - c * dx * k + sn * dy * k;
				free.z = drag.tz - sn * dx * k - c * dy * k;
			} else {
				free.yaw = drag.yaw + dx * 0.005;
				free.pitch = drag.pitch - dy * 0.004;
			}
			keepIn(free);
			// How fast it is going, smoothed, for the flick on letting go.
			const now = performance.now();
			const span = Math.max(8, now - drag.last.t) / 1000;
			for (const k of ['x', 'z', 'yaw', 'pitch'] as const) drag.v[k] = drag.v[k] * 0.4 + ((free[k] - drag.last[k]) / span) * 0.6;
			drag.last = { t: now, x: free.x, z: free.z, yaw: free.yaw, pitch: free.pitch };
		};
		const up = (e: PointerEvent) => {
			if (drag && !drag.moved) pickAt(e);
			// Only a drag still moving when let go carries on.
			else if (drag && performance.now() - drag.last.t < 80) Object.assign(fling, drag.v);
			drag = null;
		};
		const wheel = (e: WheelEvent) => {
			if (!studio || !free) return;
			e.preventDefault();
			// Zoom toward the pointer, the way a map does: the ground under it stays put.
			const next = clamp(free.dist * Math.exp(e.deltaY * 0.0012), MIN_DIST, MAX_DIST);
			const g = groundAt(e.clientX, e.clientY);
			if (g) {
				const k = next / free.dist;
				free.x = g.x + (free.x - g.x) * k;
				free.z = g.z + (free.z - g.z) * k;
			}
			free.dist = next;
			keepIn(free);
		};
		const dbl = (e: MouseEvent) => {
			if (!studio || !free) return;
			const g = groundAt(e.clientX, e.clientY);
			if (g) flyTo(g.x, g.z, free.dist * 0.5);
		};
		const menu = (e: Event) => studio && e.preventDefault();
		el.addEventListener('pointerdown', down);
		el.addEventListener('pointermove', move);
		el.addEventListener('pointerup', up);
		el.addEventListener('pointercancel', up);
		el.addEventListener('wheel', wheel, { passive: false });
		el.addEventListener('contextmenu', menu);
		el.addEventListener('dblclick', dbl);

		return () => {
			cancelAnimationFrame(raf);
			el.removeEventListener('pointerdown', down);
			el.removeEventListener('pointermove', move);
			el.removeEventListener('pointerup', up);
			el.removeEventListener('pointercancel', up);
			el.removeEventListener('wheel', wheel);
			el.removeEventListener('contextmenu', menu);
			el.removeEventListener('dblclick', dbl);
			for (const o of owned) {
				if (o instanceof WebGLBuffer) gl.deleteBuffer(o);
				else gl.deleteVertexArray(o);
			}
			chipImg.onload = null;
			gl.deleteTexture(chipTex);
			gl.deleteProgram(chip);
			glc.dispose();
		};
	});
</script>

<div class="board3d" bind:this={host} class:preview class:studio style="--bg:{THEME_LIGHT[theme].bg}">
	<!-- A fresh canvas per rebuild: disposing a context loses it for good, and a
	     canvas hands back the same lost context forever after. -->
	{#key `${theme}-${rev}`}
		<canvas bind:this={canvas}></canvas>
	{/key}
	<div class="bb" class:off={!showLabels} aria-hidden="true">
		{#each islands as isl, i (isl.board)}
			{@const b = BOARDS[isl.board as keyof typeof BOARDS]}
			<span class="isl" bind:this={islandEls[i]} style="--tone:{b.tone}">
				<b>{b.name}</b>
			</span>
		{/each}
		{#each lanes as l, i (l.fork + l.key)}
			<span class="lane" bind:this={laneEls[i]}>{l.label}</span>
		{/each}
		{#each stops as s, i (s.id)}
			<span class="stop" class:gate={s.stop === 'gate'} bind:this={stopEls[i]}>{STOP[s.stop ?? 'gate'].label}</span>
		{/each}
		{#each events as s, i (s.id)}
			<span class="event" bind:this={eventEls[i]}>{EVENTS[s.event!].title}</span>
		{/each}
		<span class="mark start" bind:this={startEl}>Start</span>
		<span class="mark exit" bind:this={exitEl}>The Exit</span>
		{#if !preview && !studio}
			{#each game.players as p, i (p.id)}
				<span class="pin" class:current={p.id === game.current?.id} bind:this={pinEls[i]} style="--c:{p.color}">
					<span class="face"><Figure klass={p.look.skin} art={p.look.art} /></span>
					<span class="tag">{p.name}</span>
				</span>
			{/each}
		{/if}
	</div>
	{#if studio}
		<div class="nav">
			<div class="pad" role="group" aria-label="Move">
				<button class="up" aria-label="Move up" title="Move (arrow keys)" {...hold('ahead', 1)}><Icon name="chevron-up" size={15} /></button>
				<button class="left" aria-label="Move left" {...hold('side', -1)}><Icon name="chevron-left" size={15} /></button>
				<button class="down" aria-label="Move down" {...hold('ahead', -1)}><Icon name="chevron-down" size={15} /></button>
				<button class="right" aria-label="Move right" {...hold('side', 1)}><Icon name="chevron-right" size={15} /></button>
			</div>
			<div class="stack">
				<div class="goto">
					<span class="lbl">Go to</span>
					<button onclick={goHome} title="Whole board (0)"><Icon name="maximize" size={12} /> Whole board</button>
					{#each places as pl (pl.id)}
						<button style="--tone:{pl.tone}" onclick={() => flyTo(pl.x, pl.z, pl.dist)}><i></i>{pl.label}</button>
					{/each}
					<button style="--tone:#F5C451" onclick={() => flyTo(EXIT.x, EXIT.z, 18)}><i></i>The Exit</button>
				</div>
				<div class="row">
					<div class="seg" role="group" aria-label="Dragging the board">
						<button class:on={dragMode === 'move'} aria-pressed={dragMode === 'move'} onclick={() => (dragMode = 'move')}><Icon name="hand" size={13} /> Drag moves</button>
						<button class:on={dragMode === 'turn'} aria-pressed={dragMode === 'turn'} onclick={() => (dragMode = 'turn')}><Icon name="refresh-cw" size={13} /> Drag turns</button>
					</div>
					<div class="turn">
						<button aria-label="Turn left" title="Turn left (Q)" {...hold('turn', -1)}><Icon name="rotate-ccw" size={14} /></button>
						<button aria-label="Turn right" title="Turn right (E)" class="cw" {...hold('turn', 1)}><Icon name="rotate-ccw" size={14} /></button>
					</div>
					<div class="zoom">
						<button aria-label="Zoom out" title="Zoom out (−)" {...hold('zoom', -1)}><Icon name="zoom-out" size={15} /></button>
						<input
							type="range"
							min="0"
							max="100"
							value={zoomPct}
							aria-label="Zoom"
							oninput={(e) => free && (free.dist = distOf(Number(e.currentTarget.value)))}
						/>
						<button aria-label="Zoom in" title="Zoom in (+)" {...hold('zoom', 1)}><Icon name="zoom-in" size={15} /></button>
					</div>
					<button class="focus" disabled={!selected} onclick={zoomToSelected}><Icon name="search" size={13} /> Zoom to selected</button>
					<button class="help" class:on={showKeys} aria-expanded={showKeys} onclick={() => (showKeys = !showKeys)}><Icon name="info" size={13} /> Keys</button>
				</div>
				{#if showKeys}
					<p class="keys">Arrow keys or WASD move · + and − zoom · Q and E turn · 0 shows the whole board · double-click zooms in there · scroll zooms toward the pointer · shift-drag does the other drag</p>
				{/if}
			</div>
		</div>
	{/if}
	{#if noGl}
		<p class="nogl">This browser can't draw the board in 3D.</p>
	{/if}
</div>

<style>
	/* The map's tones are read off this element: pinned dark. */
	.board3d {
		--bg: #04070b;
		/* Tokens the borrowed Halloween props are painted in. */
		--fg: #eef4f6;
		--fg-dim: #97a3aa;
		--border-strong: rgba(255, 255, 255, 0.14);
		--palette-orange: #fb923c;
		--palette-green: #4ade80;
		--palette-yellow: #facc15;
		--palette-amber: #fcd34d;
		--palette-zinc: #71717a;
		--palette-purple: #a78bfa;
		--palette-violet: #8b5cf6;
		--palette-red: #f87171;
		--palette-sky: #60a5fa;
		position: relative;
		/* Pins stack among themselves, never over the HUD laid on top. */
		isolation: isolate;
		width: 100%;
		height: 100%;
		overflow: hidden;
	}
	canvas {
		display: block;
		width: 100%;
		height: 100%;
		touch-action: none;
	}
	.bb {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.bb.off {
		display: none;
	}
	.studio canvas {
		cursor: grab;
	}
	/* ── The studio's camera controls ─────────────────────────────────────── */
	.nav {
		position: absolute;
		left: 16px;
		bottom: 16px;
		z-index: 2;
		display: flex;
		align-items: flex-start;
		gap: 12px;
		max-width: calc(100% - 96px);
		padding: 10px 12px;
		border-radius: 16px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		background: rgba(5, 9, 13, 0.82);
		backdrop-filter: blur(10px);
		box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
		color: #e6eef1;
		user-select: none;
	}
	.nav button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		border: 1px solid rgba(255, 255, 255, 0.12);
		background: rgba(255, 255, 255, 0.04);
		color: #dbe5ea;
		font-size: 0.74rem;
		cursor: pointer;
		touch-action: none;
		transition:
			background 120ms,
			border-color 120ms,
			color 120ms;
	}
	.nav button:hover:not(:disabled) {
		border-color: rgba(34, 211, 238, 0.6);
		color: #67e8f9;
	}
	.nav button:active:not(:disabled) {
		background: rgba(34, 211, 238, 0.16);
	}
	.nav button:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.goto {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 5px;
	}
	.lbl {
		margin-right: 2px;
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #8fa0a8;
	}
	.goto button {
		height: 24px;
		padding: 0 10px;
		border-radius: 999px;
	}
	.goto i {
		width: 8px;
		height: 8px;
		border-radius: 2px;
		background: var(--tone);
		box-shadow: 0 0 8px color-mix(in srgb, var(--tone) 60%, transparent);
	}
	.pad {
		display: grid;
		grid-template-columns: repeat(3, 28px);
		grid-template-rows: repeat(2, 28px);
		gap: 3px;
		flex-shrink: 0;
		align-self: center;
	}
	.pad button {
		border-radius: 8px;
		padding: 0;
	}
	.pad .up {
		grid-area: 1 / 2;
	}
	.pad .left {
		grid-area: 2 / 1;
	}
	.pad .down {
		grid-area: 2 / 2;
	}
	.pad .right {
		grid-area: 2 / 3;
	}
	.stack {
		display: flex;
		flex-direction: column;
		gap: 7px;
		min-width: 0;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.seg {
		display: flex;
		gap: 2px;
		padding: 2px;
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid rgba(255, 255, 255, 0.08);
	}
	.nav .seg button {
		height: 26px;
		padding: 0 10px;
		border: 0;
		border-radius: 8px;
		background: none;
		color: #9fb0b8;
	}
	.nav .seg button.on {
		background: rgba(34, 211, 238, 0.14);
		color: #67e8f9;
		box-shadow: inset 0 0 0 1px rgba(34, 211, 238, 0.45);
	}
	.turn,
	.zoom {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.turn button,
	.zoom button {
		width: 30px;
		height: 30px;
		padding: 0;
		border-radius: 9px;
	}
	.turn .cw :global(svg) {
		transform: scaleX(-1);
	}
	.zoom input {
		width: 120px;
		accent-color: #22d3ee;
		cursor: pointer;
	}
	.focus,
	.help {
		height: 30px;
		padding: 0 11px;
		border-radius: 9px;
	}
	.nav .help {
		color: #8fa0a8;
	}
	.nav .help.on {
		color: #67e8f9;
		border-color: rgba(34, 211, 238, 0.45);
	}
	.keys {
		margin: 0;
		max-width: 640px;
		font-size: 0.68rem;
		line-height: 1.5;
		color: #9fb0b8;
	}
	.studio canvas:active {
		cursor: grabbing;
	}
	.bb > span {
		position: absolute;
		left: 0;
		top: 0;
		opacity: 0;
		will-change: transform;
	}
	/* Centred over its board's hero, standing on top of it. */
	.isl {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		translate: -50% -100%;
		transform-origin: center bottom;
		text-align: center;
		white-space: nowrap;
	}
	.isl b {
		font-size: 1.05rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		letter-spacing: -0.01em;
		color: #eef4f6;
		text-shadow: 0 2px 10px #000;
	}
	.lane {
		translate: -50% -50%;
		padding: 4px 10px;
		border-radius: 999px;
		background: rgba(4, 12, 16, 0.85);
		border: 1px solid rgba(34, 211, 238, 0.55);
		font-size: 0.72rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: #67e8f9;
		white-space: nowrap;
	}
	.stop {
		translate: -50% -50%;
		padding: 3px 8px;
		border-radius: 999px;
		background: rgba(4, 8, 12, 0.82);
		border: 1px solid rgba(255, 255, 255, 0.25);
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: #eef4f6;
		white-space: nowrap;
	}
	.stop.gate {
		border-color: rgba(245, 196, 81, 0.6);
		color: #f5c451;
	}
	.event {
		translate: -50% -50%;
		font-family: var(--mono);
		font-size: 0.56rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #93c5fd;
		text-shadow: 0 1px 6px #000;
		white-space: nowrap;
	}
	.mark {
		translate: -50% -50%;
		font-size: 1rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: #f5c451;
		text-shadow: 0 2px 12px #000;
		white-space: nowrap;
	}
	.pin {
		display: flex;
		flex-direction: column;
		align-items: center;
		translate: -50% -100%;
		transform-origin: 50% 100%;
		z-index: 2;
	}
	.pin .face {
		position: relative;
		display: block;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		overflow: hidden;
		background: radial-gradient(circle at 50% 70%, color-mix(in srgb, var(--c) 45%, #0a1016), #0a1016 75%);
		border: 3px solid var(--c);
		box-shadow: 0 6px 16px rgba(0, 0, 0, 0.6);
	}
	.pin .face :global(svg) {
		width: 100%;
		height: 100%;
	}
	.pin::after {
		content: '';
		width: 0;
		height: 0;
		border-left: 7px solid transparent;
		border-right: 7px solid transparent;
		border-top: 9px solid var(--c);
		margin-top: -1px;
		order: 1;
	}
	.pin .tag {
		order: 2;
		display: none;
	}
	.pin.current {
		z-index: 3;
	}
	.pin.current .face {
		width: 58px;
		height: 58px;
		box-shadow:
			0 0 0 4px rgba(255, 255, 255, 0.9),
			0 0 26px var(--c);
	}
	.pin.current .tag {
		display: block;
		position: absolute;
		top: -24px;
		padding: 2px 9px;
		border-radius: 999px;
		background: var(--c);
		color: #071014;
		font-size: 0.7rem;
		font-weight: 800;
		white-space: nowrap;
	}
	.nogl {
		position: absolute;
		inset: auto 0 12px;
		margin: 0;
		text-align: center;
		font-size: 0.75rem;
		color: #97a3aa;
	}
</style>
