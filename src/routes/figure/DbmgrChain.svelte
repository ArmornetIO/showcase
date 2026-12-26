<script lang="ts" module>
	export const DBMGR_GENERATE_MS = 14600;
	export const DBMGR_TAMPER_MS = 11000;
</script>

<script lang="ts">
	/**
	 * dbmgr's README figures: a migration chain, the database it is applied to,
	 * and the scratch database it is replayed into.
	 *
	 * `generate` is the working loop: two pending migrations apply to the live
	 * database, someone adds a column by hand, `drift` replays the chain into
	 * the shadow and finds it, `generate` writes the migration that closes the
	 * gap, and the next `drift` is clean.
	 *
	 * `tamper` is what the ledger refuses: an applied migration edited on disk,
	 * then one deleted. `schema apply` refuses both before touching the
	 * database. The terminal and refusal texts are what dbmgr prints
	 * (reconcile.go entryProblem, cli/erd.go).
	 *
	 * A one-shot timeline, a pure function of `T` clamped to the run, like
	 * OtaFleet: the recorder films it once and holds the last frame.
	 */
	import Edge from '$lib/primitives/canvas/Edge.svelte';
	import FigureStage from './FigureStage.svelte';
	import FigureNode from './FigureNode.svelte';
	import { ACCENT, DANGER, DIM, WARN, ease, face, along, half, octPath, pulse, ramp, rgba, type LogRow, type Pt } from './kit.js';
	import { onMount } from 'svelte';

	let { mode }: { mode: 'generate' | 'tamper' } = $props();

	const uid = $props.id();
	const W = 1600;
	const H = 840;
	const RUN = $derived((mode === 'generate' ? DBMGR_GENERATE_MS : DBMGR_TAMPER_MS) / 1000);

	// ── layout ───────────────────────────────────────────────────────────────
	const CHAIN_X = 84;
	const CHAIN_W = 396;
	const ROW_H = 32;
	const rowY = (i: number) => 176 + i * 42;
	const CHAIN_OUT: Pt = { x: CHAIN_X + CHAIN_W + 14, y: 281 };
	const HUB: Pt = { x: 700, y: 281 };
	const HUB_R = 70;
	const LIVE: Pt = { x: 960, y: 196 };
	const SHADOW: Pt = { x: 960, y: 366 };
	const DB_R = 32;
	const TERM = { x: 1124, y: 150, w: 412, h: 272 };

	const FILES = [
		{ seq: '0001', name: 'create_widgets' },
		{ seq: '0002', name: 'create_orders' },
		{ seq: '0003', name: 'add_order_status' },
		{ seq: '0004', name: 'index_orders_created' },
		{ seq: '0005', name: 'create_invoices' },
		{ seq: '0006', name: 'add_widget_color' }
	];

	// ── generate: when each beat lands ───────────────────────────────────────
	/** A pending migration: chain → dbmgr from `at`, dbmgr → live, landing 1.1s later. */
	const APPLY = [
		{ row: 3, at: 0.5 },
		{ row: 4, at: 1.9 }
	];
	const land = (k: number) => APPLY[k].at + 1.1;
	const HAND = { at: 4.2, land: 4.9 };
	/** Each `drift` replays the chain into the shadow, one migration per step. */
	const REPLAY = [
		{ at: 5.6, rows: 5 },
		{ at: 11.1, rows: 6 }
	];
	const STEP = 0.28;
	const replayEnd = (p: number) => REPLAY[p].at + (REPLAY[p].rows - 1) * STEP + 0.5;
	const GEN = { at: 9.0, land: 9.8 };
	const SYNC = replayEnd(1) + 0.1;

	// ── tamper: two attempts, each refused before the database is touched ──
	const ATTEMPTS = [
		{ row: 2, edit: 0.9, apply: 1.8, refuse: 2.8, mark: '✎ edited', reason: 'checksum mismatch: edited after apply' },
		{ row: 1, edit: 5.6, apply: 6.6, refuse: 7.6, mark: '✕ removed', reason: 'applied, but missing from the chain' }
	];
	const RESTORE = 4.6;

	type Tone = 'cmd' | 'out' | 'ok' | 'warn' | 'bad';
	const TERM_LINES: { t: number; text: string; tone: Tone }[] = $derived(
		mode === 'generate'
			? [
					{ t: 0.2, text: '$ dbmgr schema apply', tone: 'cmd' },
					{ t: 3.1, text: 'apply complete', tone: 'out' },
					{ t: 3.8, text: `$ psql -c 'ALTER TABLE widgets ADD COLUMN color text'`, tone: 'cmd' },
					{ t: 5.3, text: '$ dbmgr drift', tone: 'cmd' },
					{ t: 7.3, text: 'different      widgets', tone: 'warn' },
					{ t: 7.4, text: '                 + color text', tone: 'warn' },
					{ t: 7.6, text: '1 different, 0 live-only, 0 ledger-only', tone: 'warn' },
					{ t: 8.6, text: '$ dbmgr generate --name add_widget_color --write', tone: 'cmd' },
					{ t: 9.8, text: '✓ rollback auto-derived · all statements additive', tone: 'ok' },
					{ t: 10.0, text: 'wrote migrations/0006_add_widget_color.sql', tone: 'out' },
					{ t: 10.8, text: '$ dbmgr drift', tone: 'cmd' },
					{ t: SYNC, text: 'no drift: live schema matches the replayed ledger', tone: 'ok' }
				]
			: [
					{ t: 0.2, text: '$ vim migrations/0003_add_order_status.sql', tone: 'cmd' },
					{ t: 1.8, text: '$ dbmgr schema apply', tone: 'cmd' },
					{ t: 2.8, text: 'checksum mismatch for migration 3 (add_order_status) — migration was edited after apply', tone: 'bad' },
					{ t: 3.9, text: '$ git checkout migrations/0003_add_order_status.sql', tone: 'cmd' },
					{ t: 5.0, text: '$ git rm migrations/0002_create_orders.sql', tone: 'cmd' },
					{ t: 6.6, text: '$ dbmgr schema apply', tone: 'cmd' },
					{ t: 7.6, text: 'applied migration 2 (create_orders) not found in registry — was a migration removed?', tone: 'bad' }
				]
	);

	const stamp = (sec: number) => {
		const ms = 14 * 3600e3 + 2 * 60e3 + 7000 + Math.round(sec * 1000) + 113;
		const p = (v: number, w: number) => String(Math.floor(v)).padStart(w, '0');
		return `${p(ms / 3600e3, 2)}:${p((ms / 60e3) % 60, 2)}:${p((ms / 1e3) % 60, 2)}.${p(ms % 1e3, 3)}`;
	};
	const SUMS = ['3e1a', '9b04', 'c7f2', '51d8', 'b7d2'];
	const old = (i: number): { t: number; row: LogRow } => ({
		t: -10 + i,
		row: {
			key: `old-${i}`,
			cells: [`09:1${2 + i}:0${i}.4${i}1`, `${FILES[i].seq} ${FILES[i].name}`, 'live', `ci@deploy · sha256 ${SUMS[i]}…`],
			verdict: { text: 'APPLIED', color: 'success' }
		}
	});
	const ev = (t: number, key: string, subject: string, db: string, detail: string, verdict: LogRow['verdict'], bad = false) => ({
		t,
		row: { key, cells: [stamp(t), subject, db, detail], verdict, bad }
	});

	const EVENTS = $derived(
		mode === 'generate'
			? [
					...[0, 1, 2].map(old),
					ev(land(0), 'a4', '0004 index_orders_created', 'live', 'kind=index · built CONCURRENTLY', { text: 'APPLIED', color: 'success' }),
					ev(land(1), 'a5', '0005 create_invoices', 'live', `one transaction · sha256 ${SUMS[4]}…`, { text: 'APPLIED', color: 'success' }),
					ev(7.4, 'drift', 'widgets', 'live', '+ color text · not in the chain', { text: 'DRIFT', color: 'warn' }),
					ev(GEN.land + 0.1, 'gen', '0006 add_widget_color', 'migrations/', 'rollback derived · additive', { text: 'GENERATED', color: 'success' }),
					ev(SYNC, 'sync', 'all tables', 'live', 'live schema matches the replayed ledger', { text: 'NO DRIFT', color: 'success' })
				].sort((a, b) => a.t - b.t)
			: [
					...[0, 1, 2, 3, 4].map(old),
					...ATTEMPTS.map((a, i) =>
						ev(a.refuse, `refused-${i}`, `${FILES[a.row].seq} ${FILES[a.row].name}`, 'live', a.reason, { text: 'REFUSED', color: 'error' }, true)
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

	type Row = { mark: string; tone: string; glow: number; shown: number; struck: boolean };

	function replayGlow(i: number, t: number) {
		return Math.max(
			0,
			...REPLAY.filter((p) => i < p.rows).map((p) => pulse(t, p.at + i * STEP, p.at + i * STEP + 0.5, 0.08))
		);
	}

	function generateRow(i: number, t: number): Row {
		const k = APPLY.findIndex((a) => a.row === i);
		if (i === 5) return { mark: 'new · pending', tone: WARN, glow: pulse(t, GEN.land, GEN.land + 1.2, 0.15) + replayGlow(i, t), shown: ramp(t, GEN.land, GEN.land + 0.3), struck: false };
		const applied = k < 0 || t >= land(k);
		const moving = k >= 0 ? pulse(t, APPLY[k].at - 0.1, land(k), 0.1) : 0;
		return {
			mark: applied ? '✓ applied' : 'pending',
			tone: applied ? ACCENT : WARN,
			glow: Math.max(moving, replayGlow(i, t)),
			shown: 1,
			struck: false
		};
	}

	function tamperRow(i: number, t: number): Row {
		const a = ATTEMPTS.find((x) => x.row === i);
		if (i === 5) return { mark: '', tone: DIM, glow: 0, shown: 0, struck: false };
		if (!a || t < a.edit || (i === ATTEMPTS[0].row && t >= RESTORE)) {
			const restored = i === ATTEMPTS[0].row ? pulse(t, RESTORE, RESTORE + 1, 0.15) : 0;
			return { mark: '✓ applied', tone: ACCENT, glow: restored, shown: 1, struck: false };
		}
		const refused = t >= a.refuse;
		const removed = i === ATTEMPTS[1].row;
		return {
			mark: refused ? (removed ? '✕ removed' : '✕ checksum') : a.mark,
			tone: refused ? DANGER : WARN,
			glow: pulse(t, a.edit, a.edit + 0.9, 0.12) + pulse(t, a.refuse, a.refuse + 1.4, 0.12),
			shown: removed ? 1 - 0.55 * ramp(t, a.edit, a.edit + 0.4) : 1,
			struck: removed
		};
	}

	type Packet = { text: string; at: Pt; on: number; tone: string };
	type Orb = { at: Pt; on: number; tone: string };

	/** A pill riding from `a` to `b` over [t0, t1]. On a horizontal rail it is
	 *  inset by its own half-width, so it never overhangs either end; on a rail
	 *  shorter than the pill it holds at the middle. */
	function pill(text: string, a: Pt, b: Pt, t: number, t0: number, t1: number, tone: string): Packet {
		const inset = a.y === b.y ? Math.min(half(text), Math.abs(b.x - a.x) / 2) * Math.sign(b.x - a.x) : 0;
		const from = { x: a.x + inset, y: a.y };
		const to = { x: b.x - inset, y: b.y };
		return { text, at: along(from, to, ease(ramp(t, t0, t1))), on: pulse(t, t0 - 0.05, t1 + 0.15, 0.1), tone };
	}
	const orb = (a: Pt, b: Pt, t: number, t0: number, t1: number, tone: string): Orb => ({
		at: along(face(a, b, a === HUB ? HUB_R : DB_R), face(b, a, b === HUB ? HUB_R : DB_R), ease(ramp(t, t0, t1))),
		on: pulse(t, t0, t1 + 0.05, 0.06),
		tone
	});

	function frame(t: number) {
		const hubIn = face(HUB, CHAIN_OUT, HUB_R);
		const log = feed(t);
		const dash = (t * 22) % 14;
		const spin = t * 9;

		if (mode === 'generate') {
			const packets: Packet[] = [
				...APPLY.map((a) => pill(FILES[a.row].seq, CHAIN_OUT, hubIn, t, a.at, a.at + 0.6, ACCENT)),
				// By hand, straight into live: nothing in the chain knows about it.
				pill('ADD COLUMN color text', { x: LIVE.x, y: 92 }, { x: LIVE.x, y: LIVE.y - DB_R - 24 }, t, HAND.at, HAND.land, WARN),
				// Out of dbmgr and into the chain, landing where its row appears.
				pill('0006_add_widget_color.sql', HUB, { x: CHAIN_X + CHAIN_W / 2, y: rowY(5) }, t, GEN.at, GEN.land, ACCENT)
			];
			const orbs: Orb[] = [
				...APPLY.map((a) => orb(HUB, LIVE, t, a.at + 0.6, a.at + 1.1, ACCENT)),
				...REPLAY.flatMap((p) => Array.from({ length: p.rows }, (_, i) => orb(HUB, SHADOW, t, p.at + i * STEP, p.at + i * STEP + 0.5, ACCENT)))
			];
			const drifted = t >= HAND.land && t < SYNC;
			const compare = [pulse(t, replayEnd(0), replayEnd(0) + 1.4, 0.15), ramp(t, SYNC - 0.1, SYNC + 0.3)];
			return {
				rows: FILES.map((_, i) => generateRow(i, t)),
				packets,
				orbs,
				log,
				dash,
				spin,
				hubGlow: Math.max(
					...APPLY.map((a, k) => pulse(t, a.at + 0.4, land(k), 0.15)),
					...REPLAY.map((p, k) => pulse(t, p.at - 0.2, replayEnd(k), 0.2)),
					pulse(t, GEN.at - 0.3, GEN.land, 0.15)
				),
				hubTone: ACCENT,
				liveGlow: Math.max(...APPLY.map((_, k) => pulse(t, land(k) - 0.1, land(k) + 0.9, 0.12)), pulse(t, HAND.land, HAND.land + 1.2, 0.12), compare[0], compare[1] * 0.6),
				liveTone: drifted ? WARN : ACCENT,
				shadowGlow: Math.max(...REPLAY.map((p, k) => pulse(t, p.at, replayEnd(k) + 0.6, 0.2))),
				compare: { on: Math.max(compare[0], compare[1]), tone: compare[0] > 0.01 ? WARN : ACCENT, text: compare[0] > 0.01 || (drifted && t > replayEnd(0)) ? '≠  widgets + color' : t >= SYNC ? '=  in sync' : '' },
				blocked: 0,
				live: { sub: 'dev', note: '' },
				lockGlow: Math.max(...APPLY.map((a, k) => pulse(t, a.at + 0.5, land(k), 0.1))),
				stage: [pulse(t, 0.2, 3.4, 0.2), pulse(t, 5.2, 8.2, 0.2), ramp(t, 8.6, 9.0)]
			};
		}

		const refusing = Math.max(...ATTEMPTS.map((x) => pulse(t, x.refuse, x.refuse + 1.6, 0.12)));
		return {
			rows: FILES.map((_, i) => tamperRow(i, t)),
			// What `schema apply` reads: the chain as it is on disk now.
			packets: ATTEMPTS.map((x, k) => pill(k === 0 ? '0001–0005' : '0001 · 0003–0005', CHAIN_OUT, hubIn, t, x.apply, x.refuse - 0.2, WARN)),
			orbs: [] as Orb[],
			log,
			dash,
			spin,
			hubGlow: Math.max(refusing, ...ATTEMPTS.map((x) => pulse(t, x.apply + 0.3, x.refuse + 0.2, 0.15))),
			hubTone: refusing > 0.05 ? DANGER : ACCENT,
			liveGlow: ramp(t, 8.6, 9.2) * pulse(t, 8.6, RUN, 0.4),
			liveTone: ACCENT,
			shadowGlow: 0,
			compare: { on: 0, tone: ACCENT, text: '' },
			blocked: refusing,
			live: { sub: 'prod', note: t >= 8.6 ? 'untouched' : '' },
			lockGlow: refusing,
			stage: [Math.max(pulse(t, 0.2, 1.8, 0.2), pulse(t, 5.0, 6.6, 0.2)), Math.max(pulse(t, 1.8, 3.0, 0.2), pulse(t, 6.6, 7.8, 0.2)), ramp(t, 2.8, 3.2)]
		};
	}

	function feed(t: number) {
		const landed = EVENTS.filter((e) => e.t <= t);
		const newest = landed.at(-1)!;
		return { shift: ease(ramp(t, newest.t, newest.t + 0.3)), rows: landed.slice(-6).reverse().map((e) => e.row) };
	}

	/** The terminal, newest line last; a command types itself out. */
	function term(t: number) {
		return TERM_LINES.filter((l) => l.t <= t).map((l, i) => {
			const typed = l.tone === 'cmd' ? Math.ceil(l.text.length * ramp(t, l.t, l.t + 0.5)) : l.text.length;
			return { key: i, text: l.text.slice(0, typed), tone: l.tone, caret: l.tone === 'cmd' && typed < l.text.length };
		});
	}

	const s = $derived(frame(T));
	const lines = $derived(term(T));

	const STAGES = $derived(
		mode === 'generate'
			? [
					{ n: '01', word: 'APPLY', x: CHAIN_X + CHAIN_W / 2, tint: ACCENT },
					{ n: '02', word: 'REPLAY', x: (HUB.x + LIVE.x) / 2, tint: WARN },
					{ n: '03', word: 'GENERATE', x: TERM.x + TERM.w / 2, tint: ACCENT }
				]
			: [
					{ n: '01', word: 'EDIT', x: CHAIN_X + CHAIN_W / 2, tint: WARN },
					{ n: '02', word: 'RECONCILE', x: HUB.x, tint: ACCENT },
					{ n: '03', word: 'REFUSE', x: TERM.x + TERM.w / 2, tint: DANGER }
				]
	);
	const TONES: Record<Tone, string> = { cmd: '#d8fff7', out: '#5f8a83', ok: ACCENT, warn: WARN, bad: DANGER };
</script>

{#snippet rail(a: Pt, b: Pt, live: number, base: number, color: string)}
	<Edge from={a} to={b} curve="line" sharp color={rgba(color, base + live * 0.3)} width={2} />
	<Edge from={a} to={b} curve="line" sharp style="energy" {color} width={1} opacity={base + 0.08 + live * 0.6} dashOffset={live > 0.01 ? s.dash : 0} />
{/snippet}

<FigureStage
	wordmark="dbmgr"
	tagline="DATABASE MIGRATION GENERATION AND REPORTING"
	badge={mode === 'generate' ? 'THE CHAIN IS THE LEDGER' : 'APPLIED MIGRATIONS ARE CHECKSUMMED'}
	label={mode === 'generate'
		? 'dbmgr applies two pending migrations to a live database. Someone adds a column by hand; dbmgr drift replays the migration chain into a shadow database, finds the extra column, and dbmgr generate writes migration 0006 with its rollback derived. The next drift check is clean. The log lists each result.'
		: 'An applied migration is edited on disk and dbmgr schema apply refuses it with a checksum mismatch. It is restored, then another applied migration is deleted, and apply refuses again because the ledger names a migration the chain no longer has. The live database is never touched. The log lists each refusal.'}
	log={{
		title: 'LEDGER · EVENTS',
		src: 'dbmgr events',
		cols: ['TIME', 'RESULT', 'MIGRATION', 'DATABASE', 'DETAIL'],
		template: '136px 120px 260px 120px 1fr',
		top: 552,
		strong: [0],
		...s.log
	}}
>
	<svg class="rails" viewBox="0 0 {W} {H}" aria-hidden="true">
		<defs>
			<radialGradient id="hub-glow-{uid}">
				<stop offset="0" stop-color={rgba(s.hubTone, 0.2 * s.hubGlow + 0.05)} />
				<stop offset="1" stop-color={rgba(ACCENT, 0)} />
			</radialGradient>
		</defs>

		{@render rail(CHAIN_OUT, face(HUB, CHAIN_OUT, HUB_R), Math.max(...s.packets.map((p) => p.on)), 0.16, ACCENT)}
		{@render rail(face(HUB, LIVE, HUB_R), face(LIVE, HUB, DB_R), s.liveGlow * 0.6, 0.14, ACCENT)}
		{@render rail(face(HUB, SHADOW, HUB_R), face(SHADOW, HUB, DB_R), s.shadowGlow * 0.6, 0.14, ACCENT)}
		{#if mode === 'generate'}
			<Edge from={face(LIVE, SHADOW, DB_R)} to={face(SHADOW, LIVE, DB_R)} curve="line" sharp style="energy" color={s.compare.tone} width={1.4} opacity={0.12 + s.compare.on * 0.8} dashOffset={s.compare.on > 0.01 ? s.dash : 0} />
		{/if}
		{#if s.blocked > 0.01}
			<Edge from={face(HUB, LIVE, HUB_R)} to={face(LIVE, HUB, DB_R)} curve="line" sharp style="blocked" color={DANGER} width={3} opacity={s.blocked} />
		{/if}

		<circle cx={HUB.x} cy={HUB.y} r={HUB_R * 1.9} fill="url(#hub-glow-{uid})" />
		<path d={octPath(HUB, HUB_R)} fill={rgba('#0b1514', 0.92)} stroke={rgba(s.hubTone, 0.55 + s.hubGlow * 0.4)} stroke-width="2" />
		<path d={octPath(HUB, HUB_R - 10)} fill="none" stroke={rgba(s.hubTone, 0.16)} stroke-width="1" />
		<circle cx={HUB.x} cy={HUB.y} r={HUB_R - 20} fill="none" stroke={rgba(s.hubTone, 0.22 + s.hubGlow * 0.3)} stroke-width="1.2" stroke-dasharray="2 9" transform="rotate({s.spin} {HUB.x} {HUB.y})" />

		{#each s.orbs as o, i (i)}
			{#if o.on > 0.01}
				<rect x={o.at.x - 5} y={o.at.y - 5} width="10" height="10" fill={o.tone} opacity={o.on} transform="rotate(45 {o.at.x} {o.at.y})" style="filter:drop-shadow(0 0 8px {rgba(o.tone, 0.8)})" />
			{/if}
		{/each}
	</svg>

	<div class="heading" style="left:{CHAIN_X + CHAIN_W / 2}px; top:{rowY(0) - 48}px;">MIGRATIONS/</div>
	{#each FILES as f, i (f.seq)}
		{@const r = s.rows[i]}
		{#if r.shown > 0.01}
			<div
				class="file"
				class:struck={r.struck}
				style="left:{CHAIN_X}px; top:{rowY(i) - ROW_H / 2}px; width:{CHAIN_W}px; height:{ROW_H}px; opacity:{r.shown};
					border-color:{rgba(r.tone, 0.2 + r.glow * 0.6)}; box-shadow:0 0 {(r.glow * 16).toFixed(0)}px {rgba(r.tone, r.glow * 0.35)};"
			>
				<span class="seq">{f.seq}</span>
				<span class="fname">{f.name}.sql</span>
				<span class="mark" style="color:{rgba(r.tone, 0.95)}">{r.mark}</span>
			</div>
		{/if}
	{/each}

	<div class="hub-text" style="left:{HUB.x}px; top:{HUB.y}px;">
		<div class="hub-word" style="font-size:32px; color:{s.hubTone}">dbmgr</div>
		<div class="hub-sub">LEDGER</div>
	</div>
	<div class="module" style="left:{HUB.x}px; top:{HUB.y + HUB_R + 26}px; --glow:{s.lockGlow}; --tint:{mode === 'tamper' ? DANGER : ACCENT};">
		<span class="module-dot"></span>{mode === 'generate' ? 'ADVISORY LOCK · ONE TX EACH' : 'FAILS CLOSED'}
	</div>

	<FigureNode x={LIVE.x} y={LIVE.y} r={DB_R} icon="layers" glow={s.liveGlow} tint={s.liveTone} />
	<div class="caption right" style="left:{LIVE.x + DB_R + 14}px; top:{LIVE.y - 9}px;">live</div>
	<div class="caption right sub" style="left:{LIVE.x + DB_R + 14}px; top:{LIVE.y + 11}px;">{s.live.note || s.live.sub}</div>
	<FigureNode x={SHADOW.x} y={SHADOW.y} r={DB_R} icon="layers" glow={s.shadowGlow} />
	<div class="caption right" style="left:{SHADOW.x + DB_R + 14}px; top:{SHADOW.y - 9}px;">shadow</div>
	<div class="caption right sub" style="left:{SHADOW.x + DB_R + 14}px; top:{SHADOW.y + 11}px;">scratch</div>
	{#if s.compare.text}
		<div class="caption left compare" style="left:{LIVE.x - 16}px; top:{(LIVE.y + SHADOW.y) / 2}px; color:{rgba(s.compare.tone, 0.95)};">{s.compare.text}</div>
	{/if}

	<div class="term" style="left:{TERM.x}px; top:{TERM.y}px; width:{TERM.w}px; height:{TERM.h}px;">
		<div class="term-body">
			{#each lines as l (l.key)}
				<div class="tl" style="color:{TONES[l.tone]}">{l.text}{#if l.caret}<span class="caret">▍</span>{/if}</div>
			{/each}
		</div>
	</div>

	{#each s.packets as p, i (i)}
		{#if p.on > 0.01}
			<div class="packet" style="left:{p.at.x}px; top:{p.at.y}px; opacity:{p.on}; {p.tone === WARN ? `color:#fff3d6; background:linear-gradient(180deg, ${rgba(WARN, 0.42)}, ${rgba(WARN, 0.2)}), #171208;` : ''}">
				<span class="tick-mark">◆</span>{p.text}
			</div>
		{/if}
	{/each}

	{#each STAGES as st, i (st.word)}
		{@const on = s.stage[i]}
		<div class="stage-label" style="left:{st.x}px; top:462px;">
			<div class="stage-n" style="color:{on > 0.05 ? rgba(st.tint, 0.5 + on * 0.5) : DIM}">{st.n}</div>
			<div class="stage-w" style="color:{on > 0.05 ? rgba(st.tint, 0.35 + on * 0.65) : rgba(ACCENT, 0.22)}; text-shadow:0 0 {(on * 18).toFixed(0)}px {rgba(st.tint, on * 0.45)};">{st.word}</div>
		</div>
	{/each}
</FigureStage>

<style>
	.file {
		position: absolute;
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 0 14px;
		border: 1px solid;
		background: rgba(10, 19, 18, 0.9);
		font-family: var(--mono);
		font-size: 15px;
		white-space: nowrap;
	}
	.seq {
		color: #3e605a;
	}
	.fname {
		flex: 1;
		color: #8fb3ac;
	}
	.struck .fname,
	.struck .seq {
		text-decoration: line-through;
	}
	.mark {
		font-size: 13px;
		letter-spacing: 0.04em;
	}
	.sub {
		font-size: 12px;
		color: #3e605a;
	}
	.compare {
		font-size: 13px;
	}
	.term {
		position: absolute;
		border: 1px solid rgba(94, 234, 212, 0.14);
		background: rgba(8, 15, 14, 0.92);
		padding: 14px 16px;
		box-sizing: border-box;
	}
	.term-body {
		height: 100%;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		overflow: hidden;
	}
	.tl {
		font-family: var(--mono);
		font-size: 13px;
		line-height: 1.55;
		white-space: pre-wrap;
		word-break: break-word;
	}
	.caret {
		color: #5eead4;
	}
</style>
