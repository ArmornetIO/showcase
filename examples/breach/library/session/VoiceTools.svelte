<script lang="ts">
	// A read-aloud stage's round buttons: show the hint (said aloud as it
	// opens), hear the item again, and read aloud on or off.
	import { Icon } from 'showcase';
	import type { Voice } from '../games/voice.svelte.js';

	let {
		hint = false,
		onhint,
		voice,
		onread
	}: { hint?: boolean; onhint?: () => void; voice?: Voice; onread?: () => void } = $props();
</script>

{#if hint}
	<button class="tool" type="button" onclick={onhint}><Icon name="hand" size={14} />Show a hint</button>
{:else if voice}
	<div class="tools">
		<button class="tool" type="button" onclick={onread}><Icon name="radio" size={15} />Hear it again</button>
		<button class="tool" type="button" onclick={() => voice.toggle()} aria-pressed={voice.on}
			><Icon name={voice.on ? 'check' : 'x'} size={15} />Read aloud {voice.on ? 'on' : 'off'}</button
		>
	</div>
{/if}

<style>
	.tools {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.tool {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		align-self: flex-start;
		min-height: 40px;
		padding: 0 14px;
		border-radius: 999px;
		border: 1px solid var(--border);
		background: transparent;
		color: var(--fg-muted);
		font: inherit;
		font-size: 0.82rem;
		cursor: pointer;
	}
</style>
