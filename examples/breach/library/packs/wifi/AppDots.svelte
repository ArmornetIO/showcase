<script lang="ts">
	// Which of the five apps the student is on, and how each set one came out.
	import { WIFI } from './wifi.gen.js';

	const APPS = WIFI.apps;

	let { now, results }: { now: number; results: { ok: boolean }[] } = $props();
</script>

<div class="dots" aria-label="App {now + 1} of {APPS.length}">
	{#each APPS as a, i (a.id)}
		<span
			class="dot"
			class:now={i === now}
			class:ok={results[i]?.ok}
			class:bad={results[i] && !results[i].ok}
			style:--c={a.color}>{a.letter}</span
		>
	{/each}
</div>

<style>
	.dots {
		display: flex;
		gap: 8px;
	}
	.dot {
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 8px;
		background: color-mix(in srgb, var(--c) 30%, transparent);
		color: white;
		font-weight: 700;
		font-size: 0.8rem;
		opacity: 0.5;
		border: 2px solid transparent;
	}
	.now {
		opacity: 1;
		background: color-mix(in srgb, var(--c) 75%, black);
	}
	.ok {
		opacity: 1;
		border-color: var(--good);
	}
	.bad {
		opacity: 1;
		border-color: var(--bad);
	}
</style>
