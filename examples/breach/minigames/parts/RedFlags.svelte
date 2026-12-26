<script lang="ts">
	// After the call: every real red flag in the item, which ones the student
	// caught, and why each gives it away.
	import { Icon } from 'showcase';
	import type { InspectPart } from '../rounds.gen.js';

	let {
		parts,
		red,
		flagged,
		none = 'No red flags in this one. It really was safe.'
	}: {
		parts: InspectPart[];
		red: Record<string, string>;
		flagged: string[];
		/** Said when the item has no red flags. */
		none?: string;
	} = $props();

	const reds = $derived(parts.filter((p) => red[p.id]));
	const caught = $derived(reds.filter((p) => flagged.includes(p.id)).length);
</script>

{#if reds.length}
	<div class="flags">
		<span class="label">Red flags · {caught} of {reds.length} found</span>
		<ul>
			{#each reds as p (p.id)}
				<li class:got={flagged.includes(p.id)}>
					<Icon name={flagged.includes(p.id) ? 'check' : 'x'} size={13} strokeWidth={2.4} />
					<span>{#if p.label}<b>{p.label}</b>{' '}{/if}{red[p.id]}</span>
				</li>
			{/each}
		</ul>
	</div>
{:else}
	<p class="none">{none}</p>
{/if}

<style>
	.flags {
		margin-top: 16px;
	}
	.label {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	ul {
		list-style: none;
		margin: 8px 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	li {
		display: flex;
		gap: 8px;
		font-size: 0.84rem;
		line-height: 1.45;
		color: var(--fg-muted);
	}
	li :global(svg) {
		flex-shrink: 0;
		margin-top: 3px;
		color: var(--bad);
	}
	li.got :global(svg) {
		color: var(--good);
	}
	b {
		color: var(--fg);
	}
	.none {
		margin: 0;
		font-size: 0.95rem;
		line-height: 1.55;
	}
</style>
