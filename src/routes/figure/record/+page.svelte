<script lang="ts">
	// One figure, the whole window: the page `scripts/record-scenes.mjs --figure`
	// films. Like /scene/record it holds no clock; the recorder installs a fake
	// one and steps it a frame at a time.
	import { page } from '$app/state';
	import { FIGURES } from '../figures.js';

	const id = $derived(page.url.searchParams.get('id') ?? '');
	const figure = $derived(FIGURES[id]);
</script>

<svelte:head>
	<title>{figure?.label ?? 'Unknown figure'} — UI Lib</title>
</svelte:head>

{#if figure}
	<div class="record" data-scene={id} data-run-ms={figure.runMs}>
		<figure.component {...figure.props} />
	</div>
{:else}
	<p class="missing">No figure with that id.</p>
{/if}

<style>
	.record {
		position: fixed;
		inset: 0;
		display: grid;
		place-items: center;
		background: var(--bg);
	}
	.record > :global(*) {
		width: 100%;
	}
	.missing {
		padding: 24px;
		color: var(--fg-muted);
	}
</style>
