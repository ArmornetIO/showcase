<script lang="ts">
	// The debrief's path: one bar a round, as tall as its level, green when it
	// was right.

	let {
		history,
		note,
		marked
	}: {
		history: { item: string; level: number; right: boolean }[];
		note?: string;
		/** Rounds to tick, for something the game counts beside right and wrong. */
		marked?: (item: string) => boolean;
	} = $props();
</script>

<div>
	<span class="label">Your path</span>
	<div class="steps">
		{#each history as h, i (i)}
			<span
				class="step"
				class:ok={h.right}
				style:--lv={h.level}
				title="Round {i + 1}: level {h.level}, {h.right ? 'right' : 'missed'}"
			>
				<i></i><small>L{h.level}{marked?.(h.item) ? '✓' : ''}</small>
			</span>
		{/each}
	</div>
	{#if note}<p class="fine">{note}</p>{/if}
</div>

<style>
	.label {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.steps {
		display: flex;
		align-items: flex-end;
		gap: 8px;
		height: 74px;
		margin-top: 8px;
	}
	.step {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-end;
		gap: 3px;
		flex: 1;
		height: 100%;
	}
	i {
		display: block;
		width: 100%;
		max-width: 34px;
		height: calc(var(--lv) * 30%);
		border-radius: 4px 4px 0 0;
		background: var(--bad);
	}
	.ok i {
		background: var(--good);
	}
	small {
		font-family: var(--mono);
		font-size: 0.62rem;
		color: var(--fg-dim);
	}
	.fine {
		margin: 10px 0 0;
		font-size: 0.74rem;
		color: var(--fg-dim);
	}
</style>
