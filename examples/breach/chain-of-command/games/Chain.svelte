<script lang="ts">
	// Up the Chain: a timed run up the building, handing each floor the piece
	// from the floor below. A wrong pick or a skip leaves a gap that shows up in
	// the CEO's briefing.
	import { Icon } from 'showcase';
	import { untrack } from 'svelte';
	import Portrait from '../Portrait.svelte';
	import { CAST } from '../data/cast.js';
	import { floorName } from '../data/building.js';
	import type { ChainStop } from '../data/types.js';

	type G = { seconds: number; stops: ChainStop[] };
	/** frozen: the clock holds still, for the Game studio. */
	let { g, onfinish, frozen = false }: { g: G; onfinish: (right: number, total: number) => void; frozen?: boolean } = $props();

	let at = $state(0);
	let gaps = $state<number[]>([]);
	let left = $state(untrack(() => g.seconds));
	let flash = $state<'good' | 'gap' | null>(null);
	const over = $derived(at >= g.stops.length);

	$effect(() => {
		if (over || frozen) return;
		const id = setInterval(() => {
			left -= 1;
			if (left <= 0) {
				gaps = [...gaps, ...g.stops.map((_, i) => i).slice(at)];
				at = g.stops.length;
			}
		}, 1000);
		return () => clearInterval(id);
	});
	$effect(() => {
		if (over) onfinish(g.stops.length - gaps.length, g.stops.length);
	});

	function hand(good: boolean) {
		if (!good) gaps = [...gaps, at];
		flash = good ? 'good' : 'gap';
		setTimeout(() => (flash = null), 450);
		at += 1;
	}
	const stop = $derived(g.stops[at]);
	/** A fixed order, so the right answer isn't always first. */
	const order = (n: number, k: number) => Array.from({ length: n }, (_, i) => (i + k) % n);
</script>

<div class="run">
	<ol class="climb" aria-label="The climb">
		{#each g.stops as s, i (i)}
			<li class:done={i < at} class:gap={gaps.includes(i)} class:now={i === at}>
				<span class="dot"></span>
				<span>{floorName(s.floor)}</span>
			</li>
		{/each}
	</ol>

	<div class="stage">
		<div class="timer" class:low={left <= 15}>
			<Icon name="clock" size={14} /> {Math.max(0, left)}s
			<span class="meter"><i style:width="{(Math.max(0, left) / g.seconds) * 100}%"></i></span>
		</div>

		{#if !over && stop}
			{#key at}
				<div class="ask" class:flash-good={flash === 'good'} class:flash-gap={flash === 'gap'}>
					<div class="who">
						<Portrait id={stop.who} size={56} />
						<div>
							<span class="kicker">{floorName(stop.floor)}</span>
							<b>{CAST[stop.who].name}</b>
						</div>
					</div>
					<p class="q">{stop.ask}</p>
					<ul class="g-list">
						{#each order(stop.options.length, at) as k (k)}
							<li><button class="g-opt" onclick={() => hand(stop.options[k].good)}><Icon name="arrow-up" size={13} /><span>{stop.options[k].text}</span></button></li>
						{/each}
					</ul>
					<button class="skip" onclick={() => hand(false)}>Skip this floor</button>
				</div>
			{/key}
		{:else}
			<div class="brief">
				<span class="kicker">What reaches the CEO</span>
				<ol>
					{#each g.stops as s, i (i)}
						<li class:gap={gaps.includes(i)}>
							<span class="fl">{floorName(s.floor)}</span>
							{#if gaps.includes(i)}<em>Missing: what {CAST[s.who].name.split(' ')[0]} knew</em>{:else}{s.gives}{/if}
						</li>
					{/each}
				</ol>
			</div>
		{/if}
	</div>
</div>

<style>
	.run {
		display: grid;
		grid-template-columns: 170px 1fr;
		gap: 18px;
	}
	.climb {
		display: flex;
		flex-direction: column-reverse;
		justify-content: flex-end;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.climb li {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 6px 8px;
		border-radius: 8px;
		font-size: 0.76rem;
		color: #6b7d88;
	}
	.dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		border: 1.5px solid currentColor;
	}
	.climb li.done {
		color: #4ade80;
	}
	.climb li.done .dot {
		background: currentColor;
	}
	.climb li.gap {
		color: #f87171;
	}
	.climb li.now {
		color: #fff;
		background: rgba(245, 196, 81, 0.12);
	}
	.climb li.now .dot {
		border-color: #f5c451;
		background: #f5c451;
		box-shadow: 0 0 10px #f5c451;
	}
	.stage {
		display: grid;
		gap: 12px;
		align-content: start;
	}
	.timer {
		display: flex;
		align-items: center;
		gap: 8px;
		font: 700 0.9rem/1 var(--mono);
		color: #f5c451;
	}
	.timer.low {
		color: #f87171;
	}
	.meter {
		flex: 1;
		height: 6px;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.08);
		overflow: hidden;
	}
	.meter i {
		display: block;
		height: 100%;
		background: currentColor;
		transition: width 1s linear;
	}
	.ask {
		display: grid;
		gap: 10px;
		padding: 16px;
		border-radius: 14px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		background: rgba(255, 255, 255, 0.025);
		animation: in 0.3s ease-out;
	}
	@keyframes in {
		from {
			opacity: 0;
			transform: translateY(14px);
		}
	}
	.who {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.who b {
		display: block;
		color: #fff;
	}
	.q {
		margin: 0;
		font-size: 0.98rem;
		line-height: 1.45;
		color: #fff;
	}
	.skip {
		justify-self: start;
		padding: 0;
		border: 0;
		background: none;
		color: #8da0ab;
		font: inherit;
		font-size: 0.78rem;
		text-decoration: underline;
		cursor: pointer;
	}
	.brief ol {
		display: grid;
		gap: 6px;
		margin: 8px 0 0;
		padding: 0;
		list-style: none;
	}
	.brief li {
		display: grid;
		grid-template-columns: 110px 1fr;
		gap: 10px;
		padding: 8px 10px;
		border-radius: 8px;
		background: rgba(74, 222, 128, 0.06);
		font-size: 0.84rem;
		line-height: 1.4;
		color: #dbe4ea;
	}
	.brief li.gap {
		background: rgba(248, 113, 113, 0.08);
	}
	.brief em {
		font-style: normal;
		color: #fca5a5;
	}
	.fl {
		font: 600 0.7rem/1.6 var(--mono);
		color: #8da0ab;
	}
</style>
