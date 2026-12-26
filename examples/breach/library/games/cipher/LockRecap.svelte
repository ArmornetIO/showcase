<script lang="ts">
	// The debrief's recap: each lock and the one thing it taught.
	import { Icon, type IconName } from 'showcase';

	let { stages }: { stages: { name: string; icon: IconName; lesson: string }[] } = $props();
</script>

<ol>
	{#each stages as l (l.name)}
		<li>
			<span class="tile"><Icon name={l.icon} size={16} /></span>
			<span><b>{l.name}</b><small>{l.lesson}</small></span>
		</li>
	{/each}
</ol>

<style>
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
		width: 100%;
	}
	li {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 12px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border);
		background: var(--surface-raised);
	}
	.tile {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 30px;
		height: 30px;
		border-radius: 8px;
		background: var(--accent-faint-strong);
		color: var(--accent);
	}
	b {
		display: block;
		font-size: 0.88rem;
	}
	small {
		font-size: 0.78rem;
		line-height: 1.4;
		color: var(--fg-muted);
	}
	@container player (max-width: 620px) {
		ol {
			grid-template-columns: 1fr;
		}
	}
</style>
