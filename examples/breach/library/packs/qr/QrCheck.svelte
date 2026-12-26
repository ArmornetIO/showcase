<script lang="ts">
	// QR Check: codes from around town, scanned with a pretend phone camera that
	// shows the address before anything opens, the way real cameras do. The
	// student scans, may look closer, and decides open or not; then the page the
	// code really leads to loads either way, so every call ends in its evidence.
	// A short second stage plays out a bad page that opened anyway. Levels follow
	// the shared Ladder rule, said aloud in the verdict bar. The play is the
	// Library host's; the codes and words are qr.yaml.
	import { untrack } from 'svelte';
	import { Button, Icon } from 'showcase';
	import { Ladder, type Attempt } from '../../games/ladder.svelte.js';
	import Session from '../../Session.svelte';
	import { playOf, stageOf } from '../../session/play.js';
	import QrPhone from './QrPhone.svelte';
	import { QR } from './qr.gen.js';

	const play = playOf(QR.plays);
	const ROUNDS = stageOf(play, 'inspect').rounds;
	const STEPS = stageOf(play, 'steps').steps;
	// Three bad codes at most in seven, so safe ones always outnumber them.
	const BAD = 3;
	const SCENES = QR.scenes;
	const METER = SCENES.find((s) => s.id === 'meter')!;

	let { level: startAt, onanswer }: { level?: number; onanswer?: (a: Attempt) => void } = $props();
	// Read once: a new starting level remounts the game.
	const ladder = untrack(() => new Ladder('qr', { start: startAt, onanswer }));

	let badSlots: number[] = [];
	let scanned = $state(false);
	let zoomed = $state(false);
	let looked = $state(0);
	let stepsRight = $state(0);

	function closer() {
		if (!zoomed) looked += 1;
		zoomed = !zoomed;
	}
</script>

<Session
	{ladder}
	{play}
	inspect={{
		items: SCENES,
		pick: (used, r) => {
			if (r === 0) {
				looked = 0;
				stepsRight = 0;
				badSlots = [0, 1, 2, 3, 4, 5, 6].sort(() => Math.random() - 0.5).slice(0, BAD);
			}
			const want = SCENES.filter((s) => (s.answer === 'skip') === badSlots.includes(r));
			return ladder.pick(want.some((s) => !used.includes(s.id)) ? want : SCENES, used);
		},
		onround: () => {
			scanned = false;
			zoomed = false;
		},
		ready: () => scanned,
		task: () =>
			scanned
				? 'Read the preview. Look closer if you want. Then decide: open it, or not.'
				: 'Point your camera at the code and scan it. Nothing opens until you tap the preview.'
	}}
	steps={{
		stats: (i) => [
			{ label: 'Step', value: `${Math.min(i + 1, STEPS.length)}/${STEPS.length}` },
			{ label: 'Score', value: `${ladder.score + stepsRight}` }
		],
		progress: (i, answered) => (ROUNDS + i + (answered ? 1 : 0)) / (ROUNDS + STEPS.length),
		onanswer: (_s, ok) => ok && (stepsRight += 1)
	}}
	debrief={{
		score: () => ladder.score + stepsRight,
		line: () =>
			`${ladder.score} of ${ROUNDS} codes called right · ${stepsRight} of ${STEPS.length} right next steps · finished at level ${ladder.level}${
				looked ? ` · looked closer ${looked} time${looked === 1 ? '' : 's'}` : ''
			}`
	}}
>
	{#snippet surface({ item, call })}
		<QrPhone
			scene={item}
			page={call === null ? undefined : item.page}
			ribbon={call === 'skip' ? 'You didn’t open it. Here’s where it led.' : undefined}
			live={call === null}
			{scanned}
			zoomed={zoomed && call === null}
			onscan={() => (scanned = true)}
		/>
	{/snippet}
	{#snippet tools({ item, call })}
		{#if call === null}
			<div class="tools">
				<Button shape="pill" tone="accent" pressed={scanned} disabled={scanned} onclick={() => (scanned = true)}
					><Icon name={scanned ? 'check' : 'search'} size={15} />{scanned ? 'Scanned' : 'Scan the code'}</Button
				>
				<Button shape="pill" tone="accent" pressed={zoomed} onclick={closer}
					><Icon name={zoomed ? 'zoom-out' : 'zoom-in'} size={15} />{zoomed ? 'Zoom back out' : 'Look closer'}</Button
				>
			</div>
			{#if zoomed}<p class="seen"><Icon name="eye" size={14} />{item.closer}</p>{/if}
		{/if}
	{/snippet}
	{#snippet answered({ item })}
		{@const bad = item.answer === 'skip'}
		<div class="flags" class:safe={!bad}>
			<span class="label">{bad ? 'What gave it away' : 'Why it was fine'}</span>
			<ul>
				{#each item.clues as c (c)}
					<li><Icon name={bad ? 'flag' : 'check'} size={13} strokeWidth={2.4} /><span>{c}</span></li>
				{/each}
			</ul>
		</div>
	{/snippet}
	{#snippet beside({ step, index })}
		<QrPhone scene={METER} page={step.view === 'page' ? (index === 2 ? QR.after.pageDone : METER.page) : undefined} />
	{/snippet}
</Session>

<style>
	.tools {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.seen {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		margin: 0;
		padding: 9px 12px;
		border-radius: var(--radius-control);
		background: var(--surface-strong);
		font-size: 0.85rem;
		line-height: 1.45;
	}
	.seen :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
		color: var(--palette-sky);
	}
	.label {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	ul {
		list-style: none;
		margin: 8px 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	li {
		display: flex;
		gap: 8px;
		font-size: 0.84rem;
		line-height: 1.45;
		color: var(--fg-muted);
	}
	li :global(svg) {
		flex-shrink: 0;
		margin-top: 3px;
		color: var(--bad);
	}
	.safe li :global(svg) {
		color: var(--good);
	}
</style>
