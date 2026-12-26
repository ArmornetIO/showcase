<script lang="ts">
	// Path to Prod's look: its colours, type and the pieces every screen shares
	// (buttons, kickers, HUD corner ticks). The game page wears it full screen
	// and the Game studio wears it inside its own frame, so a change here shows
	// in both.
	import type { Snippet } from 'svelte';

	let { children, page = false }: { children: Snippet; page?: boolean } = $props();
</script>

<div class="cot" class:page>{@render children()}</div>

<style>
	.cot {
		--bg: #05080d;
		--gold: #f5c451;
		/* The semantic tokens the shared minigame rounds style themselves from,
		   mapped once to this game's colours. */
		--fg: color-mix(in srgb, var(--palette-cyan) 4%, white);
		--fg-muted: color-mix(in srgb, var(--palette-slate) 45%, white);
		--fg-dim: color-mix(in srgb, var(--palette-slate) 85%, var(--palette-cyan));
		--accent: var(--palette-amber);
		--good: var(--palette-emerald);
		--bad: var(--palette-rose);
		--border: color-mix(in srgb, white 10%, transparent);
		--border-strong: color-mix(in srgb, white 16%, transparent);
		--surface-raised: color-mix(in srgb, white 4%, transparent);
		--surface-strong: color-mix(in srgb, black 30%, transparent);
		--radius-control: 10px;
		--radius-surface: 14px;
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		background:
			radial-gradient(80% 60% at 70% 0%, rgba(245, 196, 81, 0.07), transparent 60%),
			radial-gradient(60% 50% at 0% 100%, rgba(94, 234, 212, 0.05), transparent 60%),
			var(--bg);
		color: var(--fg);
		font-family: var(--sans-brand, 'Inter', system-ui, sans-serif);
		overflow: hidden;
	}
	.cot.page {
		position: fixed;
	}
	/* Family and colour only: sizes belong to each component's own rules. */
	.cot :global(button) {
		font-family: inherit;
		color: inherit;
	}

	/* ── Shared pieces ─────────────────────────────────────────────────────── */
	.cot :global(.btn) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 7px;
		height: 38px;
		padding: 0 16px;
		border-radius: 999px;
		font-size: 0.8rem;
		font-weight: 700;
		white-space: nowrap;
		cursor: pointer;
		border: 0;
	}
	.cot :global(.btn.primary) {
		background: var(--gold);
		color: #1a1204;
		box-shadow: 0 8px 24px rgba(245, 196, 81, 0.28);
	}
	.cot :global(.btn.primary:hover:not(:disabled)) {
		filter: brightness(1.08);
	}
	.cot :global(.btn.ghost) {
		border: 1px solid rgba(255, 255, 255, 0.14);
		background: rgba(255, 255, 255, 0.04);
		color: var(--fg);
		font-weight: 600;
	}
	.cot :global(.btn.ghost:hover:not(:disabled)) {
		border-color: rgba(245, 196, 81, 0.5);
		color: var(--gold);
	}
	.cot :global(.btn:disabled) {
		opacity: 0.4;
		cursor: not-allowed;
		box-shadow: none;
	}
	.cot :global(.btn.sm) {
		height: 30px;
		padding: 0 12px;
		font-size: 0.72rem;
	}
	.cot :global(.btn.lg) {
		height: 46px;
		padding: 0 24px;
		font-size: 0.92rem;
	}
	.cot :global(.kicker) {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-family: var(--mono);
		font-size: 0.68rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: #97a3aa;
	}
	.cot :global(.kicker::before) {
		content: '';
		width: 14px;
		height: 1.5px;
		background: var(--tone, var(--gold));
	}
	/* HUD corner ticks, as the other Armornet games draw them. */
	.cot :global(.hud) {
		--hc: color-mix(in srgb, var(--tone, var(--gold)) 70%, transparent);
		--l: 14px;
		position: absolute;
		inset: 8px;
		pointer-events: none;
		background:
			linear-gradient(var(--hc), var(--hc)) top left / var(--l) 1.5px no-repeat,
			linear-gradient(var(--hc), var(--hc)) top left / 1.5px var(--l) no-repeat,
			linear-gradient(var(--hc), var(--hc)) top right / var(--l) 1.5px no-repeat,
			linear-gradient(var(--hc), var(--hc)) top right / 1.5px var(--l) no-repeat,
			linear-gradient(var(--hc), var(--hc)) bottom left / var(--l) 1.5px no-repeat,
			linear-gradient(var(--hc), var(--hc)) bottom left / 1.5px var(--l) no-repeat,
			linear-gradient(var(--hc), var(--hc)) bottom right / var(--l) 1.5px no-repeat,
			linear-gradient(var(--hc), var(--hc)) bottom right / 1.5px var(--l) no-repeat;
	}
	.cot :global(.btn.xl) {
		height: 54px;
		padding: 0 30px;
		font-size: 1.08rem;
		font-style: italic;
		text-transform: uppercase;
		letter-spacing: 0.02em;
	}
</style>
