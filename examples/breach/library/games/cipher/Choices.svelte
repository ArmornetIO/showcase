<script lang="ts">
	// Answers that act the moment they are picked: the hallway is a sequence of
	// moves, and the room says at once what Riley copied.
	let { items, big = false, onpick }: { items: { text: string }[]; big?: boolean; onpick: (i: number) => void } =
		$props();
</script>

<div class="choices">
	{#each items as o, i (o.text)}
		<button class:big type="button" onclick={() => onpick(i)}>{o.text}</button>
	{/each}
</div>

<style>
	.choices {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	button {
		padding: 11px 14px;
		border-radius: var(--radius-control);
		border: 1px solid var(--border-strong);
		background: var(--surface-raised);
		color: var(--fg);
		font: inherit;
		font-size: 0.88rem;
		text-align: left;
		cursor: pointer;
	}
	button:hover {
		border-color: var(--border-accent);
		background: var(--accent-faint);
	}
	.big {
		min-height: 50px;
		font-size: 1rem;
	}
</style>
