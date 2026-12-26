<script lang="ts" module>
	import type { IconName } from 'showcase';

	/** One of the calls the student makes. */
	export interface Call {
		id: string;
		label: string;
		icon?: IconName;
		/** bad for the call that reports it, good for the one that trusts it,
		 *  ask for "ask a grown-up". */
		tone?: 'bad' | 'good' | 'ask';
		/** A line under the label, in a list of calls. */
		sub?: string;
		/** Why this call is right or wrong, shown once it's made. */
		why?: string;
	}
</script>

<script lang="ts">
	// The calls under the brief. A two-way call is a row of big tone buttons
	// that decide on a tap; a longer list is the shared Options, where a pick
	// waits for Continue so a stray tap doesn't lock in an answer, and stays up
	// after the call to show which was right and why.
	import { Button, Icon } from 'showcase';
	import Options, { type OptionResult } from './Options.svelte';

	let {
		calls,
		list = false,
		big = false,
		disabled = false,
		made,
		right,
		ondecide
	}: {
		calls: Call[];
		list?: boolean;
		big?: boolean;
		/** Not yet: the item needs a look first. */
		disabled?: boolean;
		made: string | null;
		/** Whether a call is right for this item. */
		right: (id: string) => boolean;
		ondecide: (id: string) => void;
	} = $props();

	let picked = $state<string | null>(null);
	$effect.pre(() => {
		if (made === null) picked = null;
	});

	const results = $derived.by(() => {
		if (made === null) return undefined;
		const r: Record<string, OptionResult> = {};
		for (const c of calls) r[c.id] = right(c.id) ? 'right' : made === c.id ? 'wrong' : 'off';
		return r;
	});
</script>

{#if list}
	<div class="list">
		<Options
			items={calls.map((c) => ({ id: c.id, text: c.label, sub: c.sub, why: c.why }))}
			bind:picked
			{results}
		/>
		{#if made === null}
			<Button
				variant="primary"
				disabled={disabled || picked === null}
				onclick={() => picked !== null && ondecide(picked)}>Continue<Icon name="arrow-right" size={14} /></Button
			>
		{/if}
	</div>
{:else}
	<div class="decide">
		{#each calls as c (c.id)}
			<button
				class="call"
				class:big
				class:bad={c.tone === 'bad'}
				class:good={c.tone === 'good'}
				class:ask={c.tone === 'ask'}
				type="button"
				disabled={disabled || made !== null}
				onclick={() => ondecide(c.id)}
				>{#if c.icon}<Icon name={c.icon} size={big ? 20 : 16} />{/if}{c.label}</button
			>
		{/each}
	</div>
{/if}

<style>
	.list {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin-top: auto;
	}
	.decide {
		display: grid;
		grid-template-columns: 1fr;
		gap: 10px;
		margin-top: auto;
	}
	.call {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		height: 50px;
		border-radius: 12px;
		border: 1px solid var(--border-strong);
		background: var(--surface-raised);
		color: var(--fg);
		font: inherit;
		font-size: 0.95rem;
		font-weight: 700;
		cursor: pointer;
	}
	.call.big {
		height: 62px;
		font-size: 1.05rem;
	}
	.call:disabled {
		opacity: 0.55;
		cursor: default;
	}
	.call.bad {
		border-color: color-mix(in srgb, var(--bad) 60%, transparent);
		background: color-mix(in srgb, var(--bad) 16%, transparent);
		color: color-mix(in srgb, var(--bad) 75%, var(--fg));
	}
	.call.good {
		border-color: color-mix(in srgb, var(--good) 60%, transparent);
		background: color-mix(in srgb, var(--good) 16%, transparent);
		color: color-mix(in srgb, var(--good) 75%, var(--fg));
	}
	.call.ask {
		border-color: color-mix(in srgb, var(--palette-violet) 60%, transparent);
		background: color-mix(in srgb, var(--palette-violet) 16%, transparent);
		color: color-mix(in srgb, var(--palette-violet) 75%, var(--fg));
	}
	.call:hover:not(:disabled) {
		filter: brightness(1.15);
	}
</style>
