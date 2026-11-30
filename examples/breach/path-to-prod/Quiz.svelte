<script lang="ts">
	// One question, in Should This Install?'s own look: a terminal with what is
	// in front of you, numbered answers (keys 1–4), a timer, and why.
	import { onDestroy } from 'svelte';
	import { Icon, type IconName } from 'showcase';
	import type { Question } from './engine.js';

	interface Props {
		quiz: Question;
		/** The answer given; -1 is out of time. Undefined until answered. */
		picked?: number;
		/** A wrong answer an edge has struck out. */
		struck?: number;
		seconds?: number;
		tone?: string;
		onpick: (i: number) => void;
		/** A still copy, for the game studio: no clock, no keys. */
		frozen?: boolean;
	}
	let { quiz, picked, struck = -1, seconds = 25, tone = '#34d399', onpick, frozen = false }: Props = $props();
	/** The answer arrives with the verdict: before it, nothing is right. */
	const q = $derived({ ...quiz, lines: quiz.lines ?? [], correct: quiz.correct ?? [], best: quiz.best ?? -1, why: quiz.why ?? '' });

	const answered = $derived(picked !== undefined);
	const right = $derived(picked !== undefined && q.correct.includes(picked));

	let left = $state(0);
	let timer: ReturnType<typeof setInterval> | undefined;
	$effect(() => {
		clearInterval(timer);
		if (answered) return;
		left = seconds * 1000;
		if (frozen) return;
		let last = performance.now();
		timer = setInterval(() => {
			const now = performance.now();
			left = Math.max(0, left - (now - last));
			last = now;
			if (left <= 0) {
				clearInterval(timer);
				onpick(-1);
			}
		}, 100);
		return () => clearInterval(timer);
	});
	onDestroy(() => clearInterval(timer));

	function onkey(e: KeyboardEvent) {
		if (answered || frozen) return;
		const n = Number(e.key);
		if (n >= 1 && n <= q.options.length && n - 1 !== struck) onpick(n - 1);
	}
</script>

<svelte:window onkeydown={onkey} />

