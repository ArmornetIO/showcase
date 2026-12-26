<script lang="ts">
	// A phone's camera app pointed at a code: it shows the address in a chip
	// before anything opens, the way real cameras do, and can zoom in on the
	// code for a closer look. Once the student decides, or in a stage where a
	// page is already open, it shows the page in the phone's browser instead.
	import { Icon } from 'showcase';
	import QrScene from './QrScene.svelte';
	import { host, type Page, type Scene } from './qr.gen.js';

	let {
		scene,
		page,
		url = scene.url,
		ribbon,
		live = false,
		scanned = false,
		zoomed = false,
		onscan
	}: {
		scene: Scene;
		/** The page open in the browser, in place of the camera. */
		page?: Page;
		url?: string;
		/** A note across the top of the page. */
		ribbon?: string;
		live?: boolean;
		scanned?: boolean;
		zoomed?: boolean;
		onscan?: () => void;
	} = $props();

	let feed = $state<HTMLElement>();
	let code = $state<HTMLElement>();
	let origin = $state('50% 50%');
	let shift = $state('0px, 0px');

	// Measured before the zoom applies, while nothing is transformed yet.
	$effect.pre(() => {
		if (!zoomed || !feed || !code) return;
		const f = feed.getBoundingClientRect();
		const c = code.getBoundingClientRect();
		const cx = c.left + c.width / 2 - f.left;
		const cy = c.top + c.height / 2 - f.top;
		origin = `${cx}px ${cy}px`;
		// Brings the code to the middle of the frame, a little above the preview chip.
		shift = `${f.width / 2 - cx}px, ${f.height * 0.42 - cy}px`;
	});
</script>

