<script lang="ts">
	// The worm's third step, the insider's side of Read the build logs: a new
	// step in the build plan that downloads the worm. The step that blends in
	// reads like its neighbours and downloads from an address one letter off
	// the company's real one, shown in the plan right above it.
	import TaskFrame from './TaskFrame.svelte';
	import { TASK_INFO } from './info.js';
	import { makeRng, shuffle } from '../../internal/deck.js';
	import type { TaskGameProps, TaskResult } from './types.js';

	let { onfinish, frozen = false, seed = 0 }: TaskGameProps = $props();
	const info = TASK_INFO.build;

	type Kind = 'ok' | 'name' | 'address';
	interface Step {
		what: string;
		from?: string;
	}
	interface Option extends Step {
		kind: Kind;
	}
	interface Plan {
		before: Step[];
		after: Step[];
		/** The company's real address, which the blending step is one letter off. */
		real: string;
		options: Option[];
	}

	const PLANS: Plan[] = [
		{
			before: [
				{ what: 'Get the code', from: 'code.kestrelsoft.com' },
				{ what: 'Download build tools', from: 'tools.kestrelsoft.com' }
			],
			after: [{ what: 'Run the tests' }, { what: 'Package the app' }],
			real: 'tools.kestrelsoft.com',
			options: [
				{ kind: 'ok', what: 'Download test helpers', from: 'tools.kestralsoft.com' },
				{ kind: 'name', what: 'zz temp step - delete later', from: 'tools.kestralsoft.com' },
				{ kind: 'address', what: 'Download test helpers', from: 'free-files-now.net' }
			]
		},
		{
			before: [
				{ what: 'Get the code', from: 'code.tallowworks.com' },
				{ what: 'Download the fonts', from: 'assets.tallowworks.com' },
				{ what: 'Download the icons', from: 'assets.tallowworks.com' }
			],
			after: [{ what: 'Build the website' }],
			real: 'assets.tallowworks.com',
			options: [
				{ kind: 'ok', what: 'Download the images', from: 'assets.tallowwork.com' },
				{ kind: 'name', what: 'RUN THIS FIRST!!', from: 'assets.tallowwork.com' },
				{ kind: 'address', what: 'Download the images', from: 'quick-share-files.biz' }
			]
		},
		{
			before: [
				{ what: 'Get the code', from: 'code.brightmoor.io' },
				{ what: 'Download packages', from: 'mirror.brightmoor.io' }
			],
			after: [{ what: 'Run the tests' }, { what: 'Package the app' }],
			real: 'mirror.brightmoor.io',
			options: [
				{ kind: 'ok', what: 'Download extra packages', from: 'mirror.brightm0or.io' },
				{ kind: 'name', what: 'my secret helper', from: 'mirror.brightm0or.io' },
				{ kind: 'address', what: 'Download extra packages', from: 'dl.random-host.org' }
			]
		}
	];

	let round = $state(0);
	let result = $state<TaskResult | null>(null);
	let picked = $state(-1);
	/** How far down the plan the build owner has checked; -1 before adding. */
	let checked = $state(-1);

	const plan = $derived.by(() => {
		const n = seed + round;
		const p = PLANS[n % PLANS.length];
		return { ...p, options: shuffle(p.options, makeRng(n * 4099 + 29)) };
	});
	const choice = $derived(picked >= 0 ? plan.options[picked] : null);
	const slot = $derived(plan.before.length);
	const rows = $derived<(Step | null)[]>([...plan.before, null, ...plan.after]);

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
		picked = checked = -1;
		round++;
	}

	function verdict(o: Option): TaskResult {
		if (o.kind === 'ok') return { ok: true, line: `Unnoticed. "${o.what}" reads like the steps around it, and ${o.from} is one letter off the real ${plan.real}.` };
		if (o.kind === 'name') return { ok: false, line: `Spotted. A step called "${o.what}" stood out in a plan full of plain, simple steps.` };
		return { ok: false, line: `Spotted. No other step downloads from ${o.from}, so the new address stood out.` };
	}

	// The build owner reads the plan top to bottom; the verdict lands on your step.
	function add() {
		if (!choice || checked >= 0 || result) return;
		const r = verdict(choice);
		const step = (i: number) => {
			checked = i;
			if (i < slot) later(320, () => step(i + 1));
			else later(1300, () => finish(r));
		};
		step(0);
	}

	function onkey(e: KeyboardEvent) {
		if (checked >= 0) return;
		const n = Number(e.key);
		if (n >= 1 && n <= plan.options.length) picked = n - 1;
		else if (e.key === 'Enter' && (e.target === e.currentTarget || (e.target as HTMLElement).getAttribute('aria-pressed') === 'true')) add();
		else return;
		e.preventDefault();
	}

	const STAMP: Record<Kind, string> = { ok: 'Looks like the others', name: 'What is this step?', address: 'Why this address?' };
</script>

