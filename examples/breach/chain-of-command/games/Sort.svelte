<script lang="ts">
	// One card at a time into one of two bins (Spot the Impostor, Extension
	// Audit, Permission Sorter). Arrow keys sort too.
	import { Icon } from 'showcase';
	import type { MiniGame } from '../data/types.js';

	type G = Extract<MiniGame, { kind: 'sort' }>;
	let { g, onfinish }: { g: G; onfinish: (right: number, total: number) => void } = $props();

	let i = $state(0);
	let picks = $state<(0 | 1)[]>([]);
	let shown = $state<0 | 1 | null>(null);
	const it = $derived(g.items[i]);
	const done = $derived(picks.length >= g.items.length && shown === null);

	function sort(bin: 0 | 1) {
		if (shown !== null || i >= g.items.length) return;
		picks = [...picks, bin];
		shown = bin;
	}
	function next() {
		shown = null;
		i += 1;
		if (i >= g.items.length) onfinish(picks.filter((p, k) => p === g.items[k].bin).length, g.items.length);
	}
	function key(e: KeyboardEvent) {
		if (e.key === 'ArrowLeft') sort(0);
		else if (e.key === 'ArrowRight') sort(1);
		else if ((e.key === 'Enter' || e.key === ' ') && shown !== null) next();
	}
</script>

<svelte:window onkeydown={key} />

{#if !done && it}
	<div class="deal">
		<span class="g-note">{i + 1} of {g.items.length}</span>
		<div class="card" class:right={shown !== null && shown === it.bin} class:wrong={shown !== null && shown !== it.bin}>
			<b>{it.text}</b>
			{#if it.sub}<span>{it.sub}</span>{/if}
		</div>
		{#if shown === null}
			<div class="bins">
				<button class="bin" onclick={() => sort(0)}><Icon name="arrow-left" size={14} /> {g.bins[0]}</button>
				<button class="bin" onclick={() => sort(1)}>{g.bins[1]} <Icon name="arrow-right" size={14} /></button>
			</div>
		{:else}
			<p class="g-why" class:good={shown === it.bin}>
				<b>{shown === it.bin ? 'Right' : 'Not quite'}: {g.bins[it.bin]}.</b>
				{it.why}
			</p>
			<button class="btn primary" onclick={next}>{i + 1 < g.items.length ? 'Next' : 'See how you did'} <Icon name="arrow-right" size={14} /></button>
		{/if}
	</div>
{:else}
	<div class="sorted">
		{#each [0, 1] as b (b)}
			<section>
				<span class="kicker">{g.bins[b]}</span>
				<ul>
					{#each g.items as x, k (k)}
						{#if x.bin === b}
							<li class:miss={picks[k] !== x.bin}>
								<Icon name={picks[k] === x.bin ? 'check' : 'x'} size={12} />
								<span><b>{x.text}</b>{#if x.sub}<small>{x.sub}</small>{/if}</span>
							</li>
						{/if}
					{/each}
				</ul>
			</section>
		{/each}
	</div>
{/if}

<style>
	.deal {
		display: grid;
		justify-items: center;
		gap: 14px;
		padding: 10px 0;
	}
	.card {
		display: grid;
		gap: 6px;
		width: min(440px, 100%);
		padding: 26px 22px;
		border-radius: 16px;
		border: 1px solid rgba(255, 255, 255, 0.12);
		background: linear-gradient(180deg, #121823, #0b1018);
		text-align: center;
		box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
		animation: deal 0.3s ease-out;
	}
	@keyframes deal {
		from {
			opacity: 0;
			transform: translateY(10px) rotate(-2deg);
		}
	}
	.card b {
		font: 600 1.25rem/1.3 var(--mono);
		color: #fff;
		word-break: break-word;
	}
	.card span {
		font-size: 0.82rem;
		color: #8da0ab;
		line-height: 1.4;
	}
	.card.right {
		border-color: #4ade80;
	}
	.card.wrong {
		border-color: #f87171;
	}
	.bins {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
		width: min(440px, 100%);
	}
	.bin {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		padding: 14px;
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.04);
		color: #fff;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	.bin:hover {
		border-color: #22d3ee;
		background: rgba(34, 211, 238, 0.08);
	}
	.deal .g-why {
		width: min(440px, 100%);
	}
	.sorted {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 14px;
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
		border-radius: 8px;
		background: rgba(74, 222, 128, 0.07);
		color: #4ade80;
	}
	.sorted li.miss {
		background: rgba(248, 113, 113, 0.08);
		color: #f87171;
	}
	.sorted li b {
		display: block;
		font: 600 0.8rem/1.3 var(--mono);
		color: #fff;
	}
	.sorted li small {
		display: block;
		font-size: 0.7rem;
		color: #8da0ab;
	}
</style>