<div class="phone">
	<div class="status" aria-hidden="true">
		<b>3:47</b>
		<span class="sys"><Icon name="signal" size={13} strokeWidth={3} /><Icon name="battery" size={17} /></span>
	</div>
	{#if page}
		{#if ribbon}<div class="ribbon">{ribbon}</div>{/if}
		<div class="web">
			<div class="urlbar"><Icon name="lock" size={11} /><span>{host(url)}</span></div>
			<div class="site" style:--pc={page.color}>
				<header><b>{page.brand}</b></header>
				<div class="site-body">
					<h3>{page.title}</h3>
					{#each page.body as b (b)}<p>{b}</p>{/each}
					{#each page.fields ?? [] as f (f)}
						<div class="field"><span>{f}</span><i></i></div>
					{/each}
					<span class="site-btn">{page.button}</span>
				</div>
			</div>
		</div>
	{:else}
		<div class="cam">
			<div class="cam-top" aria-hidden="true">
				<Icon name="zap" size={16} />
				<span class="dot"></span>
			</div>
			<div class="feed" bind:this={feed}>
				<div class="zoomer" style:transform-origin={origin} style:transform={zoomed ? `translate(${shift}) scale(3)` : 'none'}>
					<QrScene s={scene} {live} {scanned} {onscan} bind:code />
				</div>
				{#if live && scanned}
					<div class="chip" aria-live="polite">
						<span class="chip-ic"><Icon name="globe" size={14} /></span>
						<span class="chip-txt"><small>Website</small><b>{host(scene.url)}</b></span>
					</div>
				{:else}
					<div class="zooms" aria-hidden="true"><span class:on={!zoomed}>1×</span><span class:on={zoomed}>3×</span></div>
				{/if}
			</div>
			<div class="cam-bottom" aria-hidden="true">
				<div class="modes"><span>VIDEO</span><b>PHOTO</b><span>PORTRAIT</span></div>
				<div class="shutter-row"><i class="thumb"></i><i class="shutter"></i><i class="flip"></i></div>
			</div>
		</div>
	{/if}
</div>

<style>
	.phone {
		display: flex;
		flex-direction: column;
		width: 100%;
		height: 584px;
		border-radius: 36px;
		border: 1px solid var(--border-strong);
		background: black;
		color: color-mix(in srgb, var(--palette-slate) 10%, white);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		overflow: hidden;
		box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
	}
	.status {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 12px 24px 6px;
		font-size: 0.82rem;
	}
	.sys {
		display: flex;
		gap: 6px;
		align-items: center;
	}
	.cam {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-height: 0;
	}
	.cam-top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 4px 20px 8px;
	}
	.dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-green) 85%, black);
	}
	.feed {
		position: relative;
		flex: 1;
		min-height: 0;
		overflow: hidden;
		display: grid;
		place-items: center;
	}
	.feed::after {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: radial-gradient(ellipse at center, transparent 55%, rgba(0, 0, 0, 0.45));
	}
	.zoomer {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		transition: transform 0.45s ease;
	}
	.chip {
		position: absolute;
		left: 12px;
		right: 12px;
		bottom: 14px;
		z-index: 2;
		display: flex;
		align-items: center;
		gap: 9px;
		width: fit-content;
		margin: 0 auto;
		padding: 7px 14px 7px 7px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-yellow) 96%, transparent);
		color: color-mix(in srgb, var(--palette-slate) 10%, black);
		box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4);
		animation: chip-in 0.3s ease-out;
	}
	@keyframes chip-in {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
	}
	.chip-ic {
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		flex-shrink: 0;
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.12);
	}
	.chip-txt {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.15;
	}
	.chip-txt small {
		font-size: 0.62rem;
		font-weight: 600;
		opacity: 0.7;
	}
	.chip-txt b {
		font-size: 0.8rem;
		overflow-wrap: anywhere;
	}
	.cam-bottom {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		padding: 10px 0 18px;
	}
	.zooms {
		position: absolute;
		left: 50%;
		bottom: 14px;
		z-index: 2;
		display: flex;
		gap: 6px;
		transform: translateX(-50%);
	}
	.zooms span {
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.55);
		font-size: 0.66rem;
		font-weight: 700;
	}
	.zooms span.on {
		color: var(--palette-yellow);
	}
	.modes {
		display: flex;
		gap: 16px;
		font-size: 0.68rem;
		letter-spacing: 0.06em;
		color: var(--palette-slate);
	}
	.modes b {
		color: var(--palette-yellow);
	}
	.shutter-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 72%;
	}
	.thumb {
		width: 34px;
		height: 34px;
		border-radius: 8px;
		background: linear-gradient(135deg, color-mix(in srgb, var(--palette-slate) 40%, black), color-mix(in srgb, var(--palette-slate) 20%, black));
	}
	.shutter {
		width: 56px;
		height: 56px;
		border-radius: 50%;
		background: white;
		box-shadow:
			0 0 0 3px black,
			0 0 0 6px white;
	}
	.flip {
		width: 34px;
		height: 34px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-slate) 25%, black);
	}
	.ribbon {
		padding: 6px 12px;
		background: color-mix(in srgb, var(--palette-slate) 40%, black);
		font-size: 0.72rem;
		text-align: center;
		color: color-mix(in srgb, var(--palette-slate) 30%, white);
	}
	.web {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-height: 0;
		background: color-mix(in srgb, var(--palette-slate) 10%, white);
		color: color-mix(in srgb, var(--palette-slate) 15%, black);
	}
	.urlbar {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		margin: 6px 12px 8px;
		padding: 8px 12px;
		border-radius: 12px;
		background: color-mix(in srgb, var(--palette-slate) 25%, black);
		color: color-mix(in srgb, var(--palette-slate) 10%, white);
		font-size: 0.78rem;
		overflow-wrap: anywhere;
	}
	.site {
		flex: 1;
		display: flex;
		flex-direction: column;
		background: white;
	}
	.site header {
		padding: 14px 16px;
		background: var(--pc);
		color: white;
		font-size: 0.9rem;
	}
	.site-body {
		display: flex;
		flex-direction: column;
		gap: 9px;
		padding: 16px;
	}
	.site-body h3 {
		margin: 0 0 2px;
		font-size: 1.15rem;
	}
	.site-body p {
		margin: 0;
		font-size: 0.82rem;
		color: color-mix(in srgb, var(--palette-slate) 40%, black);
		line-height: 1.4;
	}
	.site-body .field {
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-size: 0.72rem;
		color: color-mix(in srgb, var(--palette-slate) 50%, black);
	}
	.site-body .field i {
		height: 36px;
		border-radius: 8px;
		border: 1px solid color-mix(in srgb, var(--palette-slate) 45%, white);
		background: color-mix(in srgb, var(--palette-slate) 5%, white);
	}
	.site-btn {
		margin-top: 6px;
		padding: 12px;
		border-radius: 10px;
		background: var(--pc);
		color: white;
		font-weight: 700;
		font-size: 0.88rem;
		text-align: center;
	}
	@media (prefers-reduced-motion: reduce) {
		.zoomer,
		.chip {
			transition: none;
			animation: none;
		}
	}
</style>
