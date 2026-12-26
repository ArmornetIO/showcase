<script lang="ts" module>
	import type { Band } from './rules.js';

	/** What the window says about a title, playable or not. */
	export interface PlayerTitle {
		name: string;
		kicker: string;
		tone: string;
		track?: string;
		bands?: Band[];
		summary: string;
		practice: string;
		grades: string;
	}

	/** A change to the window's picks; a key left out keeps its value. */
	export interface PlayerPick {
		band?: Band | null;
		level?: number | null;
	}
</script>

<script lang="ts">
	// One game in a window over the page. The host owns where the picks live (the
	// URL on the Education page, state in the Breach mode), so this only draws
	// them and reports a change.
	import type { Snippet } from 'svelte';
	import { Icon, portal } from 'showcase';
	import { BANDS } from './rules.js';
	import { GAMES } from './games/games.js';
	import type { Attempt } from './games/ladder.svelte.js';
	import type { DemoId } from './titles.js';

	interface Props {
		title: PlayerTitle;
		/** Absent for a title that can't be played yet: `poster` draws it. */
		demo?: DemoId;
		/** What the game is handed. */
		band?: Band;
		level?: number;
		topic?: string;
		/** Which chips read as picked. */
		picked: { band: Band | null; level: number | null };
		/** The first "Start at" chip: the level the grade or difficulty gives. */
		startLabel: string;
		/** Changes whenever the game should start over. */
		playKey: string;
		aboutOpen?: boolean;
		onpick: (next: PlayerPick) => void;
		onclose: () => void;
		onanswer: (a: Attempt) => void;
		actions?: Snippet;
		poster?: Snippet;
		about?: Snippet;
	}

	let {
		title,
		demo,
		band,
		level,
		topic,
		picked,
		startLabel,
		playKey,
		aboutOpen = false,
		onpick,
		onclose,
		onanswer,
		actions,
		poster,
		about
	}: Props = $props();

	const LEVELS = [1, 2, 3] as const;
	const Game = $derived(demo ? GAMES[demo] : undefined);

	// Escape belongs to the dev cog first: while its inspector is armed, a note
	// is open or its console has focus, Escape unwinds that and leaves the game.
	function onkeydown(e: KeyboardEvent) {
		if (e.key !== 'Escape') return;
		const cog =
			document.body.style.cursor === 'crosshair' || document.querySelector('.devcog-console');
		if (cog || (e.target as Element | null)?.closest?.('[data-devcog]')) return;
		onclose();
	}
</script>

<svelte:window {onkeydown} />

<!-- On <body>: a host page may be a size container, which would pin a fixed
     window to the page instead of the screen. The hidden wrapper keeps Svelte's
     anchor in place (see portal). The window scrolls on its own, so it passes
     that on as a page scroll: the dev cog's nit markers re-measure on it.
     Dark whatever the host's theme: the games are drawn for the game stage. -->
