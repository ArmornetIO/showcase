<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { CardVariant, ArticleCardAuthor } from './card.types.js';

	interface Props {
		index: number;
		category: string;
		readTime?: string;
		title: string;
		excerpt: string;
		/** Optional: a generated doc has no byline, and an empty avatar reads as broken. */
		author?: ArticleCardAuthor;
		href?: string;
		thumbHeight?: string;
		variant?: CardVariant;
		/**
		 * Art for the thumbnail band in place of the numeral (a scene, a figure).
		 * It is inert: the whole card is one link, and a control inside the band
		 * would be a second target the reader cannot see.
		 */
		thumb?: Snippet;
		class?: string;
	}

	let {
		index,
		category,
		readTime,
		title,
		excerpt,
		author,
		href,
		thumbHeight = '38%',
		variant = 'cyan',
		thumb,
		class: cls = ''
	}: Props = $props();

	// One token per variant. Every tint (ticks, glow, wash, outline numeral) is
	// mixed from it, so a variant cannot drift into a second, hand-typed colour.
	const MARK: Record<CardVariant, string> = {
		accent: 'var(--accent)',
		cyan: 'var(--palette-cyan)',
		emerald: 'var(--palette-emerald)',
		blue: 'var(--palette-blue)',
		amber: 'var(--palette-amber)'
	};

	const pad = $derived(String(index).padStart(2, '0'));
</script>

<svelte:element
	this={href ? 'a' : 'div'}
	href={href ?? null}
	class="ac-root {cls}"
	style:--c-mark={MARK[variant]}
	style:--thumb-h={thumbHeight}
