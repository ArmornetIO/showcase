<script lang="ts">
	// Trace a cable: six cables run from the switch to six devices nobody can
	// see from here, and the network list says what should be plugged in.
	// Tracing a cable shows what is at its far end and its label, if any; the
	// one device that isn't on the list is reported, then unplugged.
	import TaskFrame from './TaskFrame.svelte';
	import { TASK_INFO } from './info.js';
	import type { TaskGameProps, TaskResult } from './types.js';

	let { onfinish, frozen = false, seed = 0 }: TaskGameProps = $props();
	const info = TASK_INFO['trace_cable'];

	type Look = 'printer' | 'reader' | 'camera' | 'wifi' | 'server' | 'phone' | 'box' | 'router' | 'plug';
	interface Device {
		look: Look;
		/** Its label; null when it has none. */
		name: string | null;
		place: string;
		listed: boolean;
		/** What unplugging it breaks, or how to describe it when it shouldn't be there. */
		say: string;
	}
	const LISTED: Device[] = [
		{ look: 'printer', name: 'Printer', place: 'Bay B1', listed: true, say: 'nobody in Bay B1 can print' },
		{ look: 'reader', name: 'Badge reader', place: 'Lobby', listed: true, say: 'the lobby door stopped taking badges' },
		{ look: 'camera', name: 'Door camera', place: 'Lobby', listed: true, say: 'the lobby door went unwatched' },
		{ look: 'wifi', name: 'Wi-Fi point', place: 'Break room', listed: true, say: 'the break room lost its Wi-Fi' },
		{ look: 'server', name: 'Build server', place: 'Server room', listed: true, say: 'every build stopped' },
		{ look: 'phone', name: 'Desk phone', place: 'Reception', listed: true, say: 'reception lost its phone' }
	];
	const ROGUES: Device[] = [
		{ look: 'box', name: null, place: '', listed: false, say: 'a small box with no label' },
		{ look: 'router', name: 'Wi-Fi router', place: 'Desk 12', listed: false, say: "a Wi-Fi router from Desk 12 that isn't on the list" },
		{ look: 'plug', name: null, place: '', listed: false, say: 'a box that looks like a phone charger, with no label' }
	];
	const COLORS = ['var(--palette-blue)', 'var(--palette-yellow)', '#9aa4ae'];

	function rng(n: number) {
		let a = (n * 2654435761 + 0x9e3779b9) >>> 0;
		return () => {
			a = (a + 0x6d2b79f5) | 0;
			let t = Math.imul(a ^ (a >>> 15), 1 | a);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}
	function shuffle<T>(xs: T[], r: () => number): T[] {
		for (let i = xs.length - 1; i > 0; i--) {
			const j = Math.floor(r() * (i + 1));
			[xs[i], xs[j]] = [xs[j], xs[i]];
		}
		return xs;
	}

	function deal(n: number) {
		const r = rng(n * 19 + 7);
		const listed = shuffle([...LISTED], r).slice(0, 5);
		/** devices[k] sits in slot k along the bottom (or the right, narrow). */
		const devices = shuffle([...listed, ROGUES[n % ROGUES.length]], r);
		/** ports[p] is the device slot port p's cable runs to. */
		const ports = shuffle([0, 1, 2, 3, 4, 5], r);
		return { listed, devices, ports, rogue: devices.findIndex((x) => !x.listed) };
	}

	// u runs along the switch (0–1), v from the switch (0) to the devices (1).
	function layout(narrow: boolean) {
		if (!narrow) {
			const at = (u: number, v: number) => [60 + u * 560, 46 + v * 128] as const;
			return {
				narrow, W: 680, H: 262, at,
				sw: { x: 20, y: 6, w: 640, h: 40 },
				port: (p: number) => ({ x: at(p / 5, 0)[0] - 14, y: 18, w: 28, h: 20, nx: at(p / 5, 0)[0], ny: 15 }),
				dev: (k: number) => ({ cx: at(k / 5, 1)[0], cy: 196 }),
				tag: (k: number) => ({ x: at(k / 5, 1)[0] - 50, y: 222, w: 100, anchor: 'middle' as const, tx: at(k / 5, 1)[0] }),
				hitPort: (p: number) => ({ x: at(p / 5, 0)[0] - 30, y: 0, w: 60, h: 52 }),
				hitDev: (k: number) => ({ x: at(k / 5, 1)[0] - 50, y: 172, w: 100, h: 88 })
			};
		}
		const at = (u: number, v: number) => [52 + v * 110, 36 + u * 400] as const;
		return {
			narrow, W: 340, H: 470, at,
			sw: { x: 4, y: 10, w: 48, h: 450 },
			port: (p: number) => ({ x: 22, y: at(p / 5, 0)[1] - 10, w: 30, h: 20, nx: 13, ny: at(p / 5, 0)[1] + 4 }),
			dev: (k: number) => ({ cx: 186, cy: at(k / 5, 1)[1] }),
			tag: (k: number) => ({ x: 222, y: at(k / 5, 1)[1] - 18, w: 114, anchor: 'start' as const, tx: 228 }),
			hitPort: (p: number) => ({ x: 0, y: at(p / 5, 0)[1] - 24, w: 56, h: 48 }),
			hitDev: (k: number) => ({ x: 156, y: at(k / 5, 1)[1] - 34, w: 184, h: 68 })
		};
	}

	let round = $state(0);
	let result = $state<TaskResult | null>(null);
	let traced = $state(-1);
	/** Ports traced so far: their far ends stay revealed. */
	let seen = $state<number[]>([]);
	let width = $state(680);
	const d = $derived(deal(seed + round));
	const L = $derived(layout(width < 520));
	const tracedDev = $derived(traced >= 0 ? d.devices[d.ports[traced]] : null);

	function cable(p: number) {
		const a = L.at(p / 5, 0);
		const b = L.at(d.ports[p] / 5, 1);
		const m1 = L.at(p / 5, 0.5);
		const m2 = L.at(d.ports[p] / 5, 0.5);
		// Ends under the device's centre; the device is drawn over it.
		const dv = L.dev(d.ports[p]);
		const end = [dv.cx, dv.cy];
		return `M${a[0]},${a[1]} C${m1[0]},${m1[1]} ${m2[0]},${m2[1]} ${end[0]},${end[1]}`;
	}
	const portOf = (k: number) => d.ports.indexOf(k);

	function finish(r: TaskResult) {
		if (result) return;
		result = r;
		onfinish?.(r);
	}
	function again() {
		result = null;
		traced = -1;
		seen = [];
		round++;
	}

	function trace(p: number) {
		if (result) return;
		traced = p;
		if (!seen.includes(p)) seen = [...seen, p];
	}

	function unplug() {
		if (result || !tracedDev) return;
		const dv = tracedDev;
		if (!dv.listed) finish({ ok: true, line: `Reported to security and unplugged: port ${traced + 1} led to ${dv.say}.` });
		else finish({ ok: false, line: `Port ${traced + 1} led to the ${dv.name!.replace(/^(?!Wi-Fi)./, (c) => c.toLowerCase())} (${dv.place}), which is on the network list, and unplugging it meant ${dv.say}.` });
	}

	function onkey(e: KeyboardEvent) {
		// A focused button handles its own Enter and Space; every other key is the game's.
		if (e.target !== e.currentTarget && (e.key === 'Enter' || e.key === ' ')) return;
		const n = Number(e.key);
		if (n >= 1 && n <= 6) trace(n - 1);
		else if (e.key === 'u' || e.key === 'U' || e.key === 'Enter') unplug();
		else return;
		e.preventDefault();
	}
</script>

{#key round}
	<TaskFrame
		{info}
		seconds={30}
		keys="1–6 trace · U unplug"
		{frozen}
		{result}
		onexpire={() => finish({ ok: false, line: `Out of time: ${d.devices[d.rogue].say} is still plugged into port ${portOf(d.rogue) + 1}.` })}
		onagain={again}
	>
		<!-- The game keeps its own keys, so the board takes focus rather than each piece. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div class="game" role="application" aria-label="Network switch and devices" tabindex="0" onkeydown={onkey} bind:clientWidth={width}>
			<div class="list">
				<span class="label">Network list</span>
				{#each d.listed as x (x.name)}<span class="item">{x.name} · {x.place}</span>{/each}
			</div>

			<div class="board">
				<svg viewBox="0 0 {L.W} {L.H}" aria-hidden="true">
					<rect class="body" x={L.sw.x} y={L.sw.y} width={L.sw.w} height={L.sw.h} rx="4" />
					{#each d.ports as _, p (p)}
						<path class="sheath" class:dim={traced >= 0 && traced !== p} d={cable(p)} />
						<path class="wire" class:dim={traced >= 0 && traced !== p} class:lit={traced === p} d={cable(p)} style:stroke={traced === p ? null : COLORS[p % 3]} />
					{/each}
					{#each d.ports as _, p (p)}
						{@const pr = L.port(p)}
						<rect class="port" class:lit={traced === p} x={pr.x} y={pr.y} width={pr.w} height={pr.h} rx="2" />
						<text class="pn" class:lit={traced === p} x={pr.nx} y={pr.ny}>{p + 1}</text>
					{/each}
					{#each d.devices as dv, k (k)}
						{@const c = L.dev(k)}
						{@const t = L.tag(k)}
						{@const shown = seen.includes(portOf(k))}
						<g class="dev" class:lit={traced >= 0 && d.ports[traced] === k} transform="translate({c.cx} {c.cy})">
							{#if !shown}
								<rect x="-22" y="-16" width="44" height="32" rx="5" class="unknown" /><text class="q" y="5">?</text>
							{:else if dv.look === 'box'}
								<rect x="-18" y="-12" width="36" height="24" rx="3" class="shell dark" /><circle cx="11" cy="-5" r="2.5" class="blink" />
							{:else if dv.look === 'plug'}
								<rect x="-14" y="-16" width="28" height="30" rx="4" class="shell white" /><rect x="-7" y="-22" width="3" height="7" class="prong" /><rect x="4" y="-22" width="3" height="7" class="prong" /><circle cx="0" cy="6" r="2" class="blink" />
							{:else if dv.look === 'router'}
								<rect x="-24" y="-8" width="48" height="18" rx="3" class="shell" /><path d="M-16,-8 L-20,-24 M16,-8 L20,-24" class="antenna" /><circle cx="-14" cy="1" r="2" class="blink" />
							{:else if dv.look === 'printer'}
								<rect x="-24" y="-10" width="48" height="22" rx="3" class="shell" /><rect x="-15" y="-20" width="30" height="10" class="paper" /><rect x="-15" y="12" width="30" height="5" class="paper" />
							{:else if dv.look === 'reader'}
								<rect x="-10" y="-18" width="20" height="34" rx="3" class="shell" /><rect x="-6" y="-12" width="12" height="9" rx="1" class="screen" />
							{:else if dv.look === 'camera'}
								<rect x="-20" y="-10" width="30" height="18" rx="4" class="shell" /><circle cx="14" cy="-1" r="7" class="shell" /><circle cx="14" cy="-1" r="3.5" class="screen" />
							{:else if dv.look === 'wifi'}
								<ellipse cx="0" cy="0" rx="24" ry="10" class="shell" /><path d="M-8,-14 a10,10 0 0 1 16,0 M-4,-19 a5,5 0 0 1 8,0" class="antenna" />
							{:else if dv.look === 'server'}
								<rect x="-22" y="-20" width="44" height="38" rx="3" class="shell" /><path d="M-16,-10 H16 M-16,-1 H16 M-16,8 H16" class="antenna" />
							{:else}
								<rect x="-20" y="-10" width="40" height="20" rx="4" class="shell" /><rect x="-8" y="-16" width="16" height="6" rx="3" class="shell" />
							{/if}
						</g>
						{#if !shown}
							<!-- what's here, and its label, show once the cable is traced -->
						{:else if dv.name}
							<rect class="sticker" x={t.x} y={t.y} width={t.w} height="34" rx="2" />
							<text class="st name" x={t.tx} y={t.y + 14} text-anchor={t.anchor}>{dv.name}</text>
							<text class="st" x={t.tx} y={t.y + 28} text-anchor={t.anchor}>{dv.place}</text>
						{:else}
							<text class="nolabel" x={t.tx} y={t.y + 20} text-anchor={t.anchor}>no label</text>
						{/if}
					{/each}
				</svg>

				<div class="hits" style:aspect-ratio="{L.W} / {L.H}">
					{#each d.ports as k, p (p)}
						{@const h = L.hitPort(p)}
						{@const g = L.hitDev(k)}
						<button type="button" tabindex="-1" class="hit" aria-label="Trace the cable in port {p + 1}" style:left="{(h.x / L.W) * 100}%" style:top="{(h.y / L.H) * 100}%" style:width="{(h.w / L.W) * 100}%" style:height="{(h.h / L.H) * 100}%" onclick={() => trace(p)}></button>
						<button type="button" tabindex="-1" class="hit" aria-label="Trace the cable to device {k + 1}" style:left="{(g.x / L.W) * 100}%" style:top="{(g.y / L.H) * 100}%" style:width="{(g.w / L.W) * 100}%" style:height="{(g.h / L.H) * 100}%" onclick={() => trace(p)}></button>
					{/each}
				</div>
			</div>

			<div class="bar">
				<p aria-live="polite">
					{#if tracedDev}
						Port <b>{traced + 1}</b> → {tracedDev.name ? `${tracedDev.name}, ${tracedDev.place}` : 'a device with no label'}
					{:else}
						Tap a cable to trace it.
					{/if}
				</p>
				<button type="button" class="go" disabled={traced < 0} onclick={unplug}>{traced < 0 ? 'Report and unplug' : `Report and unplug port ${traced + 1}`}</button>
			</div>
		</div>
	</TaskFrame>
{/key}

<style>
	.game {
		display: grid;
		gap: 10px;
		outline: none;
	}
	.list {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 5px;
	}
	.label {
		margin-right: 4px;
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--fg-muted);
	}
	.item {
		padding: 2px 9px;
		border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent);
		border-radius: 999px;
		font-size: 0.78rem;
	}

	.board {
		display: grid;
	}
	svg,
	.hits {
		grid-area: 1 / 1;
		width: 100%;
	}
	svg {
		display: block;
		overflow: visible;
	}
	.hits {
		position: relative;
	}
	.body {
		fill: #1a1e24;
		stroke: rgba(255, 255, 255, 0.08);
	}
	.sheath {
		fill: none;
		stroke: #05070a;
		stroke-width: 8;
		stroke-linecap: round;
	}
	.wire {
		fill: none;
		stroke-width: 4.5;
		stroke-linecap: round;
		transition: opacity 0.15s;
	}
	.wire.lit {
		stroke: var(--accent);
		stroke-width: 6;
		filter: drop-shadow(0 0 4px var(--accent));
	}
	.dim {
		opacity: 0.25;
	}
	.port {
		fill: #07090c;
		stroke: #4a525c;
	}
	.port.lit {
		stroke: var(--accent);
		stroke-width: 2.5;
	}
	.pn {
		font-family: var(--mono);
		font-size: 10px;
		text-anchor: middle;
		fill: #8a949e;
	}
	.pn.lit {
		fill: var(--accent);
		font-weight: 700;
	}
	.shell {
		fill: #3a4048;
		stroke: #5b636d;
	}
	.shell.dark {
		fill: #0c0e11;
		stroke: #3a4048;
	}
	.shell.white {
		fill: #d9dcd6;
		stroke: #9aa0a6;
	}
	.prong {
		fill: #9aa0a6;
	}
	.paper {
		fill: #e9ece6;
	}
	.screen {
		fill: #0b0d10;
	}
	.antenna {
		fill: none;
		stroke: #6b737c;
		stroke-width: 2;
		stroke-linecap: round;
	}
	.blink {
		fill: var(--palette-green);
		animation: blink 0.7s steps(2, jump-none) infinite;
	}
	@keyframes blink {
		to {
			opacity: 0.3;
		}
	}
	.dev.lit .shell {
		stroke: var(--accent);
		stroke-width: 2;
	}
	.unknown {
		fill: none;
		stroke: var(--fg-muted);
		stroke-dasharray: 4 3;
	}
	.q {
		font-family: var(--mono);
		font-size: 15px;
		font-weight: 700;
		text-anchor: middle;
		fill: var(--fg-muted);
	}
	.sticker {
		fill: #e9ece6;
	}
	.st {
		font-family: var(--sans-brand);
		font-size: 11px;
		fill: #3a4048;
	}
	.st.name {
		font-weight: 700;
		fill: #15181c;
	}
	.nolabel {
		font-family: var(--sans-brand);
		font-size: 11px;
		font-style: italic;
		fill: var(--fg-muted);
	}
	.hit {
		position: absolute;
		padding: 0;
		border: 0;
		border-radius: 6px;
		background: none;
		cursor: pointer;
	}
	.hit:hover {
		background: color-mix(in srgb, var(--accent) 8%, transparent);
	}

	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px 14px;
	}
	.bar p {
		margin: 0;
		font-size: 0.9rem;
	}
	.go {
		min-height: 42px;
		padding: 0 18px;
		border: 1px solid color-mix(in srgb, var(--accent) 55%, transparent);
		border-radius: 999px;
		background: color-mix(in srgb, var(--accent) 14%, transparent);
		color: var(--fg);
		font: inherit;
		font-size: 0.88rem;
		font-weight: 700;
		cursor: pointer;
	}
	.go:disabled {
		opacity: 0.4;
		cursor: default;
	}
</style>
