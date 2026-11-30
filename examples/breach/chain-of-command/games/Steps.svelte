<script lang="ts">
	// Pick every step that should be taken (Verify the Caller, Evidence Hunt).
	import { Icon } from 'showcase';
	import type { MiniGame } from '../data/types.js';

	type G = Extract<MiniGame, { kind: 'steps' }>;
	let { g, onfinish }: { g: G; onfinish: (right: number, total: number) => void } = $props();

	let on = $state<number[]>([]);
	let checked = $state(false);
	const toggle = (i: number) => !checked && (on = on.includes(i) ? on.filter((x) => x !== i) : [...on, i]);
	const isRight = (i: number) => g.items[i].good === on.includes(i);
	function check() {
		checked = true;
		onfinish(g.items.filter((_, i) => isRight(i)).length, g.items.length);
	}
</script>

<div class="steps" class:split={!!g.transcript}>
{#if g.transcript}
	<div class="transcript">
		<span class="kicker"><Icon name="play" size={11} /> Replay</span>
		{#each g.transcript as t, i (i)}
			<p class:them={t.who !== 'Help desk'}><b>{t.who}</b>{t.line}</p>
		{/each}
	</div>
{/if}

<ul class="g-list">
	{#each g.items as it, i (i)}
		<li>
			<button
				class="g-opt"
				class:on={on.includes(i)}
				class:right={checked && isRight(i)}
				class:wrong={checked && !isRight(i)}
				onclick={() => toggle(i)}
				aria-pressed={on.includes(i)}
			>
				<span class="box">{#if on.includes(i)}<Icon name="check" size={13} />{/if}</span>
				<span>{it.text}</span>
			</button>
			{#if checked}
				<p class="g-why" class:good={isRight(i)}>{it.good ? 'Should be taken. ' : 'Not this one. '}{it.why}</p>
			{/if}
		</li>
	{/each}
</ul>

</div>

{#if !checked}
	<div class="g-actions">
		<span class="g-note">{on.length} picked</span>
		<button class="btn primary" disabled={!on.length} onclick={check}>Check</button>
	</div>
{/if}

<style>
	.steps.split {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
		align-items: start;
	}
	@media (max-width: 820px) {
		.steps.split {
			grid-template-columns: 1fr;
		}
	}
	.transcript {
		display: grid;
		gap: 6px;
		padding: 12px;
		border-radius: 12px;
		background: rgba(0, 0, 0, 0.3);
		border: 1px solid rgba(255, 255, 255, 0.06);
	}
	.transcript p {
		margin: 0;
		max-width: 85%;
		padding: 7px 10px;
		border-radius: 12px 12px 12px 4px;
		background: rgba(255, 255, 255, 0.06);
		font-size: 0.82rem;
		line-height: 1.4;
		color: #dbe4ea;
	}
	.transcript p.them {
		justify-self: end;
		border-radius: 12px 12px 4px 12px;
		background: rgba(248, 113, 113, 0.1);
	}
	.transcript b {
		display: block;
		font-size: 0.68rem;
		color: #8da0ab;
	}
	.box {
		display: grid;
		place-items: center;
		flex: none;
		width: 20px;
		height: 20px;
		border-radius: 5px;
		border: 1.5px solid rgba(255, 255, 255, 0.3);
	}
	:global(.g-opt.on) .box {
		background: #22d3ee;
		border-color: #22d3ee;
		color: #05070c;
	}
</style>
