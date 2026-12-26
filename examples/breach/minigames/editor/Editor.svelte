<script lang="ts">
	// One editor round: a file line by line. The player marks the line behind
	// the report (or, on a pick-every file, every line that hides something,
	// none included), then picks what to do with it when the file offers fixes.
	// Once judged, each line that should have been marked shows, a stray mark
	// goes dashed, and each line says why.
	import type { Snippet } from 'svelte';
	import { Button, Icon } from 'showcase';
	import Actions from '../parts/Actions.svelte';
	import Options, { type OptionResult } from '../parts/Options.svelte';
	import Why from '../parts/Why.svelte';
	import type { EditorAnswer, EditorVerdict, RoundProps } from '../round.js';
	import type { EditorFile } from '../rounds.gen.js';

	let {
		item,
		verdict,
		oncommit,
		mark = 'Tap the line behind it.',
		markEvery = 'Tap every line that should be flagged. Flag none if nothing should be.',
		fixAsk = 'What do you do with that line?',
		go = 'Check',
		aside,
		preview
	}: RoundProps<EditorFile, EditorAnswer, EditorVerdict> & {
		/** The ask on a pick-one file. */
		mark?: string;
		/** The ask on a pick-every file. */
		markEvery?: string;
		/** The ask over the fixes. */
		fixAsk?: string;
		go?: string;
		/** The host's line before the commit: the hint. */
		aside?: Snippet;
		/** What the file draws, beside the code (a page, a summary). */
		preview?: Snippet<[{ marked: number[]; fix: number | null }]>;
	} = $props();

	let marked = $state<number[]>([]);
	let picked = $state<string | null>(null);
	let sent = $state(false);

	const every = $derived(!!item.every);
	const fix = $derived(picked === null ? null : Number(picked));
	const ready = $derived((every || marked.length === 1) && (!item.fixes?.length || picked !== null));

	function tap(i: number) {
		if (sent) return;
		if (every) marked = marked.includes(i) ? marked.filter((x) => x !== i) : [...marked, i];
		else marked = marked[0] === i ? [] : [i];
	}
	function commit() {
		if (sent || !ready) return;
		sent = true;
		oncommit({ marked, fix });
	}

	const results = $derived.by(() => {
		if (!verdict || !item.fixes) return undefined;
		const r: Record<string, OptionResult> = {};
		item.fixes.forEach((_, i) => (r[String(i)] = i === verdict.fix ? 'right' : picked === String(i) ? 'wrong' : 'off'));
		return r;
	});
	const should = (i: number) => !!verdict?.marked.includes(i);
	const found = $derived(!!verdict && verdict.marked.length === marked.length && verdict.marked.every((i) => marked.includes(i)));
</script>

<div class="round" class:split={!!preview}>
	<div class="brief">
		{#if item.set}
			<div class="report">
				{#if item.from}<span class="label"><Icon name="message-square" size={11} /> {item.from}</span>{/if}
				<p>{item.set}</p>
			</div>
		{/if}
		<p class="ask">{every ? markEvery : mark}</p>
		<div class="code" role="list">
			<div class="name"><Icon name="file-text" size={12} />{item.name}</div>
			{#each item.lines as l, i (i)}
				{@const on = marked.includes(i)}
				<div role="listitem">
					<button
						type="button"
						class="line"
						class:on={!verdict && on}
						class:hit={verdict && should(i) && on}
						class:missed={verdict && should(i) && !on}
						class:stray={verdict && !should(i) && on}
						disabled={sent}
						aria-pressed={on}
						onclick={() => tap(i)}
					>
						<span class="no">{i + 1}</span><code>{l.text}</code>
					</button>
					{#if verdict && l.why && (on || should(i))}
						<Why good={on === should(i)}>{l.why}</Why>
					{/if}
				</div>
			{/each}
		</div>
		{#if verdict && found && item.found}<Why good>{item.found}</Why>{/if}
		{#if item.fixes?.length && (every || marked.length === 1)}
			<p class="ask">{fixAsk}</p>
			<Options items={item.fixes.map((o, i) => ({ id: String(i), text: o.text, why: o.why }))} bind:picked {results} />
		{/if}
		{#if !sent}
			{@render aside?.()}
			<Actions note={every ? `${marked.length} flagged` : undefined}>
				<Button variant="primary" disabled={!ready} onclick={commit}>{go}</Button>
			</Actions>
		{/if}
	</div>
	{#if preview}<div class="preview">{@render preview({ marked, fix })}</div>{/if}
</div>

<style>
	.round {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.round.split {
		display: grid;
		grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
		gap: 20px;
		align-items: start;
	}
	.brief {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	.report {
		padding: 10px 12px;
		border-radius: var(--radius-control);
		background: var(--surface-strong);
		border: 1px solid var(--border);
	}
	.report p {
		margin: 4px 0 0;
		font-size: 0.9rem;
		line-height: 1.5;
	}
	.label {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.ask {
		margin: 0;
		font-weight: 700;
		font-size: 0.92rem;
	}
	.code {
		display: flex;
		flex-direction: column;
		border: 1px solid var(--border);
		border-radius: var(--radius-control);
		background: var(--surface-raised);
		overflow: hidden;
	}
	.name {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 6px 10px;
		border-bottom: 1px solid var(--border);
		font-family: var(--mono);
		font-size: 0.7rem;
		color: var(--fg-dim);
	}
	.line {
		display: flex;
		gap: 10px;
		width: 100%;
		padding: 5px 10px;
		border: 0;
		border-left: 3px solid transparent;
		background: none;
		color: var(--fg);
		text-align: left;
		cursor: pointer;
	}
	.line:hover:not(:disabled) {
		background: var(--surface-strong);
	}
	.line:disabled {
		cursor: default;
	}
	.line code {
		font-family: var(--mono);
		font-size: 0.76rem;
		line-height: 1.5;
		white-space: pre-wrap;
		word-break: break-word;
	}
	.no {
		flex-shrink: 0;
		width: 1.6em;
		font-family: var(--mono);
		font-size: 0.7rem;
		line-height: 1.75;
		color: var(--fg-dim);
		text-align: right;
	}
	.on {
		border-left-color: var(--accent);
		background: color-mix(in srgb, var(--accent) 12%, transparent);
	}
	.hit {
		border-left-color: var(--good);
		background: color-mix(in srgb, var(--good) 12%, transparent);
	}
	.missed {
		border-left-color: var(--bad);
		background: color-mix(in srgb, var(--bad) 12%, transparent);
	}
	.stray {
		border-left: 3px dashed var(--bad);
	}
	@container player (max-width: 720px) {
		.round.split {
			grid-template-columns: 1fr;
		}
	}
</style>
