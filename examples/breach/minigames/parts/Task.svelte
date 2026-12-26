<script lang="ts">
	// One paragraph of what the student is asked to do. `small` is the aside
	// under it: how to answer, or what the screen now shows.
	import type { Snippet } from 'svelte';

	let { small = false, children }: { small?: boolean; children: Snippet } = $props();
</script>

<p class:small>{@render children()}</p>

<style>
	p {
		margin: 0;
		font-size: 0.95rem;
		line-height: 1.55;
	}
	.small {
		font-size: 0.86rem;
		color: var(--fg-muted);
	}
</style>
