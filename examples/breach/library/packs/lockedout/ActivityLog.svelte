<script lang="ts">
	// The week's security activity on the account site. The student taps every
	// row that wasn't them; once called, the attacker's rows go red and every
	// row says whose it was.
	import { Icon } from 'showcase';
	import AccountPage from './AccountPage.svelte';
	import { when, type Row } from './week.js';
	import type { Week } from './lockedout.gen.js';

	let { week, rows, tapped = $bindable(), answered }: { week: Week; rows: Row[]; tapped: number[]; answered: boolean } =
		$props();

	const tap = (i: number) => {
		if (!answered) tapped = tapped.includes(i) ? tapped.filter((x) => x !== i) : [...tapped, i];
	};
</script>

<AccountPage {week} path="{week.host}/activity" title="Security activity" addr="{week.address} · this week">
	<div class="log">
		<div class="lrow head" aria-hidden="true">
			<span>Time</span><span>Event</span><span>Device</span><span>Place</span>
		</div>
		{#each rows as r, i (r.t + r.event)}
			{@const t = tapped.includes(i)}
			<button
				class="lrow"
				class:mine={!answered && t}
				class:bad={!!answered && !r.mine}
				class:ok={!!answered && r.mine}
				class:miss={!!answered && t && r.mine}
				aria-pressed={t}
				onclick={() => tap(i)}
			>
				<span class="mono">{when(r.t)}</span>
				<span>{r.event}</span>
				<span>{r.device}</span>
				<span>{r.place}<small class="mono">{r.ip}</small></span>
				{#if answered}
					<em class="why">
						{#if !r.mine}<Icon name={t ? 'check' : 'flag'} size={11} />{/if}{r.why}
					</em>
				{:else if t}
					<i class="pin"><Icon name="flag" size={10} /></i>
				{/if}
			</button>
		{/each}
	</div>
</AccountPage>

<style>
	.log {
		display: flex;
		flex-direction: column;
		border: 1px solid var(--app-line);
		border-radius: 10px;
		overflow: hidden;
	}
	.lrow {
		position: relative;
		display: grid;
		grid-template-columns: 92px 1.5fr 1fr 1.1fr;
		gap: 4px 10px;
		padding: 8px 12px;
		border: 0;
		border-top: 1px solid var(--app-line);
		background: white;
		color: var(--app-fg);
		font: inherit;
		font-size: 0.76rem;
		text-align: left;
		cursor: pointer;
	}
	.lrow:hover:not(.head) {
		background: var(--app-soft);
	}
	.lrow.head {
		border-top: 0;
		background: var(--app-soft);
		color: var(--app-dim);
		font-weight: 700;
		cursor: default;
	}
	.lrow span {
		display: flex;
		flex-direction: column;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.lrow small,
	.mono {
		font-family: var(--mono);
		font-size: 0.7rem;
	}
	.lrow small {
		color: var(--app-dim);
	}
	.lrow.mine {
		background: color-mix(in srgb, var(--palette-amber) 18%, white);
		box-shadow: inset 3px 0 0 var(--palette-amber);
	}
	.lrow.bad {
		background: color-mix(in srgb, var(--bad) 12%, white);
		box-shadow: inset 3px 0 0 var(--bad);
	}
	.lrow.ok {
		box-shadow: inset 3px 0 0 var(--good);
	}
	.lrow.miss {
		outline: 1px dashed var(--palette-slate);
		outline-offset: -3px;
	}
	.why {
		grid-column: 2 / -1;
		display: flex;
		align-items: center;
		gap: 5px;
		font-style: normal;
		font-size: 0.72rem;
		color: var(--app-dim);
	}
	.lrow.bad .why {
		color: color-mix(in srgb, var(--palette-rose) 40%, black);
	}
	.pin {
		position: absolute;
		top: 6px;
		right: 8px;
		display: grid;
		place-items: center;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: var(--palette-amber);
		color: color-mix(in srgb, var(--palette-slate) 20%, black);
	}
	@container player (max-width: 760px) {
		.lrow {
			grid-template-columns: 80px 1fr;
		}
	}
</style>
