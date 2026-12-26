<script lang="ts">
	// The frame every mini game shares, in Armornet's game grammar (Path to
	// Prod's simulation frame): a kicker on a tone rule, an italic uppercase
	// title, glass meters and a progress rule. Under it, one line saying what to
	// do now, never a list of rules. Once a call is made, the verdict bar says
	// right or wrong in green or rose, the same in every game, so a result never
	// borrows the title's tone; its button is the only way on.
	import type { Snippet } from 'svelte';
	import { Icon, type IconName } from 'showcase';

	interface Props {
		title: string;
		kicker: string;
		prompt?: string;
		stats?: { label: string; value: string }[];
		/** 0 to 1. */
		progress?: number;
		onrestart?: () => void;
		verdict?: {
			ok: boolean;
			title: string;
			text?: string;
			notes?: { icon: IconName; text: string }[];
			next: string;
			onnext: () => void;
		} | null;
		children: Snippet;
	}
	let {
		title,
		kicker,
		prompt,
		stats = [],
		progress,
		onrestart,
		verdict,
		children
	}: Props = $props();
</script>

<div class="gf">
	<header class="top">
		<div>
			<span class="kicker">{kicker}</span>
			<h1>{title}</h1>
		</div>
		<div class="meters">
			{#each stats as s (s.label)}
				<span class="meter"><em>{s.label}</em><b>{s.value}</b></span>
			{/each}
			{#if onrestart}
				<button class="restart" onclick={onrestart} aria-label="Start over" title="Start over"
					><Icon name="rotate-ccw" size={15} /></button
				>
			{/if}
		</div>
		{#if progress !== undefined}
			<div class="bar" aria-hidden="true"><i style="transform: scaleX({progress})"></i></div>
		{/if}
	</header>
	{#if prompt}<p class="prompt">{prompt}</p>{/if}
	<div>{@render children()}</div>
	{#if verdict}
		<div class="verdict" class:ok={verdict.ok} role="status">
			<Icon name={verdict.ok ? 'check-circle' : 'x-circle'} size={24} />
			<div class="v-text">
				<b>{verdict.title}</b>
				{#if verdict.text}<p>{verdict.text}</p>{/if}
				{#each verdict.notes ?? [] as n (n.text)}
					<small><Icon name={n.icon} size={12} />{n.text}</small>
				{/each}
			</div>
			<button class="next" onclick={verdict.onnext}
				>{verdict.next}<Icon name="arrow-right" size={14} /></button
			>
		</div>
	{/if}
</div>

<style>
	.gf {
		display: flex;
		flex-direction: column;
		gap: 18px;
	}
	.top {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: end;
		gap: 14px 20px;
	}
	.kicker {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--tone) 80%, var(--fg));
	}
	.kicker::before {
		content: '';
		width: 14px;
		height: 1.5px;
		background: var(--tone);
	}
	h1 {
		margin: 8px 0 0;
		font-size: clamp(1.45rem, 3.6cqi, 2.3rem);
		font-weight: 650;
		font-style: italic;
		text-transform: uppercase;
		letter-spacing: -0.01em;
		line-height: 1;
	}
	.meters {
		display: flex;
		align-items: stretch;
		gap: 8px;
	}
	.meter,
	.restart {
		border-radius: 12px;
		border: 1px solid var(--border);
		background: var(--glass);
	}
	.meter {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-width: 72px;
		padding: 7px 10px;
	}
	.meter em {
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.56rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
		white-space: nowrap;
	}
	.meter b {
		font-size: 1.2rem;
		font-variant-numeric: tabular-nums;
	}
	.restart {
		display: grid;
		place-items: center;
		width: 40px;
		color: var(--fg-dim);
		cursor: pointer;
	}
	.restart:hover {
		color: var(--tone);
		border-color: var(--border-accent);
	}
	.bar {
		grid-column: 1 / -1;
		height: 4px;
		border-radius: 999px;
		background: var(--border);
		overflow: hidden;
	}
	.bar i {
		display: block;
		height: 100%;
		background: var(--tone);
		box-shadow: 0 0 12px var(--tone);
		transform-origin: left;
		transition: transform 0.35s ease;
	}
	.prompt {
		margin: -4px 0 0;
		font-size: 0.9rem;
		color: var(--fg-muted);
	}

	.verdict {
		--v: var(--bad);
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 14px 16px;
		border-radius: var(--radius-surface);
		border: 1px solid color-mix(in srgb, var(--v) 55%, transparent);
		background: color-mix(in srgb, var(--v) 12%, var(--bg));
	}
	.verdict.ok {
		--v: var(--good);
	}
	.verdict > :global(svg) {
		flex-shrink: 0;
		align-self: flex-start;
		color: var(--v);
	}
	.v-text {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	.v-text b {
		font-size: 1.05rem;
		color: color-mix(in srgb, var(--v) 70%, var(--fg));
	}
	.v-text p {
		margin: 0;
		font-size: 0.86rem;
		line-height: 1.5;
		color: var(--fg-muted);
	}
	.v-text small {
		display: flex;
		align-items: center;
		gap: 6px;
		font-family: var(--mono);
		font-size: 0.72rem;
		color: var(--fg);
	}
	.next {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		flex-shrink: 0;
		padding: 11px 18px;
		border-radius: 999px;
		border: 0;
		background: var(--v);
		color: var(--text-onaccent);
		font: inherit;
		font-size: 0.88rem;
		font-weight: 700;
		cursor: pointer;
	}
	.next:hover {
		filter: brightness(1.1);
	}
	@container player (max-width: 620px) {
		.top {
			grid-template-columns: 1fr;
		}
		.verdict {
			flex-wrap: wrap;
		}
		.next {
			margin-left: 38px;
		}
	}
</style>
