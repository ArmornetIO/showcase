<script lang="ts">
	// What the camera sees: a code where a student meets it (a poster on a cork
	// board, a parking meter on its post, a menu, a table tent, a tag, a note
	// under a wiper) against the wall it hangs on. The code is the button that
	// scans it.
	import QrCode from './QrCode.svelte';
	import type { Scene } from './qr.gen.js';

	let {
		s,
		live = false,
		scanned = false,
		onscan,
		code = $bindable()
	}: {
		s: Scene;
		/** The code can be scanned. */
		live?: boolean;
		scanned?: boolean;
		onscan?: () => void;
		/** The code's element, for a camera that zooms to it. */
		code?: HTMLElement;
	} = $props();
</script>

{#snippet qr()}
	<button class="qr-btn" type="button" disabled={!live} onclick={onscan} aria-label="Scan the code"
		><QrCode url={s.url} sticker={s.sticker} locked={live && scanned} bind:el={code} /></button
	>
{/snippet}

<div
	class="wall"
	class:wall-cork={s.wall === 'cork'}
	class:wall-hall={s.wall === 'hall'}
	class:wall-pole={s.wall === 'pole'}
	class:wall-shelter={s.wall === 'shelter'}
	class:wall-street={s.wall === 'street'}
	class:wall-lot={s.wall === 'lot'}
	class:wall-counter={s.wall === 'counter'}
	class:wall-table={s.wall === 'table'}
	class:wall-door={s.wall === 'door'}
	class:wall-car={s.wall === 'car'}
>
	<div
		class="scene"
		class:k-poster={s.kind === 'poster'}
		class:k-meter={s.kind === 'meter'}
		class:k-menu={s.kind === 'menu'}
		class:k-tent={s.kind === 'tent'}
		class:k-tag={s.kind === 'tag'}
		class:k-note={s.kind === 'note'}
		style:--ac={s.accent}
	>
		{#if s.kind === 'meter'}
			<div class="meter">
				<div class="lcd"><b>{s.head}</b><small>{s.sub}</small></div>
				<div class="slots"><i class="coin"></i><i class="card"></i></div>
				<div class="plate">
					{#each s.lines as l (l)}<span>{l}</span>{/each}
					{@render qr()}
					<em>{s.foot}</em>
				</div>
			</div>
			<div class="post"></div>
		{:else}
			<div class="paper">
				{#if s.kind === 'tag'}<i class="hole"></i>{/if}
				{#if s.kind === 'note'}<i class="wiper"></i>{/if}
				<div class="band">{s.kind === 'tag' ? s.sub : s.head}</div>
				<div class="copy">
					{#if s.kind === 'tag'}<b class="big">{s.head}</b>{:else if s.sub}<b class="big">{s.sub}</b>{/if}
					{#each s.lines as l (l)}<span class:mono={s.kind === 'menu'}>{l}</span>{/each}
				</div>
				<div class="code-row">
					{@render qr()}
					<em>{s.foot}</em>
				</div>
			</div>
		{/if}
	</div>
</div>

<style>
	.wall {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
	}
	.wall-cork {
		background: radial-gradient(circle at 20% 30%, color-mix(in srgb, var(--palette-orange) 80%, black) 1px, transparent 2px) 0 0 / 9px 9px, color-mix(in srgb, var(--palette-orange) 65%, black);
	}
	.wall-hall {
		background: repeating-linear-gradient(0deg, color-mix(in srgb, var(--palette-slate) 45%, white) 0 30px, color-mix(in srgb, var(--palette-slate) 70%, white) 30px 32px), color-mix(in srgb, var(--palette-slate) 45%, white);
	}
	.wall-pole {
		background: linear-gradient(90deg, color-mix(in srgb, var(--palette-slate) 40%, black) 0 18%, color-mix(in srgb, var(--palette-gold) 55%, black) 18% 82%, color-mix(in srgb, var(--palette-slate) 40%, black) 82%);
	}
	.wall-shelter {
		background: linear-gradient(160deg, color-mix(in srgb, var(--palette-sky) 25%, black), color-mix(in srgb, var(--palette-sky) 15%, black));
	}
	.wall-street {
		background: linear-gradient(180deg, var(--palette-sky) 0 55%, var(--palette-slate) 55% 70%, color-mix(in srgb, var(--palette-slate) 50%, black) 70%);
	}
	.wall-lot {
		background: linear-gradient(180deg, color-mix(in srgb, var(--palette-sky) 65%, white) 0 50%, color-mix(in srgb, var(--palette-slate) 55%, black) 50%);
	}
	.wall-counter {
		background: linear-gradient(180deg, color-mix(in srgb, var(--palette-slate) 35%, white) 0 75%, color-mix(in srgb, var(--palette-slate) 90%, black) 75%);
	}
	.wall-table {
		background: repeating-linear-gradient(90deg, color-mix(in srgb, var(--palette-orange) 45%, black) 0 40px, color-mix(in srgb, var(--palette-orange) 50%, black) 40px 80px);
	}
	.wall-door {
		background: linear-gradient(90deg, color-mix(in srgb, var(--palette-slate) 30%, white) 0 12%, color-mix(in srgb, var(--palette-sky) 50%, black) 12% 88%, color-mix(in srgb, var(--palette-slate) 30%, white) 88%);
	}
	.wall-car {
		background: linear-gradient(170deg, color-mix(in srgb, var(--palette-sky) 25%, black), color-mix(in srgb, var(--palette-sky) 45%, black) 60%, color-mix(in srgb, var(--palette-sky) 25%, black));
	}
	.scene {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		color: color-mix(in srgb, var(--palette-slate) 10%, black);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
	}
	.paper {
		position: relative;
		display: flex;
		flex-direction: column;
		width: 210px;
		background: color-mix(in srgb, var(--palette-slate) 5%, white);
		box-shadow: 0 10px 24px rgba(0, 0, 0, 0.4);
	}
	.band {
		padding: 10px 12px;
		background: var(--ac);
		color: white;
		font-weight: 800;
		font-size: 1.05rem;
		letter-spacing: 0.01em;
		line-height: 1.1;
	}
	.copy {
		display: flex;
		flex-direction: column;
		gap: 3px;
		padding: 10px 12px 4px;
		font-size: 0.7rem;
		line-height: 1.3;
		color: color-mix(in srgb, var(--palette-slate) 30%, black);
	}
	.copy .big {
		font-size: 0.86rem;
		color: color-mix(in srgb, var(--palette-slate) 10%, black);
		margin-bottom: 2px;
	}
	.copy .mono {
		font-family: ui-monospace, Menlo, monospace;
		font-size: 0.64rem;
		white-space: pre;
	}
	.code-row {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 12px 12px;
	}
	.code-row em,
	.plate em {
		font-style: normal;
		font-size: 0.66rem;
		font-weight: 700;
		color: color-mix(in srgb, var(--palette-slate) 30%, black);
	}
	.k-menu .paper {
		width: 220px;
		border: 6px solid color-mix(in srgb, var(--palette-slate) 35%, black);
	}
	.k-menu .band {
		background: none;
		color: var(--ac);
		border-bottom: 2px solid var(--ac);
		margin: 0 12px;
		padding: 10px 0 6px;
	}
	.k-tent .paper {
		width: 190px;
		align-items: center;
		text-align: center;
		border-radius: 4px;
		background: linear-gradient(180deg, color-mix(in srgb, var(--palette-slate) 5%, white), color-mix(in srgb, var(--palette-slate) 20%, white));
		clip-path: polygon(6% 0, 94% 0, 100% 100%, 0 100%);
		padding-top: 6px;
	}
	.k-tent .band {
		background: none;
		color: var(--ac);
		font-family: Georgia, 'Times New Roman', serif;
		font-style: italic;
		font-size: 1.5rem;
		padding-bottom: 0;
	}
	.k-tent .copy {
		align-items: center;
		padding-top: 2px;
	}
	.k-tent .code-row {
		flex-direction: column;
		gap: 6px;
		padding-bottom: 14px;
	}
	.k-tent .code-row em {
		font-weight: 500;
		color: color-mix(in srgb, var(--palette-slate) 75%, black);
		font-size: 0.6rem;
	}
	.k-tag .paper {
		width: 160px;
		border-radius: 10px 10px 4px 4px;
		padding-top: 28px;
		background: white;
	}
	.hole {
		position: absolute;
		top: 8px;
		left: 50%;
		width: 44px;
		height: 14px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-sky) 50%, black);
		transform: translateX(-50%);
	}
	.k-tag .band {
		font-style: italic;
	}
	.k-tag .code-row {
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
	}
	.k-note .paper {
		width: 200px;
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
		transform: rotate(-3deg);
	}
	.k-note .band {
		background: none;
		color: var(--ac);
		font-size: 1.3rem;
		letter-spacing: 0.08em;
		padding-bottom: 0;
	}
	.wiper {
		position: absolute;
		top: 34px;
		left: -40px;
		right: -40px;
		height: 7px;
		border-radius: 4px;
		background: color-mix(in srgb, var(--palette-slate) 10%, black);
		transform: rotate(4deg);
		z-index: 1;
	}
	.k-poster .paper {
		transform: rotate(-1deg);
	}
	.k-poster .paper::before,
	.k-poster .paper::after {
		content: '';
		position: absolute;
		top: 4px;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-rose) 60%, black);
		box-shadow: 0 1px 1px rgba(0, 0, 0, 0.4);
	}
	.k-poster .paper::before {
		left: 6px;
	}
	.k-poster .paper::after {
		right: 6px;
	}
	.wall-pole .k-poster .paper::before,
	.wall-pole .k-poster .paper::after {
		width: 10px;
		height: 3px;
		border-radius: 0;
		background: var(--palette-slate);
	}
	.wall-shelter .k-poster .paper {
		transform: none;
		width: 220px;
		outline: 6px solid color-mix(in srgb, var(--palette-sky) 55%, black);
		box-shadow: 0 0 40px color-mix(in srgb, var(--palette-sky) 35%, transparent);
	}
	.meter {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		width: 170px;
		padding: 14px 12px 12px;
		border-radius: 40px 40px 10px 10px;
		background: linear-gradient(90deg, color-mix(in srgb, var(--palette-slate) 40%, black), color-mix(in srgb, var(--palette-slate) 60%, black) 50%, color-mix(in srgb, var(--palette-slate) 40%, black));
		box-shadow: 0 10px 24px rgba(0, 0, 0, 0.45);
	}
	.lcd {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		padding: 7px 6px;
		border-radius: 6px;
		background: color-mix(in srgb, var(--palette-green) 75%, white);
		color: color-mix(in srgb, var(--palette-green) 25%, black);
		font-family: ui-monospace, Menlo, monospace;
		line-height: 1.15;
	}
	.lcd b {
		font-size: 0.9rem;
	}
	.lcd small {
		font-size: 0.6rem;
	}
	.slots {
		display: flex;
		gap: 12px;
	}
	.slots i {
		height: 5px;
		border-radius: 3px;
		background: color-mix(in srgb, var(--palette-slate) 10%, black);
	}
	.slots .coin {
		width: 18px;
	}
	.slots .card {
		width: 42px;
	}
	.plate {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		width: 100%;
		padding: 8px 6px 9px;
		border-radius: 6px;
		background: color-mix(in srgb, var(--palette-slate) 10%, white);
		border-top: 4px solid var(--ac);
		font-size: 0.6rem;
		line-height: 1.3;
		color: color-mix(in srgb, var(--palette-slate) 20%, black);
		text-align: center;
	}
	.plate .qr-btn {
		margin: 6px 0 3px;
	}
	.post {
		width: 22px;
		height: 120px;
		background: linear-gradient(90deg, color-mix(in srgb, var(--palette-slate) 30%, black), color-mix(in srgb, var(--palette-slate) 50%, black) 50%, color-mix(in srgb, var(--palette-slate) 30%, black));
	}
	.qr-btn {
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		line-height: 0;
	}
	.qr-btn:disabled {
		cursor: default;
	}
</style>
