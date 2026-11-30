<script lang="ts">
	// ── The vote board ──────────────────────────────────────────────────────────
	// Who voted for whom, once the vote is counted: each person voted for with
	// the faces of everyone who voted for them, then the skips and anybody who
	// did not vote. Faces, because a coworker is remembered by how they looked.
	// The rows come in one after another, so the room reads it as a count.
	import { Figure, Icon } from 'showcase';
	import type { FigureLook } from './figures.js';
	import { voteRows } from './vote-result.js';

	interface Props {
		votes: Record<string, string>;
		/** Who the vote walked out, "" for nobody. */
		out?: string;
		/** Everybody who could have voted, for the "did not vote" row. */
		eligible?: string[];
		me?: string;
		nameOf: (seat: string) => string;
		looks?: Record<string, FigureLook>;
		/** Seconds between rows coming in; 0 shows them all at once. */
		step?: number;
	}
	let { votes, out = '', eligible = [], me, nameOf, looks, step = 0.3 }: Props = $props();

	const rows = $derived(voteRows(votes, out, eligible));
	const top = $derived(Math.max(1, ...rows.map((r) => r.voters.length)));
</script>

{#snippet face(seat: string, size: number)}
	{@const l = looks?.[seat]}
	<span class="face" class:me={seat === me} style:width="{size}px" style:height="{size}px" style:--tone={l?.art.trim ?? 'var(--accent)'} title={seat === me ? 'You' : nameOf(seat)}>
		{#if l}<Figure klass={l.skin} art={l.art} crop="bust" />{:else}<b>{nameOf(seat).slice(0, 1)}</b>{/if}
	</span>
{/snippet}

<ol class="board" aria-label="Who voted for whom">
	{#each rows as r, i (r.kind + (r.seat ?? ''))}
		<li class="row {r.kind}" class:out={r.kind === 'person' && r.seat === out} class:mine={!!me && r.voters.includes(me)} style:--d="{i * step}s">
			<span class="target">
				{#if r.kind === 'person' && r.seat}
					{@render face(r.seat, 38)}
					<span class="name">
						<b>{r.seat === me ? 'You' : nameOf(r.seat)}</b>
						{#if r.seat === out}<i class="tag">walked out</i>{/if}
					</span>
				{:else}
					<span class="face blank" style:width="38px" style:height="38px"><Icon name={r.kind === 'skip' ? 'minus' : 'clock'} size={16} /></span>
					<span class="name"><b>{r.kind === 'skip' ? 'Skip' : 'Did not vote'}</b></span>
				{/if}
			</span>
			<span class="voters">
				{#each r.voters as v (v)}{@render face(v, 26)}{/each}
				{#if me && r.voters.includes(me)}<i class="yours">your vote</i>{/if}
			</span>
			<span class="count">
				<span class="bar"><span style:width="{(100 * r.voters.length) / top}%"></span></span>
				<b>{r.voters.length}</b>
			</span>
		</li>
	{/each}
</ol>

<style>
	.board {
		display: grid;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.row {
		display: grid;
		grid-template-columns: minmax(150px, 1.1fr) minmax(0, 1.4fr) 90px;
		align-items: center;
		gap: 12px;
		padding: 6px 10px;
		border: 1px solid var(--border);
		border-radius: var(--r-md, 10px);
		background: color-mix(in srgb, var(--bg) 70%, transparent);
		animation: row-in 0.35s ease both;
		animation-delay: var(--d, 0s);
	}
	@keyframes row-in {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.row {
			animation: none;
		}
	}
	.row.out {
		border-color: color-mix(in srgb, var(--palette-red) 60%, transparent);
		background: color-mix(in srgb, var(--palette-red) 12%, var(--bg));
	}
	.row.none {
		opacity: 0.7;
	}
	.target {
		display: flex;
		align-items: center;
		gap: 10px;
		min-width: 0;
	}
	.name {
		display: grid;
		min-width: 0;
	}
	.name b {
		overflow: hidden;
		font-size: 14px;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--fg);
	}
	.tag,
	.yours {
		font-family: var(--mono);
		font-size: 9px;
		font-style: normal;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}
	.tag {
		color: var(--palette-red);
	}
	.yours {
		margin-left: 6px;
		color: var(--accent);
	}
	.voters {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 3px;
		min-width: 0;
	}
	.count {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
		gap: 8px;
	}
	.count b {
		font-family: var(--mono);
		font-size: 16px;
		color: var(--fg);
	}
	.bar {
		height: 4px;
		border-radius: 999px;
		background: var(--border);
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
		background: var(--fg-dim);
	}
	.row.out .bar span {
		background: var(--palette-red);
	}
	.face {
		display: inline-grid;
		place-items: center;
		flex: none;
		overflow: hidden;
		border-radius: 50%;
		border: 2px solid color-mix(in srgb, var(--tone) 70%, transparent);
		background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--tone) 28%, var(--bg)), var(--bg) 78%);
		color: var(--fg);
		font-family: var(--mono);
		font-size: 11px;
	}
	.face :global(svg) {
		width: 100%;
		height: 100%;
	}
	.face.me {
		box-shadow: 0 0 0 2px var(--accent);
	}
	.face.blank {
		--tone: var(--border-strong);
		color: var(--fg-dim);
	}
</style>
