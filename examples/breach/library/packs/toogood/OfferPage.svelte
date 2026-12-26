<script lang="ts">
	// An offer on a page: a store or a job posting in a browser window, in its
	// own light theme so the address bar and the checkout read as the real
	// places to look, or an email. Every part is one the student can inspect
	// and flag.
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
</script>

{#snippet sender()}
	{#each at('sender') as s (s.id)}
		<OfferPart spot={s} view={spot(s.id)} onclick={() => toggle(s.id)} inspected={inspected.includes(s.id)} red={c.red[s.id]}>
			<span class="who-row">
				<span class="av">{s.text.startsWith('+') ? '#' : s.text[0]}</span>
				<span class="who"><b>{s.text}</b><small>{s.sub}</small></span>
			</span>
		</OfferPart>
	{/each}
{/snippet}

{#if c.surface === 'mail'}
	<div class="mail">
		<div class="mail-bar" aria-hidden="true"><Icon name="arrow-left" size={15} /><span>Inbox</span></div>
		<h3>{c.subject}</h3>
		{@render sender()}
		<span class="m-time">{c.time}</span>
		{#each at('para') as s (s.id)}
			<OfferPart spot={s} view={spot(s.id)} onclick={() => toggle(s.id)} inspected={inspected.includes(s.id)} red={c.red[s.id]}>
				<span class="para plain">{s.text}</span>
			</OfferPart>
		{/each}
	</div>
{:else}
	<div class="browser">
		<div class="chrome">
			<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
			{#each at('address') as s (s.id)}
				<OfferPart spot={s} view={spot(s.id)} onclick={() => toggle(s.id)} inspected={inspected.includes(s.id)} red={c.red[s.id]}>
					<span class="url"><Icon name="lock" size={12} />{s.text}</span>
				</OfferPart>
			{/each}
		</div>
		<div class="page">
			<div class="brand" class:loud={c.answer === 'skip'}>{c.app}</div>
			{#if c.item}
				{#each at('hero') as s (s.id)}
					<OfferPart spot={s} view={spot(s.id)} onclick={() => toggle(s.id)} inspected={inspected.includes(s.id)} red={c.red[s.id]}>
						<span class="hero">
							<span class="badge">{s.text}</span>
							<span class="pic"><OfferArt a={c.item.art} /></span>
							<b>{c.item.name}</b>
							<span class="price"><strong>{c.item.now}</strong>{#if c.item.was}<s>{c.item.was}</s>{/if}</span>
							<span class="buy">Add to cart</span>
						</span>
					</OfferPart>
				{/each}
			{/if}
			{#each at('para') as s (s.id)}
				<OfferPart spot={s} view={spot(s.id)} onclick={() => toggle(s.id)} inspected={inspected.includes(s.id)} red={c.red[s.id]}>
					<span class="para">{#if s.sub}<b>{s.sub}</b>{/if}<span>{s.text}</span></span>
				</OfferPart>
			{/each}
			{#each at('reviews') as s (s.id)}
				<OfferPart spot={s} view={spot(s.id)} onclick={() => toggle(s.id)} inspected={inspected.includes(s.id)} red={c.red[s.id]}>
					<span class="line"><span class="stars" aria-hidden="true">★★★★★</span>{s.text}</span>
				</OfferPart>
			{/each}
			{#each at('pay') as s (s.id)}
				<OfferPart spot={s} view={spot(s.id)} onclick={() => toggle(s.id)} inspected={inspected.includes(s.id)} red={c.red[s.id]}>
					<span class="line"><Icon name="credit-card" size={14} /><span><em>Ways to pay</em> {s.text}</span></span>
				</OfferPart>
			{/each}
			{#each at('contact') as s (s.id)}
				<OfferPart spot={s} view={spot(s.id)} onclick={() => toggle(s.id)} inspected={inspected.includes(s.id)} red={c.red[s.id]}>
					<span class="line foot">{s.text}</span>
				</OfferPart>
			{/each}
			{#if c.surface === 'posting'}<span class="buy wide">Apply now</span>{/if}
		</div>
	</div>
{/if}

<style>
	/* Browser: light theme,
	system type. */
	.browser {
		border-radius: 12px;
		overflow: hidden;
		border: 1px solid var(--border-strong);
		background: white;
		color: color-mix(in srgb, var(--palette-slate) 15%, black);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
	}
	.chrome {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 9px 12px;
		background: color-mix(in srgb, var(--palette-slate) 30%, white);
	}
	.dots {
		display: flex;
		gap: 5px;
	}
	.dots i {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--palette-slate);
	}
	.url {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 5px 10px;
		border-radius: 999px;
		background: white;
		font-size: 0.8rem;
		color: color-mix(in srgb, var(--palette-slate) 40%, black);
	}
	.page {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 12px 14px 16px;
	}
	.brand {
		font-weight: 800;
		letter-spacing: 0.02em;
		font-size: 1rem;
		padding-bottom: 8px;
		border-bottom: 1px solid color-mix(in srgb, var(--palette-slate) 30%, white);
	}
	.brand.loud {
		color: color-mix(in srgb, var(--palette-rose) 55%, black);
		font-style: italic;
		letter-spacing: 0.08em;
	}
	.hero {
		display: grid;
		grid-template-columns: 110px 1fr;
		grid-template-areas: 'pic badge' 'pic name' 'pic price' 'pic buy';
		column-gap: 14px;
		row-gap: 4px;
		align-items: center;
		padding: 10px;
		border-radius: 10px;
		background: color-mix(in srgb, var(--palette-slate) 10%, white);
	}
	.hero .pic {
		grid-area: pic;
	}
	.hero .badge {
		grid-area: badge;
		justify-self: start;
		padding: 2px 8px;
		border-radius: 4px;
		background: color-mix(in srgb, var(--palette-rose) 55%, black);
		color: white;
		font-size: 0.68rem;
		font-weight: 700;
	}
	.hero b {
		grid-area: name;
		font-size: 0.95rem;
	}
	.hero .price {
		grid-area: price;
		display: flex;
		gap: 8px;
		align-items: baseline;
	}
	.price strong {
		font-size: 1.15rem;
	}
	.price s {
		color: color-mix(in srgb, var(--palette-slate) 70%, black);
		font-size: 0.82rem;
	}
	.buy {
		grid-area: buy;
		justify-self: start;
		padding: 6px 14px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-slate) 15%, black);
		color: white;
		font-size: 0.76rem;
		font-weight: 700;
	}
	.buy.wide {
		align-self: flex-start;
		margin-top: 6px;
	}
	.pic {
		display: block;
		padding: 4px;
		border-radius: 8px;
		background: white;
	}
	.line {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 6px 8px;
		border-radius: 8px;
		background: none;
		font-size: 0.82rem;
	}
	.line em {
		font-style: normal;
		font-weight: 700;
	}
	.stars {
		color: var(--palette-gold);
		letter-spacing: 1px;
	}
	.foot {
		margin-top: 4px;
		color: color-mix(in srgb, var(--palette-slate) 50%, black);
		font-size: 0.74rem;
		border-top: 1px solid color-mix(in srgb, var(--palette-slate) 30%, white);
		border-radius: 0 0 8px 8px;
	}
	.para {
		display: flex;
		flex-direction: column;
		gap: 3px;
		padding: 7px 9px;
		border-radius: 8px;
		background: none;
		font-size: 0.86rem;
		line-height: 1.45;
	}
	.para b {
		font-size: 0.78rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: color-mix(in srgb, var(--palette-slate) 50%, black);
	}

	/* Mail: a light mail client. */
	.mail {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 12px 14px 18px;
		border-radius: 12px;
		border: 1px solid var(--border-strong);
		background: white;
		color: color-mix(in srgb, var(--palette-slate) 15%, black);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
	}
	.mail-bar {
		display: flex;
		align-items: center;
		gap: 6px;
		color: color-mix(in srgb, var(--palette-sky) 60%, black);
		font-size: 0.84rem;
	}
	.mail h3 {
		margin: 8px 0 4px;
		font-size: 1.08rem;
		line-height: 1.3;
	}
	.m-time {
		align-self: flex-end;
		margin-top: -4px;
		font-size: 0.72rem;
		color: color-mix(in srgb, var(--palette-slate) 70%, black);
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

</style>
