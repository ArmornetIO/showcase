<script lang="ts">
	// A career, top to bottom: the player at the piece of the board it works
	// at, with its level and its pay (Chips every Release Day, as coins); the
	// name; what it's promoted from and the Experience it needs; its ability;
	// what it's strong at; and where it leads. Each level has its own colour,
	// so the ladder reads at a glance.
	import { Icon, Scene, type IconName } from 'showcase';
	import { careerScene } from './cards.js';
	import Chip from './Chip.svelte';
	import { CAREERS, ENTRY_LEVEL, MINI_GAMES, SALARY, SIDE, levelOf, promotedFrom, promotesTo, xpNeeded, type CareerId, type MiniGameId, type Pay } from './game.js';
	import type { FigureLook } from '../insider/figures.js';

	interface Props {
		id: CareerId;
		look: FigureLook;
		/** At a Promotion Review: the career it would replace, for the raise. */
		from?: CareerId | null;
		/** The player's Experience and certification, for the progress bar. */
		xp?: number;
		certified?: boolean;
		onpick?: () => void;
	}
	let { id, look, from = null, xp = 0, certified = false, onpick }: Props = $props();

	/** Each level's colour: blue at level 1 up through red at 5. */
	const TIER: Record<Pay, string> = {
		Low: '#60a5fa',
		Mid: '#4ade80',
		'Mid-high': '#a78bfa',
		High: '#F5C451',
		Highest: '#f87171'
	};
	/** Each challenge a career is strong at, as a tile. */
	const GAME_ICON: Record<MiniGameId, IconName> = {
		'should-install': 'download',
		'ai-should-install': 'cpu',
		'extension-check': 'layout-grid',
		'phish-or-legit': 'send',
		'pipeline-plumber': 'git-merge',
		'dependency-tower': 'layers',
		'risk-register': 'clipboard-list',
		'vendor-check': 'clipboard-check',
		'contract-clause': 'file-text',
		'vendor-down': 'activity',
		'ai-vendor-check': 'radar',
		'commit-check': 'git-branch',
		'least-privilege': 'lock'
	};

	const c = $derived(CAREERS[id]);
	const side = $derived(SIDE[c.side]);
	const pay = $derived(SALARY[c.pay]);
	const tone = $derived(TIER[c.pay]);

	const was = $derived(from ? CAREERS[from] : null);
	const raise = $derived(was ? pay - SALARY[was.pay] : 0);
	const switching = $derived(!!was && was.side !== c.side);
	const level = $derived(levelOf(id));
	const entry = $derived(level <= ENTRY_LEVEL);
	/** Experience it needs, and how close the player is. */
	const need = $derived(xpNeeded(id, certified));
	const met = $derived(xp >= need);
	const progress = $derived(need === 0 ? 1 : Math.min(1, xp / need));
	const names = (ids: CareerId[]) => ids.map((k) => CAREERS[k].name).join(' or ');
	/** Where it's reached from: a starting track, or the level below on its side. */
	const from_ = $derived(promotedFrom(id));
	// At a Promotion Review it says how you'd get there from where you are.
	const prereq = $derived(
		was && from
			? switching
				? `Switch from ${was.name}, at the same level`
				: `Up one level from ${was.name}`
			: entry
				? from_.length
					? `A starting career, or up from ${names(from_)}`
					: 'A starting career'
				: from_.length
					? `Up one level from ${names(from_)}`
					: 'Reached by switching sides'
	);
	const next = $derived(promotesTo(id));

	const name = (g: MiniGameId) => MINI_GAMES[g].name.replace(' · AI', ' (AI)');
</script>

