<script lang="ts">
	// A person's head and shoulders, drawn by the same figure kit as the tower.
	import { Figure } from 'showcase';
	import { CAST, lookOf } from './data/cast.js';
	import type { CastId } from './data/types.js';

	let { id, size = 56, crop = 'bust' }: { id: CastId; size?: number; crop?: 'bust' | 'hero' } = $props();
	const look = $derived(lookOf(CAST[id]));
</script>

<span class="portrait" style:width="{size}px" style:height="{size}px" style:--c={CAST[id].color}>
	<Figure klass={look.skin} art={look.art} {crop} />
</span>

<style>
	.portrait {
		display: inline-grid;
		flex: none;
		overflow: hidden;
		border-radius: 50%;
		background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--c) 30%, #0b1018), #070a10 75%);
		border: 2px solid color-mix(in srgb, var(--c) 70%, transparent);
	}
	.portrait :global(svg) {
		width: 100%;
		height: 100%;
	}
</style>
