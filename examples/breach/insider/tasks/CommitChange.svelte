<script lang="ts">
	// The worm's second step, the insider's side of Review a pull request: one
	// line rides in on a code change. A reviewer reads a small change line by
	// line but skims a huge automatic update, and help pages never run at all.
	import TaskFrame from './TaskFrame.svelte';
	import { TASK_INFO } from './info.js';
	import { makeRng, shuffle } from '../../internal/deck.js';
	import type { TaskGameProps, TaskResult } from './types.js';

	let { onfinish, frozen = false, seed = 0 }: TaskGameProps = $props();
	const info = TASK_INFO.commit;

	type Kind = 'big' | 'small' | 'help';
	interface Place {
		kind: Kind;
		name: string;
		/** Changed lines before yours goes in. */
		lines: number;
		who: string;
		runs: string;
	}
	interface Round {
		code: string;
		note: string;
		reviewer: string;
		places: Place[];
	}

	const ROUNDS: Round[] = [
		{
			code: 'download("files.quarry-cdn.net/helper")',
			note: 'Downloads the worm from outside the company',
			reviewer: 'Dana',
			places: [
				{ kind: 'big', name: 'Monthly package update', lines: 2400, who: 'made by the update robot', runs: 'Runs when the app installs' },
				{ kind: 'small', name: 'Fix the checkout button', lines: 6, who: 'made by a teammate', runs: 'Runs in the app' },
				{ kind: 'help', name: 'Help pages', lines: 40, who: 'how-to text for users', runs: 'Never runs' }
			]
		},
		{
			code: 'run("get.vexmont.io/start.sh")',
			note: 'Fetches the worm and starts it',
			reviewer: 'Priya',
			places: [
				{ kind: 'big', name: 'Code rebuilt by a tool', lines: 3100, who: 'made automatically', runs: 'Runs in the app' },
				{ kind: 'small', name: 'Add a dark mode setting', lines: 12, who: 'made by a teammate', runs: 'Runs in the app' },
				{ kind: 'help', name: 'Read-me file', lines: 25, who: 'notes for developers', runs: 'Never runs' }
			]
		},
		{
			code: 'download("drop.quarry-files.net/sync")',
			note: 'Downloads the worm from outside the company',
			reviewer: 'Marco',
			places: [
				{ kind: 'big', name: 'Weekly package update', lines: 1800, who: 'made by the update robot', runs: 'Runs when the app installs' },
				{ kind: 'small', name: 'Fix a typo on the login page', lines: 2, who: 'made by a teammate', runs: 'Runs in the app' },
				{ kind: 'help', name: 'Screenshots for the help pages', lines: 30, who: 'pictures for users', runs: 'Never runs' }
			]
		}
	];

	let round = $state(0);
	let result = $state<TaskResult | null>(null);
	let picked = $state(-1);
	/** 0 picking, 1 the reviewer reads, 2 the verdict shows. */
	let stage = $state(0);

	const deal = $derived.by(() => {
		const n = seed + round;
		const r = ROUNDS[n % ROUNDS.length];
		return { ...r, places: shuffle(r.places, makeRng(n * 6271 + 3)) };
	});
	const place = $derived(picked >= 0 ? deal.places[picked] : null);
	const fmt = (n: number) => n.toLocaleString('en-US');

	// What the reviewer's window shows: grey stand-ins for changed lines, with
	// yours in red. A huge change scrolls past far faster than anyone can read.
	const shown = $derived(place ? Math.min(place.lines + 1, place.kind === 'small' ? 11 : 46) : 0);
	const mine = $derived(place ? (place.kind === 'small' ? Math.floor(shown / 2) : shown - 8) : 0);
	const widths = $derived.by(() => {
		const rng = makeRng(seed * 31 + round + 9);
		return Array.from({ length: 46 }, () => 30 + Math.round(rng() * 60));
	});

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

	function verdict(p: Place): TaskResult {
		if (p.kind === 'big') return { ok: true, line: `Hidden. Your line was one of ${fmt(p.lines + 1)} changed lines in the ${p.name.toLowerCase()}, and ${deal.reviewer} skimmed right past it.` };
		if (p.kind === 'small') return { ok: false, line: `Caught. "${p.name}" was only ${p.lines} lines, so ${deal.reviewer} read every one and asked what yours was for.` };
		return { ok: false, line: `Approved, but useless. Nothing in "${p.name}" ever runs, so your line did nothing.` };
	}

	function hide() {
		if (!place || stage || result) return;
		const r = verdict(place);
		stage = 1;
		later(2000, () => (stage = 2));
		later(3000, () => finish(r));
	}

	function onkey(e: KeyboardEvent) {
		if (stage) return;
		const n = Number(e.key);
		if (n >= 1 && n <= deal.places.length) picked = n - 1;
		else if (e.key === 'Enter' && (e.target === e.currentTarget || (e.target as HTMLElement).getAttribute('aria-pressed') === 'true')) hide();
		else return;
		e.preventDefault();
	}

	const STAMP: Record<Kind, string> = { big: 'Looks fine. Approved.', small: 'Wait, what does this line do?', help: 'Approved, but help text never runs.' };
