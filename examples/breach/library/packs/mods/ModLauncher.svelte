<script lang="ts">
	// The game's own launcher, in its dark theme and system type, so the store a
	// student really opens is the one they practice on: a Workshop listing, each
	// part of it one the student can flag.
	import { Icon } from 'showcase';
	import Spot, { type SpotView } from '../../../minigames/parts/Spot.svelte';
	import { MODS, type Mod, type Spot as Part } from './mods.gen.js';

	let {
		m,
		spot,
		toggle,
		checked
	}: {
		m: Mod;
		spot: (part: string) => SpotView;
		toggle: (part: string) => void;
		/** What the student checked another way. */
		checked: { creator: boolean; reviews: boolean; lookup: boolean };
	} = $props();

	const shownReviews = $derived(checked.reviews ? m.reviews : m.reviews.slice(0, 2));
	const stars = (n: number) => '★★★★★'.slice(0, Math.round(n)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(n));
	const label = (p: Part) => `Flag: ${MODS.spots.find((s) => s.id === p)?.label}`;
	const clue = (p: Part) => m.red[p] ?? m.good?.[p];
</script>

{#snippet why(p: Part)}
	{#if spot(p).answered && clue(p)}<span class="clue" class:good={!!m.good?.[p]}>{clue(p)}</span>{/if}
{/snippet}

<div class="launcher">
	<div class="lbar">
		<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
		<b class="brand"><Icon name="hexagon" size={16} filled />Skyforge</b>
		<nav aria-hidden="true"><span>Play</span><span class="on">Workshop</span><span>Friends</span></nav>
		<span class="me">{MODS.you}</span>
	</div>
	<div class="lpage">
		<Spot view={spot('source')} onclick={() => toggle('source')} label={label('source')}>
			<span class="in">
				<span class="crumbs"
					><span class="official"><Icon name="shield-check" size={12} />Official Workshop</span>Workshop › Mods › {m.title}</span
				>
				{@render why('source')}
			</span>
		</Spot>
		<div class="banner" style:--h={MODS.listings.indexOf(m) * 47} aria-hidden="true">
			<svg viewBox="0 0 320 90" preserveAspectRatio="xMidYMid slice">
				<path d="M0 70 Q80 50 160 66 T320 62 V90 H0Z" style:fill="rgb(255 255 255 / 0.12)" />
				<path d="M110 66 Q160 30 210 66Z" style:fill="rgb(255 255 255 / 0.28)" />
				<rect x="154" y="40" width="4" height="18" style:fill="rgb(255 255 255 / 0.5)" />
				<circle cx="156" cy="36" r="9" style:fill="rgb(255 255 255 / 0.4)" />
			</svg>
		</div>
		<h3>{m.title}</h3>
		<p class="tag">{m.tagline}</p>
		<Spot view={spot('creator')} onclick={() => toggle('creator')} label={label('creator')}>
			<span class="in">
				<span class="by"
					><span class="av">{m.creator[0]}</span>by <b>{m.creator}</b>{#if m.verified}<span class="ver"
							><Icon name="shield-check" size={12} />Verified</span
						>{/if}</span
				>
				{#if checked.creator}<span class="profile"><Icon name="user" size={12} />{m.profile}</span>{/if}
				{@render why('creator')}
			</span>
		</Spot>
		<Spot view={spot('reviews')} onclick={() => toggle('reviews')} label={label('reviews')}>
			<span class="in">
				<span class="rating"><span class="stars">{stars(m.rating)}</span>{m.rating.toFixed(1)} · {m.reviewCount} reviews</span>
				{#each shownReviews as r (r.who)}
					<span class="review"
						><b>{r.who}</b><span class="stars sm">{stars(r.stars)}</span><em>{r.when}</em><span class="rt">{r.text}</span></span
					>
				{/each}
				{@render why('reviews')}
			</span>
		</Spot>
		<Spot view={spot('permissions')} onclick={() => toggle('permissions')} label={label('permissions')}>
			<span class="in">
				<span class="sub">This mod can</span>
				{#each m.permissions as p (p)}<span class="perm"><Icon name="key" size={12} />{p}</span>{/each}
				{@render why('permissions')}
			</span>
		</Spot>
		<Spot view={spot('file')} onclick={() => toggle('file')} label={label('file')}>
			<span class="in">
				<span class="file"><Icon name="file-text" size={14} /><b>{m.file.name}</b>{m.file.size}<em>{m.file.note}</em></span>
				{@render why('file')}
			</span>
		</Spot>
		<span class="lbtn" aria-hidden="true"><Icon name="download" size={14} />Install</span>
	</div>
</div>

<style>
	.sub {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.clue {
		font-size: 0.76rem;
		line-height: 1.4;
		color: color-mix(in srgb, var(--bad) 75%, var(--app-fg));
	}
	.clue.good {
		color: color-mix(in srgb, var(--good) 70%, var(--app-fg));
	}

	/* The game's launcher. */
	.launcher {
		--app-bg: color-mix(in srgb, var(--palette-slate) 10%, black);
		--app-panel: color-mix(in srgb, var(--palette-sky) 20%, black);
		--app-fg: color-mix(in srgb, var(--palette-slate) 20%, white);
		--app-dim: var(--palette-sky);
		--app-line: color-mix(in srgb, var(--palette-sky) 30%, black);
		--app-line-strong: color-mix(in srgb, var(--palette-sky) 45%, black);
		--app-accent: var(--palette-blue);
		border-radius: 12px;
		border: 1px solid var(--border-strong);
		background: var(--app-bg);
		color: var(--app-fg);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		overflow: hidden;
		box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
	}
	.lbar {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 9px 14px;
		font-size: 0.8rem;
	}
	.lbar {
		background: color-mix(in srgb, var(--palette-slate) 10%, black);
		border-bottom: 1px solid var(--app-line);
	}
	.dots {
		display: flex;
		gap: 6px;
	}
	.dots i {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-indigo) 45%, black);
	}
	.brand {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		letter-spacing: 0.02em;
	}
	.brand :global(svg) {
		color: var(--app-accent);
	}
	.lbar nav {
		display: flex;
		gap: 14px;
		color: var(--app-dim);
	}
	.lbar nav .on {
		color: var(--app-fg);
		box-shadow: 0 2px 0 var(--app-accent);
	}
	.me {
		margin-left: auto;
		color: var(--app-dim);
	}
	.lpage {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 12px 22px 18px;
	}
	.crumbs {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		font-size: 0.74rem;
		color: var(--app-dim);
	}
	.official,
	.ver {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px 7px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--app-accent) 18%, transparent);
		color: var(--app-accent);
		font-size: 0.7rem;
		font-weight: 600;
	}
	.banner {
		height: 84px;
		border-radius: 10px;
		overflow: hidden;
		background: linear-gradient(120deg, hsl(calc(200 + var(--h)) 60% 38%), hsl(calc(250 + var(--h)) 55% 30%));
	}
	.banner svg {
		width: 100%;
		height: 100%;
		display: block;
	}
	h3 {
		margin: 6px 0 0;
		font-size: 1.2rem;
		line-height: 1.2;
	}
	.tag {
		margin: 0 0 4px;
		font-size: 0.86rem;
		color: var(--app-dim);
	}
	.by {
		display: flex;
		align-items: center;
		gap: 7px;
		font-size: 0.84rem;
		color: var(--app-dim);
	}
	.by b {
		color: var(--app-fg);
	}
	.av {
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: var(--app-line-strong);
		color: var(--app-fg);
		font-size: 0.72rem;
		font-weight: 700;
	}
	.profile {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		align-self: flex-start;
		padding: 4px 9px;
		border-radius: 6px;
		background: var(--app-panel, rgba(0, 0, 0, 0.06));
		border: 1px solid var(--app-line);
		font-size: 0.76rem;
	}
	.rating {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 0.84rem;
		font-weight: 600;
	}
	.stars {
		color: color-mix(in srgb, var(--palette-amber) 90%, black);
		letter-spacing: 1px;
	}
	.stars.sm {
		font-size: 0.7rem;
	}
	.review {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 2px 8px;
		padding: 6px 0;
		border-top: 1px solid var(--app-line);
		font-size: 0.8rem;
	}
	.review em {
		font-style: normal;
		color: var(--app-dim);
		font-size: 0.72rem;
	}
	.rt {
		width: 100%;
		color: var(--app-fg);
	}
	.perm {
		display: flex;
		align-items: center;
		gap: 7px;
		font-size: 0.84rem;
	}
	.perm :global(svg) {
		flex-shrink: 0;
		color: var(--app-dim);
	}
	.file {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 8px;
		font-size: 0.82rem;
		color: var(--app-dim);
	}
	.file b {
		color: var(--app-fg);
		font-family: var(--mono);
		font-size: 0.78rem;
	}
	.file em {
		font-style: normal;
	}
	.lbtn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		margin-top: 8px;
		padding: 10px;
		border-radius: 8px;
		background: var(--app-accent);
		color: color-mix(in srgb, var(--palette-sky) 10%, black);
		font-weight: 700;
		font-size: 0.88rem;
		opacity: 0.85;
	}


	.in {
		display: flex;
		flex-direction: column;
		gap: 5px;
		min-width: 0;
	}
</style>
