<script lang="ts">
	// The mission dossier, handed over in the Briefing Room.
	import { Icon } from 'showcase';
	import Portrait from './Portrait.svelte';
	import UnlockChip from './UnlockChip.svelte';
	import { FLOOR, floorName, TOOLS } from './data/building.js';
	import type { Game } from './game.svelte.js';

	let { game }: { game: Game } = $props();
	const m = $derived(game.mission);
	/** Morgan's lines arrive one at a time; the rest of the dossier with the last. */
	let said = $state(1);
	$effect(() => {
		void m.n;
		said = 1;
	});
	const all = $derived(said >= m.brief.lines.length);
</script>

<div class="dossier panel">
	<span class="hud" aria-hidden="true"></span>
	<header>
		<span class="kicker">{m.finale ? 'The finale' : `Case ${String(m.n).padStart(2, '0')}`} · Dossier</span>
		<h2>{m.title}</h2>
		<span class="problem">{m.problem}</span>
	</header>

	<div class="scroll">
	<div class="talk">
		<Portrait id="morgan" size={48} />
		<div class="lines">
			<b>Morgan Reyes</b>
			{#each m.brief.lines.slice(0, said) as line, i (i)}
				<p class:latest={i === said - 1}>{line}</p>
			{/each}
			{#if !all}
				<button class="btn ghost small" onclick={() => (said += 1)}>Go on <Icon name="chevron-right" size={13} /></button>
			{/if}
		</div>
	</div>

	{#if all}
		<section>
			<span class="kicker">What happened</span>
			<p>{m.brief.what}</p>
		</section>
		<section>
			<span class="kicker">Objective</span>
			<p class="obj">{m.brief.objective}</p>
		</section>
		<section>
			<span class="kicker">Floors on this case</span>
			<ul class="floors">
				{#each m.floors as f, i (f)}
					<li class={FLOOR[f].side}>
						<span class="b">{FLOOR[f].button}</span>
						<span><b>{floorName(f)}</b> {FLOOR[f].name !== floorName(f) ? FLOOR[f].name : ''}</span>
						<small>{i === 0 ? 'Start here' : game.cleared(f) ? 'Your clearance' : 'Case access'}</small>
					</li>
				{/each}
			</ul>
		</section>
		{#if game.lent.length}
			<section>
				<span class="kicker">Lent for this case</span>
				<p class="lent">
					This case comes after ones you haven't closed, so Morgan lends you
					{game.lent.map((t) => TOOLS[t].name).join(' and ')} until you're back.
				</p>
			</section>
		{/if}
		<section>
			<span class="kicker">Closing it earns</span>
			<div class="earns">
				{#each m.unlocks as u, i (i)}<UnlockChip {u} />{/each}
			</div>
		</section>
	{/if}
	</div>

	<footer>
		<button class="btn ghost" onclick={() => game.toHub()}><Icon name="arrow-left" size={14} /> Missions</button>
		<button class="btn primary" disabled={!all} onclick={() => game.start()}>
			Take the case · {floorName(m.floors[0])} <Icon name="arrow-right" size={14} />
		</button>
	</footer>
</div>

<style>
	.dossier {
		position: absolute;
		top: 76px;
		left: 24px;
		bottom: 56px;
		width: min(480px, calc(100vw - 48px));
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 22px;
		overflow: hidden;
	}
	.scroll {
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
		gap: 16px;
		margin-right: -10px;
		padding-right: 10px;
		overflow-y: auto;
	}
	h2 {
		margin: 4px 0 2px;
		font-size: 1.9rem;
		line-height: 1;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		color: #fff;
	}
	.problem {
		font-size: 0.82rem;
		color: #8da0ab;
	}
	.talk {
		display: flex;
		gap: 12px;
		align-items: flex-start;
	}
	.lines {
		display: grid;
		gap: 6px;
		justify-items: start;
	}
	.lines b {
		font-size: 0.74rem;
		color: #2dd4bf;
	}
	.lines p {
		margin: 0;
		padding: 9px 12px;
		border-radius: 4px 12px 12px 12px;
		background: rgba(255, 255, 255, 0.05);
		font-size: 0.9rem;
		line-height: 1.45;
		color: #cfdbe1;
	}
	.lines p.latest {
		background: rgba(45, 212, 191, 0.1);
		color: #fff;
		animation: arrive 0.35s ease-out;
	}
	@keyframes arrive {
		from {
			opacity: 0;
			transform: translateY(4px);
		}
	}
	section {
		display: grid;
		gap: 6px;
	}
	section p {
		margin: 0;
		font-size: 0.9rem;
		line-height: 1.5;
		color: #cfdbe1;
	}
	.obj {
		padding: 10px 12px;
		border-radius: 10px;
		background: rgba(34, 211, 238, 0.07);
		border: 1px solid rgba(34, 211, 238, 0.25);
		color: #fff !important;
	}
	.floors {
		display: grid;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.floors li {
		display: grid;
		grid-template-columns: 30px 1fr auto;
		align-items: center;
		gap: 10px;
		padding: 6px 10px 6px 6px;
		border-radius: 8px;
		background: rgba(255, 255, 255, 0.03);
		font-size: 0.84rem;
		color: #8da0ab;
	}
	.floors b {
		color: #fff;
		font-weight: 600;
	}
	.floors small {
		font-size: 0.72rem;
	}
	.floors .b {
		display: grid;
		place-items: center;
		height: 26px;
		border-radius: 50%;
		font: 700 0.72rem/1 var(--mono);
		color: var(--c);
		background: color-mix(in srgb, var(--c) 15%, transparent);
		border: 1px solid color-mix(in srgb, var(--c) 50%, transparent);
	}
	.floors .dev { --c: #22d3ee; }
	.floors .hub { --c: #e2e8f0; }
	.floors .security { --c: #a78bfa; }
	.floors .risk { --c: #f5c451; }
	.floors .outside { --c: #4ade80; }
	.lent {
		padding: 8px 12px;
		border-radius: 10px;
		border: 1px dashed rgba(34, 211, 238, 0.4);
		font-size: 0.84rem !important;
	}
	.earns {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	footer {
		display: flex;
		justify-content: space-between;
		gap: 10px;
		padding-top: 12px;
		border-top: 1px solid rgba(255, 255, 255, 0.07);
	}
</style>
