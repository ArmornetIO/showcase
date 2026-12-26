<script lang="ts">
	// Lock 4: the exit code is across a hall Riley watches, and Riley copies
	// whatever crosses. Each step is a move; a leak is shown at once.
	import { Icon } from 'showcase';
	import Choices from './Choices.svelte';
	import { EXIT_CODE, HALL, type Pass } from '../cipher.js';

	let {
		step,
		notebook,
		leaked,
		solved,
		onpass
	}: {
		step: number;
		/** What Riley has copied so far. */
		notebook: string[];
		leaked: Pass | null;
		solved: boolean;
		onpass: (o: Pass) => void;
	} = $props();
</script>

{#snippet person(name: string, line: string)}
	<div class="side">
		<span class="who"><Icon name="user" size={18} /></span>
		<b>{name}</b>
		{#if name === 'You' && solved}
			<span class="exit">Exit code <strong>{EXIT_CODE}</strong></span>
		{:else}
			<small>{line}</small>
		{/if}
	</div>
{/snippet}

<div class="hall">
	{@render person('You', 'Your padlock, and its only key')}
	<div class="side riley">
		<span class="who snoop"><Icon name="eye" size={18} /></span>
		<b>Riley, in the hall</b>
		<small>Copies whatever crosses</small>
		<ul>
			{#each notebook as n, i (i)}
				<li class:bad={!!leaked && i === notebook.length - 1}>{n}</li>
			{:else}
				<li class="empty">Nothing yet</li>
			{/each}
		</ul>
	</div>
	{@render person('Sam', 'Has the exit code')}
</div>
{#if !solved && !leaked}
	<p class="ask"><span>Step {step + 1} of {HALL.length}</span>{HALL[step].ask}</p>
	<Choices items={HALL[step].options} onpick={(i) => onpass(HALL[step].options[i])} />
{/if}

<style>
	.hall {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr) minmax(0, 1fr);
		gap: 10px;
	}
	.side {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		padding: 14px 12px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border);
		background: var(--surface-raised);
		text-align: center;
	}
	.riley {
		border-style: dashed;
		border-color: color-mix(in srgb, var(--bad) 40%, transparent);
		background: color-mix(in srgb, var(--bad) 5%, var(--bg-elev));
	}
	.who {
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		border-radius: 50%;
		background: var(--accent-faint-strong);
		color: var(--accent);
	}
	.snoop {
		background: color-mix(in srgb, var(--bad) 18%, transparent);
		color: var(--bad);
	}
	b {
		font-size: 0.88rem;
	}
	small {
		font-size: 0.76rem;
		color: var(--fg-dim);
	}
	.exit {
		margin-top: 4px;
		font-size: 0.76rem;
		color: var(--good);
	}
	.exit strong {
		display: block;
		font-family: var(--mono);
		font-size: 1.3rem;
		letter-spacing: 0.2em;
	}
	ul {
		list-style: none;
		align-self: stretch;
		margin: 8px 0 0;
		padding: 8px 10px;
		border-radius: 6px;
		background: var(--bg);
		font-family: var(--mono);
		font-size: 0.72rem;
		text-align: left;
		color: var(--fg-muted);
	}
	li + li {
		margin-top: 4px;
	}
	li::before {
		content: '› ';
		color: var(--fg-dim);
	}
	li.bad {
		color: var(--bad);
		font-weight: 700;
	}
	li.empty {
		color: var(--fg-dim);
	}
	.ask {
		display: flex;
		flex-direction: column;
		gap: 3px;
		margin: 16px 0 8px;
		font-size: 0.95rem;
		font-weight: 600;
	}
	.ask span {
		font-family: var(--mono);
		font-size: 0.62rem;
		font-weight: 400;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	@container player (max-width: 620px) {
		.hall {
			grid-template-columns: 1fr;
		}
	}
</style>
