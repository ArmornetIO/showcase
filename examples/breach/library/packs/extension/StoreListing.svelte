<script lang="ts">
	// An extension's page in a made-up browser's store: the listing, the
	// install dialog that floats over it the way a browser's prompt does, what's
	// new, the details and the reviews.
	import { Icon } from 'showcase';
	import Browser from './Browser.svelte';
	import ExtTile from './ExtTile.svelte';
	import { EXTENSION, type Listing } from './extension.gen.js';

	let { l }: { l: Listing } = $props();

	let page = $state<HTMLElement>();
	// A new listing opens at its top, as a new page would.
	$effect(() => {
		void l.id;
		page?.scrollTo(0, 0);
	});

	const slug = (s: string) =>
		s
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/-$/, '');
</script>

{#snippet stars(n: number)}
	<span class="stars" aria-label="{n} out of 5 stars">
		{#each [1, 2, 3, 4, 5] as s (s)}
			<span class:on={n >= s - 0.5}><Icon name="star" size={12} filled /></span>
		{/each}
	</span>
{/snippet}

<Browser tab="{l.name.split(' – ')[0]} – Lumen Web Store" url="store.lumen.app/detail/{slug(l.name)}" favicon="shopping-bag">
	<div class="w-page store" bind:this={page}>
		<div class="s-head" aria-hidden="true">
			<b><span class="logo"></span>Lumen Web Store</b>
			<span class="s-search">Search extensions</span>
		</div>
		<div class="listing">
			<div class="l-top">
				<ExtTile color={l.tile} icon={l.icon} letter={l.letter} size={56} />
				<div class="l-name">
					<h2>{l.name}</h2>
					<span class="pub">
						{l.publisher}
						{#if l.verified}
							<span class="badge ok"><Icon name="check" size={12} strokeWidth={2.4} />Verified</span>
						{:else}
							<span class="badge">Not verified</span>
						{/if}
						{#if l.featured}<span class="badge feat">Featured</span>{/if}
					</span>
					<span class="meta">
						{@render stars(l.rating)}<b>{l.rating.toFixed(1)}</b>
						<span>({l.ratings} ratings)</span><span>·</span><span>{l.category}</span><span>·</span><span
							>{l.users} users</span
						>
					</span>
				</div>
			</div>
			<div class="dialog" role="group" aria-label="Install dialog">
				<b class="d-title">Add “{l.name}”?</b>
				<span class="d-sub">It can:</span>
				<ul>
					{#each l.perms as p (p)}<li>{p}</li>{/each}
				</ul>
				<span class="d-access">Site access: <b>{EXTENSION.access[l.access]}</b></span>
				<span class="d-buttons" aria-hidden="true"
					><span class="d-btn">Cancel</span><span class="d-btn main">Add extension</span></span
				>
			</div>
			<section>
				<h3>Overview</h3>
				{#each l.description as d (d)}<p>{d}</p>{/each}
			</section>
			{#if l.whatsNew}
				<section class="new">
					<h3>What’s new in {l.version}</h3>
					<p>{l.whatsNew}</p>
				</section>
			{/if}
			<section>
				<h3>Details</h3>
				<dl>
					<dt>Version</dt><dd>{l.version}</dd>
					<dt>Updated</dt><dd>{l.updated}</dd>
					<dt>Size</dt><dd>{l.size}</dd>
					<dt>Offered by</dt><dd>{l.publisher}</dd>
					<dt>Website</dt><dd class:link={l.website.includes('.')}>{l.website}</dd>
				</dl>
			</section>
			<section>
				<h3>Reviews</h3>
				{#each l.reviews as r (r.name)}
					<div class="review">
						<span class="r-head"
							><span class="r-av">{r.name[0].toUpperCase()}</span><b>{r.name}</b>{@render stars(r.stars)}<small
								>{r.date}</small
							></span
						>
						<p>{r.text}</p>
					</div>
				{/each}
			</section>
		</div>
	</div>
</Browser>

<style>
	.w-page {
		font-size: 0.84rem;
	}
	/* A browser viewport, so the verdict stays on screen under it. */
	.w-page.store {
		max-height: 540px;
		overflow-y: auto;
	}

	.s-head {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 10px 16px;
		border-bottom: 1px solid var(--w-line);
	}
	.s-head b {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 0.92rem;
	}
	.logo {
		width: 16px;
		height: 16px;
		border-radius: 5px;
		background: conic-gradient(color-mix(in srgb, var(--palette-sky) 55%, black), color-mix(in srgb, var(--palette-emerald) 85%, black), color-mix(in srgb, var(--palette-gold) 80%, white), color-mix(in srgb, var(--palette-sky) 55%, black));
	}
	.s-search {
		flex: 1;
		max-width: 260px;
		margin-left: auto;
		padding: 5px 12px;
		border-radius: 999px;
		border: 1px solid var(--w-line);
		color: var(--w-dim);
		font-size: 0.74rem;
	}
	.listing {
		padding: 16px;
	}
	.l-top {
		display: flex;
		gap: 12px;
		align-items: flex-start;
	}
	.l-name {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-size: 1.08rem;
		line-height: 1.25;
	}
	.pub {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
		color: var(--w-link);
		font-size: 0.8rem;
	}
	.badge {
		display: inline-flex;
		align-items: center;
		gap: 3px;
		padding: 1px 7px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
		color: var(--w-dim);
		font-size: 0.68rem;
		font-weight: 600;
	}
	.badge.ok {
		background: color-mix(in srgb, var(--palette-slate) 20%, white);
		color: color-mix(in srgb, var(--palette-emerald) 55%, black);
	}
	.badge.ok :global(svg) {
		width: 11px;
		height: 11px;
		stroke-width: 3;
	}
	.badge.feat {
		background: color-mix(in srgb, var(--palette-gold) 15%, white);
		color: color-mix(in srgb, var(--palette-gold) 55%, black);
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 5px;
		color: var(--w-dim);
		font-size: 0.76rem;
	}
	.meta b {
		color: var(--w-fg);
	}
	.stars {
		display: inline-flex;
		gap: 1px;
	}
	.stars span {
		display: inline-flex;
		color: color-mix(in srgb, var(--palette-slate) 40%, white);
	}
	.stars span.on {
		color: color-mix(in srgb, var(--palette-gold) 90%, white);
	}
	/* Floats over the listing the way a browser's install prompt does. */
	.dialog {
		display: flex;
		margin: 14px 0 0;
		flex-direction: column;
		gap: 8px;
		padding: 14px;
		border-radius: 10px;
		border: 1px solid var(--w-line);
		background: white;
		box-shadow:
			0 12px 32px -8px rgba(20, 30, 50, 0.3),
			0 2px 6px rgba(20, 30, 50, 0.08);
	}
	.d-title {
		font-size: 0.88rem;
		line-height: 1.3;
	}
	.d-sub {
		color: var(--w-dim);
		font-size: 0.76rem;
	}
	.dialog ul {
		margin: 0;
		padding-left: 18px;
		display: flex;
		flex-direction: column;
		gap: 5px;
		font-size: 0.8rem;
		line-height: 1.35;
	}
	.d-access {
		padding-top: 8px;
		border-top: 1px solid var(--w-line);
		font-size: 0.76rem;
		color: var(--w-dim);
	}
	.d-access b {
		color: var(--w-fg);
	}
	.d-buttons {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		margin-top: 4px;
	}
	.d-btn {
		padding: 6px 12px;
		border-radius: 999px;
		border: 1px solid var(--w-line);
		font-size: 0.74rem;
		color: var(--w-link);
	}
	.d-btn.main {
		border-color: var(--w-accent);
		background: var(--w-accent);
		color: white;
	}
	.listing section {
		margin-top: 14px;
	}
	.listing h3 {
		margin: 0 0 6px;
		font-size: 0.82rem;
	}
	.listing p {
		margin: 0 0 6px;
		line-height: 1.5;
		color: color-mix(in srgb, var(--palette-sky) 40%, black);
	}
	.new {
		padding: 10px 12px;
		border-radius: 8px;
		background: color-mix(in srgb, var(--palette-slate) 10%, white);
	}
	.listing dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 4px 14px;
		margin: 0;
		font-size: 0.78rem;
	}
	.listing dt {
		color: var(--w-dim);
	}
	.listing dd {
		margin: 0;
		overflow-wrap: anywhere;
	}
	.listing dd.link {
		color: var(--w-link);
	}
	.review {
		padding: 8px 0;
		border-top: 1px solid var(--w-line);
	}
	.r-head {
		display: flex;
		align-items: center;
		gap: 7px;
		font-size: 0.78rem;
	}
	.r-head small {
		margin-left: auto;
		color: var(--w-dim);
	}
	.r-av {
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-slate) 30%, white);
		font-size: 0.66rem;
		font-weight: 700;
	}
	.review p {
		margin: 5px 0 0;
	}

</style>
