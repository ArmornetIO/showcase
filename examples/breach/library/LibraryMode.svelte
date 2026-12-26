<script lang="ts">
	// The STEAM Library as a Breach mode: one game per track (Spot it, Protect
	// it, Investigate it, Build it), each opening the list of its packs. A
	// grade picks where each pack opens for that grade, a difficulty where it
	// opens for one student's skill; a pack plays in a window. Progress stays
	// in this browser.
	import { Icon } from 'showcase';
	import type { BrowserGameProps } from '../modes.js';
	import Player, { type PlayerPick } from './Player.svelte';
	import RulesGate from './RulesGate.svelte';
	import Thumb from './Thumb.svelte';
	import { GAME_TITLES, TRACKS, type GameTitle, type Track } from './titles.js';
	import { clearProgress, loadProgress, saveReached } from './progress.js';
	import type { Attempt } from './games/ladder.svelte.js';
	import {
		BANDS,
		TIERS,
		bandOf,
		editionFor,
		gradeName,
		gradesOf,
		startFor,
		tierStart,
		tiersOf,
		type Band,
		type Grade,
		type GradeStart,
		type Start,
		type Tier
	} from './rules.js';

	let { onexit }: BrowserGameProps = $props();

	let band = $state<Band | null>(null);
	let grade = $state<Grade | null>(null);
	let tier = $state<Tier | null>(null);
	let open = $state<GameTitle | null>(null);
	let track = $state<Track | null>(null);
	// Picked in the window: replace the grade's band and start for this play.
	let pickedBand = $state<Band | null>(null);
	let pickedLevel = $state<number | null>(null);
	let progress = $state(loadProgress());

	const shownBand = $derived(grade !== null ? bandOf(grade) : band);
	const groups = $derived(
		TRACKS.map((t) => ({
			...t,
			games: GAME_TITLES.filter(
				(g) =>
					g.track === t.id &&
					(!shownBand || g.bands.includes(shownBand)) &&
					(!tier || tiersOf(g.demo).includes(tier))
			)
		})).filter((t) => t.games.length)
	);

	// A difficulty wins over a grade: it is chosen for one student.
	const startOf = (g: GameTitle): Start | GradeStart | undefined =>
		tier ? tierStart(g.demo, tier) : grade !== null ? startFor(g.demo, grade, progress[g.demo]) : undefined;
	const opensAt = (s?: Start | GradeStart) => (s && 'from' in s ? s.from : s?.level);

	const start = $derived(open ? startOf(open) : undefined);
	const gameBand = $derived(
		pickedBand ?? (pickedLevel === null && start ? start.band : (shownBand ?? undefined))
	);
	const gameLevel = $derived(pickedLevel ?? opensAt(start));

	function play(g: GameTitle) {
		open = g;
		pickedBand = null;
		pickedLevel = null;
	}
	function onpick(next: PlayerPick) {
		if ('band' in next) pickedBand = next.band ?? null;
		if ('level' in next) pickedLevel = next.level ?? null;
	}
	function onanswer(a: Attempt) {
		if (open) progress = saveReached(open.demo, editionFor(open.demo, gameBand ?? '9-12'), a.next);
	}
	const pickBand = (b: Band | null) => {
		band = band === b ? null : b;
		grade = null;
	};
</script>

