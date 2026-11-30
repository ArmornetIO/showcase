<script lang="ts">
	// Re-score a vendor against the risk appetite using what changed (Score
	// the Vendor), then decide what to do about it.
	import { Icon } from 'showcase';
	import { untrack } from 'svelte';
	import type { MiniGame } from '../data/types.js';

	type G = Extract<MiniGame, { kind: 'score' }>;
	let { g, onfinish }: { g: G; onfinish: (right: number, total: number) => void } = $props();

	let picks = $state<(number | null)[]>(untrack(() => g.factors.map(() => null)));
	let decision = $state<number | null>(null);
	let checked = $state(false);
	const total = $derived(picks.reduce<number>((s, p, i) => s + (p === null ? 0 : g.factors[i].options[p].points), 0));
	const max = $derived(g.factors.reduce((s, f) => s + Math.max(...f.options.map((o) => o.points)), 0));
	const was = $derived(g.factors.reduce((s, f) => s + (f.options.find((o) => o.text === f.was)?.points ?? Math.min(...f.options.map((o) => o.points))), 0));
	const ready = $derived(picks.every((p) => p !== null) && decision !== null);
	function check() {
		checked = true;
		const right = picks.filter((p, i) => p === g.factors[i].answer).length + (g.decide[decision!].good ? 1 : 0);
		onfinish(right, g.factors.length + 1);
	}
	const pct = (v: number) => `${Math.min(100, (v / max) * 100)}%`;
</script>

<div class="gauge">
	<div class="bar">
		<i class="fill" class:over={total > g.appetite} style:width={pct(total)}></i>
		<i class="line" style:left={pct(g.appetite)}><span>Appetite {g.appetite}</span></i>
		<i class="was" style:left={pct(was)}><span>Last spring</span></i>
	</div>
	<b class:over={total > g.appetite}>{total}</b>
</div>

<ol class="factors">
	{#each g.factors as f, i (i)}
		<li>
			<div class="head">
				<b>{f.label}</b>
				<small>Last spring: {f.was}</small>
			</div>
			<div class="opts">
				{#each f.options as o, k (k)}
					<button
						class="g-opt"
						class:on={picks[i] === k}
						class:right={checked && k === f.answer}
						class:wrong={checked && picks[i] === k && k !== f.answer}
						disabled={checked}
						onclick={() => (picks[i] = k)}
					>
						<span>{o.text}</span><span class="pts">+{o.points}</span>
					</button>
				{/each}
			</div>
			{#if checked}<p class="g-why" class:good={picks[i] === f.answer}>{f.why}</p>{/if}
		</li>
	{/each}
</ol>

<section class="decide">
	<span class="kicker">Your call</span>
	<ul class="g-list">
		{#each g.decide as d, k (k)}
			<li>
				<button class="g-opt" class:on={decision === k} class:right={checked && d.good} class:wrong={checked && decision === k && !d.good} disabled={checked} onclick={() => (decision = k)}>
					<Icon name={decision === k ? 'check-circle-2' : 'circle'} size={15} /><span>{d.text}</span>
				</button>
				{#if checked && (decision === k || d.good)}<p class="g-why" class:good={d.good}>{d.why}</p>{/if}
			</li>
		{/each}
	</ul>
</section>

{#if !checked}
	<div class="g-actions">
		<button class="btn primary" disabled={!ready} onclick={check}>Submit the reassessment</button>
	</div>
{/if}

<style>
	.gauge {
		position: sticky;
		top: -2px;
		z-index: 1;
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
		gap: 14px;
		padding: 18px 4px 22px;
		background: #0a0e15;
	}
	.bar {
		position: relative;
		height: 12px;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.07);
	}
	.fill {
		position: absolute;
		inset: 0 auto 0 0;
		border-radius: 999px;
		background: #4ade80;
		transition: width 0.3s;
	}
	.fill.over {
		background: #f87171;
	}
	.line,
	.was {
		position: absolute;
		top: -6px;
		bottom: -6px;
		width: 2px;
		background: #f5c451;
	}
	.was {
		background: rgba(255, 255, 255, 0.35);
	}
	.line span,
	.was span {
		position: absolute;
		top: 22px;
		left: 50%;
		translate: -50% 0;
		white-space: nowrap;
		font: 600 0.6rem/1 var(--mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: #f5c451;
	}
	.was span {
		top: -14px;
		color: #8da0ab;
	}
	.gauge b {
		font: 700 1.6rem/1 var(--mono);
		color: #4ade80;
	}
	.gauge b.over {
		color: #f87171;
	}
	.factors {
		display: grid;
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.head b {
		font-size: 0.9rem;
		color: #fff;
	}
	.head small {
		display: block;
		font-size: 0.74rem;
		color: #8da0ab;
	}
	.opts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
		gap: 6px;
		margin-top: 6px;
	}
	.pts {
		margin-left: auto;
		font: 600 0.72rem/1 var(--mono);
		color: #8da0ab;
	}
	.decide {
		margin-top: 16px;
	}
	.decide .g-list {
		margin-top: 6px;
	}
</style>
