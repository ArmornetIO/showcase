<script lang="ts">
	// The worm's last step, the insider's side of Check the uplink: a message
	// home that hides in the office's normal traffic. The security team watches
	// for the opposite of each tip: an address nobody uses, a send at night,
	// or far more data than anyone normally sends.
	import TaskFrame from './TaskFrame.svelte';
	import { TASK_INFO } from './info.js';
	import { makeRng, shuffle } from '../../internal/deck.js';
	import type { TaskGameProps, TaskResult } from './types.js';

	let { onfinish, frozen = false, seed = 0 }: TaskGameProps = $props();
	const info = TASK_INFO.call;

	type Kind = 'ok' | 'where' | 'when' | 'size';
	interface Part {
		value: string;
		note: string;
	}
	interface Plan {
		kind: Kind;
		where: Part;
		when: Part;
		size: Part;
	}
	interface World {
		service: Part;
		stranger: Part;
		day: Part;
		night: Part;
		small: Part;
		big: Part;
	}

	const WORLDS: World[] = [
		{
			service: { value: 'Cirrus Files', note: 'a file-sharing service the office uses' },
			stranger: { value: 'quickdrop-share.net', note: 'nobody here has ever used it' },
			day: { value: '2:15 pm', note: 'a busy afternoon' },
			night: { value: '3:00 am', note: 'the office is empty' },
			small: { value: '2 KB', note: 'about the size of one email' },
			big: { value: '4 GB', note: 'the whole customer list too' }
		},
		{
			service: { value: 'Teamboard', note: 'a notes app the office uses' },
			stranger: { value: 'c.halvex-node.net', note: 'never seen on this network' },
			day: { value: '10:40 am', note: 'mid-morning, everyone online' },
			night: { value: '11:45 pm', note: 'everyone has gone home' },
			small: { value: '3 KB', note: 'about the size of one email' },
			big: { value: '12 GB', note: 'every shared folder too' }
		},
		{
			service: { value: 'Driftbox', note: 'a cloud storage service the office uses' },
			stranger: { value: 'sync.orvane.io', note: 'nobody here has ever used it' },
			day: { value: '3:30 pm', note: 'a busy afternoon' },
			night: { value: '4:10 am', note: 'the office is empty' },
			small: { value: '1 KB', note: 'about the size of one email' },
			big: { value: '6 GB', note: 'all the payroll files too' }
		}
	];

	let round = $state(0);
	let result = $state<TaskResult | null>(null);
	let picked = $state(-1);
	/** 0 picking, 1 the message heads out, 2 it reaches the security team. */
	let stage = $state(0);

	const deal = $derived.by(() => {
		const n = seed + round;
		const w = WORLDS[n % WORLDS.length];
		const ok: Plan = { kind: 'ok', where: w.service, when: w.day, size: w.small };
		const wrong: Plan[] = [
			{ ...ok, kind: 'where', where: w.stranger },
			{ ...ok, kind: 'when', when: w.night },
			{ ...ok, kind: 'size', size: w.big }
		];
		// Each round leaves one kind of mistake out, so replays differ.
		const rng = makeRng(n * 2203 + 61);
		return { world: w, plans: shuffle([ok, ...wrong.filter((_, i) => i !== (n + 1) % 3)], rng) };
	});
	const plan = $derived(picked >= 0 ? deal.plans[picked] : null);
	const sending = $derived(stage > 0 && plan);
	const night = $derived(!!sending && plan?.kind === 'when');

	let timers: ReturnType<typeof setTimeout>[] = [];
	const later = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
	$effect(() => () => timers.forEach(clearTimeout));

	function finish(r: TaskResult) {
		if (result) return;
		result = r;
		onfinish?.(r);
	}
	function again() {
		timers.forEach(clearTimeout);
		timers = [];
		result = null;
		picked = -1;
		stage = 0;
		round++;
	}

	function verdict(p: Plan): TaskResult {
		if (p.kind === 'ok') return { ok: true, line: `Message out, unnoticed. A ${p.size.value} message to ${p.where.value} at ${p.when.value} looked like everyone else’s traffic.` };
		if (p.kind === 'where') return { ok: false, line: `Spotted. Nobody in the office had ever sent anything to ${p.where.value}, so the security team noticed.` };
		if (p.kind === 'when') return { ok: false, line: `Spotted. At ${p.when.value} the office was empty, so a single message going out stood out.` };
		return { ok: false, line: `Spotted. ${p.size.value} going out at once is far more than anyone here normally sends, so the security team noticed.` };
	}

	function send() {
		if (!plan || stage || result) return;
		const r = verdict(plan);
		stage = 1;
		later(1000, () => (stage = 2));
		later(2400, () => finish(r));
	}

	function onkey(e: KeyboardEvent) {
		if (stage) return;
		const n = Number(e.key);
		if (n >= 1 && n <= deal.plans.length) picked = n - 1;
		else if (e.key === 'Enter' && (e.target === e.currentTarget || (e.target as HTMLElement).getAttribute('aria-pressed') === 'true')) send();
		else return;
		e.preventDefault();
	}

	const FLAG: Record<Kind, string> = { ok: '', where: 'New address!', when: 'Sent at night!', size: 'Huge upload!' };
	const STATUS = $derived(!sending ? 'The security team watches everything that leaves the office.' : stage === 1 ? 'Your message heads out…' : plan?.kind === 'ok' ? 'It slipped through with everyone else’s traffic.' : 'The security team flagged it.');
	const DOTS = Array.from({ length: 9 }, (_, i) => i);
	const parts = (p: Plan): [string, Part][] => [
		['To', p.where],
		['When', p.when],
		['Size', p.size]
	];
