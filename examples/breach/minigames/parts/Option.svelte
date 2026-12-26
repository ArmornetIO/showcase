<script lang="ts" module>
	export type OptionResult = 'right' | 'wrong' | 'off';
</script>

<script lang="ts">
	// One answer a player can pick. Before the verdict it is on or off; after
	// it, right, the player's wrong pick, or neither. `check` draws a box for
	// a step where every right option is picked, rather than one.
	import type { Snippet } from 'svelte';
	import { Icon } from 'showcase';

	let {
		on = false,
		result,
		check = false,
		disabled = false,
		onclick,
		children
	}: {
		on?: boolean;
		result?: OptionResult | null;
		check?: boolean;
		disabled?: boolean;
		onclick?: () => void;
		children: Snippet;
	} = $props();
</script>

<button
	class="option"
	class:on={on && !result}
	class:right={result === 'right'}
	class:wrong={result === 'wrong'}
	class:off={result === 'off'}
	class:check
	type="button"
	aria-pressed={result ? undefined : on}
	disabled={disabled || !!result}
	{onclick}
>
	{#if check}
		<span class="box" class:ticked={on}>{#if on}<Icon name="check" size={13} />{/if}</span>
	{:else if result === 'right'}
		<Icon name="check-circle" size={16} />
	{:else if result === 'wrong'}
		<Icon name="x-circle" size={16} />
	{/if}
	<span class="text">{@render children()}</span>
</button>

<style>
	.option {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		width: 100%;
		padding: 12px 14px;
		border-radius: var(--radius-control);
		border: 1px solid var(--border-strong);
		background: var(--surface-raised);
		color: var(--fg);
		font: inherit;
		font-size: 0.9rem;
		font-weight: 600;
		text-align: left;
		cursor: pointer;
	}
	.check {
		align-items: center;
		font-weight: 400;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	.option > :global(svg) {
		flex-shrink: 0;
		margin-top: 1px;
	}
	.option:hover:not(:disabled) {
		border-color: color-mix(in srgb, var(--accent) 50%, var(--border-strong));
	}
	.option:disabled {
		cursor: default;
	}
	.on {
		border-color: var(--accent);
		background: color-mix(in srgb, var(--accent) 12%, transparent);
		box-shadow: inset 0 0 0 1px var(--accent);
	}
	.right {
		border-color: var(--good);
		background: color-mix(in srgb, var(--good) 10%, transparent);
	}
	.right > :global(svg) {
		color: var(--good);
	}
	.wrong {
		border-color: var(--bad);
		background: color-mix(in srgb, var(--bad) 10%, transparent);
	}
	.wrong > :global(svg) {
		color: var(--bad);
	}
	.off {
		opacity: 0.45;
	}
	.box {
		display: grid;
		place-items: center;
		flex: none;
		width: 20px;
		height: 20px;
		border-radius: 5px;
		border: 1.5px solid var(--border-strong);
	}
	.ticked {
		background: var(--accent);
		border-color: var(--accent);
		color: color-mix(in srgb, var(--fg) 4%, black);
	}
</style>
