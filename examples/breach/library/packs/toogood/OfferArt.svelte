<script lang="ts">
	// The thing for sale in an offer, drawn small: a sneaker, a shoe, a jacket,
	// a calculator or a headset.
	import type { Art } from './toogood.gen.js';

	let { a }: { a: Art } = $props();
</script>

<svg viewBox="0 0 120 80" class="art" aria-hidden="true">
	{#if a === 'sneaker' || a === 'shoe'}
		<path
			d="M12 52c0-8 4-20 10-24l14 6c6 3 12 2 16-2l8-8c10 10 26 18 44 22 6 2 8 6 8 10v6H12Z"
			style:fill={a === 'sneaker' ? 'color-mix(in srgb, var(--palette-slate) 10%, white)' : 'color-mix(in srgb, var(--palette-sky) 80%, black)'}
			style:stroke="color-mix(in srgb, var(--palette-slate) 15%, black)"
			stroke-width="2"
		/>
		<path d="M12 60h108v6H12Z" style:fill={a === 'sneaker' ? 'color-mix(in srgb, var(--palette-rose) 75%, black)' : 'color-mix(in srgb, var(--palette-slate) 30%, white)'} style:stroke="color-mix(in srgb, var(--palette-slate) 15%, black)" stroke-width="2" />
		<path d="M58 30l6 6M66 26l6 6M74 24l6 6" style:stroke="color-mix(in srgb, var(--palette-slate) 15%, black)" stroke-width="2" />
		{#if a === 'sneaker'}<path d="M40 50c14-2 30-2 50 4" style:stroke="color-mix(in srgb, var(--palette-rose) 75%, black)" stroke-width="4" fill="none" />{/if}
	{:else if a === 'jacket'}
		<path
			d="M44 10h32l20 10 12 34-12 4-6-18v38H30V40l-6 18-12-4 12-34Z"
			style:fill="color-mix(in srgb, var(--palette-green) 55%, black)"
			style:stroke="color-mix(in srgb, var(--palette-green) 35%, black)"
			stroke-width="2"
		/>
		<path d="M60 12v66M50 10l10 12 10-12" style:stroke="color-mix(in srgb, var(--palette-green) 35%, black)" stroke-width="2" fill="none" />
	{:else if a === 'calculator'}
		<rect x="40" y="6" width="40" height="68" rx="6" style:fill="color-mix(in srgb, var(--palette-slate) 25%, black)" />
		<rect x="45" y="12" width="30" height="16" rx="2" style:fill="var(--palette-yellow)" />
		{#each [0, 1, 2, 3] as r (r)}{#each [0, 1, 2] as c (c)}<rect
					x={46 + c * 10}
					y={34 + r * 9}
					width="7"
					height="6"
					rx="1.5"
					style:fill="color-mix(in srgb, var(--palette-slate) 70%, black)"
				/>{/each}{/each}
	{:else}
		<path d="M30 46c0-22 14-36 30-36s30 14 30 36" style:stroke="color-mix(in srgb, var(--palette-slate) 25%, black)" stroke-width="7" fill="none" />
		<rect x="20" y="42" width="18" height="28" rx="8" style:fill="color-mix(in srgb, var(--palette-purple) 55%, black)" />
		<rect x="82" y="42" width="18" height="28" rx="8" style:fill="color-mix(in srgb, var(--palette-purple) 55%, black)" />
		<path d="M28 68c4 8 14 8 18 6" style:stroke="color-mix(in srgb, var(--palette-slate) 25%, black)" stroke-width="3" fill="none" />
	{/if}
</svg>

<style>
	.art {
		width: 100%;
		height: auto;
		display: block;
	}
</style>
