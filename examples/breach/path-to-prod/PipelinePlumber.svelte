<script lang="ts">
	// Pipeline Plumber, as an editor. A release workflow with three problems
	// from the brief: an action pinned only to a tag, a secret printed to the
	// build log, and a token with every permission. Click a line you think is
	// broken: it opens its fixes; a line that's fine is a false alarm and costs
	// time, so clicking every line to find the three loses the round. Then run
	// the pipeline. Controls you hold
	// point you at their lines: Pinned actions at the tag, a Secrets rotation
	// playbook at the leak.
	import { onDestroy, onMount, untrack } from 'svelte';
	import { Icon } from 'showcase';
	import SimFrame from './SimFrame.svelte';
	import { Clock } from './clock.svelte.js';
	import { BOARDS, CONTROLS, KIND, payLine, type ControlId } from './game.js';
	import type { Game } from './game.svelte.js';

	interface Props {
		game: Game;
		/** A still copy, for the game studio: the clock never starts. */
		frozen?: boolean;
	}
	let { game, frozen = false }: Props = $props();

	type IssueId = 'perms' | 'tag' | 'secret';
	const ISSUE_COUNT = 3;

	const BASE = 75;
	const FALSE_ALARM = 5000;
	// The engine deals the workflow and judges each line and fix (D11): a
	// line turns out broken only once it is opened.
	const dealt = $derived(game.round_);
	const FILE = $derived((dealt?.items ?? []).map((it) => ({ id: it.id, hint: it.hint, text: (it.show as { text: string }).text })));
	const verdictOf = (i: number) => dealt?.verdict.find((v) => v.item === FILE[i]?.id);
	const issueOf = (i: number) => verdictOf(i)?.key as IssueId | undefined;
	const controls = untrack(() => game.current!.controls);
	const edges = $derived(dealt?.edges ?? []);
	const seconds = $derived(dealt?.seconds ?? BASE);
	const tone = KIND.scenario.color;
	const board = untrack(() => game.boardOf(game.current!));

	let stage = $state<'play' | 'done'>('play');
	let open = $state<number | null>(null);
	let last = $state<number | null>(null);
	const fixed = $derived(FILE.flatMap((_, i) => (verdictOf(i)?.right && verdictOf(i)!.pick >= 0 ? [issueOf(i)!] : [])));
	/** Problems given a wrong fix: one pick each, so they stay broken. */
	const missed = $derived(FILE.flatMap((_, i) => (issueOf(i) && verdictOf(i)!.pick >= 0 && !verdictOf(i)!.right ? [issueOf(i)!] : [])));
	const misses = $derived(missed.length);
	/** Fine lines flagged as broken. Each costs FALSE_ALARM ms. */
	const alarms = $derived(FILE.filter((_, i) => verdictOf(i) && !issueOf(i)).length);
	const seen = $derived(FILE.flatMap((_, i) => (verdictOf(i) ? [i] : [])));
	const labels = $derived(Object.fromEntries(FILE.flatMap((_, i) => (issueOf(i) ? [[issueOf(i)!, verdictOf(i)!]] : []))));
	const note = $derived.by(() => {
		const v = last === null ? undefined : verdictOf(last);
		if (!v || v.pick < 0) return null;
		if (!v.key) return { text: `False alarm (−${FALSE_ALARM / 1000}s). ${v.reason}`, good: false };
		return v.right ? { text: v.reason, good: true } : { text: `Not that one: it stays broken. ${v.reason}`, good: false };
	});
	let run = $state<{ step: number; ok: boolean[] } | null>(null);

	const clock = new Clock(untrack(() => seconds), () => runPipeline());
	onMount(() => begin());
	onDestroy(() => clock.stop());

	let taken = 0;
	$effect(() => {
		for (; taken < alarms; taken++) clock.take(FALSE_ALARM);
	});

	const hinted = (i: number) => !!FILE[i]?.hint && !verdictOf(i);
	const allFixed = $derived(fixed.length === ISSUE_COUNT);
	/** Every problem has had its one pick: run it. */
	const decided = $derived(fixed.length + missed.length === ISSUE_COUNT);
	$effect(() => {
		if (decided && !run) setTimeout(runPipeline, 1400);
	});

	function begin() {
		stage = 'play';
		if (!frozen) clock.start();
	}
	function inspect(i: number) {
		if (stage !== 'play' || run) return;
		last = i;
		const v = verdictOf(i);
		if (v && v.pick >= 0) {
			open = null;
			return;
		}
		if (v && v.key) {
			open = i;
			return;
		}
		open = i;
		game.pick(FILE[i].id, -1);
	}
	function choose(i: number, k: number) {
		open = null;
		last = i;
		game.pick(FILE[i].id, k);
	}

	const STEPS = [
		{ name: 'Check out the code', issue: null },
		{ name: 'Set up Node', issue: null },
		{ name: 'changed-files', issue: 'tag' },
		{ name: 'npm ci', issue: null },
		{ name: 'npm test', issue: null },
		{ name: 'Print token', issue: 'secret' },
		{ name: 'npm publish', issue: 'perms' }
	] as const;
	const FAIL: Record<IssueId, string> = {
		tag: 'The v45 tag now points at new code. It read the runner’s memory into the log.',
		secret: 'The publishing token is in the log, encoded but readable.',
		perms: 'The job ran with write access to everything in the repository.'
	};

	function runPipeline() {
		if (run) return;
		clock.stop();
		open = null;
		last = null;
		run = { step: 0, ok: [] };
		const tick = () => {
			if (!run) return;
			if (run.step >= STEPS.length) {
				setTimeout(() => (stage = 'done'), 900);
				return;
			}
			const s = STEPS[run.step];
			run.ok = [...run.ok, !s.issue || fixed.includes(s.issue)];
			run.step += 1;
			setTimeout(tick, 420);
		};
		setTimeout(tick, 300);
	}

	const won = $derived(allFixed);
	function leave() {
		game.finish();
	}
	/** What an opened line showed: its problem and its fixes, kept once picked. */
	let opened = $state<Record<number, { issue: IssueId; label: string; fixes: string[]; right?: string }>>({});
	$effect(() => {
		FILE.forEach((_, i) => {
			const v = verdictOf(i);
			if (!v?.key) return;
			const o = opened[i] ?? { issue: v.key as IssueId, label: v.reason, fixes: v.detail ?? [] };
			if (v.pick >= 0 && o.right === undefined) o.right = o.fixes[v.correct?.[0] ?? 0] ?? '';
			if (opened[i] !== o || o.right !== opened[i]?.right) opened = { ...opened, [i]: o };
		});
	});
	const shown = (i: number) => {
		const v = verdictOf(i);
		return v?.key && v.pick >= 0 && v.right && v.detail?.length ? v.detail : [FILE[i].text];
	};
	const problems = $derived(Object.values(opened));
