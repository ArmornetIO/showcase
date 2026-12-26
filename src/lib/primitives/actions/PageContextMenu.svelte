<script module lang="ts">
	import type { IconName } from '../../icons/Icon.svelte';

	export interface CtxFilterOption {
		v: string;
		l: string;
	}
	export interface CtxFilterGroup {
		title: string;
		options: CtxFilterOption[];
		/** An array makes the group multi-select: `set` is handed the clicked value to toggle. */
		current: string | string[];
		set: (v: string) => void;
	}
	export interface CtxSort {
		options: CtxFilterOption[];
		key: string;
		dir: 'asc' | 'desc';
		set: (key: string, dir: 'asc' | 'desc') => void;
	}
	export interface CtxChip {
		label: string;
		remove: () => void;
	}
	export interface CtxAction {
		label: string;
		/** What the action does when its label alone is generic ("New" →
		 *  "New vendor"): the button's accessible name, and what the org's agent
		 *  reads, so asked to "add a vendor" it can find the button. The label is
		 *  still what shows. */
		hint?: string;
		icon?: IconName;
		/** Greys the action and blocks the click — e.g. a form that is not fileable yet. */
		disabled?: boolean;
		/** Shows in-flight state on the action; implies disabled. */
		loading?: boolean;
		/** It only opens a drawer, dialog or menu, and saves nothing, so the org's
		 *  agent may press it. Any other action is only pointed at. */
		opens?: boolean;
		onclick: () => void;
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '../../icons/Icon.svelte';
	import { untrack } from 'svelte';
	import ActionsMenu, { type ActionMenuAction, type ActionMenuItem } from './ActionsMenu.svelte';
	import Select, { type SelectItem } from '../forms/Select.svelte';
	import { registerButtonHook, registerChoiceHook, registerSearchHook } from '../../agent/fieldHook.js';

	// Standardized per-page contextual menu, rendered in a page's LayoutHeader
	// `eyebrowActions` snippet: active-filter chips · Filter dropdown (search +
	// grouped facets) · Display dropdown (sort) · secondary ghost buttons · ⋯
	// overflow menu · a primary "New" button. Every section is optional, so each
	// page passes only the controls it needs. Modeled on the vendor-inventory
	// controls so all pages read identically.
	interface Props {
		chips?: CtxChip[];
		search?: { value: string; set: (v: string) => void; placeholder?: string };
		filterGroups?: CtxFilterGroup[];
		onClear?: () => void;
		sort?: CtxSort;
		secondary?: CtxAction[];
		/** Extra Display rows — how the page draws its content (layout, folding), under the sort. */
		display?: ActionMenuItem[];
		menu?: ActionMenuItem[];
		/** Swaps the ⋯ trigger, e.g. `plus` when the menu is a set of create actions. */
		menuIcon?: IconName;
		menuLabel?: string;
		/** Gives the trigger the primary action's accent, for when the menu replaces `primary`. */
		menuPrimary?: boolean;
		primary?: CtxAction;
		/** Page-specific control (e.g. a mesh layout picker) rendered at the start
		 *  of the toolbar, before the standard filter/display controls. */
		controls?: Snippet;
		/** Page-specific control rendered at the start of the actions zone. */
		actions?: Snippet;
	}
	let {
		chips = [],
		search,
		filterGroups = [],
		onClear,
		sort,
		secondary = [],
		display = [],
		menu = [],
		menuIcon = 'more-horizontal',
		menuLabel = 'More actions',
		menuPrimary = false,
		primary,
		controls,
		actions
	}: Props = $props();

	const hasFilter = $derived(!!search || filterGroups.length > 0);

	// The strip carries two kinds of thing and they are not peers: controls that
	// change what you are looking at (chips, Filter, Display) and actions that do
	// something to it (secondary, overflow, primary). Rendering them as one
	// undifferentiated row makes the user parse six items to find the one verb.
	// A hairline rule between the zones does that parsing for them.
	const hasControls = $derived(
		!!controls || chips.length > 0 || hasFilter || !!sort || display.length > 0
	);
	const hasActions = $derived(
		!!actions || secondary.length > 0 || menu.length > 0 || !!primary
	);

	// Both panels are Selects: the house popover owns placement, flipping, the
	// portal and dismissal, so a strip inside a clipped rail still opens in full.
	const filterItems = $derived<SelectItem[]>([
		...filterGroups.flatMap((g, i): SelectItem[] => [
			...(i ? [{ kind: 'separator' as const }] : []),
			{ kind: 'header', label: g.title },
			...g.options.map((o) =>
				Array.isArray(g.current)
					? { label: o.l, selected: g.current.includes(o.v), onclick: () => g.set(o.v) }
					: {
							label: o.l,
							selected: g.current === o.v,
							onclick: () => g.set(g.current === o.v ? 'all' : o.v)
						}
			)
		]),
		...(onClear
			? [{ kind: 'separator' as const }, { label: 'Clear filters', icon: 'x' as const, onclick: onClear }]
			: [])
	]);

	const displayItems = $derived<SelectItem[]>([
		...(sort
			? ([
					{ kind: 'header', label: 'Sort by' },
					...sort.options.map((s) => ({
						label: s.l,
						selected: sort.key === s.v,
						onclick: () => sort.set(s.v, sort.dir)
					})),
					{ kind: 'separator' },
					{
						label: sort.dir === 'asc' ? 'Ascending' : 'Descending',
						icon: sort.dir === 'asc' ? 'arrow-up' : 'arrow-down',
						onclick: () => sort.set(sort.key, sort.dir === 'asc' ? 'desc' : 'asc')
					}
				] satisfies SelectItem[])
			: []),
		...(sort && display.length ? [{ kind: 'separator' as const }] : []),
		...display
	]);

	// ── Page hooks ──────────────────────────────────────────────────────────────
	// The whole strip is the org's agent's to read and work, on every page that
	// renders one: search as `search`, each facet and the sort as a `choice`, and
	// every action, ⋯ row and Display row as a `button`. A row inside a closed
	// panel anchors on that panel's trigger. A view change runs as it arrives; an
	// action is pressable only when it `opens` something. The panels' own Selects
	// register nothing, since their rows are actions, not values.
	type Reg = { release: () => void; changed: () => void };
	let filterEl = $state<HTMLButtonElement | null>(null);
	let displayEl = $state<HTMLButtonElement | null>(null);
	let menuEl = $state<HTMLButtonElement | null>(null);
	let primaryEl = $state<HTMLButtonElement | null>(null);
	let secondaryEls = $state<(HTMLButtonElement | null)[]>([]);
	let viewChanged: (() => void)[] = [];

	const rowsOf = (items: ActionMenuItem[]) =>
		items.filter((i): i is ActionMenuAction => !i.kind || i.kind === 'item');
	const actionHook = (el: HTMLElement, a: CtxAction | ActionMenuAction, opens = a.opens ?? false): Reg =>
		registerButtonHook({
			el,
			name: ('hint' in a && a.hint) || a.label,
			label: ('hint' in a && a.hint) || a.label,
			opens,
			disabled: () => !!(a.disabled || ('loading' in a && a.loading)),
			press: a.onclick
		});

	$effect(() => {
		const regs: Reg[] = [];
		if (primaryEl && primary) regs.push(actionHook(primaryEl, primary));
		secondary.forEach((a, i) => {
			const el = secondaryEls[i];
			if (el) regs.push(actionHook(el, a));
		});
		if (menuEl) {
			const el = menuEl;
			regs.push(
				registerButtonHook({ el, label: menuLabel, opens: true, disabled: () => false, press: () => el.click() })
			);
			for (const r of rowsOf(menu)) regs.push(actionHook(el, r));
		}
		// Display rows change how the page draws, never data.
		if (displayEl) for (const r of rowsOf(display)) regs.push(actionHook(displayEl, r, true));
		return () => regs.forEach((r) => r.release());
	});

	$effect(() => {
		const regs: Reg[] = [];
		if (filterEl) {
			const el = filterEl;
			const s = search;
			if (s)
				regs.push(
					registerSearchHook({ el, placeholder: s.placeholder ?? 'Search…', value: () => s.value, set: s.set })
				);
			for (const g of filterGroups) {
				const vals = g.options.map((o) => o.v);
				regs.push(
					registerChoiceHook({
						el,
						name: g.title,
						value: () => (Array.isArray(g.current) ? g.current.join(', ') : g.current),
						options: () => (Array.isArray(g.current) ? vals : [...new Set(['all', ...vals])]),
						// ponytail: on a multi-select facet a select only adds; unticking stays
						// the person's until a deselect param is worth adding to `choice`.
						pick: (v) => (Array.isArray(g.current) ? !g.current.includes(v) && g.set(v) : g.set(v))
					})
				);
			}
		}
		if (displayEl && sort) {
			const el = displayEl;
			const s = sort;
			regs.push(
				registerChoiceHook({
					el,
					name: 'sort-by',
					value: () => s.key,
					options: () => s.options.map((o) => o.v),
					pick: (v) => s.set(v, s.dir)
				}),
				registerChoiceHook({
					el,
					name: 'sort-direction',
					value: () => s.dir,
					options: () => ['asc', 'desc'],
					pick: (v) => s.set(s.key, v === 'desc' ? 'desc' : 'asc')
				})
			);
		}
		viewChanged = regs.map((r) => r.changed);
		return () => regs.forEach((r) => r.release());
	});

	// A page that mutates its filter state in place re-renders nothing above, so
	// the agent hears the change from here.
	$effect(() => {
		void search?.value;
		for (const g of filterGroups) void g.current;
		void sort?.key;
		void sort?.dir;
		untrack(() => viewChanged.forEach((c) => c()));
	});

	const TRIGGER =
		'flex items-center gap-1 h-7 px-2 rounded-md font-mono text-[0.68rem] transition-colors';
	const triggerTone = (open: boolean) =>
		open
			? 'text-[var(--accent)] bg-[var(--accent-faint)]'
			: 'text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-raised)]';
</script>

<!-- Wraps rather than running off the right edge when a phone is narrower
     than the strip. -->
<div class="flex flex-wrap items-center justify-end gap-1.5 min-w-0">
	<!-- page-specific control slot (e.g. mesh layout picker) -->
	{@render controls?.()}

	<!-- active filter chips — inside the Filter panel when there is one, so a
	     long filter set doesn't push the strip off the page -->
	{#if chips.length && !hasFilter}
		<div class="flex items-center gap-1.5 min-w-0 overflow-x-auto no-scrollbar">
			{#each chips as c (c.label)}
				{@render chip(c.label, c.remove)}
			{/each}
		</div>
	{/if}

	<!-- Filter -->
	{#if hasFilter}
		<Select
			items={filterItems}
			placement="bottom-end"
			closeOnSelect={false}
			label="Filter"
			header={search || chips.length ? filterHeader : undefined}
			hook={false}
		>
			{#snippet trigger({ open, toggle })}
				<button
					bind:this={filterEl}
					type="button"
					onclick={toggle}
					aria-haspopup="menu"
					aria-expanded={open}
					class="{TRIGGER} {triggerTone(open)}"
				>
					<Icon name="filter" size={13} /> Filter
					{#if chips.length}
						<span
							class="flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-[var(--accent)]/20 text-[var(--accent)] text-[0.6rem] font-semibold"
							aria-label="{chips.length} active">{chips.length}</span
						>
					{/if}
				</button>
			{/snippet}
		</Select>
	{/if}

	<!-- Display (sort) -->
	{#if sort || display.length}
		<Select items={displayItems} placement="bottom-end" closeOnSelect={false} label="Display" hook={false}>
			{#snippet trigger({ open, toggle })}
				<button
					bind:this={displayEl}
					type="button"
					onclick={toggle}
					aria-haspopup="menu"
					aria-expanded={open}
					class="{TRIGGER} {triggerTone(open)}"
				>
					<Icon name="layers" size={13} /> Display <Icon name="chevron-down" size={12} />
				</button>
			{/snippet}
		</Select>
	{/if}

	<!-- zone rule — controls (what you see) | actions (what you do) -->
	{#if hasControls && hasActions}
		<span class="w-px h-4 mx-1 bg-[var(--border-strong)] shrink-0" aria-hidden="true"></span>
	{/if}

	{@render actions?.()}

	<!-- secondary ghost actions -->
	{#each secondary as a, i (a.label)}
		<button
			bind:this={secondaryEls[i]}
			type="button"
			onclick={a.onclick}
			disabled={a.disabled || a.loading}
			class="flex shrink-0 items-center whitespace-nowrap gap-1 h-7 px-2 rounded-md font-mono text-[0.68rem] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-raised)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
		>
			{#if a.icon}<Icon name={a.loading ? 'loader-2' : a.icon} size={13} />{/if}
			{a.label}
		</button>
	{/each}

	<!-- ⋯ overflow -->
	{#if menu.length}
		<ActionsMenu items={menu} placement="bottom-end">
			{#snippet trigger({ open: menuOpen, toggle })}
				<button
					bind:this={menuEl}
					type="button"
					onclick={toggle}
					aria-label={menuLabel}
					class="flex items-center justify-center transition-colors {menuPrimary
						? 'w-[38px] h-9 rounded-[var(--radius-control)] border text-[var(--accent)] hover:border-[var(--accent)] hover:bg-[var(--accent)]/20 ' +
							(menuOpen
								? 'border-[var(--accent)] bg-[var(--accent)]/20'
								: 'border-[var(--accent)]/45 bg-[var(--accent-faint-strong)]')
						: 'w-7 h-7 rounded-md ' +
							(menuOpen
								? 'text-[var(--accent)] bg-[var(--accent-faint)]'
								: 'text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-raised)]')}"
				>
					<!-- primary trigger matches ViewToggle's icon-mode button, its usual neighbour -->
					<Icon name={menuIcon} size={menuPrimary ? 16 : 15} />
				</button>
			{/snippet}
		</ActionsMenu>
	{/if}

	<!-- primary — the only accent-coloured item in the strip, but still in the
	     strip's weight class. A filled slab next to hairline ghosts is the
	     loudest thing on the page, and it is also the most page-specific: that
	     inverts the hierarchy the region exists to express. Outline + tint keeps
	     it unambiguously primary without shouting over the content. -->
	{#if primary}
		<button
			bind:this={primaryEl}
			type="button"
			onclick={primary.onclick}
			aria-label={primary.hint}
			disabled={primary.disabled || primary.loading}
			class="flex shrink-0 items-center whitespace-nowrap gap-1 h-7 px-2.5 rounded-md border border-[var(--accent)]/45 bg-[var(--accent-faint-strong)] text-[var(--accent)] font-mono text-[0.68rem] font-semibold hover:border-[var(--accent)] hover:bg-[var(--accent)]/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[var(--accent)]/45 disabled:hover:bg-[var(--accent-faint-strong)]"
		>
			<Icon name={primary.loading ? 'loader-2' : (primary.icon ?? 'plus')} size={13} />
			{primary.label}
		</button>
	{/if}
</div>

{#snippet chip(label: string, onremove: () => void)}
	<span
		class="flex items-center gap-1 h-6 pl-2 pr-1 rounded-md border border-[var(--accent)]/40 bg-[var(--accent-faint)] text-[var(--accent)] font-mono text-[0.66rem] whitespace-nowrap"
	>
		{label}
		<button
			type="button"
			onclick={onremove}
			class="flex items-center justify-center w-4 h-4 rounded hover:bg-[var(--accent)]/20"
			aria-label="Remove filter"><Icon name="x" size={11} /></button
		>
	</span>
{/snippet}

{#snippet filterHeader()}
	{#if chips.length}
		<!-- capped: the panel sizes to content, and an unwrapped chip row sets that -->
		<div class="flex flex-wrap gap-1.5 max-w-64 {search ? 'mb-2' : ''}">
			{#each chips as c (c.label)}
				{@render chip(c.label, c.remove)}
			{/each}
		</div>
	{/if}
	{#if search}{@render searchField()}{/if}
{/snippet}

{#snippet searchField()}
	<!-- The field draws the focus state itself (border + glyph go accent), so the
	     input's own outline is suppressed rather than doubled. -->
	<label
		class="group flex items-center gap-2 h-8 min-w-64 px-2.5 rounded-md border border-[var(--border)] bg-[var(--input-bg)] transition-colors hover:border-[var(--border-strong)] focus-within:border-[var(--accent)]/60 focus-within:bg-[var(--accent-faint)]"
	>
		<Icon
			name="search"
			size={13}
			class="shrink-0 text-[var(--fg-dim)] transition-colors group-focus-within:text-[var(--accent)]"
		/>
		<input
			type="text"
			value={search?.value ?? ''}
			oninput={(e) => search?.set((e.currentTarget as HTMLInputElement).value)}
			placeholder={search?.placeholder ?? 'Search…'}
			class="flex-1 min-w-0 p-0 border-0 bg-transparent outline-none! font-mono text-[0.72rem] text-[var(--fg)] placeholder:text-[var(--fg-dim)]"
		/>
		{#if search?.value}
			<button
				type="button"
				onclick={() => search?.set('')}
				aria-label="Clear search"
				class="shrink-0 flex items-center justify-center w-5 h-5 rounded text-[var(--fg-dim)] hover:text-[var(--fg)] hover:bg-[var(--surface-raised)]"
				><Icon name="x" size={11} /></button
			>
		{/if}
	</label>
{/snippet}

<style>
	.no-scrollbar::-webkit-scrollbar {
		display: none;
	}
	.no-scrollbar {
		scrollbar-width: none;
	}
</style>
