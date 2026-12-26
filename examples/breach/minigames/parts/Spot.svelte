<script lang="ts" module>
	/** How one part of an item stands: flagged by the student, and once the
	 *  call is made, whether it really was a red flag. */
	export interface SpotView {
		flagged: boolean;
		answered: boolean;
		red: boolean;
		/** A good sign, for a game that marks those too. */
		good?: boolean;
	}
</script>

<script lang="ts">
	// A part of the thing being inspected that the student can flag. Before the
	// call the student's own flags are amber; after it every real red flag shows
	// in rose, and a flag on something harmless goes dashed. The surface draws
	// what is inside; this is only the frame and the mark.
	import type { Snippet } from 'svelte';
	import { Icon } from 'showcase';

	let {
		view,
		onclick,
		label,
		onhover,
		children
	}: {
		view: SpotView;
		onclick: () => void;
		/** For a part with no text of its own, like a photo. */
		label?: string;
		/** A link shows where it goes while pointed at. */
		onhover?: (on: boolean) => void;
		children: Snippet;
	} = $props();
</script>

<button
	class="spot"
	class:flagged={!view.answered && view.flagged}
	class:shown={view.answered}
	class:bad={view.answered && view.red}
	class:wrong={view.answered && !view.red && view.flagged}
	class:good={view.answered && view.good}
	type="button"
	aria-label={label}
	aria-pressed={view.answered ? undefined : view.flagged}
	{onclick}
	onmouseenter={() => onhover?.(true)}
	onmouseleave={() => onhover?.(false)}
	onfocus={() => onhover?.(true)}
	onblur={() => onhover?.(false)}
>
	{@render children()}
	{#if view.answered && view.good}
		<span class="mark got"><Icon name="check" size={11} strokeWidth={2.4} /></span>
	{:else if view.answered && view.red}
		<span class="mark" class:got={view.flagged}
			><Icon name={view.flagged ? 'check' : 'flag'} size={11} strokeWidth={2.4} /></span
		>
	{:else if !view.answered && view.flagged}
		<span class="mark mine"><Icon name="flag" size={11} strokeWidth={2.4} /></span>
	{/if}
</button>

<style>
	.spot {
		position: relative;
		display: flex;
		align-items: center;
		gap: 8px;
		max-width: 100%;
		padding: 6px 9px;
		border-radius: var(--radius-control);
		border: 1px dashed transparent;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.spot:hover {
		border-color: var(--border-strong);
	}
	.flagged {
		border: 1px solid var(--palette-amber);
		background: color-mix(in srgb, var(--palette-amber) 9%, transparent);
	}
	.shown {
		cursor: default;
	}
	.shown:hover {
		border-color: transparent;
	}
	.bad,
	.bad:hover {
		border: 1px solid color-mix(in srgb, var(--bad) 60%, transparent);
		background: color-mix(in srgb, var(--bad) 9%, transparent);
	}
	.wrong,
	.wrong:hover {
		border: 1px dashed var(--border-strong);
	}
	.good,
	.good:hover {
		border: 1px solid color-mix(in srgb, var(--good) 60%, transparent);
		background: color-mix(in srgb, var(--good) 9%, transparent);
	}
	.good.wrong {
		border-style: dashed;
	}
	.mark {
		position: absolute;
		top: -7px;
		right: -7px;
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: var(--bad);
		color: var(--text-onaccent);
	}
	.got {
		background: var(--good);
	}
	.mine {
		background: var(--palette-amber);
	}
</style>
