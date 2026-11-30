<script lang="ts">
	// The frame every task mini-game plays in: where you are and what the work
	// is, a clock along the top, the goal in one plain sentence, the game, a
	// few hints, and how it ended with the habit to remember. Drawn in the
	// office HUD's own type and colours so it reads as part of the shift.
	//
	// A game restarts by re-keying the frame (`{#key round}`), which restarts
	// the clock with it.
	import { getContext, type Snippet } from 'svelte';
	import type { TaskInfo } from './info.js';
	import { TASK_HOST, type TaskHost, type TaskResult } from './types.js';

	interface Props {
		/** The task's title, station, goal, hints and lesson (`TASK_INFO[key]`). */
		info?: TaskInfo;
		/** Older games pass these one by one; `info` wins where both are set. */
		title?: string;
		at?: string;
		verb?: string;
		side?: 'loyal' | 'insider';
		how?: string;
		/** How long the work may take before it is dropped. */
		seconds: number;
		/** Keys, for keyboard players: "1–3 pick · Enter confirm". */
		keys?: string;
		frozen?: boolean;
		/** Set when the game ends; the clock stops and the result shows. */
		result: TaskResult | null;
		onexpire: () => void;
		onagain?: () => void;
		children: Snippet;
	}
	let { info, title, at, side, how, seconds, keys, frozen = false, result, onexpire, onagain, children }: Props = $props();

	const name = $derived(info?.title ?? title ?? '');
	const where = $derived(info?.at ?? at ?? '');
	const insider = $derived((info?.side ?? side) === 'insider');
	const goal = $derived(info?.goal ?? how ?? '');

	// A shift's HUD also passes `oncontinue`: the game closes back to work
	// rather than offering another round.
	const host = getContext<(TaskHost & { oncontinue?: () => void; status?: { text: string; tone: string } }) | undefined>(TASK_HOST);
	const perk = host?.perk && host.perk.seconds > 0 ? host.perk : null;
	const total = $derived(seconds + (perk?.seconds ?? 0));
	const focusMe = (el: HTMLElement) => {
		el.focus({ preventScroll: true });
	};

	// Stopping drops the work, the way walking off a station drops a hold. It
	// lives here, not in each game, so every game stops the same way.
	let stopped = $state(false);
	function stop() {
		if (result || stopped) return;
		stopped = true;
		host?.onstop?.();
	}
	function onkey(e: KeyboardEvent) {
		if (e.key !== 'x' && e.key !== 'X') return;
		if ((e.target as HTMLElement | null)?.closest('input, textarea, [contenteditable]')) return;
		e.preventDefault();
		stop();
	}

	let left = $state(0);
	$effect.pre(() => {
		left = total;
	});

	$effect(() => {
		if (frozen || result || stopped) return;
		let last = performance.now();
		let raf = requestAnimationFrame(function tick(now) {
			left = Math.max(0, left - (now - last) / 1000);
			last = now;
			if (left <= 0) return onexpire();
			raf = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(raf);
	});

	// The keys listed in the footer work from the start and keep working after
	// a click or a key: a button that goes away takes focus with it, so focus
	// goes back to the game's own key-listening element (its `tabindex="0"` root).
	let play = $state<HTMLElement | null>(null);
	function refocus() {
		requestAnimationFrame(() => {
			if (!play || result || frozen || stopped) return;
			const at = document.activeElement;
			if (at && at !== document.body && play.contains(at)) return;
			play.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true });
		});
	}
	$effect(() => {
		if (!frozen && !result) refocus();
	});
	$effect(() => {
		const el = play;
		// After a click or a key: either can remove the button that had focus.
		// Enter clicks on key down and Space on key up, so listen to both.
		const on = ['pointerup', 'keydown', 'keyup'] as const;
		for (const t of on) el?.addEventListener(t, refocus);
		return () => {
			for (const t of on) el?.removeEventListener(t, refocus);
		};
	});

	const frac = $derived(total ? left / total : 0);
	const urgency = $derived(frac < 0.2 ? 'red' : frac < 0.45 ? 'amber' : '');
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions: X reaches here from the game's own focused element. -->
<section class="task" class:insider aria-label="{name} at {where}" onkeydown={onkey}>
	<header>
		<p class="at">{where.toUpperCase()}{#if insider}<span class="verb">worm step</span>{/if}</p>
		<h2>{name}</h2>
		{#if perk}<p class="perk" title="Your character is good at this kind of work">+{perk.seconds}s · {perk.label}</p>{/if}
		<div class="clock">
			<span class="left {urgency}">{frozen ? '—' : `${Math.ceil(left)}s`}</span>
			<button type="button" class="stop" onclick={stop} disabled={!!result || stopped} title="Stop: the work is dropped">Stop <kbd>X</kbd></button>
		</div>
		<span class="bar {urgency}" style:--f={frac}></span>
	</header>

	{#if goal}<p class="goal">{goal}</p>{/if}

	<div class="play" inert={!!result || stopped} bind:this={play}>
		{@render children()}
	</div>

	<footer>
		{#if info?.tips.length}
			<p class="tips"><span class="tips-label">{insider ? 'Blend in' : 'Look for'}</span>{#each info.tips as t (t)}<span class="tip">{t}</span>{/each}</p>
		{/if}
		{#if keys}<p class="keys">{keys}</p>{/if}
	</footer>

	{#if stopped && !result}
		<div class="result" role="status">
			<p class="word stopped">STOPPED</p>
			<p class="line">The work is dropped. Come back to the station to start it again.</p>
			{#if onagain && !host?.oncontinue}<button type="button" onclick={() => ((stopped = false), onagain?.())}>Start again</button>{/if}
		</div>
	{/if}
	{#if result}
		<div class="result" class:ok={result.ok} role="status">
			<p class="word">{result.ok ? (insider ? 'STEP DONE' : 'DONE') : 'NOT QUITE'}</p>
			<p class="line">{result.line}</p>
			{#if host?.status}<p class="counted {host.status.tone}" role="status">{host.status.text}</p>{/if}
			{#if info?.teaches}<p class="lesson"><b>{insider ? 'How defenders catch this:' : 'Remember:'}</b> {info.teaches}</p>{/if}
			{#if host?.oncontinue}<button type="button" onclick={host.oncontinue} {@attach focusMe}>Back to work</button>
			{:else if onagain}<button type="button" onclick={onagain}>Play again</button>{/if}
		</div>
	{/if}
</section>

<style>
	.task {
		--hue: var(--accent);
		position: relative;
		display: grid;
		grid-template-rows: auto auto minmax(0, 1fr) auto;
		width: min(720px, 100%);
		min-height: 440px;
		border: 1px solid color-mix(in srgb, var(--hue) 35%, transparent);
		border-radius: var(--r-lg, 14px);
		background:
			radial-gradient(90% 60% at 50% 0%, color-mix(in srgb, var(--hue) 8%, transparent), transparent 70%),
			color-mix(in srgb, var(--bg) 92%, black);
		box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
		color: var(--fg);
		overflow: hidden;
	}
	/* The insider's own colour, not red: red is kept for being caught, so a
	   worm step that goes unnoticed never reads as a failure. */
	.task.insider {
		--hue: var(--palette-purple, #a78bfa);
	}
	header {
		position: relative;
		min-width: 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 2px 12px;
		padding: 16px 20px 14px;
		border-bottom: 1px solid color-mix(in srgb, var(--fg) 8%, transparent);
	}
	.at {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0;
		font-family: var(--mono);
		font-size: var(--t-micro, 0.68rem);
		letter-spacing: 0.2em;
		color: var(--hue);
	}
	.verb {
		padding: 1px 7px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--hue) 14%, transparent);
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	h2 {
		grid-column: 1;
		margin: 0;
		font-family: var(--sans-brand);
		font-size: 1.3rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
	}
	.perk {
		grid-column: 1;
		margin: 2px 0 0;
		font-family: var(--mono);
		font-size: var(--t-micro, 0.68rem);
		letter-spacing: 0.08em;
		color: var(--palette-green, #34d399);
	}
	.clock {
		grid-column: 2;
		grid-row: 1 / span 2;
		align-self: center;
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.stop {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 32px;
		padding: 0 10px;
		border: 1px solid color-mix(in srgb, var(--fg) 18%, transparent);
		border-radius: 999px;
		background: none;
		color: var(--fg-muted);
		font: inherit;
		font-size: 0.78rem;
		cursor: pointer;
	}
	.stop:hover:not(:disabled) {
		color: var(--fg);
		border-color: color-mix(in srgb, var(--fg) 40%, transparent);
	}
	.stop:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.stop kbd {
		padding: 0 5px;
		border: 1px solid color-mix(in srgb, var(--fg) 25%, transparent);
		border-bottom-width: 2px;
		border-radius: 4px;
		font-family: var(--mono);
		font-size: 0.68rem;
	}
	.left {
		font-family: var(--mono);
		font-size: 1.4rem;
		font-weight: 700;
		color: var(--hue);
		font-variant-numeric: tabular-nums;
	}
	.bar {
		position: absolute;
		left: 0;
		bottom: -1px;
		height: 2px;
		width: calc(var(--f) * 100%);
		background: var(--hue);
	}
	.left.amber,
	.bar.amber {
		--hue: var(--palette-amber, #fbbf24);
	}
	.left.red,
	.bar.red {
		--hue: var(--palette-red, #f87171);
	}
	.play {
		position: relative;
		min-height: 0;
		padding: 18px 20px;
	}
	footer {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 16px;
		padding: 10px 20px 14px;
		border-top: 1px solid color-mix(in srgb, var(--fg) 8%, transparent);
	}
	.goal {
		margin: 0;
		padding: 14px 20px 0;
		font-size: 1.05rem;
		font-weight: 600;
		line-height: 1.35;
		color: var(--fg);
	}
	.tips {
		display: flex;
		flex: 1 1 300px;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
		margin: 0;
		font-size: var(--t-small, 0.85rem);
		color: var(--fg-muted);
	}
	.tips-label {
		margin-right: 2px;
		font-family: var(--mono);
		font-size: var(--t-micro, 0.68rem);
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--hue);
	}
	.tip {
		padding: 2px 9px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--fg) 6%, transparent);
		color: var(--fg);
		font-size: 0.78rem;
	}
	.keys {
		flex: 0 1 auto;
		margin: 0 0 0 auto;
		font-family: var(--mono);
		font-size: var(--t-micro, 0.68rem);
		color: var(--fg-muted);
		text-align: right;
	}
	.result {
		position: absolute;
		inset: 0;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 10px;
		padding: 24px;
		background: color-mix(in srgb, var(--bg) 82%, transparent);
		backdrop-filter: blur(3px);
		text-align: center;
	}
	.word {
		margin: 0;
		font-family: var(--sans-brand);
		font-size: 2rem;
		font-weight: 900;
		font-style: italic;
		letter-spacing: 0.04em;
		color: var(--palette-red, #f87171);
	}
	.word.stopped {
		color: var(--fg-muted);
	}
	.result.ok .word {
		color: var(--palette-green, #34d399);
	}
	.line {
		max-width: 46ch;
		margin: 0;
		font-size: 0.95rem;
		color: var(--fg);
	}
	/* What the shift made of a win: counted, done off-list, or refused. */
	.counted {
		margin: 0;
		padding: 4px 12px;
		border-radius: 999px;
		font-family: var(--mono);
		font-size: 0.78rem;
		letter-spacing: 0.02em;
		color: var(--fg-muted);
		background: color-mix(in srgb, var(--fg) 8%, transparent);
	}
	.counted.ok {
		color: var(--palette-emerald, #34d399);
		background: color-mix(in srgb, var(--palette-emerald, #34d399) 14%, transparent);
	}
	.counted.no {
		color: var(--palette-amber, #fbbf24);
		background: color-mix(in srgb, var(--palette-amber, #fbbf24) 14%, transparent);
	}
	.lesson {
		max-width: 52ch;
		margin: 4px 0 0;
		padding: 10px 14px;
		border-radius: var(--r-sm, 8px);
		background: color-mix(in srgb, var(--hue) 10%, transparent);
		font-size: 0.88rem;
		color: var(--fg);
	}
	.lesson b {
		color: var(--hue);
	}
	.result button {
		margin-top: 6px;
		padding: 8px 16px;
		border: 1px solid color-mix(in srgb, var(--hue) 50%, transparent);
		border-radius: 999px;
		background: color-mix(in srgb, var(--hue) 12%, transparent);
		color: var(--fg);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
</style>
