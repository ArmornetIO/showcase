<script lang="ts">
	// Two repos side by side; click the line that matters (Fork or Fake).
	// A harmless difference says why it's harmless and costs a try.
	import { Icon } from 'showcase';
	import type { MiniGame } from '../data/types.js';

	type G = Extract<MiniGame, { kind: 'diff' }>;
	let { g, onfinish }: { g: G; onfinish: (right: number, total: number) => void } = $props();

	const TRIES = 3;
	let tried = $state<number[]>([]);
	let found = $state(false);
	const misses = $derived(tried.filter((i) => !g.lines[i].key).length);
	function pick(i: number) {
		if (found || tried.includes(i)) return;
		tried = [...tried, i];
		if (g.lines[i].key) {
			found = true;
			onfinish(Math.max(0, TRIES - misses), TRIES);
		}
	}
	const last = $derived(tried.at(-1));
</script>

<div class="diff">
	<div class="cols head"><span><Icon name="git-branch" size={13} /> {g.left}</span><span><Icon name="git-fork" size={13} /> {g.right}</span></div>
	{#each g.lines as l, i (i)}
		{@const differs = l.a !== l.b}
		<button
			class="cols row"
			class:differs
			class:miss={tried.includes(i) && !l.key}
			class:hit={found && l.key}
			disabled={found}
			onclick={() => pick(i)}
		>
			<code>{l.a || ' '}</code>
			<code>{l.b || ' '}</code>
		</button>
	{/each}
</div>

{#if last !== undefined}
	{@const l = g.lines[last]}
	<p class="g-why" class:good={!!l.key}>
		<b>{l.key ? 'That is the one.' : l.a === l.b ? 'Same in both.' : 'Different, but harmless.'}</b>
		{l.why ?? (l.a === l.b ? 'This line is identical in the two repos.' : '')}
	</p>
{/if}
{#if !found}
	<p class="g-note">Click the line that matters. {misses ? `${misses} ${misses === 1 ? 'miss' : 'misses'} so far.` : ''}</p>
{/if}

<style>
	.diff {
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 10px;
		overflow: hidden;
	}
	.cols {
		display: grid;
		grid-template-columns: 1fr 1fr;
		width: 100%;
	}
	.head span {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 8px 12px;
		font: 600 0.74rem/1 var(--mono);
		color: #cfdbe1;
		background: rgba(255, 255, 255, 0.04);
		border-bottom: 1px solid rgba(255, 255, 255, 0.08);
	}
	.head span + span {
		border-left: 1px solid rgba(255, 255, 255, 0.08);
	}
	.row {
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		text-align: left;
		cursor: pointer;
	}
	.row code {
		padding: 3px 12px;
		font: 0.74rem/1.6 var(--mono);
		color: #b9c5cc;
		white-space: pre-wrap;
		word-break: break-all;
	}
	.row code + code {
		border-left: 1px solid rgba(255, 255, 255, 0.08);
	}
	.row.differs code + code {
		background: rgba(250, 204, 21, 0.06);
		color: #fef3c7;
	}
	.row:hover:not(:disabled) code {
		background: rgba(34, 211, 238, 0.1);
	}
	.row.miss code {
		background: rgba(255, 255, 255, 0.04);
		color: #6b7d88;
		text-decoration: line-through;
	}
	.row.hit code {
		background: rgba(248, 113, 113, 0.18);
		color: #fecaca;
	}
	.g-why,
	.g-note {
		margin-top: 12px;
	}
</style>
