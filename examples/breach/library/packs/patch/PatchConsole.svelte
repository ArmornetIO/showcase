<script lang="ts">
	// Northfield IT's Patch Center: a made-up IT tool in plain system type, so
	// it reads as software the student works in rather than part of the game.
	// It owns the tool's look, tables included, so every screen inside it
	// matches.
	import type { Snippet } from 'svelte';
	import { Icon } from 'showcase';

	let { crumb, children }: { crumb: string; children: Snippet } = $props();
</script>

<section class="console" aria-label="Northfield IT Patch Center">
	<header class="c-bar">
		<span class="c-brand"><Icon name="shield-check" size={15} />Northfield IT · Patch Center</span>
		<span class="c-crumb">{crumb}</span>
	</header>
	{@render children()}
</section>

<style>
	.console {
		--c-bg: color-mix(in srgb, var(--palette-slate) 10%, white);
		--c-panel: white;
		--c-fg: color-mix(in srgb, var(--palette-slate) 20%, black);
		--c-dim: color-mix(in srgb, var(--palette-slate) 70%, black);
		--c-line: color-mix(in srgb, var(--palette-slate) 25%, white);
		--c-accent: color-mix(in srgb, var(--palette-teal) 45%, black);
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-strong);
		background: var(--c-bg);
		color: var(--c-fg);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		font-size: 0.8rem;
		overflow: hidden;
		min-width: 0;
	}
	.c-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		flex-wrap: wrap;
		padding: 9px 14px;
		background: color-mix(in srgb, var(--palette-teal) 30%, black);
		color: white;
	}
	.c-brand {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		font-weight: 700;
	}
	.c-crumb {
		font-size: 0.74rem;
		opacity: 0.8;
	}
	/* The tool's tables, shared by the Friday and Monday lists. */
	.console :global(.t-wrap) {
		overflow-x: auto;
		background: var(--c-panel);
	}
	.console :global(.grid) {
		width: 100%;
		min-width: 640px;
		border-collapse: collapse;
	}
	.console :global(.grid th) {
		padding: 7px 8px;
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
		border-bottom: 1px solid var(--c-line);
		font-size: 0.68rem;
		font-weight: 600;
		text-align: left;
		color: var(--c-dim);
		white-space: nowrap;
	}
	.console :global(.grid td) {
		padding: 6px 8px;
		border-bottom: 1px solid var(--c-line);
		vertical-align: middle;
	}
	.console :global(.grid tr.on) {
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
	}
	.console :global(.grid tr.hinted) {
		background: color-mix(in srgb, var(--palette-amber) 20%, white);
	}
	.console :global(.grid .num) {
		text-align: right;
	}
	.console :global(.dev) {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
	}
	.console :global(.dev svg) {
		flex-shrink: 0;
		color: var(--c-dim);
	}
	.console :global(.dev b) {
		display: block;
		font-weight: 600;
	}
	.console :global(.dev small) {
		display: block;
		font-size: 0.68rem;
		color: var(--c-dim);
	}
	.console :global(.atk) {
		font-weight: 700;
		color: color-mix(in srgb, var(--palette-rose) 45%, black);
		white-space: nowrap;
	}
	.console :global(.dim) {
		color: var(--c-dim);
		white-space: nowrap;
	}
</style>
