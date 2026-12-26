<script lang="ts">
	// A made-up phone in its own theme and the system font, so it reads as the
	// app a student really opens and not as part of the game. Its palette is
	// declared here once, from the theme's palette, under the --app-* names the
	// screens inside use: --app-bg, -group, -line, -fg, -dim, -accent, -ok,
	// -warn, -danger.
	import type { Snippet } from 'svelte';
	import { Icon } from 'showcase';
	import WifiBars from './WifiBars.svelte';

	let {
		light = false,
		time = '3:42',
		network = 'wifi',
		children
	}: {
		light?: boolean;
		time?: string;
		/** What the status bar shows the phone is on. */
		network?: 'wifi' | '5g';
		children: Snippet;
	} = $props();
</script>

<div class="phone" class:light>
	<div class="status" aria-hidden="true">
		<b>{time}</b>
		<span>
			<Icon name="signal" size={13} strokeWidth={3} />
			{#if network === 'wifi'}<WifiBars />{:else}<small>5G</small>{/if}
			<Icon name="battery" size={17} />
		</span>
	</div>
	{@render children()}
</div>

<style>
	.phone {
		--app-bg: black;
		--app-group: color-mix(in srgb, var(--palette-zinc) 16%, black);
		--app-raised: color-mix(in srgb, var(--palette-zinc) 22%, black);
		--app-line: color-mix(in srgb, var(--palette-zinc) 28%, black);
		--app-fg: color-mix(in srgb, var(--palette-zinc-l) 6%, white);
		--app-dim: var(--palette-zinc-l);
		--app-accent: var(--palette-blue);
		--app-ok: var(--palette-green);
		--app-warn: var(--palette-orange);
		--app-danger: var(--palette-rose);
		--app-off: color-mix(in srgb, var(--palette-zinc) 40%, black);
		width: 100%;
		max-width: 350px;
		min-height: 560px;
		display: flex;
		flex-direction: column;
		border-radius: 36px;
		border: 1px solid var(--border-strong);
		background: var(--app-bg);
		color: var(--app-fg);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		overflow: hidden;
		box-shadow: 0 24px 60px -24px color-mix(in srgb, black 70%, transparent);
	}
	.phone.light {
		--app-bg: color-mix(in srgb, var(--palette-zinc-l) 14%, white);
		--app-group: white;
		--app-raised: color-mix(in srgb, var(--palette-zinc-l) 8%, white);
		--app-line: color-mix(in srgb, var(--palette-zinc-l) 35%, white);
		--app-fg: color-mix(in srgb, var(--palette-zinc) 15%, black);
		--app-dim: color-mix(in srgb, var(--palette-zinc) 85%, black);
		--app-accent: color-mix(in srgb, var(--palette-blue) 70%, black);
		--app-off: color-mix(in srgb, var(--palette-zinc-l) 60%, white);
	}
	.status {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 12px 24px 6px;
		font-size: 0.82rem;
	}
	.status span {
		display: flex;
		gap: 6px;
		align-items: center;
	}
	.status small {
		font-size: 0.72rem;
		font-weight: 700;
	}
</style>
