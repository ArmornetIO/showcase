<svelte:options namespace="svg" />

<script lang="ts">
	// A desk monitor on a stand, drawn inside a scene's <svg>. The screen's
	// contents are the caller's, in the screen's own coordinates (0,0 at its
	// top-left corner).
	import type { Snippet } from 'svelte';

	interface Props {
		x: number;
		y: number;
		w: number;
		h: number;
		children?: Snippet<[{ w: number; h: number }]>;
	}
	let { x, y, w, h, children }: Props = $props();
	const sw = $derived(w - 10);
	const sh = $derived(h - 10);
	const uid = $props.id();
	const id = `screen-${uid}`;
</script>

<rect class="stand" x={x + w / 2 - 7} y={y + h} width="14" height="12" />
<rect class="stand" x={x + w / 2 - 26} y={y + h + 11} width="52" height="5" rx="2" />
<rect class="bezel" {x} {y} width={w} height={h} rx="5" />
<clipPath {id}><rect x="0" y="0" width={sw} height={sh} rx="2" /></clipPath>
<g transform="translate({x + 5} {y + 5})" clip-path="url(#{id})">
	<rect class="screen" width={sw} height={sh} />
	{@render children?.({ w: sw, h: sh })}
</g>

<style>
	.bezel {
		fill: #1b1f25;
		stroke: #3a4048;
	}
	.stand {
		fill: #2a2f36;
	}
	.screen {
		fill: #0f1a24;
	}
</style>
