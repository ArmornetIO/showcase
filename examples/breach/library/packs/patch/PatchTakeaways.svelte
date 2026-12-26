<script lang="ts">
	// The debrief's comparison with a plan that just followed the score, and
	// the three rules of thumb to leave with.
	import { Icon } from 'showcase';
	import IconTile from '../../../minigames/parts/IconTile.svelte';
	import { PATCH } from './patch.gen.js';

	let {
		plan,
		stops,
		hits,
		stopped
	}: {
		/** What the score-only plan patched, as a phrase. */
		plan: string;
		stops: number;
		hits: number;
		stopped: number;
	} = $props();
</script>

<p class="compare">
	<Icon name="bar-chart-2" size={14} />A plan that just followed the score would have patched the {plan} and stopped {stops}
	of {hits} weekend attacks. You stopped {stopped}.
</p>
<ol class="takeaways">
	{#each PATCH.takeaways as t (t.title)}
		<li>
			<IconTile><Icon name={t.icon} size={16} /></IconTile>
			<span><b>{t.title}</b><small>{t.text}</small></span>
		</li>
	{/each}
</ol>

<style>
	.compare {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		margin: 0;
		font-size: 0.88rem;
		line-height: 1.5;
		color: var(--fg-muted);
	}
	.compare :global(svg) {
		flex-shrink: 0;
		margin-top: 4px;
		color: var(--tone);
	}
	.takeaways {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 10px;
		width: 100%;
	}
	.takeaways li {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 12px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border);
		background: var(--surface-raised);
	}
	.takeaways b {
		display: block;
		font-size: 0.88rem;
	}
	.takeaways small {
		font-size: 0.78rem;
		line-height: 1.4;
		color: var(--fg-muted);
	}
	@container player (max-width: 860px) {
		.takeaways {
			grid-template-columns: 1fr;
		}
	}
</style>
