<script lang="ts">
	import { untrack } from 'svelte';
	import { registerChoiceHook } from '../../agent/fieldHook.js';
	interface Option {
		value: string;
		label: string;
		/** What picking it means, as the selected colour: Block reads red, Observe amber. */
		tone?: 'accent' | 'warn' | 'error';
	}

	interface Props {
		options: Option[];
		value: string;
		onchange: (v: string) => void;
		/** Names it for the org's agent. */
		name?: string;
		disabled?: boolean;
		/** `sm` fits a table row; `md` is the form control. */
		size?: 'sm' | 'md';
	}

	let { options, value, onchange, disabled = false, name, size = 'md' }: Props = $props();

	// Whole class strings, so Tailwind's scanner sees every one.
	const SELECTED: Record<NonNullable<Option['tone']>, string> = {
		accent: 'bg-[var(--accent-faint)] !border-[var(--accent)] text-[var(--accent)]',
		warn: 'bg-[color-mix(in_srgb,var(--palette-amber)_12%,transparent)] !border-[var(--palette-amber)] text-[var(--palette-amber)]',
		error:
			'bg-[color-mix(in_srgb,var(--palette-red)_12%,transparent)] !border-[var(--palette-red)] text-[var(--palette-red)]'
	};
	const SIZE = {
		md: 'px-4 py-[0.4rem] text-[0.78rem]',
		sm: 'px-2.5 py-[0.2rem] text-[0.7rem]'
	} as const;

	let hookEl = $state<HTMLElement | null>(null);
	let changed: (() => void) | undefined;
	$effect(() => {
		if (!hookEl) return;
		const h = registerChoiceHook({
			el: hookEl,
			name,
			label: hookEl.getAttribute('aria-label') ?? undefined,
			value: () => value,
			options: () => options.map((o) => o.value),
			pick: (v) => onchange(v)
		});
		changed = h.changed;
		return h.release;
	});
	$effect(() => {
		void (value);
		untrack(() => changed?.());
	});
</script>

<!--
	flex-wrap lets the buttons drop to a second row when the parent is too
	narrow to hold them inline. max-w-full + min-w-0 keep the group from
	forcing horizontal page scroll inside flex/grid items without explicit width.
-->
<div bind:this={hookEl} class="flex flex-wrap max-w-full min-w-0" role="group">
	{#each options as opt, i (opt.value)}
		{@const isFirst = i === 0}
		{@const isLast = i === options.length - 1}
		{@const isSelected = value === opt.value}
		<button
			type="button"
			class="{SIZE[size]} font-(family-name:--mono) border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] transition-[background,color,border-color] duration-[0.12s]
				{isFirst ? 'rounded-l-[5px]' : ''}
				{isLast ? 'rounded-r-[5px]' : '-mr-px'}
				{disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
				{isSelected
				? `${SELECTED[opt.tone ?? 'accent']} relative z-[1]`
				: (!disabled ? 'hover:bg-[var(--surface-raised)]' : '')}"
			disabled={disabled}
			onclick={() => { if (!disabled) onchange(opt.value); }}
		>
			{opt.label}
		</button>
	{/each}
</div>
