<script lang="ts">
	// The row under a round's answers: what's picked so far on the left, the
	// buttons that commit it on the right.
	import type { Snippet } from 'svelte';

	let { note, children }: { note?: string; children: Snippet } = $props();
</script>

<div class="actions">
	{#if note}<span class="note">{note}</span>{/if}
	{@render children()}
</div>

<style>
	.actions {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 12px;
		margin-top: 14px;
	}
	.note {
		margin-right: auto;
		font-size: 0.78rem;
		color: var(--fg-dim);
	}
</style>
