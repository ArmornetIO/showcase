<script lang="ts" module>
	/**
	 * What a value MEANS, as a colour. Callers pass `danger`/`warn` only when the
	 * number is non-zero, so a clean strip reads dim rather than alarming.
	 *
	 * `mono` is the deliberate opt-out: a figure that is context rather than
	 * status (a rank, an id) and should not compete with the ones that are.
	 */
	export type StatStripColor = 'default' | 'danger' | 'warn' | 'good' | 'mono';

	/**
	 * Density. `default` is the page-header strip; `compact` is the one that sits
	 * under a toolbar with panels below it, where the taller strip pushes the
	 * content it introduces off the fold. `inline` is compact with no surface or
	 * padding, for a strip sitting in a header row beside the page's controls.
	 * `band` is the top band of a panel: a column per reading split by
	 * hairlines, its tone along the top edge rather than in the number, the
	 * applied filter washed in it. Drawn inside a `Panel padding="none"`.
	 */
	export type StatStripDensity = 'default' | 'compact' | 'inline' | 'band';

	export interface StatStripItem {
		/** Pre-formatted by the caller — this component owns layout and tone, not arithmetic. */
		value: string;
		label: string;
		color?: StatStripColor;
		/**
		 * A literal colour, overriding `color`. For a value carrying an IDENTITY
		 * rather than a severity — a relay surface keeps its own hue on every page
		 * it appears, which no semantic tone can express.
		 */
		hex?: string;
		/** Dimmed denominator appended to the value, e.g. `/85` in `76/85`. */
		suffix?: string;
		/**
		 * Makes the reading a button, for a strip whose readings double as
		 * filters over the content below it ("7 over appetite" shows those 7).
		 */
		onclick?: () => void;
		/** The reading whose filter is applied, when the strip filters. */
		active?: boolean;
		/** What the reading means, behind an info mark beside its label. */
		info?: string;
	}
</script>

<script lang="ts">
	// Absorbed `app-ui`'s `MetricsStrip` (console/MetricsStrip.svelte), which was
	// the same component built a second time because this one lived in showcase
	// and that one did not. The differences were a denser padding scale, a
	// dimmed `suffix`, and two more tones — all of which are props now.
	import type { Snippet } from 'svelte';
	import FrameNumber from '../../frames/FrameNumber.svelte';
	import Icon from '../../icons/Icon.svelte';
	import Tooltip from '../status/Tooltip.svelte';

	interface Props {
		items: StatStripItem[];
		density?: StatStripDensity;
		/** Pushed to the far end of the strip — a control that belongs to the
		 *  readings rather than a reading of its own. */
		trailing?: Snippet;
		class?: string;
	}

	let { items, density = 'default', trailing, class: cls = '' }: Props = $props();

	// The band says a reading's tone along its top edge, so `color` maps to a hue.
	const BAND_TONE: Record<StatStripColor, string> = {
		default: 'var(--accent)',
		danger: 'var(--palette-red)',
		warn: 'var(--palette-amber)',
		good: 'var(--palette-emerald, #34d399)',
		mono: 'var(--fg-dim)'
	};
</script>

