<script lang="ts">
	// The worm's first step, the insider's side of Sort the mail: the parcel
	// gets a label copied from a delivery the office is expecting. The two
	// wrong labels are the ones the mail sorter is taught to report.
	import TaskFrame from './TaskFrame.svelte';
	import { TASK_INFO } from './info.js';
	import { makeRng, shuffle } from '../../internal/deck.js';
	import type { TaskGameProps, TaskResult } from './types.js';

	let { onfinish, frozen = false, seed = 0 }: TaskGameProps = $props();
	const info = TASK_INFO.drop;

	// Each supplier with the misspelling a forger would print.
	const VENDORS: [string, string][] = [
		['Brightwell Supply', 'Brightwel Supply'],
		['Osprey Drives', 'Ospray Drives'],
		['Halden Print', 'Haldan Print'],
		['Pinecrest Cable', 'Pinecrst Cable'],
		['Larkspur Office', 'Larkspurr Office'],
		['Corvane Systems', 'Corvanne Systems']
	];
	const TEAMS = ['Facilities', 'Data center', 'Developers'];

	type Kind = 'ok' | 'twin' | 'order' | 'stranger';
	interface Label {
		from: string;
		order: string;
		team: string;
		kind: Kind;
	}

	function deal(n: number) {
		const rng = makeRng(n * 7919 + 11);
		const vendors = shuffle(VENDORS, rng);
		const orders: string[] = [];
		while (orders.length < 5) {
			const o = String(4400 + Math.floor(rng() * 99));
			if (!orders.includes(o)) orders.push(o);
		}
		const team = () => TEAMS[Math.floor(rng() * TEAMS.length)];
		const list = vendors.slice(0, 3).map(([from, twin], i) => ({ from, twin, order: orders[i], team: team() }));
		const target = list[Math.floor(rng() * list.length)];
		const other = list.find((d) => d !== target)!;
		const all: Label[] = [
			{ from: target.from, order: target.order, team: target.team, kind: 'ok' },
			{ from: target.twin, order: target.order, team: target.team, kind: 'twin' },
			{ from: other.from, order: orders[3], team: other.team, kind: 'order' },
			{ from: vendors[3][0], order: orders[4], team: team(), kind: 'stranger' }
		];
		// Each round leaves one kind of wrong label out, so replays differ.
		const skip = 1 + (n % 3);
		return { list, target, labels: shuffle(all.filter((_, i) => i !== skip), rng) };
	}

	let round = $state(0);
	let result = $state<TaskResult | null>(null);
	let picked = $state(-1);
	/** 0 picking, 1 the parcel goes on the shelf, 2 reception checks it. */
	let stage = $state(0);
	const deck = $derived(deal(seed + round));
	const label = $derived(picked >= 0 ? deck.labels[picked] : null);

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

	function line(l: Label): TaskResult {
		const t = deck.target;
		if (l.kind === 'ok') return { ok: true, line: `Unnoticed. The label copied order ${l.order} from ${l.from}, a delivery due today, so your parcel looked like any other.` };
		if (l.kind === 'twin') return { ok: false, line: `Reported. "${l.from}" isn't on today's list: the real supplier is ${t.from}.` };
		if (l.kind === 'order') return { ok: false, line: `Reported. Order ${l.order} isn't on today's list, so nobody was expecting this parcel.` };
		return { ok: false, line: `Reported. Nobody ordered anything from ${l.from} today, so the parcel went to security.` };
	}

	function place() {
		if (!label || stage || result) return;
		const r = line(label);
		stage = 1;
		later(800, () => (stage = 2));
		later(2000, () => finish(r));
	}

	function onkey(e: KeyboardEvent) {
		if (stage) return;
		const n = Number(e.key);
		if (n >= 1 && n <= deck.labels.length) picked = n - 1;
		else if (e.key === 'Enter' && (e.target === e.currentTarget || (e.target as HTMLElement).getAttribute('aria-pressed') === 'true')) place();
		else return;
		e.preventDefault();
	}

	const matched = $derived(stage === 2 && label?.kind === 'ok');
</script>

