<script lang="ts" module>
	/** One pass of the loop, in ms: what the recorder films. */
	export const AXA_BROKER_MS = 15600;
</script>

<script lang="ts">
	/**
	 * AxA as what it is: a broker in the middle of a mesh, not a gate in front of
	 * one API. Identity arrives from upstream (each org's own IdP, an agent's own
	 * credential, a vendor's one-time link), AxA turns every one of them into the
	 * same subject, OpenFGA relates that subject to one object, and whichever of
	 * your services asked gets the answer.
	 *
	 * Every element is a pure function of one clock `T`, which loops: frame one
	 * equals the frame one loop later, so the GIF has no seam.
	 */
	import Edge from '$lib/primitives/canvas/Edge.svelte';
	import type { IconName } from '$lib/icons/Icon.svelte';
	import FigureStage from './FigureStage.svelte';
	import FigureNode from './FigureNode.svelte';
	import { ACCENT, DANGER, DIM, ease, face, along, short, half, octPath, pulse, ramp, rgba, type LogRow, type Pt } from './kit.js';
	import { onMount } from 'svelte';

	const uid = $props.id();
	const W = 1600;
	const H = 840;
	const HUB: Pt = { x: 800, y: 330 };
	const HUB_R = 88;
	const NODE_R = 34;
	const IDP_R = 30;

	type Node = Pt & { id: string; label: string; icon?: IconName; glyph?: string };
	const PRINCIPALS: Node[] = [
		{ id: 'people', label: 'people', icon: 'user', x: 236, y: 230 },
		{ id: 'agents', label: 'agents', icon: 'cpu', x: 236, y: 330 },
		{ id: 'outsiders', label: 'outsiders', icon: 'link', x: 236, y: 430 }
	];
	const IDPS: Node[] = [
		{ id: 'acme-oidc', label: 'acme', glyph: 'OIDC', x: 560, y: 150 },
		{ id: 'globex-saml', label: 'globex', glyph: 'SAML', x: 720, y: 150 },
		{ id: 'initech-ldap', label: 'initech', glyph: 'LDAP', x: 880, y: 150 },
		{ id: 'acme-scim', label: 'acme directory', glyph: 'SCIM', x: 1040, y: 150 }
	];
	const SERVICES: Node[] = [
		{ id: 'app', label: 'web app', icon: 'home', x: 1364, y: 230 },
		{ id: 'api', label: 'API', icon: 'code', x: 1364, y: 330 },
		{ id: 'proxy', label: 'proxy', icon: 'lock', x: 1364, y: 430 }
	];
	const byId = (list: Node[], id: string) => list.find((n) => n.id === id)!;

	/**
	 * One request each. `idp` is where its identity came from upstream
	 * (federated through the embedded Dex); `dex` is an agent's own credential,
	 * which Dex issues itself; a magic link has nothing upstream at all. The last
	 * one asks for an object its link was never scoped to.
	 */
	type Tx = { who: string; from: string; idp?: string; dex?: boolean; via: string; relation: string; object: string; to: string; deny?: boolean };
	const TXS: Tx[] = [
		{ who: 'user:dana', from: 'people', idp: 'acme-oidc', via: 'acme · OIDC', relation: 'editor', object: 'assessment:42', to: 'app' },
		{ who: 'agent:scanner', from: 'agents', dex: true, via: 'client credentials', relation: 'reader', object: 'vendor:acme', to: 'api' },
		{ who: 'user:raj', from: 'people', idp: 'globex-saml', via: 'globex · SAML', relation: 'viewer', object: 'report:q3', to: 'app' },
		{ who: 'agent:ci-deploy', from: 'agents', idp: 'acme-oidc', via: 'acme · token exchange', relation: 'writer', object: 'release:2.4', to: 'proxy' },
		{ who: 'user:li', from: 'people', idp: 'initech-ldap', via: 'initech · LDAP', relation: 'owner', object: 'workspace:ops', to: 'api' },
		{ who: 'magic:acme-cfo', from: 'outsiders', via: 'magic link', relation: 'editor', object: 'assessment:43', to: 'app', deny: true }
	];
	const SLOT = AXA_BROKER_MS / 1000 / TXS.length;
	// One request's beats, as fractions of its slot.
	const IN_END = 0.24;
	const UP_END = 0.5;
	const VERDICT = 0.62;
	const OUT_END = 0.86;

	/** A log time for the k-th decision: always later than the one before. The
	 *  GIF's restart is the one place the clock goes back, which beats a log
	 *  whose newest row is older than the row under it. */
	const stamp = (k: number) => {
		const ms = 9 * 3600e3 + 41 * 60e3 + 2118 + k * 1490 + ((k * 397) % 211);
		const p = (v: number, w: number) => String(Math.floor(v)).padStart(w, '0');
		return `${p(ms / 3600e3, 2)}:${p((ms / 60e3) % 60, 2)}:${p((ms / 1e3) % 60, 2)}.${p(ms % 1e3, 3)}`;
	};
	const row = (k: number): LogRow => {
		const tx = TXS[((k % TXS.length) + TXS.length) % TXS.length];
		return {
			key: k,
			cells: [stamp(k), tx.who, tx.via, tx.relation, tx.object],
			verdict: tx.deny ? { text: 'DENY', color: 'error' } : { text: 'ALLOW', color: 'success' },
			bad: tx.deny
		};
	};

	// Seconds. Starts a full loop in, so the log is already full on frame one.
	let T = $state(AXA_BROKER_MS / 1000);
	onMount(() => {
		const t0 = performance.now();
		let raf = 0;
		const tick = (now: number) => {
			T = AXA_BROKER_MS / 1000 + (now - t0) / 1000;
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	function frame(t: number) {
		const n = Math.floor(t / SLOT);
		const tx = TXS[n % TXS.length];
		const u = t / SLOT - n;
		const from = byId(PRINCIPALS, tx.from);
		const to = byId(SERVICES, tx.to);
		const idp = tx.idp ? byId(IDPS, tx.idp) : undefined;
		const allow = !tx.deny;

		// The request in, stopping as its nose meets the hub.
		const inA = short(face(HUB, from, HUB_R), face(from, HUB, NODE_R), half(tx.who));
		const inB = short(inA, face(HUB, from, HUB_R), half(tx.who) - 24);
		const packet = {
			at: along(inA, inB, ease(ramp(u, 0.02, IN_END))),
			on: Math.min(ramp(u, 0.02, 0.06), 1 - ramp(u, IN_END - 0.03, IN_END + 0.02))
		};

		// Upstream: the hub asks the org's IdP, and the answer comes back.
		const upV = ramp(u, IN_END, UP_END);
		const orb = idp
			? {
					at:
						upV < 0.5
							? along(face(HUB, idp, HUB_R), face(idp, HUB, IDP_R), ease(upV * 2))
							: along(face(idp, HUB, IDP_R), face(HUB, idp, HUB_R), ease(upV * 2 - 1)),
					on: pulse(u, IN_END, UP_END, 0.03)
				}
			: undefined;

		// What comes out: a grant that reaches the service, or a refusal that never does.
		const grantText = `${tx.relation} · ${tx.object}`;
		const outA = short(face(to, HUB, NODE_R), face(HUB, to, HUB_R), half(grantText) - 24);
		const outB = short(outA, face(to, HUB, NODE_R), half(grantText) + 8);
		const grant = {
			at: allow ? along(outA, outB, ease(ramp(u, VERDICT, OUT_END))) : along(outA, outB, 0.18 * ease(ramp(u, VERDICT, VERDICT + 0.08))),
			on: allow ? Math.min(ramp(u, VERDICT, VERDICT + 0.04), 1 - ramp(u, OUT_END - 0.03, OUT_END + 0.02)) : pulse(u, VERDICT, 0.97, 0.05),
			shake: allow ? 0 : Math.sin(u * 160) * 4 * pulse(u, VERDICT + 0.06, VERDICT + 0.2, 0.04)
		};

		const landed = u >= VERDICT;
		const head = landed ? n : n - 1;
		return {
			tx,
			from,
			to,
			idp,
			allow,
			packet,
			orb,
			grant,
			grantText,
			log: { shift: landed ? ease(ramp(u, VERDICT, VERDICT + 0.1)) : 1, rows: Array.from({ length: 6 }, (_, i) => row(head - i)) },
			fromGlow: pulse(u, 0, IN_END + 0.04, 0.05),
			idpGlow: idp ? pulse(u, IN_END + 0.08, UP_END + 0.04, 0.06) : 0,
			dexGlow: tx.dex ? pulse(u, IN_END, UP_END + 0.02, 0.06) : 0,
			fgaGlow: pulse(u, UP_END - 0.02, VERDICT + 0.06, 0.05),
			hubGlow: pulse(u, IN_END - 0.04, VERDICT + 0.08, 0.08),
			toGlow: allow ? pulse(u, OUT_END - 0.06, 1, 0.06) : 0,
			refuse: allow ? 0 : pulse(u, VERDICT, 0.98, 0.04),
			stage: [pulse(u, 0, UP_END, 0.05), pulse(u, UP_END - 0.02, VERDICT + 0.04, 0.04), pulse(u, VERDICT, 0.98, 0.05)],
			spin: t * 9,
			dash: (t * 22) % 14
		};
	}
	const s = $derived(frame(T));

	const STAGES = [
		{ n: '01', word: 'AUTHENTICATE', x: 488 },
		{ n: '02', word: 'RELATE', x: HUB.x },
		{ n: '03', word: 'ENFORCE', x: 1112 }
	];
</script>

{#snippet rail(a: Pt, b: Pt, live: number, base: number, shut = 0)}
	<Edge from={a} to={b} curve="line" sharp color={rgba(ACCENT, (base + live * 0.3) * (1 - shut * 0.8))} width={2} />
	<!-- Only a rail in use marches; idle ones hold still, and cost the GIF nothing. -->
	<Edge from={a} to={b} curve="line" sharp style="energy" color={ACCENT} width={1} opacity={(base + 0.08 + live * 0.6) * (1 - shut)} dashOffset={live > 0.01 ? s.dash : 0} />
	{#if shut > 0.01}
		<Edge from={a} to={b} curve="line" sharp style="blocked" color={DANGER} width={2.4} opacity={shut} />
	{/if}
{/snippet}

<FigureStage
	wordmark="AxA"
	tagline="AGENT × ANYTHING AUTHENTICATION"
	badge="IDENTITY BROKER"
	label="AxA brokers identity: people sign in through their own organisation's identity provider, agents with their own credential or a token from their IdP, and outsiders with a single-use link. Each becomes one subject, OpenFGA decides what it may touch, and the service that asked enforces it. A log lists the latest decisions; the last one is denied."
	log={{
		src: 'axa · access',
		cols: ['TIME', 'DECISION', 'PRINCIPAL', 'VIA', 'RELATION', 'OBJECT'],
		template: '136px 84px 190px 250px 110px 1fr',
		top: 552,
		strong: [0, 3],
		...s.log
	}}
>
	<div class="heading" style="left:236px; top:170px;">PRINCIPALS</div>
	<div class="heading" style="left:1364px; top:170px;">YOUR SERVICES</div>
	<div class="heading" style="left:{IDPS[0].x - 74}px; top:{IDPS[0].y}px; transform:translate(-100%, -50%);">UPSTREAM</div>

	<svg class="rails" viewBox="0 0 {W} {H}" aria-hidden="true">
		<defs>
			<radialGradient id="hub-glow-{uid}">
				<stop offset="0" stop-color={rgba(s.refuse ? DANGER : ACCENT, 0.22 * s.hubGlow + 0.06)} />
				<stop offset="1" stop-color={rgba(ACCENT, 0)} />
			</radialGradient>
		</defs>
		{#each PRINCIPALS as p (p.id)}
			{@render rail(face(p, HUB, NODE_R), face(HUB, p, HUB_R), s.from.id === p.id ? s.fromGlow : 0, 0.16)}
		{/each}
		{#each IDPS as d (d.id)}
			{@render rail(face(HUB, d, HUB_R), face(d, HUB, IDP_R), s.idp?.id === d.id ? s.idpGlow : 0, 0.12)}
		{/each}
		{#each SERVICES as v (v.id)}
			{@render rail(face(HUB, v, HUB_R), face(v, HUB, NODE_R), s.to.id === v.id ? s.toGlow : 0, 0.16, s.to.id === v.id ? s.refuse : 0)}
		{/each}

		<!-- The hub: the endpoints' octagon at the broker's size, with a slow scan
		     ring so it reads as running. -->
		<circle cx={HUB.x} cy={HUB.y} r={HUB_R * 1.9} fill="url(#hub-glow-{uid})" />
		<path d={octPath(HUB, HUB_R)} fill={rgba('#0b1514', 0.92)} stroke={rgba(s.refuse > 0 ? DANGER : ACCENT, 0.55 + s.hubGlow * 0.4)} stroke-width="2" />
		<path d={octPath(HUB, HUB_R - 10)} fill="none" stroke={rgba(ACCENT, 0.16)} stroke-width="1" />
		<circle cx={HUB.x} cy={HUB.y} r={HUB_R - 22} fill="none" stroke={rgba(ACCENT, 0.22 + s.hubGlow * 0.3)} stroke-width="1.2" stroke-dasharray="2 9" transform="rotate({s.spin} {HUB.x} {HUB.y})" />
		{#if s.orb}
			<rect x={s.orb.at.x - 5} y={s.orb.at.y - 5} width="10" height="10" fill={ACCENT} opacity={s.orb.on} transform="rotate(45 {s.orb.at.x} {s.orb.at.y})" style="filter:drop-shadow(0 0 8px {rgba(ACCENT, 0.8)})" />
		{/if}
	</svg>

	<div class="hub-text" style="left:{HUB.x}px; top:{HUB.y}px;">
		<div class="hub-word" style="text-shadow:0 0 {(10 + s.hubGlow * 22).toFixed(0)}px {rgba(ACCENT, 0.3 + s.hubGlow * 0.4)}">AxA</div>
		<div class="hub-sub">BROKER</div>
	</div>
	<div class="module" style="left:{HUB.x - 64}px; top:{HUB.y + HUB_R + 26}px; --glow:{s.dexGlow};"><span class="module-dot"></span>DEX</div>
	<div class="module" style="left:{HUB.x + 64}px; top:{HUB.y + HUB_R + 26}px; --glow:{s.fgaGlow};"><span class="module-dot"></span>OPENFGA</div>

	{#each PRINCIPALS as p (p.id)}
		<FigureNode x={p.x} y={p.y} r={NODE_R} icon={p.icon} glow={s.from.id === p.id ? s.fromGlow : 0} />
		<div class="caption left" style="left:{p.x - NODE_R - 18}px; top:{p.y}px;">{p.label}</div>
	{/each}
	{#each IDPS as d (d.id)}
		<FigureNode x={d.x} y={d.y} r={IDP_R} glyph={d.glyph} glow={s.idp?.id === d.id ? s.idpGlow : 0} />
		<div class="caption above" style="left:{d.x}px; top:{d.y - IDP_R - 14}px;">{d.label}</div>
	{/each}
	{#each SERVICES as v (v.id)}
		{@const mine = s.to.id === v.id}
		<FigureNode x={v.x} y={v.y} r={NODE_R} icon={v.icon} glow={mine ? Math.max(s.toGlow, s.refuse) : 0} tint={mine && s.refuse > 0 ? DANGER : ACCENT} />
		<div class="caption right" style="left:{v.x + NODE_R + 18}px; top:{v.y}px;">{v.label}</div>
	{/each}

	<div class="packet" style="left:{s.packet.at.x}px; top:{s.packet.at.y}px; opacity:{s.packet.on};">
		<span class="tick-mark">◆</span>{s.tx.who}
	</div>
	<div class="packet" class:refused={!s.allow} style="left:{s.grant.at.x + s.grant.shake}px; top:{s.grant.at.y}px; opacity:{s.grant.on};">
		<span class="tick-mark">{s.allow ? '◆' : '✕'}</span>{s.grantText}
	</div>

	{#each STAGES as st, i (st.word)}
		{@const on = s.stage[i]}
		{@const tint = i === 2 && !s.allow ? DANGER : ACCENT}
		<div class="stage-label" style="left:{st.x}px; top:462px;">
			<div class="stage-n" style="color:{on > 0.05 ? rgba(tint, 0.5 + on * 0.5) : DIM}">{st.n}</div>
			<div class="stage-w" style="color:{on > 0.05 ? rgba(tint, 0.35 + on * 0.65) : rgba(ACCENT, 0.22)}; text-shadow:0 0 {(on * 18).toFixed(0)}px {rgba(tint, on * 0.45)};">
				{i === 2 && !s.allow && on > 0.05 ? 'DENY' : st.word}
			</div>
		</div>
	{/each}
</FigureStage>