{#if density === 'band'}
	<!-- Every cell draws its own left and top hairline and the grid is pulled up
	     and left under a clip, so however the readings wrap, no row starts with an
	     orphan divider. Columns come from the readings' minimum width; a page sets
	     `[--ss-band-min:…]` through `class` to fit more or fewer to a row. -->
	<div class="overflow-hidden {cls}">
		<div
			class="-ml-px -mt-px grid [grid-template-columns:repeat(auto-fit,minmax(var(--ss-band-min,10rem),1fr))]"
		>
			{#each items as item, i (i)}
				{@const quiet = item.value === '0' || item.value === '—'}
				{#if item.onclick}
					<button
						type="button"
						aria-pressed={item.active ?? false}
						onclick={item.onclick}
						style:--tone={item.hex ?? BAND_TONE[item.color ?? 'default']}
						class={[
							'group relative flex flex-col gap-2 px-6 pt-4 pb-3.5 text-left [font:inherit] [color:inherit] border-l border-t border-[var(--border)] bg-transparent transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--tone)] focus-visible:-outline-offset-2',
							item.active
								? 'bg-[linear-gradient(180deg,color-mix(in_srgb,var(--tone)_14%,transparent),transparent_80%)]'
								: 'hover:bg-[color-mix(in_srgb,var(--tone)_6%,transparent)]'
						]}
					>
						{@render bandReading(item, quiet)}
					</button>
				{:else}
					<div
						style:--tone={item.hex ?? BAND_TONE[item.color ?? 'default']}
						class={[
							'relative flex flex-col gap-2 px-6 pt-4 pb-3.5 border-l border-t border-[var(--border)]',
							item.active &&
								'bg-[linear-gradient(180deg,color-mix(in_srgb,var(--tone)_14%,transparent),transparent_80%)]'
						]}
					>
						{@render bandReading(item, quiet)}
					</div>
				{/if}
			{/each}
		</div>
	</div>
{:else}

<div
	class="stat-strip {density === 'inline' ? 'compact inline' : 'glass'} {density === 'compact'
		? 'compact'
		: ''} {cls}"
>
	<!-- Dividers are each item's left border, and the row is pulled left under a
	     clip: every wrapped line then starts flush with no orphan divider, which a
	     separator element between siblings cannot do once the strip wraps. -->
	<div class="ss-clip">
		<div class="ss-row">
			{#each items as item, i (i)}
				{#if item.onclick}
					<button
						type="button"
						class="ss-item ss-btn {item.color ?? 'default'}"
						class:active={item.active}
						aria-pressed={item.active ?? false}
						style:--ss-hex={item.hex}
						onclick={item.onclick}
					>
						{@render reading(item)}
					</button>
				{:else}
					<div class="ss-item {item.color ?? 'default'}" style:--ss-hex={item.hex}>
						{@render reading(item)}
					</div>
				{/if}
			{/each}
		</div>
	</div>
	{#if trailing}
		<div class="ss-trailing">{@render trailing()}</div>
	{/if}
</div>
{/if}

{#snippet bandReading(item: StatStripItem, quiet: boolean)}
	<span
		class="absolute inset-x-0 top-0 h-[2px] bg-[var(--tone)] {item.active ? '' : 'opacity-50'}"
		aria-hidden="true"
	></span>
	<span class="flex items-center gap-1.5">
		<span
			class="font-mono text-[0.64rem] tracking-[0.08em] uppercase whitespace-nowrap {item.active
				? 'text-[var(--fg)]'
				: 'text-[var(--fg-muted)]'} {item.onclick ? 'group-hover:text-[var(--fg)]' : ''}"
			>{item.label}</span
		>
		{#if item.info}
			<Tooltip content={item.info} placement="bottom">
				<span class="flex text-[var(--fg-dim)]" aria-label={item.info}
					><Icon name="info" size={11} /></span
				>
			</Tooltip>
		{/if}
	</span>
	<span
		class="font-mono text-[1.75rem] font-bold leading-none {quiet
			? 'text-[var(--fg-dim)]'
			: 'text-[var(--fg)]'}"
		><FrameNumber value={item.value} />{#if item.suffix}<span
				class="text-[0.9rem] font-medium text-[var(--fg-dim)]">{item.suffix}</span
			>{/if}</span
	>
{/snippet}

{#snippet reading(item: StatStripItem)}
	<!-- A numeric suffix (`/85`) rolls with its value, or it reads `/0` mid-load. -->
	{@const sfx = item.suffix?.match(/^(\D*)(\d+)$/)}
	<!-- Inside a pre-load Frame each value rolls (fixed width); labels stay. -->
	<span class="v"
		><FrameNumber value={item.value} />{#if sfx}<span class="sfx"
				>{sfx[1]}<FrameNumber value={sfx[2]} /></span
			>{:else if item.suffix}<span class="sfx">{item.suffix}</span>{/if}</span
	>
	{item.label}
	{#if item.info}
		<Tooltip content={item.info}>
			<span class="ss-info" aria-label={item.info}><Icon name="info" size={13} /></span>
		</Tooltip>
	{/if}
{/snippet}

<style>
	/* No border, background or radius here — the surface is the shared `.glass`
	   in the markup, which is the only thing `data-appearance` switches. Painting
	   one here would be unlayered component CSS out-ranking `@layer components`,
	   which is how this strip stayed opaque while the cards around it followed
	   the setting. */
	.stat-strip {
		--ss-pad: 24px;
		--ss-row-gap: 10px;
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 16px 20px;
	}
	.ss-clip {
		flex: 1;
		min-width: 0;
		overflow: hidden;
	}
	.ss-row {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		row-gap: var(--ss-row-gap);
		margin-left: calc(-1 * var(--ss-pad) - 1px);
	}
	.ss-item {
		display: flex;
		align-items: center;
		gap: 9px;
		font-family: var(--mono);
		font-size: 12px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-dim);
		padding: 0 var(--ss-pad);
		border-left: 1px solid var(--border);
		white-space: nowrap;
	}
	/* A reading that filters: a bare button that keeps the reading's look. */
	.ss-btn {
		background: none;
		border-top: 0;
		border-right: 0;
		border-bottom: 0;
		cursor: pointer;
		transition: color 0.12s;
	}
	.ss-btn:hover {
		color: var(--fg-muted);
	}
	.ss-btn.active {
		color: var(--accent);
	}
	.ss-btn:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	/* The row lines its items up by baseline, and a mark with no text sits its
	   bottom edge on that line, riding high beside the label. Centre it, then
	   drop it onto the label's middle: the big value sets the row's height, so
	   the row's centre sits a touch above the label's. */
	.ss-info {
		display: inline-flex;
		align-self: center;
		transform: translateY(1.5px);
		color: var(--fg-muted);
		cursor: help;
		transition: color 0.12s;
	}
	.ss-info:hover {
		color: var(--accent);
	}
	.ss-item .v {
		font-family: var(--mono-display);
		font-weight: 900;
		font-size: 18px;
		color: var(--fg);
	}
	.ss-item .sfx {
		font-size: 10px;
		font-weight: 400;
		color: var(--fg-dim);
	}
	.ss-item.danger .v {
		color: var(--palette-red);
	}
	.ss-item.warn .v {
		color: var(--palette-amber);
	}
	.ss-item.good .v {
		color: var(--palette-emerald, #34d399);
	}
	.ss-item.mono .v {
		color: var(--fg-dim);
	}
	/* A literal hue outranks the semantic tone — see `hex`. */
	.ss-item[style*='--ss-hex'] .v {
		color: var(--ss-hex);
	}
	.ss-trailing {
		margin-left: auto;
	}

	/* Compact — what `MetricsStrip` was. Reads as a rule under the toolbar rather
	   than a card of its own: squarer corners, tighter padding. It says that
	   through the RADIUS token now, not a competing fill — under glass the
	   surface already separates it from a full card, and a background here would
	   flatten it back out. */
	.compact {
		--glass-radius: var(--radius-control);
		--ss-pad: 16px;
		--ss-row-gap: 6px;
		padding: 10px 16px;
	}
	/* Flat mode never reads `--glass-radius` or the glass fill, so the compact
	   strip has to restate both or it inherits the full card treatment it is
	   defined in opposition to. */
	:global([data-appearance='flat']) .compact {
		border-radius: var(--radius-control);
		background: rgba(255, 255, 255, 0.02);
	}
	.inline,
	:global([data-appearance='flat']) .inline {
		padding: 0;
		background: none;
	}
	.compact .ss-item {
		align-items: baseline;
		gap: 6px;
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		border-left-color: rgba(255, 255, 255, 0.08);
	}
	.compact .ss-item .v {
		font-family: var(--mono);
		font-size: 0.9rem;
		font-weight: 700;
		letter-spacing: -0.01em;
	}
</style>
