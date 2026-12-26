<script lang="ts">
	// Phish or Legit: emails and texts from a student's week. Flag what looks
	// off, then call it. The play is the Library host's; the words, rounds
	// and editions are phish.yaml's plays. What stays here is what can't be
	// data: the steering that sends a student who misses a fake text more
	// texts, and the half a unit plays.
	//
	// K-2 gets the picture edition, read aloud, where asking a grown-up is
	// always right; 3-5 gets simpler messages, the sender set first and fake
	// game sign-ins from round 4; 6-8 opens on a real message.
	import { untrack } from 'svelte';
	import { Icon } from 'showcase';
	import { Ladder, type Attempt } from '../../games/ladder.svelte.js';
	import Session from '../../Session.svelte';
	import { playOf, stageOf } from '../../session/play.js';
	import Mail from '../../../minigames/surfaces/Mail.svelte';
	import TextThread from '../../../minigames/surfaces/TextThread.svelte';
	import { PHISH, type Message } from './phish.gen.js';
	import type { Band } from '../../rules.js';

	let {
		band,
		level: startAt,
		onanswer,
		topic
	}: {
		band?: Band;
		level?: number;
		onanswer?: (a: Attempt) => void;
		/** A unit that teaches one half of the 3-5 game plays only that half. */
		topic?: string;
	} = $props();

	// The Library remounts the game when the band changes, so it's read once.
	const startBand = untrack(() => band);
	const half = untrack(() => (topic === 'sender' || topic === 'game' ? topic : undefined));
	const pictures = startBand === 'K-2';
	const edition = pictures ? 'K-2' : startBand === '3-5' || startBand === '6-8' ? startBand : 'main';
	const ladder = untrack(() => new Ladder('phish', { edition, start: startAt, onanswer }));
	const play = playOf(PHISH.plays, edition);
	const topics = stageOf(play, 'inspect').topics;
	const topicAt = (r: number) => half ?? topics?.[r] ?? '';
</script>

<Session
	{ladder}
	{play}
	inspect={{
		items: edition === '6-8' ? PHISH.editions.main : PHISH.editions[edition as 'main' | '3-5' | 'K-2'],
		parts: PHISH.parts,
		// A miss on a text or an email steers the next picks toward that channel.
		steer: pictures ? undefined : (m: Message) => m.channel,
		topicAt: half ? topicAt : undefined,
		kicker:
			edition === '3-5'
				? (r) => (topicAt(r) === 'sender' ? 'Level 1 · Grades 3–5' : 'Fake game sign-ins · Grades 3–5')
				: undefined,
		read: (m, hint) =>
			`${m.known ? `A picture from ${m.fromName}.` : 'A picture from someone you don’t know.'} ${m.pic?.alt ?? ''}. It says: ${m.body.map((b) => b.text).join(' ')}${hint ? ` Hint: ${m.hint}` : ''}`
	}}
>
	{#snippet surface({ item, spot, toggle })}
		{#if item.channel === 'email'}
			<Mail {item} {spot} {toggle} />
		{:else}
			<TextThread {item} {spot} {toggle} big={pictures} />
		{/if}
	{/snippet}
	{#snippet waiting()}
		<div class="waiting"><Icon name="message-square" size={22} />No messages yet</div>
	{/snippet}
</Session>

<style>
	.waiting {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		max-width: 340px;
		margin: 0 auto;
		padding: 48px 0;
		border-radius: 28px;
		border: 1px solid var(--border-strong);
		background: var(--surface-raised);
		color: var(--fg-dim);
		font-size: 0.9rem;
	}
</style>
