<script lang="ts">
	// An offer on a phone, each app in its own theme: a payment app's request,
	// a text thread, or a marketplace chat about your own listing. Every part
	// is one the student can inspect and flag.
	import { Icon } from 'showcase';
	import OfferArt from './OfferArt.svelte';
	import OfferPart from './OfferPart.svelte';
	import type { SpotView } from '../../../minigames/parts/Spot.svelte';
	import type { Case, OfferSpot } from './toogood.gen.js';

	let {
		c,
		spot,
		toggle,
		inspected
	}: {
		c: Case;
		spot: (part: string) => SpotView;
		toggle: (part: string) => void;
		inspected: string[];
	} = $props();

	const at = (look: OfferSpot['look']) => c.spots.filter((s) => s.look === look);
	const pay = $derived(c.surface === 'payapp');
	const view = (s: OfferSpot) => ({
		spot: s,
		view: spot(s.id),
		onclick: () => toggle(s.id),
		inspected: inspected.includes(s.id),
		red: c.red[s.id],
		dark: !pay
	});
</script>

{#snippet sender()}
	{#each at('sender') as s (s.id)}
		<OfferPart {...view(s)}>
			<span class="who-row" class:dark={!pay}>
				<span class="av">{s.text.startsWith('+') ? '#' : s.text[0]}</span>
				<span class="who"><b>{s.text}</b><small>{s.sub}</small></span>
			</span>
		</OfferPart>
	{/each}
{/snippet}

<div class="phone" class:pay class:dark={!pay} class:market={c.surface === 'market'}>
	<div class="status" aria-hidden="true">
		<b>{c.time.replace(/ [AP]M$/, '')}</b>
		<span><Icon name="signal" size={13} strokeWidth={3} /></span>
	</div>
	{#if pay}
		<div class="pay-head"><span class="bee">P</span>{c.app}</div>
		{#each at('notice') as s (s.id)}
			<OfferPart {...view(s)}><span class="amount"><strong>{s.text}</strong><small>{s.sub}</small></span></OfferPart>
		{/each}
		{@render sender()}
		<div class="thread">
			{#each at('bubble') as s (s.id)}
				<OfferPart {...view(s)}><span class="bubble">{s.text}</span></OfferPart>
			{/each}
		</div>
		<div class="pay-actions" aria-hidden="true"><span>Request</span><span>Pay</span></div>
	{:else}
		{#if c.surface === 'market' && c.item}
			<div class="listing">
				<span class="pic"><OfferArt a={c.item.art} /></span>
				<span class="who"><b>{c.item.name}</b><small>{c.app} · your listing · {c.item.now}</small></span>
			</div>
		{/if}
		{@render sender()}
		<span class="stamp">Today {c.time}</span>
		<div class="thread">
			{#each c.spots as s (s.id)}
				{#if s.look === 'bubble'}
					<OfferPart {...view(s)}><span class="bubble">{s.text}</span></OfferPart>
				{:else if s.look === 'notice'}
					<OfferPart {...view(s)}>
						<span class="sys-card">
							<span class="sys-k">{c.surface === 'market' ? 'Payment' : 'Paybee'}</span>
							<b>{s.text}</b><small>{s.sub}</small>
						</span>
					</OfferPart>
				{/if}
			{/each}
		</div>
		<div class="compose" aria-hidden="true">
			{c.surface === 'market' ? 'Message' : 'Text message'}<i><Icon name="arrow-up" size={13} /></i>
		</div>
	{/if}
</div>

<style>
	/* Phones: each app in its own theme. */
	.phone {
		display: flex;
		flex-direction: column;
		gap: 6px;
		max-width: 360px;
		padding: 0 12px 14px;
		border-radius: 30px;
		border: 1px solid var(--border-strong);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		overflow: hidden;
		box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
	}
	.phone.dark {
		background: black;
		color: color-mix(in srgb, var(--palette-slate) 10%, white);
	}
	.phone.pay {
		background: color-mix(in srgb, var(--palette-yellow) 10%, white);
		color: color-mix(in srgb, var(--palette-slate) 15%, black);
	}
	.status {
		display: flex;
		justify-content: space-between;
		padding: 10px 10px 2px;
		font-size: 0.8rem;
	}
	.listing {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 4px 0 10px;
		border-bottom: 1px solid color-mix(in srgb, var(--palette-slate) 25%, black);
	}
	.phone.market .listing {
		border-bottom-color: color-mix(in srgb, var(--palette-green) 35%, black);
	}
	.phone.market {
		background: color-mix(in srgb, var(--palette-slate) 10%, black);
	}
	.stamp {
		align-self: center;
		font-size: 0.7rem;
		opacity: 0.6;
	}
	.thread {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
	}
	.bubble {
		max-width: 88%;
		padding: 9px 13px;
		border-radius: 18px 18px 18px 6px;
		background: color-mix(in srgb, var(--palette-slate) 25%, black);
		font-size: 0.88rem;
		line-height: 1.38;
	}
	.phone.pay .bubble {
		background: color-mix(in srgb, var(--palette-yellow) 50%, white);
	}
	.sys-card {
		align-self: stretch;
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 10px 12px;
		border-radius: 12px;
		background: color-mix(in srgb, var(--palette-green) 20%, black);
		color: color-mix(in srgb, var(--palette-green) 15%, white);
	}
	.sys-k {
		font-size: 0.66rem;
		text-transform: uppercase;
		letter-spacing: 0.1em;
		opacity: 0.7;
	}
	.sys-card small {
		font-size: 0.76rem;
		opacity: 0.8;
	}
	.pay-head {
		display: flex;
		align-items: center;
		gap: 8px;
		font-weight: 800;
		font-size: 1.05rem;
	}
	.bee {
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border-radius: 8px;
		background: var(--palette-gold);
		color: color-mix(in srgb, var(--palette-slate) 15%, black);
	}
	.amount {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: 14px;
		border-radius: 16px;
		background: white;
	}
	.amount strong {
		font-size: 2rem;
		color: color-mix(in srgb, var(--palette-green) 55%, black);
	}
	.amount small {
		font-size: 0.78rem;
		color: color-mix(in srgb, var(--palette-slate) 50%, black);
	}
	.pay-actions {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
		margin-top: 6px;
	}
	.pay-actions span {
		padding: 9px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-slate) 15%, black);
		color: white;
		text-align: center;
		font-size: 0.82rem;
		font-weight: 700;
	}
	.compose {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 6px;
		padding: 7px 7px 7px 14px;
		border-radius: 999px;
		border: 1px solid color-mix(in srgb, var(--palette-slate) 30%, black);
		font-size: 0.8rem;
		opacity: 0.8;
	}
	.compose i {
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-sky) 60%, black);
	}
	.who-row {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 6px 8px;
		border-radius: 10px;
		background: none;
	}
	.av {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		flex-shrink: 0;
		border-radius: 50%;
		background: linear-gradient(135deg, var(--palette-slate), color-mix(in srgb, var(--palette-slate) 50%, black));
		color: white;
		font-weight: 800;
		font-size: 0.9rem;
	}
	.who {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.25;
	}
	.who b {
		font-size: 0.92rem;
	}
	.who small {
		font-size: 0.74rem;
		opacity: 0.65;
		overflow-wrap: anywhere;
	}

	.pic {
		display: block;
		width: 52px;
		flex-shrink: 0;
		padding: 4px;
		border-radius: 8px;
		background: white;
	}
</style>
