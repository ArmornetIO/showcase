<script lang="ts">
	// Match each package or domain to the company behind it (Vendor Match).
	// Anything without a clear owner is flagged, not guessed.
	import { Icon } from 'showcase';
	import type { MiniGame } from '../data/types.js';

	type G = Extract<MiniGame, { kind: 'match' }>;
	let { g, onfinish }: { g: G; onfinish: (right: number, total: number) => void } = $props();

	const owners = $derived([...g.right, { id: 'unattributed', text: 'Unattributed' }]);
	let picks = $state<Record<string, string>>({});
	let checked = $state(false);
	const ok = (id: string) => picks[id] === g.answer[id];
	function check() {
		checked = true;
		onfinish(g.left.filter((l) => ok(l.id)).length, g.left.length);
	}
	const name = (id: string) => owners.find((o) => o.id === id)?.text ?? id;
</script>

<ul class="rows">
	{#each g.left as l (l.id)}
		<li class:right={checked && ok(l.id)} class:wrong={checked && !ok(l.id)}>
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
						disabled={checked}
						onclick={() => (picks = { ...picks, [l.id]: o.id })}
					>
						{#if o.id === 'unattributed'}<Icon name="flag" size={11} />{/if}{o.text}
					</button>
				{/each}
			</div>
			{#if checked}
				<p class="g-why" class:good={ok(l.id)}>
					{ok(l.id) ? '' : `It's ${name(g.answer[l.id])}. `}{g.why[l.id]}
				</p>
			{/if}
		</li>
	{/each}
</ul>
{#if !checked}
	<div class="g-actions">
		<span class="g-note">{Object.keys(picks).length} of {g.left.length} matched</span>
		<button class="btn primary" disabled={Object.keys(picks).length < g.left.length} onclick={check}>Check</button>
	</div>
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
		border-radius: 10px;
		border: 1px solid rgba(255, 255, 255, 0.07);
		background: rgba(255, 255, 255, 0.025);
	}
	.rows li.right {
		border-color: rgba(74, 222, 128, 0.5);
	}
	.rows li.wrong {
		border-color: rgba(248, 113, 113, 0.5);
	}
	.rows .g-why {
		grid-column: 1 / -1;
	}
	.what b {
		display: block;
		font: 600 0.84rem/1.3 var(--mono);
		color: #fff;
		word-break: break-all;
	}
	.what small {
		font-size: 0.72rem;
		color: #8da0ab;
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
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 999px;
		background: none;
		color: #cfdbe1;
		font: inherit;
		font-size: 0.76rem;
		cursor: pointer;
	}
	.own:hover:not(:disabled) {
		border-color: #22d3ee;
	}
	.own.on {
		background: #22d3ee;
		border-color: #22d3ee;
		color: #05070c;
		font-weight: 600;
	}
	.own.flag {
		border-style: dashed;
	}
	.own.flag.on {
		background: #f5c451;
		border-color: #f5c451;
	}
</style>
