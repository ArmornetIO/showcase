<script lang="ts">
	// Trace the dependency tree from the affected versions and mark everything
	// that pulled one (Blast Radius).
	import { Icon } from 'showcase';
	import type { MiniGame } from '../data/types.js';

	type G = Extract<MiniGame, { kind: 'trace' }>;
	let { g, onfinish }: { g: G; onfinish: (right: number, total: number) => void } = $props();

	type N = G['nodes'][number];
	/** The tree flattened in reading order, each node with its depth. */
	const rows = $derived.by(() => {
		const out: { n: N; depth: number }[] = [];
		const walk = (parent: string | undefined, depth: number) => {
			for (const n of g.nodes.filter((x) => x.parent === parent)) {
				out.push({ n, depth });
				walk(n.id, depth + 1);
			}
		};
		walk(undefined, 0);
		return out;
	});
	const roots = $derived(g.nodes.filter((n) => !n.parent));
	const rest = $derived(g.nodes.filter((n) => n.parent));
	let marked = $state<string[]>([]);
	let checked = $state(false);
	const toggle = (id: string) => !checked && (marked = marked.includes(id) ? marked.filter((x) => x !== id) : [...marked, id]);
	const ok = (n: N) => !n.parent || n.hit === marked.includes(n.id);
	function check() {
		checked = true;
		onfinish(rest.filter(ok).length, rest.length);
	}
	const ICON: Record<N['type'], string> = { package: 'package', repo: 'git-branch', build: 'settings', service: 'globe', cache: 'layers' };
</script>

<ul class="tree">
	{#each rows as { n, depth } (n.id)}
		{@const isRoot = !n.parent}
		{@const on = isRoot || marked.includes(n.id)}
		<li style:--d={depth} class:top={depth === 0}>
			<button
				class="node {n.type}"
				class:root={isRoot}
				class:on
				class:right={checked && !isRoot && ok(n)}
				class:wrong={checked && !ok(n)}
				disabled={isRoot || checked}
				onclick={() => toggle(n.id)}
			>
				<Icon name={ICON[n.type] as 'package'} size={13} />
				<span class="lb">{n.label}</span>
				<span class="ty">{n.type}</span>
				<span class="mk">{#if on}<Icon name="alert-triangle" size={12} /> Pulled it{:else}Clean{/if}</span>
			</button>
			{#if checked && !isRoot}
				<p class="g-why" class:good={ok(n)}>{n.hit ? 'Affected. ' : 'Not affected. '}{n.why}</p>
			{/if}
		</li>
	{/each}
</ul>
{#if !checked}
	<div class="g-actions">
		<span class="g-note">{roots.length} affected {roots.length === 1 ? 'version' : 'versions'} · {marked.length} marked</span>
		<button class="btn primary" onclick={check}>Check the blast radius</button>
	</div>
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
		border-left: 1px solid rgba(255, 255, 255, 0.15);
		border-bottom: 1px solid rgba(255, 255, 255, 0.15);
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
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 8px;
		background: rgba(255, 255, 255, 0.025);
		color: #cfdbe1;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.node:hover:not(:disabled) {
		border-color: #22d3ee;
	}
	.lb {
		font: 600 0.8rem/1.3 var(--mono);
		color: #fff;
	}
	.ty {
		font: 600 0.58rem/1 var(--mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #6b7d88;
	}
	.mk {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-width: 74px;
		justify-content: flex-end;
		font-size: 0.72rem;
		color: #6b7d88;
	}
	.node.on {
		border-color: rgba(251, 146, 60, 0.55);
		background: rgba(251, 146, 60, 0.08);
	}
	.node.on .mk {
		color: #fb923c;
	}
	.node.root {
		cursor: default;
		opacity: 1;
		border-color: #f87171;
		background: rgba(248, 113, 113, 0.1);
	}
	.node.root .mk {
		color: #f87171;
	}
	.node.right {
		box-shadow: inset 3px 0 0 #4ade80;
	}
	.node.wrong {
		box-shadow: inset 3px 0 0 #f87171;
	}
	.tree .g-why {
		margin-left: 24px;
	}
</style>
