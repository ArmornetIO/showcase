<script lang="ts">
	// Commit Check: a commit about to be pushed, as a diff. Click every line
	// that would leak a secret. Each commit hides three leaks among lines that
	// only look risky (a key read from the secret store, a key that is public
	// by design, a placeholder). A line that's fine is a false alarm and costs
	// time, so clicking everything loses the round. A Secrets rotation
	// playbook you hold points at one leak.
	import { onDestroy, onMount, untrack } from 'svelte';
	import { Icon } from 'showcase';
	import SimFrame from './SimFrame.svelte';
	import { Clock } from './clock.svelte.js';
	import { BOARDS, CONTROLS, KIND, payLine } from './game.js';
	import type { Game } from './game.svelte.js';

	interface Props {
		game: Game;
		/** A still copy, for the game studio: the clock never starts. */
		frozen?: boolean;
	}
	let { game, frozen = false }: Props = $props();

	/** A diff line as the engine deals it: the text and where it sits, never
	 *  whether it leaks. */
	type Line = { id: string; text: string; path: string; file: number; first: boolean; message: string; hint?: string };

	const FALSE_ALARM = 5000;
	// The engine deals the commit and judges each flag (D11).
	const dealt = $derived(game.round_);
	const LINES: Line[] = $derived((dealt?.items ?? []).map((it) => ({ id: it.id, hint: it.hint, ...(it.show as Omit<Line, 'id' | 'hint'>) })));
	const commit = $derived({ message: LINES[0]?.message ?? '' });
	const verdictOf = (i: number) => dealt?.verdict.find((v) => v.item === LINES[i]?.id);
	const found = $derived(LINES.flatMap((_, i) => (verdictOf(i)?.right ? [i] : [])));
	const alarms = $derived(LINES.flatMap((_, i) => (verdictOf(i) && !verdictOf(i)!.right ? [i] : [])));
	/** Every commit hides this many leaks. */
	const LEAKS = $derived(Array.from({ length: dealt?.need ?? 3 }, (_, k) => found[k] ?? -1 - k));

	const edges = $derived(dealt?.edges ?? []);
	const seconds = $derived(dealt?.seconds ?? 45);
	/** The clock before edges: SimFrame shows what they added. */
	const BASE = $derived(seconds - edges.length * 10);
	const tone = KIND.scenario.color;
	const board = untrack(() => game.boardOf(game.current!));
	/** A rotation playbook you hold flags one leak. */
	const hinted = $derived(LINES.findIndex((l) => !!l.hint));

	let stage = $state<'play' | 'done'>('play');
	let last = $state<number | null>(null);
	const note = $derived.by(() => {
		const v = last === null ? undefined : verdictOf(last);
		if (!v) return null;
		return v.right ? { text: v.reason, good: true } : { text: `False alarm (−${FALSE_ALARM / 1000}s). ${v.reason}`, good: false };
	});

	const clock = new Clock(untrack(() => seconds), () => finish());
	onMount(() => {
		if (!frozen) clock.start();
	});
	onDestroy(() => clock.stop());

	let taken = 0;
	$effect(() => {
		for (; taken < alarms.length; taken++) clock.take(FALSE_ALARM);
		if (found.length >= LEAKS.length) finish();
	});

	function inspect(i: number) {
		if (stage !== 'play') return;
		last = i;
		if (!verdictOf(i)) game.pick(LINES[i].id, 1);
	}
	function finish() {
		if (stage === 'done') return;
		clock.stop();
		stage = 'done';
	}
	const won = $derived(found.length === LEAKS.length);
	function leave() {
		game.finish();
	}
</script>

<SimFrame
	{tone}
	kicker="Challenge · {board ? BOARDS[board].name : 'Anywhere'}"
	title="Commit Check"
	{stage}
	meters={[
		{ label: 'Leaks found', value: `${found.length}/${LEAKS.length}` },
		{ label: 'False alarms', value: alarms.length, low: alarms.length > 0 },
		{ label: 'Time', value: `${clock.secs}s`, low: clock.left < 12000 }
	]}
	pct={clock.pct}
	how={[
		'This commit is about to be pushed. Click every line that would leak a secret.',
		'Some lines only look risky. Flag one that’s fine and it costs 5 seconds.',
		'Find all three leaks before the push goes out.'
	]}
	{edges}
	{seconds}
	baseSeconds={BASE}
	result={{
		won,
		headline: won ? 'Caught before the push' : `${found.length} of ${LEAKS.length} leaks caught`,
		text: won
			? `${payLine('commit-check', won, found.length, LEAKS.length)} Nothing secret left the building. Keep secrets in the secret store and let code read them at run time.`
			: `${payLine('commit-check', won, found.length, LEAKS.length, game.current?.career === 'architect')} Anything pushed is exposed: rotate it, then remove it from history.`
	}}
	ondone={leave}
