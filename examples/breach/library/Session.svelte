<script lang="ts" generics="T extends InspectItem">
	// The Library's host: runs one play of a pack, stage by stage. Each stage
	// is a mechanic's round in the game frame, its loop picking items by
	// level, judging each answer against the content, saying what the Ladder
	// changed; after the last stage, the debrief. The pack supplies its play
	// (the YAML), the behaviour that can't be data, and the surfaces its
	// rounds are drawn on.
	import { untrack, type Snippet } from 'svelte';
	import { Button, Icon } from 'showcase';
	import Hint from '../minigames/parts/Hint.svelte';
	import LevelPath from '../minigames/parts/LevelPath.svelte';
	import type { SpotView } from '../minigames/parts/Spot.svelte';
	import CaseRound from '../minigames/case/CaseRound.svelte';
	import InspectRound from '../minigames/inspect/InspectRound.svelte';
	import RankRound from '../minigames/rank/RankRound.svelte';
	import SettingsRound, { type SettingsView } from '../minigames/settings/SettingsRound.svelte';
	import Steps from '../minigames/steps/Steps.svelte';
	import type { InspectItem, InspectStage, Meta, Play, Stage, Step, StepsStage } from '../minigames/rounds.gen.js';
	import GameFrame from './games/GameFrame.svelte';
	import Debrief from './games/Debrief.svelte';
	import type { Ladder } from './games/ladder.svelte.js';
	import { Voice } from './games/voice.svelte.js';
	import { CaseLoop, type CaseRules } from './session/case.svelte.js';
	import { InspectLoop, type InspectRules, type Tally } from './session/inspect.svelte.js';
	import { RankLoop, type RankRules } from './session/rank.svelte.js';
	import { SettingsLoop, type SettingsRules } from './session/settings.svelte.js';
	import { StepsLoop, type StepsRules } from './session/steps.svelte.js';
	import { ItemLoop, type ItemRules } from './session/item.svelte.js';
	import { MECHANICS } from './session/mechanics.js';
	import type { Loop } from './session/frame.js';
	import { tier } from './session/words.js';
	import Start from './session/Start.svelte';
	import VoiceTools from './session/VoiceTools.svelte';

	/** The debrief's behaviour past its words. */
	interface DebriefRules {
		/** The score the headline's tiers are read against; the Ladder's by default. */
		score?: () => number;
		/** The headline, when tiers can't say it. */
		headline?: () => string;
		/** The score line, when the pack counts more than right calls; tally is
		 *  what the inspect stage counted of the flags. */
		line?: (tally: Tally) => string;
		/** The small print under the path, when it depends on the play. */
		fine?: () => string;
		/** Rounds the path marks with a tick. */
		marked?: (item: string) => boolean;
	}

	let {
		ladder,
		play,
		inspect,
		steps,
		settings,
		cases,
		rank,
		items,
		debrief = {},
		onstart,
		surface,
		waiting,
		tools,
		answered,
		beside,
		brief,
		device,
		recap,
		board,
		screen,
		summary
	}: {
		ladder: Ladder;
		play: Play;
		inspect?: InspectRules<T>;
		steps?: StepsRules;
		settings?: SettingsRules;
		cases?: CaseRules;
		rank?: RankRules;
		/** Order, match, trace and editor stages: what the pack hears and adds. */
		items?: ItemRules & {
			/** Extra props for the round of a stage (a commit label, a preview). */
			props?: (stage: Stage, item: Meta) => Record<string, unknown>;
		};
		debrief?: DebriefRules;
		/** Puts the pack's own state back, on a new play. */
		onstart?: () => void;
		/** Inspect: draws the item (see InspectRound). */
		surface?: Snippet<
			[{ item: T; spot: (part: string) => SpotView; toggle: (part: string) => void; call: string | null; decide: (call: string) => void }]
		>;
		/** Inspect: the device before the first item, while a read-aloud stage waits for Start. */
		waiting?: Snippet;
		tools?: Snippet<[{ item: T; call: string | null }]>;
		answered?: Snippet<[{ item: T; call: string; flagged: string[] }]>;
		/** Steps: what the step is done on. */
		beside?: Snippet<[{ step: Step; index: number }]>;
		/** Settings: the brief and the device of the step up. */
		brief?: Snippet<[SettingsView]>;
		device?: Snippet<[SettingsView]>;
		/** Settings: read after the last step. */
		recap?: Snippet;
		/** Rank: the board for the stage up. */
		board?: Snippet<[number]>;
		/** A stage the pack draws itself; `next` passes it. */
		screen?: Snippet<[{ id: string; next: () => void; restart: () => void }]>;
		/** Inside the debrief, in place of the path. */
		summary?: Snippet;
	} = $props();

	// The play's shape is fixed for one mount: the Library remounts on a change.
	const p = untrack(() => play);
	const voice = new Voice();
	$effect(() => () => voice.stop());

	let at = $state(0);
	let finished = $state(false);

	// Each kind's loop, given its stage and whether another follows. A kind
	// whose pack supplies no rules for it has no loop; a mechanic in
	// MECHANICS needs none.
	const make: Partial<Record<Stage['kind'], (s: Stage, more: boolean) => Loop | null>> = {
		inspect: (s, more) => (inspect ? new InspectLoop(s as InspectStage, inspect, ladder, voice, more, end) : null),
		steps: (s, more) => new StepsLoop(s as StepsStage, { restart, ...steps }, more, end, ladder, voice),
		settings: (s, more) => (settings ? new SettingsLoop(s as never, settings, ladder, !!recap, more, end) : null),
		case: (s) => (cases ? new CaseLoop(s as never, cases, ladder, end) : null),
		rank: (s, more) => (rank ? new RankLoop(s as never, rank, more, end) : null)
	};
	const loops: (Loop | null)[] = untrack(() =>
		p.stages.map((s, i) => {
			const more = i + 1 < p.stages.length;
			const m = MECHANICS[s.kind];
			if (m) return new ItemLoop(s, m, ladder, items ?? {}, more, end);
			return make[s.kind]?.(s, more) ?? null;
		})
	);
	const first = loops[0]!;
	const stage = $derived(p.stages[at]);
	const loop = $derived(loops[at]);

	function end() {
		if (at + 1 < p.stages.length) {
			at += 1;
			loops[at]?.start();
		} else finished = true;
	}

	function restart() {
		at = 0;
		finished = false;
		// A case and a rank pack set the level they open at themselves.
		if (!(first instanceof CaseLoop || first instanceof RankLoop)) ladder.reset();
		onstart?.();
		first.start();
	}

	function replay() {
		if (first instanceof CaseLoop) {
			at = 0;
			finished = false;
			first.replay();
		} else restart();
	}

	// A read-aloud first stage waits for its Start screen.
	const waits = (l: Loop) => (l instanceof InspectLoop || l instanceof StepsLoop) && !l.started;
	const started = $derived(!waits(first));
	if (!waits(first)) untrack(restart);

	const scored = (s: InspectStage) => s.rounds;
	const headline = () =>
		debrief.headline?.() ??
		(first instanceof CaseLoop ? first.headline(p.debrief.headline) : tier(p.debrief.headline, debrief.score?.() ?? ladder.score));
	const scoreLine = () =>
		debrief.line?.(first instanceof InspectLoop ? first.tally : { found: 0, reds: 0, falseFlags: 0 }) ??
		(first instanceof CaseLoop
			? first.scoreLine
			: `${ladder.score} of ${p.stages[0].kind === 'inspect' ? scored(p.stages[0]) : ladder.rounds} ${p.debrief.score ?? 'right'} · finished at level ${ladder.level}`);
