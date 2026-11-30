<script lang="ts">
	// The blameless post-incident review that closes every case. In the finale
	// the CEO's call comes first, and the season ends after.
	import { Icon } from 'showcase';
	import Portrait from './Portrait.svelte';
	import UnlockChip from './UnlockChip.svelte';
	import { CARD } from './data/guide.js';
	import { MISSIONS } from './data/missions/index.js';
	import { clock, type Game } from './game.svelte.js';

	let { game, onguide }: { game: Game; onguide: () => void } = $props();
	const m = $derived(game.mission);
	const stars = $derived(game.results[m.n]?.stars ?? game.stars);
	const STARS = ['Every clue found, bonus clues included', 'The right people told, first time', "A fix that doesn't slow down work that was fine"];
	const card = $derived(CARD[m.guide]);
	const isLast = $derived(m.n === MISSIONS.length);
	/** Dead ends the player read, with why each one went nowhere. */
	const checked = $derived(game.dead.filter((h) => game.found.includes(h.clue!.id)));
	const unchecked = $derived(game.dead.length - checked.length);

	function decide(i: number) {
		game.answers.decision = i;
	}
	function toReview() {
		game.close();
		game.phase = 'review';
	}
</script>

{#if game.phase === 'decision' && m.finale}
	{@const dec = m.finale.decision}
	<div class="veil">
		<div class="sheet-wide panel decision">
			<span class="hud" aria-hidden="true"></span>
			<header class="stack">
				<span class="kicker">Floor 7 · The boardroom</span>
				<h2>The call</h2>
			</header>
			<div class="pair">
				<div class="who"><Portrait id="dana" size={52} /><span><b>Dana Kerr</b><small>CISO</small></span></div>
				<div class="who"><Portrait id="elliot" size={52} /><span><b>Elliot Shaw</b><small>CEO</small></span></div>
			</div>
			<p class="prompt">{dec.prompt}</p>
			<div class="opts">
				{#each dec.options as o, i (i)}
					<button class="opt" class:on={game.answers.decision === i} onclick={() => decide(i)}>
						<b>{o.text}</b>
						{#if game.answers.decision === i}<span>{o.outcome}</span>{/if}
					</button>
				{/each}
			</div>
			{#if game.answers.decision !== null}
				<p class="note">Either call can be the right one. What matters is that it was made with every floor's piece on the table.</p>
				<div class="g-actions"><button class="btn primary" onclick={toReview}>Write up the review <Icon name="arrow-right" size={14} /></button></div>
			{/if}
		</div>
	</div>
{:else}
	<div class="veil">
		<div class="sheet-wide panel review">
			<span class="hud" aria-hidden="true"></span>
			<header>
				<div>
					<span class="kicker">Post-incident review · Blameless</span>
					<h2>{m.title}</h2>
				</div>
				<div class="stars" aria-label="{stars.filter(Boolean).length} of 3 stars">
					{#each stars as s, i (i)}<span class="star" class:lit={s} style:animation-delay="{0.25 + i * 0.25}s"><Icon name="star" size={26} /></span>{/each}
				</div>
			</header>

			<div class="cols">
				<div class="main">
					<p class="summary">{m.review.summary}</p>
					<div class="two">
						<section>
							<span class="kicker">What went well</span>
							<ul>{#each m.review.well as w, i (i)}<li>{w}</li>{/each}</ul>
						</section>
						<section>
							<span class="kicker">What changes</span>
							<ul>{#each m.review.change as c, i (i)}<li>{c}</li>{/each}</ul>
						</section>
					</div>
					{#if checked.length}
						<section class="ruled">
							<span class="kicker">Ruled out</span>
							<ul>
								{#each checked as h (h.clue!.id)}
									<li><b>{h.clue!.title}</b>{h.clue!.ruledOut}</li>
								{/each}
							</ul>
							{#if unchecked}<small>{unchecked} more {unchecked === 1 ? 'lead' : 'leads'} like these went unread, and didn't need to be.</small>{/if}
						</section>
					{/if}
					<blockquote>{m.review.takeaway}</blockquote>
					{#if m.finale}
						<p class="values"><b>No loss is without learning.</b> The breach at Tessera DB still happened. What this review measures is how calmly Halyard answered it, and whether every floor had what it needed.</p>
						<p class="placeholder">PLACEHOLDER: the finale closes on all four LINE values. Only "No loss is without learning" is in the outline; the other three are to fill in.</p>
					{:else}
						<p class="values"><b>No loss is without learning.</b> Nobody on any floor is the cause of this incident. The gap was in a process, and the process is what changed.</p>
					{/if}
				</div>
				<aside>
					<section>
						<span class="kicker">Stars</span>
						<ul class="crit">
							{#each STARS as s, i (i)}<li class:lit={stars[i]}><Icon name={stars[i] ? 'star' : 'circle'} size={13} />{s}</li>{/each}
						</ul>
					</section>
					<section class="time">
						<span class="kicker">Time on case</span>
						<b>{clock(game.minutes)}</b>
						<small>{game.wrong ? `${game.wrong} wrong ${game.wrong === 1 ? 'pair' : 'pairs'} on the board` : 'No wrong pairs on the board'}</small>
					</section>
					<section>
						<span class="kicker">Unlocked</span>
						<div class="unlocks">
							{#each game.unlocked as u, i (i)}<UnlockChip {u} big />{/each}
							{#if !game.unlocked.length}<small class="none">Nothing new this time. Replays keep your best stars.</small>{/if}
						</div>
					</section>
					{#if card}
						<button class="guide" onclick={onguide}>
							<span class="kicker">Field Guide</span>
							<b>{card.title}</b>
							<span>{card.body}</span>
						</button>
					{/if}
				</aside>
			</div>

			<footer>
				{#if isLast}
					<p class="next">Season one is closed. Next season, the tower gets a new neighbor.</p>
					<button class="btn primary" onclick={() => game.toHub()}>Back to mission select</button>
				{:else}
					<button class="btn ghost" onclick={() => game.toHub()}>Mission select</button>
					<button class="btn primary" onclick={() => game.brief(m.n + 1)}>Next case: {MISSIONS[m.n].title} <Icon name="arrow-right" size={14} /></button>
				{/if}
			</footer>
		</div>
	</div>
{/if}

<style>
	.veil {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		padding: 24px;
		background: rgba(4, 6, 10, 0.7);
		backdrop-filter: blur(5px);
		z-index: 6;
	}
	.sheet-wide {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: min(1000px, 100%);
		max-height: 100%;
		padding: 24px;
		overflow-y: auto;
		animation: rise 0.4s ease-out;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(16px);
		}
	}
	header {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 16px;
	}
	h2 {
		margin: 2px 0 0;
		font-size: 2rem;
		line-height: 1;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		color: #fff;
	}
	header.stack {
		display: block;
	}
	.stars {
		display: flex;
		gap: 6px;
	}
	.star {
		color: rgba(255, 255, 255, 0.15);
	}
	.star.lit {
		color: #f5c451;
		animation: pop 0.45s both cubic-bezier(0.3, 1.6, 0.5, 1);
	}
	.star.lit :global(svg) {
		fill: #f5c451;
		filter: drop-shadow(0 0 10px rgba(245, 196, 81, 0.6));
	}
	@keyframes pop {
		from {
			transform: scale(0.3);
			opacity: 0;
		}
	}
	.cols {
		display: grid;
		grid-template-columns: 1fr 320px;
		gap: 22px;
	}
	.main {
		display: grid;
		gap: 14px;
		align-content: start;
	}
	.summary {
		margin: 0;
		font-size: 1rem;
		line-height: 1.55;
		color: #dbe4ea;
	}
	.two {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 14px;
	}
	.two ul {
		display: grid;
		gap: 4px;
		margin: 6px 0 0;
		padding: 0 0 0 16px;
		font-size: 0.86rem;
		line-height: 1.45;
		color: #cfdbe1;
	}
	.ruled ul {
		display: grid;
		gap: 6px;
		margin: 6px 0 0;
		padding: 0;
		list-style: none;
	}
	.ruled li {
		padding: 8px 12px;
		border-radius: 8px;
		border-left: 2px solid rgba(255, 255, 255, 0.18);
		background: rgba(255, 255, 255, 0.03);
		font-size: 0.82rem;
		line-height: 1.45;
		color: #b9c5cc;
	}
	.ruled b {
		display: block;
		color: #fff;
		font-weight: 600;
	}
	.ruled small {
		display: block;
		margin-top: 6px;
		font-size: 0.74rem;
		color: #6b7d88;
	}
	blockquote {
		margin: 0;
		padding: 14px 18px;
		border-left: 3px solid #22d3ee;
		border-radius: 4px 12px 12px 4px;
		background: rgba(34, 211, 238, 0.06);
		font-size: 1.08rem;
		font-style: italic;
		line-height: 1.45;
		color: #fff;
	}
	.values {
		margin: 0;
		font-size: 0.84rem;
		line-height: 1.5;
		color: #8da0ab;
	}
	.values b {
		color: #f5c451;
	}
	.placeholder {
		margin: 0;
		padding: 8px 10px;
		border: 1px dashed rgba(251, 146, 60, 0.6);
		border-radius: 8px;
		font-size: 0.76rem;
		color: #fdba74;
	}
	aside {
		display: grid;
		gap: 16px;
		align-content: start;
	}
	.crit {
		display: grid;
		gap: 5px;
		margin: 6px 0 0;
		padding: 0;
		list-style: none;
	}
	.crit li {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		font-size: 0.8rem;
		line-height: 1.35;
		color: #6b7d88;
	}
	.crit li.lit {
		color: #fde7a8;
	}
	.crit li.lit :global(svg) {
		color: #f5c451;
		fill: #f5c451;
	}
	.crit :global(svg) {
		flex: none;
		margin-top: 1px;
	}
	.time b {
		display: block;
		font: 700 1.4rem/1.2 var(--mono);
		color: #fff;
	}
	.time small,
	.none {
		font-size: 0.74rem;
		color: #8da0ab;
	}
	.unlocks {
		display: grid;
		gap: 6px;
		margin-top: 6px;
	}
	.guide {
		display: grid;
		gap: 4px;
		padding: 14px;
		border: 1px solid rgba(245, 196, 81, 0.35);
		border-radius: 12px;
		background: linear-gradient(160deg, rgba(245, 196, 81, 0.1), rgba(245, 196, 81, 0.02));
		color: inherit;
		text-align: left;
		cursor: pointer;
	}
	.guide b {
		color: #fff;
	}
	.guide span:last-child {
		font-size: 0.78rem;
		line-height: 1.45;
		color: #cfdbe1;
	}
	footer {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 10px;
		padding-top: 6px;
	}
	.next {
		margin: 0 auto 0 0;
		font-size: 0.9rem;
		font-style: italic;
		color: #b9c5cc;
	}
	.decision {
		width: min(760px, 100%);
	}
	.pair {
		display: flex;
		gap: 22px;
	}
	.who {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.who b {
		display: block;
		color: #fff;
	}
	.who small {
		color: #8da0ab;
	}
	.prompt {
		margin: 0;
		font-size: 1.05rem;
		line-height: 1.5;
		color: #fff;
	}
	.opts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
	}
	.opt {
		display: grid;
		gap: 8px;
		align-content: start;
		padding: 16px;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 14px;
		background: rgba(255, 255, 255, 0.03);
		color: inherit;
		text-align: left;
		cursor: pointer;
	}
	.opt:hover {
		border-color: rgba(245, 196, 81, 0.6);
	}
	.opt.on {
		border-color: #f5c451;
		background: rgba(245, 196, 81, 0.08);
	}
	.opt b {
		font-size: 0.95rem;
		color: #fff;
	}
	.opt span {
		font-size: 0.84rem;
		line-height: 1.5;
		color: #dbe4ea;
	}
	.note {
		margin: 0;
		font-size: 0.84rem;
		color: #8da0ab;
	}
	@media (max-width: 860px) {
		.cols,
		.two,
		.opts {
			grid-template-columns: 1fr;
		}
	}
</style>
