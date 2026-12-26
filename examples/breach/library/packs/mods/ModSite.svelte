<script lang="ts">
	// An outside site in a light browser, the way these pages really arrive:
	// loud, rushed, and one click from the download. Each part is one the
	// student can flag; a Workshop search, once made, shows under it.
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

<div class="browser">
	<div class="bbar">
		<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
		<Spot view={spot('source')} onclick={() => toggle('source')} label={label('source')}>
			<span class="url"
				>{#if m.secure}<Icon name="lock" size={12} />{:else}<span class="ns"
						><Icon name="alert-triangle" size={12} />Not secure</span
					>{/if}{m.url}</span
			>
		</Spot>
	</div>
	{#if spot('source').answered && clue('source')}<span class="clue pad" class:good={!!m.good?.source}>{clue('source')}</span>{/if}
	<div class="wpage">
		<h3>{m.title}</h3>
		<p class="tag">{m.tagline}</p>
		<Spot view={spot('creator')} onclick={() => toggle('creator')} label={label('creator')}>
			<span class="in">
				<span class="by">Uploaded by <b>{m.creator}</b></span>
				{#if checked.creator}<span class="profile"><Icon name="user" size={12} />{m.profile}</span>{/if}
				{@render why('creator')}
			</span>
		</Spot>
		<Spot view={spot('permissions')} onclick={() => toggle('permissions')} label={label('permissions')}>
			<span class="in">
				{#if m.login}
					<span class="form">
						<span class="sub">Sign in with your Skyforge account to generate</span>
						<span class="input">Skyforge username</span>
						<span class="input">Password</span>
						<span class="gen">GENERATE 5,000 SHARDS</span>
					</span>
				{:else}
					<span class="sub">To install</span>
					{#each m.permissions as p (p)}<span class="perm"><Icon name="key" size={12} />{p}</span>{/each}
					{#if m.admin}
						<span class="uac">
							<b>Allow this app from an unknown publisher to make changes to your device?</b>
							<span>{m.file.name}<br />Publisher: Unknown</span>
							<span class="uac-btns"><i>Yes</i><i>No</i></span>
						</span>
					{/if}
				{/if}
				{@render why('permissions')}
			</span>
		</Spot>
		{#if !m.login}
			<Spot view={spot('file')} onclick={() => toggle('file')} label={label('file')}>
				<span class="in">
					<span class="dl"><Icon name="download" size={16} />DOWNLOAD NOW<small>{m.file.name} · {m.file.size}</small></span>
					<span class="file"><em>{m.file.note}</em></span>
					{@render why('file')}
				</span>
			</Spot>
		{/if}
		<Spot view={spot('reviews')} onclick={() => toggle('reviews')} label={label('reviews')}>
			<span class="in">
				<span class="rating"><span class="stars">{stars(m.rating)}</span>{m.reviewCount}</span>
				{#each shownReviews as r (r.who)}
					<span class="review"><b>{r.who}</b><em>{r.when}</em><span class="rt">{r.text}</span></span>
				{/each}
				{@render why('reviews')}
			</span>
		</Spot>
	</div>
</div>
{#if checked.lookup && m.lookup}
	<div class="lookup">
		<span class="sub"><Icon name="search" size={12} />Workshop search: “{m.title}”</span>
		<p>{m.lookup}</p>
	</div>
{/if}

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
	.clue.pad {
		display: block;
		padding: 6px 14px 0;
	}

	.bbar {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 9px 14px;
		font-size: 0.8rem;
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
	.wpage {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 12px 22px 18px;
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
	.file em {
		font-style: normal;
	}

	/* An outside site in a light browser. */
	.browser {
		--app-fg: color-mix(in srgb, var(--palette-slate) 20%, black);
		--app-dim: color-mix(in srgb, var(--palette-slate) 65%, black);
		--app-line: color-mix(in srgb, var(--palette-slate) 30%, white);
		--app-line-strong: color-mix(in srgb, var(--palette-slate) 75%, white);
		--app-panel: color-mix(in srgb, var(--palette-slate) 15%, white);
		border-radius: 12px;
		border: 1px solid var(--border-strong);
		background: white;
		color: var(--app-fg);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		overflow: hidden;
		box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
	}
	.bbar {
		background: color-mix(in srgb, var(--palette-slate) 20%, white);
		border-bottom: 1px solid var(--app-line);
	}
	.url {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 6px 12px;
		border-radius: 999px;
		background: white;
		font-size: 0.8rem;
		color: color-mix(in srgb, var(--palette-slate) 35%, black);
		flex: 1;
	}
	.ns {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: color-mix(in srgb, var(--palette-orange) 55%, black);
		font-weight: 600;
	}
	.wpage {
		background: linear-gradient(180deg, color-mix(in srgb, var(--palette-slate) 5%, white), white);
	}
	.wpage h3 {
		font-weight: 900;
		color: color-mix(in srgb, var(--palette-rose) 45%, black);
		text-transform: uppercase;
		letter-spacing: -0.01em;
	}
	.form {
		display: flex;
		flex-direction: column;
		gap: 7px;
		padding: 12px;
		border-radius: 10px;
		border: 2px solid color-mix(in srgb, var(--palette-orange) 85%, black);
		background: white;
	}
	.input {
		padding: 8px 10px;
		border-radius: 6px;
		border: 1px solid color-mix(in srgb, var(--palette-slate) 50%, white);
		color: var(--palette-slate);
		font-size: 0.84rem;
	}
	.gen,
	.dl {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		padding: 11px;
		border-radius: 8px;
		background: linear-gradient(180deg, color-mix(in srgb, var(--palette-green) 85%, black), color-mix(in srgb, var(--palette-green) 55%, black));
		color: white;
		font-weight: 900;
		font-size: 0.9rem;
	}
	.dl small {
		font-weight: 500;
		font-size: 0.72rem;
		opacity: 0.9;
	}
	.uac {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin-top: 4px;
		padding: 12px;
		border-radius: 8px;
		background: color-mix(in srgb, var(--palette-sky) 25%, black);
		color: color-mix(in srgb, var(--palette-slate) 10%, white);
		font-size: 0.8rem;
	}
	.uac span {
		color: color-mix(in srgb, var(--palette-sky) 45%, white);
	}
	.uac-btns {
		display: flex;
		gap: 8px;
		justify-content: flex-end;
	}
	.uac-btns i {
		font-style: normal;
		padding: 4px 16px;
		border-radius: 4px;
		background: color-mix(in srgb, var(--palette-sky) 40%, black);
		color: white;
	}
	.lookup {
		padding: 10px 14px;
		border-radius: 10px;
		border: 1px solid var(--border-strong);
		background: color-mix(in srgb, var(--palette-slate) 10%, black);
		color: color-mix(in srgb, var(--palette-slate) 20%, white);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
	}
	.lookup p {
		margin: 4px 0 0;
		font-size: 0.84rem;
		line-height: 1.45;
	}

	.in {
		display: flex;
		flex-direction: column;
		gap: 5px;
		min-width: 0;
	}
</style>