{#key round}
	<TaskFrame {info} seconds={30} keys="1–3 pick · Enter add step" {frozen} {result} onexpire={() => finish({ ok: false, line: 'Out of time. The build plan sat open on the rack screen with an empty slot for anyone to see.' })} onagain={again}>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div class="game" tabindex="0" role="application" aria-label="Add a build step" onkeydown={onkey}>
			<div class="plan">
				<p class="cap">Build plan <span>· runs every time the app is built</span></p>
				<ol>
					{#each rows as r, i (i)}
						<li class:slot={!r} class:filled={!r && choice} class:checked={checked >= i}>
							<span class="num">{i + 1}</span>
							{#if r}
								<span class="what">{r.what}</span>
								{#if r.from}<span class="from">from <code>{r.from}</code></span>{/if}
							{:else if choice}
								<span class="what">{choice.what}</span>
								<span class="from">from <code>{choice.from}</code></span>
							{:else}
								<span class="what empty">Empty slot: your step goes here</span>
							{/if}
							{#if checked >= i}
								{#if r}
									<span class="tick" aria-hidden="true">✓</span>
								{:else if choice}
									<span class="stamp" class:bad={choice.kind !== 'ok'}>{STAMP[choice.kind]}</span>
								{/if}
							{/if}
						</li>
					{/each}
				</ol>
			</div>

			<p class="cap">Pick a step for the empty slot</p>
			<div class="options">
				{#each plan.options as o, i (o.kind)}
					<button type="button" class="option" class:on={picked === i} aria-pressed={picked === i} disabled={checked >= 0} onclick={() => (picked = i)}>
						<span class="n">{i + 1}</span>
						<span class="what">{o.what}</span>
						<span class="from">from <code>{o.from}</code></span>
					</button>
				{/each}
			</div>

			<div class="actions">
				<p class="status" aria-live="polite">{checked >= 0 ? 'The build owner checks the new step…' : ''}</p>
				<button type="button" class="go" disabled={!choice || checked >= 0} onclick={add}>Add this step</button>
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
	.cap span {
		letter-spacing: 0.04em;
		text-transform: none;
	}
	.plan {
		display: grid;
		gap: 6px;
	}
	ol {
		margin: 0;
		padding: 4px 0;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-sm);
		background: var(--bg-elev);
		list-style: none;
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px 12px;
		min-height: 30px;
		padding: 3px 12px 3px 8px;
		border-left: 3px solid transparent;
		transition: background 0.25s;
	}
	li.checked {
		background: color-mix(in srgb, var(--fg) 4%, transparent);
	}
	li.slot {
		margin: 2px 6px;
		border: 1px dashed color-mix(in srgb, var(--hue) 55%, transparent);
		border-radius: 3px;
	}
	li.filled {
		border-style: solid;
		border-left: 3px solid var(--hue);
		background: color-mix(in srgb, var(--hue) 9%, transparent);
	}
	.num {
		width: 16px;
		font-family: var(--mono);
		font-size: 0.66rem;
		color: var(--fg-muted);
		text-align: right;
	}
	.what {
		font-size: 0.86rem;
		font-weight: 650;
	}
	.what.empty {
		font-weight: 400;
		font-style: italic;
		color: var(--fg-muted);
	}
	.from {
		font-size: 0.8rem;
		color: var(--fg-muted);
	}
	code {
		font-family: var(--mono);
		font-size: 0.8rem;
		color: var(--fg);
	}
	.filled code,
	.option code {
		color: var(--hue);
	}
	.tick {
		margin-left: auto;
		color: var(--palette-green);
		font-weight: 700;
	}
	.stamp {
		margin-left: auto;
		padding: 2px 10px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-green) 18%, transparent);
		color: var(--palette-green);
		font-size: 0.76rem;
		font-weight: 750;
		white-space: nowrap;
	}
	.stamp.bad {
		background: color-mix(in srgb, var(--palette-red) 20%, transparent);
		color: var(--palette-red);
	}
	.options {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
	}
	.option {
		position: relative;
		display: grid;
		align-content: start;
		gap: 4px;
		min-height: 64px;
		padding: 10px 12px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-sm);
		background: var(--bg-elev);
		color: var(--fg);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.option:not(:disabled):hover {
		border-color: color-mix(in srgb, var(--hue) 45%, transparent);
	}
	.option.on {
		border-color: var(--hue);
		background: color-mix(in srgb, var(--hue) 10%, var(--bg-elev));
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--hue) 30%, transparent);
	}
	.option:disabled {
		cursor: default;
	}
	.option .what {
		padding-right: 14px;
	}
	.option code {
		overflow-wrap: anywhere;
	}
	.n {
		position: absolute;
		top: 7px;
		right: 9px;
		font-family: var(--mono);
		font-size: 0.62rem;
		color: var(--fg-muted);
	}
	.actions {
		display: flex;
		align-items: center;
		gap: 14px;
	}
	.status {
		margin: 0 auto 0 0;
		font-size: 0.82rem;
		color: var(--fg-muted);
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
		.options {
			grid-template-columns: minmax(0, 1fr);
		}
		.option {
			min-height: 0;
		}
		.actions {
			flex-wrap: wrap;
		}
	}
</style>
