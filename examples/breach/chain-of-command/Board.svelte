<script lang="ts">
	// The Evidence Board: every clue found, pinned up. Pick two that belong
	// together and a string goes between them. A wrong pair costs time.
	import { Icon } from 'showcase';
	import DocView from './DocView.svelte';
	import { FLOOR } from './data/building.js';
	import type { Clue } from './data/types.js';
	import type { Game } from './game.svelte.js';

	let { game }: { game: Game } = $props();
	const m = $derived(game.mission);
	const clues = $derived(game.foundClues);

	let w = $state(900);
	let h = $state(600);
	let picked = $state<string | null>(null);
	let shaking = $state<string[]>([]);
	let fresh = $state<string | null>(null);
	let peek = $state<Clue | null>(null);

	const CARD = { w: 210, h: 118 };
	const cols = $derived(Math.max(2, Math.min(4, Math.floor((w - 40) / (CARD.w + 36)))));
	/** Each card's spot: a loose grid, every card a little crooked. */
	const spots = $derived.by(() => {
		const rows = Math.ceil(clues.length / cols);
		const gx = (w - cols * CARD.w) / (cols + 1);
		const gy = Math.max(24, (h - rows * CARD.h) / (rows + 1));
		return Object.fromEntries(
			clues.map((c, i) => {
				const col = i % cols, row = Math.floor(i / cols);
				const seed = [...c.id].reduce((a, ch) => a + ch.charCodeAt(0), 0);
				return [
					c.id,
					{
						x: gx + col * (CARD.w + gx) + ((seed % 7) - 3) * 4,
						y: gy + row * (CARD.h + gy) + ((seed % 5) - 2) * 5,
						r: ((seed % 9) - 4) * 0.5
					}
				];
			})
		);
	});
	const center = (id: string) => {
		const s = spots[id];
		return s ? { x: s.x + CARD.w / 2, y: s.y + 14 } : { x: 0, y: 0 };
	};

	function pick(id: string) {
		if (!picked) return void (picked = id);
		if (picked === id) return void (picked = null);
		const a = picked;
		picked = null;
		const r = game.connect(a, id);
		if (r === 'wrong') {
			shaking = [a, id];
			setTimeout(() => (shaking = []), 500);
		} else if (r === 'had') game.say('Those are already connected.', 'info');
		else {
			fresh = `${a}|${id}`;
			game.say('Connected.', 'good');
		}
	}

	/** Links that can't be made yet because a clue is still out there. */
	const missing = $derived(m.links.filter((l) => !game.found.includes(l.a) || !game.found.includes(l.b)).length);
	const sag = (a: { x: number; y: number }, b: { x: number; y: number }) => {
		const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + Math.min(60, Math.hypot(b.x - a.x, b.y - a.y) * 0.12);
		return `M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}`;
	};
	const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + Math.min(60, Math.hypot(b.x - a.x, b.y - a.y) * 0.12) / 2 });
	const ICON: Record<string, string> = { log: 'table', note: 'pencil', email: 'send', chat: 'message-square', doc: 'file-text', diff: 'git-branch', ticket: 'clipboard-list', calendar: 'clock' };
</script>

