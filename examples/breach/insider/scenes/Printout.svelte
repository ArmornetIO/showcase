<script lang="ts">
	// An uncollected printout sitting in the printer's tray, marked
	// CONFIDENTIAL. Secure feeds it through the shredder; use lifts it out and
	// reads it line by line.
	import { lerp, sceneClock, seg } from './clock.svelte.js';

	interface Props {
		act?: 'none' | 'secure' | 'use';
		/** A hold's progress, 0–1; leave it out and the scene plays on a loop. */
		progress?: number;
	}
	let { act = 'none', progress }: Props = $props();
	const clock = sceneClock(() => progress);
	const t = $derived(act === 'none' ? 0 : clock.t);
	const uid = $props.id();

	// The sheet's top-centre sits at (x, y); it is drawn 84 × 56 from there.
	const sheet = $derived.by(() => {
		if (act === 'secure') {
			const lift = seg(t, 0, 0.2);
			const move = seg(t, 0.2, 0.5);
			const feed = seg(t, 0.52, 0.9);
			return { x: lerp(68, 167, move), y: lerp(10 - lift * 6, 63 - 56 * 0.5, move) + feed * 30, s: lerp(1, 0.5, move), r: 0 };
		}
		if (act === 'use') {
			const lift = seg(t, 0, 0.35);
			return { x: lerp(68, 100, lift), y: lerp(10, 14, lift), s: lerp(1, 1.3, lift), r: lerp(0, -3, lift) };
		}
		return { x: 68, y: 10, s: 1, r: clock.still ? 0 : Math.sin(clock.phase * Math.PI * 2) * 0.6 };
	});
	const strips = $derived(act === 'secure' ? seg(t, 0.56, 1) : 0);
	const read = $derived(act === 'use' ? seg(t, 0.42, 1) : 0);
	const led = $derived(clock.still || clock.phase * 3 - Math.floor(clock.phase * 3) < 0.5);
</script>

<svg class="scene" viewBox="0 0 200 140" role="img" aria-label="A confidential printout left in the printer tray{act === 'secure' ? ', fed through the shredder' : act === 'use' ? ', picked up and read' : ''}">
	<clipPath id="slot-{uid}"><rect x="-50" y="-60" width="300" height="123" /></clipPath>
	<rect class="desk" x="0" y="112" width="200" height="28" />

	<!-- printer -->
	<rect class="body" x="12" y="62" width="112" height="50" rx="5" />
	<rect class="top" x="12" y="58" width="112" height="8" rx="3" />
	<rect class="tray" x="20" y="96" width="96" height="6" rx="2" />
	<circle class="led" class:on={led} cx="110" cy="76" r="2.6" />
	<rect class="panel" x="84" y="72" width="18" height="8" rx="1.5" />

	{#if act === 'secure'}
		<!-- shredder: the sheet goes in at the slot (y 63) and comes out as strips -->
		<rect class="body" x="140" y="58" width="54" height="16" rx="3" />
		<rect class="slot" x="146" y="62" width="42" height="2.5" rx="1" />
		<rect class="bin" x="142" y="74" width="50" height="62" rx="3" />
		<rect class="window" x="149" y="82" width="36" height="46" rx="2" />
		{#each [0, 1, 2, 3, 4, 5, 6] as i (i)}
			<rect class="strip" class:red={i === 1 || i === 4} x={151 + i * 4.8} y="82" width="3" height={strips * (30 + (i % 3) * 6)} />
		{/each}
	{/if}

	<g clip-path={act === 'use' ? undefined : `url(#slot-${uid})`}>
		<g transform="translate({sheet.x} {sheet.y}) rotate({sheet.r}) scale({sheet.s})">
			<rect class="paper" x="-42" y="0" width="84" height="56" rx="1" />
			<text class="stamp" x="0" y="16" textLength="76" lengthAdjust="spacingAndGlyphs">CONFIDENTIAL</text>
			{#each [0, 1, 2, 3] as i (i)}<rect class="line" x="-34" y={23 + i * 7} width={i === 3 ? 40 : 68} height="3" rx="1" />{/each}
			{#if read > 0}<rect class="reading" x="-38" y={lerp(20, 41, read)} width="76" height="9" rx="2" />{/if}
		</g>
	</g>

	{#if act === 'use'}
		<g class="eye" style:opacity={seg(t, 0.35, 0.5)} transform="translate(176 22)">
			<path d="M-14,0 q14,-12 28,0 q-14,12 -28,0 Z" />
			<circle r="4.5" />
		</g>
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
	.top {
		fill: #4a525c;
	}
	.tray {
		fill: #2a2f36;
	}
	.panel {
		fill: #1b1f25;
	}
	.led {
		fill: #2a3a2e;
	}
	.led.on {
		fill: var(--palette-green);
	}
	.slot {
		fill: #0b0d10;
	}
	.bin {
		fill: #2a2f36;
		stroke: #4a525c;
	}
	.window {
		fill: #0f1216;
	}
	.strip {
		fill: #e9ece6;
	}
	.strip.red {
		fill: #f3c4c4;
	}
	.paper {
		fill: #f4f5f1;
		stroke: #c3cad2;
	}
	.stamp {
		font-family: var(--sans-brand, sans-serif);
		font-size: 15px;
		font-weight: 900;
		letter-spacing: 0.04em;
		text-anchor: middle;
		fill: #c81e1e;
	}
	.line {
		fill: #9aa4ae;
	}
	.reading {
		fill: color-mix(in srgb, var(--palette-red) 35%, transparent);
	}
	.eye path {
		fill: none;
		stroke: var(--palette-red);
		stroke-width: 2.4;
		stroke-linejoin: round;
	}
	.eye circle {
		fill: var(--palette-red);
	}
</style>
