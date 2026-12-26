<script lang="ts">
	// A sort (Spot the Impostor, Extension Audit, Permission Sorter): the
	// shared inspect round with no flags, one card at a time, each bin a call.
	// The mission carries the answers, so the floor judges each call here and
	// lays the sorted cards out at the end.
	import { Button, Icon } from 'showcase';
	import InspectRound from '../../minigames/inspect/InspectRound.svelte';
	import Why from '../../minigames/parts/Why.svelte';
	import { judgeInspect } from '../../minigames/judge.js';
	import type { InspectVerdict } from '../../minigames/round.js';
	import type { InspectItem } from '../../minigames/rounds.gen.js';
	import type { SortCard } from '../data/types.js';

	let {
		sort,
		onfinish
	}: { sort: { bins: [string, string]; cards: SortCard[] }; onfinish: (right: number, total: number) => void } = $props();

	type Card = InspectItem & SortCard;
	const cards = $derived<Card[]>(sort.cards.map((c, i) => ({ ...c, id: String(i), level: 0, red: {}, hint: '' })));
	const calls = $derived([
		{ id: sort.bins[0], label: sort.bins[0], icon: 'arrow-left' as const },
		{ id: sort.bins[1], label: sort.bins[1], icon: 'arrow-right' as const }
	]);

	let i = $state(0);
	let picks = $state<string[]>([]);
	let verdict = $state<InspectVerdict | null>(null);
	const done = $derived(i >= cards.length);

	function next() {
		verdict = null;
		i += 1;
		if (i >= cards.length) onfinish(picks.filter((p, k) => p === cards[k].answer).length, cards.length);
	}
</script>

{#if !done}
	{#key i}
		<InspectRound
			item={cards[i]}
			{verdict}
			{calls}
			task="{i + 1} of {cards.length}"
			oncommit={(a) => {
				picks = [...picks, a.call];
				verdict = judgeInspect(cards[i], a, sort.bins);
			}}
		>
			{#snippet surface({ item })}
				<div class="card" class:right={verdict?.ok} class:wrong={verdict && !verdict.ok}>
					<b>{item.text}</b>
					{#if item.sub}<span>{item.sub}</span>{/if}
				</div>
			{/snippet}
			{#snippet answered({ item })}
				<Why good={verdict?.ok}><b>{verdict?.ok ? 'Right' : 'Not quite'}: {item.answer}.</b> {item.why}</Why>
				<Button variant="primary" onclick={next}
					>{i + 1 < cards.length ? 'Next' : 'See how you did'}<Icon name="arrow-right" size={14} /></Button
				>
			{/snippet}
		</InspectRound>
	{/key}
{:else}
	<div class="sorted">
		{#each sort.bins as bin (bin)}
			<section>
				<span class="label">{bin}</span>
				<ul>
					{#each cards as c, k (k)}
						{#if c.answer === bin}
							<li class:miss={picks[k] !== c.answer}>
								<Icon name={picks[k] === c.answer ? 'check' : 'x'} size={12} />
								<span><b>{c.text}</b>{#if c.sub}<small>{c.sub}</small>{/if}</span>
							</li>
						{/if}
					{/each}
				</ul>
			</section>
		{/each}
	</div>
{/if}

<style>
	.card {
		display: grid;
		gap: 6px;
		padding: 26px 22px;
		border-radius: var(--radius-control);
		border: 1px solid var(--border-strong);
		background: var(--surface-raised);
		text-align: center;
	}
	.card b {
		font: 600 1.25rem/1.3 var(--mono);
		color: var(--fg);
		word-break: break-word;
	}
	.card span {
		font-size: 0.82rem;
		color: var(--fg-muted);
		line-height: 1.4;
	}
	.card.right {
		border-color: var(--good);
	}
	.card.wrong {
		border-color: var(--bad);
	}
	.sorted {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 14px;
	}
	.label {
		font-size: 0.7rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.sorted ul {
		display: grid;
		gap: 4px;
		margin: 6px 0 0;
		padding: 0;
		list-style: none;
	}
	.sorted li {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		padding: 7px 10px;
		border-radius: var(--radius-control);
		background: color-mix(in srgb, var(--good) 8%, transparent);
		color: var(--good);
	}
	.sorted li.miss {
		background: color-mix(in srgb, var(--bad) 8%, transparent);
		color: var(--bad);
	}
	.sorted li b {
		display: block;
		font: 600 0.8rem/1.3 var(--mono);
		color: var(--fg);
	}
	.sorted li small {
		display: block;
		font-size: 0.7rem;
		color: var(--fg-muted);
	}
</style>
