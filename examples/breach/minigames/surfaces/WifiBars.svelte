<script lang="ts">
	// A Wi-Fi signal mark with one to three bars lit. A graphic and not an
	// Icon, because the strength is a value: the unlit bars dim.
	let { bars = 3 }: { bars?: number } = $props();
</script>

<svg viewBox="0 0 24 18" aria-hidden="true">
	<path d="M12 17.5 9.2 14a4.5 4.5 0 0 1 5.6 0Z" />
	<path class:dim={bars < 2} d="M5.6 10.4a10 10 0 0 1 12.8 0l-2 2.5a6.8 6.8 0 0 0-8.8 0Z" />
	<path class:dim={bars < 3} d="M2 6a15.6 15.6 0 0 1 20 0l-2 2.5a12.4 12.4 0 0 0-16 0Z" />
</svg>

<style>
	svg {
		width: 17px;
		height: 13px;
		fill: currentColor;
		flex-shrink: 0;
	}
	.dim {
		opacity: 0.25;
	}
</style>