</script>

{#key round}
	<TaskFrame {info} seconds={30} keys="1–3 pick · Enter send" {frozen} {result} onexpire={() => finish({ ok: false, line: 'Out of time. You lingered in the comms closet without sending anything, and someone came in.' })} onagain={again}>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div class="game" tabindex="0" role="application" aria-label="Call home" onkeydown={onkey}>
			<svg class="scene s{stage}" class:night class:flagged={stage === 2 && plan?.kind !== 'ok'} viewBox="0 0 600 112" aria-hidden="true">
				<line class="road" x1="70" y1="56" x2="520" y2="56" />
				<g class="traffic">
					{#each DOTS as i (i)}
						<circle cx="70" cy="56" r="4" style:animation-delay="{-i * 0.38}s" />
					{/each}
				</g>

				<g class="office">
					<rect x="22" y="26" width="44" height="56" rx="2" />
					{#each [36, 50, 64] as y (y)}<rect class="win" x="30" {y} width="10" height="7" /><rect class="win" x="48" {y} width="10" height="7" />{/each}
				</g>
				<text x="44" y="102">The office</text>
				{#if sending}<text class="time" x="44" y="16">{plan?.when.value}</text>{/if}

				<g class="gate">
					<rect x="282" y="30" width="36" height="52" rx="4" />
					<path d="M290 56 q10 -9 20 0 q-10 9 -20 0z" />
					<circle cx="300" cy="56" r="3" />
				</g>
				<text x="300" y="102">Security team</text>

				<path class="cloud" d="M512 66 a14 14 0 0 1 4 -27 a18 18 0 0 1 34 -4 a13 13 0 0 1 20 13 a11 11 0 0 1 -4 18z" />
				<text x="540" y="102">{deal.world.service.value}</text>

				{#if sending && plan}
					<circle class="mine" class:big={plan.kind === 'size'} cx="70" cy="56" r={plan.kind === 'size' ? 13 : 5} />
					{#if stage === 2 && plan.kind !== 'ok'}
						<g class="flag">
							<rect x="244" y="0" width="112" height="22" rx="11" />
							<text x="300" y="15">{FLAG[plan.kind]}</text>
						</g>
					{/if}
				{/if}
			</svg>
			<p class="status" class:bad={stage === 2 && plan?.kind !== 'ok'} class:good={stage === 2 && plan?.kind === 'ok'} aria-live="polite">{STATUS}</p>

			<p class="cap">Pick a plan for the message</p>
			<div class="plans">
				{#each deal.plans as p, i (p.kind)}
					<button type="button" class="plan" class:on={picked === i} aria-pressed={picked === i} disabled={stage > 0} onclick={() => (picked = i)}>
						<span class="n">Plan {i + 1}</span>
						{#each parts(p) as [k, part] (k)}
							<span class="k">{k}</span>
							<span class="v"><b>{part.value}</b>{part.note}</span>
						{/each}
					</button>
				{/each}
			</div>

			<div class="actions">
				<button type="button" class="go" disabled={!plan || stage > 0} onclick={send}>Send the message</button>
			</div>
		</div>
	</TaskFrame>
{/key}

<style>
	.game {
		container-type: inline-size;
		display: grid;
		gap: 10px;
		outline: none;
		border-radius: var(--r-sm);
	}
	.cap {
		margin: 0;
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-muted);
	}
	.scene {
		width: 100%;
		max-height: 120px;
	}
	.road {
		stroke: color-mix(in srgb, var(--fg) 18%, transparent);
		stroke-width: 2;
		stroke-dasharray: 5 5;
	}
	/* Everyone else's traffic, flowing all day; at night there is almost none. */
	.traffic circle {
		fill: var(--palette-green);
		opacity: 0.75;
		animation: flow 3.4s linear infinite;
	}
	.night .traffic {
		opacity: 0.08;
		transition: opacity 0.6s;
	}
	@keyframes flow {
		from {
			transform: translateX(0);
		}
		to {
			transform: translateX(450px);
		}
	}
	.office rect {
		fill: var(--bg-elev);
		stroke: var(--fg-muted);
		stroke-width: 2;
	}
	.office .win {
		fill: color-mix(in srgb, var(--palette-amber) 55%, transparent);
		stroke: none;
	}
	.night .office .win {
		fill: color-mix(in srgb, var(--fg) 12%, transparent);
	}
	.gate rect {
		fill: var(--bg-elev);
		stroke: var(--palette-amber);
		stroke-width: 2;
	}
	.gate path {
		fill: none;
		stroke: var(--palette-amber);
		stroke-width: 2;
	}
	.gate circle {
		fill: var(--palette-amber);
	}
	.flagged .gate rect,
	.flagged .gate path {
		stroke: var(--palette-red);
	}
	.flagged .gate circle {
		fill: var(--palette-red);
	}
	.cloud {
		fill: var(--bg-elev);
		stroke: var(--fg-muted);
		stroke-width: 2;
	}
	/* Lights up as your message arrives with everyone else's. */
	.s2:not(.flagged) .cloud {
		animation: arrive 0.3s 1.1s forwards;
	}
	@keyframes arrive {
		to {
			fill: color-mix(in srgb, var(--palette-green) 18%, var(--bg));
			stroke: var(--palette-green);
		}
	}
	text {
		fill: var(--fg-muted);
		font-size: 11px;
		text-anchor: middle;
	}
	.time {
		fill: var(--fg);
		font-weight: 700;
	}
	.mine {
		fill: var(--hue);
		stroke: var(--bg);
		stroke-width: 1.5;
	}
	.s1 .mine {
		animation: out 1s ease-in forwards;
	}
	.s2 .mine {
		transform: translateX(230px);
	}
	.s2:not(.flagged) .mine {
		animation: on 1.2s ease-out forwards;
	}
	@keyframes out {
		to {
			transform: translateX(230px);
		}
	}
	@keyframes on {
		from {
			transform: translateX(230px);
		}
		to {
			transform: translateX(450px);
		}
	}
	.flag rect {
		fill: color-mix(in srgb, var(--palette-red) 25%, var(--bg));
		stroke: var(--palette-red);
	}
	.flag text {
		fill: var(--palette-red);
		font-weight: 800;
	}
	.status {
		margin: -4px 0 0;
		min-height: 1.3em;
		font-size: 0.86rem;
		text-align: center;
		color: var(--fg-muted);
	}
	.status.good {
		color: var(--palette-green);
		font-weight: 700;
	}
	.status.bad {
		color: var(--palette-red);
		font-weight: 700;
	}
	.plans {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
	}
	.plan {
		display: grid;
		grid-template-columns: 42px minmax(0, 1fr);
		align-content: start;
		gap: 5px 8px;
		padding: 10px 12px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-sm);
		background: var(--bg-elev);
		color: var(--fg);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.plan:not(:disabled):hover {
		border-color: color-mix(in srgb, var(--hue) 45%, transparent);
	}
	.plan.on {
		border-color: var(--hue);
		background: color-mix(in srgb, var(--hue) 10%, var(--bg-elev));
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--hue) 30%, transparent);
	}
	.plan:disabled {
		cursor: default;
	}
	.n {
		grid-column: 1 / -1;
		font-family: var(--mono);
		font-size: 0.64rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--fg-muted);
	}
	.k {
		font-size: 0.74rem;
		color: var(--fg-muted);
		line-height: 1.45;
	}
	.v {
		font-size: 0.78rem;
		line-height: 1.35;
		color: var(--fg-muted);
	}
	.v b {
		display: block;
		color: var(--fg);
		font-size: 0.84rem;
		font-weight: 700;
	}
	.actions {
		display: flex;
		justify-content: flex-end;
	}
	.go {
		min-height: 44px;
		padding: 0 20px;
		border: 1px solid var(--hue);
		border-radius: 999px;
		background: color-mix(in srgb, var(--hue) 18%, transparent);
		color: var(--fg);
		font: inherit;
		font-weight: 750;
		cursor: pointer;
	}
	.go:disabled {
		opacity: 0.4;
		cursor: default;
	}
	@container (max-width: 560px) {
		.plans {
			grid-template-columns: minmax(0, 1fr);
		}
		text:not(.flag text) {
			font-size: 16px;
		}
	}
</style>
