<script lang="ts">
	// Two repos side by side (Fork or Fake): the shared inspect round with
	// flags, every differing line a part. The player flags the line that
	// matters and reports it; each harmless line flagged on the way costs one
	// of three points.
	import { Icon } from 'showcase';
	import InspectRound from '../../minigames/inspect/InspectRound.svelte';
	import Spot from '../../minigames/parts/Spot.svelte';
	import Why from '../../minigames/parts/Why.svelte';
	import { judgeInspect } from '../../minigames/judge.js';
	import type { InspectVerdict } from '../../minigames/round.js';
	import type { InspectItem } from '../../minigames/rounds.gen.js';
	import type { DiffLine } from '../data/types.js';

	let {
		diff,
		onfinish
	}: { diff: { left: string; right: string; lines: DiffLine[] }; onfinish: (right: number, total: number) => void } =
		$props();

	const POINTS = 3;
	const key = $derived(String(diff.lines.findIndex((l) => l.key)));
	const item = $derived<InspectItem>({
		id: 'diff',
		level: 0,
		answer: 'report',
		red: { [key]: diff.lines[Number(key)].why ?? '' },
		hint: '',
		why: ''
	});
	const parts = $derived(
		diff.lines.flatMap((l, i) => (l.a !== l.b ? [{ id: String(i), label: l.b || l.a }] : []))
	);
	let verdict = $state<InspectVerdict | null>(null);
</script>

<InspectRound
	{item}
	{verdict}
	{parts}
	flags
	calls={[{ id: 'report', label: 'Report the flagged line', icon: 'flag', tone: 'bad' }]}
	task="Flag the line that matters, then report it."
	oncommit={(a) => {
		const misses = a.flagged.filter((f) => f !== key).length;
		verdict = { ...judgeInspect(item, a, ['report']), ok: a.flagged.includes(key) };
		onfinish(verdict.ok ? Math.max(0, POINTS - misses) : 0, POINTS);
	}}
>
	{#snippet surface({ spot, toggle })}
		<div class="diff">
			<div class="cols head">
				<span><Icon name="git-branch" size={13} /> {diff.left}</span><span><Icon name="git-fork" size={13} /> {diff.right}</span>
			</div>
			{#each diff.lines as l, i (i)}
				{#if l.a !== l.b}
					<Spot view={spot(String(i))} onclick={() => toggle(String(i))}>
						<span class="cols row differs"><code>{l.a || ' '}</code><code>{l.b || ' '}</code></span>
					</Spot>
				{:else}
					<span class="cols row plain"><code>{l.a || ' '}</code><code>{l.b || ' '}</code></span>
				{/if}
			{/each}
		</div>
	{/snippet}
	{#snippet answered({ flagged })}
		{#each diff.lines as l, i (i)}
			{#if l.key || flagged.includes(String(i))}
				<Why good={!!l.key}><b>{l.key ? 'The one that matters.' : 'Different, but harmless.'}</b> {l.why ?? ''}</Why>
			{/if}
		{/each}
	{/snippet}
</InspectRound>

<style>
	.diff {
		display: grid;
		border: 1px solid var(--border);
		border-radius: var(--radius-control);
		overflow: hidden;
	}
	.cols {
		display: grid;
		grid-template-columns: 1fr 1fr;
		width: 100%;
		text-align: left;
	}
	.head span {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 8px 12px;
		font: 600 0.74rem/1 var(--mono);
		color: var(--fg);
		background: var(--surface-raised);
		border-bottom: 1px solid var(--border);
	}
	.head span + span,
	.row code + code {
		border-left: 1px solid var(--border);
	}
	/* Lines up with the flaggable rows, which sit inside a Spot's frame. */
	.plain {
		padding: 6px 9px;
		border: 1px solid transparent;
	}
	.row code {
		padding: 0 12px;
		font: 0.74rem/1.5 var(--mono);
		color: var(--fg-muted);
		white-space: pre-wrap;
		word-break: break-all;
	}
	.row.differs code + code {
		background: color-mix(in srgb, var(--accent) 8%, transparent);
		color: var(--fg);
	}
</style>
