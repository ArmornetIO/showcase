<script lang="ts">
	// The layout most games share: what to do on the left, the thing it is done
	// to (a phone, a tablet, a page) on the right, stacked when the player is
	// narrow. `brief` is the left column's width.
	import type { Snippet } from 'svelte';

	let {
		brief: briefCol,
		children,
		width = 'minmax(0, 260px)'
	}: { brief: Snippet; children: Snippet; width?: string } = $props();
</script>

<div class="split" style:--brief={width}>
	<div class="brief">{@render briefCol()}</div>
	<div class="device">{@render children()}</div>
</div>

<style>
	.split {
		display: grid;
		grid-template-columns: var(--brief) minmax(0, 1fr);
		gap: 24px;
		align-items: start;
	}
	.brief {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	.device {
		min-width: 0;
	}
	@container player (max-width: 780px) {
		.split {
			grid-template-columns: 1fr;
		}
	}
</style>
