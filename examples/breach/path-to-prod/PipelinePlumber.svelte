<script lang="ts">
	// Pipeline Plumber on the shared rounds: a release workflow with three
	// problems (an action pinned only to a tag, a secret printed to the build
	// log, a token with every permission). The editor round marks the lines
	// the player thinks are broken; each fine line marked is a false alarm and
	// costs time. Then each broken line found is a steps round: one pick of its
	// fixes. The engine deals the workflow and judges every line and fix (D11);
	// a line's problem and fixes arrive only once it is opened. Controls the
	// player holds point at their lines (Pinned actions, a rotation playbook).
	import { onDestroy, onMount, untrack } from 'svelte';
	import { Button, Icon } from 'showcase';
	import Editor from '../minigames/editor/Editor.svelte';
	import Steps from '../minigames/steps/Steps.svelte';
	import type { EditorVerdict, StepsVerdict } from '../minigames/round.js';
	import type { EditorFile, Step } from '../minigames/rounds.gen.js';
	import SimFrame from './SimFrame.svelte';
	import { Clock } from './clock.svelte.js';
	import { BOARDS, KIND, payLine } from './game.js';
	import type { Game } from './game.svelte.js';

	interface Props {
		game: Game;
		/** A still copy, for the game studio: the clock never starts. */
		frozen?: boolean;
	}
	let { game, frozen = false }: Props = $props();

	const ISSUES = 3;
	const BASE = 75;
	const FALSE_ALARM = 5000;

	const dealt = $derived(game.round_);
	const lines = $derived((dealt?.items ?? []).map((it) => ({ id: it.id, hint: it.hint, text: (it.show as { text: string }).text })));
	const verdictOf = (id: string) => dealt?.verdict.find((v) => v.item === id);
	const edges = $derived(dealt?.edges ?? []);
	const seconds = $derived(dealt?.seconds ?? BASE);
	const board = untrack(() => game.boardOf(game.current!));

	/** The workflow as the editor shows it: nothing marked, so nothing given away. */
	const file = $derived<EditorFile>({ id: 'release', name: '.ci/release.yml', every: true, lines: lines.map((l) => ({ text: l.text })) });
	const flagged = $derived(lines.flatMap((l) => (l.hint ? [`line ${lines.indexOf(l) + 1}: flagged by ${l.hint}`] : [])));

	let marked = $state<number[] | null>(null);
	/** The broken lines found, in file order: each gets one fix pick. */
	const found = $derived((marked ?? []).filter((i) => !!verdictOf(lines[i].id)?.key));
	const alarms = $derived((marked ?? []).filter((i) => verdictOf(lines[i].id) && !verdictOf(lines[i].id)!.key).length);
	const opened = $derived(marked !== null && marked.every((i) => !!verdictOf(lines[i].id)));
	const findVerdict = $derived<EditorVerdict | null>(opened ? { ok: found.length === ISSUES && alarms === 0, marked: found, fix: null } : null);

	let fixing = $state(false);
	let at = $state(0);
	/** Each problem's name as it opened: the engine's reason becomes the fix's why once picked. */
	let labels = $state<string[]>([]);
	function startFixing() {
		labels = found.map((i) => verdictOf(lines[i].id)!.reason);
		fixing = true;
	}
	const cur = $derived(fixing && at < found.length ? verdictOf(lines[found[at]].id) : undefined);
	const step = $derived<Step | null>(cur ? { ask: `${labels[at]}: pick the fix.`, options: (cur.detail ?? []).map((text, k) => ({ text, right: false, why: cur.pick >= 0 && k === cur.correct?.[0] ? cur.reason : '' })) } : null);
	const stepVerdict = $derived<StepsVerdict | null>(cur && cur.pick >= 0 ? { ok: cur.right, right: cur.correct ?? [] } : null);

	const fixed = $derived(found.filter((i) => verdictOf(lines[i].id)!.pick >= 0 && verdictOf(lines[i].id)!.right).length);
	const misses = $derived(found.filter((i) => verdictOf(lines[i].id)!.pick >= 0 && !verdictOf(lines[i].id)!.right).length);
	const won = $derived(fixed === ISSUES);
	let stage = $state<'play' | 'done'>('play');

	const clock = new Clock(untrack(() => seconds), () => (stage = 'done'));
	onMount(() => {
		if (!frozen) clock.start();
	});
	onDestroy(() => clock.stop());
	let taken = 0;
	$effect(() => {
		for (; taken < alarms; taken++) clock.take(FALSE_ALARM);
	});

	function mark(picks: number[]) {
		marked = picks;
		for (const i of picks) game.pick(lines[i].id, -1);
	}
	function next() {
		if (at + 1 < found.length) at += 1;
		else finish();
	}
	function finish() {
		clock.stop();
		stage = 'done';
	}
</script>

<SimFrame
	tone={KIND.scenario.color}
	kicker="Challenge · {board ? BOARDS[board].name : 'The Pipeline'}"
	title="Pipeline Plumber"
	{stage}
	meters={[
		{ label: 'Fixed', value: `${fixed}/${ISSUES}` },
		{ label: 'False alarms', value: alarms, low: alarms > 0 },
		{ label: 'Wrong fixes', value: misses, low: misses > 0 },
		{ label: 'Time', value: `${clock.secs}s`, low: clock.left < 15000 }
	]}
	pct={clock.pct}
	how={[
		'Mark every line you think is broken. A line that’s fine is a false alarm: −5 seconds.',
		'Each broken line you found opens its fixes. You get one pick: a wrong fix leaves that problem broken.',
		'Fix all three to win: +2 Trust. Fix two: +1 Trust.'
	]}
	{edges}
	{seconds}
	baseSeconds={BASE}
	result={{
		won,
		headline: won ? 'A clean release' : `${fixed} of ${ISSUES} fixed`,
		text: won
			? `${payLine('pipeline-plumber', won, fixed, ISSUES)} Pinned, quiet and least-privilege: the three habits behind the SLSA build track.`
			: `${payLine('pipeline-plumber', won, fixed, ISSUES)} Rotate the token, pin the action, cut the permissions, and release again.`
	}}
	ondone={() => game.finish()}
>
	{#if !fixing}
		<Editor item={file} verdict={findVerdict} oncommit={(a) => mark(a.marked)} markEvery="Mark every line that’s broken. Guessing costs time." go="Open them">
			{#snippet aside()}
				{#each flagged as f (f)}<p class="flag"><Icon name="shield-check" size={12} /> {f}</p>{/each}
			{/snippet}
		</Editor>
		{#if findVerdict}
			<div class="on">
				<Button variant="primary" onclick={() => (found.length ? startFixing() : finish())}
					>{found.length ? `Fix ${found.length === 1 ? 'it' : `the ${found.length}`}` : 'Run the pipeline'}<Icon name="arrow-right" size={14} /></Button
				>
			</div>
		{/if}
	{:else if step}
		{#key at}
			<Steps item={step} verdict={stepVerdict} oncommit={(picks) => game.pick(lines[found[at]].id, picks[0])} label="Problem {at + 1} of {found.length}" />
		{/key}
		{#if stepVerdict}
			<div class="on">
				<Button variant="primary" onclick={next}>{at + 1 < found.length ? 'Next problem' : 'Run the pipeline'}<Icon name="arrow-right" size={14} /></Button>
			</div>
		{/if}
	{/if}
</SimFrame>

<style>
	.flag {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0;
		font-size: 0.8rem;
		color: var(--good, #5eead4);
	}
	.on {
		display: flex;
		justify-content: flex-end;
		margin-top: 12px;
	}
</style>
