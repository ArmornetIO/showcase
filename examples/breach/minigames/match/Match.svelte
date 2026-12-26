<script lang="ts">
	// One match round: pair each thing with the owner behind it. Anything
	// without a clear owner is flagged, not guessed.
	import { Button, Icon } from 'showcase';
	import Actions from '../parts/Actions.svelte';
	import Why from '../parts/Why.svelte';
	import type { MatchVerdict, RoundProps } from '../round.js';
	import type { Match } from '../rounds.gen.js';

	let { item, verdict, oncommit }: RoundProps<Match, Record<string, string>, MatchVerdict> = $props();

	const owners = $derived([...item.right, { id: 'unattributed', text: 'Unattributed' }]);
	let picks = $state<Record<string, string>>({});
	let sent = $state(false);
	const ok = (id: string) => !!verdict && picks[id] === verdict.answer[id];
	const name = (id: string) => owners.find((o) => o.id === id)?.text ?? id;
	function commit() {
		sent = true;
		oncommit(picks);
	}
</script>

<ul class="rows">
	{#each item.left as l (l.id)}
		<li class:right={verdict && ok(l.id)} class:wrong={verdict && !ok(l.id)}>
			<div class="what">
				<b>{l.text}</b>
				{#if l.sub}<small>{l.sub}</small>{/if}
			</div>
			<div class="owners" role="radiogroup" aria-label="Owner of {l.text}">
				{#each owners as o (o.id)}
					<button
						role="radio"
						aria-checked={picks[l.id] === o.id}
						class="own"
						class:on={picks[l.id] === o.id}
						class:flag={o.id === 'unattributed'}
						disabled={sent}
						onclick={() => (picks = { ...picks, [l.id]: o.id })}
					>
						{#if o.id === 'unattributed'}<Icon name="flag" size={11} />{/if}{o.text}
					</button>
				{/each}
			</div>
			{#if verdict}
				<div class="why">
					<Why good={ok(l.id)}>{ok(l.id) ? '' : `It's ${name(verdict.answer[l.id])}. `}{item.why[l.id]}</Why>
				</div>
			{/if}
		</li>
	{/each}
</ul>
{#if !sent}
	<Actions note="{Object.keys(picks).length} of {item.left.length} matched">
		<Button variant="primary" disabled={Object.keys(picks).length < item.left.length} onclick={commit}>Check</Button>
	</Actions>
{/if}

<style>
	.rows {
		display: grid;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.rows li {
		display: grid;
		grid-template-columns: minmax(180px, 0.8fr) 2fr;
		gap: 6px 14px;
		align-items: center;
		padding: 10px 12px;
		border-radius: var(--radius-control);
		border: 1px solid var(--border);
		background: var(--surface-raised);
	}
	.rows li.right {
		border-color: color-mix(in srgb, var(--good) 50%, transparent);
	}
	.rows li.wrong {
		border-color: color-mix(in srgb, var(--bad) 50%, transparent);
	}
	.why {
		grid-column: 1 / -1;
	}
	.what b {
		display: block;
		font: 600 0.84rem/1.3 var(--mono);
		color: var(--fg);
		word-break: break-all;
	}
	.what small {
		font-size: 0.72rem;
		color: var(--fg-dim);
	}
	.owners {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.own {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 5px 10px;
		border: 1px solid var(--border-strong);
		border-radius: 999px;
		background: none;
		color: var(--fg-muted);
		font: inherit;
		font-size: 0.76rem;
		cursor: pointer;
	}
	.own:hover:not(:disabled) {
		border-color: var(--accent);
	}
	.own.on {
		background: var(--accent);
		border-color: var(--accent);
		color: color-mix(in srgb, var(--fg) 4%, black);
		font-weight: 600;
	}
	.own.flag {
		border-style: dashed;
	}
	.own.flag.on {
		background: var(--palette-gold);
		border-color: var(--palette-gold);
	}
</style>