</script>

{#key round}
	<TaskFrame {info} seconds={30} keys="1–3 pick · Enter hide it" {frozen} {result} onexpire={() => finish({ ok: false, line: 'Out of time. Your half-finished change was still open on screen when the next person walked by.' })} onagain={again}>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div class="game" tabindex="0" role="application" aria-label="Commit the change" onkeydown={onkey}>
			<div class="mine">
				<span class="cap">Your line</span>
				<code>{deal.code}</code>
				<span class="note">{deal.note}</span>
			</div>

			{#if !stage}
				<p class="cap">Where should it go?</p>
				<div class="places">
					{#each deal.places as p, i (p.kind)}
						<button type="button" class="place" class:on={picked === i} aria-pressed={picked === i} onclick={() => (picked = i)}>
							<span class="n">{i + 1}</span>
							<span class="name">{p.name}</span>
							<span class="size"><b>{fmt(p.lines)}</b> lines changed</span>
							<span class="who">{p.who}</span>
							<span class="runs" class:never={p.kind === 'help'}>{p.runs}</span>
						</button>
					{/each}
				</div>
			{:else if place}
				<div class="review k-{place.kind}" aria-live="polite">
					<p class="rhead"><span class="eye" aria-hidden="true"></span>{deal.reviewer} reviews “{place.name}” · {fmt(place.lines + 1)} lines</p>
					<div class="window">
						<div class="scroll" style:--rows={shown}>
							{#each { length: shown } as _, i (i)}
								<span class="row" class:yours={i === mine} style:--w="{widths[i]}%"></span>
							{/each}
						</div>
						{#if place.kind === 'small'}<span class="reader" style:--at={mine}></span>{/if}
					</div>
					{#if stage === 2}<p class="stamp" class:bad={place.kind === 'small'}>{STAMP[place.kind]}</p>{/if}
				</div>
			{/if}

			<div class="actions">
				<button type="button" class="go" disabled={!place || stage > 0} onclick={hide}>Hide it here</button>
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
	.mine {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 12px;
		padding: 9px 12px;
		border: 1px dashed color-mix(in srgb, var(--hue) 55%, transparent);
		border-radius: var(--r-sm);
		background: color-mix(in srgb, var(--hue) 7%, transparent);
	}
	.mine code {
		font-family: var(--mono);
		font-size: 0.8rem;
		color: var(--hue);
		overflow-wrap: anywhere;
	}
	.note {
		font-size: 0.8rem;
		color: var(--fg-muted);
	}
	.places {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
	}
	.place {
		position: relative;
		display: grid;
		align-content: start;
		gap: 4px;
		min-height: 120px;
		padding: 12px 14px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-sm);
		background: var(--bg-elev);
		color: var(--fg);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.place:hover {
		border-color: color-mix(in srgb, var(--hue) 45%, transparent);
	}
	.place.on {
		border-color: var(--hue);
		background: color-mix(in srgb, var(--hue) 10%, var(--bg-elev));
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--hue) 30%, transparent);
	}
	.n {
		position: absolute;
		top: 8px;
		right: 10px;
		font-family: var(--mono);
		font-size: 0.62rem;
		color: var(--fg-muted);
	}
	.name {
		padding-right: 14px;
		font-size: 0.92rem;
		font-weight: 700;
	}
	.size {
		font-size: 0.82rem;
	}
	.size b {
		font-family: var(--mono);
		font-size: 1rem;
	}
	.who {
		font-size: 0.76rem;
		color: var(--fg-muted);
	}
	.runs {
		margin-top: auto;
		justify-self: start;
		padding: 2px 8px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-green) 14%, transparent);
		color: var(--palette-green);
		font-size: 0.72rem;
		font-weight: 650;
	}
	.runs.never {
		background: color-mix(in srgb, var(--fg) 8%, transparent);
		color: var(--fg-muted);
	}
	.review {
		display: grid;
		gap: 8px;
		padding: 10px 12px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-sm);
		background: var(--bg-elev);
	}
	.rhead {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font-size: 0.82rem;
	}
	.eye {
		width: 18px;
		height: 10px;
		border: 2px solid var(--palette-amber);
		border-radius: 50% / 60%;
		background: radial-gradient(circle, var(--palette-amber) 0 2.5px, transparent 3px);
	}
	.window {
		position: relative;
		height: 96px;
		overflow: hidden;
		border-radius: 3px;
		background: color-mix(in srgb, var(--bg-elev) 60%, black);
	}
	.scroll {
		display: grid;
		gap: 4px;
		padding: 6px 10px;
	}
	.row {
		display: block;
		width: var(--w);
		height: 4px;
		border-radius: 2px;
		background: color-mix(in srgb, var(--fg) 22%, transparent);
	}
	.row.yours {
		background: var(--hue);
	}
	/* A huge change flies past; help text drifts; a small one sits still. */
	.k-big .scroll {
		animation: skim 1.8s cubic-bezier(0.5, 0, 0.6, 1) forwards;
	}
	.k-big .row {
		animation: blur 1.8s forwards;
	}
	.k-help .scroll {
		animation: skim 1.9s ease-in-out forwards;
	}
	@keyframes skim {
		to {
			transform: translateY(calc(-8px * var(--rows) + 86px));
		}
	}
	@keyframes blur {
		20%,
		80% {
			filter: blur(1.5px);
		}
	}
	.reader {
		position: absolute;
		left: 4px;
		right: 4px;
		top: 3px;
		height: 10px;
		border: 1px solid var(--palette-amber);
		border-radius: 3px;
		animation: read 1.8s steps(1) forwards;
	}
	@keyframes read {
		0% {
			transform: translateY(0);
		}
		20% {
			transform: translateY(8px);
		}
		40% {
			transform: translateY(16px);
		}
		60% {
			transform: translateY(24px);
		}
		80%,
		100% {
			transform: translateY(calc(8px * var(--at)));
			border-color: var(--palette-red);
		}
	}
	.stamp {
		justify-self: start;
		margin: 0;
		padding: 4px 12px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-green) 18%, transparent);
		color: var(--palette-green);
		font-size: 0.86rem;
		font-weight: 750;
	}
	.stamp.bad {
		background: color-mix(in srgb, var(--palette-red) 20%, transparent);
		color: var(--palette-red);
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
		.places {
			grid-template-columns: minmax(0, 1fr);
		}
		.place {
			min-height: 0;
		}
	}
</style>
