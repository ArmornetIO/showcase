<script lang="ts">
	// An icon on a small rounded tile, in the game's tone, or green or red when
	// it marks a right or wrong answer.
	import type { Snippet } from 'svelte';

	let { tone, children }: { tone?: 'good' | 'bad'; children: Snippet } = $props();
</script>

<span class="tile {tone ?? ''}">{@render children()}</span>

<style>
	.tile {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 36px;
		height: 36px;
		border-radius: var(--radius-control);
		background: var(--accent-faint-strong);
		color: var(--accent);
	}
	.good {
		background: color-mix(in srgb, var(--good) 18%, transparent);
		color: var(--good);
	}
	.bad {
		background: color-mix(in srgb, var(--bad) 16%, transparent);
		color: var(--bad);
	}
</style>
