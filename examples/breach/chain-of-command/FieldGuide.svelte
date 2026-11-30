<script lang="ts">
	// The Field Guide: one card per concept, unlocked case by case. Bonus cards
	// come from finding every bonus clue in a case.
	import { Icon } from 'showcase';
	import { GUIDE } from './data/guide.js';
	import { MISSIONS } from './data/missions/index.js';
	import type { Game } from './game.svelte.js';

	let { game, onclose }: { game: Game; onclose: () => void } = $props();
	const where = (taught: number[]) => taught.map((n) => (n === MISSIONS.length ? 'the finale' : `Case ${n}`)).join(', ');
	const bonus = MISSIONS.filter((m) => m.bonusCard).map((m) => ({ ...m.bonusCard!, from: m }));
</script>

<div class="guideview">
	<header class="bar">
		<div>
			<span class="kicker">Field Guide</span>
			<h2>What every floor should know</h2>
			<p>{game.cards.length} of {GUIDE.length + bonus.length} cards. Each explains one idea in plain words, with a real-world example to look up.</p>
		</div>
		<button class="btn ghost" onclick={onclose}><Icon name="arrow-left" size={14} /> Back</button>
	</header>
	<div class="scroll">
		<div class="grid-cards">
			{#each GUIDE as c (c.id)}
				{@const has = game.cards.includes(c.id)}
				<article class="card" class:has>
					<span class="kicker">{c.topic}</span>
					<b>{c.title}</b>
					{#if has}
						<p>{c.body}</p>
						{#if c.lookup}<small><Icon name="search" size={11} /> Look up: {c.lookup}{#if c.check}<em> · details to verify</em>{/if}</small>{/if}
					{:else}
						<p class="locked"><Icon name="lock" size={12} /> Taught in {where(c.taught)}</p>
					{/if}
				</article>
			{/each}
		</div>
		<h3><Icon name="star" size={14} /> Bonus cards</h3>
		<div class="grid-cards">
			{#each bonus as c (c.id)}
				{@const has = game.cards.includes(c.id)}
				<article class="card bonus" class:has>
					<span class="kicker">Bonus · {c.from.title}</span>
					<b>{has ? c.title : '???'}</b>
					{#if has}
						<p>{c.body}</p>
						{#if c.lookup}<small><Icon name="search" size={11} /> Look up: {c.lookup}</small>{/if}
					{:else}
						<p class="locked"><Icon name="lock" size={12} /> Find every bonus clue in {c.from.finale ? 'the finale' : `Case ${c.from.n}`}</p>
					{/if}
				</article>
			{/each}
		</div>
	</div>
</div>

<style>
	.guideview {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 22px 28px 24px;
		background: rgba(4, 6, 10, 0.92);
		backdrop-filter: blur(6px);
		z-index: 8;
	}
	.bar {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 16px;
	}
	h2 {
		margin: 2px 0;
		font-size: 1.8rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		color: #fff;
	}
	.bar p {
		margin: 0;
		font-size: 0.86rem;
		color: #b9c5cc;
	}
	.scroll {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		padding-right: 6px;
	}
	h3 {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 22px 0 10px;
		font-size: 0.9rem;
		color: #f5c451;
	}
	.grid-cards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
		gap: 12px;
	}
	.card {
		display: grid;
		align-content: start;
		gap: 6px;
		padding: 16px;
		border-radius: 14px;
		border: 1px dashed rgba(255, 255, 255, 0.12);
		background: rgba(255, 255, 255, 0.02);
	}
	.card.has {
		border: 1px solid rgba(34, 211, 238, 0.3);
		background: linear-gradient(170deg, rgba(34, 211, 238, 0.08), rgba(255, 255, 255, 0.02));
	}
	.card.bonus.has {
		border-color: rgba(245, 196, 81, 0.4);
		background: linear-gradient(170deg, rgba(245, 196, 81, 0.1), rgba(255, 255, 255, 0.02));
	}
	.card b {
		font-size: 1.02rem;
		color: #fff;
	}
	.card:not(.has) b {
		color: #6b7d88;
	}
	.card p {
		margin: 0;
		font-size: 0.84rem;
		line-height: 1.5;
		color: #cfdbe1;
	}
	.card small {
		display: block;
		font-size: 0.74rem;
		color: #8da0ab;
	}
	.card em {
		font-style: normal;
		color: #fdba74;
	}
	.locked {
		display: flex;
		align-items: center;
		gap: 6px;
		color: #6b7d88 !important;
	}
</style>
