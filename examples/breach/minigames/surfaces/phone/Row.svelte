<script lang="ts">
	// One settings row: a label with an optional grey line under it, and what
	// sits at its end (a switch, a check). A button when it does something.
	import type { Snippet } from 'svelte';

	let {
		label,
		sub,
		onclick,
		role,
		checked,
		disabled = false,
		end
	}: {
		label: string;
		sub?: string;
		onclick?: () => void;
		role?: 'radio' | 'switch';
		checked?: boolean;
		disabled?: boolean;
		end?: Snippet;
	} = $props();
</script>

{#snippet body()}
	<span class="text">{label}{#if sub}<small>{sub}</small>{/if}</span>
	{@render end?.()}
{/snippet}

{#if onclick}
	<button class="row" type="button" {role} aria-checked={role ? checked : undefined} {disabled} {onclick}
		>{@render body()}</button
	>
{:else}
	<div class="row">{@render body()}</div>
{/if}

<style>
	.row {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		min-height: 44px;
		padding: 0 14px;
		border: 0;
		border-bottom: 1px solid var(--app-line);
		background: none;
		color: var(--app-fg);
		font: inherit;
		text-align: left;
	}
	.row:last-child {
		border-bottom: 0;
	}
	button.row {
		cursor: pointer;
	}
	button.row:disabled {
		cursor: default;
	}
	.row :global(svg) {
		color: var(--app-accent);
	}
	.text {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	small {
		font-size: 0.74rem;
		color: var(--app-dim);
	}
</style>
