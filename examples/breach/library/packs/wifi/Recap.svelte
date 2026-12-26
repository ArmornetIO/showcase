<script lang="ts">
	// What the afternoon gave away, built from the student's own calls: a
	// laptop's log at the next table, and what a follower could pin.
	import { Icon } from 'showcase';
	import Task from '../../../minigames/parts/Task.svelte';
	import FollowerMap from './FollowerMap.svelte';
	import type { LocationApp } from './wifi.gen.js';

	let {
		stranger,
		follower,
		pins
	}: {
		stranger: { text: string; leak: boolean }[];
		follower: { def: LocationApp; leak: boolean }[];
		pins: ('home' | 'street' | 'cafe')[];
	} = $props();

	const leaks = $derived(stranger.filter((r) => r.leak).length + follower.filter((r) => r.leak).length);
</script>

<div class="recap">
	<Task>
		Here’s what your afternoon gave away. {leaks === 0
			? 'Nothing: every call kept it private.'
			: `${leaks} thing${leaks === 1 ? '' : 's'} leaked, each from one call you can see below.`}
	</Task>
	<div class="panes">
		<section>
			<header><span class="dots"><i></i><i></i><i></i></span>A laptop at the next table</header>
			<div class="log">
				<p class="cmd">$ watching the café network · 192.0.2.0/24</p>
				{#each stranger as r, i (i)}
					<p class:leak={r.leak}>
						<span class="ts">15:{String(42 + i * 3).padStart(2, '0')}</span>
						<span class="tag">{r.leak ? 'SEEN' : 'NONE'}</span>
						{r.text}
					</p>
				{/each}
			</div>
		</section>
		<section>
			<header><Icon name="users" size={14} />A follower’s view</header>
			<FollowerMap {pins} />
			<ul>
				{#each follower as r (r.def.id)}
					<li class:leak={r.leak}>
						<Icon name={r.leak ? 'eye' : 'eye-off'} size={13} />
						<span><b>{r.def.name}</b> {r.leak ? r.def.cost : 'shows them nothing'}</span>
					</li>
				{/each}
			</ul>
		</section>
	</div>
</div>

<style>
	.recap {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.panes {
		display: grid;
		grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
		gap: 16px;
	}
	section {
		display: flex;
		flex-direction: column;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-strong);
		background: var(--surface-raised);
		overflow: hidden;
	}
	header {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 10px 14px;
		border-bottom: 1px solid var(--border);
		background: var(--surface-strong);
		font-size: 0.84rem;
		font-weight: 600;
	}
	.dots {
		display: flex;
		gap: 5px;
	}
	.dots i {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--border-strong);
	}
	.log {
		padding: 12px 14px 16px;
		font-family: var(--mono);
		font-size: 0.74rem;
		line-height: 1.5;
	}
	.log p {
		margin: 0 0 6px;
		color: var(--fg-dim);
	}
	.log .cmd {
		color: var(--fg-muted);
		margin-bottom: 10px;
	}
	.log p.leak {
		color: color-mix(in srgb, var(--bad) 80%, var(--fg));
	}
	.ts {
		margin-right: 6px;
		opacity: 0.6;
	}
	.tag {
		display: inline-block;
		min-width: 38px;
		margin-right: 6px;
		font-weight: 700;
		color: var(--good);
	}
	.leak .tag {
		color: var(--bad);
	}
	ul {
		margin: 0;
		padding: 12px 14px 16px;
		list-style: none;
		display: flex;
		flex-direction: column;
		gap: 8px;
		font-size: 0.8rem;
		line-height: 1.45;
	}
	li {
		display: flex;
		gap: 8px;
		color: var(--fg-dim);
	}
	li :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
		color: var(--good);
	}
	li.leak {
		color: var(--fg);
	}
	li.leak :global(svg) {
		color: var(--bad);
	}
	li b {
		font-weight: 600;
		margin-right: 2px;
	}
	@container player (max-width: 720px) {
		.panes {
			grid-template-columns: 1fr;
		}
	}
</style>