<div class="boardview">
	<header class="bar">
		<div>
			<span class="kicker">Evidence Board · {m.title}</span>
			<h2>Connect the evidence</h2>
			<p>Pick two clues that belong together. A wrong pair costs time, not lives.</p>
		</div>
		<button class="btn ghost" onclick={() => (game.phase = 'explore')}><Icon name="arrow-left" size={14} /> Back to the floor</button>
	</header>

	<div class="layout">
		<div class="cork" bind:clientWidth={w} bind:clientHeight={h}>
			<svg class="strings" width={w} height={h} aria-hidden="true">
				{#each game.links as l, i (l.a + l.b)}
					{@const a = center(l.a)}
					{@const b = center(l.b)}
					{@const p = mid(a, b)}
					<path d={sag(a, b)} class:fresh={fresh === `${l.a}|${l.b}` || fresh === `${l.b}|${l.a}`} />
					<g transform="translate({p.x} {p.y})">
						<circle r="11" />
						<text dy="4">{i + 1}</text>
					</g>
				{/each}
			</svg>
			{#each clues as c (c.id)}
				{@const s = spots[c.id]}
				{@const f = game.floorOfClue(c.id)}
				<div
					class="card"
					class:picked={picked === c.id}
					class:shake={shaking.includes(c.id)}
					class:linked={game.links.some((l) => l.a === c.id || l.b === c.id)}
					style:left="{s.x}px"
					style:top="{s.y}px"
					style:rotate="{s.r}deg"
				>
					<button class="face" onclick={() => pick(c.id)} aria-pressed={picked === c.id}>
						<span class="pin" aria-hidden="true"></span>
						<span class="top">
							<Icon name={(ICON[c.doc.type] ?? 'file-text') as 'table'} size={13} />
							{#if f}<span class="fl {FLOOR[f].side}">{FLOOR[f].button}</span>{/if}
						</span>
						<b>{c.title}</b>
						<span class="gist">{c.gist}</span>
					</button>
					<button class="peek" onclick={() => (peek = c)} aria-label="Read {c.title}"><Icon name="eye" size={12} /></button>
				</div>
			{/each}
		</div>

		<aside class="side panel">
			<span class="hud" aria-hidden="true"></span>
			<div class="prog">
				<span class="kicker">Connections</span>
				<b>{game.links.length} <small>of {m.links.length}</small></b>
				<span class="meter"><i style:width="{(game.links.length / m.links.length) * 100}%"></i></span>
			</div>
			<ol class="made">
				{#each game.links as l, i (l.a + l.b)}
					<li><span class="no">{i + 1}</span>{l.why}</li>
				{/each}
			</ol>
			{#if missing && !game.boardDone}
				<p class="hint"><Icon name="search" size={13} /> {missing} {missing === 1 ? 'connection needs' : 'connections need'} a clue you haven't found yet.</p>
			{/if}
			{#if game.wrong}
				<p class="hint warn"><Icon name="clock" size={13} /> {game.wrong} wrong {game.wrong === 1 ? 'pair' : 'pairs'} so far</p>
			{/if}
			{#if game.boardDone}
				<div class="done">
					<p>The picture is complete. Time to contain it.</p>
					<button class="btn primary" onclick={() => (game.phase = 'contain')}><Icon name="shield" size={15} /> Contain: {m.contain.title}</button>
				</div>
			{/if}
		</aside>
	</div>

	{#if peek}
		<div class="sheet-veil" role="presentation" onclick={() => (peek = null)}>
			<div class="sheet panel" role="dialog" aria-label={peek.title} tabindex="-1" onclick={(e) => e.stopPropagation()} onkeydown={(e) => e.key === 'Escape' && (peek = null)}>
				<span class="hud" aria-hidden="true"></span>
				<header>
					<span class="kicker">{peek.title}</span>
					<button class="x" onclick={() => (peek = null)} aria-label="Close"><Icon name="x" size={16} /></button>
				</header>
				<DocView doc={peek.doc} />
			</div>
		</div>
	{/if}
</div>

<style>
	.boardview {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 20px 24px 24px;
		background: rgba(4, 6, 10, 0.86);
		backdrop-filter: blur(6px);
		z-index: 5;
	}
	.bar {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 16px;
	}
	h2 {
		margin: 2px 0;
		font-size: 1.7rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		color: #fff;
	}
	.bar p {
		margin: 0;
		font-size: 0.86rem;
		color: #b9c5cc;
	}
	.layout {
		flex: 1;
		min-height: 0;
		display: grid;
		grid-template-columns: 1fr 320px;
		gap: 16px;
	}
	.cork {
		position: relative;
		min-height: 0;
		overflow: hidden;
		border-radius: 16px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		background:
			radial-gradient(circle at 1px 1px, rgba(255, 255, 255, 0.05) 1px, transparent 1.5px) 0 0 / 22px 22px,
			linear-gradient(160deg, #1a1712, #100e0b);
	}
	.strings {
		position: absolute;
		inset: 0;
		z-index: 2;
		pointer-events: none;
	}
	.strings path {
		fill: none;
		stroke: #f87171;
		stroke-width: 2.4;
		filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.6));
	}
	.strings path.fresh {
		stroke-dasharray: 1200;
		animation: draw 0.7s ease-out;
	}
	@keyframes draw {
		from {
			stroke-dashoffset: 1200;
		}
	}
	.strings circle {
		fill: #f87171;
	}
	.strings text {
		fill: #1a0505;
		font: 700 11px/1 var(--mono);
		text-anchor: middle;
	}
	.card {
		position: absolute;
		width: 210px;
		height: 118px;
		z-index: 1;
		transition: rotate 0.2s;
	}
	.face {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 4px;
		width: 100%;
		height: 100%;
		padding: 14px 12px 10px;
		border: 0;
		border-radius: 4px;
		background: #ede6d6;
		color: #1d1a14;
		text-align: left;
		box-shadow: 0 8px 18px rgba(0, 0, 0, 0.5);
		cursor: pointer;
		overflow: hidden;
	}
	.card:hover {
		rotate: 0deg !important;
		z-index: 3;
	}
	.card.linked .face {
		background: #f3eedf;
	}
	.card.picked .face {
		outline: 3px solid #22d3ee;
		outline-offset: 2px;
	}
	.card.shake {
		animation: shake 0.45s;
	}
	@keyframes shake {
		20%,
		60% {
			translate: -6px 0;
		}
		40%,
		80% {
			translate: 6px 0;
		}
	}
	.pin {
		position: absolute;
		top: 5px;
		left: 50%;
		width: 12px;
		height: 12px;
		margin-left: -6px;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 35%, #fca5a5, #b91c1c);
		box-shadow: 0 2px 3px rgba(0, 0, 0, 0.5);
	}
	.top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		color: #6b6252;
	}
	.fl {
		padding: 1px 5px;
		border-radius: 4px;
		font: 700 0.6rem/1.4 var(--mono);
		color: #fff;
		background: #0e7490;
	}
	.fl.security { background: #6d28d9; }
	.fl.risk { background: #a16207; }
	.fl.hub { background: #475569; }
	.fl.outside { background: #15803d; }
	.face b {
		font-size: 0.86rem;
		line-height: 1.2;
	}
	.gist {
		font-size: 0.74rem;
		line-height: 1.3;
		color: #4a4337;
	}
	.peek {
		position: absolute;
		right: 6px;
		bottom: 6px;
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border: 0;
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.08);
		color: #4a4337;
		cursor: pointer;
		opacity: 0;
	}
	.card:hover .peek {
		opacity: 1;
	}
	.side {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 18px;
		overflow-y: auto;
	}
	.prog b {
		display: block;
		font-size: 2rem;
		color: #fff;
	}
	.prog small {
		font-size: 0.9rem;
		color: #8da0ab;
	}
	.meter {
		display: block;
		height: 6px;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.08);
		overflow: hidden;
	}
	.meter i {
		display: block;
		height: 100%;
		background: #f87171;
		transition: width 0.4s;
	}
	.made {
		display: grid;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.made li {
		display: grid;
		grid-template-columns: 22px 1fr;
		gap: 8px;
		font-size: 0.82rem;
		line-height: 1.4;
		color: #cfdbe1;
		animation: arrive 0.3s ease-out;
	}
	@keyframes arrive {
		from {
			opacity: 0;
			transform: translateY(4px);
		}
	}
	.no {
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: #f87171;
		color: #1a0505;
		font: 700 0.66rem/1 var(--mono);
	}
	.hint {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0;
		font-size: 0.76rem;
		color: #8da0ab;
	}
	.hint.warn {
		color: #fca5a5;
	}
	.done {
		display: grid;
		gap: 8px;
		margin-top: auto;
		padding: 12px;
		border-radius: 12px;
		background: rgba(74, 222, 128, 0.08);
		border: 1px solid rgba(74, 222, 128, 0.3);
	}
	.done p {
		margin: 0;
		font-size: 0.84rem;
		color: #bbf7d0;
	}
	@media (max-width: 900px) {
		.layout {
			grid-template-columns: 1fr;
			grid-template-rows: 1fr auto;
		}
	}
</style>
