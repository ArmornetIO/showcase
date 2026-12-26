<script module lang="ts">
	import type { Snippet } from 'svelte';

	export type KvRow = [key: string, value: string | number];

	export interface TableColumn<R = Record<string, unknown>> {
		key: string;
		header: string;
		/** Per-column cell renderer. Used when no component-level `cell` snippet is provided. */
		cell?: Snippet<[R]>;
		align?: 'left' | 'right';
		width?: string;
	}

	// ── Compare variant types ────────────────────────────────────────────────────

	export interface CompareColumn {
		/** Unique key — used to look up values in CompareFeatureRow.values. The first column is
		 *  always rendered as the feature-name column (left-aligned, Rajdhani font). */
		key: string;
		header: string;
		/** Accent tint applied to the header cell. 'mint' also adds a stronger background. */
		color?: 'blue' | 'mint' | 'emerald';
		width?: string;
	}

	export type CompareCell =
		| { type: 'check'; on: boolean }
		| { type: 'qual'; text: string; strong?: boolean }
		| string;

	export type CompareRow =
		| { type: 'category'; label: string }
		| { type: 'feature'; feature: string; values: Record<string, CompareCell> };
</script>

<script lang="ts" generics="Row extends Record<string, unknown>">
	import TableWrap from './TableWrap.svelte';
	import { untrack } from 'svelte';
	import { hookChanged, instanceKey, registerHook } from '../../agent/hooks.svelte.js';

	interface DataTableProps {
		variant?: 'table' | 'kv' | 'compare';
		// ── table mode ──────────────────────────────────────────────────────────
		columns?: TableColumn<Row>[];
		rows?: Row[];
		onRowClick?: (row: Row) => void;
		/** The row a click opened, kept highlighted while its detail is showing. */
		selected?: Row | null;
		/**
		 * A colour for a row's left edge (a level, a state), drawn as one glimmering
		 * rule that also marks the selected row. Undefined leaves the row plain.
		 */
		edge?: (row: Row) => string | undefined;
		/**
		 * Component-level cell renderer — receives (colKey, row).
		 * Takes priority over per-column `col.cell` when provided.
		 */
		cell?: Snippet<[string, Row]>;
		/** Header cell renderer, for a heading that does something (sort, filter). Defaults to `col.header`. */
		header?: Snippet<[TableColumn<Row>]>;
		footer?: Snippet;
		empty?: string;
		// ── kv mode ─────────────────────────────────────────────────────────────
		kvRows?: KvRow[];
		kvTitle?: string;
		/** Width of the key column. Defaults to 140px. */
		kvKeyWidth?: string;
		// ── compare mode ─────────────────────────────────────────────────────────
		compareColumns?: CompareColumn[];
		compareRows?: CompareRow[];
		// ── page hook ────────────────────────────────────────────────
		/** Names the table for the org's agent; else its first column header is used. */
		name?: string;
		/** The schema type of a row (e.g. `Risk`), so the agent sees it redacted by type. */
		rowType?: string;
		/** Drop the table's frame so it meets the edges of the surface it sits in. */
		flush?: boolean;
		/** Inline padding of each row's first and last cell (table variant). */
		gutter?: string;
	}

	let {
		variant = 'table',
		columns = [],
		rows = [],
		onRowClick,
		selected = null,
		edge,
		cell,
		header,
		footer,
		empty = 'No records.',
		kvRows = [],
		kvTitle,
		kvKeyWidth = '140px',
		compareColumns = [],
		compareRows = [],
		name,
		rowType,
		flush = false,
		gutter
	}: DataTableProps = $props();

	// A table reads as its column names, its row count and up to 200 visible rows,
	// and takes `select` (open a row by its index) when rows are clickable.
	const READ_CAP = 200;
	let tableEl = $state<HTMLElement | null>(null);
	let hookId = '';
	$effect(() => {
		if (!tableEl || variant !== 'table') return;
		const key = instanceKey('table', { name }, tableEl, columns[0]?.header);
		hookId = `table:${key}`;
		return registerHook({
			id: hookId,
			decl: {
				name: 'table',
				kind: 'move',
				description: 'A table of rows.',
				moves: onRowClick ? ['read', 'select', 'point'] : ['read', 'point'],
				params: { row: { type: 'number' } },
				type: rowType ? `${rowType}[]` : undefined
			},
			summary: () => `${key}: ${rows.length} ${rows.length === 1 ? 'row' : 'rows'}`,
			read: () => ({
				columns: columns.map((c) => c.header),
				count: rows.length,
				rows: rows.slice(0, READ_CAP).map((r) => Object.fromEntries(columns.map((c) => [c.key, r[c.key]]))),
				...(rows.length > READ_CAP ? { cut: `first ${READ_CAP} of ${rows.length}` } : {})
			}),
			element: () => tableEl,
			apply: async (m) => {
				if (m.move === 'read' || m.move === 'point') return { ok: true };
				const i = m.params?.row;
				if (m.move !== 'select' || !onRowClick) return { error: 'this table does not open rows' };
				if (typeof i !== 'number' || !rows[i]) return { error: 'no such row' };
				onRowClick(rows[i]);
				return { ok: true };
			}
		});
	});
	$effect(() => {
		void rows.length;
		untrack(() => hookId && hookChanged(hookId));
	});
