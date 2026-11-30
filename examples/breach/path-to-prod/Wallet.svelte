<script lang="ts">
	// The player's Chips as a wallet: the balance, a coin for every point, and,
	// when something has a price, which coins it would take and what is left.
	import Chip from './Chip.svelte';

	interface Props {
		balance: number;
		/** The price on offer. Its coins are marked; the balance after it is shown. */
		cost?: number;
		/** What the price is for, e.g. "each control". */
		per?: string;
		/** The line under what is left, in place of "Enough for N". */
		note?: string;
	}
	let { balance, cost = 0, per = '', note }: Props = $props();

	const MAX = 24;
	const short = $derived(cost > balance);
	const after = $derived(balance - cost);
	const afford = $derived(cost > 0 ? Math.floor(balance / cost) : 0);
</script>

<div class="wallet" class:short>
	<span class="glyph"><Chip size={26} /></span>
	<div class="main">
		<span class="label">Wallet</span>
		<span class="bal"><b>{balance}</b> Chips</span>
	</div>
	<div class="coins" aria-hidden="true">
		{#each Array.from({ length: Math.min(balance, MAX) }) as _, i (i)}
			<i class:spend={cost > 0 && i >= balance - cost}></i>
		{/each}
		{#if balance > MAX}<em>+{balance - MAX}</em>{/if}
		{#if balance === 0}<em>Empty</em>{/if}
	</div>
	{#if cost > 0}
		<div class="price">
			<span>−{cost}{per ? ` ${per}` : ''}</span>
			{#if short}
				<b>Need {cost - balance} more</b>
			{:else}
				<b>{after} left</b>
				{#if note}<small>{note}</small>{:else if per}<small>Enough for {afford}</small>{/if}
			{/if}
		</div>
	{/if}
</div>

<style>
	.wallet {
		display: grid;
		grid-template-columns: auto auto 1fr auto;
		align-items: center;
		gap: 14px;
		padding: 12px 16px;
		border-radius: 14px;
		background:
			linear-gradient(90deg, rgba(245, 196, 81, 0.1), transparent 60%),
			rgba(255, 255, 255, 0.03);
		border: 1px solid rgba(245, 196, 81, 0.3);
	}
	.wallet.short {
		border-color: rgba(251, 113, 133, 0.4);
	}
	.glyph {
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		border-radius: 11px;
		background: rgba(245, 196, 81, 0.16);
		color: #f5c451;
	}
	.main {
		display: flex;
		flex-direction: column;
		gap: 1px;
	}
	.label {
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: #8fa0a8;
	}
	.bal {
		font-size: 0.78rem;
		color: #c9d4d9;
		white-space: nowrap;
	}
	.bal b {
		font-size: 1.5rem;
		font-weight: 900;
		color: #f5c451;
		vertical-align: -2px;
	}
	.coins {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		align-items: center;
		min-width: 0;
	}
	.coins i {
		width: 13px;
		height: 13px;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 35%, #ffe7a3, #f5c451 55%, #b8862a);
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
	}
	.coins i.spend {
		background: none;
		border: 1.5px dashed #f5c451;
		box-shadow: none;
		opacity: 0.8;
	}
	.coins em {
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.66rem;
		color: #8fa0a8;
	}
	.price {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 1px;
		white-space: nowrap;
		font-size: 0.72rem;
		color: #fda4af;
	}
	.price b {
		font-size: 0.95rem;
		color: #eef4f6;
	}
	.short .price b {
		color: #fda4af;
	}
	.price small {
		font-size: 0.66rem;
		color: #8fa0a8;
	}
	@media (max-width: 600px) {
		.wallet {
			grid-template-columns: auto 1fr auto;
		}
		.coins {
			grid-column: 1 / -1;
			order: 4;
		}
	}
</style>
