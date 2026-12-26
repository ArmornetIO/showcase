<script lang="ts" generics="T extends InspectItem">
	// One inspect round: the item drawn on its surface, the brief beside it,
	// the parts the player flags and the calls. The call goes up with
	// oncommit; once the verdict comes down, every real red flag shows, and
	// which calls were right. The brief reads on the left and the item sits on
	// the right, the way a lesson sits beside its exercise.
	import type { Snippet } from 'svelte';
	import { Icon } from 'showcase';
	import Calls, { type Call } from '../parts/Calls.svelte';
	import RedFlags from '../parts/RedFlags.svelte';
	import type { SpotView } from '../parts/Spot.svelte';
	import type { InspectAnswer, InspectVerdict, RoundProps } from '../round.js';
	import type { InspectItem, InspectPart } from '../rounds.gen.js';

	let {
		item,
		verdict,
		oncommit,
		calls,
		parts = [],
		flags = false,
		list = false,
		big = false,
		task,
		ready = true,
		notReady,
		noFlags,
		said,
		good,
		onlook,
		surface,
		tools,
		answered,
		aside,
		foot
	}: RoundProps<T, InspectAnswer, InspectVerdict> & {
		calls: Call[];
		parts?: InspectPart[];
		/** Whether the player flags parts before the call. */
		flags?: boolean;
		/** The calls are a list confirmed with Continue that stays up after. */
		list?: boolean;
		/** Bigger type and targets, for a player who has it read to them. */
		big?: boolean;
		task: string;
		/** False while the item needs a look first; the calls wait. */
		ready?: boolean;
		notReady?: string;
		/** Said after the call on an item with no red flags. */
		noFlags?: string;
		/** Said after the call in place of the red flags (a read-aloud round). */
		said?: string;
		/** Whether a part is a good sign, shown green after the call. */
		good?: (part: string) => boolean;
		/** A tap on the item when nothing is flagged (reads it again, at K-2). */
		onlook?: () => void;
		/** Draws the item; `spot` and `toggle` wire its flaggable parts, and a
		 *  control on the item itself can make a call with `decide`. */
		surface: Snippet<
			[
				{
					item: T;
					spot: (part: string) => SpotView;
					toggle: (part: string) => void;
					call: string | null;
					decide: (call: string) => void;
				}
			]
		>;
		/** The pack's own controls in the brief: a closer look, a check. */
		tools?: Snippet<[{ item: T; call: string | null }]>;
		/** What the brief shows after the call, in place of the red flags. */
		answered?: Snippet<[{ item: T; call: string; flagged: string[] }]>;
		/** The host's line before the calls: the hint. */
		aside?: Snippet;
		/** The host's controls under the brief: read aloud. */
		foot?: Snippet;
	} = $props();

	let flagged = $state<string[]>([]);
	let made = $state<string | null>(null);
	// Shown to the surface once judged, so nothing reveals ahead of the verdict.
	const call = $derived(verdict ? made : null);

	function toggle(part: string) {
		if (made !== null) return;
		if (!flags) return onlook?.();
		flagged = flagged.includes(part) ? flagged.filter((f) => f !== part) : [...flagged, part];
	}

	function decide(c: string) {
		if (made !== null || !ready) return;
		made = c;
		oncommit({ call: c, flagged });
	}

	const spot = (part: string): SpotView => ({
		flagged: flagged.includes(part),
		answered: !!verdict,
		red: !!verdict?.red[part],
		good: !!verdict && !!good?.(part)
	});
</script>

<div class="split" class:big>
	<div class="brief">
		{#if item.context}<p class="context"><Icon name="info" size={14} />{item.context}</p>{/if}
		{#if !verdict}
			<p class="task">{task}</p>
			{@render tools?.({ item, call })}
			{@render aside?.()}
		{:else if said !== undefined}
			<p class="task"><Icon name="hand" size={18} />{said}</p>
		{:else}
			{@render tools?.({ item, call })}
			{#if answered && call !== null}
				{@render answered({ item, call, flagged })}
			{:else}
				<RedFlags {parts} red={verdict.red} {flagged} none={noFlags} />
			{/if}
		{/if}
		{@render foot?.()}
		{#if !verdict || big || list}
			{#if !ready && notReady && !verdict}<p class="fine">{notReady}</p>{/if}
			<Calls
				{calls}
				{list}
				{big}
				disabled={!ready}
				made={verdict ? made : null}
				right={(c) => !!verdict?.calls.includes(c)}
				ondecide={decide}
			/>
		{/if}
	</div>
	<div class="device">
		{@render surface({ item, spot, toggle, call, decide })}
	</div>
</div>

<style>
	.split {
		display: grid;
		grid-template-columns: minmax(0, 0.85fr) minmax(0, 1fr);
		gap: 20px;
		align-items: stretch;
	}
	.brief {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	.device {
		align-self: start;
		min-width: 0;
	}
	.task {
		display: flex;
		gap: 8px;
		align-items: center;
		margin: 0;
		font-size: 0.95rem;
		line-height: 1.55;
	}
	.big .task {
		font-size: 1.2rem;
		font-weight: 700;
		line-height: 1.4;
	}
	.context {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		margin: 0;
		padding: 9px 12px;
		border-radius: var(--radius-control);
		background: var(--surface-strong);
		font-size: 0.85rem;
	}
	.fine {
		margin: auto 0 0;
		color: var(--fg-dim);
		font-size: 0.8rem;
	}
	@container player (max-width: 720px) {
		.split {
			grid-template-columns: 1fr;
		}
		.device {
			order: -1;
		}
	}
</style>
