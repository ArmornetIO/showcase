<script lang="ts">
	// Kindred, the free companion app: dark, soft and friendly, on a phone.
	// Its chat and its settings page share this frame and palette.
	import type { Snippet } from 'svelte';
	import { Icon } from 'showcase';

	let { title, sub, avatar = false, children }: { title: string; sub: string; avatar?: boolean; children: Snippet } =
		$props();
</script>

<div class="phone">
	<div class="status" aria-hidden="true">
		<b>9:41</b>
		<span class="sys"><Icon name="signal" size={13} strokeWidth={3} /><Icon name="battery" size={17} /></span>
	</div>
	<div class="k-head">
		<Icon name="chevron-left" size={22} />
		{#if avatar}<span class="k-av">K</span>{/if}
		<span class="k-who"><b>{title}</b><small>{sub}</small></span>
		{#if avatar}<Icon name="more-vertical" size={18} />{/if}
	</div>
	{@render children()}
</div>

<style>
	.phone {
		--app-me: color-mix(in srgb, var(--palette-purple) 75%, black);
		--app-me-fg: white;
		--app-bot: color-mix(in srgb, var(--palette-purple) 25%, black);
		--app-accent: color-mix(in srgb, var(--palette-purple) 75%, black);
		--app-dim: color-mix(in srgb, var(--palette-purple) 90%, white);
		--app-line: color-mix(in srgb, var(--palette-purple) 30%, black);
		--app-field: color-mix(in srgb, var(--palette-purple) 15%, black);
		display: flex;
		flex-direction: column;
		max-width: 360px;
		border-radius: 30px;
		border: 1px solid var(--border-strong);
		overflow: hidden;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
		background: linear-gradient(
			180deg,
			color-mix(in srgb, var(--palette-purple) 15%, black),
			color-mix(in srgb, var(--palette-slate) 10%, black)
		);
		color: color-mix(in srgb, var(--palette-slate) 15%, white);
	}
	.status {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 10px 22px 4px;
		font-size: 0.8rem;
	}
	.sys {
		display: flex;
		gap: 6px;
		align-items: center;
	}
	.k-head {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 14px 10px 8px;
		border-bottom: 1px solid var(--app-line);
	}
	.k-av {
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		border-radius: 50%;
		background: linear-gradient(135deg, var(--palette-rose), color-mix(in srgb, var(--palette-purple) 75%, black));
		font-weight: 800;
	}
	.k-who {
		flex: 1;
		display: flex;
		flex-direction: column;
		line-height: 1.2;
	}
	.k-who small {
		color: var(--app-dim);
		font-size: 0.72rem;
	}
</style>