</script>

<SimFrame
	{tone}
	kicker="Challenge · {board ? BOARDS[board].name : 'The Pipeline'}"
	title="Pipeline Plumber"
	{stage}
	meters={[
		{ label: 'Fixed', value: `${fixed.length}/3` },
		{ label: 'False alarms', value: alarms, low: alarms > 0 },
		{ label: 'Wrong fixes', value: misses, low: misses > 0 },
		{ label: 'Time', value: `${clock.secs}s`, low: clock.left < 15000 }
	]}
	pct={clock.pct}
	how={[
		'Click a line you think is broken. A line that’s fine is a false alarm: −5 seconds.',
		'A broken line opens its fixes. You get one pick: a wrong fix leaves that problem broken.',
		'Once all three have a fix, the pipeline runs. Fix all three to win: +2 Trust. Fix two: +1 Trust.'
	]}
	{edges}
	{seconds}
	baseSeconds={BASE}
	result={{
		won,
		headline: won ? 'A clean release' : `${fixed.length} of 3 fixed`,
		text: won
			? `${payLine('pipeline-plumber', won, fixed.length, 3)} Pinned, quiet and least-privilege: the three habits behind the SLSA build track.`
			: `${payLine('pipeline-plumber', won, fixed.length, 3)} Rotate the token, pin the action, cut the permissions, and release again.`
	}}
	ondone={leave}
