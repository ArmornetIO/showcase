<script lang="ts">
	// A made-up browser's extensions page: a card for each installed extension,
	// and its details, where only the permissions and what changed in the last
	// update show what it can do now. The student marks one to remove; once it
	// is removed, every card says whether it was the one.
	import { Icon } from 'showcase';
	import Browser from './Browser.svelte';
	import ExtTile from './ExtTile.svelte';
	import { EXTENSION } from './extension.gen.js';

	let {
		openId = $bindable(null),
		marked = $bindable(null),
		removed
	}: {
		openId?: string | null;
		marked?: string | null;
		removed: string | null;
	} = $props();

	const { installed, target } = EXTENSION.manager;
	const open = $derived(installed.find((x) => x.id === openId) ?? null);
</script>

<Browser tab="Extensions" url="lumen://extensions" favicon="puzzle">
	<div class="w-page mgr">
		<div class="m-head" aria-hidden="true">
			<b>Extensions</b>
			<span class="s-search">Search extensions</span>
			<span class="dev">Developer mode <i class="sw"></i></span>
		</div>
		<div class="m-body">
			<nav class="m-side" aria-hidden="true">
				<span class="on">My extensions</span>
				<span>Keyboard shortcuts</span>
				<span>Lumen Web Store</span>
			</nav>
			{#if open}
				<div class="details">
					<button class="back" type="button" onclick={() => (openId = null)}
						><Icon name="chevron-left" size={17} />Back</button
					>
					<div class="d-name">
						<ExtTile color={open.tile} icon={open.icon} letter={open.letter} size={40} />
						<b>{open.name}</b>
						<i class="sw on" aria-hidden="true"></i>
					</div>
					<dl class="rows">
						<dt>Description</dt><dd>{open.short}</dd>
						<dt>Version</dt><dd>{open.version}</dd>
						<dt>Updated</dt><dd>{open.updated}</dd>
						<dt>Offered by</dt><dd>{open.offeredBy}</dd>
						<dt>Site access</dt><dd>{EXTENSION.access[open.access]}</dd>
						<dt>Permissions</dt>
						<dd><ul>{#each open.perms as p (p)}<li>{p}</li>{/each}</ul></dd>
						<dt>In this update</dt>
						<dd><ul class="changes">{#each open.changes as c (c)}<li>{c}</li>{/each}</ul></dd>
					</dl>
					{#if removed}
						<p class="m-verdict" class:bad={open.id === target}>{open.verdict}</p>
					{:else}
						<button class="m-remove" type="button" class:marked={marked === open.id} onclick={() => (marked = open.id)}
							>{marked === open.id ? 'Marked for removal' : 'Remove extension'}</button
						>
					{/if}
				</div>
			{:else}
				<div class="cards">
					{#each installed as x (x.id)}
						<div
							class="card"
							class:marked={marked === x.id && !removed}
							class:gone={removed === x.id}
							class:target={removed && x.id === target}
						>
							<div class="c-top">
								<ExtTile color={x.tile} icon={x.icon} letter={x.letter} size={36} />
								<span class="c-name"
									><b>{x.name}</b><small>{x.version}{#if x.recent}<em>Updated {x.updated}</em>{/if}</small></span
								>
							</div>
							<p>{x.short}</p>
							<div class="c-foot">
								<button type="button" onclick={() => (openId = x.id)}>Details</button>
								<button type="button" class:on={marked === x.id} disabled={!!removed} onclick={() => (marked = x.id)}
									>{marked === x.id ? 'Marked' : 'Remove'}</button
								>
								<i class="sw on" aria-hidden="true"></i>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	</div>
</Browser>

<style>
	.w-page {
		font-size: 0.84rem;
	}
	.m-head {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 10px 16px;
		border-bottom: 1px solid var(--w-line);
	}
	.m-head b {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 0.92rem;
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
	/* The extensions page. */
	.m-head .s-search {
		max-width: 300px;
		margin: 0 auto;
	}
	.dev {
		display: flex;
		align-items: center;
		gap: 8px;
		color: var(--w-dim);
		font-size: 0.76rem;
	}
	.sw {
		position: relative;
		display: inline-block;
		width: 30px;
		height: 17px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-slate) 55%, white);
	}
	.sw::after {
		content: '';
		position: absolute;
		top: 2px;
		left: 2px;
		width: 13px;
		height: 13px;
		border-radius: 50%;
		background: white;
	}
	.sw.on {
		background: var(--w-accent);
	}
	.sw.on::after {
		left: 15px;
	}
	.m-body {
		display: grid;
		grid-template-columns: 170px minmax(0, 1fr);
		min-height: 380px;
		background: color-mix(in srgb, var(--palette-slate) 10%, white);
	}
	.m-side {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 12px 8px;
		border-right: 1px solid var(--w-line);
		background: white;
		font-size: 0.8rem;
	}
	.m-side span {
		padding: 7px 10px;
		border-radius: 0 999px 999px 0;
		color: var(--w-dim);
	}
	.m-side .on {
		background: color-mix(in srgb, var(--palette-sky) 20%, white);
		color: var(--w-accent);
		font-weight: 600;
	}
	.cards {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12px;
		padding: 14px;
		align-content: start;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 12px;
		border-radius: 10px;
		border: 1px solid var(--w-line);
		background: white;
	}
	.card.marked {
		border-color: color-mix(in srgb, var(--palette-rose) 60%, black);
		box-shadow: 0 0 0 1px color-mix(in srgb, var(--palette-rose) 60%, black);
	}
	.card.gone {
		opacity: 0.55;
	}
	.card.target {
		border-color: color-mix(in srgb, var(--palette-rose) 60%, black);
		background: color-mix(in srgb, var(--palette-slate) 10%, white);
		opacity: 1;
	}
	.c-top {
		display: flex;
		gap: 10px;
		align-items: center;
	}
	.c-name {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.c-name b {
		font-size: 0.86rem;
	}
	.c-name small {
		display: flex;
		align-items: center;
		gap: 6px;
		color: var(--w-dim);
		font-size: 0.72rem;
	}
	.c-name em {
		font-style: normal;
		padding: 0 6px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-sky) 20%, white);
		color: var(--w-accent);
		font-size: 0.66rem;
		font-weight: 600;
	}
	.card p {
		flex: 1;
		margin: 0;
		color: color-mix(in srgb, var(--palette-sky) 40%, black);
		font-size: 0.78rem;
		line-height: 1.4;
	}
	.c-foot {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.c-foot .sw {
		margin-left: auto;
	}
	.c-foot button,
	.back,
	.m-remove {
		padding: 5px 11px;
		border-radius: 999px;
		border: 1px solid var(--w-line);
		background: white;
		color: var(--w-link);
		font: inherit;
		font-size: 0.74rem;
		cursor: pointer;
	}
	.c-foot button:hover:not(:disabled),
	.back:hover,
	.m-remove:hover {
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
	}
	.c-foot button.on,
	.m-remove.marked {
		border-color: color-mix(in srgb, var(--palette-rose) 60%, black);
		background: color-mix(in srgb, var(--palette-rose) 60%, black);
		color: white;
	}
	.c-foot button:disabled {
		cursor: default;
		opacity: 0.6;
	}
	.details {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin: 14px;
		padding: 14px 16px;
		border-radius: 10px;
		border: 1px solid var(--w-line);
		background: white;
	}
	.back {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		align-self: flex-start;
		padding-left: 6px;
	}
	.back :global(svg) {
		width: 14px;
		height: 14px;
	}
	.d-name {
		display: flex;
		align-items: center;
		gap: 10px;
		padding-bottom: 10px;
		border-bottom: 1px solid var(--w-line);
		font-size: 0.98rem;
	}
	.d-name .sw {
		margin-left: auto;
	}
	.rows {
		display: grid;
		grid-template-columns: 120px 1fr;
		gap: 8px 16px;
		margin: 0;
		font-size: 0.8rem;
	}
	.rows dt {
		color: var(--w-dim);
	}
	.rows dd {
		margin: 0;
	}
	.rows ul {
		margin: 0;
		padding-left: 16px;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.changes {
		color: color-mix(in srgb, var(--palette-sky) 40%, black);
	}
	.m-remove {
		align-self: flex-start;
		color: color-mix(in srgb, var(--palette-rose) 60%, black);
	}
	.m-verdict {
		margin: 0;
		padding: 9px 12px;
		border-radius: 8px;
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
		color: color-mix(in srgb, var(--palette-emerald) 45%, black);
		font-size: 0.8rem;
		line-height: 1.45;
	}
	.m-verdict.bad {
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
		color: color-mix(in srgb, var(--palette-rose) 45%, black);
	}
	@container player (max-width: 980px) {
		.cards {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@container player (max-width: 720px) {
		.m-body {
			grid-template-columns: 1fr;
		}
		.m-side {
			display: none;
		}
		.rows {
			grid-template-columns: 1fr;
			gap: 2px;
		}
		.rows dd {
			margin-bottom: 8px;
		}
	}
	@container player (max-width: 480px) {
		.cards {
			grid-template-columns: 1fr;
		}
	}
</style>
