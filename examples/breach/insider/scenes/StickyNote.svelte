<script lang="ts">
	// A password on a sticky note, stuck to the monitor beside a login box.
	// The password is the kind people really write down: a pet's name and the
	// year. Secure peels it off and bins it; use snaps a photo of it.
	import Monitor from './Monitor.svelte';
	import { lerp, sceneClock, seg } from './clock.svelte.js';

	interface Props {
		password?: string;
		act?: 'none' | 'secure' | 'use';
		/** A hold's progress, 0–1; leave it out and the scene plays on a loop. */
		progress?: number;
	}
	let { password = 'Fluffy2026!', act = 'none', progress }: Props = $props();
	const clock = sceneClock(() => progress);
	const t = $derived(act === 'none' ? 0 : clock.t);
	const wave = $derived(Math.sin(clock.phase * Math.PI * 2));

	// Squeeze long passwords to fit the note rather than run off it.
	const fit = $derived(Math.min(72, password.length * 8.6));

	const note = $derived.by(() => {
		if (act === 'secure') {
			const peel = seg(t, 0, 0.25);
			const fly = seg(t, 0.25, 0.7);
			const drop = seg(t, 0.7, 0.92);
			// Crumpled small enough to sit inside the bin once it drops.
			return {
				x: lerp(150, 176, fly),
				y: lerp(lerp(30, 26, peel), 84, fly) + drop * 28,
				r: lerp(lerp(5, -10, peel), 4, fly),
				s: lerp(1, 0.28, fly)
			};
		}
		return { x: 150, y: 30, r: 5 + (act === 'none' ? wave * 1.4 : 0), s: 1 };
	});
	const phone = $derived.by(() => {
		const inn = seg(t, 0, 0.35);
		const down = seg(t, 0.75, 1);
		return { x: lerp(232, 80, inn), y: lerp(124, 84, inn) + down * 8, r: lerp(24, 16, inn) };
	});
	const flash = $derived(act === 'use' ? Math.max(0, 1 - Math.abs(t - 0.6) / 0.06) * 0.7 : 0);
	const shot = $derived(act === 'use' && t >= 0.6);
	const caret = $derived(clock.still || clock.phase * 4 - Math.floor(clock.phase * 4) < 0.5);
</script>

<svg class="scene" viewBox="0 0 200 140" role="img" aria-label="A password written on a sticky note stuck to a monitor{act === 'secure' ? ', peeled off and binned' : act === 'use' ? ', photographed with a phone' : ''}">
	<rect class="desk" x="0" y="117" width="200" height="23" />
	<Monitor x={6} y={8} w={150} h={92}>
		{#snippet children({ w })}
			<circle class="ui" cx={w / 2} cy="22" r="9" />
			<rect class="ui" x={w / 2 - 22} y="35" width="44" height="4" rx="2" />
			<rect class="field" x={w / 2 - 32} y="44" width="64" height="12" rx="2" />
			{#each [0, 1, 2, 3, 4, 5] as i (i)}<circle class="dot" cx={w / 2 - 25 + i * 7} cy="50" r="1.8" />{/each}
			{#if caret}<rect class="caret" x={w / 2 + 18} y="46" width="1.5" height="8" />{/if}
			<rect class="btn" x={w / 2 - 18} y="62" width="36" height="9" rx="2" />
		{/snippet}
	</Monitor>

	{#if act === 'secure'}
		<g class="bin-back"><path d="M160,104 H192 L188,138 H164 Z" /></g>
	{/if}

	<g transform="translate({note.x} {note.y}) rotate({note.r}) scale({note.s})">
		<rect class="shadow" x="-40" y="3" width="84" height="66" rx="2" />
		<rect class="note" x="-42" y="0" width="84" height="66" rx="2" />
		<rect class="glue" x="-42" y="0" width="84" height="10" rx="2" />
		<text class="hand" x="0" y="40" textLength={fit} lengthAdjust="spacingAndGlyphs">{password}</text>
		<path class="ink" d="M-30,47 q15,4 30,0 t30,0" />
	</g>

	{#if act === 'secure'}
		<path class="bin" d="M158,104 H194 M160,106 L164,138 H188 L192,106" />
		<rect class="bin-front" x="161" y="106" width="30" height="32" rx="2" />
		<path class="bin-rib" d="M170,112 V132 M176,112 V132 M182,112 V132" />
		<g class="ok" style:opacity={seg(t, 0.9, 1)}>
			<circle cx="176" cy="96" r="8" />
			<path d="M172,96 l3,3 l5,-6" />
		</g>
	{/if}

	{#if act === 'use'}
		<g transform="translate({phone.x} {phone.y}) rotate({phone.r})">
			<rect class="phone" x="-22" y="-40" width="44" height="80" rx="6" />
			<rect class="lens-view" x="-18" y="-34" width="36" height="62" rx="2" />
			<rect class="note" x="-13" y="-22" width="26" height="22" rx="1" />
			<path class="ink" d="M-9,-12 h18 M-9,-6 q5,2 9,0 t9,0" />
			{#if !shot}
				<path class="frame" d="M-16,-30 v5 M-16,-30 h5 M16,-30 v5 M16,-30 h-5 M-16,24 v-5 M-16,24 h5 M16,24 v-5 M16,24 h-5" />
			{:else}
				<circle class="saved" cx="12" cy="20" r="4" />
			{/if}
			<circle class="shutter" cx="0" cy="34" r="3.5" />
		</g>
		<rect class="flash" x="0" y="0" width="200" height="140" style:opacity={flash} />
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
	.ui {
		fill: #2c3a48;
	}
	.field {
		fill: #e9ece6;
	}
	.dot {
		fill: #15181c;
	}
	.caret {
		fill: #15181c;
	}
	.btn {
		fill: var(--accent);
	}
	.note {
		fill: #fde68a;
	}
	.glue {
		fill: #f8d867;
	}
	.shadow {
		fill: rgba(0, 0, 0, 0.35);
	}
	.hand {
		font-family: 'Bradley Hand', 'Segoe Print', 'Marker Felt', 'Chalkboard SE', cursive;
		font-size: 19px;
		font-weight: 700;
		text-anchor: middle;
		fill: #1e3a8a;
	}
	.ink {
		fill: none;
		stroke: #1e3a8a;
		stroke-width: 1.6;
		stroke-linecap: round;
	}
	.bin-back {
		fill: #14171b;
	}
	.bin {
		fill: none;
		stroke: #6b737c;
		stroke-width: 2;
		stroke-linecap: round;
	}
	.bin-front {
		fill: #2a2f36;
	}
	.bin-rib {
		stroke: #3a4048;
		stroke-width: 1.5;
	}
	.ok circle {
		fill: var(--palette-green);
	}
	.ok path {
		fill: none;
		stroke: #06120a;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.phone {
		fill: #0b0d10;
		stroke: #4a525c;
		stroke-width: 1.5;
	}
	.lens-view {
		fill: #23282e;
	}
	.frame {
		fill: none;
		stroke: #e9ece6;
		stroke-width: 1.5;
	}
	.saved {
		fill: var(--palette-red);
	}
	.shutter {
		fill: none;
		stroke: var(--palette-red);
		stroke-width: 1.5;
	}
	.flash {
		fill: #fff;
		pointer-events: none;
	}
</style>