>
	<div class="ide">
		<div class="editor">
			<div class="tabbar">
				<span class="tab"><Icon name="file-text" size={12} /> .ci/release.yml</span>
				{#each controls.filter((c) => c === 'pinned' || c === 'rotation') as c (c)}
					<span class="ctl"><Icon name="shield-check" size={11} /> {CONTROLS[c].name}</span>
				{/each}
			</div>
			<ol class="code">
				{#each FILE as l, i (i)}
					{@const isFixed = !!issueOf(i) && verdictOf(i)!.pick >= 0 && verdictOf(i)!.right}
					{#each shown(i) as text, j (j)}
						<li>
							<button
								class="ln"
								class:open={open === i}
								class:fixed={isFixed}
								class:seen={seen.includes(i) && !issueOf(i)}
								class:hint={hinted(i)}
								class:bad={!!run && !!issueOf(i) && !isFixed}
								onclick={() => inspect(i)}
								disabled={!!run}
							>
								<span class="num">{j === 0 ? i + 1 : ''}</span>
								<code>{text}</code>
								{#if hinted(i) && j === 0}<span class="flag">flagged by {l.hint}</span>{/if}
							</button>
						</li>
					{/each}
					{#if open === i && opened[i] && verdictOf(i)!.pick < 0}
						<li class="fixes">
							<span class="label"><Icon name="wrench" size={12} /> {opened[i].label} · pick the fix</span>
							{#each opened[i].fixes as f, k (k)}
								<button onclick={() => choose(i, k)}>{f}</button>
							{/each}
						</li>
					{/if}
				{/each}
			</ol>
		</div>

		<aside class="side">
			<span class="label">Inspector</span>
			{#if note}
				<p class="note" class:bad={!note.good}><Icon name={note.good ? 'check' : 'x'} size={13} strokeWidth={2.4} /> {note.text}</p>
			{:else}
				<p class="hint-text">Read the workflow, then click a line you think is broken. Guessing costs time.</p>
			{/if}
			<span class="label">Problems</span>
			<ul class="todo">
				{#each Array.from({ length: ISSUE_COUNT }, (_, k) => problems[k]) as is, k (k)}
					{@const miss = !!is && missed.includes(is.issue)}
					{@const done = !!is && fixed.includes(is.issue)}
					<li class:done class:miss>
						<Icon name={done ? 'check-circle' : miss ? 'x-circle' : 'circle'} size={14} />
						{done || miss ? is.label : 'Something is wrong…'}
					</li>
				{/each}
			</ul>
			{#if run}
				<span class="label">Run</span>
				<ol class="run">
					{#each STEPS as st, i (st.name)}
						<li class:ok={run.ok[i] === true} class:fail={run.ok[i] === false} class:wait={run.ok[i] === undefined}>
							<Icon name={run.ok[i] === undefined ? 'loader-2' : run.ok[i] ? 'check-circle' : 'alert-triangle'} size={13} />
							{st.name === 'Print token' && fixed.includes('secret') ? 'Token stays out of the log' : st.name}
							{#if run.ok[i] === false && st.issue}<small>{FAIL[st.issue]}</small>{/if}
						</li>
					{/each}
				</ol>
			{:else}
				<button class="btn primary run-btn" onclick={runPipeline}>
					<Icon name="play" size={14} /> {allFixed ? 'Run the pipeline' : 'Run it anyway'}
				</button>
			{/if}
		</aside>
	</div>

	{#snippet recap()}
		<ul class="recap">
			{#each problems as is (is.issue)}
				<li class:good={fixed.includes(is.issue)}>
					<Icon name={fixed.includes(is.issue) ? 'check' : 'x'} size={14} strokeWidth={2.5} />
					<span>{is.label}</span>
					<em>{is.right}</em>
				</li>
			{/each}
		</ul>
	{/snippet}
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
		box-shadow: inset 0 -2px 0 #2dd4bf;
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
		padding: 8px 0;
		max-height: 560px;
		overflow-y: auto;
	}
	.ln {
		position: relative;
		display: grid;
		grid-template-columns: 40px minmax(0, 1fr) auto;
		align-items: center;
		width: 100%;
		padding: 2px 12px 2px 0;
		border: 0;
		background: none;
		text-align: left;
		cursor: zoom-in;
	}
	.ln:hover:not(:disabled) {
		background: rgba(255, 255, 255, 0.04);
	}
	.ln:disabled {
		cursor: default;
	}
	.num {
		padding-right: 12px;
		text-align: right;
		font-family: var(--mono);
		font-size: 0.72rem;
		color: #4b5a62;
	}
	code {
		font-family: var(--mono);
		font-size: 0.82rem;
		color: #c9d4d9;
		white-space: pre;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.ln.seen code {
		color: #8fa0a8;
	}
	.ln.open {
		background: rgba(251, 191, 36, 0.12);
		box-shadow: inset 3px 0 0 #fbbf24;
	}
	.ln.fixed {
		background: rgba(52, 211, 153, 0.1);
		box-shadow: inset 3px 0 0 #34d399;
	}
	.ln.fixed code {
		color: #a7f3d0;
	}
	.ln.bad {
		background: rgba(251, 113, 133, 0.12);
		box-shadow: inset 3px 0 0 #fb7185;
	}
	.ln.hint {
		background: rgba(94, 234, 212, 0.06);
	}
	.flag {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.06em;
		color: #5eead4;
		white-space: nowrap;
	}
	.fixes {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 4px 14px 8px 40px;
		padding: 12px;
		border-radius: 12px;
		background: #0b131b;
		border: 1px solid rgba(251, 191, 36, 0.35);
	}
	.fixes button {
		padding: 9px 12px;
		border-radius: 9px;
		border: 1px solid rgba(255, 255, 255, 0.12);
		background: rgba(255, 255, 255, 0.03);
		color: #e6eef1;
		font-size: 0.82rem;
		text-align: left;
		cursor: pointer;
	}
	.fixes button:hover {
		border-color: #2dd4bf;
		background: rgba(45, 212, 191, 0.08);
	}
	.label {
		display: inline-flex;
		align-items: center;
		gap: 6px;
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
		background: rgba(255, 255, 255, 0.02);
	}
	.hint-text {
		margin: 0;
		font-size: 0.8rem;
		color: #8fa0a8;
	}
	.note {
		margin: 0;
		padding: 10px 12px;
		border-radius: 10px;
		font-size: 0.8rem;
		line-height: 1.45;
		background: rgba(52, 211, 153, 0.07);
		border: 1px solid rgba(52, 211, 153, 0.25);
		color: #d1fae5;
	}
	.note.bad {
		background: rgba(251, 113, 133, 0.08);
		border-color: rgba(251, 113, 133, 0.3);
		color: #fecdd3;
	}
	.note :global(svg) {
		vertical-align: -2px;
	}
	.todo,
	.run {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.todo li {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 0.8rem;
		color: #8fa0a8;
	}
	.todo li.done {
		color: #6ee7b7;
	}
	.todo li.miss {
		color: #fda4af;
	}
	.run li {
		display: grid;
		grid-template-columns: 16px 1fr;
		gap: 2px 8px;
		align-items: center;
		font-family: var(--mono);
		font-size: 0.74rem;
		color: #8fa0a8;
	}
	.run li.ok {
		color: #6ee7b7;
	}
	.run li.fail {
		color: #fda4af;
	}
	.run small {
		grid-column: 2;
		font-family: var(--sans-brand, sans-serif);
		font-size: 0.7rem;
		line-height: 1.35;
	}
	.run-btn {
		margin-top: auto;
	}
	.recap {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.recap li {
		display: grid;
		grid-template-columns: 18px minmax(0, 1fr) auto;
		align-items: center;
		gap: 10px;
		padding: 8px 12px;
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.03);
		color: #fb7185;
	}
	.recap li.good {
		color: #34d399;
	}
	.recap span {
		font-size: 0.84rem;
		color: #e6eef1;
	}
	.recap em {
		font-style: normal;
		font-size: 0.74rem;
		color: #9fb0b8;
	}
	@media (max-width: 900px) {
		.ide {
			grid-template-columns: 1fr;
		}
	}
</style>
