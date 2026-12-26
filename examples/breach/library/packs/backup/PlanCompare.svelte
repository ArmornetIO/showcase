<script lang="ts">
	// The debrief's before and after: each file's plan on day 1 against day 2,
	// green where the copy lived off the tablet.
	import { Icon } from 'showcase';
	import FileThumb from './FileThumb.svelte';
	import { offTablet } from './fate.js';
	import { BACKUP, type FileKind, type PlanId } from './backup.gen.js';

	const { files: FILES, plans: PLANS } = BACKUP;

	let {
		before,
		after,
		updatesBefore,
		updatesAfter
	}: {
		before: Record<FileKind, PlanId>;
		after: Record<FileKind, PlanId>;
		updatesBefore: boolean;
		updatesAfter: boolean;
	} = $props();

	const label = (id: PlanId) => PLANS.find((p) => p.id === id)!.label;
</script>

<div class="rule"><Icon name="shield-check" size={18} /><span><b>The rule:</b> a copy somewhere else.</span></div>
<div>
	<span class="label">Your plan, day 1 and day 2</span>
	<ul>
		{#each FILES as f (f.id)}
			<li>
				<FileThumb kind={f.id} color={f.color} small />
				<b>{f.name}</b>
				<span class="plan" class:good={offTablet(before[f.id])}>{label(before[f.id])}</span>
				<Icon name="arrow-right" size={13} />
				<span class="plan" class:good={offTablet(after[f.id])}>{label(after[f.id])}</span>
			</li>
		{/each}
		<li>
			<FileThumb kind="updates" small />
			<b>Updates</b>
			<span class="plan" class:good={updatesBefore}>{updatesBefore ? 'On' : 'Off'}</span>
			<Icon name="arrow-right" size={13} />
			<span class="plan" class:good={updatesAfter}>{updatesAfter ? 'On' : 'Off'}</span>
		</li>
	</ul>
</div>

<style>
	.rule {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 12px 16px;
		border-radius: var(--radius-surface);
		border: 1px solid color-mix(in srgb, var(--tone) 45%, transparent);
		background: color-mix(in srgb, var(--tone) 10%, transparent);
		font-size: 1rem;
	}
	.rule :global(svg) {
		color: var(--tone);
	}
	.label {
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	ul {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 8px 0 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto auto auto;
		align-items: center;
		gap: 10px;
		padding: 8px 10px;
		border-radius: var(--radius-control);
		border: 1px solid var(--border);
		background: var(--glass);
		font-size: 0.86rem;
	}
	li > :global(svg) {
		color: var(--fg-dim);
	}
	.plan {
		padding: 3px 9px;
		border-radius: 999px;
		font-size: 0.76rem;
		border: 1px solid color-mix(in srgb, var(--bad) 45%, transparent);
		color: color-mix(in srgb, var(--bad) 75%, var(--fg));
	}
	.plan.good {
		border-color: color-mix(in srgb, var(--good) 45%, transparent);
		color: color-mix(in srgb, var(--good) 75%, var(--fg));
	}
	@container player (max-width: 560px) {
		li {
			grid-template-columns: auto minmax(0, 1fr);
		}
	}
</style>
