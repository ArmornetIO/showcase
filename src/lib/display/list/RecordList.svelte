<script module lang="ts">
	export type RecordLayout = 'rows' | 'grid';
</script>

<script lang="ts" generics="Item">
	// Any list of records that is not a table or a history: rows or a card grid,
	// optionally grouped under headings, each item optionally opening a detail
	// (records under a record). One component so the org's agent reads every such
	// list the same way: `record` is what it sees of an item, never the markup.
	import type { Snippet } from 'svelte';
	import { untrack } from 'svelte';
	import { hookChanged, instanceKey, registerHook } from '../../agent/hooks.svelte.js';

	interface Props {
		items: Item[];
		/** A stable id per item: keys the loop, `selected`, and which details are open. */
		key: (item: Item) => string;
		/** What the org's agent reads of an item: plain values, the same facts the item shows. */
		record: (item: Item) => Record<string, unknown>;
		/** Draws one item. When items are clickable the whole item is the button, so it
		 *  holds no controls of its own; put those in `detail`. */
		item: Snippet<[Item, { selected: boolean; open: boolean; picked: boolean }]>;
		/** Records under the item, shown when it is opened (or, picking, while it is
		 *  picked: the place for a picked row's own settings). Makes items expandable. */
		detail?: Snippet<[Item]>;
		layout?: RecordLayout;
		/** Heading an item sits under; consecutive items with the same heading share it. */
		group?: (item: Item) => string;
		/** Clicking an item calls this; without it, an item with `detail` toggles open. */
		onSelect?: (item: Item) => void;
		/** Key of the selected item, highlighted. */
		selected?: string | null;
		/** Smallest card width in the grid layout. */
		minCard?: string;
		empty?: string;
		/** Names the list for the org's agent; else its accessible label, else its first item. */
		name?: string;
		/** The schema type of an item (e.g. `Finding`), so the agent sees it redacted by type. */
		itemType?: string;
		/** Inline padding of a row, so a list under a label lines up with it (a
		 *  Details card's facts): the rows' hover still runs to the list's edges. */
		gutter?: string;
		/** Keys of the picked items. With `onpick` the list is a picker: each row
		 *  carries a tick, clicking a row picks it, and a group's heading picks or
		 *  clears the whole group. */
		picked?: string[];
		onpick?: (keys: string[]) => void;
	}

	let {
		items,
		key,
		record,
		item,
		detail,
		layout = 'rows',
		group,
		onSelect,
		selected = null,
		minCard = '16rem',
		empty = 'Nothing here yet.',
		name,
		itemType,
		gutter = '14px',
		picked = [],
		onpick
	}: Props = $props();

	let open = $state<Record<string, boolean>>({});
	const picking = $derived(!!onpick);
	const clickable = $derived(picking || !!onSelect || !!detail);
	const isPicked = (id: string) => picked.includes(id);
	function activate(it: Item) {
		const id = key(it);
		if (onpick) onpick(isPicked(id) ? picked.filter((k) => k !== id) : [...picked, id]);
		else if (onSelect) onSelect(it);
		else if (detail) open[id] = !open[id];
	}
	// A heading picks every item under it, or clears them when all are picked.
	function pickGroup(name: string) {
		if (!onpick || !group) return;
		const ids = items.filter((it) => group(it) === name).map(key);
		const all = ids.every(isPicked);
		onpick(all ? picked.filter((k) => !ids.includes(k)) : [...new Set([...picked, ...ids])]);
	}
	const groupState = (name: string): 'all' | 'some' | 'none' => {
		if (!group) return 'none';
		const ids = items.filter((it) => group(it) === name).map(key);
		const n = ids.filter(isPicked).length;
		return n === 0 ? 'none' : n === ids.length ? 'all' : 'some';
	};

	// Headings only where the group changes, so a sorted list reads as sections.
	const heads = $derived(
		group
			? items.map((it, i) => (i === 0 || group(items[i - 1]) !== group(it) ? group(it) : ''))
			: []
	);

	const READ_CAP = 200;
	let listEl = $state<HTMLElement | null>(null);
	let hookId = '';
	$effect(() => {
		if (!listEl) return;
		const k = instanceKey('list', { name }, listEl);
		hookId = `list:${k}`;
		return registerHook({
			id: hookId,
			decl: {
				name: 'list',
				kind: 'move',
				description: picking
					? 'A list of records to pick from; select toggles an item.'
					: 'A list of records.',
				moves: clickable ? ['read', 'select', 'point'] : ['read', 'point'],
				params: { item: { type: 'number' } },
				type: itemType ? `${itemType}[]` : undefined
			},
			summary: () => `${k}: ${items.length} ${items.length === 1 ? 'item' : 'items'}`,
			read: () => ({
				count: items.length,
				items: items.slice(0, READ_CAP).map((it) => ({
					...(group ? { group: group(it) } : {}),
					...record(it),
					...(selected === key(it) ? { selected: true } : {}),
					...(picking && isPicked(key(it)) ? { picked: true } : {}),
					...(detail && open[key(it)] ? { open: true } : {})
				})),
				...(items.length > READ_CAP ? { cut: `first ${READ_CAP} of ${items.length}` } : {})
			}),
			element: () => listEl,
			apply: async (m) => {
				if (m.move === 'read' || m.move === 'point') return { ok: true };
				const i = m.params?.item;
				if (m.move !== 'select' || !clickable) return { error: 'this list does not open items' };
				if (typeof i !== 'number' || items[i] === undefined) return { error: 'no such item' };
				activate(items[i]);
				return { ok: true };
			}
		});
	});
	$effect(() => {
		void items.length;
		void selected;
		void picked.length;
		untrack(() => hookId && hookChanged(hookId));
	});
