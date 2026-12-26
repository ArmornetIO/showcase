<script lang="ts">
	// The end of every mini game: the result, how it plays out in real life, and
	// one thing to do today. That last part is what a student should carry out
	// of the room, so it is the one thing that stands out.
	import type { Snippet } from 'svelte';
	import { Icon } from 'showcase';

	interface Props {
		headline: string;
		score: string;
		realLife: string;
		action: string;
		onreplay: () => void;
		children?: Snippet;
	}
	let { headline, score, realLife, action, onreplay, children }: Props = $props();
</script>

<section class="debrief">
	<span class="kicker">Debrief</span>
	<h2>{headline}</h2>
	<p class="score">{score}</p>
	{@render children?.()}
	<div>
		<span class="label">In real life</span>
		<p>{realLife}</p>
	</div>
	<div class="action">
		<span class="label"><Icon name="flag" size={12} />One thing to do today</span>
		<p>{action}</p>
	</div>
	<button class="again" onclick={onreplay}><Icon name="rotate-ccw" size={14} />Play again</button>
</section>

<style>
	.debrief {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 16px;
		max-width: 720px;
	}
	/* Its own blocks and the game's extra both span the column. */
	.debrief > :global(div) {
		width: 100%;
	}
	.kicker {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--tone) 80%, var(--fg));
	}
	.kicker::before {
		content: '';
		width: 14px;
		height: 1.5px;
		background: var(--tone);
	}
	h2 {
		margin: 0;
		font-size: clamp(1.8rem, 5cqi, 2.8rem);
		font-weight: 650;
		font-style: italic;
		text-transform: uppercase;
		letter-spacing: -0.01em;
		line-height: 1;
	}
	.score {
		margin: -6px 0 0;
		color: var(--fg-muted);
	}
	.label {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	p {
		margin: 6px 0 0;
		font-size: 0.92rem;
		line-height: 1.55;
	}
	.action {
		padding: 14px 16px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-accent);
		background: var(--accent-faint);
	}
	.action .label {
		color: var(--tone);
	}
	.again {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 11px 20px;
		border-radius: 999px;
		border: 0;
		background: var(--tone);
		color: var(--text-onaccent);
		font: inherit;
		font-weight: 700;
		font-size: 0.88rem;
		cursor: pointer;
		box-shadow: 0 8px 24px -8px var(--tone);
	}
</style>
