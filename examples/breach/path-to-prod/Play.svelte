<script lang="ts">
	// The board in play: the 3D board, and the HUD the table reads around it
	// (the player plates, the table log, the hand of controls, the dock with
	// the spinner, the tile key) with the open card over it all. The page
	// draws it under its top bar; the Game studio draws the same thing posed.
	import { Figure, Icon } from 'showcase';
	import Board3D from './Board3D.svelte';
	import CardOverlay from './CardOverlay.svelte';
	import GameCard from './GameCard.svelte';
	import Spinner from './Spinner.svelte';
	import { controlFace } from './cards.js';
	import { BOARDS, CAREERS, CONTROLS, JUNIOR, KIND, SIDE, STOP, VENDORS, WEIGHTS } from './game.js';
	import { salaryOf, type Game, type Player } from './game.svelte.js';
	import type { StatFlashes } from './flashes.svelte.js';

	interface Props {
		game: Game;
		flashes: StatFlashes;
	}
	let { game, flashes }: Props = $props();

	let logOpen = $state(true);

	/** The tile key: each kind's icon chip, as it floats over its tiles, and what it does in a few words. */
	const MARKERS = (['release', 'scenario', 'vendor', 'threat', 'moment', 'event', 'versus', 'fork', 'stop'] as const).map((k) => ({
		kind: k,
		color: KIND[k].color,
		label: KIND[k].label,
		gist: KIND[k].gist,
		icon: KIND[k].icon
	}));

	const p = $derived(game.current);
	/** What each number on the spinner would land on. */
	const strip = $derived(p && game.phase === 'spin' && !game.spinning ? game.ahead(p, 10) : []);

	function where(pl: Player): string {
		const s = game.spaceOf(pl);
		const b = game.boardOf(pl);
		const label = s.kind === 'stop' && s.stop ? STOP[s.stop].label : KIND[s.kind].label;
		return b ? `${BOARDS[b].name} · ${label}` : label;
	}
	function role(pl: Player): string {
		if (pl.career) return CAREERS[pl.career].name;
		if (pl.junior) return JUNIOR[pl.junior].name;
		return pl.track ? 'Studying for a certification' : 'At the Start';
	}
</script>