</script>

{#if items.length === 0}
	<p class="rl-empty">{empty}</p>
{:else}
	<ul bind:this={listEl} class="rl rl-{layout}" style:--rl-min={minCard} style:--rl-gutter={gutter} aria-label={name}>
		{#each items as it, i (key(it))}
			{@const id = key(it)}
			{@const state = {
				selected: selected === id,
				open: picking ? isPicked(id) : !!open[id],
				picked: isPicked(id)
			}}
			{#if heads[i]}
				{#if picking}
					{@const g = groupState(heads[i])}
					<li class="rl-head-li" role="presentation">
						<button
							type="button"
							class="rl-head rl-head-pick"
							aria-pressed={g === 'all' ? true : g === 'some' ? 'mixed' : false}
							onclick={() => pickGroup(heads[i])}
							><span class="rl-tick" class:on={g === 'all'} class:some={g === 'some'}></span>{heads[
								i
							]}</button
						>
					</li>
				{:else}
					<li class="rl-head" role="presentation">{heads[i]}</li>
				{/if}
			{/if}
			<li class="rl-item" class:rl-selected={state.selected} class:rl-picked={picking && state.picked}>
				{#if clickable}
					<button
						type="button"
						class="rl-hit"
						class:rl-hit-pick={picking}
						aria-pressed={picking ? state.picked : onSelect ? state.selected : undefined}
						aria-expanded={!picking && !onSelect && detail ? state.open : undefined}
						onclick={() => activate(it)}
						>{#if picking}<span class="rl-tick" class:on={state.picked}></span>{/if}{@render item(
							it,
							state
						)}</button
					>
				{:else}
					<div class="rl-hit">{@render item(it, state)}</div>
				{/if}
				{#if detail && state.open}
					<div class="rl-detail">{@render detail(it)}</div>
				{/if}
			</li>
		{/each}
	</ul>
{/if}

<style>
	.rl {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.rl-hit {
		display: block;
		width: 100%;
		padding: 8px var(--rl-gutter, 14px);
		text-align: left;
		color: inherit;
		font: inherit;
		background: transparent;
		border: 0;
	}
	button.rl-hit {
		cursor: pointer;
		transition: background 0.15s ease;
	}
	button.rl-hit:hover {
		background: var(--surface-raised);
	}
	.rl-selected > .rl-hit {
		background: var(--accent-faint);
		box-shadow: inset 2px 0 0 var(--accent);
	}
	.rl-detail {
		padding: 4px var(--rl-gutter, 14px) 10px calc(var(--rl-gutter, 14px) + 14px);
	}
	/* Picking: a tick leads each row and each heading; a picked row's detail
	   lines up under its text, past the tick. */
	.rl-hit-pick {
		display: flex;
		align-items: flex-start;
		gap: 10px;
	}
	.rl-hit-pick > :global(:not(.rl-tick)) {
		flex: 1;
		min-width: 0;
	}
	.rl-picked > .rl-detail {
		padding-inline-start: calc(var(--rl-gutter, 14px) + 24px);
	}
	.rl-head-li {
		list-style: none;
	}
	.rl-head-pick {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		text-align: left;
		background: transparent;
		border: 0;
		cursor: pointer;
	}
	.rl-head-pick:hover {
		color: var(--fg-muted);
	}
	.rl-tick {
		flex: none;
		position: relative;
		width: 14px;
		height: 14px;
		margin-top: 2px;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-hairline);
		background: transparent;
	}
	.rl-tick.on,
	.rl-tick.some {
		border-color: var(--accent);
		background: var(--accent);
	}
	.rl-tick.on::after {
		content: '';
		position: absolute;
		left: 4px;
		top: 1px;
		width: 4px;
		height: 8px;
		border: solid var(--bg);
		border-width: 0 2px 2px 0;
		transform: rotate(45deg);
	}
	.rl-tick.some::after {
		content: '';
		position: absolute;
		left: 2px;
		right: 2px;
		top: 5px;
		height: 2px;
		background: var(--bg);
	}
	.rl-head {
		padding: 12px var(--rl-gutter, 14px) 4px;
		font-family: var(--mono);
		font-size: 0.625rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.rl-empty {
		margin: 0;
		padding: 16px;
		font-size: 0.78rem;
		color: var(--fg-dim);
	}

	/* rows: hairlines between items */
	.rl-rows > .rl-item {
		border-bottom: 1px solid var(--border);
	}
	.rl-rows > .rl-item:last-child {
		border-bottom: 0;
	}

	/* grid: cards that wrap, headings span the row */
	.rl-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(var(--rl-min), 100%), 1fr));
		gap: 10px;
	}
	.rl-grid > .rl-head {
		grid-column: 1 / -1;
		padding-inline: 2px;
	}
	.rl-grid > .rl-item {
		border: 1px solid var(--border);
		border-radius: var(--radius-surface);
		background: var(--bg-elev);
		overflow: hidden;
	}
	.rl-grid .rl-hit {
		height: 100%;
		padding: 12px 14px;
	}
</style>
