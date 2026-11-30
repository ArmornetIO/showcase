<script lang="ts">
	// A desk drawer at a dev desk. Swipe slides the open drawer out and lifts
	// the folder of papers from it; fix pulls the snapped key out of the lock,
	// pushes the drawer shut, and turns a new key until it locks.
	import { lerp, sceneClock, seg } from './clock.svelte.js';

	interface Props {
		act: 'swipe' | 'fix';
		/** A hold's progress, 0–1; leave it out and the scene plays on a loop. */
		progress?: number;
	}
	let { act, progress }: Props = $props();
	const clock = sceneClock(() => progress);
	const t = $derived(clock.t);
	const uid = $props.id();

	// How far the top drawer is pulled out, in scene units (it drops and grows a little).
	const out = $derived(act === 'swipe' ? seg(t, 0, 0.35) * 16 : (1 - seg(t, 0.2, 0.4)) * 8);
	const grow = $derived(1 + (out / 16) * 0.06);
	const lift = $derived(act === 'swipe' ? seg(t, 0.4, 0.85) : 0);
	const stub = $derived(seg(t, 0, 0.18));
	const key = $derived({ in: seg(t, 0.42, 0.6), turn: seg(t, 0.62, 0.8), locked: seg(t, 0.8, 0.95) });
	const lockY = $derived(55 + out);
</script>

<svg class="scene" viewBox="0 0 200 140" role="img" aria-label={act === 'swipe' ? 'An open desk drawer with a folder of papers being lifted out' : 'A desk drawer lock with a snapped key being replaced and locked'}>
	<clipPath id="inside-{uid}"><rect x="0" y="-120" width="200" height={164 + out} /></clipPath>
	<rect class="floor" x="0" y="134" width="200" height="6" />
	<rect class="body" x="22" y="30" width="156" height="104" />
	<rect class="slab" x="8" y="22" width="184" height="10" rx="2" />

	<!-- the lower drawer never moves -->
	<rect class="front" x="40" y="92" width="120" height="34" rx="2" />
	<rect class="handle" x="82" y="110" width="36" height="5" rx="2" />

	<!-- the inside of the top drawer, seen as it opens -->
	{#if out > 0.2}
		<rect class="inside" x="42" y="44" width="116" height={out} />
		<rect class="inside-back" x="42" y="44" width="116" height="2" />
	{/if}

	{#if act === 'swipe'}
		<g clip-path="url(#inside-{uid})">
			<g class="folder" class:taken={lift > 0.5} transform="translate({lerp(66, 104, lift)} {lerp(48, 2, lift)}) rotate({lerp(0, -6, lift)})">
				<path class="manila" d="M0,6 h18 l4,-6 h18 l3,6 h25 v40 h-68 Z" />
				<rect class="sheet" x="6" y="9" width="56" height="30" />
				{#each [0, 1, 2] as i (i)}<rect class="text" x="11" y={15 + i * 7} width={i === 2 ? 26 : 44} height="2.5" rx="1" />{/each}
				<rect class="manila" x="0" y="20" width="68" height="26" />
			</g>
		</g>
	{/if}

	<g transform="translate(100 {64 + out}) scale({grow}) translate(-100 -64)">
		<rect class="front" x="40" y="44" width="120" height="40" rx="2" />
		<rect class="handle" x="82" y="70" width="36" height="5" rx="2" />
		<circle class="plate" cx="100" cy="55" r="8" />
		<rect class="keyhole" x="99" y="51.5" width="2" height="7" rx="1" />

		{#if act === 'fix'}
			{#if stub < 1}
				<path class="stub" style:opacity={1 - stub} transform="translate({stub * 16} {-stub * 12})" d="M97,59 V46 l1.5,-2.5 1.5,2 1.5,-2.5 1.5,2.5 V59 Z" />
			{/if}
			{#if key.in > 0}
				<g transform="translate({100 + (1 - key.in) * 26} 55) rotate({key.turn * 90}) scale({lerp(1.3, 1, key.in)})" style:opacity={key.in}>
					<path class="key" d="M-5,0 v-14 a5,5 0 0 1 10,0 v14 Z" />
					<circle class="key-hole" cx="0" cy="-13" r="2.2" />
				</g>
			{/if}
		{/if}
	</g>

	{#if act === 'fix'}
		<g class="locked" style:opacity={key.locked} transform="translate(134 {lockY - 6}) scale({lerp(0.6, 1, key.locked)})">
			<path class="shackle" d="M-6,0 v-4 a6,6 0 0 1 12,0 v4" />
			<rect x="-9" y="0" width="18" height="14" rx="3" />
			<path class="click" d="M13,-6 l4,-3 M14,2 h5 M13,9 l4,3" />
		</g>
	{/if}
</svg>

<style>
	.scene {
		display: block;
		width: 100%;
		height: auto;
	}
	.floor {
		fill: #1b1f25;
	}
	.body {
		fill: #3d3125;
	}
	.slab {
		fill: #5a4836;
	}
	.front {
		fill: #4a3b2c;
		stroke: #6a5640;
		stroke-width: 1.2;
	}
	.handle {
		fill: #9aa4ae;
	}
	.inside {
		fill: #17120c;
	}
	.inside-back {
		fill: #2a2117;
	}
	.plate {
		fill: #c9a24a;
		stroke: #8a6d2c;
	}
	.keyhole {
		fill: #15181c;
	}
	.manila {
		fill: #e3c27a;
		stroke: #b8964f;
		stroke-width: 0.8;
	}
	.sheet {
		fill: #f4f5f1;
	}
	.text {
		fill: #9aa4ae;
	}
	.folder.taken .manila {
		stroke: var(--palette-red);
		stroke-width: 1.6;
	}
	.stub {
		fill: #b8c0c8;
		stroke: #6b737c;
		stroke-width: 0.6;
	}
	.key {
		fill: #b8c0c8;
		stroke: #6b737c;
		stroke-width: 0.8;
	}
	.key-hole {
		fill: #4a3b2c;
	}
	.locked rect {
		fill: var(--palette-green);
	}
	.shackle {
		fill: none;
		stroke: var(--palette-green);
		stroke-width: 2.6;
	}
	.click {
		fill: none;
		stroke: var(--palette-green);
		stroke-width: 1.6;
		stroke-linecap: round;
	}
</style>
