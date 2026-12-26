<script lang="ts">
	/**
	 * The frame every README figure is drawn in, in the marketing pipeline's
	 * language: authored at a fixed 1600x840 and scaled as one unit, a drifting
	 * grid, a scanline, a vignette, the masthead, and the decision log along the
	 * bottom. The figure supplies what happens in between as `children`, placed
	 * in stage pixels, and may use the shared classes below (`caption`,
	 * `heading`, `packet`, `stage-label`, `hub-text`, `module`).
	 */
	import type { Snippet } from 'svelte';
	import Chip from '$lib/primitives/status/Chip.svelte';
	import { DANGER, rgba, type LogRow } from './kit.js';

	interface Props {
		wordmark: string;
		tagline: string;
		badge: string;
		label: string;
		/** The rolling decision log along the bottom; a figure that draws its own bottom panel omits it. */
		log?: {
			/** Defaults to the decision log's title. */
			title?: string;
			src: string;
			cols: string[];
			/** `grid-template-columns` for the log's rows. */
			template: string;
			top: number;
			/** Which cells after the time read as the row's subject; the rest are dim. */
			strong: number[];
			rows: LogRow[];
			shift: number;
		};
		children: Snippet;
	}
	let { wordmark, tagline, badge, label, log, children }: Props = $props();

	let hostW = $state(1600);
	const ROW_H = 36;
</script>

