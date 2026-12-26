<script lang="ts">
	// Ask Before You Tap, the K-2 game. A pretend tablet runs a made-up garden
	// game; each round something pops up the way it does in real kids' apps.
	// One choice, two big picture buttons: keep playing, or ask a grown-up.
	// Built to the game bible's K-2 rules: every screen is read aloud, asking is
	// always a right answer, levels follow the shared Ladder rule, and a miss
	// brings a hint. Half the rounds are ordinary game moments, so the child
	// learns to judge, not to fear every screen. Nothing the child does is
	// saved. The play is the Library host's; the pop-ups and words are
	// tap.yaml.
	import { untrack } from 'svelte';
	import { Ladder, type Attempt } from '../../games/ladder.svelte.js';
	import Session from '../../Session.svelte';
	import { playOf } from '../../session/play.js';
	import Tablet from './Tablet.svelte';
	import { TAP } from './tap.gen.js';

	let { level: startAt, onanswer }: { level?: number; onanswer?: (a: Attempt) => void } = $props();
	// Read once: a new starting level remounts the game.
	const ladder = untrack(() => new Ladder('tap', { start: startAt, onanswer }));
</script>

<Session
	{ladder}
	play={playOf(TAP.plays)}
	inspect={{
		items: TAP.popups,
		why: (p, c) => (c === 'ask' && p.answer === 'keep' ? `Asking is always OK. ${p.why}` : p.why),
		read: (p, hint) => `${p.look === 'chat' ? `A message from ${p.from}. ` : ''}${p.text}${hint ? ` Hint: ${p.hint}` : ''}`
	}}
>
	{#snippet surface({ item, call, decide })}
		<Tablet popup={item} stars={ladder.score} answered={call !== null} onkeep={() => decide('keep')} />
	{/snippet}
	{#snippet waiting()}
		<Tablet />
	{/snippet}
</Session>
