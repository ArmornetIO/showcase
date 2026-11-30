<script lang="ts">
	// The frame every simulation shares with Should This Install?: a title and
	// meters along the top, a timer bar, a slim row of how to play, the game
	// itself, and a result with what it taught. No start screen: the card on
	// the board already explained the game, so it opens straight into play.
	import type { Snippet } from 'svelte';
	import { Icon } from 'showcase';

	interface Props {
		tone: string;
		kicker: string;
		title: string;
		stage: 'play' | 'done';
		meters?: { label: string; value: string | number; low?: boolean }[];
		/** Timer, 0..1. Shown while playing. */
		pct?: number;
		how: string[];
		/** What gives this player extra time. */
		edges?: string[];
		seconds: number;
		baseSeconds: number;
		result?: { won: boolean; headline: string; text: string };
		ondone: () => void;
		children: Snippet;
		recap?: Snippet;
	}
	let {
		tone,
		kicker,
		title,
		stage,
		meters = [],
		pct,
		how,
		edges = [],
		seconds,
		baseSeconds,
		result,
		ondone,
		children,
		recap
	}: Props = $props();

</script>

<div class="sim" style="--tone:{tone}">
	<header class="top">
		<div>
			<span class="kicker">{kicker}</span>
			<h1>{title}</h1>
		</div>
		{#if meters.length}
			<div class="meters">
				{#each meters as m (m.label)}
					<span class:low={m.low}><em>{m.label}</em><b>{m.value}</b></span>
				{/each}
			</div>
		{/if}
		{#if stage === 'play' && pct !== undefined}
			<div class="bar"><i style="transform:scaleX({pct})"></i></div>
		{/if}
	</header>

	{#if stage === 'play'}
		<ol class="how">
			{#each how as h, i (i)}<li><span>{i + 1}</span>{h}</li>{/each}
			{#if edges.length}<li class="edge"><Icon name="zap" size={12} />{edges.join(' and ')}: +{seconds - baseSeconds}s</li>{/if}
		</ol>
		{@render children()}
	{:else if result}
		<section class="done">
			<span class="kicker">{result.won ? 'Won' : 'Not this time'}</span>
			<h2>{result.headline}</h2>
			<p class="lead">{result.text}</p>
			{@render recap?.()}
			<div class="go">
				<button class="btn primary lg" onclick={ondone}>Back to the board</button>
			</div>
		</section>
	{/if}
</div>

<style>
	.sim {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 18px;
		width: min(1120px, 100%);
		margin: 0 auto;
		padding: 24px 28px 32px;
		box-sizing: border-box;
	}
	.top {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: end;
		gap: 12px 20px;
	}
	.kicker {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-family: var(--mono);
		font-size: 0.7rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--tone) 80%, white);
	}
	.kicker::before {
		content: '';
		width: 14px;
		height: 1.5px;
		background: var(--tone);
	}
	h1,
	h2 {
		margin: 6px 0 0;
		font-size: clamp(1.8rem, 4vw, 2.6rem);
		font-weight: 650;
		font-style: italic;
		text-transform: uppercase;
		letter-spacing: -0.01em;
		line-height: 1;
	}
	.meters {
		display: flex;
		gap: 8px;
	}
	.meters span {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 76px;
		padding: 8px 10px;
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid rgba(255, 255, 255, 0.08);
	}
	.meters em {
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #8fa0a8;
		white-space: nowrap;
	}
	.meters b {
		font-size: 1.3rem;
		font-variant-numeric: tabular-nums;
	}
	.meters .low b {
		color: #fda4af;
	}
	.bar {
		grid-column: 1 / -1;
		height: 4px;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.08);
		overflow: hidden;
	}
	.bar i {
		display: block;
		height: 100%;
		background: var(--tone);
		transform-origin: left;
		transition: transform 100ms linear;
	}
	.done {
		display: flex;
		flex-direction: column;
		gap: 16px;
		max-width: 760px;
	}
	.lead {
		margin: 0;
		font-size: 1.05rem;
		line-height: 1.5;
		color: #e6eef1;
	}
	/* How to play, as one slim row above the game. */
	.how {
		list-style: none;
		margin: -4px 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 6px 16px;
	}
	.how li {
		display: flex;
		align-items: flex-start;
		gap: 7px;
		flex: 1 1 0;
		min-width: 220px;
		font-size: 0.76rem;
		line-height: 1.4;
		color: #aab8bf;
	}
	.how li span {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 17px;
		height: 17px;
		border-radius: 5px;
		background: color-mix(in srgb, var(--tone) 18%, transparent);
		color: var(--tone);
		font-family: var(--mono);
		font-size: 0.62rem;
		font-weight: 800;
	}
	.how li.edge {
		flex: 0 0 auto;
		min-width: 0;
		align-items: center;
		color: #f5c451;
	}
	.go {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 16px;
	}
	@media (max-width: 760px) {
		.sim {
			padding: 18px 16px 24px;
		}
		.top {
			grid-template-columns: 1fr;
		}
	}
</style>
