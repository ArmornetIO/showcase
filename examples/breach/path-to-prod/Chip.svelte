<script lang="ts">
	// A poker chip: the game's money, drawn wherever Chips are counted.
	// Gold with notched edge stripes and an inner ring; an amount, if given,
	// sits in the middle.
	interface Props {
		size?: number;
		value?: string | number;
		title?: string;
	}
	let { size = 18, value, title }: Props = $props();
	const NOTCHES = Array.from({ length: 8 }, (_, i) => i * 45);
</script>

<svg class="chip" width={size} height={size} viewBox="0 0 40 40" role={title ? 'img' : 'presentation'} aria-label={title} aria-hidden={title ? undefined : 'true'}>
	<circle cx="20" cy="20" r="19" fill="#c9971f" />
	<circle cx="20" cy="20" r="17.5" fill="#F5C451" />
	{#each NOTCHES as a (a)}
		<rect x="17.6" y="1.6" width="4.8" height="5.6" rx="1" fill="#fff7e0" transform="rotate({a} 20 20)" />
	{/each}
	<circle cx="20" cy="20" r="11.5" fill="#e8b23a" stroke="#fff7e0" stroke-width="1.4" stroke-dasharray="2.2 2.2" />
	{#if value !== undefined}
		<text x="20" y="20" text-anchor="middle" dominant-baseline="central" font-size={String(value).length > 1 ? 12 : 15} font-weight="900" fill="#3b2a06">{value}</text>
	{/if}
</svg>

<style>
	.chip {
		flex-shrink: 0;
		display: inline-block;
		vertical-align: middle;
		filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.45));
	}
</style>
