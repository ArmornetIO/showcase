<script lang="ts">
	// Mission select: every case, any order, with the whole tower beside it.
	// Hovering a case lights its floors on the tower.
	import { Icon } from 'showcase';
	import Portrait from './Portrait.svelte';
	import UnlockChip from './UnlockChip.svelte';
	import { BADGES, badgeRank, FLOOR, floorName, TOOLS } from './data/building.js';
	import { GUIDE } from './data/guide.js';
	import { MISSIONS } from './data/missions/index.js';
	import type { ToolId } from './data/types.js';
	import type { Game } from './game.svelte.js';

	let { game, onguide, onhover }: { game: Game; onguide: () => void; onhover?: (n: number | null) => void } = $props();
	const badge = $derived(BADGES[badgeRank(game.badge)]);
	const totalCards = GUIDE.length + MISSIONS.filter((m) => m.bonusCard).length;
	const done = $derived(Object.keys(game.results).length);
	const greeting = $derived(
		!game.started
			? "Morning. You're on the Supply Chain Response Team now. Pick a case. I'd start at the top, but it's your call."
			: game.results[MISSIONS.length]
				? 'Every case is closed. Replay any of them for the stars and bonus clues you missed.'
				: `Good work so far. Case ${game.next} is next in line, or pick any other.`
	);
</script>

