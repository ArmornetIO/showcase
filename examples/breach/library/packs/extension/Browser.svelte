<script lang="ts">
	// A made-up browser's window, light themed with system type, so a page in
	// it reads as the page a student really lands on rather than part of the
	// game: a tab, the address bar, and the page.
	import type { Snippet } from 'svelte';
	import { Icon } from 'showcase';

	let {
		tab,
		url,
		favicon = 'globe',
		children
	}: {
		tab: string;
		url: string;
		favicon?: 'shopping-bag' | 'puzzle' | 'globe';
		children: Snippet;
	} = $props();
</script>

<div class="browser">
	<div class="w-tabs" aria-hidden="true">
		<span class="dots"><i></i><i></i><i></i></span>
		<span class="w-tab">
			<Icon name={favicon} size={14} class="fav" />
			<span class="t-title">{tab}</span>
			<Icon name="x" size={12} class="t-x" />
		</span>
		<span class="t-new">+</span>
	</div>
	<div class="w-bar" aria-hidden="true">
		<Icon name="chevron-left" size={17} />
		<Icon name="chevron-right" size={17} class="faint" />
		<Icon name="refresh-cw" size={17} />
		<span class="url"><Icon name="lock" size={12} />{url}</span>
		<Icon name="puzzle" size={17} class="puzzle" />
		<span class="me">K</span>
	</div>
	{@render children()}
</div>

<style>
	/* Its own light theme; the page inside reads these too. */
	.browser {
		--w-bg: white;
		--w-chrome: color-mix(in srgb, var(--palette-slate) 25%, white);
		--w-bar: color-mix(in srgb, var(--palette-slate) 10%, white);
		--w-line: color-mix(in srgb, var(--palette-slate) 35%, white);
		--w-fg: color-mix(in srgb, var(--palette-sky) 20%, black);
		--w-dim: color-mix(in srgb, var(--palette-slate) 65%, black);
		--w-link: color-mix(in srgb, var(--palette-sky) 55%, black);
		--w-accent: color-mix(in srgb, var(--palette-sky) 55%, black);
		min-width: 0;
		border-radius: 12px;
		border: 1px solid var(--border-strong);
		overflow: hidden;
		background: var(--w-bg);
		color: var(--w-fg);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
	}
	.w-tabs {
		display: flex;
		align-items: flex-end;
		gap: 8px;
		padding: 8px 10px 0;
		background: var(--w-chrome);
	}
	.dots {
		display: flex;
		gap: 6px;
		align-self: center;
		margin-right: 6px;
	}
	.dots i {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-slate) 55%, white);
	}
	.w-tab {
		display: flex;
		align-items: center;
		gap: 7px;
		max-width: 260px;
		min-width: 0;
		padding: 7px 10px;
		border-radius: 9px 9px 0 0;
		background: var(--w-bar);
		font-size: 0.74rem;
	}
	.t-title {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.w-tab :global(.fav),
	.w-tab :global(.t-x) {
		width: 13px;
		height: 13px;
		flex-shrink: 0;
	}
	.w-tab :global(.t-x) {
		color: var(--w-dim);
	}
	.t-new {
		align-self: center;
		color: var(--w-dim);
		font-size: 1rem;
	}
	.w-bar {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 7px 10px;
		background: var(--w-bar);
		border-bottom: 1px solid var(--w-line);
		color: var(--w-dim);
	}
	.w-bar > :global(svg) {
		width: 17px;
		height: 17px;
		flex-shrink: 0;
	}
	.w-bar :global(.faint) {
		opacity: 0.4;
	}
	.url {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
		padding: 5px 12px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-slate) 20%, white);
		color: var(--w-fg);
		font-size: 0.76rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.url :global(svg) {
		width: 12px;
		height: 12px;
		flex-shrink: 0;
		color: var(--w-dim);
	}
	.me {
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-purple) 70%, black);
		color: white;
		font-size: 0.7rem;
		font-weight: 700;
	}
</style>
