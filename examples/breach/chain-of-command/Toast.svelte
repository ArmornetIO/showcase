<script lang="ts">
	// The one-line message at the bottom of the screen ("Connected.", "+15 min")
	// that shows for a moment whenever the game says something.
	import type { Game } from './game.svelte.js';

	/** held: stays up without fading in or out, for the Game studio. */
	let { toast, held = false }: { toast: Game['toast']; held?: boolean } = $props();

	let shown = $state(false);
	$effect(() => {
		if (!toast || held) return;
		void toast.at;
		shown = true;
		const t = setTimeout(() => (shown = false), 2400);
		return () => clearTimeout(t);
	});
</script>

{#if toast && (shown || held)}
	{#key toast.at}
		<div class="toast {toast.tone}" class:held role="status">{toast.text}</div>
	{/key}
{/if}

<style>
	.toast {
		position: absolute;
		left: 50%;
		bottom: 84px;
		translate: -50% 0;
		z-index: 20;
		padding: 10px 16px;
		border-radius: 999px;
		background: rgba(8, 11, 18, 0.94);
		border: 1px solid rgba(34, 211, 238, 0.45);
		font-size: 0.84rem;
		color: #fff;
		animation: toast 2.4s ease both;
		pointer-events: none;
	}
	.toast.held {
		animation: none;
	}
	.toast.good {
		border-color: rgba(245, 196, 81, 0.6);
	}
	.toast.warn {
		border-color: rgba(248, 113, 113, 0.6);
		color: #fecaca;
	}
	@keyframes toast {
		0% {
			opacity: 0;
			transform: translateY(8px);
		}
		10%,
		85% {
			opacity: 1;
			transform: none;
		}
		100% {
			opacity: 0;
		}
	}
</style>
