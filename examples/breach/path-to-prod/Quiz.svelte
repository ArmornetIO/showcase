<script lang="ts">
	// One question on its card: the shared steps round, with what is in front
	// of you as a terminal beside it and the card's own clock over it. The
	// answer arrives with the verdict; before it, nothing is right. An option
	// an edge struck out is left off.
	import { onDestroy } from 'svelte';
	import Steps from '../minigames/steps/Steps.svelte';
	import Terminal from './surfaces/Terminal.svelte';
	import type { Question } from './engine.js';
	import { quizStep } from './sims.js';

	interface Props {
		quiz: Question;
		/** The answer given; -1 is out of time. Undefined until answered. */
		picked?: number;
		/** A wrong answer an edge has struck out. */
		struck?: number;
		seconds?: number;
		/** The card's colour, for the clock. */
		tone?: string;
		onpick: (i: number) => void;
		/** A still copy, for the game studio: no clock. */
		frozen?: boolean;
	}
	let { quiz, picked, struck = -1, seconds = 25, tone, onpick, frozen = false }: Props = $props();

	const answered = $derived(picked !== undefined);
	const shown = $derived(quizStep(quiz, struck));
	const verdict = $derived.by(() => {
		if (picked === undefined) return null;
		const correct = quiz.correct ?? [];
		return { ok: correct.includes(picked), right: correct.flatMap((c) => (shown.at.includes(c) ? [shown.at.indexOf(c)] : [])) };
	});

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
</script>

<div class="quiz" style:--tone={tone}>
	{#if !answered && !frozen}
		<div class="clock" class:low={left < 6000}>
			<i style="transform:scaleX({left / (seconds * 1000)})"></i><span>{Math.ceil(left / 1000)}s</span>
		</div>
	{/if}
	{#if picked === -1}<p class="late">Out of time.</p>{/if}
	{#key quiz.prompt}
		{#if quiz.cmd || quiz.lines?.length}
			<Steps item={shown.step} {verdict} oncommit={(p) => !answered && onpick(shown.at[p[0]])}>
				{#snippet device()}<Terminal who={quiz.who} cmd={quiz.cmd} lines={quiz.lines} />{/snippet}
				{#snippet aside()}
					{#if answered && quiz.kind && quiz.best !== undefined}<p class="kind">{quiz.kind} · best answer: {quiz.options[quiz.best].label}</p>{/if}
				{/snippet}
			</Steps>
		{:else}
			<Steps item={shown.step} {verdict} oncommit={(p) => !answered && onpick(shown.at[p[0]])} />
		{/if}
	{/key}
</div>

<style>
	.quiz {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.clock {
		display: flex;
		align-items: center;
		gap: 10px;
		font-family: var(--mono);
		font-size: 0.72rem;
		color: var(--tone, var(--accent));
	}
	.clock i {
		flex: 1;
		height: 4px;
		border-radius: 999px;
		background: var(--tone, var(--accent));
		transform-origin: left;
		transition: transform 100ms linear;
	}
	.clock.low {
		color: var(--bad);
	}
	.late,
	.kind {
		margin: 0;
		font-size: 0.8rem;
		color: var(--fg-dim);
	}
	.late {
		color: var(--bad);
	}
</style>
