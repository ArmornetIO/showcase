<script lang="ts">
	// Lock 3: the computer keeps only a hash of its password. The student
	// can't reverse it, so they guess from the clues, hash, and compare.
	import { Button, Icon, Input } from 'showcase';
	import type { CipherSetup } from '../cipher.js';

	let {
		setup,
		stored,
		tries,
		pass,
		solved,
		guess = $bindable(),
		reversed = $bindable(),
		onguess
	}: {
		setup: CipherSetup;
		/** The stored hash, once worked out. */
		stored: string;
		tries: { text: string; hash: string }[];
		/** The password, to say when a guess is off by its capital only. */
		pass: string;
		solved: boolean;
		guess: string;
		reversed: boolean;
		onguess: (text: string) => void;
	} = $props();

	const short = (h: string) => `${h.slice(0, 28)}…`;
</script>

<div class="pc">
	<div class="screen">
		<small class="label">Lab computer · stored password</small>
		<code class="hash">{stored ? short(stored) : 'Working it out…'}</code>
		<small>A SHA-256 hash. The password itself isn’t stored anywhere.</small>
		{#if reversed}
			<p class="no-way">
				There’s no reverse. A hash runs one way only, so even someone who steals it can’t read the
				password back out of it.
			</p>
		{:else}
			<Button size="sm" onclick={() => (reversed = true)}><Icon name="rotate-ccw" size={13} />Reverse the hash</Button>
		{/if}
	</div>
	<div class="clues">
		<div class="taped">
			<small class="label">Taped to the monitor</small>
			{setup.petNote}
		</div>
		<div class="pets">
			<small class="label">Class pets</small>
			{#each setup.pets as p (p.name)}
				<button
					class="chip"
					type="button"
					disabled={solved}
					onclick={() => onguess(setup.petsAsWritten ? p.name : p.name.toLowerCase())}
					>{p.name} <span>the {p.what}</span></button
				>
			{/each}
		</div>
	</div>
</div>
<form
	class="guess"
	onsubmit={(e) => {
		e.preventDefault();
		onguess(guess);
	}}
>
	<Input
		bind:value={guess}
		placeholder="Type a guess to hash"
		label="Password guess"
		maxlength={30}
		autocomplete="off"
		spellcheck={false}
		disabled={solved}
	/>
	<Button type="submit" variant="primary" disabled={solved || !guess.trim()}>Hash it</Button>
</form>
{#if tries.length}
	<ul class="tries">
		{#each tries as t (t.text)}
			{@const match = t.hash === stored}
			<li class:match>
				<b>{t.text}</b>
				<code>{short(t.hash)}</code>
				<span class="m"><Icon name={match ? 'check' : 'x'} size={13} />{match ? 'Match' : 'No match'}</span>
				{#if !match && t.text.toLowerCase() === pass}
					<small>One capital letter, and the whole hash changes.</small>
				{/if}
			</li>
		{/each}
	</ul>
{/if}

<style>
	.pc {
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
		gap: 12px;
	}
	.label {
		display: block;
		font-family: var(--mono);
		font-size: 0.62rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.screen {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		padding: 14px 16px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-strong);
		background: color-mix(in srgb, var(--bg) 70%, black);
	}
	.screen > small:not(.label) {
		font-size: 0.76rem;
		color: var(--fg-dim);
	}
	.hash {
		font-family: var(--mono);
		font-size: 0.86rem;
		color: var(--accent-bright);
		word-break: break-all;
	}
	.no-way {
		margin: 0;
		padding: 8px 10px;
		border-radius: var(--radius-control);
		background: var(--accent-faint);
		font-size: 0.8rem;
		line-height: 1.45;
		color: var(--fg-muted);
	}
	.clues {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.taped {
		padding: 10px 12px;
		border-radius: 4px;
		background: color-mix(in srgb, var(--palette-amber) 16%, var(--surface-raised));
		font-size: 0.86rem;
		transform: rotate(-0.6deg);
	}
	.pets {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.pets .label {
		width: 100%;
	}
	.chip {
		padding: 5px 11px;
		border-radius: 999px;
		border: 1px solid var(--border-strong);
		background: transparent;
		color: var(--fg);
		font: inherit;
		font-size: 0.8rem;
		cursor: pointer;
	}
	.chip span {
		color: var(--fg-dim);
	}
	.chip:hover:not(:disabled) {
		border-color: var(--border-accent);
	}
	.chip:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.guess {
		display: flex;
		align-items: stretch;
		gap: 8px;
		margin-top: 12px;
	}
	.tries {
		list-style: none;
		margin: 12px 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.tries li {
		display: grid;
		grid-template-columns: 6rem minmax(0, 1fr) auto;
		align-items: center;
		gap: 4px 12px;
		padding: 7px 10px;
		border-radius: var(--radius-control);
		background: var(--glass);
		font-size: 0.82rem;
	}
	.tries code {
		font-family: var(--mono);
		font-size: 0.76rem;
		color: var(--fg-muted);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.m {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: 0.76rem;
		color: var(--bad);
	}
	.tries li.match {
		background: color-mix(in srgb, var(--good) 12%, transparent);
	}
	.tries li.match .m {
		color: var(--good);
	}
	.tries small {
		grid-column: 1 / -1;
		font-size: 0.74rem;
		color: var(--palette-amber);
	}
	@container player (max-width: 620px) {
		.pc {
			grid-template-columns: 1fr;
		}
		.tries li {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.tries code {
			grid-column: 1 / -1;
			grid-row: 2;
		}
	}
</style>
