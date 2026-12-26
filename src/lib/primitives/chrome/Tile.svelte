<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon, { type IconName } from '../../icons/Icon.svelte';

	export type TileVariant = 'accent' | 'cyan' | 'emerald' | 'blue' | 'amber' | 'red';

	interface TileProps {
		tag?: string;
		title?: string;
		body?: string;
		href?: string;
		ctaLabel?: string;
		ctaHref?: string;
		variant?: TileVariant;
		/** Console-chip styling: cut-corner clip-path, sharp aesthetic. Default is rounded marketing tile. */
		chip?: boolean;
		/** Drawn in a bordered square above the title. */
		icon?: IconName;
		/** A number the tile is about (articles in a topic, agents in a group), set large in the display face. */
		count?: number | string;
		/** The unit under `count`, in small capitals. */
		countLabel?: string;
		/**
		 * Makes the tile a button: for a tile that filters or selects rather than
		 * navigates. Ignored when `href` is set, which keeps the tile one target.
		 */
		onclick?: (e: MouseEvent) => void;
		/** The button form's toggle state, for a tile that is one of a set of filters. */
		pressed?: boolean;
		class?: string;
		children?: Snippet;
	}

	let {
		tag,
		title,
		body,
		href,
		ctaLabel,
		ctaHref,
		variant = 'accent',
		chip = false,
		icon,
		count,
		countLabel,
		onclick,
		pressed,
		class: cls = '',
		children
	}: TileProps = $props();

	// One token per variant; the tag ink, hover edge, glow and wash are all mixed
	// from it, so a variant cannot drift into a second, hand-typed colour.
	const MARK: Record<TileVariant, string> = {
		accent: 'var(--accent)',
		cyan: 'var(--palette-cyan)',
		emerald: 'var(--palette-emerald)',
		blue: 'var(--palette-blue)',
		amber: 'var(--palette-amber)',
		red: 'var(--palette-red)'
	};

	const element = $derived(href ? 'a' : onclick ? 'button' : 'div');
	const interactive = $derived(!!href || !!onclick);
	const hasHead = $derived(!!icon || count !== undefined);
</script>

