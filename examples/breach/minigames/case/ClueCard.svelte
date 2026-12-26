<script lang="ts">
	// One clue on the case board: closed until examined, then its raw lines and
	// what they show. Once the questions start, only examined clues stay, with
	// their finding and not their lines, so the board reads as a summary.
	import { Icon } from 'showcase';
	import IconTile from '../parts/IconTile.svelte';
	import type { Clue } from '../rounds.gen.js';

	let {
		clue,
		seen,
		solving,
		big = false,
		onopen
	}: { clue: Clue; seen: boolean; solving: boolean; big?: boolean; onopen: () => void } = $props();
</script>

<button class="clue" class:seen class:big onclick={onopen} disabled={solving}>
	<span class="c-head">
		<IconTile><Icon name={clue.icon} size={15} /></IconTile>
		<span class="c-title"><small>{clue.kind}</small><b>{clue.title}</b></span>
		{#if !seen}<span class="tag">Examine</span>{/if}
	</span>
	{#if seen && !solving}
		<span class="lines"
			>{#each clue.lines as l, j (j)}<span>{l}</span>{/each}</span
		>
	{/if}
	{#if seen}<span class="finding"><Icon name="search" size={12} />{clue.finding}</span>{/if}
</button>

<style>
	.clue {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 12px;
		border-radius: var(--radius-surface);
		border: 1px dashed var(--border-strong);
		background: var(--surface-raised);
		color: var(--fg);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.clue:hover:not(:disabled) {
		border-color: var(--accent);
	}
	.clue.seen {
		border-style: solid;
		cursor: default;
	}
	.clue:disabled {
		cursor: default;
	}
	.c-head {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.c-title {
		flex: 1;
		display: flex;
		flex-direction: column;
	}
	.c-title small {
		font-family: var(--mono);
		font-size: 0.66rem;
		color: var(--fg-dim);
	}
	.c-title b {
		font-size: 0.9rem;
	}
	.big .c-title b {
		font-size: 1rem;
	}
	.lines {
		display: flex;
		flex-direction: column;
		gap: 3px;
		padding: 9px 10px;
		border-radius: 6px;
		background: var(--bg-elev);
		font-family: var(--mono);
		font-size: 0.74rem;
		line-height: 1.45;
		color: var(--fg-muted);
		overflow-wrap: anywhere;
	}
	.finding {
		display: flex;
		gap: 6px;
		align-items: flex-start;
		font-size: 0.82rem;
		font-weight: 600;
		color: var(--accent);
	}
	.finding :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
	}
	.tag {
		padding: 0.15rem 0.5rem;
		border-radius: 999px;
		border: 1px solid var(--border-strong);
		font-size: 0.7rem;
		font-weight: 600;
		color: var(--fg-muted);
		white-space: nowrap;
	}
</style>
