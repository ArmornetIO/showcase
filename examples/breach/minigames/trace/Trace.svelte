<script lang="ts">
	// One trace round: the tree from the bad roots down; mark every node a
	// root reached.
	import { Button, Icon, type IconName } from 'showcase';
	import Actions from '../parts/Actions.svelte';
	import Why from '../parts/Why.svelte';
	import type { RoundProps, TraceVerdict } from '../round.js';
	import type { Trace, TraceNode, TraceType } from '../rounds.gen.js';

	let {
		item,
		verdict,
		oncommit,
		go = 'Check the blast radius'
	}: RoundProps<Trace, string[], TraceVerdict> & { go?: string } = $props();

	/** The tree flattened in reading order, each node with its depth. */
	const rows = $derived.by(() => {
		const out: { n: TraceNode; depth: number }[] = [];
		const walk = (parent: string | undefined, depth: number) => {
			for (const n of item.nodes.filter((x) => x.parent === parent)) {
				out.push({ n, depth });
				walk(n.id, depth + 1);
			}
		};
		walk(undefined, 0);
		return out;
	});
	const roots = $derived(item.nodes.filter((n) => !n.parent));
	let marked = $state<string[]>([]);
	let sent = $state(false);
	const toggle = (id: string) => !sent && (marked = marked.includes(id) ? marked.filter((x) => x !== id) : [...marked, id]);
	const hit = (n: TraceNode) => !!verdict?.hit.includes(n.id);
	const ok = (n: TraceNode) => !n.parent || hit(n) === marked.includes(n.id);
	function commit() {
		sent = true;
		oncommit(marked);
	}
	const ICON: Record<TraceType, IconName> = { package: 'package', repo: 'git-branch', build: 'settings', service: 'globe', cache: 'layers' };
</script>

<ul class="tree">
	{#each rows as { n, depth } (n.id)}
		{@const root = !n.parent}
		{@const on = root || marked.includes(n.id)}
		<li style:--d={depth} class:top={depth === 0}>
			<button
				class="node"
				class:root
				class:on
				class:right={verdict && !root && ok(n)}
				class:wrong={verdict && !ok(n)}
				disabled={root || sent}
				onclick={() => toggle(n.id)}
			>
				<Icon name={ICON[n.type]} size={13} />
				<span class="lb">{n.label}</span>
				<span class="ty">{n.type}</span>
				<span class="mk">{#if on}<Icon name="alert-triangle" size={12} /> Pulled it{:else}Clean{/if}</span>
			</button>
			{#if verdict && !root}
				<div class="why"><Why good={ok(n)}>{hit(n) ? 'Affected. ' : 'Not affected. '}{n.why}</Why></div>
			{/if}
		</li>
	{/each}
</ul>
{#if !sent}
	<Actions note="{roots.length} affected {roots.length === 1 ? 'version' : 'versions'} · {marked.length} marked">
		<Button variant="primary" onclick={commit}>{go}</Button>
	</Actions>
{/if}

<style>
	.tree {
		display: grid;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.tree li {
		padding-left: calc(var(--d) * 26px);
		position: relative;
	}
	.tree li::before {
		content: '';
		position: absolute;
		left: calc(var(--d) * 26px - 14px);
		top: 0;
		width: 10px;
		height: 18px;
		border-left: 1px solid var(--border-strong);
		border-bottom: 1px solid var(--border-strong);
	}
	.tree li.top::before {
		display: none;
	}
	.node {
		display: grid;
		grid-template-columns: 16px 1fr auto auto;
		align-items: center;
		gap: 8px;
		width: 100%;
		padding: 7px 10px;
		border: 1px solid var(--border);
		border-radius: var(--radius-control);
		background: var(--surface-raised);
		color: var(--fg-muted);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.node:hover:not(:disabled) {
		border-color: var(--accent);
	}
	.lb {
		font: 600 0.8rem/1.3 var(--mono);
		color: var(--fg);
	}
	.ty {
		font: 600 0.58rem/1 var(--mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.mk {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-width: 74px;
		justify-content: flex-end;
		font-size: 0.72rem;
		color: var(--fg-dim);
	}
	.node.on {
		border-color: color-mix(in srgb, var(--palette-orange) 55%, transparent);
		background: color-mix(in srgb, var(--palette-orange) 8%, transparent);
	}
	.node.on .mk {
		color: var(--palette-orange);
	}
	.node.root {
		cursor: default;
		border-color: var(--bad);
		background: color-mix(in srgb, var(--bad) 10%, transparent);
	}
	.node.root .mk {
		color: var(--bad);
	}
	.node.right {
		box-shadow: inset 3px 0 0 var(--good);
	}
	.node.wrong {
		box-shadow: inset 3px 0 0 var(--bad);
	}
	.why {
		margin-left: 24px;
	}
</style>