</script>

{#if variant === 'kv'}
	<div class="kv-panel" class:flush>
		{#if kvTitle}
			<div class="kv-header">{kvTitle}</div>
		{/if}
		<dl class="kv-list">
			{#each kvRows as [k, v] (k)}
				<div class="kv-row" style:grid-template-columns="{kvKeyWidth} 1fr">
					<dt class="kv-key">{k}</dt>
					<dd class="kv-val">{String(v)}</dd>
				</div>
			{/each}
		</dl>
	</div>

{:else if variant === 'compare'}
	<div class="ct-wrap">
		<table class="ct">
			<thead>
				<tr>
					{#each compareColumns as col, i}
						<th
							class="ct-th"
							class:ct-th-feature={i === 0}
							class:ct-th-blue={col.color === 'blue'}
							class:ct-th-mint={col.color === 'mint'}
							class:ct-th-emerald={col.color === 'emerald'}
							style:width={col.width}
						>{col.header}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each compareRows as row}
					{#if row.type === 'category'}
						<tr>
							<td colspan={compareColumns.length} class="ct-category">{row.label}</td>
						</tr>
					{:else}
						<tr class="ct-row">
							{#each compareColumns as col, i}
								{#if i === 0}
									<td class="ct-feature">{row.feature}</td>
								{:else}
									{@const val = row.values[col.key]}
									<td class="ct-cell">
										{#if typeof val === 'object' && val.type === 'check'}
											<span class="ct-check" class:ct-check-on={val.on} class:ct-check-off={!val.on}>
												{val.on ? '✓' : '—'}
											</span>
										{:else if typeof val === 'object' && val.type === 'qual'}
											<span class="ct-qual" class:ct-qual-strong={val.strong}>{val.text}</span>
										{:else if typeof val === 'string'}
											<span class="ct-qual">{val}</span>
										{:else}
											<span class="ct-check ct-check-off">—</span>
										{/if}
									</td>
								{/if}
							{/each}
						</tr>
					{/if}
				{/each}
			</tbody>
		</table>
	</div>

{:else}
	<TableWrap {flush} {gutter}>
		<table bind:this={tableEl}>
			<thead>
				<tr>
					{#each columns as col}
						<th style:text-align={col.align ?? 'left'} style:width={col.width}
							>{#if header}{@render header(col)}{:else}{col.header}{/if}</th
						>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#if rows.length === 0}
					<tr>
						<td colspan={columns.length} class="dt-empty">{empty}</td>
					</tr>
				{:else}
					{#each rows as row}
						<tr
							class:dt-clickable={!!onRowClick}
							class:dt-selected={selected != null && selected === row}
							class:dt-edged={!!edge?.(row)}
							style:--dt-edge={edge?.(row)}
							aria-selected={selected != null ? selected === row : undefined}
							onclick={onRowClick ? () => onRowClick(row) : undefined}
						>
							{#each columns as col}
								<td style:text-align={col.align ?? 'left'} style:width={col.width}>
									{#if cell}
										{@render cell(col.key, row)}
									{:else if col.cell}
										{@render col.cell(row)}
									{:else}
										{String(row[col.key] ?? '')}
									{/if}
								</td>
							{/each}
						</tr>
					{/each}
				{/if}
			</tbody>
		</table>
	</TableWrap>
	{#if footer}
		{@render footer()}
	{/if}
{/if}

<style>
	/* ── KV variant ──────────────────────────────────────────────────────────── */
	.kv-panel {
		border: 1px solid var(--border);
		background: var(--bg-elev);
	}
	.kv-panel.flush {
		border: 0;
		background: transparent;
	}
	.kv-header {
		padding: 6px 12px;
		border-bottom: 1px solid var(--border);
		font-family: var(--mono);
		font-size: 0.625rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.kv-list {
		margin: 0;
		display: flex;
		flex-direction: column;
	}
	.kv-row {
		display: grid;
		padding: 6px 12px;
		font-size: 0.75rem;
		gap: 12px;
		border-bottom: 1px solid var(--border);
	}
	.kv-row:last-child {
		border-bottom: none;
	}
	.kv-key {
		font-family: var(--mono);
		color: var(--fg-dim);
		align-self: center;
	}
	.kv-val {
		font-family: var(--mono);
		color: var(--fg);
		margin: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		align-self: center;
	}

	/* ── Compare variant ─────────────────────────────────────────────────────── */
	.ct-wrap {
		position: relative;
		overflow-x: auto;
		scrollbar-width: thin;
		scrollbar-color: rgba(95, 234, 212, 0.3) rgba(95, 234, 212, 0.05);
	}
	.ct-wrap::-webkit-scrollbar { height: 8px; }
	.ct-wrap::-webkit-scrollbar-track { background: rgba(95, 234, 212, 0.05); }
	.ct-wrap::-webkit-scrollbar-thumb { background: rgba(95, 234, 212, 0.3); border-radius: var(--radius-control); }

	.ct {
		width: 100%;
		border-collapse: separate;
		border-spacing: 0;
		background: linear-gradient(135deg, var(--bg-elev) 0%, var(--bg) 100%);
		border: 1px solid rgba(95, 234, 212, 0.25);
		min-width: 520px;
	}
	.ct th,
	.ct td {
		padding: 12px 16px;
		vertical-align: middle;
		border-bottom: 1px solid rgba(95, 234, 212, 0.10);
	}
	.ct tbody tr:last-child td {
		border-bottom: none;
	}
	.ct-row:hover td {
		background: rgba(95, 234, 212, 0.04);
	}

	/* Header cells */
	.ct-th {
		font-family: var(--mono);
		font-size: 0.5625rem;
		letter-spacing: 0.25em;
		text-transform: uppercase;
		text-align: center;
		color: var(--fg-dim);
		background: rgba(95, 234, 212, 0.06);
		border-bottom: 1.5px solid rgba(95, 234, 212, 0.35) !important;
	}
	.ct-th-feature { text-align: left; }

	/* Column accent tints */
	.ct-th-blue   { color: var(--palette-blue-l); }
	.ct-th-mint   { color: var(--palette-emerald-l); background: rgba(95, 234, 212, 0.11); }
	.ct-th-emerald { color: var(--palette-emerald-l); }

	/* Category separator */
	.ct-category {
		font-family: var(--mono);
		font-size: 0.5625rem;
		letter-spacing: 0.3em;
		text-transform: uppercase;
		color: var(--accent) !important;
		background: rgba(95, 234, 212, 0.08) !important;
		padding: 10px 16px !important;
	}

	/* Feature name (first column) */
	.ct-feature {
		font-family: var(--sans-brand);
		font-weight: 500;
		font-size: 0.9375rem;
		color: var(--fg);
		text-align: left;
	}

	/* Value cells */
	.ct-cell { text-align: center; }

	/* Check circle */
	.ct-check {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		font-size: 0.75rem;
		line-height: 1;
	}
	.ct-check-on {
		background: rgba(95, 234, 212, 0.18);
		color: var(--accent);
		box-shadow: 0 0 8px rgba(95, 234, 212, 0.3);
	}
	.ct-check-off {
		color: var(--fg-dim);
		opacity: 0.35;
	}

	/* Qual text */
	.ct-qual {
		font-family: var(--mono);
		font-size: 0.5625rem;
		letter-spacing: 0.15em;
		color: var(--fg-muted);
	}
	.ct-qual-strong {
		color: var(--accent);
	}

	/* ── Table variant ───────────────────────────────────────────────────────── */
	.dt-empty {
		text-align: center !important;
		padding: 24px !important;
		color: var(--fg-dim) !important;
		font-style: italic;
		opacity: 0.6;
	}
	.dt-clickable {
		cursor: pointer;
	}
	.dt-selected td {
		background: var(--accent-faint);
	}
	.dt-selected td:first-child {
		box-shadow: inset 2px 0 0 var(--accent);
	}
	/* One edge, not two: the row's own colour replaces the selected rule, and a
	   highlight sweeps up and down it. Selected rows widen it instead. */
	.dt-edged td:first-child {
		position: relative;
	}
	.dt-edged.dt-selected td:first-child {
		box-shadow: none;
	}
	.dt-edged td:first-child::before {
		content: '';
		position: absolute;
		inset: 0 auto 0 0;
		width: 2px;
		background: linear-gradient(
			180deg,
			color-mix(in srgb, var(--dt-edge) 40%, transparent) 0%,
			var(--dt-edge) 45%,
			color-mix(in srgb, var(--dt-edge) 40%, white) 50%,
			var(--dt-edge) 55%,
			color-mix(in srgb, var(--dt-edge) 40%, transparent) 100%
		);
		background-size: 100% 300%;
		box-shadow: 0 0 6px color-mix(in srgb, var(--dt-edge) 50%, transparent);
		animation: dt-edge-glimmer 3.2s ease-in-out infinite alternate;
	}
	.dt-edged.dt-selected td:first-child::before {
		width: 3px;
	}
	@keyframes dt-edge-glimmer {
		from {
			background-position: 0 0%;
		}
		to {
			background-position: 0 100%;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.dt-edged td:first-child::before {
			animation: none;
		}
	}
</style>
