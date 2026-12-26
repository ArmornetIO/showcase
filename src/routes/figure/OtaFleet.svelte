<script lang="ts" module>
	export const OTA_UPDATE_MS = 11500;
	export const OTA_ATTACK_MS = 12000;
</script>

<script lang="ts">
	/**
	 * ota's README figures: a release reaching a fleet. CI signs the offer, the
	 * update server only serves it, and each machine proves the update itself:
	 * verify, download, swap, pass its health gate, commit, or roll back.
	 *
	 * `update` is a rollout where one machine fails its gate and rolls back.
	 * `attack` is the security model: the server is breached, serves a forged
	 * offer and then replays an old signed one, and every machine refuses both
	 * at VERIFY without downloading a byte. The refusal reasons are the CLI's
	 * own (ota/cli/update.go, verify/ed25519, client/accept.go).
	 *
	 * A one-shot timeline, a pure function of `T` clamped to the run: the
	 * recorder films it once and holds the last frame.
	 */
	import Edge from '$lib/primitives/canvas/Edge.svelte';
	import FigureStage from './FigureStage.svelte';
	import FigureNode from './FigureNode.svelte';
	import { ACCENT, DANGER, DIM, WARN, ease, face, along, short, half, octPath, pulse, ramp, rgba, type LogRow, type Pt } from './kit.js';
	import { onMount } from 'svelte';

	let { mode }: { mode: 'update' | 'attack' } = $props();

	const uid = $props.id();
	const W = 1600;
	const H = 840;
	const RUN = $derived((mode === 'update' ? OTA_UPDATE_MS : OTA_ATTACK_MS) / 1000);
	const SRC: Pt = { x: 190, y: 290 };
	const HUB: Pt = { x: 500, y: 290 };
	const HUB_R = 74;
	const NODE_R = 34;
	const M_R = 24;
	const MX = 790;
	const MACHINES = ['web-01', 'web-02', 'web-03', 'web-04', 'web-05'].map((name, i) => ({ name, i, x: MX, y: 150 + i * 70 }));
	const STEPS = ['VERIFY', 'DOWNLOAD', 'SWAP', 'HEALTH', 'COMMIT'];
	const CELL_X = 1000;
	const CELL_W = 96;
	const CELL_GAP = 12;
	const cellX = (c: number) => CELL_X + c * (CELL_W + CELL_GAP);
	/** web-04 fails its health gate in the rollout. */
	const FAILS = 3;

	type Cell = 'idle' | 'active' | 'done' | 'fail' | 'back';

	// ── update: per machine, when each step runs ─────────────────────────────
	const start = (i: number) => 2.9 + i * 0.42;
	const U = { verify: 0.5, download: 2.0, swap: 2.5, health: 3.6 };
	const finish = (i: number) => start(i) + U.health;

	// ── attack: two attempts, each refused at VERIFY ─────────────────────────
	const ATTEMPTS = [
		{ at: 2.3, offer: '1.9.0 · forged', version: '1.9.0', reason: 'signature does not match any trusted key' },
		{ at: 6.3, offer: '1.7.2 · replayed', version: '1.7.2', reason: 'not newer than the last accepted (replay)' }
	];
	const arrive = (a: number, i: number) => ATTEMPTS[a].at + 0.7 + i * 0.16;

	const stamp = (sec: number) => {
		const ms = 14 * 3600e3 + 2 * 60e3 + 7000 + Math.round(sec * 1000) + 113;
		const p = (v: number, w: number) => String(Math.floor(v)).padStart(w, '0');
		return `${p(ms / 3600e3, 2)}:${p((ms / 60e3) % 60, 2)}:${p((ms / 1e3) % 60, 2)}.${p(ms % 1e3, 3)}`;
	};
	const old = (i: number, from: string, to: string): { t: number; row: LogRow } => ({
		t: -10 + i,
		row: {
			key: `old-${i}`,
			cells: [`09:1${2 + i}:0${i}.4${i}1`, MACHINES[4 - i].name, `${from} → ${to}`, 'healthy · committed'],
			verdict: { text: 'UPDATED', color: 'success' }
		}
	});

	const EVENTS = $derived(
		mode === 'update'
			? [
					...[0, 1, 2, 3, 4].map((i) => old(i, '1.7.1', '1.7.2')),
					...MACHINES.map((m) => {
						const bad = m.i === FAILS;
						return {
							t: finish(m.i),
							row: {
								key: m.name,
								cells: [stamp(finish(m.i)), m.name, bad ? '1.8.0 → 1.7.2' : '1.7.2 → 1.8.0', bad ? 'not healthy before the commit deadline' : 'healthy · committed'],
								verdict: bad ? { text: 'ROLLED BACK', color: 'warn' as const } : { text: 'UPDATED', color: 'success' as const },
								bad
							}
						};
					})
				].sort((a, b) => a.t - b.t)
			: [
					...[0, 1, 2, 3, 4].map((i) => old(i, '1.7.2', '1.8.0')),
					...ATTEMPTS.flatMap((a, ai) =>
						MACHINES.map((m) => ({
							t: arrive(ai, m.i) + 0.35,
							row: {
								key: `${ai}-${m.name}`,
								cells: [stamp(arrive(ai, m.i) + 0.35), m.name, a.version, a.reason],
								verdict: { text: 'REFUSED', color: 'error' as const },
								bad: true
							}
						}))
					)
				].sort((a, b) => a.t - b.t)
	);

	let T = $state(0);
	onMount(() => {
		const t0 = performance.now();
		let raf = 0;
		const tick = (now: number) => {
			T = Math.min(RUN, (now - t0) / 1000);
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	function updateCell(i: number, c: number, t: number): { state: Cell; fill: number } {
		const b = start(i);
		const edges = [b, b + U.verify, b + U.download, b + U.swap, b + U.health];
		if (c === 4) {
			if (t < edges[4]) return { state: 'idle', fill: 0 };
			return { state: i === FAILS ? 'back' : 'done', fill: 1 };
		}
		if (t < edges[c]) return { state: 'idle', fill: 0 };
		if (t < edges[c + 1]) return { state: 'active', fill: ramp(t, edges[c], edges[c + 1]) };
		return { state: c === 3 && i === FAILS ? 'fail' : 'done', fill: 1 };
	}

	function attackCell(i: number, c: number, t: number): { state: Cell; fill: number } {
		if (c !== 0) return { state: 'idle', fill: 0 };
		for (let a = ATTEMPTS.length - 1; a >= 0; a--) {
			const at = arrive(a, i);
			if (t >= at) return t < at + 0.3 ? { state: 'active', fill: ramp(t, at, at + 0.3) } : { state: 'fail', fill: 1 };
		}
		return { state: 'idle', fill: 0 };
	}

	function frame(t: number) {
		const cells = MACHINES.map((m) => STEPS.map((_, c) => (mode === 'update' ? updateCell(m.i, c, t) : attackCell(m.i, c, t))));
		const log = feed(t);

		if (mode === 'update') {
			const offer = 'offer 1.8.0 · signed';
			const a = short(face(HUB, SRC, HUB_R), face(SRC, HUB, NODE_R), half(offer));
			const b = short(a, face(HUB, SRC, HUB_R), half(offer) - 24);
			return {
				cells,
				log,
				packet: { text: offer, at: along(a, b, ease(ramp(t, 0.5, 1.9))), on: pulse(t, 0.45, 2.0, 0.12), bad: false },
				srcGlow: pulse(t, 0.2, 2.0, 0.2),
				hubGlow: pulse(t, 1.7, 4.2, 0.3),
				breach: 0,
				orbs: MACHINES.map((m) => {
					const a0 = 2.1 + m.i * 0.12;
					return { at: along(face(HUB, m, HUB_R), face(m, HUB, M_R), ease(ramp(t, a0, a0 + 0.8))), on: pulse(t, a0, a0 + 0.85, 0.08), bad: false };
				}),
				machines: MACHINES.map((m) => {
					const swapped = t >= start(m.i) + U.swap;
					const failed = m.i === FAILS && t >= finish(m.i);
					const committed = m.i !== FAILS && t >= finish(m.i);
					return {
						version: failed ? '1.7.2' : swapped ? '1.8.0' : '1.7.2',
						tone: failed ? WARN : committed ? ACCENT : swapped ? WARN : DIM,
						glow: failed ? pulse(t, finish(m.i), finish(m.i) + 1.4, 0.15) : committed ? pulse(t, finish(m.i), finish(m.i) + 1.2, 0.15) : 0,
						tint: failed ? WARN : ACCENT,
						live: pulse(t, 2.1 + m.i * 0.12, finish(m.i) + 0.3, 0.2)
					};
				}),
				stage: [pulse(t, 0.2, 2.0, 0.2), pulse(t, 1.8, 3.4, 0.2), ramp(t, 3.2, 3.6)],
				refusedRail: MACHINES.map(() => 0),
				dash: (t * 22) % 14,
				spin: t * 9
			};
		}

		const ai = t >= ATTEMPTS[1].at ? 1 : 0;
		const attempt = ATTEMPTS[ai];
		const take = 'takeover';
		const ta = short(face(HUB, SRC, HUB_R), face(SRC, HUB, NODE_R), half(take));
		const tb = short(ta, face(HUB, SRC, HUB_R), half(take) - 24);
		const breach = ramp(t, 1.4, 1.8);
		const offerText = `offer ${attempt.offer}`;
		// Above the server, clear of every rail: the offer is what it serves.
		const holdAt: Pt = { x: HUB.x, y: HUB.y - HUB_R - 46 };
		const inAttempt = (a: number) => pulse(t, ATTEMPTS[a].at - 0.1, ATTEMPTS[a].at + 2.6, 0.2);
		return {
			cells,
			log,
			packet:
				t < 2
					? { text: take, at: along(ta, tb, ease(ramp(t, 0.4, 1.4))), on: pulse(t, 0.35, 1.5, 0.1), bad: true }
					: { text: offerText, at: holdAt, on: inAttempt(ai), bad: true },
			srcGlow: pulse(t, 0.2, 1.6, 0.2),
			hubGlow: breach,
			breach,
			orbs: MACHINES.map((m) => {
				const a0 = attempt.at + 0.2 + m.i * 0.16;
				const end = face(m, HUB, M_R);
				return { at: along(face(HUB, m, HUB_R), end, ease(ramp(t, a0, a0 + 0.5))), on: pulse(t, a0, a0 + 0.55, 0.06), bad: true };
			}),
			machines: MACHINES.map((m) => {
				const hit = Math.max(...ATTEMPTS.map((_, a) => pulse(t, arrive(a, m.i), arrive(a, m.i) + 1.2, 0.1)));
				const calm = ramp(t, 10, 10.6);
				return { version: '1.8.0', tone: ACCENT, glow: Math.max(hit, calm * pulse(t, 10 + m.i * 0.12, RUN, 0.3)), tint: hit > 0.05 ? DANGER : ACCENT, live: 0 };
			}),
			stage: [pulse(t, 0.2, 2.1, 0.2), Math.max(inAttempt(0), inAttempt(1)) * 0.9, ramp(t, 3.0, 3.4)],
			refusedRail: MACHINES.map((m) => Math.max(...ATTEMPTS.map((_, a) => pulse(t, arrive(a, m.i), arrive(a, m.i) + 1.1, 0.1)))),
			dash: (t * 22) % 14,
			spin: t * 9
		};
	}

	function feed(t: number) {
		const landed = EVENTS.filter((e) => e.t <= t);
		const newest = landed.at(-1)!;
		return { shift: ease(ramp(t, newest.t, newest.t + 0.3)), rows: landed.slice(-6).reverse().map((e) => e.row) };
	}

	const s = $derived(frame(T));

	const STAGES = $derived(
		mode === 'update'
			? [
					{ n: '01', word: 'SIGN', x: SRC.x },
					{ n: '02', word: 'SERVE', x: HUB.x },
					{ n: '03', word: 'PROVE', x: 1110 }
				]
			: [
					{ n: '01', word: 'BREACH', x: SRC.x },
					{ n: '02', word: 'SERVE', x: HUB.x },
					{ n: '03', word: 'REFUSE', x: 1110 }
				]
	);
	/** Which stages are the attacker's, and so red. */
	const hostile = (i: number) => mode === 'attack' && i < 2;
</script>

{#snippet rail(a: Pt, b: Pt, live: number, base: number, color: string)}
	<Edge from={a} to={b} curve="line" sharp color={rgba(color, base + live * 0.3)} width={2} />
	<Edge from={a} to={b} curve="line" sharp style="energy" color={color} width={1} opacity={base + 0.08 + live * 0.6} dashOffset={live > 0.01 ? s.dash : 0} />
{/snippet}

<FigureStage
	wordmark="ota"
	tagline="OVER-THE-AIR UPDATES FOR GO PROGRAMS"
	badge={mode === 'update' ? 'SIGNED IN CI · PROVEN ON THE MACHINE' : 'THE SERVER HOLDS NO SIGNING KEY'}
	label={mode === 'update'
		? 'An ota rollout: CI signs the 1.8.0 offer, the update server serves it to five machines, and each verifies, downloads, swaps and passes a health gate before committing. web-04 fails its health gate and rolls back to 1.7.2. The log lists each result.'
		: 'A compromised ota server serves a forged 1.9.0 offer and then replays a signed 1.7.2 one. Every machine refuses both at verification, downloads nothing and stays on 1.8.0. The log lists each refusal with its reason.'}
	log={{
		src: 'ota · update',
		cols: ['TIME', 'RESULT', 'MACHINE', 'VERSION', 'REASON'],
		template: '136px 120px 100px 170px 1fr',
		top: 552,
		strong: [0, 1],
		...s.log
	}}
>
	<svg class="rails" viewBox="0 0 {W} {H}" aria-hidden="true">
		<defs>
			<radialGradient id="hub-glow-{uid}">
				<stop offset="0" stop-color={rgba(s.breach > 0 ? DANGER : ACCENT, 0.2 * s.hubGlow + 0.05)} />
				<stop offset="1" stop-color={rgba(ACCENT, 0)} />
			</radialGradient>
		</defs>
		{@render rail(face(SRC, HUB, NODE_R), face(HUB, SRC, HUB_R), s.srcGlow, 0.16, mode === 'attack' ? DANGER : ACCENT)}
		{#each MACHINES as m (m.name)}
			{@const refused = s.refusedRail[m.i]}
			{@render rail(face(HUB, m, HUB_R), face(m, HUB, M_R), Math.max(s.machines[m.i].live, s.orbs[m.i].on * 0.6), 0.14, ACCENT)}
			{#if refused > 0.01}
				<Edge from={face(HUB, m, HUB_R)} to={face(m, HUB, M_R)} curve="line" sharp style="blocked" color={DANGER} width={2.4} opacity={refused} />
			{/if}
		{/each}

		<circle cx={HUB.x} cy={HUB.y} r={HUB_R * 1.9} fill="url(#hub-glow-{uid})" />
		<path d={octPath(HUB, HUB_R)} fill={rgba('#0b1514', 0.92)} stroke={rgba(s.breach > 0 ? DANGER : ACCENT, 0.55 + s.hubGlow * 0.4)} stroke-width="2" />
		<path d={octPath(HUB, HUB_R - 10)} fill="none" stroke={rgba(s.breach > 0 ? DANGER : ACCENT, 0.16)} stroke-width="1" />
		<circle cx={HUB.x} cy={HUB.y} r={HUB_R - 20} fill="none" stroke={rgba(s.breach > 0 ? DANGER : ACCENT, 0.22 + s.hubGlow * 0.3)} stroke-width="1.2" stroke-dasharray="2 9" transform="rotate({s.spin} {HUB.x} {HUB.y})" />

		{#each s.orbs as o, i (i)}
			{#if o.on > 0.01}
				<rect x={o.at.x - 5} y={o.at.y - 5} width="10" height="10" fill={o.bad ? DANGER : ACCENT} opacity={o.on} transform="rotate(45 {o.at.x} {o.at.y})" style="filter:drop-shadow(0 0 8px {rgba(o.bad ? DANGER : ACCENT, 0.8)})" />
			{/if}
		{/each}

		<!-- The proof matrix: one row per machine, one cell per step. -->
		{#each MACHINES as m (m.name)}
			{#each STEPS as _, c (c)}
				{@const cell = s.cells[m.i][c]}
				{@const x = cellX(c)}
				{@const y = m.y - 11}
				{@const tone = cell.state === 'fail' ? DANGER : cell.state === 'back' ? WARN : ACCENT}
				<rect {x} {y} width={CELL_W} height="22" fill="none" stroke={rgba(cell.state === 'idle' ? ACCENT : tone, cell.state === 'idle' ? 0.12 : 0.55)} stroke-width="1" />
				{#if cell.fill > 0}
					<rect x={x + 2} y={y + 2} width={(CELL_W - 4) * cell.fill} height="18" fill={rgba(tone, cell.state === 'active' ? 0.35 : 0.22)} />
				{/if}
				{#if cell.state === 'done' || cell.state === 'fail' || cell.state === 'back'}
					<text x={x + CELL_W / 2} y={y + 15.5} text-anchor="middle" class="mark" fill={rgba(tone, 0.95)}>
						{cell.state === 'done' ? '✓' : cell.state === 'fail' ? '✕' : '↩ 1.7.2'}
					</text>
				{/if}
			{/each}
		{/each}
	</svg>

	{#each STEPS as step, c (step)}
		<div class="heading" style="left:{cellX(c) + CELL_W / 2}px; top:{MACHINES[0].y - 46}px;">{step}</div>
	{/each}
	<div class="heading" style="left:{MX + 60}px; top:{MACHINES[0].y - 46}px;">FLEET</div>

	<FigureNode x={SRC.x} y={SRC.y} r={NODE_R} icon={mode === 'update' ? 'code' : 'zap'} glow={s.srcGlow} tint={mode === 'attack' ? DANGER : ACCENT} />
	<div class="caption below" style="left:{SRC.x}px; top:{SRC.y + NODE_R + 14}px;">{mode === 'update' ? 'CI · cosign' : 'attacker'}</div>

	<div class="hub-text" style="left:{HUB.x}px; top:{HUB.y}px;">
		<div class="hub-word" style="font-size:36px; color:{s.breach > 0.5 ? DANGER : ACCENT}">ota</div>
		<div class="hub-sub">{s.breach > 0.5 ? 'COMPROMISED' : 'SERVER'}</div>
	</div>
	<div class="module" style="left:{HUB.x}px; top:{HUB.y + HUB_R + 26}px; --glow:{mode === 'attack' ? s.breach : 0}; --tint:{mode === 'attack' ? DANGER : ACCENT};">
		<span class="module-dot"></span>NO SIGNING KEY
	</div>

	{#each MACHINES as m (m.name)}
		{@const st = s.machines[m.i]}
		<FigureNode x={m.x} y={m.y} r={M_R} glyph=">_" glow={st.glow} tint={st.tint} />
		<div class="caption right" style="left:{m.x + M_R + 16}px; top:{m.y}px;">{m.name}</div>
		<div class="caption right version" style="left:{m.x + M_R + 96}px; top:{m.y}px; color:{rgba(st.tone, st.tone === DIM ? 1 : 0.9)};">v{st.version}</div>
	{/each}

	<div class="packet" class:refused={s.packet.bad} style="left:{s.packet.at.x}px; top:{s.packet.at.y}px; opacity:{s.packet.on};">
		<span class="tick-mark">◆</span>{s.packet.text}
	</div>

	{#each STAGES as st, i (st.word)}
		{@const on = s.stage[i]}
		{@const tint = hostile(i) ? DANGER : ACCENT}
		<div class="stage-label" style="left:{st.x}px; top:462px;">
			<div class="stage-n" style="color:{on > 0.05 ? rgba(tint, 0.5 + on * 0.5) : DIM}">{st.n}</div>
			<div class="stage-w" style="color:{on > 0.05 ? rgba(tint, 0.35 + on * 0.65) : rgba(ACCENT, 0.22)}; text-shadow:0 0 {(on * 18).toFixed(0)}px {rgba(tint, on * 0.45)};">{st.word}</div>
		</div>
	{/each}
</FigureStage>

<style>
	.mark {
		font-family: var(--mono);
		font-size: 13px;
	}
	.version {
		font-size: 15px;
	}
</style>
