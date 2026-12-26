<script lang="ts">
	// A follower's map of the student's afternoon: a pin for each place an app
	// gave away. A drawing, so it is one SVG coloured from the theme.
	type Pin = 'home' | 'street' | 'cafe';
	let { pins }: { pins: Pin[] } = $props();

	const PLACES: { id: Pin; x: number; y: number; label: string }[] = [
		{ id: 'home', x: 40, y: 30, label: 'Home' },
		{ id: 'street', x: 120, y: 78, label: 'Maple Ave' },
		{ id: 'cafe', x: 270, y: 128, label: 'Café' }
	];
</script>

<svg viewBox="0 0 300 150" role="img" aria-label="A map of what a follower could pin">
	<rect class="ground" width="300" height="150" />
	<path class="road" d="M0 50h300M0 105h300M70 0v150M170 0v150M245 0v150" />
	<rect class="park" x="185" y="62" width="48" height="30" rx="3" />
	<text class="park-name" x="209" y="80" text-anchor="middle">Park</text>
	{#each PLACES.filter((p) => pins.includes(p.id)) as p (p.id)}
		<g transform="translate({p.x} {p.y})">
			<path class="pin" d="M0 0c-6-8-9-12-9-16a9 9 0 0 1 18 0c0 4-3 8-9 16Z" />
			<circle class="ground" cy="-16" r="3.4" />
			<text class="place" y="12" text-anchor="middle">{p.label}</text>
		</g>
	{/each}
	{#if !pins.length}
		<text class="none" x="150" y="80" text-anchor="middle">No pins: nothing to follow</text>
	{/if}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.ground {
		fill: color-mix(in srgb, var(--palette-slate) 14%, black);
	}
	.road {
		stroke: color-mix(in srgb, var(--palette-slate) 26%, black);
		stroke-width: 10;
	}
	.park {
		fill: color-mix(in srgb, var(--palette-emerald) 22%, black);
	}
	.park-name {
		fill: color-mix(in srgb, var(--palette-emerald) 45%, var(--palette-slate));
		font-size: 8px;
	}
	.pin {
		fill: var(--palette-rose);
	}
	.place {
		fill: var(--fg);
		font-size: 9px;
		font-weight: 600;
	}
	.none {
		fill: var(--fg-dim);
		font-size: 10px;
	}
</style>
