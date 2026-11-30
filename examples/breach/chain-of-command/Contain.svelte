<script lang="ts">
	// The case's mini-game, in a frame that says what it is and what it fixed.
	import { Icon } from 'showcase';
	import Chain from './games/Chain.svelte';
	import Diff from './games/Diff.svelte';
	import Match from './games/Match.svelte';
	import Order from './games/Order.svelte';
	import Score from './games/Score.svelte';
	import Sort from './games/Sort.svelte';
	import Steps from './games/Steps.svelte';
	import Trace from './games/Trace.svelte';
	import { COST, type Game } from './game.svelte.js';

	/** frozen: a timed mini-game's clock holds still, for the Game studio. */
	let { game, frozen = false }: { game: Game; frozen?: boolean } = $props();
	const m = $derived(game.mission);
	const g = $derived(m.contain);
	let result = $state<{ right: number; total: number } | null>(null);
	const finish = (right: number, total: number) => {
		result = { right, total };
		game.finishPlay(right, total);
	};
	const report = () => {
		game.open = null;
		game.floor = 'G';
		game.phase = 'debrief';
	};
</script>

<div class="contain">
	<div class="frame panel">
		<span class="hud" aria-hidden="true"></span>
		<header>
			<div>
				<span class="kicker">Contain · {m.title}</span>
				<h2>{g.title}</h2>
				<p>{g.prompt}</p>
			</div>
			{#if !result}
				<button class="btn ghost small" onclick={() => (game.phase = 'explore')}><Icon name="arrow-left" size={13} /> Back to the floor</button>
			{/if}
		</header>
		<div class="body">
			{#key m.n}
			{#if g.kind === 'steps'}<Steps {g} onfinish={finish} />
			{:else if g.kind === 'sort'}<Sort {g} onfinish={finish} />
			{:else if g.kind === 'order'}<Order {g} onfinish={finish} />
			{:else if g.kind === 'match'}<Match {g} onfinish={finish} />
			{:else if g.kind === 'trace'}<Trace {g} onfinish={finish} />
			{:else if g.kind === 'score'}<Score {g} onfinish={finish} />
			{:else if g.kind === 'diff'}<Diff {g} onfinish={finish} />
			{:else if g.kind === 'chain'}<Chain {g} onfinish={finish} {frozen} />{/if}
			{/key}
		</div>
		{#if result}
			<footer class="result">
				<div class="score">
					<b>{result.right}<small>/{result.total}</small></b>
					<span>
						{result.right === result.total ? 'Clean. Nothing missed.' : result.right >= result.total / 2 ? 'Contained, with a few things to learn from.' : 'Contained, the long way round.'}
						{#if result.right < result.total}<em>+{(result.total - result.right) * COST.wrongPlay} min on the case clock</em>{/if}
					</span>
				</div>
				<div class="fixed">
					<span class="kicker">Set in motion</span>
					<ul>
						{#each m.review.change as c, i (i)}<li><Icon name="check" size={13} />{c}</li>{/each}
					</ul>
				</div>
				<button class="btn primary" onclick={report}><Icon name="arrow-down" size={15} /> Report back to the Briefing Room</button>
			</footer>
		{/if}
	</div>
</div>

<style>
	.contain {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		padding: 24px;
		background: rgba(4, 6, 10, 0.72);
		backdrop-filter: blur(4px);
		z-index: 5;
	}
	.frame {
		position: relative;
		display: flex;
		flex-direction: column;
		width: min(920px, 100%);
		max-height: 100%;
		overflow: hidden;
	}
	.frame header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 16px;
		padding: 20px 22px 14px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.07);
	}
	h2 {
		margin: 2px 0 4px;
		font-size: 1.7rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		color: #fff;
	}
	header p {
		margin: 0;
		max-width: 60ch;
		font-size: 0.9rem;
		line-height: 1.45;
		color: #b9c5cc;
	}
	.body {
		padding: 16px 22px 20px;
		overflow-y: auto;
	}
	.result {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 20px;
		padding: 16px 22px;
		border-top: 1px solid rgba(255, 255, 255, 0.07);
		background: rgba(74, 222, 128, 0.05);
		animation: up 0.35s ease-out;
	}
	@keyframes up {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
	}
	.score {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.score b {
		font: 800 2rem/1 var(--mono);
		color: #4ade80;
	}
	.score small {
		font-size: 1rem;
		color: #8da0ab;
	}
	.score span {
		display: grid;
		max-width: 200px;
		font-size: 0.82rem;
		color: #dbe4ea;
	}
	.score em {
		font-style: normal;
		font-size: 0.72rem;
		color: #fca5a5;
	}
	.fixed ul {
		display: grid;
		gap: 3px;
		margin: 4px 0 0;
		padding: 0;
		list-style: none;
	}
	.fixed li {
		display: flex;
		gap: 6px;
		font-size: 0.8rem;
		line-height: 1.35;
		color: #bbf7d0;
	}
	@media (max-width: 820px) {
		.result {
			grid-template-columns: 1fr;
		}
	}
</style>
