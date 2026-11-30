<script lang="ts">
	// Put the steps back in a safe order (Pipeline Patch): click them in turn.
	import { Icon } from 'showcase';
	import type { MiniGame } from '../data/types.js';

	type G = Extract<MiniGame, { kind: 'order' }>;
	let { g, onfinish }: { g: G; onfinish: (right: number, total: number) => void } = $props();

	/** A fixed shuffle, never the answer itself. */
	const deck = (() => {
		const ix = g.steps.map((_, i) => i);
		for (let k = ix.length - 1; k > 0; k--) {
			const j = (k * 7 + 3) % (k + 1);
			[ix[k], ix[j]] = [ix[j], ix[k]];
		}
		return ix.every((v, k) => v === k) ? [...ix].reverse() : ix;
	})();

	let order = $state<number[]>([]);
	let checked = $state(false);
	const add = (i: number) => !checked && !order.includes(i) && (order = [...order, i]);
	const undo = () => (order = order.slice(0, -1));
	function check() {
		checked = true;
		onfinish(order.filter((v, k) => v === k).length, g.steps.length);
	}
</script>

<div class="cols">
	<section>
		<span class="kicker">Steps</span>
		<ul class="g-list">
			{#each deck as i (i)}
				<li>
					<button class="g-opt" disabled={order.includes(i) || checked} onclick={() => add(i)}>
						<Icon name="plus" size={13} /><span>{g.steps[i].text}</span>
					</button>
				</li>
			{/each}
		</ul>
	</section>
	<section>
		<span class="kicker">Your pipeline</span>
		<ol class="pipe">
			{#each g.steps as _, k (k)}
				{@const i = order[k]}
				<li class:filled={i !== undefined} class:right={checked && i === k} class:wrong={checked && i !== k}>
					<span class="no">{k + 1}</span>
					<span class="tx">
						{#if i !== undefined}{g.steps[i].text}{:else}<em>Pick the next step</em>{/if}
						{#if checked}<small>{i === k ? g.steps[k].why : `Should be: ${g.steps[k].text}. ${g.steps[k].why}`}</small>{/if}
					</span>
				</li>
			{/each}
		</ol>
		{#if !checked}
			<div class="g-actions">
				<button class="btn ghost small" disabled={!order.length} onclick={undo}><Icon name="rotate-ccw" size={13} /> Undo</button>
				<button class="btn primary" disabled={order.length < g.steps.length} onclick={check}>Run the pipeline</button>
			</div>
		{/if}
	</section>
</div>

<style>
	.cols {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 18px;
	}
	.cols .g-list {
		margin-top: 8px;
	}
	.pipe {
		display: grid;
		gap: 0;
		margin: 8px 0 0;
		padding: 0;
		list-style: none;
	}
	.pipe li {
		position: relative;
		display: grid;
		grid-template-columns: 30px 1fr;
		gap: 10px;
		padding: 0 0 14px;
	}
	.pipe li:not(:last-child)::after {
		content: '';
		position: absolute;
		left: 14px;
		top: 30px;
		bottom: 0;
		width: 2px;
		background: rgba(255, 255, 255, 0.1);
	}
	.no {
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		border: 1.5px dashed rgba(255, 255, 255, 0.2);
		font: 700 0.74rem/1 var(--mono);
		color: #8da0ab;
	}
	.filled .no {
		border: 1.5px solid #22d3ee;
		color: #22d3ee;
	}
	.right .no {
		background: #4ade80;
		border-color: #4ade80;
		color: #05070c;
	}
	.wrong .no {
		background: #f87171;
		border-color: #f87171;
		color: #05070c;
	}
	.tx {
		display: grid;
		gap: 3px;
		padding-top: 5px;
		font-size: 0.88rem;
		color: #fff;
	}
	.tx em {
		font-style: normal;
		color: #6b7d88;
	}
	.tx small {
		font-size: 0.76rem;
		line-height: 1.4;
		color: #8da0ab;
	}
	.wrong .tx small {
		color: #fca5a5;
	}
</style>
