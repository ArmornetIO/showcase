<script lang="ts">
	// The playing tour on the page: a steady dim with a cut-out round the step's
	// element, and a caption card docked in a corner with the way on.
	// Fixed-position and never portalled, so it works in the injected dev
	// console's shadow root too. Marked with the dev cog's attribute so its
	// inspector never captures it.
	import { untrack } from 'svelte';
	import { DEVCOG_ATTR } from '../devcog/qa/nits.svelte.js';
	import type { TourPlayback, TourRect } from './playback.svelte.js';

	let { playback }: { playback: TourPlayback } = $props();

	const uid = $props.id();
	const devcog = { [DEVCOG_ATTR]: '' };
	const MARGIN = 20;
	const PAD = 4;

	const playing = $derived(playback.playing);
	const step = $derived(playback.current);
	const rect = $derived(playback.rect);
	const ghost = $derived(playback.missing ? playback.ghost : null);
	const comparing = $derived(playback.comparing);
	const navigating = $derived(playback.navigating);
	const total = $derived(playing?.tour.steps.length ?? 0);
	// What is on screen, not what was chosen: a held peek shows the other side.
	const showingAfter = $derived(playback.peeking ? !playback.after : playback.after);
	const modes = $derived(comparing?.modes ?? []);
	const stepKey = $derived(playing ? `${playing.tour.name}\u0000${playing.step}` : '');

	const pathname = (path: string) => new URL(path, location.href).pathname;
	const nextPage = $derived.by(() => {
		if (!playing || !step) return null;
		const next = playing.tour.steps[playing.step + 1];
		return next && pathname(next.path) !== pathname(step.path) ? pathname(next.path) : null;
	});

	// The cut-out shrinks to a point where the element was, rather than
	// vanishing, so a missing element dims the whole page without a strobe.
	let lastRect: TourRect | null = null;
	const box = $derived.by(() => {
		if (rect) {
			lastRect = rect;
			return {
				top: rect.top - PAD,
				left: rect.left - PAD,
				width: rect.width + PAD * 2,
				height: rect.height + PAD * 2
			};
		}
		const r = lastRect;
		const top = r ? r.top + r.height / 2 : innerHeight / 2;
		const left = r ? r.left + r.width / 2 : innerWidth / 2;
		return { top, left, width: 0, height: 0 };
	});

	// --- Docking: the card's corner is picked once per step, so Before/After,
	// a remount or a scroll never moves it out from under the cursor.
	type Corner = { top: boolean; right: boolean };
	let corner = $state<Corner>({ top: false, right: true });
	let dockedKey = $state('');
	const docked = $derived(dockedKey === stepKey);
	let landed = { key: '', at: 0 };
	let cardEl = $state<HTMLElement | null>(null);
	let primaryEl = $state<HTMLButtonElement | null>(null);
	let cardW = $state(320);
	let cardH = $state(160);

	function insetRight(): number {
		if (!cardEl) return 0;
		return parseFloat(getComputedStyle(cardEl).getPropertyValue('--tour-inset-right')) || 0;
	}

	function inView(r: TourRect): boolean {
		return (
			r.top >= 0 && r.left >= 0 && r.top + r.height <= innerHeight && r.left + r.width <= innerWidth
		);
	}

	function cardBox(c: Corner, inset: number): TourRect {
		const left = c.right ? innerWidth - inset - MARGIN - cardW : MARGIN;
		const top = c.top ? MARGIN : innerHeight - MARGIN - cardH;
		return { top, left, width: cardW, height: cardH };
	}

	function overlaps(a: TourRect, b: TourRect): boolean {
		return (
			a.left < b.left + b.width &&
			b.left < a.left + a.width &&
			a.top < b.top + b.height &&
			b.top < a.top + a.height
		);
	}

	function dock(key: string, target: TourRect | null): void {
		const inset = insetRight();
		let pick: Corner = { top: false, right: true };
		if (target) {
			const cx = target.left + target.width / 2;
			const cy = target.top + target.height / 2;
			pick = { top: cy > innerHeight * 0.6, right: cx < (innerWidth - inset) / 2 };
			// The preferred corner first, then its neighbours: never cover what the step is about.
			const order: Corner[] = [
				pick,
				{ top: pick.top, right: !pick.right },
				{ top: !pick.top, right: pick.right },
				{ top: !pick.top, right: !pick.right }
			];
			pick = order.find((c) => !overlaps(cardBox(c, inset), target)) ?? pick;
		}
		corner = pick;
		dockedKey = key;
	}

	$effect(() => {
		const key = stepKey;
		if (!key || dockedKey === key) return;
		// The card stays where it was while the page changes under it.
		if (navigating) {
			landed = { key: '', at: 0 };
			return;
		}
		if (landed.key !== key) landed = { key, at: performance.now() };
		const r = rect;
		if (r && inView(r)) {
			untrack(() => dock(key, r));
			return;
		}
		// Still scrolling into view, or not found: settle on what is known by the deadline.
		const wait = Math.max(0, landed.at + (r ? 700 : 250) - performance.now());
		const t = setTimeout(() => dock(key, playback.rect ?? playback.ghost), wait);
		return () => clearTimeout(t);
	});

	$effect(() => {
		if (docked && stepKey) untrack(() => primaryEl?.focus({ preventScroll: true }));
	});

	const sentence = (s: string) => (/[.!?…]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
	const announce = $derived(
		playing && step
			? `Step ${playing.step + 1} of ${total}. ${sentence(step.label || 'No caption')}` +
					(comparing ? ` Showing ${showingAfter ? 'After' : 'Before'}.` : '')
			: ''
	);

	// --- Keyboard. Escape is not ours: the dev cog and the app own it.
	let peeked = false;

	// The spotlight helps a viewer find the step and gets in the way of a
	// reviewer reading the page, in Split most of all. The choice is kept for the
	// tab, so turning it off once holds for the rest of the review.
	const DIM_KEY = 'tour:dim';
	let dim = $state(readDim());
	function readDim(): boolean {
		try {
			return sessionStorage.getItem(DIM_KEY) !== 'off';
		} catch {
			return true;
		}
	}
	function toggleDim(): void {
		dim = !dim;
		try {
			sessionStorage.setItem(DIM_KEY, dim ? 'on' : 'off');
		} catch {
			/* no storage: the choice lasts this page */
		}
	}

	function ignore(e: KeyboardEvent): boolean {
		if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return true;
		const t = e.composedPath()[0];
		return (
			t instanceof HTMLElement &&
			(t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
		);
	}

	// Space on a control outside the card belongs to that control.
	function spaceIsOurs(e: KeyboardEvent): boolean {
		const t = e.composedPath()[0];
		if (!(t instanceof Element) || cardEl?.contains(t)) return true;
		return !t.closest(
			'button, a[href], summary, [role="button"], [role="checkbox"], [role="switch"]'
		);
	}

	function onKeydown(e: KeyboardEvent): void {
		if (!playing || ignore(e)) return;
		const key = e.key.toLowerCase();
		if (e.key === 'ArrowRight') {
			if (!playback.isLast) playback.next();
		} else if (e.key === 'ArrowLeft') {
			if (playing.step > 0) playback.prev();
		} else if (key === 'd') {
			toggleDim();
		} else if (comparing && key === 'b') {
			pickSide(false);
		} else if (comparing && key === 'a') {
			pickSide(true);
		} else if (comparing && e.key === ' ' && spaceIsOurs(e)) {
			// Prevented even on repeat: a focused card button would otherwise click on release.
			if (!e.repeat && !peeked) {
				peeked = true;
				playback.peek(true);
			}
		} else return;
		e.preventDefault();
	}

	function onKeyup(e: KeyboardEvent): void {
		if (e.key !== ' ' || !peeked) return;
		peeked = false;
		playback.peek(false);
		e.preventDefault();
	}

	function release(): void {
		if (!peeked) return;
		peeked = false;
		playback.peek(false);
	}

	function pickSide(after: boolean): void {
		if (playback.mode !== 'flip') playback.setMode('flip');
		playback.setAfter(after);
	}

	function toggleMode(mode: 'split' | 'overlay'): void {
		playback.setMode(playback.mode === mode ? 'flip' : mode, playback.amount);
	}
</script>

<svelte:window onkeydown={onKeydown} onkeyup={onKeyup} onblur={release} />

{#if playing && step}
	<div
		{...devcog}
		class="tour-cut"
		class:found={!!rect}
		class:undimmed={!dim}
		style="top:{box.top}px;left:{box.left}px;width:{box.width}px;height:{box.height}px;"
		aria-hidden="true"
	></div>
	{#if ghost}
		<div
			{...devcog}
			class="tour-ghost"
			style="top:{ghost.top - PAD}px;left:{ghost.left - PAD}px;width:{ghost.width +
				PAD * 2}px;height:{ghost.height + PAD * 2}px;"
			aria-hidden="true"
		>
			<span {...devcog} class="tour-ghost-tag"
				>{comparing && !showingAfter ? 'not in Before' : 'not on this page'}</span
			>
		</div>
	{/if}

	<div {...devcog} class="tour-live" aria-live="polite" aria-atomic="true">{announce}</div>

	<div
		{...devcog}
		bind:this={cardEl}
		bind:offsetWidth={cardW}
		bind:offsetHeight={cardH}
		class="tour-card"
		class:top={corner.top}
		class:right={corner.right}
		class:settling={!docked && !navigating}
		role="dialog"
		aria-modal="false"
		aria-labelledby="{uid}-title"
		aria-describedby="{uid}-caption"
	>
		<div {...devcog} class="tour-head">
			<span {...devcog} class="tour-count">{playing.step + 1}/{total}</span>
			<span {...devcog} class="tour-name" id="{uid}-title">{playing.tour.name}</span>
			<!-- In the head, not beside the buttons: the card keeps its size while a peek is held. -->
			{#if playback.peeking}
				<span {...devcog} class="tour-peek">peeking {showingAfter ? 'After' : 'Before'}</span>
			{/if}
			<button
				{...devcog}
				type="button"
				class="tour-spot"
				aria-pressed={dim}
				title="Dim everything but the step (D)"
				onclick={toggleDim}>◐ Spotlight {dim ? 'on' : 'off'}</button
			>
			<button
				{...devcog}
				type="button"
				class="tour-x"
				onclick={() => playback.stop(false)}
				aria-label="End tour">✕</button
			>
		</div>

		<p {...devcog} class="tour-label" id="{uid}-caption">
			{#if step.label}{step.label}{:else}<i>No caption</i>{/if}
		</p>

		{#if comparing}
			<div {...devcog} class="tour-compare" role="group" aria-labelledby="{uid}-cmp">
				<span {...devcog} class="tour-compare-label" id="{uid}-cmp" title={comparing.label}
					>{comparing.label}</span
				>
				<div {...devcog} class="tour-seg">
					<button
						{...devcog}
						type="button"
						aria-pressed={playback.mode === 'flip' && !playback.after}
						onclick={() => pickSide(false)}>Before</button
					>
					<button
						{...devcog}
						type="button"
						aria-pressed={playback.mode === 'flip' && playback.after}
						onclick={() => pickSide(true)}>After</button
					>
					{#if modes.includes('split')}
						<button
							{...devcog}
							type="button"
							class="tour-mode"
							aria-pressed={playback.mode === 'split'}
							onclick={() => toggleMode('split')}>Split</button
						>
					{/if}
					{#if modes.includes('overlay')}
						<button
							{...devcog}
							type="button"
							class="tour-mode"
							aria-pressed={playback.mode === 'overlay'}
							onclick={() => toggleMode('overlay')}>Overlay</button
						>
					{/if}
				</div>
				<!-- Reserved while flipping, so choosing Split does not shift Before/After. -->
				{#if modes.length}
					<input
						{...devcog}
						type="range"
						class:idle={playback.mode === 'flip'}
						disabled={playback.mode === 'flip'}
						min="0"
						max="100"
						class="tour-amount"
						aria-label={playback.mode === 'split' ? 'Divider position' : 'After opacity'}
						value={Math.round(playback.amount * 100)}
						oninput={(e) => playback.setMode(playback.mode, e.currentTarget.valueAsNumber / 100)}
					/>
				{/if}
			</div>
		{/if}

		<div {...devcog} class="tour-dots" role="group" aria-label="Steps">
			{#each playing.tour.steps as s, i (i)}
				<button
					{...devcog}
					type="button"
					class="tour-dot"
					aria-label="Step {i + 1}{s.label ? `: ${s.label}` : ''}"
					aria-current={i === playing.step ? 'step' : undefined}
					onclick={() => playback.goTo(i)}
				></button>
			{/each}
		</div>

		<div {...devcog} class="tour-nav">
			<button
				{...devcog}
				type="button"
				disabled={playing.step === 0}
				onclick={() => playback.prev()}>‹ Prev</button
			>
			{#if nextPage && !navigating}
				<span {...devcog} class="tour-next" title={nextPage}>Next: {nextPage}</span>
			{/if}
			<!-- One button, so the focus target survives the last step turning Next into Done. -->
			<button
				{...devcog}
				bind:this={primaryEl}
				type="button"
				class="primary"
				onclick={() => (playback.isLast ? playback.stop(true) : playback.next())}
				>{playback.isLast ? 'Done' : 'Next ›'}</button
			>
		</div>

		<!-- Status takes the hint's line rather than adding one: the card's height holds. -->
		{#if navigating}
			<p {...devcog} class="tour-foot">Going to {navigating}…</p>
		{:else if playback.missing && !ghost}
			<p {...devcog} class="tour-foot warn">
				{comparing && !showingAfter ? 'Not in Before' : 'Not on this page'}
			</p>
		{:else}
			<p {...devcog} class="tour-foot" aria-hidden="true">
				← → steps{#if comparing}&nbsp;· B/A · Space peek{/if} · D spotlight
			</p>
		{/if}
	</div>
{/if}

<style>
	.tour-cut {
		position: fixed;
		z-index: 9994;
		pointer-events: none;
		border: 2px solid transparent;
		border-radius: 6px;
		box-shadow: 0 0 0 200vmax var(--tour-dim, rgba(0, 0, 0, 0.45));
		transition:
			top 180ms ease-out,
			left 180ms ease-out,
			width 180ms ease-out,
			height 180ms ease-out,
			border-color 180ms ease-out;
		animation: tour-fade 180ms ease-out;
	}
	.tour-cut.found {
		border-color: var(--accent, #5eead4);
		box-shadow:
			0 0 0 200vmax var(--tour-dim, rgba(0, 0, 0, 0.45)),
			0 0 18px rgba(94, 234, 212, 0.35);
	}
	.tour-cut.undimmed {
		box-shadow: none;
	}
	.tour-cut.found.undimmed {
		box-shadow: 0 0 18px rgba(94, 234, 212, 0.35);
	}
	.tour-spot {
		padding: 1px 7px;
		border-radius: 999px;
		font-size: 0.6rem;
		letter-spacing: 0.04em;
		white-space: nowrap;
	}
	.tour-spot[aria-pressed='true'] {
		color: var(--accent, #5eead4);
		border-color: color-mix(in srgb, var(--accent, #5eead4) 60%, transparent);
	}
	.tour-ghost {
		position: fixed;
		z-index: 9995;
		pointer-events: none;
		border: 2px dashed var(--palette-amber, #fcd34d);
		border-radius: 6px;
		animation: tour-fade 180ms ease-out;
	}
	.tour-ghost-tag {
		position: absolute;
		top: -2px;
		left: -2px;
		transform: translateY(-100%);
		padding: 1px 6px;
		border-radius: 4px 4px 0 0;
		background: var(--palette-amber, #fcd34d);
		color: var(--bg, #0a0f1a);
		font-family: var(--mono, monospace);
		font-size: 0.62rem;
		white-space: nowrap;
	}
	.tour-live {
		position: fixed;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.tour-card {
		position: fixed;
		z-index: 9996;
		bottom: 20px;
		left: 20px;
		width: 320px;
		max-width: calc(100vw - var(--tour-inset-right, 0px) - 40px);
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 10px 12px;
		border: 1px solid var(--accent, #5eead4);
		border-radius: 8px;
		background: var(--surface, #0f1520);
		color: var(--fg, #e5e7eb);
		font-family: var(--mono, monospace);
		font-size: 0.72rem;
		box-shadow: 0 8px 28px rgba(0, 0, 0, 0.5);
		transition: opacity 160ms ease-out;
	}
	.tour-card.top {
		top: 20px;
		bottom: auto;
	}
	.tour-card.right {
		left: auto;
		right: calc(var(--tour-inset-right, 0px) + 20px);
	}
	/* Hidden, not moved, while the step settles: it appears once, where it stays. */
	.tour-card.settling {
		opacity: 0;
		pointer-events: none;
		transition: none;
	}
	.tour-head {
		display: flex;
		align-items: center;
		gap: 8px;
		color: var(--fg-dim, #94a3b8);
		font-size: 0.62rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}
	.tour-count {
		color: var(--accent, #5eead4);
	}
	.tour-name {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.tour-label {
		margin: 0;
		font-family: var(--sans, system-ui, sans-serif);
		font-size: 0.82rem;
		line-height: 1.4;
	}
	.tour-compare {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.tour-compare-label {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--fg-dim, #94a3b8);
		font-size: 0.62rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.tour-seg {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 4px;
	}
	.tour-seg button[aria-pressed='true'] {
		color: var(--bg, #0a0f1a);
		background: var(--accent, #5eead4);
		border-color: var(--accent, #5eead4);
	}
	.tour-peek {
		color: var(--palette-amber, #fcd34d);
		font-size: 0.62rem;
	}
	.tour-amount {
		width: 100%;
		margin: 0;
		accent-color: var(--accent, #5eead4);
	}
	.tour-amount.idle {
		visibility: hidden;
	}
	.tour-dots {
		display: flex;
		flex-wrap: wrap;
		gap: 2px;
	}
	button.tour-dot {
		width: 14px;
		height: 14px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		display: grid;
		place-items: center;
	}
	.tour-dot::before {
		content: '';
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--border, #263042);
	}
	.tour-dot:hover::before {
		background: var(--fg-dim, #94a3b8);
	}
	.tour-dot[aria-current='step']::before {
		width: 8px;
		height: 8px;
		background: var(--accent, #5eead4);
	}
	.tour-nav {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}
	.tour-next {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		text-align: right;
		color: var(--fg-dim, #94a3b8);
		font-size: 0.62rem;
	}
	.tour-foot {
		margin: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--fg-dim, #94a3b8);
		font-size: 0.62rem;
	}
	.tour-foot.warn {
		color: var(--palette-amber, #fcd34d);
	}
	button {
		font: inherit;
		color: var(--fg-muted, #cbd5e1);
		background: transparent;
		border: 1px solid var(--border, #263042);
		border-radius: 4px;
		padding: 3px 8px;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.4;
		cursor: default;
	}
	button:focus-visible {
		outline: 2px solid var(--accent, #5eead4);
		outline-offset: 1px;
	}
	button.primary {
		color: var(--accent, #5eead4);
		border-color: var(--accent, #5eead4);
	}
	.tour-x {
		border: 0;
		padding: 0 2px;
	}
	@keyframes tour-fade {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.tour-cut,
		.tour-ghost,
		.tour-card {
			transition: none;
			animation: none;
		}
	}
</style>
