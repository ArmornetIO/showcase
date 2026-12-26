<script lang="ts">
	// ── The lost-shift banner ────────────────────────────────────────────────────
	// A restart the office could not survive puts the table back in its lobby,
	// everybody still in their chair. Without this the lobby looks like any
	// fresh table and the shift that was running simply never happened. It says
	// what did, until the next shift starts and the server stops sending it.
	import type { TableSocket } from '../net.svelte.js';

	interface Props {
		socket: TableSocket | null;
		class?: string;
	}

	let { socket, class: cls = '' }: Props = $props();

	let dismissed = $state(false);
	const lost = $derived(socket?.view?.resume?.kind === 'lost');
</script>

{#if lost && !dismissed}
	<div class="resume pointer-events-auto {cls}" role="status" aria-live="polite">
		<div class="tape" aria-hidden="true"></div>
		<div class="body">
			<div class="eyebrow"><span class="dot"></span>Incident · shift interrupted</div>
			<div class="headline">The server updated mid-game.</div>
			<div class="detail">
				That shift couldn't be resumed: nobody won it and nothing was recorded. Your seat is
				still yours.
			</div>
		</div>
		<button class="close" aria-label="Dismiss" onclick={() => (dismissed = true)}>×</button>
	</div>
{/if}

<style>
	.resume {
		--hue: #f87171;
		position: relative;
		display: flex;
		align-items: stretch;
		gap: 0.9rem;
		width: min(30rem, calc(100vw - 2rem));
		padding: 0.75rem 0.9rem 0.8rem 0;
		overflow: hidden;
		color: #f5f5f4;
		border: 1px solid color-mix(in srgb, var(--hue) 45%, transparent);
		border-radius: 0.6rem;
		background:
			radial-gradient(120% 140% at 0% 0%, color-mix(in srgb, var(--hue) 22%, transparent), transparent 60%),
			color-mix(in srgb, var(--hue) 8%, var(--bg-elev, #0b0f16));
		box-shadow:
			0 10px 32px rgba(0, 0, 0, 0.45),
			inset 0 0 0 1px rgba(255, 255, 255, 0.03);
		backdrop-filter: blur(10px);
		animation: drop-in 420ms cubic-bezier(0.2, 0.9, 0.25, 1.15) both;
	}

	/* Hazard tape down the leading edge: the office's own language for "do
	   not cross", rather than an error colour on a box. */
	.tape {
		flex: 0 0 0.55rem;
		background: repeating-linear-gradient(
			-45deg,
			var(--hue) 0 6px,
			color-mix(in srgb, var(--hue) 15%, #0b0f16) 6px 12px
		);
		opacity: 0.9;
	}

	.body {
		display: grid;
		gap: 0.2rem;
		min-width: 0;
	}

	.eyebrow {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-family: var(--font-mono, ui-monospace, monospace);
		font-size: 0.6rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--hue);
	}

	.dot {
		width: 0.4rem;
		height: 0.4rem;
		border-radius: 999px;
		background: var(--hue);
		box-shadow: 0 0 0 0 color-mix(in srgb, var(--hue) 60%, transparent);
		animation: beacon 1.8s ease-out infinite;
	}

	.headline {
		font-size: 0.95rem;
		font-weight: 600;
		letter-spacing: 0.01em;
	}

	.detail {
		font-size: 0.75rem;
		line-height: 1.35;
		color: rgba(245, 245, 244, 0.72);
	}

	.close {
		align-self: flex-start;
		margin-left: auto;
		padding: 0 0.25rem;
		font-size: 1.1rem;
		line-height: 1;
		color: rgba(245, 245, 244, 0.55);
		background: none;
		border: 0;
		cursor: pointer;
	}
	.close:hover,
	.close:focus-visible {
		color: #f5f5f4;
	}

	@keyframes drop-in {
		from {
			opacity: 0;
			transform: translateY(-0.6rem) scale(0.98);
		}
	}

	@keyframes beacon {
		70% {
			box-shadow: 0 0 0 0.45rem transparent;
		}
		100% {
			box-shadow: 0 0 0 0 transparent;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.resume,
		.dot {
			animation: none;
		}
	}
</style>
