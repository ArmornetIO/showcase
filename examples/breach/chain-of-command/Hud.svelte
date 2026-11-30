<script lang="ts">
	// On a case: the case at the top, the elevator down the left, the Case File
	// and the next step at the bottom right.
	import { Icon } from 'showcase';
	import DocView from './DocView.svelte';
	import Elevator from './Elevator.svelte';
	import { BADGES, badgeRank, FLOOR, floorName, TOOLS } from './data/building.js';
	import type { ToolId } from './data/types.js';
	import { clock, type Game } from './game.svelte.js';

	let { game, riding, onguide }: { game: Game; riding: boolean; onguide: () => void } = $props();

	const m = $derived(game.mission);
	const badge = $derived(BADGES[badgeRank(game.badge)]);
	let file = $state(false);
	let reading = $state<string | null>(null);
	let leaving = $state(false);
	const unlooked = $derived(game.floor ? game.unlooked(game.floor) : 0);
	const hasLeads = $derived(!!game.floor && game.hotspots.some((h) => h.floor === game.floor && h.clue));
</script>

<header class="topbar">
	<div class="case panel">
		<span class="kicker">{m.finale ? 'The finale' : `Case ${String(m.n).padStart(2, '0')}`}</span>
		<b>{m.title}</b>
		<p>{m.brief.objective}</p>
	</div>
	<div class="status panel">
		<span class="clock" title="Time on case"><Icon name="clock" size={14} /> {clock(game.minutes)}</span>
		<span class="badge" style:--c={badge.color}><Icon name="shield-check" size={13} /> {badge.name}</span>
		<span class="tools" aria-label="Toolkit">
			{#each Object.entries(TOOLS) as [id, t] (id)}
				<span class="tool" class:have={game.kit.includes(id as ToolId)} title="{t.name}: {t.does}{game.lent.includes(id as ToolId) ? ' (lent for this case)' : ''}"><Icon name={t.icon as 'search'} size={13} /></span>
			{/each}
		</span>
		<button class="icon-btn" onclick={onguide} title="Field Guide"><Icon name="clipboard-check" size={15} /></button>
		<button class="icon-btn" onclick={() => (leaving = true)} title="Leave the case"><Icon name="log-out" size={15} /></button>
	</div>
</header>

<Elevator {game} {riding} />

{#if game.floor && !riding && !game.open}
	{@const f = FLOOR[game.floor]}
	<div class="floorcard {f.side}">
		<span class="kicker">{floorName(game.floor)}</span>
		<b>{f.name}</b>
		<p>{f.blurb}</p>
		{#if unlooked}
			<span class="count">{unlooked} {unlooked === 1 ? 'place' : 'places'} left to look</span>
		{:else if hasLeads}
			<span class="count">You've looked at everything here</span>
		{/if}
	</div>
{/if}

<div class="dock">
	<button class="btn ghost" class:on={file} onclick={() => (file = !file)}>
		<Icon name="file-text" size={15} /> Case File <span class="n">{game.found.length}</span>
	</button>
	<button class="btn ghost" disabled={game.found.length < 2} onclick={() => (game.phase = 'board')}>
		<Icon name="link" size={15} /> Evidence Board <span class="n">{game.links.length}/{m.links.length}</span>
	</button>
	{#if game.contained}
		<button class="btn primary" onclick={() => { game.open = null; game.floor = 'G'; game.phase = 'debrief'; }}>
			<Icon name="arrow-down" size={15} /> Report back to the Briefing Room
		</button>
	{:else if game.boardDone}
		<button class="btn primary" onclick={() => { game.open = null; game.phase = 'contain'; }}>
			<Icon name="shield" size={15} /> Contain: {m.contain.title}
		</button>
	{/if}
</div>

{#if file}
	<aside class="casefile panel" aria-label="Case File">
		<span class="hud" aria-hidden="true"></span>
		<header>
			<span class="kicker">Case File · {m.title}</span>
			<button class="x" onclick={() => (file = false)} aria-label="Close"><Icon name="x" size={16} /></button>
		</header>
		{#each m.floors as fl (fl)}
			{@const spots = game.hotspots.filter((h) => h.floor === fl && h.clue)}
			{@const got = spots.filter((h) => game.found.includes(h.clue!.id))}
			{@const left = game.unlooked(fl)}
			<section>
				<h4><span class="fl {FLOOR[fl].side}">{FLOOR[fl].button}</span> {FLOOR[fl].name}</h4>
				{#each got as h (h.clue!.id)}
					<button class="item" class:bonus={h.clue!.bonus} class:open={reading === h.clue!.id} onclick={() => (reading = reading === h.clue!.id ? null : h.clue!.id)}>
						<b>{h.clue!.title}{#if h.clue!.bonus}<Icon name="star" size={11} />{/if}</b>
						<span>{h.clue!.gist}</span>
					</button>
					{#if reading === h.clue!.id}<div class="read"><DocView doc={h.clue!.doc} compact /></div>{/if}
				{/each}
				{#if left}<p class="left">{left} {left === 1 ? 'place' : 'places'} not looked at yet</p>{/if}
				{#if !got.length && !left}<p class="left">Nothing here yet</p>{/if}
			</section>
		{/each}
		{#if Object.keys(game.results).length}
			<p class="carry"><Icon name="layers" size={13} /> Clues from your {Object.keys(game.results).length} closed {Object.keys(game.results).length === 1 ? 'case stays' : 'cases stay'} on file.</p>
		{/if}
	</aside>
{/if}

{#if leaving}
	<div class="sheet-veil" role="presentation" onclick={() => (leaving = false)}>
		<div class="sheet panel narrow" role="dialog" aria-label="Leave the case" tabindex="-1" onclick={(e) => e.stopPropagation()} onkeydown={() => {}}>
			<span class="hud" aria-hidden="true"></span>
			<header><span class="kicker">Leave the case</span></header>
			<p class="lead">Back to mission select? This case starts again from the brief next time.</p>
			<div class="row">
				<button class="btn ghost" onclick={() => (leaving = false)}>Stay</button>
				<button class="btn primary" onclick={() => { leaving = false; game.toHub(); }}>Back to mission select</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.topbar {
		position: absolute;
		top: 16px;
		left: 20px;
		right: 20px;
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 16px;
		pointer-events: none;
	}
	.topbar > * {
		pointer-events: auto;
	}
	.case {
		max-width: 560px;
		padding: 10px 16px;
		margin-left: 220px;
	}
	.case b {
		display: block;
		font-size: 1.05rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		color: #fff;
	}
	.case p {
		margin: 2px 0 0;
		font-size: 0.8rem;
		line-height: 1.35;
		color: #b9c5cc;
	}
	.status {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 10px;
	}
	.clock {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font: 600 0.8rem/1 var(--mono);
		color: #fff;
	}
	.badge {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 4px 9px;
		border-radius: 999px;
		border: 1px solid var(--c);
		color: var(--c);
		font-size: 0.72rem;
		font-weight: 600;
	}
	.tools {
		display: flex;
		gap: 3px;
	}
	.tool {
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: 6px;
		border: 1px dashed rgba(255, 255, 255, 0.14);
		color: rgba(255, 255, 255, 0.22);
	}
	.tool.have {
		border: 1px solid rgba(34, 211, 238, 0.5);
		color: #22d3ee;
		background: rgba(34, 211, 238, 0.08);
	}
	.icon-btn {
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 8px;
		background: rgba(255, 255, 255, 0.04);
		color: #cfdbe1;
		cursor: pointer;
	}
	.icon-btn:hover {
		border-color: rgba(34, 211, 238, 0.6);
		color: #fff;
	}
	.floorcard {
		--c: #22d3ee;
		position: absolute;
		left: 246px;
		bottom: 24px;
		max-width: 330px;
		padding: 12px 16px;
		border-left: 3px solid var(--c);
		border-radius: 4px 12px 12px 4px;
		background: rgba(6, 9, 15, 0.82);
		backdrop-filter: blur(8px);
		animation: up 0.35s ease-out;
	}
	.floorcard.hub { --c: #e2e8f0; }
	.floorcard.security { --c: #a78bfa; }
	.floorcard.risk { --c: #f5c451; }
	.floorcard.outside { --c: #4ade80; }
	@keyframes up {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}
	.floorcard .kicker {
		color: var(--c);
	}
	.floorcard b {
		display: block;
		font-size: 1.2rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		color: #fff;
	}
	.floorcard p {
		margin: 2px 0 6px;
		font-size: 0.8rem;
		color: #b9c5cc;
	}
	.count {
		font-size: 0.74rem;
		font-weight: 600;
		color: var(--c);
	}
	/* Clear of the showcase's dev cog in the bottom-right corner. */
	.dock {
		position: absolute;
		right: 76px;
		bottom: 24px;
		display: flex;
		gap: 8px;
	}
	.dock .n {
		padding: 2px 6px;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.08);
		font: 600 0.7rem/1 var(--mono);
	}
	.dock .btn.on {
		border-color: #22d3ee;
	}
	.casefile {
		position: absolute;
		top: 76px;
		right: 20px;
		bottom: 84px;
		width: min(420px, calc(100vw - 40px));
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 18px;
		overflow-y: auto;
		z-index: 3;
	}
	section {
		display: grid;
		gap: 6px;
	}
	h4 {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font-size: 0.8rem;
		color: #cfdbe1;
	}
	.fl {
		display: grid;
		place-items: center;
		min-width: 22px;
		height: 22px;
		padding: 0 4px;
		border-radius: 6px;
		font: 700 0.64rem/1 var(--mono);
		background: color-mix(in srgb, var(--c) 16%, transparent);
		color: var(--c);
	}
	.fl.dev { --c: #22d3ee; }
	.fl.hub { --c: #e2e8f0; }
	.fl.security { --c: #a78bfa; }
	.fl.risk { --c: #f5c451; }
	.fl.outside { --c: #4ade80; }
	.item {
		display: grid;
		gap: 2px;
		width: 100%;
		padding: 8px 10px;
		border: 1px solid rgba(255, 255, 255, 0.07);
		border-radius: 8px;
		background: rgba(255, 255, 255, 0.03);
		color: inherit;
		text-align: left;
		cursor: pointer;
	}
	.item:hover,
	.item.open {
		border-color: rgba(34, 211, 238, 0.45);
	}
	.item b {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 0.82rem;
		color: #fff;
	}
	.item.bonus b {
		color: #f5c451;
	}
	.item span {
		font-size: 0.76rem;
		color: #8da0ab;
		line-height: 1.35;
	}
	.read {
		padding: 10px;
		border-radius: 8px;
		background: rgba(0, 0, 0, 0.3);
	}
	.left {
		margin: 0;
		padding: 6px 10px;
		border: 1px dashed rgba(255, 255, 255, 0.12);
		border-radius: 8px;
		font-size: 0.74rem;
		color: #6b7d88;
	}
	.carry {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 4px 0 0;
		font-size: 0.74rem;
		color: #6b7d88;
	}
	.row {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
	}
</style>
