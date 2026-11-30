<script lang="ts">
	// The elevator panel is the map: every stop, what it needs, where the case is.
	import { Icon } from 'showcase';
	import { FLOOR, floorName, PANEL } from './data/building.js';
	import type { FloorId } from './data/types.js';
	import type { Game } from './game.svelte.js';

	let { game, riding }: { game: Game; riding: boolean } = $props();

	const stops: FloorId[] = [...PANEL];
	const caseFloor = (id: FloorId) => game.mission.floors.includes(id) && game.phase !== 'hub';
	function state(id: FloorId): { can: boolean; note: string } {
		if (!game.canGo(id)) return { can: false, note: `Needs ${game.needs(id)}` };
		if (caseFloor(id) && !game.floorOpen(id)) return { can: true, note: 'Waiting on the floor below' };
		if (caseFloor(id) && !game.cleared(id)) return { can: true, note: 'Case access' };
		return { can: true, note: '' };
	}
	const outHere = $derived(game.floor === 'out');
	const left = (id: FloorId) => game.unlooked(id);
</script>

<nav class="elevator panel" aria-label="Elevator">
	<div class="readout" aria-live="polite">
		<span class="arrow" class:on={riding}><Icon name="chevron-up" size={14} /></span>
		<span class="digits">{game.floor ? FLOOR[game.floor].button : '–'}</span>
		<span class="kicker">{riding ? 'Riding' : 'Elevator'}</span>
	</div>
	<ol>
		{#each stops as id (id)}
			{@const s = state(id)}
			{@const here = game.floor === id}
			<li>
				<button class="stop {FLOOR[id].side}" class:here class:case={caseFloor(id)} disabled={!s.can || here} onclick={() => game.ride(id)} title={s.note || floorName(id)}>
					<span class="btn-round">{#if !s.can}<Icon name="lock" size={12} />{:else}{FLOOR[id].button}{/if}</span>
					<span class="name">
						<b>{FLOOR[id].name}</b>
						{#if here}<small>You are here</small>{:else if s.note}<small>{s.note}</small>{/if}
					</span>
					{#if caseFloor(id)}
						<span class="pip" class:clear={left(id) === 0} title={left(id) ? `${left(id)} ${left(id) === 1 ? 'place' : 'places'} to look` : 'Looked at everything'}>{left(id) || ''}</span>
					{/if}
				</button>
			</li>
		{/each}
	</ol>
	<div class="street">
		<span class="kicker">Across the street</span>
		<button class="stop outside" class:here={outHere} class:case={caseFloor('out')} disabled={outHere} onclick={() => game.ride('out')}>
			<span class="btn-round"><Icon name="home" size={12} /></span>
			<span class="name"><b>Corner Café</b>{#if outHere}<small>You are here</small>{/if}</span>
			{#if caseFloor('out')}<span class="pip" class:clear={left('out') === 0}>{left('out') || ''}</span>{/if}
		</button>
	</div>
</nav>

<style>
	.elevator {
		position: absolute;
		left: 20px;
		top: 50%;
		translate: 0 -50%;
		width: 206px;
		padding: 12px 10px;
		display: grid;
		gap: 10px;
	}
	.readout {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 6px 10px;
		border-radius: 10px;
		background: #020305;
		border: 1px solid rgba(255, 255, 255, 0.08);
	}
	.digits {
		min-width: 2ch;
		font: 700 1.3rem/1 var(--mono);
		color: #f5c451;
		text-shadow: 0 0 10px rgba(245, 196, 81, 0.6);
	}
	.arrow {
		color: rgba(255, 255, 255, 0.15);
	}
	.arrow.on {
		color: #f5c451;
		animation: blink 0.8s steps(2) infinite;
	}
	@keyframes blink {
		50% {
			opacity: 0.3;
		}
	}
	.readout .kicker {
		margin-left: auto;
	}
	ol {
		display: grid;
		gap: 2px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.stop {
		--c: #22d3ee;
		display: grid;
		grid-template-columns: 30px 1fr auto;
		align-items: center;
		gap: 9px;
		width: 100%;
		padding: 4px 6px 4px 4px;
		border: 0;
		border-radius: 999px;
		background: none;
		color: #cfdbe1;
		text-align: left;
		cursor: pointer;
	}
	.stop.hub { --c: #e2e8f0; }
	.stop.security { --c: #a78bfa; }
	.stop.risk { --c: #f5c451; }
	.stop.outside { --c: #4ade80; }
	.stop:hover:not(:disabled) {
		background: rgba(255, 255, 255, 0.05);
	}
	.btn-round {
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		font: 700 0.74rem/1 var(--mono);
		color: #cfdbe1;
		background: linear-gradient(180deg, #1c222c, #0d1117);
		border: 1px solid rgba(255, 255, 255, 0.14);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
	}
	.stop.case .btn-round {
		border-color: var(--c);
		color: var(--c);
	}
	.stop.here .btn-round {
		background: var(--c);
		color: #05070c;
		box-shadow: 0 0 14px color-mix(in srgb, var(--c) 70%, transparent);
	}
	.stop:disabled {
		cursor: default;
	}
	.stop:disabled:not(.here) {
		opacity: 0.42;
	}
	.name {
		display: grid;
		line-height: 1.15;
		min-width: 0;
	}
	.name b {
		font-size: 0.78rem;
		font-weight: 600;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.stop.case .name b,
	.stop.here .name b {
		color: #fff;
	}
	.name small {
		font-size: 0.64rem;
		color: #8da0ab;
		white-space: nowrap;
	}
	.stop.here .name small {
		color: var(--c);
	}
	.pip {
		display: grid;
		place-items: center;
		min-width: 18px;
		height: 18px;
		border-radius: 999px;
		font: 700 0.64rem/1 var(--mono);
		background: var(--c);
		color: #05070c;
	}
	.pip.clear {
		background: none;
		border: 1px solid color-mix(in srgb, var(--c) 60%, transparent);
	}
	.pip.clear::after {
		content: '✓';
		color: var(--c);
		font-size: 0.6rem;
	}
	.street {
		display: grid;
		gap: 4px;
		padding-top: 8px;
		border-top: 1px dashed rgba(255, 255, 255, 0.1);
	}
	.street .kicker {
		padding-left: 6px;
	}
	@media (max-height: 640px) {
		.btn-round {
			width: 24px;
			height: 24px;
		}
		.stop {
			grid-template-columns: 24px 1fr auto;
		}
	}
</style>
