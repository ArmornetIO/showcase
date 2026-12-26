<script lang="ts">
	// A note or card in the room, with where it was found in small caps.
	import type { Snippet } from 'svelte';

	let { label, children }: { label: string; children: Snippet } = $props();
</script>

<div class="paper">
	<small>{label}</small>
	{@render children()}
</div>

<style>
	.paper {
		padding: 16px 18px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-strong);
		background: var(--surface-raised);
	}
	small {
		display: block;
		font-family: var(--mono);
		font-size: 0.62rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
</style>
