<script lang="ts">
	// A zone sealed off: its door taped across in red and white, padlocked,
	// stamped SEALED under the zone's name, with the badge reader beside it
	// blinking red because no badge opens it now.
	import { sceneClock } from './clock.svelte.js';

	interface Props {
		/** The zone's name, as the office calls it: "Server room". */
		zone: string;
	}
	let { zone }: Props = $props();
	const clock = sceneClock(() => undefined, 1600);
	const uid = $props.id();
	const on = $derived(clock.still || clock.phase < 0.55);
	const fit = $derived(Math.min(102, zone.length * 9.6));
</script>

<svg class="scene" viewBox="0 0 200 140" role="img" aria-label="{zone} is sealed off">
	<defs>
		<pattern id="tape-{uid}" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
			<rect width="12" height="12" class="tape-w" />
			<rect width="6" height="12" class="tape-r" />
		</pattern>
	</defs>
	<rect class="wall" width="200" height="140" />
	<rect class="floor" y="132" width="200" height="8" />

	<rect class="sign" x="44" y="3" width="112" height="21" rx="2" />
	<text class="zone" x="100" y="19.5" textLength={fit} lengthAdjust="spacingAndGlyphs">{zone.toUpperCase()}</text>

	<rect class="frame" x="56" y="27" width="88" height="107" />
	<rect class="door" x="62" y="31" width="76" height="103" />
	<rect class="glass" x="88" y="40" width="24" height="26" rx="1" />
	<rect class="handle" x="124" y="84" width="9" height="4" rx="2" />

	<g class="stamp" transform="translate(100 54) rotate(-8)">
		<rect x="-36" y="-12" width="72" height="24" rx="2" />
		<text x="0" y="6.5" textLength="60" lengthAdjust="spacingAndGlyphs">SEALED</text>
	</g>

	<g transform="translate(100 96)">
		<rect class="band" x="-66" y="-7" width="132" height="14" fill="url(#tape-{uid})" transform="rotate(-16)" />
		<rect class="band" x="-66" y="-7" width="132" height="14" fill="url(#tape-{uid})" transform="rotate(16)" />
		<path class="shackle" d="M-6,-6 v-5 a6,6 0 0 1 12,0 v5" />
		<rect class="padlock" x="-10" y="-6" width="20" height="16" rx="3" />
		<rect class="padlock-hole" x="-1.2" y="0" width="2.4" height="5" rx="1" />
	</g>

	<g transform="translate(160 66)">
		<rect class="reader" width="18" height="30" rx="3" />
		<circle class="led" class:on cx="9" cy="8" r="3.4" />
		{#if on}<circle class="glow" cx="9" cy="8" r="7" />{/if}
		<rect class="pad" x="4" y="16" width="10" height="9" rx="1.5" />
	</g>
</svg>

<style>
	.scene {
		display: block;
		width: 100%;
		height: auto;
	}
	.wall {
		fill: #161a20;
	}
	.floor {
		fill: #0e1115;
	}
	.sign {
		fill: #22272e;
		stroke: #3a4048;
	}
	.zone {
		font-family: var(--mono);
		font-size: 16px;
		font-weight: 700;
		text-anchor: middle;
		fill: #e9ece6;
	}
	.frame {
		fill: #3a4048;
	}
	.door {
		fill: #2a3038;
	}
	.glass {
		fill: #0f1a24;
		stroke: #4a525c;
	}
	.handle {
		fill: #9aa4ae;
	}
	.stamp rect {
		fill: color-mix(in srgb, var(--palette-red) 16%, #2a3038);
		stroke: var(--palette-red);
		stroke-width: 2.5;
	}
	.stamp text {
		font-family: var(--sans-brand, sans-serif);
		font-size: 17px;
		font-weight: 900;
		letter-spacing: 0.08em;
		text-anchor: middle;
		fill: var(--palette-red);
	}
	.tape-w {
		fill: #f4f5f1;
	}
	.tape-r {
		fill: #dc2626;
	}
	.band {
		stroke: rgba(0, 0, 0, 0.35);
		stroke-width: 0.6;
	}
	.shackle {
		fill: none;
		stroke: #c3cad2;
		stroke-width: 3;
	}
	.padlock {
		fill: #c9a24a;
		stroke: #8a6d2c;
	}
	.padlock-hole {
		fill: #15181c;
	}
	.reader {
		fill: #0b0d10;
		stroke: #3a4048;
	}
	.led {
		fill: #3a1515;
	}
	.led.on {
		fill: var(--palette-red);
	}
	.glow {
		fill: color-mix(in srgb, var(--palette-red) 25%, transparent);
	}
	.pad {
		fill: #23282e;
	}
</style>
