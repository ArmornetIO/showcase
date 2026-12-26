<script lang="ts">
	// A made-up kid's tablet: a dark bezel around a screen in the system font,
	// so it reads as the device and not as part of the game. Its palette is the
	// device's, declared here once and built from the theme's palette, so a
	// screen inside names a part ("the settings sidebar") and not a colour.
	import type { Snippet } from 'svelte';
	import { Icon } from 'showcase';

	let {
		home = false,
		screen = '',
		children
	}: {
		/** The dark home screen, where the bad day plays out; else Settings, light. */
		home?: boolean;
		/** Extra classes on the screen, for the screen's own states. */
		screen?: string;
		children: Snippet;
	} = $props();
</script>

<div class="tab">
	<div class="screen {screen}" class:home>
		<div class="sb" aria-hidden="true">
			<b>3:41</b>
			<span><Icon name="wifi" size={13} /><Icon name="battery" size={15} /></span>
		</div>
		{@render children()}
	</div>
</div>

<style>
	.tab {
		--dev-white: color-mix(in srgb, var(--palette-slate-l) 4%, white);
		--dev-ink: color-mix(in srgb, var(--palette-slate) 10%, black);
		--dev-bg: color-mix(in srgb, var(--palette-slate-l) 18%, white);
		--dev-side: color-mix(in srgb, var(--palette-slate-l) 8%, white);
		--dev-line: color-mix(in srgb, var(--palette-slate-l) 50%, white);
		--dev-soft: color-mix(in srgb, var(--palette-slate) 55%, black);
		--dev-muted: color-mix(in srgb, var(--palette-slate) 75%, black);
		--dev-off: color-mix(in srgb, var(--palette-slate-l) 85%, white);
		--dev-accent: color-mix(in srgb, var(--palette-teal) 55%, black);
		--dev-accent-ink: color-mix(in srgb, var(--palette-teal) 40%, black);
		--dev-accent-soft: color-mix(in srgb, var(--palette-teal) 14%, white);
		padding: 11px;
		border-radius: 26px;
		background: color-mix(in srgb, var(--palette-zinc) 18%, black);
		border: 1px solid var(--border-strong);
		box-shadow: 0 24px 60px -24px color-mix(in srgb, black 75%, transparent);
	}
	.screen {
		position: relative;
		overflow: hidden;
		border-radius: 15px;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		background: var(--dev-bg);
		color: var(--dev-ink);
	}
	.screen.home {
		min-height: 420px;
		padding-bottom: 16px;
		background: radial-gradient(
			120% 90% at 20% 0%,
			color-mix(in srgb, var(--palette-indigo) 45%, black) 0%,
			color-mix(in srgb, var(--palette-indigo) 22%, black) 45%,
			color-mix(in srgb, var(--palette-indigo) 8%, black) 100%
		);
		color: var(--dev-white);
		transition: filter 0.4s;
	}
	.sb {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 7px 16px 3px;
		font-size: 0.74rem;
	}
	.sb span {
		display: flex;
		gap: 6px;
		align-items: center;
	}
</style>
