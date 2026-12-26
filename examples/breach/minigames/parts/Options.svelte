<script lang="ts" module>
	export type { OptionResult } from './Option.svelte';
</script>

<script lang="ts">
	// A list of answers to pick one from. A pick waits for the host's Continue,
	// so a stray tap doesn't lock in an answer; once answered, each option shows
	// whether it was right, the player's wrong pick, or neither.
	import Option, { type OptionResult } from './Option.svelte';

	let {
		items,
		picked = $bindable(null),
		results
	}: {
		/** `sub` is a line under the answer; `why` shows once answered, on the
		 *  right answer and on the player's wrong pick. */
		items: { id: string; text: string; sub?: string; why?: string }[];
		picked?: string | null;
		/** Set once answered: how each option came out. */
		results?: Record<string, OptionResult>;
	} = $props();
</script>

<div class="options">
	{#each items as o (o.id)}
		{@const r = results?.[o.id]}
		<Option on={picked === o.id} result={results ? (r ?? 'off') : null} onclick={() => (picked = o.id)}>
			<span>{o.text}</span>
			{#if o.sub}<small>{o.sub}</small>{/if}
			{#if o.why && (r === 'right' || r === 'wrong')}<span class="why">{o.why}</span>{/if}
		</Option>
	{/each}
</div>

<style>
	.options {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	small {
		color: var(--fg-dim);
		font-size: 0.78rem;
		font-weight: 400;
	}
	.why {
		color: var(--fg-muted);
		font-size: 0.82rem;
		font-weight: 400;
		line-height: 1.45;
	}
</style>
