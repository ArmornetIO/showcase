<script lang="ts">
	// Friday's list of waiting updates: every device in a sortable table, and
	// the advisory of the one clicked open. The table opens sorted by score, the
	// way real dashboards do, because looking past that column is the skill.
	import { Button, Icon } from 'showcase';
	import PatchSeverity from './PatchSeverity.svelte';
	import PatchExposure from './PatchExposure.svelte';
	import type { Device, SortKey } from './patch.gen.js';
	import type { PlanView } from '../../../minigames/rank/plan.svelte.js';

	let {
		devices,
		plan,
		window,
		exposureColumn,
		sorts,
		sortKey = $bindable(),
		selected = $bindable(),
		hinted,
		ontoggle
	}: {
		/** Sorted by sortKey. */
		devices: Device[];
		plan: PlanView;
		window: string;
		exposureColumn: boolean;
		sorts: [SortKey, string][];
		sortKey: SortKey;
		selected: string | null;
		hinted: string | null;
		ontoggle: (id: string) => void;
	} = $props();

	const open = $derived(devices.find((d) => d.id === selected));
	const units = (n: number) => `${n} ${n === 1 ? 'slot' : 'slots'}`;
</script>

<div class="c-tools">
	<span class="count">Window <b>{window}</b> · <b>{plan.free}</b> of {plan.limit} slots free</span>
	<div class="seg" role="group" aria-label="Sort by">
		<span>Sort</span>
		<div>
			{#each sorts as [k, l] (k)}
				<button class:on={sortKey === k} onclick={() => (sortKey = k)}>{l}</button>
			{/each}
		</div>
	</div>
</div>
<div class="t-wrap">
	<table class="grid">
		<thead>
			<tr>
				<th><span class="sr">Fix</span></th>
				<th>Device</th>
				<th>Flaw</th>
				<th class="num">Severity</th>
				{#if exposureColumn}<th>Exposure</th>{/if}
				<th>Attacks seen</th>
				<th>Patch</th>
			</tr>
		</thead>
		<tbody>
			{#each devices as d (d.id)}
				<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
				<tr
					class:sel={selected === d.id}
					class:on={plan.has(d.id)}
					class:hinted={hinted === d.id}
					onclick={() => (selected = selected === d.id ? null : d.id)}
				>
					<td>
						<!-- The tool's own checkbox, not the app's: it's part of the scene, and a
						     refused pick has to snap back unticked. -->
						<input
							type="checkbox"
							checked={plan.has(d.id)}
							aria-label="Patch the {d.name}"
							onclick={(e) => e.stopPropagation()}
							onchange={(e) => {
								ontoggle(d.id);
								e.currentTarget.checked = plan.has(d.id);
							}}
						/>
					</td>
					<td>
						<button class="dev pick" onclick={(e) => (e.stopPropagation(), (selected = d.id))}>
							<Icon name={d.icon} size={15} />
							<span><b>{d.name}</b><small>{d.host}</small></span>
						</button>
					</td>
					<td class="flaw">{d.flaw}</td>
					<td class="num"><PatchSeverity score={d.score} /></td>
					{#if exposureColumn}
						<td><PatchExposure exposure={d.exposure} /></td>
					{/if}
					<td>
						{#if d.exploited}<span class="atk">Yes</span>{:else}<span class="dim">None known</span>{/if}
					</td>
					<td class="eff">
						{units(d.cost)}{#if d.reboot}<small>Reboot in class</small>{/if}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>
{#if open}
	<div class="detail">
		<div class="d-head">
			<span><b>{open.advisory}</b> · {open.name} · <span class="mono">{open.ip}</span></span>
			<Button variant={plan.has(open.id) ? 'ghost' : 'primary'} onclick={() => ontoggle(open.id)}
				>{plan.has(open.id) ? 'Take out of window' : `Add to window · ${units(open.cost)}`}</Button
			>
		</div>
		<dl>
			<div class="wide"><dt>Flaw</dt><dd>{open.flaw} · severity {open.score.toFixed(1)}</dd></div>
			<div><dt>Exposure</dt><dd>{open.exposureNote}</dd></div>
			<div><dt>Attacks seen</dt><dd>{open.exploitedNote}</dd></div>
			<div><dt>What’s on it</dt><dd>{open.holds}</dd></div>
			<div>
				<dt>Update</dt>
				<dd>{open.update}{open.reboot ? `. ${open.reboot}.` : ''}</dd>
			</div>
		</dl>
	</div>
{/if}

<style>
	.c-tools {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px 14px;
		flex-wrap: wrap;
		padding: 8px 14px;
		border-bottom: 1px solid var(--c-line);
		background: var(--c-panel);
	}
	.count {
		color: var(--c-dim);
	}
	.count b {
		color: var(--c-fg);
	}
	.seg {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.seg > span {
		font-size: 0.68rem;
		font-weight: 600;
		color: var(--c-dim);
	}
	.seg > div {
		display: flex;
		border: 1px solid var(--c-line);
		border-radius: 6px;
		overflow: hidden;
		background: white;
	}
	.seg button {
		padding: 4px 9px;
		border: 0;
		border-left: 1px solid var(--c-line);
		background: none;
		color: var(--c-fg);
		font: inherit;
		white-space: nowrap;
		cursor: pointer;
	}
	.seg button:first-child {
		border-left: 0;
	}
	.seg button.on {
		background: var(--c-accent);
		color: white;
	}
	tbody tr {
		cursor: pointer;
	}
	tbody tr:hover {
		background: color-mix(in srgb, var(--palette-slate) 10%, white);
	}
	tr.sel {
		box-shadow: inset 3px 0 0 var(--c-accent);
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
	input[type='checkbox'] {
		width: 15px;
		height: 15px;
		accent-color: var(--c-accent);
		cursor: pointer;
	}
	.pick {
		cursor: pointer;
	}
	.flaw {
		min-width: 150px;
		line-height: 1.35;
	}
	.eff {
		white-space: nowrap;
	}
	.eff small {
		display: block;
		font-size: 0.68rem;
		color: var(--c-dim);
	}
	.mono {
		font-family: var(--mono);
		font-size: 0.74rem;
	}
	.detail {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 12px 14px;
		border-top: 1px solid var(--c-line);
		background: color-mix(in srgb, var(--palette-slate) 10%, white);
	}
	.d-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		flex-wrap: wrap;
	}
	.detail dl {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px 22px;
		margin: 0;
	}
	.detail .wide {
		grid-column: 1 / -1;
	}
	.detail dt {
		font-size: 0.66rem;
		font-weight: 600;
		color: var(--c-dim);
	}
	.detail dd {
		margin: 0;
		line-height: 1.4;
	}
	@container player (max-width: 560px) {
		.detail dl {
			grid-template-columns: 1fr;
		}
	}
</style>
