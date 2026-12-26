<script lang="ts">
	// One errand on the phone: a site behind its address bar, an app's own
	// screen, or the browser's certificate warning.
	import UrlBar from './UrlBar.svelte';
	import WebPage from './WebPage.svelte';
	import type { Errand } from './wifi.gen.js';

	let { task }: { task: Errand } = $props();
</script>

<div class="browser">
	{#if task.app}
		<div class="apphead" style:--c={task.color}><b>{task.brand}</b><small>Teen checking</small></div>
	{:else}
		<UrlBar url={task.url} secure={task.lock === 'https'} />
	{/if}
	{#if task.lock === 'cert'}
		<WebPage title={task.title} lines={task.lines} button="Go back" warning>
			<span class="past">Show details · {task.button}</span>
		</WebPage>
	{:else}
		<WebPage title={task.title} lines={task.lines} button={task.button} color={task.color}>
			{#snippet head()}
				{#if !task.app}<div class="brand" style:--c={task.color}>{task.brand}</div>{/if}
			{/snippet}
			{#each task.fields ?? [] as f (f)}<span class="field">{f}</span>{/each}
		</WebPage>
	{/if}
</div>

<style>
	.browser {
		flex: 1;
		display: flex;
		flex-direction: column;
		padding-top: 6px;
	}
	.brand {
		margin: -18px -18px 6px;
		padding: 12px 18px;
		background: color-mix(in srgb, var(--c) 75%, black);
		color: white;
		font-weight: 700;
	}
	.apphead {
		display: flex;
		flex-direction: column;
		padding: 12px 18px;
		background: color-mix(in srgb, var(--c) 75%, black);
		color: white;
	}
	.apphead small {
		opacity: 0.8;
	}
	.field {
		padding: 10px;
		border-radius: 8px;
		border: 1px solid color-mix(in srgb, var(--palette-zinc-l) 45%, white);
		background: color-mix(in srgb, var(--palette-zinc-l) 8%, white);
		color: color-mix(in srgb, var(--palette-zinc) 75%, black);
	}
	.past {
		font-size: 0.74rem;
		color: var(--app-dim);
		text-decoration: underline;
	}
</style>
