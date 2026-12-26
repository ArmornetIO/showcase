<script lang="ts">
	// Monday's and Friday's picks: one choice from a list, waiting for
	// Continue. Once called, the pick shows whether it held.
	import { Icon } from 'showcase';

	let {
		list,
		picked = $bindable(),
		answered,
		right
	}: {
		list: { id: string; label: string; detail?: string }[];
		picked: string | null;
		answered: boolean;
		right: (id: string) => boolean;
	} = $props();
</script>

<div class="choices" role="radiogroup">
	{#each list as c (c.id)}
		{@const shown = answered && picked === c.id}
		<button
			class="choice"
			class:picked={!answered && picked === c.id}
			class:right={shown && right(c.id)}
			class:wrong={shown && !right(c.id)}
			class:off={answered && picked !== c.id}
			role="radio"
			aria-checked={picked === c.id}
			disabled={answered}
			onclick={() => (picked = c.id)}
		>
			<span class="c-label">
				{#if shown}<Icon name={right(c.id) ? 'check-circle' : 'x-circle'} size={16} />{/if}
				{c.label}
			</span>
			{#if c.detail}<small>{c.detail}</small>{/if}
		</button>
	{/each}
</div>

<style>
	.choices {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.choice {
		display: flex;
		flex-direction: column;
		gap: 3px;
		padding: 11px 14px;
		border-radius: var(--radius-control);
		border: 1px solid var(--border-strong);
		background: var(--glass);
		color: var(--fg);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.choice:hover:not(:disabled) {
		border-color: color-mix(in srgb, var(--tone) 50%, var(--border-strong));
	}
	.choice:disabled {
		cursor: default;
	}
	.choice small {
		font-size: 0.78rem;
		color: var(--fg-dim);
		overflow-wrap: anywhere;
	}
	.c-label {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		font-weight: 600;
		font-size: 0.9rem;
	}
	.c-label :global(svg) {
		flex-shrink: 0;
		margin-top: 1px;
	}
	.choice.picked {
		border-color: var(--tone);
		background: color-mix(in srgb, var(--tone) 12%, transparent);
		box-shadow: inset 0 0 0 1px var(--tone);
	}
	.choice.right {
		border-color: var(--good);
		background: color-mix(in srgb, var(--good) 10%, transparent);
	}
	.choice.right :global(svg) {
		color: var(--good);
	}
	.choice.wrong {
		border-color: var(--bad);
		background: color-mix(in srgb, var(--bad) 10%, transparent);
	}
	.choice.wrong :global(svg) {
		color: var(--bad);
	}
	.choice.off {
		opacity: 0.45;
	}
</style>
