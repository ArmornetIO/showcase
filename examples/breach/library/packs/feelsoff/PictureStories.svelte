<script lang="ts">
	// The K-2 edition: picture stories, read aloud. Three pictures, one feels
	// off; find it, then keep playing or tell a grown-up, and telling is always
	// right. Levels follow the shared Ladder rule and every change is said out
	// loud. The hint starts off here, unlike the Ladder's support, and the notes
	// name harder or easier stories, so both stay this game's own. Nothing is
	// saved.
	import { Icon, type IconName } from 'showcase';
	import GameFrame from '../../games/GameFrame.svelte';
	import Debrief from '../../games/Debrief.svelte';
	import { FEELS_OFF, type Story } from './feelsoff.gen.js';
	import { Voice } from '../../games/voice.svelte.js';
	import type { Ladder } from '../../games/ladder.svelte.js';

	let { ladder, kicker }: { ladder: Ladder; kicker: string } = $props();

	const STORIES = FEELS_OFF['K-2'];
	const STORY_DEBRIEF = FEELS_OFF.storyDebrief;

	let showHint = $state(false);

	// Four stories, two calls each: find the clue, then keep playing or tell.
	// Levels follow the shared Ladder rule and every change is said out loud.
	// The hint starts off here, unlike the Ladder's support, and the notes name
	// harder or easier stories, so both stay this game's own. Nothing is saved.
	const STORY_ROUNDS = 4;
	const TELL_HINT = 'Does something feel wrong? Who can help?';
	interface Note {
		icon: IconName;
		text: string;
	}
	const voice = new Voice();
	$effect(() => () => voice.stop());
	// A browser only speaks after a tap, so the picture stories open on Start.
	let started = $state(false);
	let support = $state(false);
	let used = $state<string[]>([]);
	let story = $state<Story>(STORIES[0]);
	let step = $state<'find' | 'tell'>('find');
	let tapped = $state<number | null>(null);
	let told = $state<boolean | null>(null);
	let played = $state(0);
	let notes = $state<Note[]>([]);
	const stars = $derived(ladder.score);
	const storyDone = $derived(played >= STORY_ROUNDS);
	const found = $derived(tapped !== null && tapped === story.clue);

	function pickStory(): Story {
		const fresh = STORIES.filter((s) => !used.includes(s.id));
		const near = (d: number) => fresh.filter((s) => Math.abs(s.level - ladder.level) === d);
		return near(0)[0] ?? near(1)[0] ?? STORIES[0];
	}
	function readStory() {
		const pics = story.panels.map((p) => p.text).join(' ');
		voice.say(
			`${story.title}. ${pics} Which picture feels off? Tap it.${showHint ? ` Hint: ${story.hint}` : ''}`
		);
	}
	function readTell() {
		voice.say(
			`What do you do? Keep playing, or stop and tell a grown-up?${showHint ? ` Hint: ${TELL_HINT}` : ''}`
		);
	}
	function startStories() {
		started = true;
		ladder.reset();
		support = false;
		used = [];
		played = 0;
		nextStory();
	}
	function nextStory() {
		story = pickStory();
		used = [...used, story.id];
		step = 'find';
		tapped = null;
		told = null;
		showHint = false;
		notes = [];
		readStory();
	}
	function adapt(ok: boolean) {
		const moved = ladder.answer(`${story.id}-${step}`, ok, showHint).map((n) => n.icon);
		const said: Note[] = [];
		if (ok) {
			if (support) {
				support = false;
				said.push({ icon: 'hand', text: 'Got it, so the hints step back.' });
			}
			if (moved.includes('arrow-up')) said.push({ icon: 'arrow-up', text: 'Two right in a row: harder stories next.' });
		} else {
			support = true;
			said.push({ icon: 'hand', text: 'A hint is ready if you want one.' });
			if (moved.includes('arrow-down')) said.push({ icon: 'arrow-down', text: 'Two misses: back to easier stories.' });
		}
		notes = said;
	}
	const findText = () =>
		found ? story.finding : `That part is OK. This is the clue: ${story.finding}`;
	const tellText = () => (told ? story.why : `Telling a grown-up is always OK. ${story.why}`);
	function tap(i: number) {
		if (step !== 'find' || tapped !== null) return;
		tapped = i;
		adapt(i === story.clue);
		voice.say(`${found ? 'Right!' : 'Not quite.'} ${findText()} ${notes.map((n) => n.text).join(' ')}`);
	}
	function toTell() {
		step = 'tell';
		showHint = false;
		notes = [];
		readTell();
	}
	function tell(yes: boolean) {
		if (step !== 'tell' || told !== null) return;
		told = yes;
		adapt(yes);
		voice.say(`${yes ? 'Right!' : 'Not quite.'} ${tellText()} ${notes.map((n) => n.text).join(' ')}`);
	}
	function afterTell() {
		played += 1;
		if (played < STORY_ROUNDS) return nextStory();
		voice.say(stars >= 7 ? 'Great detective work!' : 'Nice work! When something feels off, tell a grown-up.');
	}
	function openStoryHint() {
		showHint = true;
		voice.say(`Hint: ${step === 'find' ? story.hint : TELL_HINT}`);
	}
	const storyVerdict = $derived.by(() => {
		if (!started || storyDone) return null;
		if (step === 'find' && tapped !== null)
			return {
				ok: found,
				title: found ? 'Right. That’s the clue.' : 'Not quite.',
				text: findText(),
				notes,
				next: 'What do you do?',
				onnext: toTell
			};
		if (step === 'tell' && told !== null)
			return {
				ok: told,
				title: told ? 'Right. Telling a grown-up is always right.' : 'Not quite.',
				text: tellText(),
				notes,
				next: played + 1 >= STORY_ROUNDS ? 'See how you did' : 'Next story',
				onnext: afterTell
			};
		return null;
	});
	const panelState = (i: number) =>
		tapped === null ? '' : i === story.clue ? 'right' : tapped === i ? 'wrong' : 'off';
