<script lang="ts">
	import type { Snippet } from 'svelte';

	interface TableWrapProps {
		/** Drop the frame (border, radius, fill) so the table meets the edges of
		 *  the surface it sits in, as a table inside a panel does. */
		flush?: boolean;
		/** Inline padding of each row's first and last cell, so a flush table's
		 *  text lines up with the surface's own gutter. Defaults to the cell padding. */
		gutter?: string;
		children: Snippet;
	}

	let { flush = false, gutter, children }: TableWrapProps = $props();
</script>

<div class="table-wrap" class:flush style:--table-gutter={gutter}>
	{@render children()}
</div>

<style>
	.table-wrap {
		border: 1px solid var(--border);
		border-radius: var(--radius-surface);
		overflow: auto;
		background: var(--bg-elev);
		width: 100%;
		max-width: 100%;
		min-width: 0;
	}

	.table-wrap.flush {
		border: 0;
		border-radius: 0;
		background: transparent;
	}

	.table-wrap :global(tr > :first-child) {
		padding-inline-start: var(--table-gutter, 16px);
	}

	.table-wrap :global(tr > :last-child) {
		padding-inline-end: var(--table-gutter, 16px);
	}

	.table-wrap :global(table) {
		width: 100%;
		border-collapse: collapse;
	}

	/* Sticky inside the wrap's own scroller, so the band stays opaque: the
	   gradient is layered over --bg-elev rather than over whatever row is under it. */
	.table-wrap :global(thead th) {
		position: sticky;
		top: 0;
		z-index: 1;
		font-family: var(--mono);
		font-size: 10px;
		letter-spacing: .22em;
		text-transform: uppercase;
		color: var(--fg-muted);
		font-weight: 600;
		padding: 13px 16px;
		text-align: left;
		background: linear-gradient(to bottom, var(--surface-strong), var(--surface-raised)), var(--bg-elev);
		border-bottom: 1px solid var(--border-strong);
		white-space: nowrap;
	}

	.table-wrap :global(thead th + th) {
		box-shadow: inset 1px 0 0 var(--border);
	}

	/* The same accent edge a hovered row gets, so the header reads as the
	   table's spine rather than a grey bar. */
	.table-wrap :global(thead th:first-child) {
		box-shadow: inset 2px 0 0 var(--accent);
	}

	.table-wrap :global(tbody tr) {
		transition: background .15s ease, box-shadow .15s ease;
	}

	.table-wrap :global(tbody td) {
		padding: 14px 16px;
		border-bottom: 1px solid var(--border);
		font-family: var(--mono);
		font-size: 13px;
		color: var(--fg-muted);
		vertical-align: middle;
	}

	.table-wrap :global(tbody tr:last-child td) {
		border-bottom: none;
	}

	.table-wrap :global(tbody tr:hover) {
		background: var(--accent-faint);
		box-shadow: inset 2px 0 0 var(--accent);
	}
</style>
