<script lang="ts">
	// Grades 3–5: Maya's notes, cracked on the wheel beside them, then a note of
	// the student's own, built from word tiles, coded, and passed to a friend.
	import { Button, Icon } from 'showcase';
	import Choices from './Choices.svelte';
	import Code from './Code.svelte';
	import Paper from './Paper.svelte';
	import { shift } from '../cipher.js';
	import {
		YOUNG_FRIEND,
		YOUNG_MAX_WORDS,
		YOUNG_NOTES,
		YOUNG_WORDS,
		type FriendPick
	} from '../cipher-young.js';

	let {
		lock,
		dial,
		solved,
		words = $bindable(),
		sent = $bindable(),
		friendWrong,
		onpick
	}: {
		lock: number;
		dial: number;
		solved: boolean[];
		words: string[];
		sent: boolean;
		friendWrong: FriendPick | null;
		onpick: (o: FriendPick) => void;
	} = $props();

	const note = $derived(words.join(' '));
</script>

{#if lock < YOUNG_NOTES.length}
	<Paper label="A note from Maya">
		<Code
			text={shift(shift(YOUNG_NOTES[lock].plain, YOUNG_NOTES[lock].key), -dial)}
			look={solved[lock] ? 'solved' : undefined}
		/>
	</Paper>
{:else}
	<Paper label="Your note">
		<Code text={note || 'Tap words below'} look="draft" />
		<small class="label">In code</small>
		<Code text={note ? shift(note, dial) : '…'} look="coded" />
	</Paper>
	{#if !sent}
		<div class="tiles" role="group" aria-label="Words">
			{#each YOUNG_WORDS as w (w)}
				{@const used = words.includes(w)}
				<button
					class="tile"
					class:used
					type="button"
					disabled={!used && words.length >= YOUNG_MAX_WORDS}
					onclick={() => (words = used ? words.filter((x) => x !== w) : [...words, w])}>{w}</button
				>
			{/each}
		</div>
		<div>
			<Button variant="primary" size="lg" disabled={!words.length || dial === 0} onclick={() => (sent = true)}
				><Icon name="send" size={15} />Pass it to your friend</Button
			>
		</div>
	{:else if solved[3]}
		<div class="friend">
			<span class="who"><Icon name="user" size={18} /></span>
			<span><small>Your friend turns back {dial}</small><b>{note}</b></span>
		</div>
	{:else if !friendWrong}
		<Choices items={YOUNG_FRIEND.options} big onpick={(i) => onpick(YOUNG_FRIEND.options[i])} />
	{/if}
{/if}

<style>
	.label {
		display: block;
		margin-top: 12px;
		font-family: var(--mono);
		font-size: 0.62rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.tiles {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.tile {
		min-height: 44px;
		padding: 8px 16px;
		border-radius: var(--radius-control);
		border: 1px solid var(--border-strong);
		background: var(--glass);
		color: var(--fg);
		font-family: var(--mono);
		font-size: 0.95rem;
		font-weight: 600;
		cursor: pointer;
	}
	.tile:hover:not(:disabled) {
		border-color: var(--border-accent);
	}
	.tile.used {
		border-color: var(--accent);
		background: var(--accent-faint);
		color: var(--accent-bright);
	}
	.tile:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.friend {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 14px 16px;
		border-radius: var(--radius-surface);
		border: 1px solid color-mix(in srgb, var(--good) 50%, transparent);
		background: color-mix(in srgb, var(--good) 10%, transparent);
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
	.friend small {
		display: block;
		font-size: 0.76rem;
		color: var(--fg-dim);
	}
	.friend b {
		font-family: var(--mono);
		font-size: 1.2rem;
		letter-spacing: 0.1em;
		color: var(--good);
	}
</style>
