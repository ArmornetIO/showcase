<script lang="ts">
	// One rounded group of rows, with the small caps label above it and the
	// grey note below, the way a phone's settings lay them out.
	import type { Snippet } from 'svelte';

	let {
		label,
		foot,
		role,
		children
	}: { label?: string; foot?: string; role?: 'radiogroup'; children: Snippet } = $props();
</script>

{#if label}<p class="label">{label}</p>{/if}
<div class="group" {role} aria-label={role ? label : undefined}>{@render children()}</div>
{#if foot}<p class="foot">{foot}</p>{/if}

<style>
	.label {
		margin: 16px 14px 6px;
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.02em;
		color: var(--app-dim);
	}
	.foot {
		margin: 6px 14px 0;
		font-size: 0.74rem;
		line-height: 1.4;
		color: var(--app-dim);
	}
	.group {
		display: flex;
		flex-direction: column;
		border-radius: 12px;
		background: var(--app-group);
		overflow: hidden;
	}
</style>
