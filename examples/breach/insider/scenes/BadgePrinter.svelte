<script lang="ts">
	// Getting a badge reissued at reception: a blank card leaves the hopper,
	// passes under the print head (photo first, then the name), and pops out
	// finished; the lost badge beside it is stamped VOID so it no longer opens
	// anything.
	import { clamp01, lerp, sceneClock, seg } from './clock.svelte.js';

	interface Props {
		/** A hold's progress, 0–1; leave it out and the scene plays on a loop. */
		progress?: number;
		/** The name printed on the badge. */
		holder?: string;
	}
	let { progress, holder = 'Sam Reyes' }: Props = $props();
	const clock = sceneClock(() => progress, 5200);
	const t = $derived(clock.t);
	const uid = $props.id();

	const HEAD = 118;
	const CW = 70;
	const CH = 40;
	const TRACK = 82;
	const feed = $derived(seg(t, 0.05, 0.68));
	const pop = $derived(seg(t, 0.7, 0.84));
	const cardX = $derived(lerp(150, 40, feed));
	/** How much of the card, from its left edge, has passed under the head. */
	const printed = $derived(clamp01((HEAD - cardX) / CW) * CW);
	const printing = $derived(t > 0.05 && t < 0.68);
	const blink = $derived(clock.still || clock.phase * 6 - Math.floor(clock.phase * 6) < 0.5);
	const fit = $derived(Math.min(40, holder.length * 5.2));
</script>

{#snippet face(name: string, shown: number, id: string)}
	<clipPath {id}><rect x="0" y="0" width={shown} height={CH} /></clipPath>
	<rect class="card" width={CW} height={CH} rx="3" />
	<g clip-path="url(#{id})">
		<rect class="band" width={CW} height="7" rx="3" />
		<rect class="photo" x="4" y="11" width="19" height="25" rx="1.5" />
		<circle class="person" cx="13.5" cy="20" r="5" />
		<path class="person" d="M5.5,36 q8,-11 16,0 Z" />
		{#if name}<text class="name" x="27" y="24" textLength={fit} lengthAdjust="spacingAndGlyphs">{name}</text>{:else}<rect class="role" x="27" y="17" width="34" height="5" rx="1" />{/if}
		<rect class="role" x="27" y="29" width="28" height="3" rx="1" />
	</g>
{/snippet}

<svg class="scene" viewBox="0 0 200 140" role="img" aria-label="A new ID badge for {holder} printing at reception, and the old badge marked void">
	<rect class="desk" x="0" y="122" width="200" height="18" />

	<!-- the old badge, lost or lifted, voided once the new one exists -->
	<g transform="translate(8 4)">
		<g class="old">{@render face('', CW, `old-${uid}`)}</g>
		<g class="void" style:opacity={seg(t, 0.84, 0.92)} transform="translate({CW / 2} {CH / 2}) rotate(-14) scale({lerp(1.7, 1, seg(t, 0.84, 0.94))})">
			<rect x="-28" y="-11" width="56" height="22" rx="2" />
			<text x="0" y="6" textLength="44" lengthAdjust="spacingAndGlyphs">VOID</text>
		</g>
	</g>

	<!-- printer: the card runs along the track from the hopper, under the head -->
	<rect class="body" x="18" y={TRACK + 6} width="170" height={122 - TRACK - 6} rx="5" />
	<rect class="track" x="18" y={TRACK} width="170" height="7" rx="2" />
	<rect class="slot" x="30" y="104" width="70" height="4" rx="2" />
	<circle class="led" class:on={printing && blink} cx="174" cy="106" r="2.8" />

	{#if pop === 0}
		<g transform="translate({cardX} {TRACK - CH})">{@render face(holder, printed, `new-${uid}`)}</g>
	{/if}
	<rect class="hopper" x="146" y="40" width="56" height="44" rx="3" />
	<rect class="hopper-lip" x="146" y="40" width="56" height="6" rx="2" />
	<rect class="post" x={HEAD - 8} y="40" width="5" height="44" />
	<rect class="post" x={HEAD + 6} y="40" width="5" height="44" />
	<rect class="head" x={HEAD - 10} y="36" width="23" height="9" rx="2" />
	{#if printing}<rect class="ink" x={HEAD - 1} y="45" width="3" height={TRACK - 45} />{/if}

	<!-- the finished badge pops out to the front -->
	{#if pop > 0}
		<g transform="translate({lerp(cardX, 12, pop)} {lerp(TRACK - CH, 70, pop)}) scale({lerp(1, 1.35, pop)})">{@render face(holder, CW, `done-${uid}`)}</g>
	{/if}
</svg>

<style>
	.scene {
		display: block;
		width: 100%;
		height: auto;
	}
	.desk {
		fill: #2b2620;
	}
	.body {
		fill: #3a4048;
		stroke: #4a525c;
	}
	.track {
		fill: #4a525c;
	}
	.slot {
		fill: #1b1f25;
	}
	.hopper {
		fill: #2a2f36;
		stroke: #4a525c;
	}
	.hopper-lip {
		fill: #e9ece6;
	}
	.post,
	.head {
		fill: #23282e;
		stroke: #4a525c;
	}
	.ink {
		fill: color-mix(in srgb, var(--accent) 45%, transparent);
	}
	.led {
		fill: #2a3a2e;
	}
	.led.on {
		fill: var(--palette-green);
	}
	.card {
		fill: #f4f5f1;
		stroke: #9aa4ae;
		stroke-width: 0.8;
	}
	.band {
		fill: var(--accent);
	}
	.photo {
		fill: #c9d2da;
	}
	.person {
		fill: #6b7d8f;
	}
	.name {
		font-family: var(--sans-brand, sans-serif);
		font-size: 10px;
		font-weight: 800;
		fill: #15181c;
	}
	.role {
		fill: #9aa4ae;
	}
	.old {
		opacity: 0.6;
	}
	.void rect {
		fill: color-mix(in srgb, var(--palette-red) 18%, transparent);
		stroke: var(--palette-red);
		stroke-width: 2.5;
	}
	.void text {
		font-family: var(--sans-brand, sans-serif);
		font-size: 16px;
		font-weight: 900;
		letter-spacing: 0.1em;
		text-anchor: middle;
		fill: var(--palette-red);
	}
</style>