<button type="button" class="career" style="--t:{tone}" onclick={onpick} disabled={!onpick}>
	<span class="portrait">
		<Scene scene={careerScene(id, look)} fit="slice" zoom={1.1} offset={{ y: 0.05 }} label={c.name} />
		<span class="level">Level {level}</span>
		{#if was}
			<span class="raise" class:switch={switching}>{switching ? 'Switch sides' : raise > 0 ? `+${raise} raise` : 'Same pay'}</span>
		{/if}
	</span>

	<span class="pay" aria-label="Earns {pay} Chips every Release Day">
		<span class="stack" aria-hidden="true">
			{#each Array.from({ length: pay }) as _, k (k)}<span style="--k:{k}"><Chip size={26} /></span>{/each}
		</span>
		<span class="words"><b>+{pay} Chips</b><small>on every Release Day</small></span>
	</span>

	<span class="title">
		<b class="name">{c.name}</b>
		<span class="side" style="--s:{side.tone}">{side.label} · {side.who}{c.adjacent ? ' · cyber-adjacent' : ''}</span>
	</span>
	<span class="req">
		<span class="from">{prereq}</span>
		<span class="need" class:none={!need}>
			<span>{need ? `Needs ${need} Experience${certified && xpNeeded(id) > need ? ' (certified)' : ''}` : 'No Experience needed'}</span>
			{#if need}<span class="count">{met ? 'Met' : `${xp}/${need}`}</span>{/if}
		</span>
		<span class="bar" aria-hidden="true"><i style="transform:scaleX({progress})"></i></span>
	</span>
	<span class="ability"><em>Ability</em>{c.ability}</span>

	<span class="unlocks">
		<span class="head">✦ Strong at ✦</span>
		<span class="tiles">
			{#each c.strongest as g (g)}
				<span class="tile" title={MINI_GAMES[g].name}>
					<i><Icon name={GAME_ICON[g]} size={18} strokeWidth={2} /></i>
					<small>{name(g)}</small>
				</span>
			{/each}
		</span>
		<span class="next">
			<Icon name={next.length ? 'arrow-up' : 'star'} size={12} strokeWidth={2.4} />
			{next.length ? `Next: ${names(next)} (Level ${level + 1})` : level === 5 ? 'The top of the ladder' : `Top of the ${side.label} side: switch sides to go further`}
		</span>
	</span>
</button>

<style>
	/* Every card's sections share rows with its neighbours' (subgrid), so the
	   names, requirements and abilities line up across a row of cards. */
	.career {
		display: grid;
		grid-template-rows: subgrid;
		grid-row: span 6;
		row-gap: 0;
		width: 100%;
		height: 100%;
		padding: 0;
		overflow: hidden;
		border-radius: 14px;
		border: 1.5px solid color-mix(in srgb, var(--t) 55%, transparent);
		background: linear-gradient(180deg, color-mix(in srgb, var(--t) 12%, transparent), transparent 40%), #0b0f16;
		color: #e6eef1;
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			transform 140ms,
			box-shadow 140ms;
	}
	.career:hover:not(:disabled) {
		transform: translateY(-3px);
		box-shadow:
			0 0 0 1px var(--t),
			0 14px 30px rgba(0, 0, 0, 0.45);
	}
	.career:disabled {
		cursor: default;
	}

	.portrait {
		position: relative;
		height: 150px;
		flex-shrink: 0;
		overflow: hidden;
		background: radial-gradient(80% 70% at 50% 45%, color-mix(in srgb, var(--t) 30%, transparent), transparent 75%), #081018;
	}
	.portrait :global(svg) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.level {
		position: absolute;
		top: 10px;
		left: 10px;
		padding: 4px 10px;
		border-radius: 999px;
		background: var(--t);
		color: #06090d;
		font-family: var(--mono);
		font-size: 0.64rem;
		font-weight: 800;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
	}
	/* The pay, said plainly: a stack of chips, one per Chip earned, and the amount. */
	.pay {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 14px;
		background: rgba(245, 196, 81, 0.08);
		border-top: 1px solid rgba(245, 196, 81, 0.25);
		border-bottom: 1px solid rgba(245, 196, 81, 0.25);
	}
	.stack {
		display: flex;
		flex-shrink: 0;
	}
	.stack span {
		display: flex;
		margin-left: -12px;
	}
	.stack span:first-child {
		margin-left: 0;
	}
	.words {
		display: flex;
		flex-direction: column;
		gap: 1px;
		line-height: 1.1;
	}
	.words b {
		font-size: 1.05rem;
		font-weight: 900;
		color: #F5C451;
	}
	.words small {
		font-size: 0.72rem;
		color: #c9d4d9;
	}
	.raise {
		position: absolute;
		top: 10px;
		right: 10px;
		padding: 3px 9px;
		border-radius: 999px;
		background: #34d399;
		color: #06120d;
		font-size: 0.66rem;
		font-weight: 800;
	}
	.raise.switch {
		background: #F5C451;
		color: #1a1305;
	}

	.title {
		display: flex;
		flex-direction: column;
		gap: 5px;
		padding: 12px 14px 0;
	}
	.name {
		font-size: 1.02rem;
		font-weight: 800;
		line-height: 1.15;
		text-transform: uppercase;
		letter-spacing: 0.02em;
	}
	.side {
		font-family: var(--mono);
		font-size: 0.56rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--s);
	}
	.req {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 4px;
		margin: 10px 14px 0;
		padding: 8px 10px;
		border-radius: 9px;
		background: rgba(255, 255, 255, 0.03);
		border: 1px solid rgba(255, 255, 255, 0.07);
	}
	.from {
		font-size: 0.72rem;
		line-height: 1.35;
		color: #e6eef1;
	}
	.need {
		display: flex;
		justify-content: space-between;
		gap: 8px;
		font-family: var(--mono);
		font-size: 0.6rem;
		color: #b9c5cc;
	}
	.count {
		color: var(--t);
		font-weight: 700;
	}
	.bar {
		height: 6px;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.08);
		overflow: hidden;
	}
	.bar i {
		display: block;
		height: 100%;
		background: var(--t);
		transform-origin: left;
	}
	.ability {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 10px 14px 12px;
		font-size: 0.74rem;
		line-height: 1.4;
		color: #c9d4d9;
	}
	.ability em {
		align-self: flex-start;
		padding: 2px 8px;
		border-radius: 4px;
		background: color-mix(in srgb, var(--t) 22%, transparent);
		border: 1px solid color-mix(in srgb, var(--t) 50%, transparent);
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.54rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--t);
	}

	.unlocks {
		display: flex;
		flex-direction: column;
		justify-content: flex-start;
		gap: 8px;
		padding: 10px 14px 14px;
		border-top: 1px solid rgba(255, 255, 255, 0.07);
	}
	.head {
		text-align: center;
		font-family: var(--mono);
		font-size: 0.58rem;
		font-weight: 700;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--t);
	}
	.tiles {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 6px;
	}
	.tile {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		min-width: 0;
	}
	.tile i {
		display: grid;
		place-items: center;
		width: 100%;
		max-width: 42px;
		aspect-ratio: 1;
		border-radius: 9px;
		border: 2px solid var(--t);
		background: color-mix(in srgb, var(--t) 14%, #070b10);
		color: var(--t);
	}
	.tile small {
		font-size: 0.54rem;
		line-height: 1.2;
		text-align: center;
		color: #b9c5cc;
	}
	.next {
		margin-top: auto;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 5px;
		padding: 5px 8px;
		border-radius: 8px;
		border: 1px dashed color-mix(in srgb, var(--t) 50%, transparent);
		font-size: 0.66rem;
		color: #e6eef1;
		text-align: center;
	}
</style>
