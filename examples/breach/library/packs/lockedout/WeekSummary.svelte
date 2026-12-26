<script lang="ts">
	// Friday night: what the attacker had, and what each of Monday's settings
	// did about it.
	import { Icon } from 'showcase';
	import type { Outcome, Setup } from './week.js';
	import { LOCKEDOUT, type Choice, type Week } from './lockedout.gen.js';

	let {
		week,
		headline,
		had,
		setup,
		out,
		weak
	}: { week: Week; headline: string; had: string; setup: Setup; out: Outcome; weak: boolean } = $props();

	const control = (id: string): Choice[] => LOCKEDOUT.settings.find((s) => s.id === id)!.options;
	const METHODS = control('method');
	const CODES = control('codes');
	const codesSafe = (id: string) => !!LOCKEDOUT.screens.codes.safe?.codes.includes(id);
	const recoverySafe = (id: string) => !!LOCKEDOUT.screens.recovery.safe?.recovery.includes(id);
	const shared = $derived(week.devices.find((d) => d.shared)!);

	interface Effect {
		label: string;
		value: string;
		effect: string;
		good: boolean | null;
	}
	const effects = $derived.by<Effect[]>(() => {
		const m = METHODS.find((x) => x.id === setup.method)!;
		const c = CODES.find((x) => x.id === setup.codes)!;
		const r = week.recovery.find((x) => x.id === setup.recovery)!;
		return [
			{
				label: 'Two-step',
				value: m.label,
				effect: out.via === 'attack' ? 'Let them in' : 'Held',
				good: out.via !== 'attack'
			},
			{
				label: 'Backup codes',
				value: c.label,
				effect: !out.inside
					? 'Not needed this time'
					: out.codesWork
						? 'Ready when you needed them'
						: out.codesBurned
							? 'Found and used up by them'
							: 'Nothing to fall back on',
				good: !out.inside ? (codesSafe(c.id) ? null : false) : out.codesWork
			},
			{
				label: 'Recovery email',
				value: r.detail,
				effect: !out.inside
					? 'Not needed this time'
					: out.alertReaches
						? 'The warning reached you'
						: 'The warning went nowhere useful',
				good: !out.inside ? (recoverySafe(r.id) ? null : false) : out.alertReaches
			},
			{
				label: 'Signed in',
				value: setup.removed.includes('shared') ? `${shared.name} removed` : `${shared.name} kept`,
				effect: out.via === 'device' ? 'Let them in' : setup.removed.includes('shared') ? 'Nothing left behind' : 'Not used this time',
				good: out.via === 'device' ? false : setup.removed.includes('shared') ? true : false
			}
		];
	});
</script>

<section class="summary">
	<span class="day">Friday night · {week.brand}</span>
	<h2>{headline}</h2>
	<p class="had"><b>What the attacker had:</b> {had}</p>
	<ul class="effects">
		{#each effects as e (e.label)}
			<li class:good={e.good === true} class:bad={e.good === false}>
				<Icon name={e.good === true ? 'check-circle' : e.good === false ? 'x-circle' : 'circle'} size={16} />
				<span class="e-label">{e.label}</span>
				<span class="e-value">{e.value}</span>
				<span class="e-effect">{e.effect}</span>
			</li>
		{/each}
	</ul>
	{#if weak}
		<p class="redo-note">
			Some of Monday’s settings left a door open. Try the week again with what you know now, or move on.
		</p>
	{/if}
</section>

<style>
	.day {
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--tone) 80%, var(--fg));
	}
	.summary {
		display: flex;
		flex-direction: column;
		gap: 14px;
		max-width: 760px;
	}
	.summary h2 {
		margin: 0;
		font-size: clamp(1.5rem, 4cqi, 2.2rem);
		font-weight: 650;
		font-style: italic;
		text-transform: uppercase;
		line-height: 1;
	}
	.had {
		margin: 0;
		font-size: 0.92rem;
		line-height: 1.55;
		color: var(--fg-muted);
	}
	.had b {
		color: var(--fg);
	}
	.effects {
		list-style: none;
		margin: 0;
		padding: 0;
		border: 1px solid var(--border);
		border-radius: var(--radius-surface);
		background: var(--surface-raised);
	}
	.effects li {
		display: grid;
		grid-template-columns: 18px 120px 1fr auto;
		align-items: center;
		gap: 12px;
		padding: 11px 14px;
		font-size: 0.86rem;
	}
	.effects li + li {
		border-top: 1px solid var(--border);
	}
	.effects li :global(svg) {
		color: var(--fg-dim);
	}
	.effects li.good :global(svg) {
		color: var(--good);
	}
	.effects li.bad :global(svg) {
		color: var(--bad);
	}
	.e-label {
		font-family: var(--mono);
		font-size: 0.68rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.e-effect {
		font-weight: 600;
		text-align: right;
	}
	.effects li.good .e-effect {
		color: color-mix(in srgb, var(--good) 75%, var(--fg));
	}
	.effects li.bad .e-effect {
		color: color-mix(in srgb, var(--bad) 75%, var(--fg));
	}
	.redo-note {
		margin: 0;
		font-size: 0.86rem;
		color: var(--fg-muted);
	}
	@container player (max-width: 760px) {
		.effects li {
			grid-template-columns: 18px 1fr;
		}
		.e-value,
		.e-effect {
			grid-column: 2;
			text-align: left;
		}
	}
</style>
