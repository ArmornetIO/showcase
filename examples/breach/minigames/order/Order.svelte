<script lang="ts">
	// One order round: put the steps back in a safe order by picking them in
	// turn. The steps come in a fixed shuffle that is never the answer.
	import { Button, Icon } from 'showcase';
	import Actions from '../parts/Actions.svelte';
	import Option from '../parts/Option.svelte';
	import type { OrderVerdict, RoundProps } from '../round.js';
	import type { Order } from '../rounds.gen.js';

	let {
		item,
		verdict,
		oncommit,
		pool = 'Steps',
		line = 'Your order',
		go = 'Check the order'
	}: RoundProps<Order, number[], OrderVerdict> & {
		/** Heads the steps to pick from. */
		pool?: string;
		/** Heads the order being built. */
		line?: string;
		/** The commit button. */
		go?: string;
	} = $props();

	const deck = $derived.by(() => {
		const ix = item.steps.map((_, i) => i);
		for (let k = ix.length - 1; k > 0; k--) {
			const j = (k * 7 + 3) % (k + 1);
			[ix[k], ix[j]] = [ix[j], ix[k]];
		}
		return ix.every((v, k) => v === k) ? [...ix].reverse() : ix;
	});

	let order = $state<number[]>([]);
	let sent = $state(false);
	const add = (i: number) => !sent && !order.includes(i) && (order = [...order, i]);
	const undo = () => (order = order.slice(0, -1));
	function commit() {
		sent = true;
		oncommit(order);
	}
</script>

<div class="cols">
	<section>
		<span class="label">{pool}</span>
		<ul class="list">
			{#each deck as i (i)}
				<li>
					<Option disabled={order.includes(i) || sent} onclick={() => add(i)}
						><span class="add"><Icon name="plus" size={13} />{item.steps[i].text}</span></Option
					>
				</li>
			{/each}
		</ul>
	</section>
	<section>
		<span class="label">{line}</span>
		<ol class="pipe">
			{#each item.steps as step, k (k)}
				{@const i = order[k]}
				{@const ok = verdict?.slots[k]}
				<li class:filled={i !== undefined} class:right={verdict && ok} class:wrong={verdict && !ok}>
					<span class="no">{k + 1}</span>
					<span class="tx">
						{#if i !== undefined}{item.steps[i].text}{:else}<em>Pick the next step</em>{/if}
						{#if verdict}<small>{ok ? step.why : `Should be: ${step.text}. ${step.why}`}</small>{/if}
					</span>
				</li>
			{/each}
		</ol>
		{#if !sent}
			<Actions>
				<Button size="sm" disabled={!order.length} onclick={undo}><Icon name="rotate-ccw" size={13} /> Undo</Button>
				<Button variant="primary" disabled={order.length < item.steps.length} onclick={commit}>{go}</Button>
			</Actions>
		{/if}
	</section>
</div>

<style>
	.cols {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 18px;
	}
	.label {
		font: 600 0.64rem/1.3 var(--mono);
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.list {
		display: grid;
		gap: 6px;
		margin: 8px 0 0;
		padding: 0;
		list-style: none;
	}
	.add {
		display: flex;
		align-items: center;
		gap: 8px;
		font-weight: 400;
	}
	.pipe {
		display: grid;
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
		background: var(--border);
	}
	.no {
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		border: 1.5px dashed var(--border-strong);
		font: 700 0.74rem/1 var(--mono);
		color: var(--fg-dim);
	}
	.filled .no {
		border: 1.5px solid var(--accent);
		color: var(--accent);
	}
	.right .no {
		background: var(--good);
		border-color: var(--good);
		color: color-mix(in srgb, var(--fg) 4%, black);
	}
	.wrong .no {
		background: var(--bad);
		border-color: var(--bad);
		color: color-mix(in srgb, var(--fg) 4%, black);
	}
	.tx {
		display: grid;
		gap: 3px;
		padding-top: 5px;
		font-size: 0.88rem;
		color: var(--fg);
	}
	.tx em {
		font-style: normal;
		color: var(--fg-dim);
	}
	.tx small {
		font-size: 0.76rem;
		line-height: 1.4;
		color: var(--fg-muted);
	}
	.wrong .tx small {
		color: color-mix(in srgb, var(--bad) 45%, var(--fg));
	}
</style>
