<script lang="ts">
	// Lock 2: a card in a keyword cipher, and the room around it where the
	// keyword is hidden. Each letter of the guess shows what it decodes to.
	import { Icon, Input } from 'showcase';
	import Paper from './Paper.svelte';
	import type { Cell, CipherSetup } from '../cipher.js';

	let {
		setup,
		grid,
		value,
		solved,
		looked = $bindable(),
		ontype
	}: {
		setup: CipherSetup;
		/** The card, word by word, decoded under the current guess. */
		grid: Cell[][];
		value: string;
		solved: boolean;
		/** Things in the room already turned over. */
		looked: string[];
		ontype: (v: string) => void;
	} = $props();
</script>

<div class="room" class:four={setup.room.length > 3}>
	{#each setup.room as r (r.name)}
		{@const seen = setup.roomOpen || looked.includes(r.name)}
		<button class="thing" class:seen type="button" onclick={() => (looked = seen ? looked : [...looked, r.name])}>
			<span class="icon"><Icon name={r.icon} size={16} /></span>
			<span><b>{r.name}</b><small>{seen ? r.text : 'Look closer'}</small></span>
		</button>
	{/each}
</div>
<Paper label="A card under the microscope">
	<div class="words">
		{#each grid as word, w (w)}
			<span class="word">
				{#each word as c, j (j)}
					<span class="cell" class:keyed={!!c.key}>
						<b>{c.cipher}</b><em>{c.key || '·'}</em><i>{c.key ? c.plain : ''}</i>
					</span>
				{/each}
			</span>
		{/each}
	</div>
	<p class="legend">Top: the code · Middle: the keyword letter · Bottom: what it reads as</p>
</Paper>
<div class="field">
	<Input
		{value}
		placeholder={setup.keyLength ? `Type the keyword (${setup.keyword.length} letters)` : 'Type the keyword'}
		label="Keyword"
		maxlength={20}
		autocomplete="off"
		spellcheck={false}
		disabled={solved}
		oninput={(e) => ontype(e.currentTarget.value)}
	/>
</div>

<style>
	.room {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
		margin-bottom: 12px;
	}
	.room.four {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.thing {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 10px 12px;
		border-radius: var(--radius-surface);
		border: 1px dashed var(--border-strong);
		background: transparent;
		color: var(--fg);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.thing:hover {
		border-color: var(--border-accent);
	}
	.thing.seen {
		border-style: solid;
		background: var(--surface-raised);
		cursor: default;
	}
	.icon {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 30px;
		height: 30px;
		border-radius: 8px;
		background: var(--accent-faint-strong);
		color: var(--accent);
	}
	.thing b {
		display: block;
		font-size: 0.86rem;
	}
	.thing small {
		font-size: 0.76rem;
		line-height: 1.35;
		color: var(--fg-muted);
	}
	.words {
		display: flex;
		flex-wrap: wrap;
		gap: 10px 16px;
		margin-top: 10px;
	}
	.word {
		display: flex;
		gap: 2px;
	}
	.cell {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 1.25rem;
		font-family: var(--mono);
		line-height: 1.35;
	}
	.cell b {
		font-size: 0.95rem;
		font-weight: 600;
	}
	.cell em {
		font-style: normal;
		font-size: 0.68rem;
		color: var(--fg-dim);
	}
	.cell.keyed em {
		color: var(--accent);
	}
	.cell i {
		min-height: 1.35em;
		font-style: normal;
		font-size: 0.95rem;
		font-weight: 700;
		color: var(--accent-bright);
	}
	.legend {
		margin: 10px 0 0;
		font-size: 0.72rem;
		color: var(--fg-dim);
	}
	.field {
		margin-top: 12px;
	}
	@container player (max-width: 620px) {
		.room {
			grid-template-columns: 1fr;
		}
	}
</style>
