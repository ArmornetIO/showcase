<script lang="ts">
	// Lock 1: a note in a shift cipher, and a dial that shifts it back. The
	// easier rooms add a worked first letter and a strip of both alphabets.
	import { Icon } from 'showcase';
	import Code from './Code.svelte';
	import Paper from './Paper.svelte';
	import Step from './Step.svelte';
	import { shift, type CipherSetup } from '../cipher.js';

	let {
		cipher,
		plain,
		dial,
		setup,
		solved,
		onturn
	}: {
		cipher: string;
		plain: string;
		dial: number;
		setup: CipherSetup;
		solved: boolean;
		onturn: (to: number) => void;
	} = $props();

	const ABC = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
</script>

<Paper label="Taped to the lab door">
	<Code text={shift(cipher, -dial)} look={solved ? 'solved' : undefined} />
	{#if setup.firstLetter}
		<p class="worked">
			<Icon name="info" size={13} />Worked example: the first letter, <b>{cipher[0]}</b>, stands for
			<b>{plain[0]}</b>. Turn the dial until {cipher[0]} reads as {plain[0]}, and the rest of the note
			follows.
		</p>
	{/if}
</Paper>
<div class="dial" class:big={setup.bigDial}>
	<Step size={setup.bigDial ? 'lg' : 'md'} label="Turn back one" disabled={solved} onclick={() => onturn(dial - 1)} />
	<input
		type="range"
		min="0"
		max="25"
		value={dial}
		aria-label="Shift each letter back"
		disabled={solved}
		oninput={(e) => onturn(+e.currentTarget.value)}
	/>
	<Step
		size={setup.bigDial ? 'lg' : 'md'}
		forward
		label="Turn forward one"
		disabled={solved}
		onclick={() => onturn(dial + 1)}
	/>
	<span class="n">Shift <b>{dial}</b></span>
</div>
{#if setup.strip}
	<div class="strip" class:big={setup.bigDial} aria-hidden="true">
		<span class="label">Code</span>
		{#each ABC as c (c)}<span class="ch" class:first={setup.firstLetter && c === cipher[0]}>{c}</span>{/each}
		<span class="label">Reads as</span>
		{#each ABC as c (c)}<span class="ch plain" class:first={setup.firstLetter && c === cipher[0]}
				>{shift(c, -dial)}</span
			>{/each}
	</div>
{/if}

<style>
	.worked {
		display: flex;
		align-items: flex-start;
		gap: 7px;
		margin: 12px 0 0;
		font-size: 0.84rem;
		line-height: 1.45;
		color: var(--fg-muted);
	}
	.worked :global(svg) {
		flex-shrink: 0;
		margin-top: 3px;
		color: var(--accent);
	}
	.worked b {
		font-family: var(--mono);
		color: var(--fg);
	}
	.dial {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 16px 0 12px;
	}
	input {
		flex: 1;
		accent-color: var(--accent);
	}
	.n {
		min-width: 5.5rem;
		font-family: var(--mono);
		font-size: 0.8rem;
		color: var(--fg-muted);
	}
	.n b {
		color: var(--accent);
		font-size: 1rem;
	}
	.dial.big .n {
		font-size: 0.95rem;
	}
	.strip {
		display: grid;
		grid-template-columns: auto repeat(26, minmax(0, 1fr));
		gap: 2px;
		overflow-x: auto;
		font-family: var(--mono);
		font-size: 0.72rem;
		text-align: center;
	}
	.strip.big {
		gap: 3px;
		font-size: 0.95rem;
	}
	.label {
		padding-right: 8px;
		text-align: left;
		font-size: 0.6rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--fg-dim);
		white-space: nowrap;
	}
	.ch {
		padding: 3px 0;
		border-radius: 4px;
		background: var(--glass);
		color: var(--fg-muted);
	}
	.strip.big .ch {
		padding: 6px 0;
	}
	.ch.plain {
		background: var(--accent-faint);
		color: var(--accent-bright);
	}
	.ch.first {
		outline: 1px solid var(--accent);
	}
</style>
