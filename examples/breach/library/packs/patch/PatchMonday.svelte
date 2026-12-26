<script lang="ts">
	// Monday's list: what changed since Friday, then every device still open,
	// each with a patch, a mitigation when one exists, or nothing for an
	// offline one.
	import { Icon } from 'showcase';
	import PatchSeverity from './PatchSeverity.svelte';
	import PatchExposure from './PatchExposure.svelte';
	import { PATCH, type Device } from './patch.gen.js';
	import type { PlanView } from '../../../minigames/rank/plan.svelte.js';

	let {
		devices,
		plan,
		hinted,
		onchoose
	}: {
		devices: Device[];
		plan: PlanView;
		hinted: string | null;
		onchoose: (id: string, option: 'patch' | 'mitigate') => void;
	} = $props();

	const mitigationFor = (id: string) => PATCH.monday.mitigations.find((m) => m.device === id);
</script>

<div class="news">
	<b><Icon name="bell" size={13} />Since Friday</b>
	<ul>
		{#each PATCH.monday.news as n (n.t)}
			<li><b>{n.t}</b> {n.text}</li>
		{/each}
	</ul>
</div>
<div class="t-wrap">
	<table class="grid">
		<thead>
			<tr>
				<th>Device</th>
				<th class="num">Severity</th>
				<th>Exposure</th>
				<th>Attacks seen</th>
				<th>Today</th>
			</tr>
		</thead>
		<tbody>
			{#each devices as d (d.id)}
				{@const m = mitigationFor(d.id)}
				{@const news = PATCH.monday.exploited[d.id]}
				<tr class:hinted={hinted === d.id} class:on={plan.has(d.id)}>
					<td class="mdev">
						<span class="dev">
							<Icon name={d.icon} size={15} />
							<span><b>{d.name}</b><small>{d.flaw}</small></span>
						</span>
					</td>
					<td class="num"><PatchSeverity score={d.score} /></td>
					<td><PatchExposure exposure={d.exposure} /></td>
					<td>
						{#if news}
							<span class="atk new" title={news}>Yes, since Sunday</span>
						{:else if d.exploited}
							<span class="atk">Yes</span>
						{:else}
							<span class="dim">None known</span>
						{/if}
					</td>
					<td class="acts">
						{#if d.exposure === 'offline'}
							<span class="dim">Offline. Patch when it’s plugged in.</span>
						{:else}
							<button
								class="act"
								class:on={plan.has(d.id, 'patch')}
								aria-pressed={plan.has(d.id, 'patch')}
								onclick={() => onchoose(d.id, 'patch')}>Patch · {d.cost} {d.cost === 1 ? 'slot' : 'slots'}</button
							>
							{#if m}
								<button
									class="act"
									class:on={plan.has(d.id, 'mitigate')}
									aria-pressed={plan.has(d.id, 'mitigate')}
									onclick={() => onchoose(d.id, 'mitigate')}>{m.label}</button
								>
							{/if}
						{/if}
					</td>
				</tr>
			{:else}
				<tr><td colspan="5" class="empty">Nothing left to plan.</td></tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.news {
		padding: 10px 14px;
		border-bottom: 1px solid var(--c-line);
		background: color-mix(in srgb, var(--palette-slate) 5%, white);
	}
	.news > b {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 0.72rem;
		color: color-mix(in srgb, var(--palette-orange) 45%, black);
	}
	.news ul {
		margin: 6px 0 0;
		padding-left: 18px;
		line-height: 1.45;
	}
	.news li b {
		margin-right: 4px;
	}
	.mdev {
		min-width: 190px;
	}
	.atk.new {
		padding: 1px 6px;
		border-radius: 5px;
		background: color-mix(in srgb, var(--palette-rose) 20%, white);
	}
	.acts {
		min-width: 170px;
	}
	.acts .dim {
		white-space: normal;
	}
	.act {
		display: block;
		margin: 3px 0;
		text-align: left;
		padding: 4px 9px;
		border-radius: 6px;
		border: 1px solid var(--c-line);
		background: white;
		color: var(--c-fg);
		font: inherit;
		font-size: 0.74rem;
		cursor: pointer;
	}
	.act:hover {
		border-color: var(--c-accent);
	}
	.act.on {
		border-color: var(--c-accent);
		background: var(--c-accent);
		color: white;
	}
	.empty {
		padding: 18px;
		text-align: center;
		color: var(--c-dim);
	}
</style>
