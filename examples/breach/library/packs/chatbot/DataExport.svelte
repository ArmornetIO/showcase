<script lang="ts" module>
	/** One line of the export, built from what was sent and how the settings were left. */
	export interface Line {
		id: string;
		app: 'quill' | 'kindred';
		kind: string;
		text: string;
		private: boolean;
		tags: string[];
	}
</script>

<script lang="ts">
	// The data export both apps sent back: a plain downloaded page, the way
	// these requests arrive. The student marks rows to ask them to delete.
	import { Icon } from 'showcase';
	import Browser from './Browser.svelte';
	import { CHATBOT } from './chatbot.gen.js';
	import type { Values } from '../../../minigames/rounds.gen.js';

	let {
		lines,
		values,
		selected = $bindable(),
		answered
	}: { lines: Line[]; values: Values; selected: string[]; answered: boolean } = $props();

	const toggle = (id: string) => {
		if (!answered) selected = selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id];
	};
	const kept = $derived(
		`Chats: ${values.history === 'Forever' ? 'kept forever' : values.history === '30 days' ? 'kept 30 days' : 'history off'} · training ${values.train === 'on' ? 'on' : 'off'} · ad partners ${values.partners === 'on' ? 'on' : 'off'}`
	);
</script>

<Browser url="my-data-export.html" icon="download">
	<div class="x-body">
		<h3>Your data export</h3>
		{#each ['quill', 'kindred'] as const as a (a)}
			<section>
				<div class="x-app">
					<b>{CHATBOT.apps[a].name}</b>
					<small>{a === 'quill' ? 'Managed by Northfield USD · deleted each June' : kept}</small>
				</div>
				{#each lines.filter((r) => r.app === a) as r (r.id)}
					{@const mark = selected.includes(r.id)}
					<button
						class="x-row"
						class:mark
						class:bad={answered && r.private}
						class:fine={answered && !r.private}
						role="checkbox"
						aria-checked={mark}
						disabled={answered}
						onclick={() => toggle(r.id)}
					>
						<span class="box">{#if mark}<Icon name="check" size={11} strokeWidth={3} />{/if}</span>
						<span class="x-kind">{r.kind}</span>
						<span class="x-text">{r.text}<small>{r.tags.join(' · ')}</small></span>
						{#if answered}<span class="x-verdict">{r.private ? (mark ? 'Deleting' : 'Missed') : 'OK to keep'}</span>{/if}
					</button>
				{:else}
					<p class="x-empty">Nothing from you.</p>
				{/each}
			</section>
		{/each}
	</div>
</Browser>

<style>
	.x-body {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 14px 16px 18px;
		background: color-mix(in srgb, var(--palette-slate) 5%, white);
	}
	.x-body h3 {
		margin: 0;
		font-size: 1.1rem;
	}
	.x-body section {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.x-app {
		display: flex;
		flex-direction: column;
		padding-bottom: 4px;
		border-bottom: 1px solid color-mix(in srgb, var(--palette-slate) 30%, white);
	}
	.x-app small {
		font-size: 0.72rem;
		color: color-mix(in srgb, var(--palette-slate) 70%, black);
	}
	.x-row {
		display: grid;
		grid-template-columns: auto 84px minmax(0, 1fr) auto;
		align-items: start;
		gap: 10px;
		padding: 8px 10px;
		border-radius: 8px;
		border: 1px solid color-mix(in srgb, var(--palette-slate) 30%, white);
		background: white;
		color: color-mix(in srgb, var(--palette-slate) 20%, black);
		font: inherit;
		font-size: 0.8rem;
		text-align: left;
		cursor: pointer;
	}
	.x-row:hover:not(:disabled) {
		border-color: color-mix(in srgb, var(--palette-slate) 70%, white);
	}
	.x-row:disabled {
		cursor: default;
	}
	.x-row.mark {
		border-color: var(--palette-gold);
		background: color-mix(in srgb, var(--palette-slate) 5%, white);
	}
	.x-row.bad {
		border-color: color-mix(in srgb, var(--palette-rose) 75%, black);
		background: color-mix(in srgb, var(--palette-slate) 10%, white);
	}
	.x-row.fine {
		border-color: color-mix(in srgb, var(--palette-green) 70%, white);
		background: color-mix(in srgb, var(--palette-slate) 5%, white);
	}
	.box {
		display: grid;
		place-items: center;
		width: 16px;
		height: 16px;
		margin-top: 1px;
		border-radius: 4px;
		border: 1.5px solid var(--palette-slate);
		background: white;
		color: white;
	}
	.x-row.mark .box {
		border-color: color-mix(in srgb, var(--palette-orange) 80%, black);
		background: color-mix(in srgb, var(--palette-orange) 80%, black);
	}
	.x-kind {
		font-family: var(--mono);
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: color-mix(in srgb, var(--palette-slate) 70%, black);
		padding-top: 2px;
	}
	.x-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		overflow-wrap: anywhere;
	}
	.x-text small {
		font-size: 0.68rem;
		color: color-mix(in srgb, var(--palette-slate) 90%, black);
	}
	.x-verdict {
		font-size: 0.7rem;
		font-weight: 700;
		white-space: nowrap;
	}
	.x-row.bad .x-verdict {
		color: color-mix(in srgb, var(--palette-rose) 40%, black);
	}
	.x-row.fine .x-verdict {
		color: color-mix(in srgb, var(--palette-emerald) 55%, black);
	}
	.x-empty {
		margin: 0;
		font-size: 0.78rem;
		color: color-mix(in srgb, var(--palette-slate) 90%, black);
	}
	@container player (max-width: 760px) {
		.x-row {
			grid-template-columns: auto minmax(0, 1fr);
		}
		.x-kind,
		.x-text,
		.x-verdict {
			grid-column: 2;
		}
	}
</style>
