<script lang="ts">
	// A web page as the phone shows it: light, a heading, its lines, and the
	// page's own big button in its brand colour. `warning` is the browser's
	// dark certificate-warning page instead.
	import type { Snippet } from 'svelte';
	import { Icon } from 'showcase';

	let {
		title,
		lines = [],
		button,
		color = 'var(--palette-orange)',
		warning = false,
		head,
		children
	}: {
		title: string;
		lines?: string[];
		button?: string;
		color?: string;
		warning?: boolean;
		/** Above the heading: a brand bar or a logo. */
		head?: Snippet;
		/** Below the lines (fields, fine print); on a warning, under the button. */
		children?: Snippet;
	} = $props();
</script>

<div class="page" class:warning style:--c={warning ? 'var(--app-accent)' : color}>
	{#if warning}<span class="big"><Icon name="alert-triangle" size={34} /></span>{/if}
	{@render head?.()}
	<h4>{title}</h4>
	{#each lines as l (l)}<p>{l}</p>{/each}
	{#if !warning}{@render children?.()}{/if}
	{#if button}<span class="button">{button}</span>{/if}
	<!-- The warning page's way past it sits under its button, small, as browsers draw it. -->
	{#if warning}{@render children?.()}{/if}
</div>

<style>
	.page {
		--page-ink: color-mix(in srgb, var(--palette-zinc) 15%, black);
		--page-soft: color-mix(in srgb, var(--palette-zinc) 70%, black);
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 18px 18px 22px;
		background: white;
		color: var(--page-ink);
		font-size: 0.84rem;
	}
	h4 {
		margin: 0;
		font-size: 1.1rem;
		line-height: 1.25;
	}
	p {
		margin: 0;
		color: var(--page-soft);
		line-height: 1.45;
	}
	.button {
		align-self: stretch;
		margin-top: 4px;
		padding: 10px;
		border-radius: 10px;
		background: color-mix(in srgb, var(--c) 75%, black);
		color: white;
		font-weight: 700;
		text-align: center;
	}
	.warning {
		align-items: center;
		padding-top: 36px;
		background: var(--app-group);
		color: var(--app-fg);
		text-align: center;
	}
	.warning p {
		color: var(--app-dim);
	}
	.warning .button {
		background: var(--app-accent);
	}
	.big {
		color: var(--app-danger);
	}
</style>
