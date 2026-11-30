<script lang="ts">
	// One endpoint: the octagon in two layers, because a clipped box has no
	// edges left to draw a border on. The outer layer IS the rim, and its
	// brightness is how lit the endpoint is.
	import Icon, { type IconName } from '$lib/icons/Icon.svelte';
	import { ACCENT, octClip, rgba } from './kit.js';

	interface Props {
		x: number;
		y: number;
		r: number;
		icon?: IconName;
		glyph?: string;
		/** 0..1: how lit it is. */
		glow?: number;
		/** The rim's colour. */
		tint?: string;
	}
	let { x, y, r, icon, glyph, glow = 0, tint = ACCENT }: Props = $props();
	const clip = $derived(octClip(r));
</script>

<div class="node" style="left:{x}px; top:{y}px; width:{2 * r}px; height:{2 * r}px; --clip:{clip};">
	<div
		class="rim"
		style="background:{rgba(tint, 0.2 + glow * 0.55)}; filter:drop-shadow(0 0 {(4 + glow * 18).toFixed(0)}px {rgba(
			tint,
			glow * 0.45
		)});"
	>
		<div class="face" style="color:{rgba(tint, 0.5 + glow * 0.5)}">
			{#if icon}
				<Icon name={icon} size={r * 0.78} strokeWidth={1.6} />
			{:else}
				<span class="glyph">{glyph}</span>
			{/if}
		</div>
	</div>
</div>

<style>
	.node {
		position: absolute;
		transform: translate(-50%, -50%);
	}
	.rim,
	.face {
		position: absolute;
		inset: 0;
		clip-path: var(--clip);
	}
	.face {
		inset: 1.5px;
		display: grid;
		place-items: center;
		background: linear-gradient(160deg, #10201e, #0a1312);
	}
	.glyph {
		font-family: var(--mono);
		font-size: 12px;
		font-weight: 500;
		letter-spacing: 0.08em;
	}
</style>