<div class="quiz" style="--tone:{tone}">
	<div class="term" class:answered>
		<div class="term-bar">
			<span class="dots"><i></i><i></i><i></i></span>
			<span class="from">{q.who}</span>
			{#if !answered}<span class="time" class:low={left < 6000}>{Math.ceil(left / 1000)}s</span>{/if}
		</div>
		{#if q.cmd}
			<pre class="cmd"><span class="ps">$</span> {q.cmd}</pre>
		{:else}
			<p class="ask">{q.prompt}</p>
		{/if}
		{#if q.lines.length}
			<ul class="facts">
				{#each q.lines as l (l)}<li>{l}</li>{/each}
			</ul>
		{/if}
		{#if !answered}<div class="bar"><i style="transform:scaleX({left / (seconds * 1000)})"></i></div>{/if}
	</div>
	{#if q.cmd}<p class="q">{q.prompt}</p>{/if}
	<div class="answers" class:grid={q.options.length === 4}>
		{#each q.options as o, i (o.label)}
			<button
				class="ans"
				class:right={answered && q.correct.includes(i)}
				class:wrong={picked === i && !q.correct.includes(i)}
				class:struck={i === struck}
				disabled={answered || i === struck}
				onclick={() => onpick(i)}
			>
				<span class="key">{i + 1}</span>
				{#if o.icon}<Icon name={o.icon as IconName} size={18} strokeWidth={2} />{/if}
				<b>{o.label}</b>
			</button>
		{/each}
	</div>
	{#if answered}
		<div class="why" class:ok={right}>
			<span class="verdict">
				{right ? (picked === q.best ? 'Right' : 'Right, another way') : picked === -1 ? 'Out of time' : 'Here’s what stops it'}
			</span>
			{#if q.kind}<span class="kind">{q.kind} · best answer: {q.options[q.best].label}</span>{/if}
			<p>{q.why}</p>
		</div>
	{/if}
</div>

<style>
	.quiz {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.term {
		border-radius: 14px;
		overflow: hidden;
		border: 1px solid color-mix(in srgb, var(--tone) 35%, transparent);
		background: #03070b;
		box-shadow: 0 14px 34px rgba(0, 0, 0, 0.45);
	}
	.term-bar {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 9px 12px;
		background: rgba(255, 255, 255, 0.04);
		border-bottom: 1px solid rgba(255, 255, 255, 0.06);
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: #c9d4d9;
	}
	.dots {
		display: flex;
		gap: 5px;
	}
	.dots i {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.16);
	}
	.from {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.time {
		font-size: 0.72rem;
		color: var(--tone);
	}
	.time.low {
		color: #fda4af;
	}
	.cmd {
		margin: 0;
		padding: 16px 16px 4px;
		font-family: var(--mono);
		font-size: 1.12rem;
		color: #eef4f6;
		white-space: pre-wrap;
		word-break: break-word;
	}
	.ps {
		color: var(--tone);
	}
	.ask {
		margin: 0;
		padding: 16px 16px 4px;
		font-size: 1.02rem;
		line-height: 1.45;
		color: #eef4f6;
	}
	.facts {
		margin: 0;
		padding: 6px 16px 14px 32px;
		display: flex;
		flex-direction: column;
		gap: 3px;
		font-family: var(--mono);
		font-size: 0.78rem;
		color: #9fb0b8;
	}
	.facts li::marker {
		content: '# ';
		color: #56646c;
	}
	.bar {
		height: 3px;
		background: rgba(255, 255, 255, 0.06);
	}
	.bar i {
		display: block;
		height: 100%;
		background: var(--tone);
		transform-origin: left;
		transition: transform 100ms linear;
	}
	.q {
		margin: 2px 0 0;
		font-size: 0.92rem;
		font-weight: 600;
		color: #eef4f6;
	}
	.answers {
		display: grid;
		grid-template-columns: 1fr;
		gap: 8px;
	}
	.answers.grid {
		grid-template-columns: 1fr 1fr;
	}
	.ans {
		position: relative;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 12px 40px 12px 14px;
		border-radius: 12px;
		border: 1px solid rgba(255, 255, 255, 0.12);
		background: rgba(255, 255, 255, 0.03);
		color: var(--tone);
		text-align: left;
		cursor: pointer;
		transition:
			border-color 120ms,
			background 120ms,
			transform 120ms;
	}
	.ans b {
		font-size: 0.86rem;
		font-weight: 600;
		color: #eef4f6;
	}
	.ans:hover:not(:disabled) {
		border-color: var(--tone);
		background: color-mix(in srgb, var(--tone) 8%, transparent);
		transform: translateY(-1px);
	}
	.ans:disabled {
		cursor: default;
		opacity: 0.5;
	}
	.key {
		position: absolute;
		top: 50%;
		right: 12px;
		translate: 0 -50%;
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 6px;
		border: 1px solid rgba(255, 255, 255, 0.18);
		font-family: var(--mono);
		font-size: 0.66rem;
		color: #8fa0a8;
	}
	.ans.right {
		opacity: 1;
		border-color: #34d399;
		background: rgba(52, 211, 153, 0.1);
		color: #34d399;
	}
	.ans.wrong {
		opacity: 1;
		border-color: #fb7185;
		background: rgba(251, 113, 133, 0.08);
		color: #fb7185;
	}
	.ans.struck {
		opacity: 0.3;
		text-decoration: line-through;
	}
	.why {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 12px 14px;
		border-radius: 12px;
		background: rgba(251, 113, 133, 0.06);
		border: 1px solid rgba(251, 113, 133, 0.25);
	}
	.why.ok {
		background: rgba(52, 211, 153, 0.06);
		border-color: rgba(52, 211, 153, 0.28);
	}
	.verdict,
	.kind {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}
	.verdict {
		color: #fda4af;
	}
	.ok .verdict {
		color: #34d399;
	}
	.kind {
		color: #8fa0a8;
	}
	.why p {
		margin: 2px 0 0;
		font-size: 0.86rem;
		line-height: 1.5;
		color: #e6eef1;
	}
	@media (max-width: 600px) {
		.answers.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
