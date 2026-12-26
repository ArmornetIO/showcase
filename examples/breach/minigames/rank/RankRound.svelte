<script lang="ts" module>
	import type { IconName } from 'showcase';
	import type { PlanView } from './plan.svelte.js';

	/** A stage of a rank game: a plan the student fills under its limit, or
	 *  the outcome that plan met. */
	export type RankStage = PlanStage | OutcomeStage;

	interface Aside {
		/** Heads the side panel. */
		label: string;
		/** Extra lists under it, each with its own heading. */
		sections?: { label: string; lines: string[] }[];
	}

	export interface PlanStage extends Aside {
		kind: 'plan';
		prompt: string;
		plan: PlanView;
		/** What a pick shows in the plan panel. */
		show: (id: string, option: string) => { icon: IconName; name: string; sub: string };
		/** Takes a pick out from the plan panel; without it, picks stay put there. */
		onremove?: (id: string) => void;
		/** Said when nothing is picked yet. */
		empty: string;
		/** Said when the plan has no room left. */
		full: string;
		/** Under the plan panel. */
		foot?: string;
		lock: string;
	}

	export interface OutcomeStage extends Aside {
		kind: 'outcome';
		tally: { value: number; label: string; tone?: 'good' | 'bad' }[];
		/** The verdict bar's content, worked out by the pack. */
		verdict: { ok: boolean; title: string; text?: string; next: string };
	}
</script>

<script lang="ts">
	// One rank round: fill a plan with no more than the limit allows and lock
	// it in, or read the outcome the last plan met. The pack builds each
	// stage from its own rules, so an outcome stage is the verdict, worked out
	// by the host's pack; the round only draws it. The board is the pack's.
	import type { Snippet } from 'svelte';
	import { Button, Icon } from 'showcase';
	import SlotBar from './SlotBar.svelte';

	let {
		item,
		oncommit,
		note,
		onhint,
		board
	}: {
		item: RankStage;
		/** Locks the plan in. */
		oncommit: () => void;
		/** A refusal (a pick that won't fit) or a hint, under the board. */
		note: { ok: boolean; text: string } | null;
		onhint: () => void;
		board: Snippet;
	} = $props();

	const s = $derived(item);
	const units = (n: number) => `${n} ${n === 1 ? 'slot' : 'slots'}`;
</script>

<div class="board">
	<div class="main">
		{@render board()}

		{#if note}
			<p class="note" class:ok={note.ok} role="status">
				<Icon name={note.ok ? 'info' : 'x'} size={14} />{note.text}
			</p>
		{/if}

		{#if s.kind === 'plan'}
			<!-- A challenge, never a gate: the plan can run with any number of slots filled. -->
			<div class="onward">
				<span>
					{s.plan.free > 0 ? `${units(s.plan.free)} still free.` : s.full}
					<button class="link" onclick={onhint}>Give me a hint</button>
				</span>
				<Button variant="primary" onclick={oncommit}>{s.lock}<Icon name="arrow-right" size={14} /></Button>
			</div>
		{/if}
	</div>
	<aside class="notes" aria-label="Plan">
		<span class="label">{s.label}</span>
		{#if s.kind === 'plan'}
			{@const plan = s.plan}
			{@const rows = plan.ids().map((id) => ({ id, ...s.show(id, plan.picks[id]) }))}
			<!-- A pick that takes none of the limit, like a mitigation, stays off the bar. -->
			<SlotBar
				total={plan.limit}
				picks={rows
					.map((r) => ({ id: r.id, icon: r.icon, name: r.name, cost: plan.costOf(r.id) }))
					.filter((r) => r.cost > 0)}
			/>
			<ul>
				{#each rows as r (r.id)}
					<li class="have">
						<Icon name={r.icon} size={14} />
						<span><b>{r.name}</b><em>{r.sub}</em></span>
						{#if s.onremove}
							{@const remove = s.onremove}
							<button class="x" aria-label="Take out the {r.name}" onclick={() => remove(r.id)}
								><Icon name="x" size={12} /></button
							>
						{/if}
					</li>
				{:else}
					<li>{s.empty}</li>
				{/each}
			</ul>
			{#if s.foot}<small class="foot">{s.foot}</small>{/if}
		{:else}
			<ul class="tally">
				{#each s.tally as t (t.label)}
					<li class:good={t.tone === 'good'} class:bad={t.tone === 'bad'}><b>{t.value}</b><span>{t.label}</span></li>
				{/each}
			</ul>
		{/if}
		{#each s.sections ?? [] as sec (sec.label)}
			{#if sec.lines.length}
				<span class="label">{sec.label}</span>
				<ul class="costs">
					{#each sec.lines as c (c)}<li>{c}</li>{/each}
				</ul>
			{/if}
		{/each}
	</aside>
</div>

<style>
	.board {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 230px;
		gap: 16px;
		align-items: start;
	}
	.main {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
	}
	.note {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		padding: 10px 12px;
		border-radius: var(--radius-surface);
		border: 1px solid color-mix(in srgb, var(--bad) 45%, transparent);
		background: color-mix(in srgb, var(--bad) 10%, var(--bg));
		font-size: 0.85rem;
	}
	.note.ok {
		border-color: color-mix(in srgb, var(--accent) 50%, transparent);
		background: color-mix(in srgb, var(--accent) 10%, var(--bg));
	}
	.note :global(svg) {
		flex-shrink: 0;
	}
	.onward {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 10px 16px;
		margin-top: 6px;
		padding-top: 14px;
		border-top: 1px solid var(--border);
		font-size: 0.84rem;
		color: var(--fg-muted);
	}
	.link {
		border: 0;
		padding: 0;
		margin-left: 4px;
		background: none;
		color: var(--accent);
		font: inherit;
		text-decoration: underline;
		cursor: pointer;
	}
	.notes {
		position: sticky;
		top: 12px;
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 14px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border);
		background: var(--surface-raised);
	}
	.label {
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.notes ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.notes li {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		padding: 6px 8px;
		border-radius: 8px;
		font-size: 0.8rem;
		color: var(--fg-dim);
	}
	.notes li :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
	}
	.notes li.have {
		color: var(--fg);
		background: color-mix(in srgb, var(--accent) 10%, transparent);
	}
	.notes li > span {
		flex: 1;
		min-width: 0;
	}
	.notes li b {
		display: block;
		font-weight: 600;
	}
	.notes li em {
		font-style: normal;
		font-size: 0.72rem;
		color: var(--fg-dim);
	}
	.x {
		display: grid;
		place-items: center;
		padding: 2px;
		border: 0;
		background: none;
		color: var(--fg-dim);
		cursor: pointer;
	}
	.x:hover {
		color: var(--fg);
	}
	.tally li {
		align-items: baseline;
	}
	.tally b {
		font-size: 1.3rem;
		font-variant-numeric: tabular-nums;
	}
	.notes .tally li b {
		display: inline;
	}
	.tally li.good b {
		color: var(--good);
	}
	.tally li.bad b {
		color: var(--bad);
	}
	.notes .costs li {
		padding: 0 0 0 10px;
		border-left: 2px solid var(--border-strong);
		border-radius: 0;
		font-size: 0.76rem;
		line-height: 1.4;
		color: var(--fg-muted);
	}
	.foot {
		font-size: 0.74rem;
		line-height: 1.4;
		color: var(--fg-muted);
	}
	@container player (max-width: 860px) {
		.board {
			grid-template-columns: 1fr;
		}
		.notes {
			position: static;
			order: -1;
		}
	}
</style>
