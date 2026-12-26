<script lang="ts">
	// An extension's tile: its colour and either an icon or a letter.
	import { Icon, type IconName } from 'showcase';

	let { color, icon, letter, size }: { color: string; icon?: IconName; letter?: string; size: number } = $props();
</script>

<span class="tile" style:--t={color} style:--s="{size}px">
	{#if icon}<Icon name={icon} size={Math.round(size * 0.5)} strokeWidth={1.8} />{:else}<b>{letter}</b>{/if}
</span>

<style>
	.tile {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: var(--s);
		height: var(--s);
		border-radius: calc(var(--s) * 0.24);
		background: var(--t);
		color: white;
		font-size: calc(var(--s) * 0.36);
	}
</style>