</script>

{#if stage.kind === 'screen' && !finished}
	{@render screen?.({ id: stage.id ?? '', next: end, restart })}
{:else}
	{@const frame = finished ? first.frame : loop!.frame}
	<GameFrame
		title={frame.title}
		kicker={frame.kicker}
		prompt={finished ? undefined : frame.prompt}
		stats={frame.stats}
		progress={finished ? 1 : frame.progress}
		onrestart={started ? restart : undefined}
		verdict={finished ? null : frame.verdict}
	>
		{#if finished}
			{@const kase = first instanceof CaseLoop ? first.item : null}
			<Debrief
				headline={headline()}
				score={scoreLine()}
				realLife={kase?.realLife ?? p.debrief.realLife ?? ''}
				action={kase?.action ?? p.debrief.action ?? ''}
				onreplay={replay}
			>
				{#if kase}
					<div>
						<span class="label">One habit that would have stopped it</span>
						<p class="habit">{kase.habit}</p>
					</div>
				{:else if summary}
					{@render summary()}
				{:else if first instanceof InspectLoop}
					<LevelPath history={ladder.history} note={debrief.fine?.() ?? p.debrief.fine} marked={debrief.marked} />
				{/if}
			</Debrief>
		{:else if loop instanceof InspectLoop && surface}
			{@const l = loop as InspectLoop<T>}
			{@const s = stage as InspectStage}
			{#if !l.started}
				<Start intro={s.voice?.intro ?? ''} legend={s.legend ? (s.calls ?? []) : []} onstart={() => l.start()} {waiting} />
			{:else}
				{#key l.dealt}
					<InspectRound
						item={l.cur}
						verdict={l.verdict}
						oncommit={(a) => l.commit(a)}
						calls={l.calls}
						parts={l.parts}
						flags={!!s.flags}
						list={!!s.list}
						big={!!s.voice}
						task={l.task}
						ready={l.ready}
						notReady={s.notReady}
						noFlags={s.noFlags}
						said={s.voice?.after}
						good={inspect?.good ? (part) => inspect!.good!(l.cur, part) : undefined}
						onlook={() => l.read()}
						{surface}
						{tools}
						{answered}
					>
						{#snippet aside()}
							{#if l.support && l.cur.hint}
								{#if s.hint?.auto}
									<Hint text={l.cur.hint} open />
								{:else if s.voice}
									{#if l.showHint}<Hint text={l.cur.hint} open />{:else}<VoiceTools hint onhint={() => l.openHint()} />{/if}
								{:else}
									<Hint text={l.cur.hint} bind:open={l.showHint} />
								{/if}
							{/if}
						{/snippet}
						{#snippet foot()}
							{#if s.voice}<VoiceTools {voice} onread={() => l.read()} />{/if}
						{/snippet}
					</InspectRound>
				{/key}
			{/if}
		{:else if loop instanceof StepsLoop && !loop.started}
			<Start intro={(stage as StepsStage).voice?.intro ?? ''} legend={[]} onstart={() => (loop as StepsLoop).begin()} {waiting} />
		{:else if loop instanceof StepsLoop}
			{@const l = loop}
			{@const s = stage as StepsStage}
			{#key l.dealt}
				<Steps
					item={l.step}
					verdict={l.verdict}
					oncommit={(picks) => l.commit(picks)}
					label={l.label}
					intro={l.at === 0 ? s.intro : undefined}
					pick={s.pick}
				>
					{#snippet aside()}
						{#if l.step.hint && (!l.leveled || ladder.support)}<Hint text={l.step.hint} bind:open={l.showHint} />{/if}
					{/snippet}
					{#snippet device()}{@render beside?.({ step: l.step, index: l.at })}{/snippet}
				</Steps>
				{#if s.voice}<VoiceTools {voice} onread={() => l.read()} />{/if}
			{/key}
		{:else if loop instanceof SettingsLoop && brief}
			{@const l = loop}
			{#if l.recap}
				<div class="recap">
					{@render recap?.()}
					<div><Button variant="primary" onclick={end}>{l.onward}<Icon name="arrow-right" size={14} /></Button></div>
				</div>
			{:else if l.cur}
				<SettingsRound
					item={l.cur}
					verdict={l.call}
					oncommit={() => l.commit()}
					onalt={() => l.alt()}
					width={settings?.width}
					{brief}
					{device}
				>
					{#snippet aside()}
						{#if l.hint}<Hint text={l.hint} bind:open={l.showHint} />{/if}
					{/snippet}
				</SettingsRound>
			{/if}
		{:else if loop instanceof CaseLoop}
			{@const l = loop}
			{#key l.dealt}
			<CaseRound
				item={l.item}
				verdict={l.verdict}
				oncommit={(i) => l.commit(i)}
				question={l.question}
				bind:opened={l.opened}
				onsolve={() => l.solve()}
				big={cases?.big}
			>
				{#snippet aside()}
					{#if l.q?.hint}<Hint text={l.q.hint} bind:open={l.showHint} />{/if}
				{/snippet}
			</CaseRound>
			{/key}
		{:else if loop instanceof ItemLoop}
			{@const l = loop}
			{@const Round = l.round}
			{#key l.dealt}
				<div class="item">
					{#if l.cur.set && stage.kind !== 'editor'}<p class="set">{l.cur.set}</p>{/if}
					<Round item={l.cur} verdict={l.verdict} oncommit={(a: unknown) => l.commit(a)} {...items?.props?.(stage, l.cur) ?? {}} />
				</div>
			{/key}
		{:else if loop instanceof RankLoop && board}
			{@const l = loop}
			{@const draw = board}
			<RankRound item={l.item} oncommit={() => l.commit()} note={rank?.note() ?? null} onhint={() => rank?.onhint()}>
				{#snippet board()}{@render draw(l.at)}{/snippet}
			</RankRound>
		{/if}
	</GameFrame>
{/if}

<style>
	.label {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.habit {
		margin: 6px 0 0;
		font-weight: 700;
	}
	.item {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.set {
		margin: 0;
		font-size: 0.95rem;
		line-height: 1.55;
	}
	.recap {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
</style>
