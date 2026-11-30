<script lang="ts">
	// Risk Register Draft: rank what matters by business impact, then set an
	// appetite. Every vendor after this is scored against it.
	import type { Level } from './game.js';

	interface Props {
		onsave: (appetite: Level) => void;
		onskip: () => void;
	}
	let { onsave, onskip }: Props = $props();

	const SYSTEMS = [
		{ id: 'customers', name: 'Customer data', note: 'Accounts, contact details, support history' },
		{ id: 'payments', name: 'Payments', note: 'Billing and invoices' },
		{ id: 'build', name: 'Build pipeline', note: 'CI, signing keys, release credentials' },
		{ id: 'site', name: 'Marketing site', note: 'Public pages, no customer data' }
	];
	const APPETITE: { id: Level; note: string }[] = [
		{ id: 'Low', note: 'Only vendors that are well run or matter little.' },
		{ id: 'Medium', note: 'Fair controls are fine where impact is moderate.' },
		{ id: 'High', note: 'Accept more risk to move faster.' }
	];

	let ranked = $state<string[]>([]);
	let appetite = $state<Level | null>(null);

	function tap(id: string) {
		ranked = ranked.includes(id) ? ranked.filter((r) => r !== id) : [...ranked, id];
	}
</script>

<div class="reg">
	<p class="step"><b>1</b> Tap each system in order of business impact, highest first.</p>
	<div class="systems">
		{#each SYSTEMS as s (s.id)}
			{@const n = ranked.indexOf(s.id)}
			<button type="button" class="sys" class:on={n >= 0} onclick={() => tap(s.id)}>
				<span class="rank">{n >= 0 ? n + 1 : ''}</span>
				<span><b>{s.name}</b><small>{s.note}</small></span>
			</button>
		{/each}
	</div>
	<p class="step" class:dim={ranked.length < SYSTEMS.length}><b>2</b> Set your risk appetite.</p>
	<div class="appetite" class:dim={ranked.length < SYSTEMS.length}>
		{#each APPETITE as a (a.id)}
			<button
				type="button"
				class:on={appetite === a.id}
				disabled={ranked.length < SYSTEMS.length}
				onclick={() => (appetite = a.id)}
			>
				<b>{a.id}</b><small>{a.note}</small>
			</button>
		{/each}
	</div>
	<div class="actions">
		<button type="button" class="btn ghost" onclick={onskip}>Skip it · +1 Tech Debt</button>
		<button type="button" class="btn primary" disabled={!appetite} onclick={() => appetite && onsave(appetite)}>
			Save register
		</button>
	</div>
</div>

<style>
	.reg {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.step {
		margin: 4px 0 0;
		font-size: 0.8rem;
		color: #c9d4d9;
		display: flex;
		gap: 8px;
		align-items: center;
	}
	.step b {
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: rgba(163, 230, 53, 0.16);
		color: #a3e635;
		font-size: 0.7rem;
	}
	.dim {
		opacity: 0.45;
	}
	.systems {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}
	.sys,
	.appetite button {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 10px 12px;
		border-radius: 12px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		background: rgba(255, 255, 255, 0.03);
		color: #e6eef1;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.sys span:last-child,
	.appetite button {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
	}
	.sys b,
	.appetite b {
		font-size: 0.82rem;
	}
	small {
		font-size: 0.68rem;
		color: #8fa0a8;
	}
	.sys.on,
	.appetite button.on {
		border-color: #a3e635;
		background: rgba(163, 230, 53, 0.08);
	}
	.rank {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 26px;
		height: 26px;
		border-radius: 8px;
		border: 1px dashed rgba(255, 255, 255, 0.2);
		font-family: var(--mono);
		font-weight: 700;
		color: #a3e635;
	}
	.on .rank {
		border: 0;
		background: rgba(163, 230, 53, 0.18);
	}
	.appetite {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
	}
	.appetite button:disabled {
		cursor: not-allowed;
	}
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		margin-top: 6px;
	}
	@media (max-width: 560px) {
		.systems,
		.appetite {
			grid-template-columns: 1fr;
		}
	}
</style>