<div hidden>
	<div
		class="window"
		data-theme="oled"
		role="dialog"
		aria-modal="true"
		aria-label={title.name}
		use:portal
		onscroll={() => window.dispatchEvent(new Event('scroll'))}
	>
		<button class="scrim" type="button" aria-label="Close" onclick={onclose}></button>
		<div class="frame" style:--tone={title.tone}>
			<header class="w-head">
				<span class="kicker"
					>{title.track && !title.kicker.startsWith(title.track) ? `${title.track} · ` : ''}{title.kicker}</span
				>
				{@render actions?.()}
				<button class="close" type="button" aria-label="Close" onclick={onclose}>
					<Icon name="x" size={18} />
				</button>
			</header>

			{#if demo}
				<div class="levels" role="group" aria-label="Grades and starting level">
					<span class="cite">Grades</span>
					<button
						class="lv"
						class:on={!picked.band}
						type="button"
						onclick={() => onpick({ band: null })}>Default</button
					>
					{#each BANDS as b (b.band)}
						{#if title.bands?.includes(b.band)}
							<button
								class="lv"
								class:on={picked.band === b.band}
								type="button"
								onclick={() => onpick({ band: b.band })}>{b.band.replace('-', '–')}</button
							>
						{/if}
					{/each}
					<span class="cite gap">Start at</span>
					<button
						class="lv"
						class:on={picked.level === null}
						type="button"
						onclick={() => onpick({ level: null })}>{startLabel}</button
					>
					{#each LEVELS as l (l)}
						<button
							class="lv"
							class:on={picked.level === l}
							type="button"
							onclick={() => onpick({ level: l })}>Level {l}</button
						>
					{/each}
				</div>
			{/if}

			<div class="player">
				<!-- Keyed on the picks, not the level they give: saved progress moves
				     after every answer, and a game reads its starting level once. -->
				{#key playKey}
					{#if Game}
						<Game game={demo} {band} {level} {topic} {onanswer} />
					{:else}
						{@render poster?.()}
					{/if}
				{/key}
				<span class="mark" aria-hidden="true"><Icon name="armornet" size={16} /></span>
			</div>

			<details class="about" open={aboutOpen || !demo}>
				<summary>About this game</summary>
				<dl>
					{#if demo}<dt>What it is</dt>
						<dd>{title.summary}</dd>{/if}
					<dt>What students practice</dt>
					<dd>{title.practice}</dd>
					<dt>Grades</dt>
					<dd>{title.grades}</dd>
					{@render about?.()}
				</dl>
			</details>
		</div>
	</div>
</div>

<style>
	.window {
		position: fixed;
		inset: 0;
		/* Over Breach's game layer (z-70) as well as a console page. */
		z-index: 100;
		display: grid;
		justify-items: center;
		align-items: start;
		overflow-y: auto;
		padding: 4vh 2rem;
		color: var(--fg);
	}
	.scrim {
		position: fixed;
		inset: 0;
		border: 0;
		background: color-mix(in srgb, var(--bg) 72%, transparent);
		backdrop-filter: blur(4px);
		cursor: default;
	}
	.frame {
		position: relative;
		width: min(1100px, 100%);
		padding: 18px 20px 22px;
		border: 1px solid color-mix(in srgb, var(--tone) 30%, transparent);
		background: var(--bg);
		box-shadow: 0 40px 120px -20px color-mix(in srgb, var(--bg) 80%, transparent);
		/* Right and wrong are fixed colours, so they never take on a title's
		   tone; glass is the faint fill the games' panels sit on. */
		--good: var(--palette-emerald);
		--bad: var(--palette-rose);
		--glass: color-mix(in srgb, var(--fg) 4%, transparent);
		/* The games read the theme's accent; here it is the title's own tone. */
		--accent: var(--tone);
		--accent-bright: color-mix(in srgb, var(--tone) 80%, var(--fg));
		--accent-faint: color-mix(in srgb, var(--tone) 10%, transparent);
		--accent-faint-strong: color-mix(in srgb, var(--tone) 18%, transparent);
		--border-accent: color-mix(in srgb, var(--tone) 45%, transparent);
	}
	.w-head {
		display: flex;
		align-items: center;
		gap: 1rem;
		margin-bottom: 10px;
	}
	.w-head .kicker {
		margin-right: auto;
	}
	.close {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 999px;
		border: 1px solid var(--border-strong);
		background: none;
		color: var(--fg-muted);
		cursor: pointer;
	}
	.close:hover {
		color: var(--fg);
		border-color: var(--tone);
	}
	.kicker {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-family: var(--mono);
		font-size: 0.68rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: var(--accent-bright);
	}
	.kicker::before {
		content: '';
		width: 14px;
		height: 1.5px;
		background: var(--tone);
	}
	.levels {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
		margin: 0 4px 14px;
	}
	.cite {
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.gap {
		margin-left: 0.8rem;
	}
	.lv {
		padding: 0.25rem 0.7rem;
		border: 1px solid var(--border-strong);
		border-radius: 999px;
		background: none;
		color: var(--fg-muted);
		font: inherit;
		font-size: 0.78rem;
		cursor: pointer;
	}
	.lv.on {
		border-color: var(--accent);
		background: var(--accent-faint-strong);
		color: var(--accent);
	}
	.player {
		container: player / inline-size;
		position: relative;
		min-height: 560px;
		padding: 26px 28px 34px;
		border-radius: 18px;
		background:
			radial-gradient(
				80% 60% at 90% -10%,
				color-mix(in srgb, var(--tone) 16%, transparent) 0%,
				transparent 60%
			),
			radial-gradient(
				60% 50% at -10% 110%,
				color-mix(in srgb, var(--tone) 9%, transparent) 0%,
				transparent 70%
			),
			var(--bg);
		box-shadow:
			0 0 0 1px var(--border),
			0 30px 80px -20px color-mix(in srgb, var(--bg) 65%, transparent),
			inset 0 1px 0 var(--glass);
	}
	.mark {
		position: absolute;
		right: 14px;
		bottom: 10px;
		color: var(--fg-dim);
		opacity: 0.5;
	}
	.about {
		margin: 14px 4px 0;
	}
	.about summary {
		cursor: pointer;
		width: fit-content;
		font-size: 0.86rem;
		font-weight: 600;
		color: var(--fg-muted);
	}
	.about summary:hover {
		color: var(--fg);
	}
	dl {
		display: grid;
		grid-template-columns: 11rem minmax(0, 1fr);
		gap: 10px 18px;
		margin: 14px 0 0;
		font-size: 0.88rem;
		line-height: 1.5;
	}
	dl :global(dt) {
		color: var(--fg-dim);
	}
	dl :global(dd) {
		margin: 0;
		max-width: 68ch;
	}
	@container player (max-width: 620px) {
		.player {
			padding: 18px 16px 30px;
		}
	}
</style>