</script>

{#snippet storyHint()}
	{#if support && (step === 'find' ? tapped === null : told === null)}
		{#if showHint}
			<p class="hint"><Icon name="hand" size={16} />{step === 'find' ? story.hint : TELL_HINT}</p>
		{:else}
			<button class="tool hint-open" onclick={openStoryHint}><Icon name="hand" size={15} />Show a hint</button>
		{/if}
	{/if}
{/snippet}

<GameFrame
	title="“Something feels off”"
	{kicker}
	prompt={!started || storyDone
		? undefined
		: step === 'find' && tapped === null
			? 'One picture feels off. Tap it.'
			: step === 'tell' && told === null
				? 'Keep playing, or stop and tell a grown-up?'
				: undefined}
	stats={[
		{ label: 'Story', value: `${Math.min(played + (started && !storyDone ? 1 : 0), STORY_ROUNDS)}/${STORY_ROUNDS}` },
		{ label: 'Stars', value: `${stars}` }
	]}
	progress={ladder.rounds / (STORY_ROUNDS * 2)}
	onrestart={started ? startStories : undefined}
	verdict={storyVerdict}
>
	{#if storyDone}
		<Debrief
			headline={stars >= 7 ? 'Great detective work!' : 'Nice work!'}
			score="{stars} of {STORY_ROUNDS * 2} stars · finished at level {ladder.level}"
			realLife={STORY_DEBRIEF.realLife}
			action={STORY_DEBRIEF.action}
			onreplay={startStories}
		>
			<div>
				<div class="trail" aria-label="Your stars">
					{#each ladder.history as h, i (i)}
						<span class:got={h.right}><Icon name={h.right ? 'star' : 'circle'} size={18} /></span>
					{/each}
				</div>
				<p class="fine">Demo rules. Nothing a child does at this level is saved.</p>
			</div>
		</Debrief>
	{:else if !started}
		<div class="case">
			<h3>Picture stories</h3>
			<p class="big-p">Look at three pictures. One of them feels off. Find it, then choose what to do.</p>
		</div>
		<div class="legend">
			<span><Icon name="search" size={18} /> Find the clue</span>
			<span><Icon name="hand" size={18} /> Tell a grown-up</span>
		</div>
		<button class="big go" onclick={startStories}><Icon name="play" size={22} />Start</button>
	{:else}
		<div class="case"><h3>{story.title}</h3></div>
		<div class="board pics">
			{#each story.panels as p, i (p.text)}
				{@const v = panelState(i)}
				<button
					class="clue pic {v}"
					onclick={() => tap(i)}
					disabled={step !== 'find' || tapped !== null}
				>
					<span class="art" style="--pic: {p.tone}" aria-hidden="true">{p.emoji}</span>
					<span class="cap">
						{#if v === 'right'}<Icon name="check-circle" size={16} />{:else if v === 'wrong'}<Icon
								name="x-circle"
								size={16}
							/>{/if}
						{p.text}
					</span>
				</button>
			{/each}
		</div>
		{#if step === 'find'}{@render storyHint()}{/if}
		{#if step === 'tell'}
			<p class="finding big-find"><Icon name="search" size={14} />{story.finding}</p>
			{@render storyHint()}
			<div class="choices">
				<button class="big keep" onclick={() => tell(false)} disabled={told !== null}>
					<Icon name="play" size={26} /><span>Keep playing</span>
				</button>
				<button class="big ask" onclick={() => tell(true)} disabled={told !== null}>
					<Icon name="hand" size={26} /><span>Stop and tell a grown-up</span>
				</button>
			</div>
		{/if}
		<div class="tools">
			<button class="tool" onclick={() => (step === 'find' ? readStory() : readTell())}
				><Icon name="radio" size={15} />Hear it again</button
			>
			<button class="tool" onclick={() => voice.toggle()} aria-pressed={voice.on}
				><Icon name={voice.on ? 'check' : 'x'} size={15} />Read aloud {voice.on ? 'on' : 'off'}</button
			>
		</div>
	{/if}
</GameFrame>

<style>
	.case h3 {
		margin: 0;
		font-size: 1.15rem;
	}
	.case p {
		margin: 6px 0 0;
		max-width: 70ch;
		font-size: 0.9rem;
		line-height: 1.5;
		color: var(--fg-muted);
	}
	.board {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
		margin-top: 16px;
	}
	.clue {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 12px;
		border-radius: var(--radius-surface);
		border: 1px dashed var(--border-strong);
		background: var(--surface-raised);
		color: var(--fg);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.clue:hover:not(:disabled) {
		border-color: var(--accent);
	}
	.clue:disabled {
		cursor: default;
	}
	.finding {
		display: flex;
		gap: 6px;
		align-items: flex-start;
		font-size: 0.82rem;
		font-weight: 600;
		color: var(--accent);
	}
	.finding :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
	}
	.hint {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0 0 12px;
		padding: 8px 14px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-violet, var(--palette-purple)) 16%, transparent);
		font-weight: 600;
	}
	.hint-open {
		margin-bottom: 12px;
	}
	.board.pics + .hint,
	.board.pics + .hint-open,
	.big-find + .hint,
	.big-find + .hint-open {
		margin: 14px 0 0;
	}
	.tool {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 14px;
		border-radius: 999px;
		border: 1px solid var(--border);
		background: transparent;
		color: var(--fg-muted);
		font: inherit;
		font-size: 0.82rem;
		cursor: pointer;
	}
	.tools {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 14px;
	}
	/* Picture stories (K-2): the same clue cards, as big picture panels. */
	.big-p {
		font-size: 1.1rem !important;
	}
	.board.pics {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.clue.pic {
		align-items: stretch;
		border-style: solid;
	}
	.art {
		display: grid;
		place-items: center;
		aspect-ratio: 4 / 3;
		border-radius: 10px;
		background: var(--pic);
		font-size: 4rem;
		line-height: 1;
	}
	.cap {
		display: flex;
		gap: 6px;
		align-items: flex-start;
		font-size: 1.05rem;
		font-weight: 600;
		line-height: 1.35;
	}
	.cap :global(svg) {
		flex-shrink: 0;
		margin-top: 3px;
	}
	.big-find {
		margin: 14px 0 0;
		font-size: 1rem;
	}
	.legend {
		display: flex;
		gap: 18px;
		margin-top: 14px;
		color: var(--fg-muted);
	}
	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.choices {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 14px;
		margin-top: 14px;
	}
	.big {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 6px;
		min-height: 88px;
		padding: 12px;
		border-radius: 22px;
		border: 2px solid var(--border-strong);
		background: var(--surface-raised);
		color: var(--fg);
		font: inherit;
		font-size: 1.05rem;
		font-weight: 800;
		cursor: pointer;
	}
	.big:disabled {
		opacity: 0.55;
		cursor: default;
	}
	.big.keep {
		border-color: color-mix(in srgb, var(--palette-teal, color-mix(in srgb, var(--palette-teal) 85%, black)) 70%, transparent);
	}
	.big.keep :global(svg) {
		color: var(--palette-teal, color-mix(in srgb, var(--palette-teal) 85%, black));
	}
	.big.ask {
		border-color: color-mix(in srgb, var(--palette-violet, var(--palette-purple)) 70%, transparent);
	}
	.big.ask :global(svg) {
		color: var(--palette-violet, var(--palette-purple));
	}
	.big.go {
		flex-direction: row;
		min-height: 60px;
		margin-top: 18px;
		padding: 0 40px;
		border-color: var(--tone, var(--accent));
		background: var(--tone, var(--accent));
		color: var(--text-onaccent);
	}
	.trail {
		display: flex;
		gap: 6px;
		color: var(--fg-dim);
	}
	.trail .got {
		color: var(--palette-yellow);
	}
	.fine {
		margin: 8px 0 0;
		font-size: 0.78rem;
		color: var(--fg-dim);
	}
	@container player (max-width: 520px) {
		.board {
				grid-template-columns: 1fr;
		}
	}
</style>
