<script lang="ts">
	// How much of a plan's limit is used: one cell per unit, a pick as wide as
	// what it costs, the rest left dashed.
	import { Icon, type IconName } from 'showcase';

	let {
		total,
		picks
	}: { total: number; picks: { id: string; cost: number; icon: IconName; name: string }[] } = $props();
	const used = $derived(picks.reduce((n, p) => n + p.cost, 0));
</script>

<div class="slotbar" aria-label="{used} of {total} slots used">
	{#each picks as p (p.id)}
		<span class="slot full" style:flex={p.cost} title={p.name}><Icon name={p.icon} size={13} /></span>
	{/each}
	{#each Array(Math.max(0, total - used)) as _, i (i)}
		<span class="slot" style:flex="1"></span>
	{/each}
</div>

<style>
	.slotbar {
		display: flex;
		gap: 4px;
	}
	.slot {
		display: grid;
		place-items: center;
		height: 26px;
		border-radius: 6px;
		border: 1px dashed var(--border-strong);
	}
	.slot.full {
		border: 1px solid color-mix(in srgb, var(--accent) 60%, transparent);
		background: color-mix(in srgb, var(--accent) 18%, transparent);
		color: var(--accent);
	}
</style>
