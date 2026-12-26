<script lang="ts">
	// The room's locks in a row: the one being worked, and the ones already open.
	import { Icon } from 'showcase';

	let {
		stages,
		now,
		solved,
		label
	}: { stages: { name: string }[]; now: number; solved: boolean[]; label: string } = $props();
</script>

<ol aria-label={label}>
	{#each stages as l, i (l.name)}
		<li class:now={i === now} class:open={solved[i]}>
			<Icon name={solved[i] ? 'lock-open' : 'lock'} size={14} />{l.name}
		</li>
	{/each}
</ol>

<style>
	ol {
		list-style: none;
		margin: 0 0 16px;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 5px 11px;
		border-radius: 999px;
		border: 1px solid var(--border);
		font-size: 0.76rem;
		color: var(--fg-dim);
	}
	.now {
		border-color: var(--border-accent);
		background: var(--accent-faint);
		color: var(--fg);
	}
	.open {
		border-color: color-mix(in srgb, var(--good) 50%, transparent);
		color: var(--good);
	}
</style>