{#if p}
	<div class="play3d">
		<Board3D {game} />

		{#if game.phase === 'intro'}
			<div class="banner intro">
				<b>The software supply chain</b>
				<span>From the Workstation to Production, and out through The Exit.</span>
			</div>
		{:else if game.phase === 'setup' && !game.card}
			<div class="banner">
				<span class="kicker">Everyone starts at the Start</span>
				<b>{p.name}, pick your track</b>
			</div>
		{/if}

		<aside class="plates">
			{#each game.players as pl (pl.id)}
				{@const c = pl.career ? CAREERS[pl.career] : null}
				<div class="plate" class:current={pl.id === p.id} class:done={pl.done} style="--c:{pl.color}">
					<span class="por"><Figure klass={pl.look.skin} art={pl.look.art} /></span>
					<span class="id">
						<b>{pl.name}</b>
						<small>{#if c}<span style="color:{SIDE[c.side].tone}">{SIDE[c.side].label}</span>{' · '}{/if}{role(pl)}</small>
					</span>
					<span class="res" class:big={pl.id === p.id}>
						{#each [{ k: 'budget', label: 'Chips', cls: '', tip: `Chips. Salary ${salaryOf(pl)} per Release Day` }, { k: 'trust', label: 'Trust', cls: 'trust', tip: `Trust counts ×${WEIGHTS.trust}` }, { k: 'debt', label: 'Debt', cls: 'debt', tip: 'Tech Debt subtracts and makes threats hit harder' }, { k: 'xp', label: 'Exp', cls: '', tip: 'Experience unlocks senior careers' }] as const as st (st.k)}
							{@const dl = flashes.of(pl.id, st.k)}
							<span class={st.cls} class:some={st.k === 'debt' && pl.debt > 0} title={st.tip}>
								<b>{pl[st.k]}</b><em>{st.label}</em>
								{#if dl}
									{#key dl.n}
										<i class="delta" class:bad={st.k === 'debt' ? dl.d > 0 : dl.d < 0}>{dl.d > 0 ? '+' : '−'}{Math.abs(dl.d)}</i>
									{/key}
								{/if}
							</span>
						{/each}
					</span>
					{#if pl.id === p.id}
						{#if pl.path.length}
							<span class="path" title="Your career so far">
								{#each pl.path as step, i (i)}{#if i}<em>→</em>{/if}<span class:now={i === pl.path.length - 1}>{step}</span>{/each}
							</span>
						{/if}
						<span class="pos">{where(pl)}</span>
						{#if pl.vendors.length || pl.appetite}
							<span class="chips">
								{#each pl.vendors as v (v.id)}<span class="vendor" title={VENDORS[v.id].ability}>{VENDORS[v.id].name}</span>{/each}
								{#if pl.appetite}<span class="register" title="Risk register drafted">Appetite: {pl.appetite}</span>{/if}
							</span>
						{/if}
					{:else if pl.done}
						<span class="pos">At The Exit · {pl.exit?.label}</span>
					{/if}
				</div>
			{/each}
		</aside>

		<section class="logbox" class:open={logOpen}>
			<button class="loghead" onclick={() => (logOpen = !logOpen)}>
				<span class="kicker">Table log</span><Icon name={logOpen ? 'chevron-up' : 'chevron-down'} size={14} />
			</button>
			{#if logOpen}
				<ol>
					{#each game.log.slice(0, 7) as e (e.id)}
						{@const who = e.who === null ? null : game.players[e.who]}
						<li class={e.tone}>
							{#if who}<b style="color:{who.color}">{who.name}</b>{/if}
							{e.text}
						</li>
					{/each}
				</ol>
			{/if}
		</section>

		<section class="handzone" class:away={game.phase === 'intro' || game.phase === 'launch'}>
			<span class="kicker">{p.name}'s controls</span>
			{#if p.controls.length}
				<div class="fan" style="--n:{p.controls.length}">
					{#each p.controls as id, i (id)}
						<div class="slot" style="--i:{i}">
							<GameCard face={controlFace(id, p.look)} scale={0.92} />
							<div class="tip">
								<b>{CONTROLS[id].name}</b>
								<span><em>Does</em>{CONTROLS[id].does}</span>
								<span><em>Does not</em>{CONTROLS[id].doesNot}</span>
							</div>
						</div>
					{/each}
				</div>
			{:else}
				<p class="none">No controls yet. Adopt one after your move.</p>
			{/if}
		</section>

		<section class="dock" class:away={game.phase === 'intro' || game.phase === 'launch'} style="--c:{p.color}" inert={!game.mine}>
			<span class="hud" aria-hidden="true"></span>
			<Spinner value={game.spin} spinning={game.spinning} size={100} />
			<div class="dock-main">
				<div class="dock-head">
					<span class="me">{game.mine ? 'Your turn' : `${p.name}’s turn`}</span>
					<span class="round">Round {game.round}</span>
				</div>
				{#if game.phase === 'setup' || game.phase === 'intro'}
					<span class="status">Choosing a starting track…</span>
				{:else if game.phase === 'spin'}
					{#if strip.length}
						<div class="strip" aria-label="What each number lands on">
							{#each strip as a, i (i)}
								{#if a.choice}
									<span class="cell fork" title="A crossroads: you choose a route here">
										<Icon name="git-fork" size={13} strokeWidth={2.2} /> then choose
									</span>
								{:else}
									<span class="cell" style="--k:{KIND[a.space.kind].color}" title="{i + 1}: {game.describe({ ...p, pos: a.space.id })}">
										<b>{i + 1}</b><Icon name={KIND[a.space.kind].icon} size={12} strokeWidth={2.2} />
									</span>
								{/if}
							{/each}
						</div>
					{/if}
					<button class="btn primary xl" onclick={() => game.doSpin()} disabled={game.spinning}>
						{game.spinning ? 'Spinning…' : 'Spin to move'}
					</button>
					{#if p.career === 'developer' || p.career === 'researcher'}
						<div class="abilities">
							{#if p.career === 'developer'}
								<label class="ability"><input type="checkbox" bind:checked={game.shipFast} disabled={game.spinning} /> Ship fast: +1 space, +1 Tech Debt</label>
							{/if}
							{#if p.career === 'researcher' && !game.spinning}
								{#if game.canPeek(p)}
									<button class="btn ghost sm" onclick={() => game.peek()}><Icon name="eye" size={13} /> Peek at the next threat</button>
								{:else}
									<span class="ability used"><Icon name="eye-off" size={13} /> Peeked: back when a new threat is drawn</span>
								{/if}
							{/if}
						</div>
					{/if}
				{:else if game.phase === 'moving'}
					<span class="status">Spun {game.spin} · {game.left} {game.left === 1 ? 'space' : 'spaces'} to go</span>
				{:else if game.phase === 'card'}
					<span class="status">Resolve the card</span>
				{:else}
					{@const over = game.players.every((o) => o.done)}
					{#if !over}
						<div class="acts">
							<button class="btn ghost sm" onclick={() => game.openBuy()}>Adopt a control</button>
							<button class="btn ghost sm" disabled={p.debt === 0 || p.budget < 2} onclick={() => game.payDebt(p)}>Pay down Tech Debt · −2</button>
						</div>
					{/if}
					<button class="btn primary xl" onclick={() => game.endTurn()}>{over ? 'Back to the standings' : 'End turn'} <Icon name="arrow-right" size={16} /></button>
				{/if}
			</div>
		</section>

		<div class="camzone" class:away={game.phase === 'intro'}>
			<div class="key">
				<span class="kicker">The tiles</span>
				{#each MARKERS as m (m.kind)}
					<span class="row" title={KIND[m.kind].does}>
						<i style="--c:{m.color}"><Icon name={m.icon} size={11} strokeWidth={2.4} /></i>
						<b>{m.label}</b>
						<small>{m.gist}</small>
					</span>
				{/each}
			</div>
		</div>

		{#if game.card && game.phase !== 'moving'}
			{#key game.dealt}
				<CardOverlay {game} card={game.card} />
			{/key}
		{/if}
	</div>
{/if}

<style>
	.play3d {
		position: absolute;
		inset: 0;
	}

	/* Above the card veil, so a stat that changes while a card is open is seen
	   changing. */
	.plates {
		position: absolute;
		z-index: 30;
		top: 14px;
		left: 14px;
		width: 290px;
		display: flex;
		flex-direction: column;
		gap: 6px;
		pointer-events: none;
	}
	.plate {
		pointer-events: auto;
		display: grid;
		grid-template-columns: 38px minmax(0, 1fr) auto;
		align-items: center;
		gap: 4px 10px;
		padding: 8px 12px 8px 8px;
		border-radius: 16px;
		background: rgba(5, 9, 13, 0.78);
		border: 1px solid rgba(255, 255, 255, 0.08);
		backdrop-filter: blur(10px);
		text-align: left;
	}
	.plate.current {
		padding: 12px 14px 12px 10px;
		border-color: color-mix(in srgb, var(--c) 55%, transparent);
		background:
			radial-gradient(120% 90% at 0% 0%, color-mix(in srgb, var(--c) 16%, transparent), transparent 60%),
			rgba(5, 9, 13, 0.86);
		box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
	}
	.plate.done {
		opacity: 0.6;
	}
	.por {
		width: 38px;
		height: 38px;
		border-radius: 50%;
		overflow: hidden;
		border: 2.5px solid var(--c);
		background: radial-gradient(circle at 50% 70%, color-mix(in srgb, var(--c) 40%, #0a1016), #0a1016 75%);
	}
	.por :global(svg) {
		width: 100%;
		height: 100%;
	}
	.id {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.id b {
		font-size: 0.88rem;
	}
	.id small {
		font-size: 0.68rem;
		color: #8fa0a8;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.res {
		grid-column: 2 / -1;
		display: flex;
		gap: 10px;
		font-size: 0.72rem;
	}
	.res span {
		display: inline-flex;
		align-items: baseline;
		gap: 3px;
	}
	.res b {
		font-variant-numeric: tabular-nums;
	}
	.res em {
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.52rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #7b8a92;
	}
	.res.big {
		grid-column: 1 / -1;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 6px;
		margin-top: 6px;
	}
	.res.big span {
		flex-direction: column;
		gap: 1px;
		padding: 6px 8px;
		border-radius: 10px;
		background: rgba(0, 0, 0, 0.3);
	}
	.res.big b {
		font-size: 1.05rem;
	}
	.res > span {
		position: relative;
	}
	/* A change to a stat, rising off the number and fading. */
	.delta {
		position: absolute;
		top: -4px;
		right: 4px;
		padding: 1px 6px;
		border-radius: 999px;
		background: #34d399;
		color: #04130d;
		font-style: normal;
		font-size: 0.66rem;
		font-weight: 900;
		pointer-events: none;
		animation: lift 2.8s ease-out forwards;
	}
	.delta.bad {
		background: #fb7185;
		color: #1a0509;
	}
	@keyframes lift {
		0% {
			opacity: 0;
			transform: translateY(6px) scale(0.8);
		}
		12% {
			opacity: 1;
			transform: translateY(0) scale(1.1);
		}
		75% {
			opacity: 1;
			transform: translateY(-4px);
		}
		100% {
			opacity: 0;
			transform: translateY(-10px);
		}
	}
	.path {
		grid-column: 1 / -1;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 3px 6px;
		font-size: 0.66rem;
		color: #8fa0a8;
	}
	.path em {
		font-style: normal;
		color: #56646c;
	}
	.path .now {
		color: color-mix(in srgb, var(--c) 70%, white);
		font-weight: 700;
	}
	.res .trust b {
		color: var(--gold);
	}
	.res .debt.some b {
		color: #fda4af;
	}
	.pos {
		grid-column: 1 / -1;
		font-size: 0.7rem;
		color: #8fa0a8;
	}
	.chips {
		grid-column: 1 / -1;
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.vendor,
	.register {
		padding: 3px 8px;
		border-radius: 999px;
		font-size: 0.66rem;
		font-weight: 600;
		border: 1px solid rgba(253, 186, 116, 0.3);
		background: rgba(253, 186, 116, 0.06);
		color: #fdba74;
	}
	.register {
		border-color: rgba(163, 230, 53, 0.3);
		background: rgba(163, 230, 53, 0.06);
		color: #bef264;
	}

	.logbox {
		position: absolute;
		top: 14px;
		right: 14px;
		width: 300px;
		border-radius: 16px;
		background: rgba(5, 9, 13, 0.78);
		border: 1px solid rgba(255, 255, 255, 0.08);
		backdrop-filter: blur(10px);
	}
	.loghead {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		padding: 10px 14px;
		border: 0;
		background: none;
		cursor: pointer;
	}
	.logbox ol {
		list-style: none;
		margin: 0;
		padding: 0 14px 12px;
		display: flex;
		flex-direction: column;
		gap: 5px;
	}
	.logbox li {
		font-size: 0.72rem;
		line-height: 1.4;
		color: #9fb0b8;
		padding-left: 9px;
		border-left: 2px solid rgba(255, 255, 255, 0.08);
	}
	.logbox li.good {
		border-left-color: rgba(94, 234, 212, 0.5);
	}
	.logbox li.bad {
		border-left-color: rgba(251, 113, 133, 0.5);
	}

	/* The hand: the current player's control cards, fanned. */
	.handzone {
		position: absolute;
		left: 18px;
		bottom: 16px;
		display: flex;
		flex-direction: column;
		gap: 8px;
		pointer-events: none;
	}
	.handzone .kicker {
		text-shadow: 0 1px 6px #000;
	}
	.fan {
		display: flex;
		pointer-events: auto;
		padding-top: 30px;
	}
	.slot {
		position: relative;
		margin-right: -54px;
		transform: rotate(calc((var(--i) - (var(--n) - 1) / 2) * 5deg)) translateY(calc(var(--i) * 0px));
		transform-origin: 50% 120%;
		transition: transform 160ms ease-out;
	}
	.slot:hover {
		z-index: 5;
		transform: translateY(-26px) rotate(0deg) scale(1.06);
	}
	/* Opens rightward from the card's left edge: the hand sits against the
	   screen's left side, so a tip centred on the first card ran off it. */
	.tip {
		position: absolute;
		left: 0;
		bottom: calc(100% + 8px);
		width: 240px;
		display: none;
		flex-direction: column;
		gap: 5px;
		padding: 10px 12px;
		border-radius: 12px;
		background: rgba(5, 9, 13, 0.95);
		border: 1px solid rgba(94, 234, 212, 0.3);
		font-size: 0.72rem;
		line-height: 1.4;
		color: #c9d4d9;
	}
	.slot:hover .tip {
		display: flex;
	}
	.tip em {
		display: block;
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.56rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: #5eead4;
	}
	.tip span + span em {
		color: #f9a8b8;
	}
	.none {
		margin: 0;
		font-size: 0.74rem;
		color: #8fa0a8;
		text-shadow: 0 1px 6px #000;
	}

	/* The dock: the spinner and the one thing to do now. */
	.dock {
		--tone: var(--c);
		position: absolute;
		left: 50%;
		bottom: 16px;
		translate: -50% 0;
		display: flex;
		align-items: center;
		gap: 18px;
		min-width: 440px;
		padding: 14px 22px 14px 16px;
		border-radius: 26px;
		background:
			radial-gradient(100% 120% at 0% 100%, color-mix(in srgb, var(--c) 16%, transparent), transparent 60%),
			rgba(5, 9, 13, 0.86);
		border: 1px solid color-mix(in srgb, var(--c) 35%, transparent);
		backdrop-filter: blur(12px);
		box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
	}
	.dock-main {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}
	.dock-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 16px;
	}
	.me {
		font-size: 1.05rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--c) 70%, white);
	}
	.round {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #8fa0a8;
	}
	.status {
		padding: 14px 0;
		font-family: var(--mono);
		font-size: 0.7rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: #97a3aa;
	}
	.abilities,
	.acts {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.ability {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 0.72rem;
		color: #b9c5cc;
		cursor: pointer;
	}
	.ability.used {
		color: #6b7a82;
		cursor: default;
	}

	/* Banners for the opening shot and the round at the Start. */
	.banner {
		position: absolute;
		top: 22%;
		left: 50%;
		translate: -50% 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		padding: 16px 28px;
		border-radius: 20px;
		background: rgba(4, 8, 12, 0.72);
		border: 1px solid rgba(245, 196, 81, 0.3);
		backdrop-filter: blur(8px);
		text-align: center;
		animation: rise 600ms ease-out both;
		pointer-events: none;
	}
	.banner b {
		font-size: 1.6rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		letter-spacing: -0.01em;
	}
	.banner span:last-child:not(.kicker) {
		font-size: 0.9rem;
		color: #b9c5cc;
	}
	.banner.intro {
		top: 40%;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}
	/* The HUD stays out of the opening shot. */
	.away {
		opacity: 0;
		pointer-events: none;
	}
	.handzone,
	.dock,
	.camzone {
		transition: opacity 500ms;
	}

	/* What each number on the spinner lands on. */
	.strip {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		max-width: 470px;
	}
	.cell {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		height: 26px;
		padding: 0 7px 0 6px;
		border-radius: 8px;
		background: var(--k);
		box-shadow: inset 0 -2px 0 rgba(0, 0, 0, 0.22);
		color: #06090d;
		font-size: 0.7rem;
	}
	.cell b {
		font-size: 0.78rem;
	}
	.cell.fork {
		--k: #22d3ee;
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	/* The key: what each tile is, by colour and by the token over it. */
	/* Clear of the showcase's own dev buttons in the corner. */
	.camzone {
		position: absolute;
		right: 64px;
		bottom: 16px;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 8px;
	}
	.key {
		display: flex;
		flex-direction: column;
		gap: 5px;
		padding: 12px 14px;
		border-radius: 14px;
		background: rgba(5, 9, 13, 0.8);
		border: 1px solid rgba(255, 255, 255, 0.08);
		backdrop-filter: blur(8px);
		font-size: 0.7rem;
		color: #b9c5cc;
	}
	.key .kicker {
		margin-bottom: 2px;
	}
	.key .row {
		display: grid;
		grid-template-columns: 20px auto 1fr;
		align-items: center;
		gap: 8px;
	}
	/* Each kind as its token on the board: solid colour, black icon. */
	.key i {
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 6px;
		background: var(--c);
		box-shadow: inset 0 -2px 0 rgba(0, 0, 0, 0.22);
		color: #06090d;
	}
	.key b {
		font-weight: 600;
		color: #eef4f6;
	}
	.key small {
		font-size: 0.64rem;
		color: #7b8a92;
		text-align: right;
	}

	@media (max-width: 1180px) {
		.logbox,
		.key {
			display: none;
		}
		.handzone {
			display: none;
		}
	}
	@media (max-width: 760px) {
		.plates {
			width: auto;
			right: 14px;
			flex-direction: row;
			overflow-x: auto;
		}
		.plate:not(.current) {
			display: none;
		}
		.plate.current {
			flex: 1;
		}
		.dock {
			left: 12px;
			right: 12px;
			translate: none;
			min-width: 0;
			bottom: 64px;
		}
		.camzone {
			right: 12px;
			bottom: 10px;
		}
	}
</style>
