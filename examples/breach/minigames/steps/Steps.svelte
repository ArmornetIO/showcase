<script lang="ts">
	// One steps round: a question and its options. With one right option the
	// player picks one and confirms it; with more, they pick every one that
	// applies and check them, and each option then says why. A replayed call
	// or a device sits beside the options when the step has one.
	import type { Snippet } from 'svelte';
	import { Button, Icon } from 'showcase';
	import Actions from '../parts/Actions.svelte';
	import Option from '../parts/Option.svelte';
	import Options, { type OptionResult } from '../parts/Options.svelte';
	import Why from '../parts/Why.svelte';
	import type { RoundProps, StepsVerdict } from '../round.js';
	import type { Step } from '../rounds.gen.js';

	let {
		item,
		verdict,
		oncommit,
		ask = true,
		label,
		intro,
		pick = '',
		aside,
		device
	}: RoundProps<Step, number[], StepsVerdict> & {
		/** Shows the question; off when the host's header already says it. */
		ask?: boolean;
		/** Heads the step: which stage, which step of how many. */
		label?: string;
		/** How things got here, before the first step. */
		intro?: string;
		/** Said after the question: how to answer it. */
		pick?: string;
		/** The host's line before the commit: the hint. */
		aside?: Snippet;
		/** What the step is done on, beside it. */
		device?: Snippet;
	} = $props();

	const every = $derived(item.options.filter((o) => o.right).length > 1 && !item.any);
	let picked = $state<string | null>(null);
	let on = $state<number[]>([]);
	let sent = $state(false);

	const toggle = (i: number) => !sent && (on = on.includes(i) ? on.filter((x) => x !== i) : [...on, i]);
	function commit(picks: number[]) {
		if (sent) return;
		sent = true;
		oncommit(picks);
	}
	// Whether an option came out as it should: picked when right, left when not.
	const fits = (i: number) => !!verdict && verdict.right.includes(i) === on.includes(i);
	const results = $derived.by(() => {
		if (!verdict) return undefined;
		const r: Record<string, OptionResult> = {};
		item.options.forEach((_, i) => (r[String(i)] = verdict.right.includes(i) ? 'right' : picked === String(i) ? 'wrong' : 'off'));
		return r;
	});
</script>

{#snippet brief()}
	{#if intro}<p class="context"><Icon name="alert-triangle" size={14} />{intro}</p>{/if}
	{#if label}<span class="label">{label}</span>{/if}
	{#if item.set}<p class="task">{item.set}</p>{/if}
	{#if ask}<p class="ask" class:task={!item.set}>{item.ask}{pick}</p>{/if}
	{#if every}
		<ul class="list">
			{#each item.options as o, i (i)}
				<li>
					<Option check on={on.includes(i)} result={verdict ? (fits(i) ? 'right' : 'wrong') : null} onclick={() => toggle(i)}
						>{o.text}</Option
					>
					{#if verdict}
						<Why good={fits(i)}>{verdict.right.includes(i) ? 'Should be taken. ' : 'Not this one. '}{o.why}</Why>
					{/if}
				</li>
			{/each}
		</ul>
		{#if !sent && !verdict}
			<Actions note="{on.length} picked">
				<Button variant="primary" disabled={!on.length} onclick={() => commit(on)}>Check</Button>
			</Actions>
		{/if}
	{:else}
		<Options items={item.options.map((o, i) => ({ id: String(i), text: o.text, why: o.why }))} bind:picked {results} />
		{@render aside?.()}
		{#if !sent && !verdict}
			<Button variant="primary" disabled={picked === null} onclick={() => picked !== null && commit([Number(picked)])}
				>Continue<Icon name="arrow-right" size={14} /></Button
			>
		{/if}
	{/if}
{/snippet}

{#if device || item.transcript}
	<div class="split" class:wide={!!item.transcript}>
		{#if item.transcript}
			<div class="transcript">
				<span class="label"><Icon name="play" size={11} /> Replay</span>
				{#each item.transcript as t, i (i)}
					<p class:them={t.who === item.transcript[0].who}><b>{t.who}</b>{t.line}</p>
				{/each}
			</div>
			<div class="brief">{@render brief()}</div>
		{:else}
			<div class="brief">{@render brief()}</div>
			<div class="device">{@render device?.()}</div>
		{/if}
	</div>
{:else}
	<div class="brief">{@render brief()}</div>
{/if}

<style>
	.split {
		display: grid;
		grid-template-columns: minmax(0, 0.85fr) minmax(0, 1fr);
		gap: 20px;
		align-items: stretch;
	}
	.split.wide {
		grid-template-columns: 1fr 1fr;
		gap: 16px;
		align-items: start;
	}
	.brief {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	.device {
		align-self: start;
		min-width: 0;
	}
	.list {
		display: grid;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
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
	.context {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		margin: 0;
		padding: 9px 12px;
		border-radius: var(--radius-control);
		background: var(--surface-strong);
		font-size: 0.85rem;
	}
	.task,
	.ask {
		margin: 0;
		font-size: 0.95rem;
		line-height: 1.55;
	}
	.ask:not(.task) {
		font-weight: 700;
	}
	.transcript {
		display: grid;
		gap: 6px;
		padding: 12px;
		border-radius: var(--radius-control);
		background: var(--surface-strong);
		border: 1px solid var(--border);
	}
	.transcript p {
		margin: 0;
		max-width: 85%;
		padding: 7px 10px;
		border-radius: 12px 12px 12px 4px;
		background: var(--surface-raised);
		font-size: 0.82rem;
		line-height: 1.4;
		color: var(--fg-muted);
	}
	.transcript p.them {
		justify-self: end;
		border-radius: 12px 12px 4px 12px;
		background: color-mix(in srgb, var(--bad) 10%, transparent);
	}
	.transcript b {
		display: block;
		font-size: 0.68rem;
		color: var(--fg-dim);
	}
	@container player (max-width: 720px) {
		.split {
			grid-template-columns: 1fr;
		}
		.device {
			order: -1;
		}
	}
	@media (max-width: 820px) {
		.split.wide {
			grid-template-columns: 1fr;
		}
	}
</style>
