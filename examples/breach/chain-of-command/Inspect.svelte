<script lang="ts">
	// What's open over the floor: a clue being read, or a person talking.
	import { Icon } from 'showcase';
	import DocView from './DocView.svelte';
	import Portrait from './Portrait.svelte';
	import { FLOOR, floorName, TOOLS } from './data/building.js';
	import { CAST, IDLE } from './data/cast.js';
	import type { CastId } from './data/types.js';
	import type { Game } from './game.svelte.js';

	let { game, side = 'right' }: { game: Game; side?: 'left' | 'right' } = $props();

	const key = $derived(game.open?.key ?? '');
	const idle = $derived(key.startsWith('idle:') ? (key.slice(5) as CastId) : null);
	const h = $derived(idle ? undefined : game.hotspotOf(key));
	const person = $derived(idle ?? h?.npc ?? null);
	const locked = $derived(!!h && !game.floorOpen(h.floor));
	const lines = $derived(idle ? [IDLE[idle]] : (h?.lines ?? []));

	/** How many of the person's lines are showing. A person seen before
	 *  starts with everything said. */
	let said = $state(1);
	let lastKey = '';
	$effect(() => {
		if (key === lastKey) return;
		lastKey = key;
		said = h && game.found.includes(h.clue?.id ?? '') ? lines.length : 1;
	});
	const doneTalking = $derived(said >= lines.length);
	$effect(() => {
		if (h?.npc && doneTalking && !locked) game.take(h);
	});
	const prevFloor = $derived(h ? game.mission.floors[game.mission.floors.indexOf(h.floor) - 1] : undefined);
	const close = () => (game.open = null);
</script>

{#if game.open}
	<aside class="inspect panel" class:left={side === 'left'} aria-label="Inspect">
		<span class="hud" aria-hidden="true"></span>
		<header>
			<span class="kicker">{game.floor ? floorName(game.floor) : ''}{h ? ` · ${h.label}` : ''}</span>
			<button class="x" onclick={close} aria-label="Close"><Icon name="x" size={16} /></button>
		</header>

		{#if person}
			{@const p = CAST[person]}
			<div class="who">
				<Portrait id={person} size={64} />
				<div>
					<b style:color={p.color}>{p.name}</b>
					<small>{p.role} · {FLOOR[p.floor].name}</small>
				</div>
			</div>
			{#if locked}
				<p class="line">I need what {prevFloor ? floorName(prevFloor) : 'the floor below'} found before I can help. Bring that up first.</p>
			{:else}
				<div class="lines">
					{#each lines.slice(0, said) as line, i (i)}
						<p class="line" class:latest={i === said - 1}>{line}</p>
					{/each}
				</div>
				{#if !doneTalking}
					<button class="btn ghost small" onclick={() => (said += 1)}>Go on <Icon name="chevron-right" size={13} /></button>
				{/if}
			{/if}
		{/if}

		{#if h?.clue && !locked && (!h.npc || doneTalking)}
			{@const c = h.clue}
			<div class="clue">
				{#if h.npc}<span class="kicker hands">{CAST[h.npc].name.split(' ')[0]} hands you</span>{/if}
				<h3>{c.title}</h3>
				{#if game.readable(c)}
					<DocView doc={c.doc} />
					<p class="filed" class:bonus={c.bonus}>
						<Icon name={c.bonus ? 'star' : 'check'} size={13} />
						{c.bonus ? 'Bonus clue. Find every bonus clue in a case for an extra Field Guide card.' : 'In your Case File'}
					</p>
				{:else}
					<div class="needs">
						<Icon name="lock" size={18} />
						<p>You need the <b>{TOOLS[c.tool!].name}</b> to read this. {TOOLS[c.tool!].does}</p>
					</div>
				{/if}
			</div>
		{:else if h && !h.clue && !h.npc}
			<p class="line">Nothing here for this case.</p>
		{/if}
	</aside>
{/if}

<style>
	.inspect {
		position: absolute;
		top: 76px;
		right: 20px;
		bottom: 96px;
		width: min(460px, calc(100vw - 40px));
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 18px 20px 20px;
		overflow-y: auto;
		animation: slide 0.25s ease-out;
	}
	.inspect.left {
		right: auto;
		left: 20px;
		animation-name: slide-left;
	}
	@keyframes slide {
		from {
			opacity: 0;
			transform: translateX(16px);
		}
	}
	@keyframes slide-left {
		from {
			opacity: 0;
			transform: translateX(-16px);
		}
	}
	.who {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.who b {
		display: block;
		font-size: 1rem;
	}
	.who small {
		font-size: 0.76rem;
		color: #8da0ab;
	}
	.lines {
		display: grid;
		gap: 6px;
	}
	.line {
		margin: 0;
		padding: 10px 12px;
		border-radius: 4px 12px 12px 12px;
		background: rgba(255, 255, 255, 0.05);
		font-size: 0.9rem;
		line-height: 1.45;
		color: #cfdbe1;
	}
	.line.latest {
		color: #fff;
		background: rgba(255, 255, 255, 0.08);
		animation: arrive 0.3s ease-out;
	}
	@keyframes arrive {
		from {
			opacity: 0;
			transform: translateY(4px);
		}
	}
	.clue {
		display: grid;
		gap: 10px;
	}
	.hands {
		color: #f5c451 !important;
	}
	h3 {
		margin: 0;
		font-size: 1.15rem;
		color: #fff;
	}
	.filed {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0;
		font-size: 0.76rem;
		color: #4ade80;
	}
	.filed.bonus {
		color: #f5c451;
	}
	.needs {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 14px;
		border-radius: 10px;
		border: 1px dashed rgba(255, 255, 255, 0.2);
		color: #8da0ab;
	}
	.needs p {
		margin: 0;
		font-size: 0.86rem;
	}
	.needs b {
		color: #fff;
	}
</style>
