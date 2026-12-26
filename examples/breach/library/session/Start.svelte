<script lang="ts">
	// A read-aloud stage's first screen: a browser only speaks after a tap, so
	// the stage waits for Start, saying what it is and which calls there are.
	import type { Snippet } from 'svelte';
	import { Button, Icon } from 'showcase';
	import type { Call } from '../../minigames/parts/Calls.svelte';

	let {
		intro,
		legend,
		onstart,
		waiting
	}: { intro: string; legend: Call[]; onstart: () => void; waiting?: Snippet } = $props();
</script>

<div class="split">
	<div class="brief">
		<p class="task">{intro}</p>
		{#if legend.length}
			<div class="legend">
				{#each legend as c (c.id)}<span>{#if c.icon}<Icon name={c.icon} size={18} />{/if}{c.label}</span>{/each}
			</div>
		{/if}
		<div class="go">
			<Button variant="primary" size="lg" full onclick={onstart}><Icon name="play" size={20} />Start</Button>
		</div>
	</div>
	<div class="device">{@render waiting?.()}</div>
</div>

<style>
	.split {
		display: grid;
		grid-template-columns: minmax(0, 0.85fr) minmax(0, 1fr);
		gap: 20px;
		align-items: stretch;
	}
	.brief {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	.device {
		align-self: start;
		min-width: 0;
	}
	.task {
		margin: 0;
		font-size: 1.2rem;
		font-weight: 700;
		line-height: 1.4;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 14px;
		font-weight: 700;
	}
	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.go {
		margin-top: auto;
	}
	@container player (max-width: 720px) {
		.split {
			grid-template-columns: 1fr;
		}
		.device {
			order: -1;
		}
	}
</style>
