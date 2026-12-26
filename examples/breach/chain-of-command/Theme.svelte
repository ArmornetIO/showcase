<script lang="ts">
	// Chain of Command's look: its type, colors and the pieces every screen
	// shares (panels, HUD corner ticks, buttons, sheets, mini-game choices).
	// The game wears it full screen and the Game studio wears it around each
	// screen and card it shows, so a change here shows in both.
	//
	// page: pinned to the window. inline: in the flow, sized by what it holds
	// (a card in a gallery). Neither: fills the box it sits in.
	import type { Snippet } from 'svelte';

	let { children, page = false, inline = false }: { children: Snippet; page?: boolean; inline?: boolean } = $props();
</script>

<div class="cc" class:page class:inline>{@render children()}</div>

<style>
	.cc {
		--mono: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
		/* The semantic tokens the shared minigame rounds style themselves from,
		   mapped once to this game's colours. */
		--fg: color-mix(in srgb, var(--palette-cyan) 4%, white);
		--fg-muted: color-mix(in srgb, var(--palette-slate) 45%, white);
		--fg-dim: color-mix(in srgb, var(--palette-slate) 85%, var(--palette-cyan));
		--accent: var(--palette-cyan);
		--good: var(--palette-green);
		--bad: var(--palette-rose);
		--border: rgba(255, 255, 255, 0.1);
		--border-strong: rgba(255, 255, 255, 0.16);
		--surface-raised: rgba(255, 255, 255, 0.03);
		--surface-strong: rgba(0, 0, 0, 0.3);
		--radius-control: 10px;
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: #05070c;
		color: #eef4f6;
		font-family: var(--font-sans, 'Inter', system-ui, sans-serif);
	}
	.cc.page {
		position: fixed;
	}
	.cc.inline {
		position: relative;
		inset: auto;
		overflow: visible;
		background: none;
	}

	/* ── Shared pieces every screen uses ─────────────────────────────────── */
	.cc :global(.panel) {
		background: rgba(8, 11, 18, 0.9);
		border: 1px solid rgba(255, 255, 255, 0.09);
		border-radius: 8px;
		backdrop-filter: blur(10px);
		box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
		color: #eef4f6;
	}
	/* HUD corner ticks, the family's frame. */
	.cc :global(.hud) {
		position: absolute;
		inset: -1px;
		pointer-events: none;
		--t: rgba(34, 211, 238, 0.85);
		background:
			linear-gradient(var(--t), var(--t)) top left / 14px 2px no-repeat,
			linear-gradient(var(--t), var(--t)) top left / 2px 14px no-repeat,
			linear-gradient(var(--t), var(--t)) top right / 14px 2px no-repeat,
			linear-gradient(var(--t), var(--t)) top right / 2px 14px no-repeat,
			linear-gradient(var(--t), var(--t)) bottom left / 14px 2px no-repeat,
			linear-gradient(var(--t), var(--t)) bottom left / 2px 14px no-repeat,
			linear-gradient(var(--t), var(--t)) bottom right / 14px 2px no-repeat,
			linear-gradient(var(--t), var(--t)) bottom right / 2px 14px no-repeat;
	}
	.cc :global(.panel > header:has(> .x)) {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 12px;
	}
	.cc :global(.kicker) {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font: 600 0.64rem/1.3 var(--mono);
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: #8da0ab;
	}
	.cc :global(.btn) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		padding: 10px 16px;
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.04);
		color: #eef4f6;
		font: 600 0.84rem/1 var(--font-sans, system-ui);
		white-space: nowrap;
		cursor: pointer;
		backdrop-filter: blur(6px);
	}
	.cc :global(.btn:hover:not(:disabled)) {
		border-color: rgba(34, 211, 238, 0.7);
		background: rgba(34, 211, 238, 0.08);
	}
	.cc :global(.btn:disabled) {
		opacity: 0.4;
		cursor: default;
	}
	.cc :global(.btn.primary) {
		border-color: transparent;
		background: linear-gradient(180deg, #67e8f9, #22d3ee);
		color: #031216;
		box-shadow: 0 8px 24px rgba(34, 211, 238, 0.25);
	}
	.cc :global(.btn.primary:hover:not(:disabled)) {
		background: linear-gradient(180deg, #a5f3fc, #22d3ee);
		color: #031216;
	}
	.cc :global(.btn.ghost) {
		background: rgba(8, 11, 18, 0.7);
	}
	.cc :global(.btn.big) {
		padding: 14px 22px;
		font-size: 0.95rem;
	}
	.cc :global(.btn.small) {
		padding: 7px 12px;
		font-size: 0.76rem;
	}
	.cc :global(.x) {
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border: 0;
		border-radius: 8px;
		background: rgba(255, 255, 255, 0.05);
		color: #cfdbe1;
		cursor: pointer;
	}
	.cc :global(.x:hover) {
		background: rgba(255, 255, 255, 0.1);
		color: #fff;
	}
	.cc :global(.sheet-veil) {
		position: absolute;
		inset: 0;
		z-index: 12;
		display: grid;
		place-items: center;
		padding: 24px;
		background: rgba(4, 6, 10, 0.65);
		backdrop-filter: blur(4px);
	}
	.cc :global(.sheet) {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 12px;
		width: min(640px, 100%);
		max-height: 100%;
		padding: 20px 22px;
		overflow-y: auto;
	}
	.cc :global(.sheet.narrow) {
		width: min(420px, 100%);
	}
	.cc :global(.lead) {
		margin: 0;
		font-size: 0.92rem;
		line-height: 1.5;
		color: #b9c5cc;
	}
	/* Mini-game choices. */
	.cc :global(.g-list) {
		display: grid;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.cc :global(.g-opt) {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		padding: 10px 12px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.03);
		color: #e2e8f0;
		font: inherit;
		font-size: 0.88rem;
		line-height: 1.4;
		text-align: left;
		cursor: pointer;
	}
	.cc :global(.g-opt:hover:not(:disabled)) {
		border-color: rgba(34, 211, 238, 0.6);
	}
	.cc :global(.g-opt:disabled) {
		cursor: default;
	}
	.cc :global(.g-opt.on) {
		border-color: #22d3ee;
		background: rgba(34, 211, 238, 0.1);
		color: #fff;
	}
	.cc :global(.g-opt.right) {
		border-color: #4ade80;
		background: rgba(74, 222, 128, 0.08);
	}
	.cc :global(.g-opt.wrong) {
		border-color: #f87171;
		background: rgba(248, 113, 113, 0.08);
		color: #fecaca;
	}
	.cc :global(.g-why) {
		margin: 6px 0 0;
		padding: 8px 12px;
		border-radius: 8px;
		background: rgba(248, 113, 113, 0.08);
		font-size: 0.8rem;
		line-height: 1.45;
		color: #fecaca;
	}
	.cc :global(.g-why.good) {
		background: rgba(74, 222, 128, 0.08);
		color: #bbf7d0;
	}
	.cc :global(.g-actions) {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 12px;
		margin-top: 14px;
	}
	.cc :global(.g-note) {
		margin: 0;
		font-size: 0.78rem;
		color: #8da0ab;
	}
	.cc :global(.g-actions .g-note) {
		margin-right: auto;
	}
</style>
