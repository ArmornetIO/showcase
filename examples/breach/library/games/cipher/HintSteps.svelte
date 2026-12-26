<script lang="ts">
	// The room's own hint rule: each lock gives its hints one at a time, then
	// "Show me" opens it, so no class stalls on one lock.
	import { Button, Icon } from 'showcase';

	let { hints, seen, onhint }: { hints: string[]; seen: number; onhint: () => void } = $props();
</script>

<div class="help">
	{#each hints.slice(0, seen) as h (h)}
		<p><Icon name="info" size={13} />{h}</p>
	{/each}
	<Button size="sm" onclick={onhint}
		><Icon name={seen < hints.length ? 'info' : 'eye'} size={13} />{seen < hints.length ? 'Hint' : 'Show me'}</Button
	>
</div>

<style>
	.help {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
		margin-top: 16px;
	}
	p {
		display: flex;
		align-items: flex-start;
		gap: 7px;
		margin: 0;
		font-size: 0.84rem;
		line-height: 1.45;
		color: var(--fg-muted);
	}
	p :global(svg) {
		flex-shrink: 0;
		margin-top: 3px;
		color: var(--accent);
	}
</style>