<div class="library">
	<header class="top">
		<button class="all-games" type="button" onclick={onexit}>All games</button>
		<h1>Library</h1>
	</header>

	<RulesGate>
		<div class="bar">
			<span class="label">Grades</span>
			<div class="chips" role="group" aria-label="Grades">
				<button class="chip" class:on={!shownBand} type="button" onclick={() => pickBand(null)}
					>All</button
				>
				{#each BANDS as b (b.band)}
					<button
						class="chip"
						class:on={shownBand === b.band}
						type="button"
						onclick={() => pickBand(b.band)}>{b.band.replace('-', '–')}</button
					>
				{/each}
				{#if shownBand}
					{#each gradesOf(shownBand) as g (g)}
						<button
							class="chip sub"
							class:on={grade === g}
							type="button"
							onclick={() => (grade = grade === g ? null : g)}
							>{g === 0 ? 'K' : `Grade ${g}`}</button
						>
					{/each}
				{/if}
			</div>
			<span class="label">Difficulty</span>
			<div class="chips" role="group" aria-label="Difficulty">
				<button class="chip" class:on={!tier} type="button" onclick={() => (tier = null)}>Any</button>
				{#each TIERS as d (d.id)}
					<button
						class="chip"
						class:on={tier === d.id}
						type="button"
						title={d.step}
						onclick={() => (tier = tier === d.id ? null : d.id)}>{d.name}</button
					>
				{/each}
			</div>
			{#if Object.keys(progress).length}
				<button class="link" type="button" onclick={() => (progress = clearProgress())}
					>Clear saved progress</button
				>
			{/if}
		</div>

		{#if track === null}
			<div class="tracks">
				{#each TRACKS as t (t.id)}
					{@const g = groups.find((x) => x.id === t.id)}
					<button class="track" type="button" disabled={!g} onclick={() => (track = t.id)}>
						<span class="mosaic" aria-hidden="true">
							{#each (g?.games ?? []).slice(0, 4) as p (p.id)}<Thumb title={p} />{/each}
						</span>
						<span class="t-name"><Icon name={t.icon} size={16} />{t.id}</span>
						<span class="t-play">{t.play}</span>
						<span class="t-text">{t.text}</span>
						<span class="t-meta">{g ? `${g.games.length} ${g.games.length === 1 ? 'pack' : 'packs'}` : 'Nothing for this mix yet'}</span>
					</button>
				{/each}
			</div>
		{:else}
			{@const t = groups.find((x) => x.id === track)}
			<section aria-labelledby="track-{track}">
				<div class="t-head">
					<button class="all-games" type="button" onclick={() => (track = null)}>All tracks</button>
					<h2 id="track-{track}"><Icon name={TRACKS.find((x) => x.id === track)!.icon} size={13} />{track}<span
							>{TRACKS.find((x) => x.id === track)!.play}</span
						></h2>
				</div>
				{#if t}
					<div class="cards">
						{#each t.games as g (g.id)}
							{@const s = startOf(g)}
							<button class="card" type="button" style:--tone={g.tone} onclick={() => play(g)}>
								<span class="art"><Thumb title={g} /></span>
								<span class="name">{g.name}</span>
								<span class="kicker">{g.kicker}</span>
								<span class="meta"
									>{g.grades}{#if s}
										· starts at level {opensAt(s)}{/if}{#if s && 'resumed' in s && s.resumed}
										· resume{/if}</span
								>
							</button>
						{/each}
					</div>
				{:else}
					<p class="empty">Nothing in this track for this mix yet.</p>
				{/if}
			</section>
		{/if}

		{#if open}
			<Player
				title={open}
				demo={open.demo}
				band={gameBand}
				level={gameLevel}
				picked={{ band: pickedBand, level: pickedLevel }}
				startLabel={start
					? `Level ${opensAt(start)} (${tier ? 'difficulty' : `grade ${gradeName(grade!)}`})`
					: 'Default'}
				playKey={`${open.id}:${gameBand ?? ''}:${pickedLevel ?? ''}:${grade ?? ''}:${tier ?? ''}`}
				{onpick}
				onclose={() => (open = null)}
				{onanswer}
			/>
		{/if}
	</RulesGate>
</div>

<style>
	.library {
		height: 100%;
		overflow-y: auto;
		padding: 18px clamp(1rem, 4vw, 3rem) 48px;
		color: var(--fg);
		background: var(--bg);
		container: library / inline-size;
	}
	.top {
		display: flex;
		align-items: center;
		gap: 1rem;
		margin-bottom: 18px;
	}
	h1 {
		margin: 0;
		font-size: 1.4rem;
		font-weight: 650;
		letter-spacing: -0.01em;
	}
	.all-games,
	.chip,
	.link {
		font: inherit;
		cursor: pointer;
	}
	.all-games {
		padding: 4px 10px;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-control);
		background: var(--glass);
		color: inherit;
		font-size: 0.75rem;
	}
	.bar {
		display: grid;
		grid-template-columns: auto 1fr;
		align-items: center;
		gap: 8px 14px;
		margin-bottom: 22px;
	}
	.label {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 5px;
	}
	.chip {
		padding: 4px 10px;
		border-radius: 999px;
		border: 1px solid var(--border);
		background: none;
		color: var(--fg-muted);
		font-size: 0.76rem;
	}
	.chip:hover {
		color: var(--fg);
		border-color: var(--border-strong);
	}
	.chip.sub {
		border-style: dashed;
	}
	.chip.on {
		color: var(--accent);
		border-color: var(--border-accent);
		background: var(--accent-faint);
	}
	.link {
		grid-column: 2;
		justify-self: start;
		padding: 0;
		border: 0;
		background: none;
		color: var(--fg-dim);
		font-size: 0.76rem;
		text-decoration: underline;
	}
	section {
		margin-top: 26px;
	}
	h2 {
		display: flex;
		align-items: baseline;
		gap: 8px;
		margin: 0 0 12px;
		font-family: var(--mono);
		font-size: 0.7rem;
		font-weight: 600;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-muted);
	}
	h2 span {
		font-family: inherit;
		letter-spacing: normal;
		text-transform: none;
		font-weight: 400;
		color: var(--fg-dim);
	}
	.cards {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 14px;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 0 0 12px;
		border: 1px solid var(--border);
		border-radius: var(--radius-surface);
		background: var(--surface-raised);
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
		overflow: hidden;
	}
	.card:hover {
		border-color: color-mix(in srgb, var(--tone) 50%, transparent);
	}
	.art {
		display: block;
		margin-bottom: 6px;
	}
	.name,
	.kicker,
	.meta {
		padding: 0 12px;
	}
	.name {
		font-weight: 600;
	}
	.kicker,
	.meta {
		font-size: 0.76rem;
		color: var(--fg-dim);
	}
	.tracks {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 14px;
	}
	.track {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 0 0 14px;
		border: 1px solid var(--border);
		border-radius: var(--radius-surface);
		background: var(--surface-raised);
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
		overflow: hidden;
	}
	.track:hover:not(:disabled) {
		border-color: var(--border-accent);
	}
	.track:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.mosaic {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 2px;
		margin-bottom: 6px;
		background: var(--border);
	}
	.t-name,
	.t-play,
	.t-text,
	.t-meta {
		padding: 0 14px;
	}
	.t-name {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 1.05rem;
		font-weight: 650;
	}
	.t-play {
		font-size: 0.84rem;
		color: var(--fg-muted);
	}
	.t-text,
	.t-meta {
		font-size: 0.76rem;
		color: var(--fg-dim);
	}
	.t-head {
		display: flex;
		align-items: baseline;
		gap: 12px;
		margin-bottom: 12px;
	}
	.t-head h2 {
		margin: 0;
	}
	@container library (max-width: 900px) {
		.tracks {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.empty {
		color: var(--fg-dim);
	}
	@container library (max-width: 1100px) {
		.cards {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	@container library (max-width: 760px) {
		.cards {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
