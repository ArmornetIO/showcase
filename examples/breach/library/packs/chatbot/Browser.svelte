<script lang="ts">
	// A light browser window: what the district's Quill and a downloaded data
	// export both open in.
	import type { Snippet } from 'svelte';
	import { Icon, type IconName } from 'showcase';

	let { url, icon = 'lock', children }: { url: string; icon?: IconName; children: Snippet } = $props();
</script>

<div class="browser">
	<div class="chrome" aria-hidden="true">
		<i></i><i></i><i></i>
		<span class="url"><Icon name={icon} size={11} />{url}</span>
	</div>
	{@render children()}
</div>

<style>
	.browser {
		--app-line: color-mix(in srgb, var(--palette-slate) 30%, white);
		display: flex;
		flex-direction: column;
		border-radius: 12px;
		border: 1px solid var(--border-strong);
		background: white;
		color: color-mix(in srgb, var(--palette-slate) 20%, black);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		overflow: hidden;
		box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
	}
	.chrome {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 9px 12px;
		background: color-mix(in srgb, var(--palette-slate) 20%, white);
		border-bottom: 1px solid var(--app-line);
	}
	.chrome i {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-slate) 45%, white);
	}
	.url {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		flex: 1;
		margin-left: 8px;
		padding: 4px 10px;
		border-radius: 999px;
		background: white;
		font-size: 0.74rem;
		color: color-mix(in srgb, var(--palette-slate) 50%, black);
	}
</style>
