<script lang="ts" module>
	/** A release as the engine deals it: never which call is right. */
	export interface ReleaseShow {
		pkg: string;
		from: string;
		to: string;
		age: string;
		/** Hours since it was published. */
		hours: number;
		advisory?: { level: string; text: string } | null;
		notes: string;
	}

	/** One call already made, as a block on the tower. */
	export interface Block {
		label: string;
		bad: boolean;
	}
</script>

<script lang="ts">
	// A release arriving at the release-age delay, beside the tower the calls
	// so far have stacked: a right call sits straight, a wrong one leans, and
	// every lean pushes the blocks above it further over.
	import { Icon } from 'showcase';

	let { item, delay, blocks, fallen }: { item: ReleaseShow; delay: number; blocks: Block[]; fallen: boolean } = $props();

	const fresh = $derived(item.hours < delay);
	const placed = $derived(
		blocks.map((b, k) => {
			const before = blocks.slice(0, k).filter((x) => x.bad).length;
			const side = k % 2 ? 1 : -1;
			return { ...b, shift: (before + (b.bad ? 1 : 0)) * 14 * side * (b.bad ? 1 : 0.4), tilt: b.bad ? side * 5 : 0 };
		})
	);
</script>

<div class="desk">
	<article class="release" class:advisory={!!item.advisory}>
		<header>
			<Icon name="package" size={18} />
			<b>{item.pkg}</b>
			<code>{item.from} → {item.to}</code>
		</header>
		<dl>
			<dt>Published</dt>
			<dd class:fresh>{item.age} · {fresh ? 'inside your delay' : 'past your delay'}</dd>
			<dt>Advisory</dt>
			<dd>
				{#if item.advisory}<span class="sev">{item.advisory.level}</span> {item.advisory.text}{:else}None{/if}
			</dd>
			<dt>Notes</dt>
			<dd>{item.notes}</dd>
		</dl>
	</article>
	<div class="tower" class:fallen aria-label="The tower">
		{#each placed as b, k (k)}
			<span class="block" class:bad={b.bad} style:--x="{b.shift}px" style:--t="{b.tilt}deg">
				<Icon name={b.bad ? 'alert-triangle' : 'check'} size={12} strokeWidth={2.4} />{b.label}
			</span>
		{/each}
		<i class="ground"></i>
	</div>
</div>

<style>
	.desk {
		display: grid;
		gap: 14px;
	}
	.release {
		padding: 16px 18px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-strong);
		background: var(--surface-raised);
	}
	.release.advisory {
		border-color: color-mix(in srgb, var(--bad) 45%, transparent);
	}
	header {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 1.05rem;
	}
	code {
		margin-left: auto;
		font-family: var(--mono);
		font-size: 0.82rem;
		color: var(--fg-muted);
	}
	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 8px 14px;
		margin: 14px 0 0;
		font-size: 0.86rem;
	}
	dt {
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-dim);
		padding-top: 2px;
	}
	dd {
		margin: 0;
		color: var(--fg-muted);
		line-height: 1.45;
	}
	dd.fresh {
		color: var(--accent);
	}
	.sev {
		padding: 1px 7px;
		border-radius: var(--radius-control);
		background: color-mix(in srgb, var(--bad) 18%, transparent);
		color: var(--bad);
		font-weight: 700;
		font-size: 0.74rem;
	}
	.tower {
		display: flex;
		flex-direction: column-reverse;
		align-items: center;
		gap: 3px;
		min-height: 120px;
		transition: transform 600ms ease;
	}
	.tower.fallen {
		transform: rotate(14deg) translateY(10px);
		opacity: 0.6;
	}
	.block {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 6px 14px;
		border-radius: var(--radius-control);
		border: 1px solid color-mix(in srgb, var(--good) 45%, transparent);
		background: color-mix(in srgb, var(--good) 12%, transparent);
		font-family: var(--mono);
		font-size: 0.74rem;
		transform: translateX(var(--x)) rotate(var(--t));
	}
	.block.bad {
		border-color: color-mix(in srgb, var(--bad) 45%, transparent);
		background: color-mix(in srgb, var(--bad) 12%, transparent);
	}
	.ground {
		order: -1;
		width: 220px;
		height: 2px;
		background: var(--border-strong);
	}
</style>
