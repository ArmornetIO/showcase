<script lang="ts" module>
	/** One pass of the loop, in ms: what the recorder films. */
	export const AXA_REQUEST_MS = 20000;
</script>

<script lang="ts">
	/**
	 * The broker figure zoomed in on one request: every layer it crosses, in the
	 * order the code runs them. The authn chain names the caller, the front door
	 * finds the route's declared rule, then access.Pipeline's evaluators run
	 * cheapest first and stop at the first refusal, so OpenFGA, the one network
	 * call, is asked last. Each pass is a different request stopped at a
	 * different layer, and the record it leaves names what ran and what did not.
	 *
	 * Like AxaBroker, a pure function of one looping clock.
	 */
	import Edge from '$lib/primitives/canvas/Edge.svelte';
	import Chip from '$lib/primitives/status/Chip.svelte';
	import FigureStage from './FigureStage.svelte';
	import FigureNode from './FigureNode.svelte';
	import { ACCENT, DANGER, DIM, TXT, ease, face, along, pulse, ramp, rgba, type Pt } from './kit.js';
	import type { IconName } from '$lib/icons/Icon.svelte';
	import { onMount } from 'svelte';

	const ROW_Y = 372;
	const NODE_R = 34;
	type Gate = Pt & { n: string; word: string; pkg: string; icon: IconName; predicate?: string };
	const GATES: Gate[] = [
		{ n: '01', word: 'AUTHN', pkg: 'authn chain', icon: 'fingerprint', x: 210, y: ROW_Y },
		{ n: '02', word: 'POLICY', pkg: 'ginauthz', icon: 'file-text', x: 400, y: ROW_Y },
		{ n: '03', word: 'IDENTITY', pkg: 'scope ceiling', icon: 'key', x: 590, y: ROW_Y, predicate: 'identity' },
		{ n: '04', word: 'CONSENT', pkg: 'terms', icon: 'clipboard-check', x: 780, y: ROW_Y, predicate: 'consent' },
		{ n: '05', word: 'COMMERCIAL', pkg: 'tier · quota', icon: 'credit-card', x: 970, y: ROW_Y, predicate: 'commercial' },
		{ n: '06', word: 'RELATIONSHIP', pkg: 'OpenFGA check', icon: 'network', x: 1160, y: ROW_Y, predicate: 'relationship' }
	];
	const ENTRY: Pt = { x: 96, y: ROW_Y };
	const HANDLER: Pt = { x: 1410, y: ROW_Y };
	const POINTS: Pt[] = [ENTRY, ...GATES, HANDLER];

	/**
	 * `stop` is the gate that refuses (-1: none). `said` is each gate's line when
	 * it passes; `no` is the refusing gate's. The reasons and response texts are
	 * the wire codes access and ginauthz really send.
	 */
	type Req = {
		method: string;
		path: string;
		pattern: string;
		caller: string;
		via: string;
		rule: string;
		resource: string;
		said: string[];
		stop: number;
		no?: string;
		reason: string;
		status: string;
		error?: string;
	};
	const REQS: Req[] = [
		{
			method: 'PATCH', path: '/api/vendors/v1', pattern: '/api/vendors/:id',
			caller: 'user:dana', via: 'session · acme OIDC',
			rule: 'vendor:v1 editor · scope vendors:write · consent · tier pro', resource: 'vendor:v1',
			said: ['user:dana', 'rule declared', 'session: no ceiling', 'terms v7 accepted', 'acme is on pro', 'dana editor vendor:v1'],
			stop: -1, reason: 'ok', status: '200 OK'
		},
		{
			method: 'PATCH', path: '/api/vendors/v1', pattern: '/api/vendors/:id',
			caller: 'user:dana', via: 'personal access token [vendors:read]',
			rule: 'vendor:v1 editor · scope vendors:write · consent · tier pro', resource: 'vendor:v1',
			said: ['user:dana', 'rule declared'],
			stop: 2, no: 'key holds vendors:read', reason: 'insufficient_credential_scope', status: '403', error: 'insufficient token scope'
		},
		{
			method: 'PATCH', path: '/api/vendors/v1', pattern: '/api/vendors/:id',
			caller: 'user:raj', via: 'session · globex SAML',
			rule: 'vendor:v1 editor · scope vendors:write · consent · tier pro', resource: 'vendor:v1',
			said: ['user:raj', 'rule declared', 'session: no ceiling', 'terms v7 accepted', 'globex is on pro'],
			stop: 5, no: 'raj not editor of v1', reason: 'relation_absent', status: '403', error: 'forbidden'
		},
		{
			method: 'DELETE', path: '/api/vendors/v1', pattern: '/api/vendors/:id',
			caller: 'user:dana', via: 'session · acme OIDC',
			rule: 'none declared for DELETE', resource: 'vendor:v1',
			said: ['user:dana'],
			stop: 1, no: 'no rule: deny', reason: 'no_policy_for_route', status: '403', error: 'no policy for route'
		}
	];

	const SLOT = AXA_REQUEST_MS / 1000 / REQS.length;
	/** When the request reaches gate k, as a fraction of its slot. */
	const AT = (k: number) => 0.08 + k * 0.085;
	const THINK = 0.035;
	const AT_HANDLER = AT(GATES.length) + 0.02;

	// Seconds. Starts a full loop in, so frame one is mid-story like any other.
	let T = $state(AXA_REQUEST_MS / 1000);
	onMount(() => {
		const t0 = performance.now();
		let raf = 0;
		const tick = (now: number) => {
			T = AXA_REQUEST_MS / 1000 + (now - t0) / 1000;
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	type GateState = 'idle' | 'pass' | 'fail' | 'skip';

	function frame(t: number) {
		const n = Math.floor(t / SLOT);
		const rq = REQS[n % REQS.length];
		const u = t / SLOT - n;
		const last = rq.stop < 0 ? GATES.length : rq.stop;
		const settled = (rq.stop < 0 ? AT_HANDLER : AT(rq.stop)) + THINK;
		const done = u >= settled;

		const gates = GATES.map((_, k): { state: GateState; glow: number } => {
			if (k > last) return { state: done ? 'skip' : 'idle', glow: 0 };
			const decided = u >= AT(k) + THINK;
			const state: GateState = !decided ? 'idle' : k === rq.stop ? 'fail' : 'pass';
			const think = pulse(u, AT(k) - 0.015, AT(k) + THINK + 0.04, 0.02);
			return { state, glow: Math.max(think, state === 'pass' ? 0.3 : state === 'fail' ? 0.9 : 0) };
		});

		// The orb rides a rail between two faces, and is inside a gate while it decides.
		let orb: { at: Pt; on: number } = { at: ENTRY, on: 0 };
		const segs = rq.stop < 0 ? POINTS.length - 1 : rq.stop + 1;
		for (let i = 0; i < segs; i++) {
			const a = POINTS[i];
			const b = POINTS[i + 1];
			const t0 = i === 0 ? 0.02 : AT(i - 1) + THINK;
			const t1 = i === POINTS.length - 2 ? AT_HANDLER : AT(i);
			if (u >= t0 && u <= t1) {
				const from = i === 0 ? a : face(a, b, NODE_R);
				orb = { at: along(from, face(b, a, NODE_R + 8), ease(ramp(u, t0, t1))), on: 1 };
			}
		}
		const failAt = rq.stop >= 0 ? face(GATES[rq.stop], POINTS[rq.stop], NODE_R + 8) : undefined;
		const refused = failAt && u > AT(rq.stop);
		if (refused) {
			const red = ramp(u, AT(rq.stop), AT(rq.stop) + 0.02);
			orb = { at: { x: failAt.x + Math.sin(u * 180) * 4 * pulse(u, AT(rq.stop) + 0.02, AT(rq.stop) + 0.14, 0.03), y: failAt.y }, on: 1 - ramp(u, 0.93, 0.97) };
			return { rq, u, gates, orb, red, done, fade: fadeOf(u), live: liveSeg(u, rq), handlerGlow: 0 };
		}
		return { rq, u, gates, orb, red: 0, done, fade: fadeOf(u), live: liveSeg(u, rq), handlerGlow: rq.stop < 0 ? pulse(u, AT_HANDLER - 0.02, 0.97, 0.04) : 0 };
	}
	/** Each request's text fades in and out at the slot's edges, so a swap never pops. */
	const fadeOf = (u: number) => Math.min(ramp(u, 0, 0.03), 1 - ramp(u, 0.96, 1));
	/** Which rail the orb is on: it marches, the rest hold still. */
	const liveSeg = (u: number, rq: Req) => {
		for (let i = 0; i < POINTS.length - 1; i++) {
			const t0 = i === 0 ? 0.02 : AT(i - 1) + THINK;
			const t1 = i === POINTS.length - 2 ? AT_HANDLER : AT(i);
			if (u >= t0 && u <= t1 && (rq.stop < 0 || i <= rq.stop)) return i;
		}
		return -1;
	};

	const s = $derived(frame(T));
	const dash = $derived((T * 22) % 14);

	/** The record's predicate rows: only access's evaluators write one, and only
	 *  the ones that ran. Authn and the route lookup are not predicates. */
	const predicates = $derived(
		GATES.flatMap((g, k) => (g.predicate && (s.gates[k].state === 'pass' || s.gates[k].state === 'fail') ? [{ name: g.predicate, ok: s.gates[k].state === 'pass', reason: s.gates[k].state === 'pass' ? 'ok' : s.rq.reason }] : []))
	);
	const skipped = $derived(GATES.filter((g, k) => g.predicate && s.gates[k].state === 'skip').map((g) => g.predicate));

	const gateText = (k: number) => {
		const st = s.gates[k].state;
		if (st === 'fail') return s.rq.no ?? '';
		if (st === 'skip') return 'not run';
		if (st === 'pass') return s.rq.said[k] ?? '';
		return '';
	};
	const gateTint = (k: number) => (s.gates[k].state === 'fail' ? DANGER : ACCENT);
	const allowed = $derived(s.rq.stop < 0);
</script>

{#snippet rail(a: Pt, b: Pt, live: boolean, shut: number)}
	<Edge from={a} to={b} curve="line" sharp color={rgba(ACCENT, 0.16 * (1 - shut * 0.8))} width={2} />
	<Edge from={a} to={b} curve="line" sharp style="energy" color={ACCENT} width={1} opacity={(live ? 0.8 : 0.24) * (1 - shut)} dashOffset={live ? dash : 0} />
	{#if shut > 0.01}
		<Edge from={a} to={b} curve="line" sharp style="blocked" color={DANGER} width={2.4} opacity={shut * 0.7} />
	{/if}
{/snippet}

<FigureStage
	wordmark="AxA"
	tagline="ONE REQUEST, EVERY LAYER"
	badge="ENFORCEMENT"
	label="One request through AxA, layer by layer: the authn chain names the caller, the route's declared rule is looked up, then the credential's scope ceiling, terms consent, the plan's tier and quota, and last an OpenFGA relationship check. The first layer that refuses ends it with a coded 403, the layers after it are recorded as not run, and the handler only runs if every layer permits. Four requests loop: one allowed, one stopped by its key's scope, one by OpenFGA because the caller has no relation to that vendor, and one because the route declares no rule."
>
	<div class="ticket" style="opacity:{s.fade}">
		<span class="k">REQUEST</span><span class="v"><b>{s.rq.method}</b> {s.rq.path}</span>
		<span class="k">CALLER</span><span class="v"><b>{s.rq.caller}</b> <i>· {s.rq.via}</i></span>
		<span class="k">RULE</span><span class="v" class:bad={s.rq.stop === 1}>{s.rq.rule}</span>
	</div>

	<svg class="rails" viewBox="0 0 1600 840" aria-hidden="true">
		{#each POINTS.slice(0, -1) as a, i (i)}
			{@const b = POINTS[i + 1]}
			{@const shut = s.rq.stop >= 0 && i > s.rq.stop ? s.red * s.fade : 0}
			{@render rail(i === 0 ? a : face(a, b, NODE_R), face(b, a, NODE_R), s.live === i, shut)}
		{/each}
		<rect x={s.orb.at.x - 6} y={s.orb.at.y - 6} width="12" height="12" fill={s.red ? DANGER : ACCENT} opacity={s.orb.on} transform="rotate(45 {s.orb.at.x} {s.orb.at.y})" style="filter:drop-shadow(0 0 8px {rgba(s.red ? DANGER : ACCENT, 0.8)})" />
	</svg>

	{#each GATES as g, k (g.word)}
		{@const st = s.gates[k].state}
		{@const tint = gateTint(k)}
		<div class="gate-label" style="left:{g.x}px; top:{ROW_Y - NODE_R - 58}px;">
			<div class="gate-n" style="color:{st === 'idle' || st === 'skip' ? DIM : rgba(tint, 0.8)}">{g.n}</div>
			<div class="gate-w" style="color:{st === 'skip' ? DIM : st === 'idle' ? rgba(ACCENT, 0.4) : rgba(tint, 0.95)}; text-shadow:0 0 {(s.gates[k].glow * 16).toFixed(0)}px {rgba(tint, s.gates[k].glow * 0.5)};">{g.word}</div>
		</div>
		<FigureNode x={g.x} y={g.y} r={NODE_R} icon={g.icon} glow={st === 'skip' ? 0 : s.gates[k].glow} {tint} />
		<div class="caption below" style="left:{g.x}px; top:{ROW_Y + NODE_R + 14}px; color:#3e605a;">{g.pkg}</div>
		<div class="gate-said" style="left:{g.x}px; top:{ROW_Y + NODE_R + 38}px; opacity:{s.fade}; color:{st === 'fail' ? DANGER : st === 'skip' ? DIM : TXT};">
			{st === 'pass' ? '✓ ' : st === 'fail' ? '✕ ' : ''}{gateText(k)}
		</div>
	{/each}
	<FigureNode x={HANDLER.x} y={HANDLER.y} r={NODE_R} icon="code" glow={s.handlerGlow} />
	<div class="caption right" style="left:{HANDLER.x + NODE_R + 16}px; top:{HANDLER.y}px;">your handler</div>
	<div class="gate-said" style="left:{HANDLER.x}px; top:{ROW_Y + NODE_R + 38}px; opacity:{s.fade * (s.done ? 1 : 0)}; color:{allowed ? TXT : DIM};">
		{allowed ? '✓ runs' : 'never runs'}
	</div>

	<div class="panel record" style="opacity:{s.fade}">
		<div class="panel-head"><span>DECISION RECORD</span><span class="src">one per request · access.Pipeline</span></div>
		<div class="kv">
			<span class="k">subject</span><span>{s.rq.caller}</span>
			<span class="k">action</span><span>{s.rq.method} {s.rq.pattern}</span>
			<span class="k">resource</span><span>{s.rq.resource}</span>
		</div>
		<div class="preds">
			{#each predicates as p (p.name)}
				<div class="pred">
					<span class="pname">{p.name}</span>
					<Chip look="filled" color={p.ok ? 'success' : 'error'}>{p.ok ? 'PERMIT' : 'REFUSE'}</Chip>
					<span class:bad={!p.ok}>{p.reason}</span>
				</div>
			{/each}
			{#if skipped.length && s.done}
				<div class="pred absent">{skipped.join(' · ')}: absent, not passed</div>
			{/if}
		</div>
		{#if s.done}
			<div class="settle">reason <b class:bad={!allowed}>{s.rq.reason}</b></div>
		{/if}
	</div>

	<div class="panel response" style="opacity:{s.fade}">
		<div class="panel-head"><span>RESPONSE</span><span class="src">ginauthz</span></div>
		{#if s.done}
			<div class="status" style="color:{allowed ? ACCENT : DANGER}; opacity:{ramp(s.u, (allowed ? AT_HANDLER : AT(s.rq.stop)) + THINK, (allowed ? AT_HANDLER : AT(s.rq.stop)) + THINK + 0.04)}">{s.rq.status}</div>
			{#if s.rq.error}
				<div class="body">{`{"error":"${s.rq.error}",`}<br />{` "code":"${s.rq.reason}"}`}</div>
			{:else}
				<div class="body">the handler's own response</div>
			{/if}
		{:else}
			<div class="status pending">…</div>
		{/if}
	</div>
</FigureStage>

<style>
	.ticket {
		position: absolute;
		left: 230px;
		top: 146px;
		display: grid;
		grid-template-columns: 110px auto;
		row-gap: 8px;
		font-family: var(--mono);
		font-size: 17px;
		color: #8fb3ac;
		white-space: nowrap;
	}
	.ticket .k {
		font-size: 12px;
		letter-spacing: 0.3em;
		color: #3e605a;
		align-self: center;
	}
	.ticket b {
		color: #d8fff7;
		font-weight: 500;
	}
	.ticket i {
		font-style: normal;
		color: #5f8a83;
	}
	.bad {
		color: #ff6b4a !important;
	}
	.gate-label {
		position: absolute;
		transform: translateX(-50%);
		text-align: center;
	}
	.gate-n {
		font-family: var(--mono);
		font-size: 13px;
		letter-spacing: 0.24em;
		margin-bottom: 6px;
	}
	.gate-w {
		font-family: var(--sans-brand);
		font-size: 17px;
		font-weight: 600;
		letter-spacing: 0.14em;
		white-space: nowrap;
	}
	.gate-said {
		position: absolute;
		transform: translateX(-50%);
		font-family: var(--mono);
		font-size: 14px;
		white-space: nowrap;
	}
	.panel {
		position: absolute;
		top: 528px;
		font-family: var(--mono);
		color: #8fb3ac;
	}
	.record {
		left: 230px;
		width: 640px;
	}
	.response {
		left: 940px;
		width: 430px;
	}
	.panel-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		padding-bottom: 10px;
		margin-bottom: 12px;
		border-bottom: 1px solid rgba(94, 234, 212, 0.12);
		font-family: var(--sans-brand);
		font-size: 14px;
		font-weight: 500;
		letter-spacing: 0.3em;
		color: #3e605a;
	}
	.panel-head .src {
		font-family: var(--mono);
		font-size: 13px;
		letter-spacing: 0.1em;
		color: #23413c;
	}
	.kv {
		display: grid;
		grid-template-columns: 110px auto;
		row-gap: 4px;
		font-size: 15px;
	}
	.kv .k,
	.pname {
		color: #4d7770;
	}
	.preds {
		margin-top: 12px;
		min-height: 128px;
	}
	.pred {
		display: grid;
		grid-template-columns: 150px 96px auto;
		column-gap: 14px;
		align-items: center;
		height: 30px;
		font-size: 15px;
	}
	.pred.absent {
		display: block;
		color: #3e605a;
		font-size: 14px;
	}
	.settle {
		font-size: 15px;
		color: #4d7770;
	}
	.settle b {
		margin-left: 10px;
		color: #d8fff7;
		font-weight: 500;
	}
	.status {
		font-family: var(--sans-brand);
		font-size: 52px;
		font-weight: 700;
		letter-spacing: 0.06em;
		line-height: 1.1;
	}
	.status.pending {
		color: #23413c;
	}
	.body {
		margin-top: 14px;
		font-size: 15px;
		line-height: 1.6;
		color: #5f8a83;
	}
</style>
