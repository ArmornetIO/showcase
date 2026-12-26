<script lang="ts" module>
	/** A diff line as the engine deals it: the text and where it sits, never
	 *  whether it leaks. */
	export interface DiffLine {
		id: string;
		text: string;
		path: string;
		first: boolean;
		/** A control you hold pointing at this line. */
		hint?: string;
	}
</script>

<script lang="ts">
	// A commit about to be pushed, as a diff: every added line is a part the
	// player can flag. A control that points at a line marks it.
	import { Icon } from 'showcase';
	import Spot, { type SpotView } from '../../minigames/parts/Spot.svelte';

	let {
		message,
		lines,
		spot,
		toggle
	}: { message: string; lines: DiffLine[]; spot: (part: string) => SpotView; toggle: (part: string) => void } = $props();
</script>

<div class="diff">
	<div class="tab"><Icon name="git-branch" size={12} /> {message}</div>
	<ol>
		{#each lines as l, i (l.id)}
			{#if l.first}<li class="file"><Icon name="file-text" size={12} /> {l.path}</li>{/if}
			<li>
				<Spot view={spot(l.id)} onclick={() => toggle(l.id)}>
					<span class="ln"><span class="num">{i + 1}</span><span class="plus">+</span><code>{l.text}</code></span>
				</Spot>
				{#if l.hint}<span class="hint"><Icon name="shield-check" size={11} /> {l.hint} points here</span>{/if}
			</li>
		{/each}
	</ol>
</div>

<style>
	.diff {
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-strong);
		background: var(--surface-strong);
		overflow: hidden;
	}
	.tab {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 9px 14px;
		border-bottom: 1px solid var(--border);
		background: var(--surface-raised);
		font-family: var(--mono);
		font-size: 0.74rem;
		color: var(--fg-muted);
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 6px 0 10px;
	}
	li {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		padding: 0 8px;
	}
	.file {
		flex-direction: row;
		align-items: center;
		gap: 6px;
		margin-top: 8px;
		padding: 4px 14px;
		font-family: var(--mono);
		font-size: 0.72rem;
		color: var(--fg-dim);
	}
	.ln {
		display: flex;
		gap: 10px;
		font-family: var(--mono);
		font-size: 0.78rem;
		text-align: left;
	}
	.num {
		width: 2ch;
		text-align: right;
		color: var(--fg-dim);
	}
	.plus {
		color: var(--good);
	}
	code {
		white-space: pre-wrap;
		word-break: break-all;
	}
	.hint {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		margin: 0 0 4px 34px;
		font-size: 0.7rem;
		color: var(--accent);
	}
</style>
