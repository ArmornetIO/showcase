<script lang="ts">
	// Re-score a vendor against the risk appetite (Score the Vendor): each
	// factor is a shared steps round whose options add points, then one more
	// step decides what to do. The gauge is this floor's own: it moves as each
	// factor is answered, against the appetite and last spring's total.
	import Steps from '../../minigames/steps/Steps.svelte';
	import Why from '../../minigames/parts/Why.svelte';
	import { judgeSteps } from '../../minigames/judge.js';
	import type { StepsVerdict } from '../../minigames/round.js';
	import type { Step } from '../../minigames/rounds.gen.js';
	import type { Factor } from '../data/types.js';

	let {
		score,
		onfinish
	}: { score: { appetite: number; factors: Factor[]; decide: Step }; onfinish: (right: number, total: number) => void } =
		$props();

	let picks = $state<(number | null)[]>([]);
	let verdicts = $state<(StepsVerdict | null)[]>([]);
	let decided = $state<StepsVerdict | null>(null);

	const pts = (f: Factor, i: number | null | undefined) => (i == null ? 0 : f.points[i]);
	const total = $derived(score.factors.reduce((s, f, i) => s + pts(f, picks[i]), 0));
	const max = $derived(score.factors.reduce((s, f) => s + Math.max(...f.points), 0));
	const was = $derived(
		score.factors.reduce((s, f) => {
			const k = f.step.options.findIndex((o) => o.text === f.was);
			return s + (k >= 0 ? f.points[k] : Math.min(...f.points));
		}, 0)
	);
	const scored = $derived(score.factors.every((_, i) => verdicts[i]));
	const pct = (v: number) => `${Math.min(100, (v / max) * 100)}%`;

	function answer(i: number, p: number[]) {
		picks[i] = p[0];
		verdicts[i] = judgeSteps(score.factors[i].step, p).verdict;
	}
	function decide(p: number[]) {
		decided = judgeSteps(score.decide, p).verdict;
		const right = verdicts.filter((v) => v?.ok).length + (decided.ok ? 1 : 0);
		onfinish(right, score.factors.length + 1);
	}
</script>

<div class="gauge">
	<div class="bar">
		<i class="fill" class:over={total > score.appetite} style:width={pct(total)}></i>
		<i class="line" style:left={pct(score.appetite)}><span>Appetite {score.appetite}</span></i>
		<i class="was" style:left={pct(was)}><span>Last spring</span></i>
	</div>
	<b class:over={total > score.appetite}>{total}</b>
</div>

<ol class="factors">
	{#each score.factors as f, i (i)}
		<li>
			<small>Last spring: {f.was} · options add {f.points.join(' / ')}</small>
			<Steps item={f.step} verdict={verdicts[i] ?? null} oncommit={(p) => answer(i, p)} />
			{#if verdicts[i]}<Why good={verdicts[i]?.ok}>{f.step.lesson}</Why>{/if}
		</li>
	{/each}
</ol>

{#if scored}
	<section class="decide">
		<Steps item={score.decide} verdict={decided} oncommit={decide} />
	</section>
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
		background: var(--surface-strong);
	}
	.bar {
		position: relative;
		height: 12px;
		border-radius: 999px;
		background: var(--surface-raised);
	}
	.fill {
		position: absolute;
		inset: 0 auto 0 0;
		border-radius: 999px;
		background: var(--good);
		transition: width 0.3s;
	}
	.fill.over {
		background: var(--bad);
	}
	.line,
	.was {
		position: absolute;
		top: -6px;
		bottom: -6px;
		width: 2px;
		background: var(--accent);
	}
	.was {
		background: var(--border-strong);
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
		color: var(--accent);
	}
	.was span {
		top: -14px;
		color: var(--fg-muted);
	}
	.gauge b {
		font: 700 1.6rem/1 var(--mono);
		color: var(--good);
	}
	.gauge b.over {
		color: var(--bad);
	}
	.factors {
		display: grid;
		gap: 18px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.factors small {
		display: block;
		margin-bottom: 4px;
		font-size: 0.74rem;
		color: var(--fg-muted);
	}
	.decide {
		margin-top: 18px;
	}
</style>