{#snippet content()}
	{#if !chip}
		<span class="tile-corner tile-tl" aria-hidden="true"></span>
		<span class="tile-corner tile-tr" aria-hidden="true"></span>
	{/if}
	{#if hasHead}
		<span class="tile-head">
			{#if icon}
				<span class="tile-icon"><Icon name={icon} size={17} /></span>
			{/if}
			{#if count !== undefined}
				<span class="tile-count">
					<span class="tile-count-num">{count}</span>
					{#if countLabel}<span class="tile-count-label">{countLabel}</span>{/if}
				</span>
			{/if}
		</span>
	{/if}
	{#if tag}<span class="tile-tag">{tag}</span>{/if}
	{#if title}<h3 class="tile-title">{title}</h3>{/if}
	{#if body}<p class="tile-body">{body}</p>{/if}
	{#if children}{@render children()}{/if}
	{#if ctaLabel && ctaHref && !href}
		<a class="tile-cta" href={ctaHref}
			>{ctaLabel} <span class="tile-cta-arr" aria-hidden="true">→</span></a
		>
	{/if}
{/snippet}

{#if element === 'button'}
	<button
		type="button"
		aria-pressed={pressed}
		{onclick}
		class="tile tile-link {chip ? 'tile-chip' : ''} {pressed ? 'tile-pressed' : ''} {cls}"
		style:--tile-mark={MARK[variant]}
	>
		{@render content()}
	</button>
{:else}
	<svelte:element
		this={element}
		href={href ?? null}
		class="tile {interactive ? 'tile-link' : ''} {chip ? 'tile-chip' : ''} {cls}"
		style:--tile-mark={MARK[variant]}
	>
		{@render content()}
	</svelte:element>
{/if}

<style>
	.tile {
		position: relative;
		display: flex;
		flex-direction: column;
		width: 100%;
		padding: 1.5rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-surface);
		background: var(--bg-elev);
		/* A one-pixel highlight on the top edge: lit from above, not cut out flat. */
		box-shadow: inset 0 1px 0 color-mix(in srgb, var(--fg) 5%, transparent);
		color: inherit;
		font: inherit;
		text-align: left;
		text-decoration: none;
		transition:
			border-color 0.25s,
			background 0.25s,
			transform 0.25s,
			box-shadow 0.25s;
	}
	.tile-link {
		cursor: pointer;
	}
	.tile-link:hover {
		border-color: color-mix(in srgb, var(--tile-mark) 45%, transparent);
		background: color-mix(in srgb, var(--tile-mark) 4%, var(--bg-elev));
		transform: translateY(-2px);
		box-shadow:
			inset 0 1px 0 color-mix(in srgb, var(--fg) 6%, transparent),
			0 0 0 1px color-mix(in srgb, var(--tile-mark) 14%, transparent),
			0 22px 44px -22px color-mix(in srgb, var(--tile-mark) 50%, transparent);
	}
	.tile-link:focus-visible {
		outline: 2px solid var(--tile-mark);
		outline-offset: 2px;
	}
	/* Pressed is a chosen filter: the edge stays lit and a bar of the mark runs
	   along the top, so the choice is visible without hovering. */
	.tile-pressed {
		border-color: color-mix(in srgb, var(--tile-mark) 55%, transparent);
		background: color-mix(in srgb, var(--tile-mark) 7%, var(--bg-elev));
		box-shadow:
			inset 0 2px 0 var(--tile-mark),
			0 0 0 1px color-mix(in srgb, var(--tile-mark) 18%, transparent);
	}

	.tile-corner {
		position: absolute;
		width: 10px;
		height: 10px;
		border: 0 solid color-mix(in srgb, var(--tile-mark) 50%, transparent);
		pointer-events: none;
		transition:
			width 0.25s,
			height 0.25s,
			border-color 0.25s;
	}
	.tile-link:hover .tile-corner,
	.tile-pressed .tile-corner {
		width: 16px;
		height: 16px;
		border-color: var(--tile-mark);
	}
	.tile-tl {
		top: 10px;
		left: 10px;
		border-top-width: 1px;
		border-left-width: 1px;
	}
	.tile-tr {
		top: 10px;
		right: 10px;
		border-top-width: 1px;
		border-right-width: 1px;
	}

	/* ── Chip variant — console-style cut corners ─────────────────────────── */
	.tile-chip {
		border-radius: 0;
		clip-path: polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px);
	}

	/* ── Head: icon square and count ─────────────────────────────────────── */
	.tile-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 1.4rem;
	}
	.tile-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 40px;
		flex-shrink: 0;
		border: 1px solid color-mix(in srgb, var(--tile-mark) 35%, transparent);
		border-radius: var(--radius-control);
		background: color-mix(in srgb, var(--tile-mark) 8%, transparent);
		color: var(--tile-mark);
		transition:
			background 0.25s,
			border-color 0.25s;
	}
	.tile-link:hover .tile-icon,
	.tile-pressed .tile-icon {
		border-color: var(--tile-mark);
		background: color-mix(in srgb, var(--tile-mark) 14%, transparent);
	}
	.tile-count {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.3rem;
		margin-left: auto;
	}
	.tile-count-num {
		font-family: var(--mono-display);
		font-size: 1.9rem;
		font-weight: 800;
		line-height: 0.9;
		color: var(--fg);
	}
	.tile-link:hover .tile-count-num,
	.tile-pressed .tile-count-num {
		color: var(--tile-mark);
	}
	.tile-count-label {
		font-family: var(--mono);
		font-size: 0.56rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}

	.tile-tag {
		font-family: var(--mono);
		font-size: 0.7rem;
		color: var(--tile-mark);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		display: block;
	}
	.tile-title {
		margin: 0.4rem 0 0.5rem;
		font-family: var(--sans-brand);
		font-size: 1.05rem;
		font-weight: 650;
		letter-spacing: -0.01em;
		color: var(--fg);
	}
	.tile-head + .tile-title {
		margin-top: 0;
	}
	.tile-body {
		color: var(--fg-dim);
		font-size: 0.88rem;
		line-height: 1.55;
		margin: 0;
	}
	.tile-cta {
		display: inline-flex;
		gap: 0.35rem;
		align-items: center;
		margin-top: 0.85rem;
		font-family: var(--mono);
		font-size: 0.85rem;
		color: var(--tile-mark);
		text-decoration: none;
		transition: color 0.15s;
	}
	.tile-cta-arr {
		display: inline-block;
		transition: transform 0.15s;
	}
	.tile-cta:hover .tile-cta-arr {
		transform: translateX(2px);
	}

	@media (prefers-reduced-motion: reduce) {
		.tile,
		.tile-corner {
			transition: none;
		}
		.tile-link:hover {
			transform: none;
		}
	}
</style>
