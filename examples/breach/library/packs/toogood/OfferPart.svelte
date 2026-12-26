<script lang="ts">
	// One part of an offer the student can inspect and flag. Tapping it shows
	// what inspecting it turns up, the way an app's own info popover would:
	// raw evidence, never the conclusion. Once the call is made, a red flag
	// says why under it.
	import type { Snippet } from 'svelte';
	import { Icon } from 'showcase';
	import Spot, { type SpotView } from '../../../minigames/parts/Spot.svelte';
	import type { OfferSpot } from './toogood.gen.js';

	let {
		spot,
		view,
		onclick,
		inspected = false,
		red,
		dark = false,
		children
	}: {
		spot: OfferSpot;
		view: SpotView;
		onclick: () => void;
		inspected?: boolean;
		/** Why it gives the scam away, shown once the call is made. */
		red?: string;
		/** On a dark screen. */
		dark?: boolean;
		children: Snippet;
	} = $props();
</script>

<Spot {view} {onclick}>{@render children()}</Spot>
{#if spot.reveal && inspected}
	<span class="reveal"><Icon name="info" size={12} />{spot.reveal}</span>
{/if}
{#if view.answered && red}<span class="red-why" class:dark>{red}</span>{/if}

<style>
	/* Inspected evidence reads like the app's own info popover. */
	.reveal {
		display: flex;
		gap: 6px;
		align-items: flex-start;
		margin: 2px 0 6px;
		padding: 6px 9px;
		border-radius: 8px;
		background: color-mix(in srgb, var(--palette-yellow) 15%, white);
		color: color-mix(in srgb, var(--palette-orange) 25%, black);
		font-size: 0.76rem;
		line-height: 1.4;
	}
	.reveal :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
	}
	.red-why {
		display: block;
		margin: 0 0 8px;
		font-size: 0.76rem;
		line-height: 1.4;
		color: color-mix(in srgb, var(--palette-rose) 50%, black);
	}
	.red-why.dark {
		color: color-mix(in srgb, var(--bad) 80%, white);
	}

</style>
