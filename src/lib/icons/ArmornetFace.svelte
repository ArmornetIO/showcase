<script lang="ts" module>
	/**
	 * The logo, acting. The spokes and the satellites' positions carry the
	 * expression; the nodes stay the mark's circles and the spokes always reach
	 * them, so at rest this is exactly ArmornetLogo. Which face to show is the
	 * caller's reading of state it already has (a turn waiting, an agent away),
	 * never something an agent asks for.
	 *
	 * Designed in the brand draft of 2026-12-06; Breathe, Shimmer and Relay came
	 * from a UX engineering pass, Deep think from a principal motion brief.
	 */
	type Key = [number, number];
	type Face = {
		bend: number;
		lift: number;
		sx: number;
		sy: number;
		glow: number;
		/** Slides the node along its spoke, in node radii; positive is away from the hub. */
		reach: number;
		/** The hub's rise (negative is up), in hub radii. Read on the hub only. */
		hubLift: number;
		hubScale: number;
		/** A bead on the spoke: 0 at the hub, 1 at the node; whole numbers draw nothing. */
		pulse: number;
	};
	type Expression = {
		/** Length, or one cycle's length when it loops. */
		ms: number;
		ch: Partial<Record<keyof Face, Key[]>>;
		loop?: boolean;
		/** Per node id, ms each node runs behind. Without it only the eyes move. */
		stagger?: number[];
		/** Layers under this one; glow takes the brightest, the rest add. */
		mix?: Layer[];
		/** The bottom node's channels when only the eyes otherwise move. */
		mouth?: Partial<Record<keyof Face, Key[]>>;
	};
	type Layer = 'deepGather' | 'deepSweep' | 'deepDispatch';

	const REST: Face = { bend: 0, lift: 0, sx: 1, sy: 1, glow: 1, reach: 0, hubLift: 0, hubScale: 1, pulse: 0 };
	const SETTLE = 450;
	const STOP = 320;

	// A syllable envelope, shared by the voice pulse's channels.
	const voice = (lo: number, hi: number, mid: number): Key[] =>
		[
			[0, lo], [140, hi], [260, mid], [400, hi], [520, mid], [700, (hi + mid) / 2], [860, lo],
			[1300, lo], [1440, hi], [1560, mid], [1720, (hi + mid) / 2], [1900, lo], [2600, lo]
		] as Key[];

	const LAYERS: Record<Layer, Expression> = {
		// The hub reads no stagger (id -1), so it leads the satellites by 140ms.
		deepGather: {
			ms: 4800,
			loop: true,
			stagger: [140, 140, 140],
			ch: {
				hubLift: [[0, 0], [1500, -0.45], [2300, -0.45], [2750, 0.12], [3200, 0], [4800, 0]],
				hubScale: [[0, 1], [1500, 1.14], [2300, 1.14], [2700, 0.94], [3200, 1], [4800, 1]],
				reach: [[0, 0], [1500, -0.3], [2300, -0.3], [2900, 0], [4800, 0]],
				lift: [[0, 0], [1500, -0.12], [2300, -0.12], [2900, 0], [4800, 0]],
				bend: [[0, 0], [1500, 0.3], [2300, 0.3], [2900, 0], [4800, 0]],
				sx: [[0, 1], [1500, 0.94], [2300, 0.94], [2900, 1], [4800, 1]],
				sy: [[0, 1], [1500, 0.94], [2300, 0.94], [2900, 1], [4800, 1]],
				glow: [[0, 0.6], [1500, 0.8], [2300, 0.8], [2900, 0.6], [4800, 0.6]]
			}
		},
		deepSweep: {
			ms: 4800,
			loop: true,
			stagger: [0, 360, 180],
			ch: {
				glow: [[0, 0], [1600, 0], [1850, 1], [2250, 0], [4800, 0]],
				bend: [[0, 0], [1600, 0], [1850, 0.2], [2250, 0], [4800, 0]]
			}
		},
		deepDispatch: {
			ms: 4800,
			loop: true,
			stagger: [400, 0, 200],
			ch: {
				pulse: [[0, 0], [2600, 0], [3050, 1], [4800, 1]],
				glow: [[0, 0], [2950, 0], [3150, 1], [3700, 0], [4800, 0]],
				reach: [[0, 0], [2950, 0], [3150, 0.12], [3600, 0], [4800, 0]],
				sx: [[0, 1], [2950, 1], [3150, 1.08], [3600, 1], [4800, 1]],
				sy: [[0, 1], [2950, 1], [3150, 1.08], [3600, 1], [4800, 1]]
			}
		}
	};

	export const FACE_EXPRESSIONS = {
		// The spokes dip, arch up like lifted brows as the eyes hop, giggle twice
		// and settle. The mouth bobs along.
		happy: {
			ms: 1860,
			ch: {
				bend: [
					[0, 0], [120, -0.3], [260, 1.6], [340, 1.3], [480, 1.7], [600, 1.3],
					[740, 1.7], [860, 1.3], [1500, 1.3], [1640, 0.3], [1780, -0.15], [1860, 0]
				],
				lift: [
					[0, 0], [120, 0.15], [260, -0.7], [340, -0.4], [480, -0.75], [600, -0.4],
					[740, -0.75], [860, -0.4], [1500, -0.4], [1640, -0.1], [1780, 0.05], [1860, 0]
				]
			},
			mouth: {
				lift: [[0, 0], [260, -0.2], [480, -0.35], [600, -0.2], [740, -0.35], [860, -0.2], [1500, -0.2], [1640, 0], [1860, 0]]
			}
		},
		// Slow, no bounce: the spokes sag like slumped shoulders while the eyes sink.
		sad: {
			ms: 3200,
			ch: {
				bend: [[0, 0], [300, 0.15], [1100, -0.8], [1700, -0.72], [1820, -0.88], [2500, -0.8], [3200, 0]],
				lift: [[0, 0], [300, -0.15], [1100, 0.6], [1700, 0.5], [1820, 0.65], [2500, 0.6], [3200, 0]]
			}
		},
		// Speaking or directing, without a face: the mesh swells and brightens on
		// a voice's rhythm, slightly out of step. A mouth on a logo reads uncanny.
		talking: {
			ms: 2600,
			loop: true,
			stagger: [0, 90, 45],
			ch: {
				sx: voice(1, 1.1, 1.02),
				sy: voice(1, 1.1, 1.02),
				glow: voice(0.75, 1, 0.85),
				hubScale: voice(1, 1.07, 1.01)
			}
		},
		// The typing dots, on the satellites: left → bottom → right, then a beat.
		thinking: {
			ms: 1400,
			loop: true,
			stagger: [0, 360, 180],
			ch: {
				lift: [[0, 0], [220, -0.9], [440, 0], [1400, 0]],
				sx: [[0, 1], [220, 1.15], [440, 1], [1400, 1]],
				sy: [[0, 1], [220, 1.15], [440, 1], [1400, 1]],
				glow: [[0, 0.5], [220, 1], [440, 0.5], [1400, 0.5]]
			}
		},
		breathe: {
			ms: 3600,
			loop: true,
			stagger: [0, 0, 160],
			ch: {
				sx: [[0, 1], [1500, 1.12], [1800, 1.12], [3300, 1], [3600, 1]],
				sy: [[0, 1], [1500, 1.12], [1800, 1.12], [3300, 1], [3600, 1]],
				lift: [[0, 0], [1500, -0.18], [1800, -0.18], [3300, 0], [3600, 0]],
				bend: [[0, 0], [1500, 0.35], [1800, 0.35], [3300, 0], [3600, 0]],
				glow: [[0, 0.6], [1500, 1], [1800, 1], [3300, 0.6], [3600, 0.6]]
			}
		},
		// A band of light sweeps left to right; each spoke flicks as it passes.
		shimmer: {
			ms: 2000,
			loop: true,
			stagger: [0, 440, 220],
			ch: {
				glow: [[0, 0.4], [260, 1], [700, 0.4], [2000, 0.4]],
				bend: [[0, 0], [200, 0.55], [420, -0.15], [620, 0], [2000, 0]],
				sx: [[0, 1], [260, 1.06], [700, 1], [2000, 1]],
				sy: [[0, 1], [260, 1.06], [700, 1], [2000, 1]]
			}
		},
		// The hub hands out work: a bead runs down each spoke clockwise.
		relay: {
			ms: 2100,
			loop: true,
			stagger: [1400, 0, 700],
			ch: {
				pulse: [[0, 0], [450, 1], [2100, 1]],
				glow: [[0, 0.6], [400, 0.6], [560, 1], [1100, 0.6], [2100, 0.6]],
				sx: [[0, 1], [400, 1], [560, 1.1], [1000, 1], [2100, 1]],
				sy: [[0, 1], [400, 1], [560, 1.1], [1000, 1], [2100, 1]]
			}
		},
		// One 4.8s breath the hub conducts: gather, a light crosses the
		// satellites, the hub nods and dispatches a bead down each spoke, a beat.
		deep: {
			ms: 4800,
			loop: true,
			mix: ['deepGather', 'deepSweep', 'deepDispatch'],
			ch: {}
		}
	} satisfies Record<string, Expression>;

	export type FaceExpression = keyof typeof FACE_EXPRESSIONS;

	const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

	function track(keys: Key[], t: number): number {
		if (t <= keys[0][0]) return keys[0][1];
		for (let i = 1; i < keys.length; i++) {
			const [t1, v1] = keys[i];
			if (t <= t1) {
				const [t0, v0] = keys[i - 1];
				return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0));
			}
		}
		return keys[keys.length - 1][1];
	}

	function faceAt(x: Expression, t: number): Face {
		if (x.loop && t > 0) t %= x.ms;
		const f = { ...REST };
		for (const [k, keys] of Object.entries(x.ch)) f[k as keyof Face] = track(keys, t);
		return f;
	}

	/** A node's face under `x` at `t`. Node -1 is the hub. */
	function nodeFace(x: Expression, t: number, id: number, eye: boolean): Face {
		if (!x.stagger && !x.mix && !eye) return x.mouth && id >= 0 ? faceAt({ ...x, ch: x.mouth }, t) : REST;
		const f = faceAt(x, t - (x.stagger?.[id] ?? 0));
		if (!x.mix) return f;
		// A layer without glow reads as glow 1 and would pin the max.
		if (!x.ch.glow) f.glow = 0;
		for (const k of x.mix) {
			const g = nodeFace(LAYERS[k], t, id, eye);
			for (const c of Object.keys(REST) as (keyof Face)[])
				f[c] = c === 'glow' ? Math.max(f.glow, g.glow) : f[c] + g[c] - REST[c];
		}
		return f;
	}
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import ArmornetCrestMesh, { placeFigure, viewBoxFor } from './ArmornetCrestMesh.svelte';
	import { LOGO_GEOMETRY, LOGO_SHAPE } from './ArmornetLogo.svelte';

	interface ArmornetFaceProps {
		size?: number;
		color?: string;
		/** What to show; none is the logo at rest. A loop runs until this changes. */
		expression?: FaceExpression;
		/** Play a looping expression for one cycle, then rest. */
		once?: boolean;
		innerWall?: boolean;
		glow?: boolean;
		title?: string;
		class?: string;
	}

	let {
		size = 64,
		color = 'var(--accent)',
		expression,
		once = false,
		innerWall = true,
		glow = true,
		title = 'Armornet',
		class: cls = ''
	}: ArmornetFaceProps = $props();

	const uid = $props.id();
	const fig = placeFigure(LOGO_GEOMETRY);
	const box = viewBoxFor(LOGO_GEOMETRY);
	const STROKE = 0.5 * (fig.hubR / 1.3);
	const BEAD = 0.14;
	const [HX, HY] = fig.hub;
	const NODES = fig.nodes.map(([x, y], id) => ({ id, x, y, eye: x !== HX }));

	let playing = $state<{ x: Expression; at: number; stopAt?: number } | null>(null);
	let now = $state(0);

	// Each change of expression plays it from the top; clearing it lets a loop
	// blend back to rest rather than snap.
	$effect(() => {
		const key = expression;
		const one = once;
		untrack(() => {
			const t = performance.now();
			if (!key || matchMedia('(prefers-reduced-motion: reduce)').matches) {
				if (playing && playing.stopAt === undefined) playing.stopAt = t;
				return;
			}
			const x: Expression = FACE_EXPRESSIONS[key];
			playing = { x, at: t, stopAt: x.loop && one ? t + SETTLE + x.ms : undefined };
			now = t;
		});
	});

	// Frames only while something plays: a chat can hold many of these.
	const running = $derived(!!playing);
	$effect(() => {
		if (!running) return;
		let raf = 0;
		const tick = (t: number) => {
			now = t;
			const p = playing;
			if (!p) return;
			const done = p.x.loop ? p.stopAt !== undefined && t - p.stopAt > STOP : t - p.at > SETTLE + p.x.ms;
			if (done) {
				playing = null;
				return;
			}
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	function faceOf(id: number, eye: boolean): Face {
		if (!playing) return REST;
		const f = nodeFace(playing.x, now - playing.at - SETTLE, id, eye);
		f.pulse -= Math.floor(f.pulse);
		if (playing.stopAt === undefined || now < playing.stopAt) return f;
		const w = 1 - ease(Math.min(1, (now - playing.stopAt) / STOP));
		const out = { ...REST };
		for (const k of Object.keys(REST) as (keyof Face)[]) out[k] = REST[k] + (f[k] - REST[k]) * w;
		out.pulse = 0; // a bead vanishes, never runs backward
		return out;
	}

	const hub = $derived.by(() => {
		const f = faceOf(-1, false);
		return { x: HX, y: HY + f.hubLift * fig.hubR, r: fig.hubR * f.hubScale };
	});

	const nodes = $derived(
		NODES.map((n) => {
			const f = faceOf(n.id, n.eye);
			const dx = n.x - HX;
			const dy = n.y - HY;
			const d = Math.hypot(dx, dy) || 1;
			const r = fig.nodeR;
			return { id: n.id, f, r, x: n.x + (dx / d) * f.reach * r, y: n.y + (dy / d) * f.reach * r + f.lift * r };
		})
	);

	// Mesh first: a spoke always reaches its node, bowed by `bend` node radii,
	// positive away from the face's centre and up, like a brow.
	function spoke({ x, y, r, f }: (typeof nodes)[number]) {
		const dx = x - hub.x;
		const dy = y - hub.y;
		const d = Math.hypot(dx, dy) || 1;
		const side = Math.max(-1, Math.min(1, dx / (2 * r)));
		const cx = (hub.x + x) / 2 + ((side * dy) / d) * f.bend * r;
		const cy = (hub.y + y) / 2 + ((-side * dx) / d) * f.bend * r;
		return `M${hub.x} ${hub.y} Q${cx} ${cy} ${x} ${y}`;
	}
</script>

<span class={cls} style="position:relative;display:inline-block;line-height:0" style:width="{size}px" style:height="{size}px">
	<ArmornetCrestMesh shape={LOGO_SHAPE} {size} {color} meshColor="transparent" {innerWall} {glow} {title} />
	<svg style="position:absolute;inset:0" width={size} height={size} viewBox={box} aria-hidden="true">
		<defs>
			<filter id="{uid}-halo" x="-45%" y="-45%" width="190%" height="190%">
				<feGaussianBlur stdDeviation="0.7" />
			</filter>
			<g
				id="{uid}-fig"
				fill="none"
				stroke={color}
				stroke-width={STROKE}
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				{#each nodes as n (n.id)}
					{@const s = spoke(n)}
					<g opacity={n.f.glow}>
						<path d={s} />
						{#if n.f.pulse > 0}
							<path
								d={s}
								pathLength="1"
								stroke-width={STROKE * 2}
								stroke-dasharray="{BEAD} 2"
								stroke-dashoffset={BEAD - n.f.pulse}
							/>
						{/if}
						<ellipse cx={n.x} cy={n.y} rx={n.r * n.f.sx} ry={n.r * n.f.sy} />
					</g>
				{/each}
				<circle cx={hub.x} cy={hub.y} r={hub.r} fill={color} stroke="none" />
			</g>
		</defs>
		{#if glow}<use href="#{uid}-fig" filter="url(#{uid}-halo)" opacity="0.5" />{/if}
		<use href="#{uid}-fig" />
	</svg>
</span>
