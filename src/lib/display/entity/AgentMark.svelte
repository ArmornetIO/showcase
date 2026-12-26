<script lang="ts" module>
	/** A Line session's state as an operator reads it. `resuming` is a dropped
	 *  socket whose session is still held (Line resumes; it is not a departure);
	 *  `closed` is the session over. */
	export type LineState = 'connecting' | 'live' | 'resuming' | 'closed';
</script>

<script lang="ts">
	// An agent's face: its mode's glyph on a tile in the mode's colour, with its
	// Line state as a pip on the corner. One drawing for every place an agent
	// appears, so a roster, a drawer and a log row agree on who is who.
	import Icon from '../../icons/Icon.svelte';
	import { modeIconName } from '../../icons/mode-tool-icons.js';
	import { modeMeta } from '../../mesh-studio/modes.gen.js';

	interface Props {
		/** The mode's wire value. Unknown modes draw the fallback glyph. */
		mode: string;
		line: LineState;
		size?: number;
	}

	let { mode, line, size = 32 }: Props = $props();

	const meta = $derived(modeMeta(mode));
</script>

<span
	class="agent-mark"
	data-line={line}
	style:--mode={meta?.color ?? 'var(--fg-dim)'}
	style:--size="{size}px"
	title="{meta?.label ?? mode} · {line}"
>
	<Icon name={modeIconName(mode)} size={Math.round(size * 0.6)} strokeWidth={1.6} />
	<span class="pip" aria-hidden="true"></span>
</span>

<style>
	.agent-mark {
		position: relative;
		display: inline-grid;
		place-items: center;
		flex-shrink: 0;
		width: var(--size);
		height: var(--size);
		/* The mode colour is catalogue data (each mode's Describe()), not a
		   design choice, which is why it is not a token. */
		color: var(--mode);
		background: color-mix(in srgb, var(--mode) 12%, transparent);
		border: 1px solid color-mix(in srgb, var(--mode) 45%, transparent);
		clip-path: polygon(0 0, calc(100% - 7px) 0, 100% 7px, 100% 100%, 7px 100%, 0 calc(100% - 7px));
		transition:
			filter 0.3s,
			opacity 0.3s;
	}
	.agent-mark[data-line='closed'] {
		filter: grayscale(1);
		opacity: 0.45;
	}

	.pip {
		position: absolute;
		inset-inline-end: 1px;
		inset-block-end: 1px;
		width: 7px;
		height: 7px;
		border-radius: 50%;
		box-shadow: 0 0 0 2px var(--bg-elev);
	}
	[data-line='live'] .pip {
		background: var(--palette-emerald);
	}
	[data-line='connecting'] .pip {
		background: var(--accent);
		animation: agent-mark-blink 1s steps(2) infinite;
	}
	[data-line='resuming'] .pip {
		background: transparent;
		border: 1.5px solid var(--palette-amber);
		border-top-color: transparent;
		animation: agent-mark-spin 0.9s linear infinite;
	}
	[data-line='closed'] .pip {
		background: var(--palette-red);
	}

	@keyframes agent-mark-spin {
		to {
			transform: rotate(360deg);
		}
	}
	@keyframes agent-mark-blink {
		50% {
			opacity: 0.2;
		}
	}
</style>
