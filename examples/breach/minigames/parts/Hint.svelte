<script lang="ts">
	// A game's hint: closed until asked for, so the student reasons it through
	// first. Whether it was opened is the game's to read: the Ladder scores an
	// answer given with the hint open differently.
	import { Icon } from 'showcase';

	let { text, open = $bindable(false) }: { text: string; open?: boolean } = $props();
</script>

{#if open}
	<p class="hint"><Icon name="hand" size={14} /><span><b>Hint:</b> {text}</span></p>
{:else}
	<button class="toggle" type="button" onclick={() => (open = true)}
		><Icon name="hand" size={14} />Show a hint</button
	>
{/if}

<style>
	.hint {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		margin: 0;
		padding: 9px 12px;
		border-radius: var(--radius-control);
		background: color-mix(in srgb, var(--palette-amber) 12%, transparent);
		border: 1px solid color-mix(in srgb, var(--palette-amber) 35%, transparent);
		font-size: 0.84rem;
		line-height: 1.45;
	}
	.hint :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
		color: var(--palette-amber);
	}
	.toggle {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		align-self: flex-start;
		padding: 6px 12px;
		border-radius: 999px;
		border: 1px solid color-mix(in srgb, var(--palette-amber) 40%, transparent);
		background: none;
		color: color-mix(in srgb, var(--palette-amber) 85%, var(--fg));
		font: inherit;
		font-size: 0.82rem;
		cursor: pointer;
	}
	.toggle:hover {
		background: color-mix(in srgb, var(--palette-amber) 12%, transparent);
	}
</style>
