<script lang="ts">
	// A phone settings page: the back link, an optional large title, then its
	// groups. Reads the palette Phone declares.
	import type { Snippet } from 'svelte';
	import { Icon } from 'showcase';

	let { back, title, children }: { back: string; title?: string; children: Snippet } = $props();
</script>

<div class="settings">
	<span class="back"><Icon name="chevron-left" size={20} />{back}</span>
	{#if title}<h3>{title}</h3>{/if}
	{@render children()}
</div>

<style>
	.settings {
		display: flex;
		flex-direction: column;
		padding: 0 14px 18px;
		font-size: 0.92rem;
	}
	.back {
		display: inline-flex;
		align-items: center;
		margin: 4px 0 2px -6px;
		color: var(--app-accent);
	}
	h3 {
		margin: 4px 2px 12px;
		font-size: 1.75rem;
		font-weight: 700;
	}
</style>