>
	<div class="ide">
		<div class="editor">
			<div class="tabbar">
				<span class="tab"><Icon name="git-branch" size={12} /> {commit.message}</span>
				{#if hinted >= 0}<span class="ctl"><Icon name="shield-check" size={11} /> {CONTROLS.rotation.name}</span>{/if}
			</div>
			<ol class="code">
				{#each LINES as l, i (i)}
					{#if l.first}<li class="file"><Icon name="file-text" size={12} /> {l.path}</li>{/if}
					<li>
						<button
							class="ln"
							class:found={found.includes(i)}
							class:alarm={alarms.includes(i)}
														class:hint={i === hinted && !found.includes(i)}
							onclick={() => inspect(i)}
							disabled={stage !== 'play'}
						>
							<span class="num">{i + 1}</span>
							<span class="plus">+</span>
							<code>{l.text}</code>
							{#if i === hinted && !found.includes(i)}<span class="flag">flagged by {CONTROLS.rotation.name}</span>{/if}
						</button>
					</li>
				{/each}
			</ol>
		</div>
		<aside class="side">
			<span class="label">Inspector</span>
			{#if note}
				<p class="note" class:bad={!note.good}><Icon name={note.good ? 'key' : 'x'} size={13} strokeWidth={2.4} /> {note.text}</p>
			{:else}
				<p class="hint-text">Read the diff, then click a line that gives a secret away. Guessing costs time.</p>
			{/if}
			<span class="label">Leaks</span>
			<ul class="todo">
				{#each LEAKS as i, k (i)}
					<li class:done={found.includes(i)}>
						<Icon name={found.includes(i) ? 'check-circle' : 'circle'} size={14} />
						{found.includes(i) ? LINES[i].path : `Leak ${k + 1}…`}
					</li>
				{/each}
			</ul>
			<button class="btn primary push" onclick={finish} disabled={stage !== 'play'}>
				<Icon name="send" size={14} /> Push it
			</button>
		</aside>
	</div>
</SimFrame>

<style>
	.ide {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 300px;
		border-radius: 18px;
		overflow: hidden;
		border: 1px solid rgba(255, 255, 255, 0.1);
		background: #05090e;
		box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
	}
	.editor {
		min-width: 0;
		border-right: 1px solid rgba(255, 255, 255, 0.07);
	}
	.tabbar {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0 12px;
		height: 38px;
		background: rgba(255, 255, 255, 0.03);
		border-bottom: 1px solid rgba(255, 255, 255, 0.07);
	}
	.tab {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 100%;
		padding: 0 10px;
		font-family: var(--mono);
		font-size: 0.74rem;
		color: #e6eef1;
		box-shadow: inset 0 -2px 0 #34d399;
	}
	.ctl {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px 8px;
		border-radius: 999px;
		background: rgba(94, 234, 212, 0.12);
		color: #5eead4;
		font-size: 0.66rem;
	}
	.code {
		list-style: none;
		margin: 0;
		padding: 6px 0 10px;
		max-height: 560px;
		overflow-y: auto;
	}
	.file {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-top: 8px;
		padding: 5px 14px;
		background: rgba(255, 255, 255, 0.03);
		border-top: 1px solid rgba(255, 255, 255, 0.06);
		border-bottom: 1px solid rgba(255, 255, 255, 0.06);
		font-family: var(--mono);
		font-size: 0.72rem;
		font-weight: 700;
		color: #e6eef1;
	}
	.ln {
		display: grid;
		grid-template-columns: 40px 16px minmax(0, 1fr) auto;
		align-items: center;
		width: 100%;
		padding: 2px 12px 2px 0;
		border: 0;
		background: rgba(52, 211, 153, 0.035);
		text-align: left;
		cursor: zoom-in;
	}
	.ln:hover:not(:disabled) {
		background: rgba(255, 255, 255, 0.06);
	}
	.ln:disabled {
		cursor: default;
	}
	.num {
		padding-right: 10px;
		text-align: right;
		font-family: var(--mono);
		font-size: 0.72rem;
		color: #4b5a62;
	}
	.plus {
		font-family: var(--mono);
		font-size: 0.82rem;
		color: #34d399;
	}
	code {
		font-family: var(--mono);
		font-size: 0.82rem;
		color: #c9d4d9;
		white-space: pre;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.ln.found {
		background: rgba(251, 191, 36, 0.14);
		box-shadow: inset 3px 0 0 #fbbf24;
	}
	.ln.found code {
		color: #fde68a;
		text-decoration: line-through;
		text-decoration-color: rgba(251, 191, 36, 0.6);
	}
	.ln.alarm {
		box-shadow: inset 3px 0 0 #fb7185;
	}
	.ln.alarm code {
		color: #8fa0a8;
	}
	.ln.hint {
		background: rgba(94, 234, 212, 0.08);
	}
	.flag {
		font-family: var(--mono);
		font-size: 0.6rem;
		color: #5eead4;
		white-space: nowrap;
	}
	.label {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #8fa0a8;
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 16px;
		background: rgba(255, 255, 255, 0.015);
	}
	.note {
		display: flex;
		gap: 8px;
		margin: 0;
		padding: 10px 12px;
		border-radius: 10px;
		background: rgba(251, 191, 36, 0.08);
		border: 1px solid rgba(251, 191, 36, 0.3);
		font-size: 0.8rem;
		line-height: 1.45;
		color: #fef3c7;
	}
	.note.bad {
		background: rgba(251, 113, 133, 0.08);
		border-color: rgba(251, 113, 133, 0.3);
		color: #fecdd3;
	}
	.note :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
	}
	.hint-text {
		margin: 0;
		font-size: 0.8rem;
		line-height: 1.45;
		color: #8fa0a8;
	}
	.todo {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 0.8rem;
		color: #9fb0b8;
	}
	.todo li {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.todo li.done {
		color: #fde68a;
		font-family: var(--mono);
		font-size: 0.74rem;
	}
	.push {
		margin-top: auto;
		align-self: flex-end;
	}
	@media (max-width: 900px) {
		.ide {
			grid-template-columns: 1fr;
		}
	}
</style>
