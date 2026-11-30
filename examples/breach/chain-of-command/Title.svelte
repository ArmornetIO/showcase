<script lang="ts">
	import { Icon } from 'showcase';
	import { BADGES, badgeRank } from './data/building.js';
	import { MISSIONS } from './data/missions/index.js';
	import type { Game } from './game.svelte.js';

	let { game, onplay, onguide }: { game: Game; onplay: () => void; onguide: () => void } = $props();
	let rules = $state(false);

	const LOOP = [
		{ icon: 'clipboard-list', name: 'Brief', text: 'Morgan hands you the dossier in the Briefing Room: what happened, the objective, a starting floor.' },
		{ icon: 'layers', name: 'Ride the elevator', text: 'The elevator panel is the map. Locked floors show the badge they need.' },
		{ icon: 'search', name: 'Investigate', text: 'Click monitors, inboxes, sticky notes and whiteboards, and talk to people. Clues drop into your Case File.' },
		{ icon: 'link', name: 'Connect the evidence', text: 'On the Evidence Board, link clues that belong together. A wrong link costs time, not lives.' },
		{ icon: 'shield', name: 'Contain', text: "Play the case's mini-game to stop or scope the problem." },
		{ icon: 'message-square', name: 'Report back', text: 'Three questions in the Briefing Room: what happened, who needs to know, what changes now.' },
		{ icon: 'star', name: 'Review', text: 'A blameless review, up to three stars, and a Field Guide card, a toolkit item or a higher badge.' }
	] as const;
</script>

<div class="title">
	<section class="pitch">
		<h1><span>Chain of</span><span>Command</span></h1>
		<p class="headline">From the help desk to the boardroom.</p>
		<ul class="points">
			<li>Ten supply chain cases and a finale, in one company's office tower</li>
			<li>Find the clues, connect them, contain the problem</li>
			<li>Carry evidence between the developer floors and the risk floors</li>
			<li>Every case ends in a blameless review</li>
		</ul>
		<div class="actions">
			<button class="btn primary big" onclick={onplay}>
				<Icon name="play" size={16} />
				{#if game.started}
					Continue
				{:else}
					Start your first day
				{/if}
			</button>
			<button class="btn ghost" onclick={() => (rules = true)}><Icon name="file-text" size={14} /> How it plays</button>
			<button class="btn ghost" onclick={onguide}><Icon name="clipboard-check" size={14} /> Field Guide</button>
		</div>
		<div class="ladder" aria-label="Clearance badges">
			<span class="kicker">Clearance</span>
			<ol>
				{#each BADGES as b, i (b.id)}
					<li class:on={badgeRank(game.badge) >= i} style:--c={b.color}>{b.name}</li>
				{/each}
			</ol>
		</div>
	</section>
</div>

{#if rules}
	<div class="sheet-veil" role="presentation" onclick={() => (rules = false)}>
		<div class="sheet panel" role="dialog" aria-label="How it plays" tabindex="-1" onclick={(e) => e.stopPropagation()} onkeydown={(e) => e.key === 'Escape' && (rules = false)}>
			<span class="hud" aria-hidden="true"></span>
			<header>
				<span class="kicker">How it plays</span>
				<button class="x" onclick={() => (rules = false)} aria-label="Close"><Icon name="x" size={16} /></button>
			</header>
			<p class="lead">
				You are a new hire on Halyard Systems' Supply Chain Response Team. Every case runs the same seven steps, starting and ending in the Briefing Room off the lobby.
			</p>
			<ol class="loop">
				{#each LOOP as s, i (s.name)}
					<li>
						<span class="n">{i + 1}</span>
						<span class="ic"><Icon name={s.icon} size={16} /></span>
						<span><b>{s.name}</b>{s.text}</span>
					</li>
				{/each}
			</ol>
			<div class="foot">
				<p><b>Three stars:</b> every clue found, the right people told, and a fix that doesn't slow down work that was fine.</p>
				<p><b>{MISSIONS.length - 1} cases and a finale.</b> Each case raises your clearance, so you meet risk the way it travels: from one login up to a board decision.</p>
			</div>
		</div>
	</div>
{/if}

<style>
	.title {
		position: absolute;
		inset: 0;
		display: grid;
		align-items: center;
		padding: 80px 56px 56px;
		pointer-events: none;
		background: linear-gradient(90deg, rgba(5, 7, 12, 0.92) 0%, rgba(5, 7, 12, 0.6) 34%, transparent 58%);
	}
	.pitch {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 18px;
		max-width: 560px;
		pointer-events: auto;
	}
	/* The gradient climbs the tower: cyan downstairs, violet in Security, gold
	   at the top. Room on the right keeps the italic's last letter whole. */
	h1 {
		display: grid;
		margin: 0;
		padding: 0 0.16em 0.06em 0;
		font-size: clamp(3rem, 7vw, 6.4rem);
		line-height: 0.86;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		letter-spacing: -0.02em;
		background: linear-gradient(0deg, #22d3ee 8%, #a78bfa 52%, #f5c451 92%);
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		filter: drop-shadow(0 10px 30px rgba(167, 139, 250, 0.22));
	}
	.headline {
		margin: 0;
		white-space: nowrap;
		font-size: clamp(1.1rem, 2vw, 1.6rem);
		font-weight: 600;
		font-style: italic;
		text-transform: uppercase;
		line-height: 1.1;
		color: #eef4f6;
	}
	.points {
		display: grid;
		gap: 6px;
		margin: 0;
		padding: 0 0 0 18px;
		color: #b9c5cc;
		font-size: 0.98rem;
		line-height: 1.45;
	}
	.points li::marker {
		color: #22d3ee;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 6px;
	}
	.ladder {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-top: 8px;
	}
	.ladder ol {
		display: flex;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.ladder li {
		padding: 4px 9px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 999px;
		font-size: 0.72rem;
		color: #6b7d88;
	}
	.ladder li.on {
		border-color: var(--c);
		color: var(--c);
		background: color-mix(in srgb, var(--c) 12%, transparent);
	}

	.lead {
		margin: 0 0 14px;
		color: #b9c5cc;
		line-height: 1.5;
	}
	.loop {
		display: grid;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.loop li {
		display: grid;
		grid-template-columns: 22px 32px 1fr;
		align-items: start;
		gap: 10px;
		padding: 10px 12px;
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.03);
		font-size: 0.88rem;
		line-height: 1.45;
		color: #b9c5cc;
	}
	.loop b {
		display: block;
		color: #fff;
	}
	.loop .n {
		font-family: var(--mono);
		font-size: 0.72rem;
		color: #6b7d88;
		padding-top: 7px;
	}
	.loop .ic {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: 8px;
		background: rgba(34, 211, 238, 0.12);
		color: #22d3ee;
	}
	.foot {
		display: grid;
		gap: 6px;
		margin-top: 14px;
		font-size: 0.86rem;
		color: #b9c5cc;
	}
	.foot p {
		margin: 0;
	}
	.foot b {
		color: #fff;
	}
	@media (max-width: 820px) {
		.title {
			align-items: end;
			padding: 80px 20px 28px;
			background: linear-gradient(0deg, rgba(5, 7, 12, 0.95) 30%, transparent 75%);
		}
	}
</style>