>
	<div class="ac-thumb" class:has-art={!!thumb}>
		{#if thumb}
			<div class="ac-thumb-art">{@render thumb()}</div>
		{:else}
			<div class="ac-thumb-mark" aria-hidden="true">{pad}</div>
		{/if}
		<span class="ac-corner ac-tl" aria-hidden="true"></span>
		<span class="ac-corner ac-tr" aria-hidden="true"></span>
		<!-- The numeral bleeds off the bottom edge, so only art is framed below. -->
		{#if thumb}
			<span class="ac-corner ac-bl" aria-hidden="true"></span>
			<span class="ac-corner ac-br" aria-hidden="true"></span>
		{/if}
	</div>
	<div class="ac-body">
		<div class="ac-meta">
			<span class="ac-meta-cat">{category}</span>
			{#if readTime}
				<span class="ac-meta-dot" aria-hidden="true"></span>
				<span>{readTime}</span>
			{/if}
		</div>
		<h3 class="ac-title">{title}</h3>
		<p class="ac-excerpt">{excerpt}</p>
		<div class="ac-foot">
			{#if author}
				<div class="ac-author">
					<div class="ac-author-mark">{author.initials}</div>
					<span class="ac-author-name"
						>{author.name}{author.date ? ` · ${author.date}` : ''}</span
					>
				</div>
			{/if}
			{#if href}
				<span class="ac-go" aria-hidden="true">Read <span class="ac-go-arrow">→</span></span>
			{/if}
		</div>
	</div>
</svelte:element>

<style>
	.ac-root {
		position: relative;
		display: flex;
		flex-direction: column;
		border: 1px solid var(--border);
		border-radius: var(--radius-surface);
		overflow: hidden;
		background: var(--bg-elev);
		/* A one-pixel highlight on the top edge: the surface reads as lit from
		   above rather than as a flat rectangle cut out of the page. */
		box-shadow: inset 0 1px 0 color-mix(in srgb, var(--fg) 5%, transparent);
		text-decoration: none;
		color: inherit;
		transition:
			border-color 0.25s,
			transform 0.25s,
			box-shadow 0.25s;
	}
	a.ac-root {
		cursor: pointer;
	}
	a.ac-root:hover {
		border-color: color-mix(in srgb, var(--c-mark) 45%, transparent);
		transform: translateY(-2px);
		box-shadow:
			inset 0 1px 0 color-mix(in srgb, var(--fg) 6%, transparent),
			0 0 0 1px color-mix(in srgb, var(--c-mark) 14%, transparent),
			0 22px 44px -22px color-mix(in srgb, var(--c-mark) 50%, transparent);
	}
	a.ac-root:focus-visible {
		outline: 2px solid var(--c-mark);
		outline-offset: 2px;
	}

	/* ── Thumbnail band ─────────────────────────────────────── */
	.ac-thumb {
		position: relative;
		flex: 0 0 var(--thumb-h);
		min-height: 120px;
		overflow: hidden;
		border-bottom: 1px solid var(--border);
		background:
			radial-gradient(
				ellipse 80% 95% at 50% 0%,
				color-mix(in srgb, var(--c-mark) 14%, transparent),
				transparent 70%
			),
			var(--bg);
	}
	/* A faint grid under the numeral gives the band a surface to sit on; art
	   brings its own ground, so the grid steps aside for it. */
	.ac-thumb::before {
		content: '';
		position: absolute;
		inset: 0;
		background-image:
			linear-gradient(color-mix(in srgb, var(--c-mark) 7%, transparent) 1px, transparent 1px),
			linear-gradient(90deg, color-mix(in srgb, var(--c-mark) 7%, transparent) 1px, transparent 1px);
		background-size: 28px 28px;
		mask-image: radial-gradient(ellipse 75% 90% at 50% 0%, black, transparent 80%);
		pointer-events: none;
	}
	.ac-thumb.has-art::before {
		display: none;
	}
	.ac-thumb-art {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	/* The numeral is outlined and bleeds off the band's corner: a mark the eye
	   catches as shape, not a number it stops to read. */
	.ac-thumb-mark {
		position: absolute;
		right: 0.9rem;
		bottom: -0.9rem;
		font-family: var(--mono-display);
		font-size: 5.25rem;
		font-weight: 900;
		line-height: 1;
		color: transparent;
		-webkit-text-stroke: 1px color-mix(in srgb, var(--c-mark) 45%, transparent);
		user-select: none;
		transition:
			color 0.3s,
			-webkit-text-stroke-color 0.3s;
	}
	a.ac-root:hover .ac-thumb-mark {
		color: color-mix(in srgb, var(--c-mark) 10%, transparent);
		-webkit-text-stroke-color: var(--c-mark);
	}

	.ac-corner {
		position: absolute;
		z-index: 1;
		width: 10px;
		height: 10px;
		border-color: color-mix(in srgb, var(--c-mark) 60%, transparent);
		border-style: solid;
		border-width: 0;
		pointer-events: none;
		transition:
			width 0.25s,
			height 0.25s,
			border-color 0.25s;
	}
	a.ac-root:hover .ac-corner {
		width: 16px;
		height: 16px;
		border-color: var(--c-mark);
	}
	.ac-tl {
		top: 10px;
		left: 10px;
		border-top-width: 1px;
		border-left-width: 1px;
	}
	.ac-tr {
		top: 10px;
		right: 10px;
		border-top-width: 1px;
		border-right-width: 1px;
	}
	.ac-bl {
		bottom: 10px;
		left: 10px;
		border-bottom-width: 1px;
		border-left-width: 1px;
	}
	.ac-br {
		bottom: 10px;
		right: 10px;
		border-bottom-width: 1px;
		border-right-width: 1px;
	}

	/* ── Body ───────────────────────────────────────────────── */
	.ac-body {
		flex: 1;
		padding: 1.15rem 1.25rem 1.2rem;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
	@media (min-width: 640px) {
		.ac-body {
			padding: 1.3rem 1.5rem 1.35rem;
		}
	}
	.ac-meta {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		font-family: var(--mono);
		font-size: 0.625rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.ac-meta-cat {
		color: var(--c-mark);
	}
	.ac-meta-dot {
		width: 3px;
		height: 3px;
		border-radius: 50%;
		background: var(--c-mark);
		flex-shrink: 0;
	}
	.ac-title {
		font-family: var(--sans-brand);
		font-size: 1.1rem;
		font-weight: 650;
		letter-spacing: -0.015em;
		line-height: 1.3;
		text-wrap: balance;
		color: var(--fg);
		margin: 0;
	}
	.ac-excerpt {
		font-size: 0.84rem;
		color: var(--fg-dim);
		line-height: 1.6;
		margin: 0;
		display: -webkit-box;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.ac-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		margin-top: auto;
		padding-top: 0.5rem;
	}
	.ac-author {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		min-width: 0;
	}
	.ac-author-mark {
		width: 26px;
		height: 26px;
		border: 1px solid color-mix(in srgb, var(--c-mark) 40%, transparent);
		border-radius: var(--radius-inset);
		background: color-mix(in srgb, var(--c-mark) 8%, transparent);
		display: flex;
		align-items: center;
		justify-content: center;
		font-family: var(--mono);
		font-size: 0.5625rem;
		font-weight: 700;
		color: var(--c-mark);
		flex-shrink: 0;
	}
	.ac-author-name {
		font-family: var(--mono);
		font-size: 0.5625rem;
		letter-spacing: 0.1em;
		color: var(--fg-dim);
	}
	.ac-go {
		margin-left: auto;
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-family: var(--mono);
		font-size: 0.625rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: var(--fg-dim);
		transition: color 0.2s;
	}
	.ac-go-arrow {
		transition: transform 0.2s;
	}
	a.ac-root:hover .ac-go {
		color: var(--c-mark);
	}
	a.ac-root:hover .ac-go-arrow {
		transform: translateX(3px);
	}

	@media (prefers-reduced-motion: reduce) {
		.ac-root,
		.ac-corner,
		.ac-go-arrow {
			transition: none;
		}
		a.ac-root:hover {
			transform: none;
		}
	}
</style>
