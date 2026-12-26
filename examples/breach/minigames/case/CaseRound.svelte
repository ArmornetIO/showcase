<script lang="ts">
	// One case round: examine enough clues to solve it, then answer the
	// questions one at a time. The host says which question is up; each
	// answer goes up with oncommit, and the verdict shows which was right and
	// why. The habit and the debrief are the host's.
	import type { Snippet } from 'svelte';
	import { Button, Icon } from 'showcase';
	import ClueCard from './ClueCard.svelte';
	import type { CaseVerdict, RoundProps } from '../round.js';
	import type { Case } from '../rounds.gen.js';

	let {
		item,
		verdict,
		oncommit,
		question,
		opened = $bindable([]),
		onsolve,
		big = false,
		aside
	}: RoundProps<Case, number, CaseVerdict> & {
		/** The question up, by index; null while the clues are being read. */
		question: number | null;
		/** The clues examined so far, by index. */
		opened?: number[];
		/** Called when enough clues are open and the player goes to solve. */
		onsolve: () => void;
		/** Bigger targets and type, same layout. */
		big?: boolean;
		/** The host's line before the answers: the hint. */
		aside?: Snippet;
	} = $props();

	const q = $derived(question === null ? null : item.questions[question]);
	const left = $derived(item.need - opened.length);
	let picked = $state<number | null>(null);
	let asked = $state<number | null>(null);
	// A new question clears the last pick.
	const pick = $derived(asked === question ? picked : null);

	function open(i: number) {
		if (!opened.includes(i)) opened = [...opened, i];
	}
	function answer(i: number) {
		if (pick !== null) return;
		picked = i;
		asked = question;
		oncommit(i);
	}
	const result = (i: number) =>
		!verdict || pick === null ? null : i === verdict.right ? 'right' : pick === i ? 'wrong' : 'off';
</script>

<div class="case" class:big>
	<h3>{item.title}</h3>
	<p>{item.setup}</p>
</div>

<div class="board">
	{#each item.clues as clue, i (clue.title)}
		{@const seen = opened.includes(i)}
		{#if q === null || seen}
			<ClueCard {clue} {seen} solving={q !== null} {big} onopen={() => open(i)} />
		{/if}
	{/each}
</div>

{#if q === null}
	<Button variant="primary" disabled={left > 0} onclick={onsolve}><Icon name="flag" size={14} />Solve the case</Button>
{:else}
	<div class="question" class:big>
		<span class="label">Question {question! + 1} of {item.questions.length}</span>
		<h4>{q.q}</h4>
		{#if pick === null}{@render aside?.()}{/if}
		<div class="opts">
			{#each q.options as o, i (o.text)}
				{@const v = result(i)}
				<button
					class="opt"
					class:right={v === 'right'}
					class:wrong={v === 'wrong'}
					class:off={v === 'off'}
					disabled={pick !== null}
					onclick={() => answer(i)}
				>
					<span class="o-text">
						{#if v === 'right'}<Icon name="check-circle" size={16} />{:else if v === 'wrong'}<Icon
								name="x-circle"
								size={16}
							/>{/if}
						{o.text}
					</span>
					{#if v === 'right' || v === 'wrong'}<small>{o.why}</small>{/if}
				</button>
			{/each}
		</div>
	</div>
{/if}

<style>
	.case h3 {
		margin: 0;
		font-size: 1.15rem;
	}
	.case p {
		margin: 6px 0 0;
		max-width: 70ch;
		font-size: 0.9rem;
		line-height: 1.5;
		color: var(--fg-muted);
	}
	.case.big p {
		font-size: 1rem;
	}
	.board {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
		margin-top: 16px;
	}
	.label {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.question {
		margin-top: 18px;
	}
	.question h4 {
		margin: 4px 0 12px;
		font-size: 1.05rem;
	}
	.opts {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.opt {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 12px 14px;
		border-radius: var(--radius-control);
		border: 1px solid var(--border-strong);
		background: var(--surface-raised);
		color: var(--fg);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.opt:hover:not(:disabled) {
		border-color: color-mix(in srgb, var(--accent) 45%, transparent);
		background: color-mix(in srgb, var(--accent) 10%, transparent);
	}
	.opt:disabled {
		cursor: default;
	}
	.opt.right {
		border-color: var(--good);
		background: color-mix(in srgb, var(--good) 10%, transparent);
	}
	.opt.right :global(svg) {
		color: var(--good);
	}
	.opt.wrong {
		border-color: var(--bad);
		background: color-mix(in srgb, var(--bad) 10%, transparent);
	}
	.opt.wrong :global(svg) {
		color: var(--bad);
	}
	.opt.off {
		opacity: 0.45;
	}
	.o-text {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		font-weight: 600;
		font-size: 0.9rem;
	}
	.big .o-text {
		font-size: 1rem;
	}
	.o-text :global(svg) {
		flex-shrink: 0;
		margin-top: 1px;
	}
	.opt small {
		font-size: 0.8rem;
		line-height: 1.45;
		color: var(--fg-muted);
	}
	.big .opt {
		min-height: 56px;
		justify-content: center;
	}
	@container player (max-width: 520px) {
		.board {
			grid-template-columns: 1fr;
		}
	}
</style>
