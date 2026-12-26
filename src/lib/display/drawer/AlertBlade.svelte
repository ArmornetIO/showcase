<script lang="ts">
	import type { AlertBladeVariant } from './alertBlade.svelte.js';

	interface AlertBladeProps {
		id: string;
		title?: string;
		message: string;
		variant?: AlertBladeVariant;
		duration?: number;
		action?: { label: string; onclick: () => void };
		ondismiss: (id: string) => void;
	}

	let {
		id,
		title,
		message,
		variant = 'info',
		duration = 5000,
		action,
		ondismiss
	}: AlertBladeProps = $props();

	// One colour per variant. The icon chip, rim, corner light and bloom are all
	// mixed from it in the styles, so retinting a variant is one value.
	const TINT: Record<AlertBladeVariant, string> = {
		info: 'var(--palette-teal)',
		success: 'var(--palette-emerald)',
		warn: 'var(--palette-amber)',
		danger: 'var(--palette-red)'
	};

	$effect(() => {
		if (duration <= 0) return;
		const t = setTimeout(() => ondismiss(id), duration);
		return () => clearTimeout(t);
	});
</script>

<div class="blade variant-{variant}" style:--blade-tint={TINT[variant]} role="alert" aria-live="assertive">
	<div class="blade-icon" aria-hidden="true">
		{#if variant === 'info'}
			<svg
				width="18"
				height="18"
				viewBox="0 0 16 16"
				fill="none"
				stroke="currentColor"
				stroke-width="1.5"
				stroke-linecap="round"
			>
				<circle cx="8" cy="8" r="6.5" />
				<!-- Lighter than the ring so the i reads as a letter, and the dot is
				     filled rather than stroked so it is no wider than the stem. -->
				<path d="M8 7v4.5" stroke-width="1.1" />
				<circle cx="8" cy="5" r=".65" fill="currentColor" stroke="none" />
			</svg>
		{:else if variant === 'success'}
			<svg
				width="18"
				height="18"
				viewBox="0 0 16 16"
				fill="none"
				stroke="currentColor"
				stroke-width="1.5"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				<circle cx="8" cy="8" r="6.5" />
				<path d="M5.5 8.5l2 2 3.5-4" />
			</svg>
		{:else if variant === 'warn'}
			<svg
				width="18"
				height="18"
				viewBox="0 0 16 16"
				fill="none"
				stroke="currentColor"
				stroke-width="1.5"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				<path d="M8 2.5L14 13H2L8 2.5z" />
				<!-- Same as the info i: a light stem and a filled dot. -->
				<path d="M8 6.5v3" stroke-width="1.1" />
				<circle cx="8" cy="11" r=".65" fill="currentColor" stroke="none" />
			</svg>
		{:else}
			<svg
				width="18"
				height="18"
				viewBox="0 0 16 16"
				fill="none"
				stroke="currentColor"
				stroke-width="1.5"
				stroke-linecap="round"
			>
				<circle cx="8" cy="8" r="6.5" />
				<path d="M5.5 5.5l5 5M10.5 5.5l-5 5" />
			</svg>
		{/if}
	</div>

	<div class="blade-body">
		{#if title}
			<div class="blade-title">{title}</div>
		{/if}
		<div class="blade-message">{message}</div>
		{#if action}
			<button class="blade-action" onclick={action.onclick}>{action.label}</button>
		{/if}
	</div>

	<button class="blade-close" onclick={() => ondismiss(id)} aria-label="Dismiss">
		<svg
			width="11"
			height="11"
			viewBox="0 0 9 9"
			fill="none"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="round"
		>
			<path d="M1 1l7 7M8 1L1 8" />
		</svg>
	</button>

	{#if duration > 0}
		<div class="blade-progress" style:animation-duration="{duration}ms"></div>
	{/if}
</div>

<style>
	/* A black face to sit with the console, and the variant's colour as an even
	   border all the way round: colour lives on the edge, the icon and the
	   countdown, never the face. */
	.blade {
		position: relative;
		display: flex;
		align-items: center;
		gap: 14px;
		width: 400px;
		max-width: calc(100vw - 48px);
		padding: 14px 14px 14px 18px;
		overflow: hidden;
		background: var(--bg);
		border: 1px solid color-mix(in srgb, var(--blade-tint) 55%, transparent);
		border-radius: var(--radius-surface);
		box-shadow:
			var(--glass-bevel),
			0 0 18px -8px color-mix(in srgb, var(--blade-tint) 40%, transparent),
			0 16px 40px -10px rgba(0, 0, 0, 0.75);
	}
	/* That theme exists to remove faint edges, so the border goes full strength. */
	:global([data-theme='high-contrast']) .blade {
		border-color: var(--blade-tint);
	}

	.blade-icon {
		flex-shrink: 0;
		width: 36px;
		height: 36px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: color-mix(in srgb, var(--blade-tint) 14%, transparent);
		border: 1px solid color-mix(in srgb, var(--blade-tint) 35%, transparent);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.08),
			0 0 14px -4px color-mix(in srgb, var(--blade-tint) 55%, transparent);
		color: var(--blade-tint);
	}

	/* Title and message sit as one block, centred against the icon and the
	   close, so the padding above and below the text is the same. */
	.blade-body {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.blade-title {
		font-family: var(--sans);
		font-size: 0.875rem;
		font-weight: 500;
		color: var(--fg);
		line-height: 1.35;
		text-wrap: balance;
	}
	/* --fg-muted, not --fg-dim: the black face drops --fg-dim to ~4:1, under
	   AA, and a toast is read once in passing or not at all. `pretty` keeps a
	   wrapped message from leaving one word alone on its last line. */
	.blade-message {
		font-family: var(--sans);
		font-size: 0.8125rem;
		color: var(--fg-muted);
		line-height: 1.45;
		text-wrap: pretty;
	}
	.blade-action {
		align-self: flex-start;
		margin-top: 8px;
		padding: 4px 12px;
		background: color-mix(in srgb, var(--blade-tint) 10%, transparent);
		border: 1px solid color-mix(in srgb, var(--blade-tint) 40%, transparent);
		border-radius: 999px;
		color: var(--blade-tint);
		font-family: var(--sans);
		font-size: 0.75rem;
		font-weight: 500;
		cursor: pointer;
		transition:
			background 0.15s,
			border-color 0.15s;
	}
	.blade-action:hover {
		background: color-mix(in srgb, var(--blade-tint) 22%, transparent);
		border-color: color-mix(in srgb, var(--blade-tint) 60%, transparent);
	}

	.blade-close {
		flex-shrink: 0;
		width: 26px;
		height: 26px;
		display: grid;
		place-items: center;
		padding: 0;
		border: none;
		border-radius: var(--radius-control);
		background: transparent;
		color: var(--fg-muted);
		cursor: pointer;
		transition:
			color 0.15s,
			background 0.15s;
	}
	.blade-close:hover {
		color: var(--fg);
		background: color-mix(in srgb, var(--fg) 8%, transparent);
	}

	/* Inset by the corner radius so the line ends clean instead of being
	   clipped by the curve. */
	.blade-progress {
		position: absolute;
		left: var(--radius-surface);
		right: var(--radius-surface);
		bottom: 0;
		height: 2px;
		border-radius: 2px;
		background: var(--blade-tint);
		box-shadow: 0 0 8px var(--blade-tint);
		opacity: 0.6;
		transform-origin: left;
		animation: blade-progress linear forwards;
	}
	@keyframes blade-progress {
		from {
			transform: scaleX(1);
		}
		to {
			transform: scaleX(0);
		}
	}
</style>