<aside class="menu panel" aria-label="Choose a mission">
	<span class="hud" aria-hidden="true"></span>
	<header class="top">
		<div>
			<span class="kicker">Briefing Room · {done} of {MISSIONS.length} closed</span>
			<h2>Choose a mission</h2>
		</div>
		<button class="btn ghost small" onclick={onguide}><Icon name="clipboard-check" size={14} /> Field Guide · {game.cards.length}/{totalCards}</button>
	</header>
	<div class="morgan">
		<Portrait id="morgan" size={40} />
		<p><b>Morgan Reyes</b>{greeting}</p>
	</div>

	<ol class="cases" onmouseleave={() => onhover?.(null)}>
		{#each MISSIONS as m (m.n)}
			{@const result = game.results[m.n]}
			{@const next = m.n === game.next && !result}
			<li class:finale={!!m.finale}>
				<button
					class="case"
					class:done={!!result}
					class:next
					onclick={() => game.brief(m.n)}
					onmouseenter={() => onhover?.(m.n)}
					onfocus={() => onhover?.(m.n)}
				>
					<span class="head">
						<span class="no">{m.finale ? 'Finale' : `Case ${String(m.n).padStart(2, '0')}`}</span>
						{#if result}
							<span class="stars" aria-label="{result.stars.filter(Boolean).length} of 3 stars">
								{#each result.stars as s, i (i)}<Icon name="star" size={12} class={s ? 'lit' : ''} />{/each}
							</span>
						{:else if next}
							<span class="tag">{game.started ? 'Next up' : 'Start here'}</span>
						{/if}
					</span>
					<b>{m.title}</b>
					<small>{m.problem}</small>
					<span class="foot">
						<span class="floors" aria-label="Floors">
							{#each m.floors as f (f)}<i class="fl {FLOOR[f].side}" title={floorName(f)}>{FLOOR[f].button}</i>{/each}
						</span>
						{#if m.unlocks[0] && !m.finale}<span class="earn"><UnlockChip u={m.unlocks[0]} /></span>{/if}
					</span>
				</button>
			</li>
		{/each}
	</ol>

	<footer>
		<span class="badge" style:--c={badge.color}><Icon name="shield-check" size={14} /> {badge.name} badge</span>
		<span class="tools" aria-label="Toolkit">
			{#each Object.entries(TOOLS) as [id, t] (id)}
				<span class="tool" class:have={game.tools.includes(id as ToolId)} title="{t.name}: {t.does}">
					<Icon name={t.icon as 'search'} size={14} />
				</span>
			{/each}
		</span>
		<span class="note">Cases play best in order: each one opens floors and tools for the next. Skip ahead and Morgan lends you what the case needs.</span>
	</footer>
</aside>

<style>
	.menu {
		position: absolute;
		top: 64px;
		left: 24px;
		bottom: 56px;
		width: min(640px, calc(100vw - 48px));
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 20px;
		animation: in 0.35s ease-out;
	}
	@keyframes in {
		from {
			opacity: 0;
			transform: translateX(-12px);
		}
	}
	.top {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 12px;
	}
	h2 {
		margin: 2px 0 0;
		font-size: 1.7rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		color: #fff;
	}
	.morgan {
		display: flex;
		gap: 12px;
		align-items: center;
		padding: 8px 12px;
		border-radius: 12px;
		background: rgba(45, 212, 191, 0.07);
		border: 1px solid rgba(45, 212, 191, 0.2);
	}
	.morgan p {
		margin: 0;
		font-size: 0.82rem;
		line-height: 1.4;
		color: #cfdbe1;
	}
	.morgan b {
		display: block;
		font-size: 0.72rem;
		color: #2dd4bf;
	}
	.cases {
		flex: 1;
		min-height: 0;
		display: grid;
		grid-template-columns: 1fr 1fr;
		align-content: start;
		gap: 8px;
		margin: 0;
		padding: 0 4px 0 0;
		overflow-y: auto;
		list-style: none;
	}
	.cases li.finale {
		grid-column: 1 / -1;
	}
	.case {
		display: flex;
		flex-direction: column;
		gap: 3px;
		width: 100%;
		height: 100%;
		padding: 10px 12px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.025);
		color: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			border-color 0.15s,
			background 0.15s;
	}
	.case:hover,
	.case:focus-visible {
		border-color: rgba(34, 211, 238, 0.6);
		background: rgba(34, 211, 238, 0.07);
	}
	.case.next {
		border-color: rgba(34, 211, 238, 0.5);
		box-shadow: inset 3px 0 0 #22d3ee;
	}
	.finale .case {
		border-color: rgba(245, 196, 81, 0.35);
		background: linear-gradient(100deg, rgba(245, 196, 81, 0.08), rgba(255, 255, 255, 0.02));
	}
	.finale .case:hover {
		border-color: #f5c451;
	}
	.head {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.no {
		font: 600 0.62rem/1.2 var(--mono);
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #8da0ab;
	}
	.tag {
		padding: 2px 7px;
		border-radius: 999px;
		background: #22d3ee;
		color: #031216;
		font-size: 0.62rem;
		font-weight: 700;
	}
	.case > b {
		font-size: 0.95rem;
		color: #fff;
	}
	.case > small {
		font-size: 0.74rem;
		line-height: 1.3;
		color: #8da0ab;
	}
	.foot {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
		margin-top: auto;
		padding-top: 6px;
	}
	.floors {
		display: flex;
		gap: 2px;
		flex-wrap: wrap;
	}
	.fl {
		display: grid;
		place-items: center;
		min-width: 18px;
		height: 18px;
		padding: 0 3px;
		border-radius: 4px;
		font: 600 0.6rem/1 var(--mono);
		font-style: normal;
		background: color-mix(in srgb, var(--c) 16%, transparent);
		color: var(--c);
	}
	.fl.dev { --c: #22d3ee; }
	.fl.hub { --c: #e2e8f0; }
	.fl.security { --c: #a78bfa; }
	.fl.risk { --c: #f5c451; }
	.fl.outside { --c: #4ade80; }
	.earn {
		transform: scale(0.88);
		transform-origin: right center;
		white-space: nowrap;
	}
	.stars {
		display: flex;
		gap: 1px;
		color: rgba(255, 255, 255, 0.18);
	}
	.stars :global(.lit) {
		color: #f5c451;
		fill: #f5c451;
	}
	footer {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 10px;
		padding-top: 10px;
		border-top: 1px solid rgba(255, 255, 255, 0.07);
	}
	.badge {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 5px 10px;
		border-radius: 999px;
		border: 1px solid var(--c);
		color: var(--c);
		font-size: 0.74rem;
		font-weight: 600;
	}
	.tools {
		display: flex;
		gap: 3px;
	}
	.tool {
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border-radius: 7px;
		border: 1px dashed rgba(255, 255, 255, 0.15);
		color: rgba(255, 255, 255, 0.25);
	}
	.tool.have {
		border: 1px solid rgba(34, 211, 238, 0.5);
		color: #22d3ee;
		background: rgba(34, 211, 238, 0.08);
	}
	.note {
		flex: 1 1 220px;
		font-size: 0.7rem;
		line-height: 1.35;
		color: #6b7d88;
	}
	@media (max-width: 700px) {
		.cases {
			grid-template-columns: 1fr;
		}
	}
</style>