{#key round}
	<TaskFrame {info} seconds={30} keys="1–3 label · Enter put on shelf" {frozen} {result} onexpire={() => finish({ ok: false, line: 'Out of time. Standing at the delivery shelf holding a parcel for this long started to look odd.' })} onagain={again}>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div class="game" tabindex="0" role="application" aria-label="Drop the parcel" onkeydown={onkey}>
			<div class="layout">
				<section class="list" aria-label="Today's deliveries">
					<p class="cap">Today's deliveries</p>
					<ul>
						{#each deck.list as d (d.from)}
							<li class:match={matched && d === deck.target}>
								<span class="who">{d.from}</span>
								<span class="meta">Order {d.order} · for {d.team}</span>
							</li>
						{/each}
					</ul>
				</section>

				<svg class="shelf s{stage}" viewBox="0 0 240 120" aria-hidden="true">
					<rect class="plank" x="6" y="96" width="228" height="7" rx="2" />
					<rect class="box" x="16" y="56" width="46" height="40" rx="3" />
					<rect class="box" x="68" y="70" width="34" height="26" rx="3" />
					{#if !stage}<text class="hint" x="202" y="62">the worm's parcel</text>{/if}
					<g class="parcel">
						<rect class="box mine" x="0" y="0" width="52" height="38" rx="3" />
						<rect class="tag" x="8" y="10" width="36" height="18" rx="1.5" />
						{#if label}
							<line x1="12" y1="15" x2="38" y2="15" />
							<line x1="12" y1="20" x2="32" y2="20" />
						{/if}
					</g>
					{#if stage === 2}
						<g class="verdict" class:bad={!matched}>
							<circle cx="148" cy="30" r="13" />
							<path d={matched ? 'M141 30 l5 5 l9 -10' : 'M142 24 l12 12 M154 24 l-12 12'} />
						</g>
					{/if}
				</svg>
			</div>

			<p class="cap">Pick a label for the parcel with the USB stick</p>
			<div class="labels">
				{#each deck.labels as l, i (l.kind)}
					<button type="button" class="label" class:on={picked === i} aria-pressed={picked === i} disabled={stage > 0} onclick={() => (picked = i)}>
						<span class="n">{i + 1}</span>
						<span class="k">From</span><span class="v from">{l.from}</span>
						<span class="k">Order</span><span class="v">{l.order}</span>
						<span class="k">For</span><span class="v">{l.team}</span>
					</button>
				{/each}
			</div>

			<div class="actions">
				<p class="status" aria-live="polite">{stage === 1 ? 'Putting it on the shelf…' : stage === 2 ? 'Reception checks the label against today’s list…' : ''}</p>
				<button type="button" class="go" disabled={!label || stage > 0} onclick={place}>Put it on the shelf</button>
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
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 240px;
		gap: 16px;
		align-items: center;
	}
	.cap {
		margin: 0 0 6px;
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-muted);
	}
	ul {
		display: grid;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 2px 12px;
		padding: 7px 10px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-sm);
		background: var(--bg-elev);
		transition:
			border-color 0.3s,
			background 0.3s;
	}
	li.match {
		border-color: var(--palette-green);
		background: color-mix(in srgb, var(--palette-green) 12%, var(--bg-elev));
	}
	.who {
		font-size: 0.86rem;
		font-weight: 650;
	}
	.meta {
		font-size: 0.78rem;
		color: var(--fg-muted);
	}
	.shelf {
		width: 100%;
		height: auto;
		max-height: 130px;
	}
	.plank {
		fill: color-mix(in srgb, var(--fg-muted) 55%, var(--bg));
	}
	.box {
		fill: color-mix(in srgb, #c49a6c 70%, var(--bg));
	}
	.box.mine {
		fill: color-mix(in srgb, #c49a6c 85%, var(--hue));
		stroke: var(--hue);
		stroke-width: 1.5;
	}
	.tag {
		fill: #ece6d8;
	}
	.hint {
		fill: var(--fg-muted);
		font-size: 9px;
		text-anchor: middle;
	}
	.parcel line {
		stroke: #6d675b;
		stroke-width: 2;
	}
	.parcel {
		transform: translate(176px, 8px);
		transition: transform 0.7s cubic-bezier(0.3, 0.7, 0.3, 1);
	}
	.s1 .parcel,
	.s2 .parcel {
		transform: translate(122px, 58px);
	}
	.verdict circle {
		fill: color-mix(in srgb, var(--palette-green) 25%, var(--bg));
		stroke: var(--palette-green);
		stroke-width: 2;
	}
	.verdict path {
		fill: none;
		stroke: var(--palette-green);
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.verdict.bad circle {
		fill: color-mix(in srgb, var(--palette-red) 25%, var(--bg));
		stroke: var(--palette-red);
	}
	.verdict.bad path {
		stroke: var(--palette-red);
	}
	.labels {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
	}
	.label {
		position: relative;
		display: grid;
		grid-template-columns: 46px minmax(0, 1fr);
		align-content: start;
		gap: 2px 6px;
		min-height: 76px;
		padding: 9px 22px 9px 10px;
		border: 2px solid transparent;
		border-radius: var(--r-sm);
		background: #ece6d8;
		color: #1b1a17;
		font: inherit;
		text-align: left;
		cursor: pointer;
		box-shadow: 0 2px 0 rgba(0, 0, 0, 0.35);
	}
	.label:not(:disabled):hover {
		border-color: color-mix(in srgb, var(--hue) 45%, transparent);
	}
	.label.on {
		border-color: var(--hue);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--hue) 30%, transparent);
	}
	.label:disabled {
		cursor: default;
	}
	.n {
		position: absolute;
		top: 6px;
		right: 8px;
		font-family: var(--mono);
		font-size: 0.62rem;
		color: #6d675b;
	}
	.k {
		font-size: 0.68rem;
		color: #6d675b;
		line-height: 1.5;
	}
	.v {
		font-size: 0.8rem;
		line-height: 1.35;
	}
	.v.from {
		font-weight: 700;
	}
	.actions {
		display: flex;
		align-items: center;
		justify-content: flex-end;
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
		.layout {
			grid-template-columns: minmax(0, 1fr);
		}
		.shelf {
			max-height: 100px;
		}
		.labels {
			grid-template-columns: minmax(0, 1fr);
		}
		.label {
			min-height: 0;
		}
		.actions {
			flex-wrap: wrap;
		}
	}
</style>
