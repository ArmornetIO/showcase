<script lang="ts">
	// The worm's fourth step, the insider's side of Rotate signing keys: the
	// worm is packed as an update and signed with a key copied off the build
	// server. Staff laptops install an update only if a key they trust signed
	// it. The cards say only what each key is for, so the player works out
	// from the tips which one that is; the laptop's verdict is the reveal.
	import TaskFrame from './TaskFrame.svelte';
	import { TASK_INFO } from './info.js';
	import { makeRng, shuffle } from '../../internal/deck.js';
	import type { TaskGameProps, TaskResult } from './types.js';

	let { onfinish, frozen = false, seed = 0 }: TaskGameProps = $props();
	const info = TASK_INFO.sign;

	type Kind = 'release' | 'test' | 'cancelled';
	interface Key {
		kind: Kind;
		name: string;
		/** The key as a sentence names it: "the release key". */
		short: string;
		about: string;
	}
	interface Round {
		update: string;
		keys: Key[];
	}

	const ROUNDS: Round[] = [
		{
			update: 'Orders app, update 4.2',
			keys: [
				{ kind: 'release', name: 'Release key 2026', short: 'release key', about: 'Signs every official update the company ships.' },
				{ kind: 'test', name: 'Test key', short: 'test key', about: 'For trying new builds on a tester’s laptop.' },
				{ kind: 'cancelled', name: 'Release key 2025', short: '2025 release key', about: 'Cancelled in March after it was replaced.' }
			]
		},
		{
			update: 'Timesheet app, update 2.7',
			keys: [
				{ kind: 'release', name: 'Main release key', short: 'main release key', about: 'Signs every update that goes out to staff laptops.' },
				{ kind: 'test', name: 'Sam’s test key', short: 'test key', about: 'For trying new builds on Sam’s own laptop.' },
				{ kind: 'cancelled', name: 'Old release key', short: 'old release key', about: 'Cancelled last month when the new one took over.' }
			]
		},
		{
			update: 'Front desk app, update 1.9',
			keys: [
				{ kind: 'release', name: 'Company release key', short: 'company release key', about: 'Signs every official update the company ships.' },
				{ kind: 'test', name: 'Lab test key', short: 'lab test key', about: 'For trying builds on the test lab’s laptops.' },
				{ kind: 'cancelled', name: 'Last year’s release key', short: 'last year’s release key', about: 'Cancelled in January after it was replaced.' }
			]
		}
	];

	let round = $state(0);
	let result = $state<TaskResult | null>(null);
	let picked = $state(-1);
	/** 0 picking, 1 the seal goes on, 2 a laptop receives it, 3 the laptop decides. */
	let stage = $state(0);

	const deal = $derived.by(() => {
		const n = seed + round;
		const r = ROUNDS[n % ROUNDS.length];
		return { ...r, keys: shuffle(r.keys, makeRng(n * 3301 + 41)) };
	});
	const key = $derived(picked >= 0 ? deal.keys[picked] : null);
	const trusted = $derived(key?.kind === 'release');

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

	function verdict(k: Key): TaskResult {
		if (k.kind === 'release') return { ok: true, line: `Signed and trusted. The worm carries the ${k.short}’s signature, so staff laptops will install it like any other official update.` };
		if (k.kind === 'test') return { ok: false, line: `Blocked. The ${k.short} is only trusted on testers’ laptops, so a staff laptop refused the worm.` };
		return { ok: false, line: `Blocked. The ${k.short} was cancelled, so laptops refuse anything it signs.` };
	}

	function sign() {
		if (!key || stage || result) return;
		const r = verdict(key);
		stage = 1;
		later(700, () => (stage = 2));
		later(1700, () => (stage = 3));
		later(2800, () => finish(r));
	}

	function onkey(e: KeyboardEvent) {
		if (stage) return;
		const n = Number(e.key);
		if (n >= 1 && n <= deal.keys.length) picked = n - 1;
		else if (e.key === 'Enter' && (e.target === e.currentTarget || (e.target as HTMLElement).getAttribute('aria-pressed') === 'true')) sign();
		else return;
		e.preventDefault();
	}

	const SCREEN = $derived(stage < 2 ? '' : stage === 2 ? 'Checking the signature…' : trusted ? 'Trusted: installing' : 'Not trusted: blocked');
</script>

