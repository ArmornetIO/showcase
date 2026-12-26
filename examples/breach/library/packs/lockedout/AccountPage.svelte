<script lang="ts">
	// A made-up account site in its own light theme and system type, so it
	// reads as the settings page a student would really open.
	import type { Snippet } from 'svelte';
	import { Icon } from 'showcase';
	import { LOCKEDOUT, type Week } from './lockedout.gen.js';

	let { week, path, title, addr, children }: { week: Week; path: string; title: string; addr: string; children: Snippet } =
		$props();
</script>

<div class="win" style:--brand={week.color}>
	<div class="chrome" aria-hidden="true">
		<span class="dots"><i></i><i></i><i></i></span>
		<span class="url"><Icon name="lock" size={11} />{path}</span>
	</div>
	<div class="page">
		<div class="acct-head">
			<span class="logo">{week.brand[0]}</span>
			<b>{week.brand}</b>
			<span class="acct-who"><span class="me">{LOCKEDOUT.person.first[0]}</span></span>
		</div>
		<h3>{title}</h3>
		<p class="addr">{addr}</p>
		{@render children()}
	</div>
</div>

<style>
	.win {
		--app-bg: white;
		--app-fg: color-mix(in srgb, var(--palette-slate) 20%, black);
		--app-dim: color-mix(in srgb, var(--palette-slate) 65%, black);
		--app-line: color-mix(in srgb, var(--palette-slate) 25%, white);
		--app-soft: color-mix(in srgb, var(--palette-slate) 10%, white);
		border-radius: 12px;
		overflow: hidden;
		border: 1px solid var(--border-strong);
		background: var(--app-bg);
		color: var(--app-fg);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
	}
	.chrome {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 9px 12px;
		background: color-mix(in srgb, var(--palette-slate) 20%, white);
		border-bottom: 1px solid color-mix(in srgb, var(--palette-slate) 40%, white);
	}
	.dots {
		display: flex;
		gap: 6px;
	}
	.dots i {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-slate) 60%, white);
	}
	.url {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 4px 10px;
		border-radius: 999px;
		background: white;
		font-size: 0.74rem;
		color: color-mix(in srgb, var(--palette-sky) 55%, black);
		overflow: hidden;
		white-space: nowrap;
	}
	.page {
		padding: 0 18px 18px;
	}
	.acct-head {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 12px 0;
		border-bottom: 1px solid var(--app-line);
	}
	.logo {
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border-radius: 7px;
		background: var(--brand);
		color: white;
		font-weight: 800;
		font-size: 0.85rem;
	}
	.acct-who {
		margin-left: auto;
	}
	.me {
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-slate) 30%, white);
		font-size: 0.8rem;
		font-weight: 700;
	}
	.page h3 {
		margin: 16px 0 2px;
		font-size: 1.2rem;
	}
	.addr {
		margin: 0 0 12px;
		font-size: 0.8rem;
		color: var(--app-dim);
	}
</style>