<div class="fit" bind:clientWidth={hostW}>
	<div class="stage" style="transform: scale({hostW / 1600});" role="img" aria-label={label}>
		<div class="grid" aria-hidden="true"></div>
		<div class="scan" aria-hidden="true"></div>
		<div class="vignette" aria-hidden="true"></div>

		<div class="wordmark">{wordmark}</div>
		<div class="tagline">{tagline}</div>
		<div class="badge"><Chip color="accent">{badge}</Chip></div>

		{@render children()}

		{#if log}
		<div class="ledger" style="top:{log.top}px; --cols:{log.template};">
			<div class="ledger-head">
				<span class="ledger-title">{log.title ?? 'DECISION LOG · LAST 24H'}</span>
				<span class="ledger-src">{log.src}</span>
			</div>
			<div class="row cols">
				{#each log.cols as c (c)}<span>{c}</span>{/each}
			</div>
			<div class="ledger-rule"></div>
			<div class="rows">
				{#each log.rows as row, i (row.key)}
					{@const on = i === 0 ? log.shift : i === 5 ? 1 - log.shift : 1}
					{@const top = i === 0 ? 0 : (i - 1 + log.shift) * ROW_H}
					{#if on > 0.01}
						<div
							class="row entry"
							style="top:{top.toFixed(1)}px; opacity:{on}; transform:translateY({((1 - on) * 9).toFixed(1)}px);"
						>
							<span class="ts">{row.cells[0]}</span>
							<span class="cell"><Chip look="filled" color={row.verdict.color}>{row.verdict.text}</Chip></span>
							{#each row.cells.slice(1) as c, j (j)}
								{@const strong = log.strong.includes(j)}
								<span class={strong ? 'strong' : 'dim'} style={row.bad && strong ? `color:${rgba(DANGER, 0.85)}` : ''}>{c}</span>
							{/each}
						</div>
					{/if}
				{/each}
			</div>
		</div>
		{/if}
	</div>
</div>

<style>
	.fit {
		position: relative;
		width: 100%;
		aspect-ratio: 1600 / 840;
		overflow: hidden;
		background: var(--bg);
	}
	.stage {
		position: absolute;
		inset: 0 auto auto 0;
		width: 1600px;
		height: 840px;
		transform-origin: 0 0;
		color: #8fb3ac;
		/* The marketing site is built on right angles; anything dropped in here,
		   Chip included, comes out square without having to know it should. */
		--radius-surface: 0;
		--radius-control: 0;
		--radius-hairline: 0;
		--cap: 13px;
		--tick: polygon(0 50%, var(--cap) 0, calc(100% - var(--cap)) 0, 100% 50%, calc(100% - var(--cap)) 100%, var(--cap) 100%);
	}

	/* ── backdrop ───────────────────────────────────────────────────────────── */
	.grid,
	.scan,
	.vignette {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.grid {
		inset: -40px;
		opacity: 0.5;
		background-image:
			linear-gradient(rgba(94, 234, 212, 0.045) 1px, transparent 1px),
			linear-gradient(90deg, rgba(94, 234, 212, 0.045) 1px, transparent 1px);
		background-size: 56px 56px;
	}
	.scan {
		opacity: 0.28;
		mix-blend-mode: overlay;
		background-image: repeating-linear-gradient(180deg, rgba(255, 255, 255, 0.035) 0px, rgba(255, 255, 255, 0.035) 1px, transparent 1px, transparent 4px);
	}
	.vignette {
		background: radial-gradient(80% 78% at 50% 42%, rgba(0, 0, 0, 0) 30%, var(--bg) 96%);
	}

	/* ── masthead ───────────────────────────────────────────────────────────── */
	.wordmark {
		position: absolute;
		left: 74px;
		top: 50px;
		font-family: var(--sans-brand);
		font-size: 30px;
		font-weight: 700;
		letter-spacing: 0.12em;
		color: rgba(94, 234, 212, 0.92);
	}
	.tagline {
		position: absolute;
		left: 76px;
		top: 92px;
		font-family: var(--mono);
		font-size: 12px;
		letter-spacing: 0.3em;
		color: #3e605a;
	}
	.badge {
		position: absolute;
		right: 74px;
		top: 58px;
	}

	/* ── shared pieces a figure places ──────────────────────────────────────── */
	.stage :global(.rails) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
	}
	.stage :global(.heading) {
		position: absolute;
		transform: translateX(-50%);
		font-family: var(--mono);
		font-size: 12px;
		letter-spacing: 0.3em;
		color: #3e605a;
		white-space: nowrap;
	}
	.stage :global(.caption) {
		position: absolute;
		font-family: var(--mono);
		font-size: 14px;
		letter-spacing: 0.06em;
		color: #5f8a83;
		white-space: nowrap;
	}
	.stage :global(.caption.left) {
		transform: translate(-100%, -50%);
	}
	.stage :global(.caption.right) {
		transform: translate(0, -50%);
	}
	.stage :global(.caption.above) {
		transform: translate(-50%, -100%);
		font-size: 13px;
	}
	.stage :global(.caption.below) {
		transform: translate(-50%, 0);
		font-size: 13px;
	}
	.stage :global(.hub-text) {
		position: absolute;
		transform: translate(-50%, -50%);
		text-align: center;
	}
	.stage :global(.hub-word) {
		font-family: var(--sans-brand);
		font-size: 44px;
		font-weight: 700;
		letter-spacing: 0.04em;
		color: #5eead4;
		line-height: 1;
	}
	.stage :global(.hub-sub) {
		margin-top: 8px;
		font-family: var(--mono);
		font-size: 11px;
		letter-spacing: 0.34em;
		color: #3e605a;
	}
	.stage :global(.module) {
		position: absolute;
		transform: translate(-50%, -50%);
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 5px 12px;
		font-family: var(--mono);
		font-size: 12px;
		letter-spacing: 0.22em;
		white-space: nowrap;
		color: color-mix(in srgb, var(--tint, #5eead4) calc(40% + var(--glow) * 60%), #23413c);
		border: 1px solid color-mix(in srgb, var(--tint, #5eead4) calc(18% + var(--glow) * 60%), transparent);
		background: rgba(10, 19, 18, 0.9);
		box-shadow: 0 0 calc(var(--glow) * 18px) color-mix(in srgb, var(--tint, #5eead4) 35%, transparent);
	}
	.stage :global(.module-dot) {
		width: 6px;
		height: 6px;
		background: color-mix(in srgb, var(--tint, #5eead4) calc(30% + var(--glow) * 70%), transparent);
	}
	.stage :global(.packet) {
		position: absolute;
		transform: translate(-50%, -50%);
		clip-path: var(--tick);
		padding: 7px 26px;
		font-family: var(--mono);
		font-size: 16px;
		white-space: nowrap;
		color: #d8fff7;
		/* Over an opaque base, so the rail it rides on never strikes through it. */
		background: linear-gradient(180deg, rgba(94, 234, 212, 0.32), rgba(94, 234, 212, 0.16)), #0b1715;
		pointer-events: none;
	}
	.stage :global(.packet.refused) {
		color: #ffe1d9;
		background: linear-gradient(180deg, rgba(255, 107, 74, 0.46), rgba(255, 107, 74, 0.24)), #170d0b;
	}
	.stage :global(.tick-mark) {
		margin-right: 8px;
		opacity: 0.8;
	}
	.stage :global(.stage-label) {
		position: absolute;
		transform: translateX(-50%);
		text-align: center;
	}
	.stage :global(.stage-n) {
		font-family: var(--mono);
		font-size: 14px;
		letter-spacing: 0.24em;
		margin-bottom: 9px;
	}
	.stage :global(.stage-w) {
		font-family: var(--sans-brand);
		font-size: 27px;
		font-weight: 600;
		letter-spacing: 0.22em;
		white-space: nowrap;
	}

	/* ── decision log ───────────────────────────────────────────────────────── */
	.ledger {
		position: absolute;
		left: 230px;
		width: 1140px;
	}
	.ledger-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}
	.ledger-title {
		font-family: var(--sans-brand);
		font-size: 14px;
		font-weight: 500;
		letter-spacing: 0.3em;
		color: #3e605a;
	}
	.ledger-src {
		font-family: var(--mono);
		font-size: 14px;
		letter-spacing: 0.1em;
		color: #23413c;
	}
	.row {
		display: grid;
		grid-template-columns: var(--cols);
		align-items: center;
		gap: 20px;
	}
	.cols {
		margin-top: 18px;
		font-family: var(--mono);
		font-size: 13px;
		letter-spacing: 0.2em;
		color: #23413c;
	}
	.ledger-rule {
		height: 1px;
		background: rgba(94, 234, 212, 0.12);
		margin-top: 10px;
	}
	.rows {
		position: relative;
		margin-top: 8px;
		height: 180px;
		overflow: hidden;
	}
	.entry {
		position: absolute;
		left: 0;
		right: 0;
		height: 36px;
		font-family: var(--mono);
		font-size: 17px;
	}
	.ts {
		color: #3e605a;
		font-size: 14px;
	}
	.cell {
		display: flex;
	}
	.dim {
		color: #4d7770;
		font-size: 15px;
		white-space: nowrap;
	}
	.strong {
		color: #8fb3ac;
		white-space: nowrap;
	}
</style>
