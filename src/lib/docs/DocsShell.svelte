<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { docsLayout } from './docsLayout.svelte.js';
	import DocsMetadata from './DocsMetadata.svelte';
	import type { DocsMeta } from './DocsMetadata.svelte';
	import DocsLayoutDashboard from './DocsLayoutDashboard.svelte';

	interface DocsShellProps {
		children: Snippet;
		/**
		 * Frontmatter metadata block — rendered above or below content depending
		 * on the layout setting, hidden when layout.meta === 'hidden'. Ignored
		 * when `bar` is given: the bar is where a document's facts go.
		 */
		meta?: DocsMeta;
		/**
		 * Optional breadcrumbs snippet. Rendered at the top of the content area
		 * when layout.breadcrumbs is true and there is no `bar`.
		 */
		breadcrumbs?: Snippet;
		/**
		 * A full-width strip under the host's header — where am I, and what is
		 * this document (breadcrumbs, id, status). Sticks with the header.
		 */
		bar?: Snippet;
		/**
		 * The title block, beside the rail, not over it, as wide as the article.
		 */
		header?: Snippet;
		/**
		 * The site-wide tree of documents. It shares the article's centred frame —
		 * the split layout's grid, so a doc and a step-by-step guide put their rail
		 * in the same place — and stays put while the article scrolls. Below a
		 * narrow container it folds into a disclosure above the article.
		 */
		nav?: Snippet;
		/**
		 * Full bleed, between the bar and the article grid: a picture the page
		 * opens on. Given the height of the chrome stuck above it (the host's
		 * header and the bar), as CSS, so it can fill exactly what is left.
		 */
		hero?: Snippet<[string]>;
		/** CSS height of the host's sticky header (e.g. '64px'). Default: '0px'. */
		topOffset?: string;
	}

	let {
		children,
		meta,
		breadcrumbs,
		bar,
		header,
		nav,
		hero,
		topOffset = '0px'
	}: DocsShellProps = $props();

	let barH = $state(0);
	const below = $derived(`calc(${topOffset} + ${barH}px + 2rem)`);
	const stuck = $derived(`calc(${topOffset} + ${barH}px)`);

	// The shell is where the reader's saved arrangement comes back — the store
	// itself reads nothing at import time.
	onMount(() => docsLayout.hydrate());
</script>

<div class="@container min-h-screen">
	{#if bar}
		<div
			class="sticky z-10 border-b border-[var(--border)] bg-[var(--bg)]"
			style="top: {topOffset};"
			bind:clientHeight={barH}
		>
			{@render bar()}
		</div>
	{/if}

	{#if hero}{@render hero(stuck)}{/if}

	<div class="mx-auto max-w-[84rem] px-6 pt-12 pb-20">
		<div
			class="grid items-start gap-6 [grid-template-columns:minmax(0,1fr)] @min-5xl:gap-10 {nav
				? '@min-5xl:[grid-template-columns:14rem_minmax(0,1fr)]'
				: ''}"
		>
			{#if nav}
				<aside
					class="sticky hidden overflow-y-auto overscroll-contain [scrollbar-width:thin] @min-5xl:row-span-2 @min-5xl:block"
					style="top: {below}; max-height: calc(100vh - {below});"
					aria-label="All documents"
				>
					{@render nav()}
				</aside>
			{/if}

			{#if header}
				<div class="min-w-0">{@render header()}</div>
			{/if}

			<div class="min-w-0">
				{#if nav}
					<details
						class="mb-8 border-b border-[var(--border)] pb-3 @min-5xl:hidden [&[open]>summary]:text-[var(--fg)]"
					>
						<summary
							class="cursor-pointer font-(family-name:--mono) text-[0.66rem] tracking-[0.16em] text-[var(--fg-muted)] uppercase"
							>All docs</summary
						>
						<div class="pt-4">{@render nav()}</div>
					</details>
				{/if}
				{#if !bar && docsLayout.breadcrumbs && breadcrumbs}
					{@render breadcrumbs()}
				{/if}
				{#if !bar && meta && docsLayout.meta === 'above'}
					<DocsMetadata {meta} />
				{/if}
				{@render children()}
				{#if !bar && meta && docsLayout.meta === 'below'}
					<DocsMetadata {meta} />
				{/if}
			</div>
		</div>
	</div>

	<DocsLayoutDashboard />
</div>
