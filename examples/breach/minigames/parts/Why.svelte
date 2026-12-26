<script lang="ts">
	// Why an answer was right or wrong, under the answer, once judged.
	import type { Snippet } from 'svelte';

	let { good = false, children }: { good?: boolean; children: Snippet } = $props();
</script>

<p class="why" class:good>{@render children()}</p>

<style>
	.why {
		margin: 6px 0 0;
		padding: 8px 12px;
		border-radius: var(--radius-control);
		background: color-mix(in srgb, var(--bad) 8%, transparent);
		font-size: 0.8rem;
		line-height: 1.45;
		color: color-mix(in srgb, var(--bad) 35%, var(--fg));
	}
	.good {
		background: color-mix(in srgb, var(--good) 8%, transparent);
		color: color-mix(in srgb, var(--good) 35%, var(--fg));
	}
</style>
