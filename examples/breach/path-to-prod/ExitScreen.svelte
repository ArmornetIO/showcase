<script lang="ts">
	// The end of the game, in two parts. First the tally: one player at a
	// time, in seat order, their score is added up line by line (Chips held,
	// what their exit paid, Trust ×2, Experience ×2, Tech Debt ×−3) while
	// everyone watches the leader change. Then the final standings: the table,
	// ranked, with the winner called. Nobody sees a score before this.
	import { onDestroy, onMount, untrack } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { Figure, Icon, prefersReducedMotion } from 'showcase';
	import Chip from './Chip.svelte';
	import { CAREERS, SIDE, WEIGHTS } from './game.js';
	import { scoreOf, type Game, type Player } from './game.svelte.js';

	interface Props {
		game: Game;
	}
	let { game }: Props = $props();

	// ── The tally ────────────────────────────────────────────────────────
	/** Seconds per line, how long each counts up, and the hold on a total. */
	const STEP = 0.65;
	const COUNT = 0.5;
	const HOLD = 1.5;
	const LINES = 5;
	const PER = LINES * STEP + HOLD;
	/** The pause before the standings: "and the winner is…". */
	const DRUMROLL = 1.4;

	type Line = { key: string; label: string; detail: string; points: number; chip?: boolean };
	function lines(p: Player): Line[] {
		const ex = p.exit;
		return [
			{ key: 'chips', label: 'Chips', detail: `${p.budget} held`, points: p.budget * WEIGHTS.budget, chip: true },
			{
				key: 'exit',
				label: ex?.choice === 'founder' ? 'Founder' : 'Stable Career',
				detail: ex ? `${ex.label}${ex.spin ? `, spun ${ex.spin}` : ''}` : 'Still on the board',
				points: (ex?.amount ?? 0) * WEIGHTS.budget,
				chip: true
			},
			{ key: 'trust', label: 'Trust', detail: `${p.trust} × ${WEIGHTS.trust}`, points: p.trust * WEIGHTS.trust },
			{ key: 'xp', label: 'Experience', detail: `${p.xp} × ${WEIGHTS.xp}`, points: p.xp * WEIGHTS.xp },
			{ key: 'debt', label: 'Tech Debt', detail: `${p.debt} × −${WEIGHTS.debt}`, points: -p.debt * WEIGHTS.debt }
		];
	}
	const seats = $derived(game.players.map((p) => ({ p, lines: lines(p), s: scoreOf(p) })));
	const END = $derived(seats.length * PER + DRUMROLL);

	/** Seconds into the tally. */
	let t = $state(0);
	// Coming back from the board, the tally has been seen: straight to the standings.
	let stage = $state<'tally' | 'standings'>(untrack(() => (game.tallied ? 'standings' : 'tally')));
	let raf = 0;
	$effect(() => {
		if (stage === 'standings') game.tallied = true;
	});
	onMount(() => {
		if (prefersReducedMotion() || stage === 'standings') {
			stage = 'standings';
			return;
		}
		const t0 = performance.now();
		const tick = (now: number) => {
			t = (now - t0) / 1000;
			if (t >= END) stage = 'standings';
			else raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
	});
	onDestroy(() => cancelAnimationFrame(raf));
	function skip() {
		cancelAnimationFrame(raf);
		stage = 'standings';
	}

	/** Whose turn it is to be counted, and how far into it. */
	const at = $derived(Math.min(seats.length - 1, Math.floor(t / PER)));
	const local = $derived(t - at * PER);
	const drumroll = $derived(t >= seats.length * PER);
	const shown = (k: number) => Math.max(0, Math.min(1, (local - k * STEP) / COUNT));
	const now = $derived(seats[at]);
	const running = $derived(now ? Math.round(now.lines.reduce((n, l, k) => n + l.points * shown(k), 0)) : 0);
	const landed = $derived(local >= LINES * STEP);
	/** Everyone counted so far, with the leader marked. */
	const counted = $derived(seats.slice(0, drumroll ? seats.length : landed ? at + 1 : at));
	const best = $derived(counted.length ? Math.max(...counted.map((c) => c.s.total)) : null);
	const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

	// ── The standings ────────────────────────────────────────────────────
	/** A rosette's pleated edge: 24 points round (32, 30). */
	const PLEATS = Array.from({ length: 24 }, (_, k) => {
		const a = (k / 24) * Math.PI * 2, r = k % 2 ? 22 : 26;
		return `${(32 + Math.cos(a) * r).toFixed(2)},${(30 + Math.sin(a) * r).toFixed(2)}`;
	}).join(' ');
	/** The standings' columns: the tally's five lines, in its order. */
	const COLUMNS = ['Chips', 'Exit', 'Trust', 'Experience', 'Tech Debt'];
	/** Points as a column shows them: the exit and Tech Debt always signed. */
	const cell = (l: Line) =>
		l.points < 0 ? `−${-l.points}` : l.key === 'exit' ? `+${l.points}` : String(l.points);
	const ordinal = (n: number) => ['1st', '2nd', '3rd', '4th'][n] ?? `${n + 1}th`;
	/** Gold, silver and bronze, each on its own ribbon. */
	const MEDALS = [
		{ rim: '#c9971f', face: '#F5C451', shine: '#fff1c2', ink: '#5a3d00', ribbon: ['#ef4444', '#dc2626'] },
		{ rim: '#8b97a3', face: '#d5dde4', shine: '#ffffff', ink: '#3b4651', ribbon: ['#22c55e', '#16a34a'] },
		{ rim: '#9a5a2a', face: '#d98a4b', shine: '#f6c9a0', ink: '#4a2508', ribbon: ['#3b82f6', '#2563eb'] }
	];
	const ranked = $derived([...seats].sort((a, b) => b.s.total - a.s.total));
	const winner = $derived(ranked[0]);
</script>

{#snippet rosette(i: number)}
	{@const m = MEDALS[i]}
	{#if m}
		<svg class="rosette" viewBox="0 0 64 80" width="58" height="72" aria-label="{ordinal(i)} place">
			<!-- Two tails, V-cut at the ends. -->
			<path d="M22 30 L12 76 L18 70 L24 77 L34 34 Z" fill={m.ribbon[0]} />
			<path d="M42 30 L52 76 L46 70 L40 77 L30 34 Z" fill={m.ribbon[1]} />
			<!-- The pleated rosette. -->
			<polygon points={PLEATS} fill={m.rim} />
			<polygon points={PLEATS} fill={m.face} transform="translate(32 30) scale(0.86) translate(-32 -30)" />
			<circle cx="32" cy="30" r="15" fill={m.rim} />
			<circle cx="32" cy="30" r="13" fill={m.face} stroke={m.shine} stroke-width="1.2" />
			<text x="32" y="30.5" text-anchor="middle" dominant-baseline="central" font-size="15" font-weight="900" font-style="italic" fill={m.ink}>{ordinal(i)}</text>
		</svg>
	{:else}
		<span class="plain">{ordinal(i)}</span>
	{/if}
{/snippet}

<!-- The tally and the standings share one spot, so one fades into the other
     instead of the standings landing below the tally and jumping up. -->
<div class="screens">
{#if stage === 'tally'}
	<div class="tally" out:fade={{ duration: 300 }}>
		<header>
			<span class="kicker">The Exit · the final tally</span>
			<h1>{drumroll ? 'And the winner is…' : 'Counting it up'}</h1>
			<p class="sub">Chips + Trust ×{WEIGHTS.trust} + Experience ×{WEIGHTS.xp} − Tech Debt ×{WEIGHTS.debt}</p>
		</header>

		<div class="stage">
			{#if now && !drumroll}
				{@const c = now.p.career ? CAREERS[now.p.career] : null}
				{#key at}
					<section class="count" style="--c:{now.p.color}" in:fly={{ x: 60, duration: 420 }}>
						<header class="top">
							<span class="step">Player {at + 1} of {seats.length}</span>
							<span class="score" class:landed>
								<em>Score</em>
								<b>{running}</b>
							</span>
						</header>
						<div class="split">
							<div class="who">
								<span class="por"><Figure klass={now.p.look.skin} art={now.p.look.art} /></span>
								<b>{now.p.name}</b>
								<small>{#if c}<span style="color:{SIDE[c.side].tone}">{SIDE[c.side].label}</span><br />{c.name}{/if}</small>
							</div>
							<ol class="lines">
								{#each now.lines as l, k (l.key)}
									{@const f = shown(k)}
									<li class:on={f > 0} class:bad={l.points < 0}>
										<span class="what">
											{#if l.chip}<Chip size={18} />{/if}
											<b>{l.label}</b>
											<small>{l.detail}</small>
										</span>
										<span class="pts">{f > 0 ? signed(Math.round(l.points * f)) : ''}</span>
									</li>
								{/each}
							</ol>
						</div>
					</section>
				{/key}
			{:else}
				<div class="drum" in:fade><Icon name="star" size={42} strokeWidth={1.6} /></div>
			{/if}

			<aside class="sofar">
				<span class="label">So far</span>
				{#each seats as r (r.p.id)}
					{@const done = counted.includes(r)}
					<div class="row" class:done class:lead={done && r.s.total === best} style="--c:{r.p.color}">
						<span class="mini"><Figure klass={r.p.look.skin} art={r.p.look.art} /></span>
						<b>{r.p.name}</b>
						<span>{done ? r.s.total : '…'}</span>
						{#if done && r.s.total === best}<em>Leading</em>{/if}
					</div>
				{/each}
			</aside>
		</div>

		<div class="go"><button class="btn ghost" onclick={skip}>Skip to the standings</button></div>
	</div>
{:else}
	<div class="exit" in:fade={{ duration: 500, delay: 320 }}>
		<header>
			<span class="kicker">The Exit · final standings</span>
			{#if winner}
				<h1>
					<span class="dot" style="--c:{winner.p.color}"></span>{winner.p.name} wins
				</h1>
			{/if}
		</header>

		<div class="board" role="table" aria-label="Final standings">
			<div class="row head" role="row">
				<span>Place</span><span></span><span>Player</span>
				{#each COLUMNS as label (label)}<span>{label}</span>{/each}
				<span class="right">Score</span>
			</div>
			{#each ranked as { p, s, lines: ls }, i (p.id)}
				{@const c = p.career ? CAREERS[p.career] : null}
				{@const m = MEDALS[i]}
				<div
					class="row"
					class:first={i === 0}
					class:podium={!!m}
					role="row"
					style="--c:{p.color}; --m:{m?.face ?? 'transparent'}; --mr:{m?.rim ?? 'transparent'}; --mi:{m?.ink ?? '#fff'}"
					in:fly={{ x: -24, duration: 420, delay: 160 + i * 160 }}
				>
					{#if m}
						<span class="banner"><Icon name={i === 0 ? 'star' : 'flag'} size={12} strokeWidth={2.6} /> {i === 0 ? '1st place · Winner' : `${ordinal(i)} place`}</span>
					{/if}
					<span class="place">{@render rosette(i)}</span>
					<span class="avatar"><Figure klass={p.look.skin} art={p.look.art} /></span>
					<span class="who">
						<b>{p.name}</b>
						<small>{#if c}<span style="color:{SIDE[c.side].tone}">{SIDE[c.side].label}</span> · {c.name}{p.switched ? ' · switched sides' : ''}{/if}</small>
					</span>
					<!-- The tally's own lines, so a row adds up across to the score. -->
					{#each ls as l, k (l.key)}
						<span class="n" class:gold={l.key === 'trust'} class:bad={l.points < 0} data-l={COLUMNS[k]}>
							<b>{cell(l)}</b>
							<small>{l.key === 'chips' ? 'held' : l.key === 'exit' ? (p.exit?.label ?? 'none') : l.detail.replace(' × ', '×')}</small>
						</span>
					{/each}
					<span class="scorecard"><em>Score</em><b>{s.total}</b></span>
				</div>
			{/each}
		</div>

		<p class="weights">Chips ×{WEIGHTS.budget} · Trust ×{WEIGHTS.trust} · Experience ×{WEIGHTS.xp} · Tech Debt ×−{WEIGHTS.debt}. Shortcuts cost more than they save.</p>

		<div class="go">
			<button class="btn ghost" onclick={() => game.backToBoard()}><Icon name="arrow-left" size={14} /> Back to the board</button>
			<button class="btn primary lg" onclick={() => game.quit()}>Play again</button>
		</div>
	</div>
{/if}
</div>

<style>
	.screens {
		display: grid;
	}
	.screens > :global(*) {
		grid-area: 1 / 1;
	}
	.exit,
	.tally {
		display: flex;
		flex-direction: column;
		gap: 22px;
		width: min(1080px, 100%);
		margin: 0 auto;
		padding: 36px 28px;
		box-sizing: border-box;
	}
	header {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	h1 {
		display: flex;
		align-items: center;
		gap: 16px;
		margin: 0;
		padding-right: 0.1em;
		font-size: clamp(2.4rem, 6vw, 4.4rem);
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		letter-spacing: -0.02em;
		line-height: 0.95;
		color: #fff7e0;
	}
	.dot {
		width: 0.6em;
		height: 0.6em;
		border-radius: 50%;
		background: var(--c);
		box-shadow:
			0 0 0 4px #fff,
			0 0 30px var(--c);
		flex-shrink: 0;
	}
	.sub {
		margin: 0;
		font-size: 1rem;
		color: #b9c5cc;
	}

	/* ── The tally ─────────────────────────────────────────────────────── */
	.stage {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 260px;
		gap: 22px;
		align-items: start;
		min-height: 420px;
	}
	.count {
		position: relative;
		display: flex;
		flex-direction: column;
		max-width: 640px;
		overflow: hidden;
		border-radius: 20px;
		background: rgba(255, 255, 255, 0.03);
		border: 1.5px solid color-mix(in srgb, var(--c) 50%, transparent);
		box-shadow: 0 0 40px color-mix(in srgb, var(--c) 14%, transparent);
	}
	/* The score, along the top where everyone is looking. */
	.top {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: space-between;
		padding: 12px 20px;
		background: linear-gradient(90deg, color-mix(in srgb, var(--c) 22%, transparent), transparent 70%);
		border-bottom: 1px solid rgba(255, 255, 255, 0.08);
	}
	.step {
		font-family: var(--mono);
		font-size: 0.64rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #c9d4d9;
	}
	.score {
		display: flex;
		align-items: baseline;
		gap: 10px;
	}
	.score em {
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #8fa0a8;
	}
	.score b {
		min-width: 2.2ch;
		text-align: right;
		font-size: 3rem;
		line-height: 1;
		font-weight: 900;
		font-style: italic;
		font-variant-numeric: tabular-nums;
		color: #fff7e0;
		transition:
			transform 300ms cubic-bezier(0.3, 1.6, 0.5, 1),
			color 300ms;
	}
	.score.landed b {
		color: #F5C451;
		transform: scale(1.15);
	}
	/* The player beside their stats. */
	.split {
		display: grid;
		grid-template-columns: 150px minmax(0, 1fr);
		gap: 18px;
		padding: 18px 20px 20px;
	}
	.count .who {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		text-align: center;
	}
	.por {
		display: grid;
		place-items: end center;
		width: 120px;
		height: 120px;
		overflow: hidden;
		border-radius: 50%;
		background: radial-gradient(70% 70% at 50% 40%, color-mix(in srgb, var(--c) 45%, #0a1016), #0a1016);
		border: 3px solid var(--c);
		box-shadow: 0 0 24px color-mix(in srgb, var(--c) 40%, transparent);
	}
	.count .who b {
		font-size: 1.35rem;
		font-weight: 800;
	}
	.count .who small {
		font-size: 0.74rem;
		line-height: 1.35;
		color: #8fa0a8;
	}
	.lines {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 6px;
	}
	.lines li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 10px 14px;
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.02);
		opacity: 0.2;
		transform: translateX(-8px);
		transition:
			opacity 260ms,
			transform 260ms;
	}
	.lines li.on {
		opacity: 1;
		transform: none;
		background: rgba(255, 255, 255, 0.05);
	}
	.what {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.what b {
		font-size: 0.95rem;
	}
	.what small {
		font-size: 0.78rem;
		color: #8fa0a8;
	}
	.pts {
		font-size: 1.1rem;
		font-weight: 800;
		font-variant-numeric: tabular-nums;
		color: #F5C451;
	}
	.lines .bad .pts {
		color: #fda4af;
	}
	.drum {
		display: grid;
		place-items: center;
		height: 380px;
		color: #F5C451;
		animation: pulse 0.7s ease-in-out infinite alternate;
	}
	@keyframes pulse {
		to {
			transform: scale(1.25);
			opacity: 0.6;
		}
	}
	.sofar {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.label {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #8fa0a8;
	}
	.sofar .row {
		display: grid;
		grid-template-columns: 32px minmax(0, 1fr) auto;
		align-items: center;
		gap: 4px 10px;
		padding: 10px 12px;
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.02);
		border: 1px solid rgba(255, 255, 255, 0.06);
		opacity: 0.5;
		transition:
			opacity 300ms,
			border-color 300ms,
			background 300ms;
	}
	.sofar .row.done {
		opacity: 1;
	}
	.sofar .row.lead {
		border-color: #F5C451;
		background: rgba(245, 196, 81, 0.08);
	}
	.mini {
		display: grid;
		place-items: end center;
		width: 32px;
		height: 32px;
		overflow: hidden;
		border-radius: 50%;
		background: color-mix(in srgb, var(--c) 30%, #0a1016);
		border: 2px solid var(--c);
	}
	.sofar .row span {
		font-size: 1.1rem;
		font-weight: 800;
		font-variant-numeric: tabular-nums;
	}
	.sofar em {
		grid-column: 2 / -1;
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.56rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #F5C451;
	}

	/* ── The standings ─────────────────────────────────────────────────── */
	.board {
		display: flex;
		flex-direction: column;
		gap: 22px;
		padding-top: 6px;
	}
	.board .row {
		position: relative;
		display: grid;
		grid-template-columns: 64px 52px minmax(150px, 1.6fr) repeat(5, minmax(64px, 0.8fr)) 96px;
		align-items: center;
		gap: 12px;
		padding: 12px 14px 12px 8px;
		border-radius: 16px;
		background: rgba(255, 255, 255, 0.03);
		border: 1px solid rgba(255, 255, 255, 0.08);
	}
	/* The podium: each row tinted with its metal, and a ribbon across its corner. */
	.board .row.podium {
		background: linear-gradient(90deg, color-mix(in srgb, var(--m) 14%, transparent), rgba(255, 255, 255, 0.02) 60%);
		border-color: color-mix(in srgb, var(--m) 45%, transparent);
	}
	.board .row.first {
		padding-top: 20px;
		padding-bottom: 20px;
		margin-bottom: 26px;
		background: linear-gradient(90deg, color-mix(in srgb, var(--m) 22%, transparent), rgba(245, 196, 81, 0.04) 70%);
		border: 1.5px solid var(--m);
		box-shadow: 0 0 36px rgba(245, 196, 81, 0.18);
	}
	.banner {
		position: absolute;
		top: -13px;
		left: 22px;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 5px 22px 5px 18px;
		background: linear-gradient(180deg, var(--m), var(--mr));
		color: var(--mi);
		font-size: 0.7rem;
		font-weight: 900;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		/* Notched at both ends, like a ribbon. */
		clip-path: polygon(0 0, 100% 0, calc(100% - 10px) 50%, 100% 100%, 0 100%, 10px 50%);
		filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.5));
	}
	.first .banner {
		top: -15px;
		padding: 6px 26px 6px 22px;
		font-size: 0.78rem;
	}
	.board .head {
		background: none;
		border: 0;
		padding-top: 0;
		padding-bottom: 0;
		margin-bottom: -10px;
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: #8fa0a8;
	}
	.place {
		display: grid;
		place-items: center;
	}
	.right {
		justify-self: center;
	}
	.rosette {
		filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.5));
		transform-origin: 50% 40%;
	}
	.first .rosette {
		width: 66px;
		height: 82px;
		animation: award 1.4s cubic-bezier(0.3, 1.5, 0.5, 1) 0.4s both;
	}
	@keyframes award {
		0% {
			transform: scale(0.3) rotate(-30deg);
			opacity: 0;
		}
		60% {
			transform: scale(1.18) rotate(6deg);
			opacity: 1;
		}
		100% {
			transform: none;
		}
	}
	.plain {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 50%;
		border: 2px solid rgba(255, 255, 255, 0.2);
		font-size: 0.85rem;
		font-weight: 800;
		font-style: italic;
		color: #c9d4d9;
	}
	.avatar {
		display: grid;
		place-items: end center;
		width: 46px;
		height: 46px;
		overflow: hidden;
		border-radius: 50%;
		background: radial-gradient(70% 70% at 50% 40%, color-mix(in srgb, var(--c) 45%, #0a1016), #0a1016);
		border: 2px solid var(--c);
	}
	.first .avatar {
		width: 52px;
		height: 52px;
	}
	.board .who {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.board .who b {
		font-size: 1.02rem;
		font-weight: 800;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	.first .who b {
		font-size: 1.2rem;
	}
	.board small {
		font-size: 0.7rem;
		color: #8fa0a8;
	}
	.n {
		display: flex;
		flex-direction: column;
		min-width: 0;
		font-variant-numeric: tabular-nums;
	}
	.n b {
		font-size: 1.1rem;
		font-weight: 700;
	}
	.n small {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.gold {
		color: #F5C451;
	}
	.bad {
		color: #fda4af;
	}
	/* The score, in a card of its own. */
	.scorecard {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: 8px 10px;
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.05);
		border: 1px solid rgba(255, 255, 255, 0.12);
	}
	.scorecard em {
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.54rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #8fa0a8;
	}
	.scorecard b {
		font-size: 1.7rem;
		line-height: 1;
		font-weight: 900;
		font-style: italic;
		font-variant-numeric: tabular-nums;
		color: #fff7e0;
	}
	.first .scorecard {
		padding: 10px 12px;
		background: rgba(245, 196, 81, 0.14);
		border-color: #F5C451;
	}
	.first .scorecard b {
		font-size: 2.2rem;
		color: #F5C451;
	}
	.weights {
		margin: 0;
		white-space: nowrap;
		font-size: 0.8rem;
		line-height: 1.5;
		color: #8fa0a8;
	}
	.go {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
	}
	@media (max-width: 820px) {
		.stage {
			grid-template-columns: 1fr;
		}
		.split {
			grid-template-columns: 1fr;
		}
		.board .head {
			display: none;
		}
		/* The stats move under the name, still beside the avatar, each labelled. */
		.board .row {
			grid-template-columns: 58px 46px repeat(5, minmax(0, 1fr)) auto;
			row-gap: 6px;
		}
		.board .row .place,
		.board .row .avatar,
		.board .row .scorecard {
			grid-row: 1 / span 2;
		}
		.board .row .scorecard {
			grid-column: 8;
		}
		.board .row .who {
			grid-column: 3 / 8;
			grid-row: 1;
		}
		.board .row .n {
			grid-row: 2;
		}
		.board .row .n b {
			font-size: 0.95rem;
		}
		.board .row .n::before {
			content: attr(data-l);
			font-family: var(--mono);
			font-size: 0.5rem;
			font-weight: 400;
			letter-spacing: 0.1em;
			text-transform: uppercase;
			color: #8fa0a8;
		}
		.weights {
			white-space: normal;
		}
	}
</style>