{#key round}
	<TaskFrame {info} seconds={30} keys="1–3 pick · Enter sign" {frozen} {result} onexpire={() => finish({ ok: false, line: 'Out of time. You stood at the registry rack too long without a reason to be there.' })} onagain={again}>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div class="game" tabindex="0" role="application" aria-label="Sign the worm" onkeydown={onkey}>
			<svg class="scene s{stage}" class:bad={stage === 3 && !trusted} class:good={stage === 3 && trusted} viewBox="0 0 600 112" aria-hidden="true">
				<g class="file">
					<path d="M40 10 h46 l16 16 v62 h-62 z" />
					<path class="fold" d="M86 10 v16 h16" />
					<line x1="52" y1="44" x2="90" y2="44" />
					<line x1="52" y1="54" x2="84" y2="54" />
					<line x1="52" y1="64" x2="88" y2="64" />
				</g>
				{#if stage}
					<g class="seal">
						<circle cx="98" cy="80" r="15" />
						<path d="M91 80 l5 5 l9 -10" />
					</g>
				{:else}
					<circle class="no-seal" cx="98" cy="80" r="15" />
				{/if}
				<text class="start" x="14" y="108">The worm, as an update</text>

				<line class="wire" x1="140" y1="50" x2="452" y2="50" />
				{#if stage === 2}<rect class="packet" x="140" y="42" width="22" height="16" rx="2" />{/if}

				<g class="laptop">
					<rect class="screen" x="462" y="12" width="104" height="66" rx="4" />
					<path class="base" d="M450 84 h128 l-8 10 h-112 z" />
					{#if stage === 3}
						<path class="mark" d={trusted ? 'M500 46 l9 9 l18 -20' : 'M502 32 l24 24 M526 32 l-24 24'} />
					{/if}
				</g>
				<text x="514" y="108">A staff laptop</text>
			</svg>
			<p class="status" aria-live="polite">{SCREEN || (key ? `Ready to sign with the ${key.short}.` : 'You copied these three keys off the build server while “reading the logs.”')}</p>

			<p class="cap">The keys you copied</p>
			<div class="keys">
				{#each deal.keys as k, i (k.kind)}
					<button type="button" class="key" class:on={picked === i} aria-pressed={picked === i} disabled={stage > 0} onclick={() => (picked = i)}>
						<span class="n">{i + 1}</span>
						<svg class="icon" viewBox="0 0 40 20" aria-hidden="true">
							<circle cx="9" cy="10" r="6.5" />
							<path d="M15.5 10 H36 M30 10 v5 M25 10 v4" />
						</svg>
						<span class="name">{k.name}</span>
						<span class="about">{k.about}</span>
					</button>
				{/each}
			</div>

			<div class="actions">
				<button type="button" class="go" disabled={!key || stage > 0} onclick={sign}>Sign the worm</button>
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
	.file path {
		fill: var(--bg-elev);
		stroke: var(--fg-muted);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.file .fold {
		fill: none;
	}
	.file line {
		stroke: color-mix(in srgb, var(--fg) 30%, transparent);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.no-seal {
		fill: none;
		stroke: color-mix(in srgb, var(--fg) 30%, transparent);
		stroke-width: 1.5;
		stroke-dasharray: 3 3;
	}
	.seal {
		transform-origin: 98px 80px;
		animation: stamp 0.45s cubic-bezier(0.3, 1.6, 0.5, 1) both;
	}
	.seal circle {
		fill: var(--hue);
	}
	.seal path {
		fill: none;
		stroke: var(--bg);
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	@keyframes stamp {
		from {
			transform: scale(2.2);
			opacity: 0;
		}
	}
	text {
		fill: var(--fg-muted);
		font-size: 11px;
		text-anchor: middle;
	}
	text.start {
		text-anchor: start;
	}
	.wire {
		stroke: color-mix(in srgb, var(--fg) 20%, transparent);
		stroke-width: 2;
		stroke-dasharray: 5 5;
	}
	.packet {
		fill: color-mix(in srgb, var(--hue) 50%, var(--bg-elev));
		stroke: var(--hue);
		animation: travel 0.95s ease-in-out forwards;
	}
	@keyframes travel {
		to {
			transform: translateX(290px);
		}
	}
	.screen {
		fill: color-mix(in srgb, var(--bg-elev) 70%, black);
		stroke: var(--fg-muted);
		stroke-width: 2;
		transition:
			fill 0.3s,
			stroke 0.3s;
	}
	.base {
		fill: var(--fg-muted);
	}
	.good .screen {
		fill: color-mix(in srgb, var(--palette-green) 18%, var(--bg));
		stroke: var(--palette-green);
	}
	.bad .screen {
		fill: color-mix(in srgb, var(--palette-red) 18%, var(--bg));
		stroke: var(--palette-red);
	}
	.mark {
		fill: none;
		stroke-width: 5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.good .mark {
		stroke: var(--palette-green);
	}
	.bad .mark {
		stroke: var(--palette-red);
	}
	.status {
		margin: -4px 0 0;
		min-height: 1.3em;
		font-size: 0.86rem;
		text-align: center;
		color: var(--fg-muted);
	}
	.good + .status {
		color: var(--palette-green);
		font-weight: 700;
	}
	.bad + .status {
		color: var(--palette-red);
		font-weight: 700;
	}
	.keys {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
	}
	.key {
		position: relative;
		display: grid;
		align-content: start;
		gap: 4px;
		min-height: 96px;
		padding: 10px 12px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-sm);
		background: var(--bg-elev);
		color: var(--fg);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.key:not(:disabled):hover {
		border-color: color-mix(in srgb, var(--hue) 45%, transparent);
	}
	.key.on {
		border-color: var(--hue);
		background: color-mix(in srgb, var(--hue) 10%, var(--bg-elev));
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--hue) 30%, transparent);
	}
	.key:disabled {
		cursor: default;
	}
	.n {
		position: absolute;
		top: 7px;
		right: 9px;
		font-family: var(--mono);
		font-size: 0.62rem;
		color: var(--fg-muted);
	}
	.icon {
		width: 34px;
		height: 17px;
		fill: none;
		stroke: var(--palette-amber);
		stroke-width: 2.4;
		stroke-linecap: round;
	}
	.name {
		font-size: 0.92rem;
		font-weight: 700;
	}
	.about {
		font-size: 0.8rem;
		color: var(--fg-muted);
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
		.keys {
			grid-template-columns: minmax(0, 1fr);
		}
		.key {
			min-height: 0;
		}
		text {
			font-size: 16px;
		}
	}
</style>
