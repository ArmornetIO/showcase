<script lang="ts">
	// Extension Inspector: the sequel to Who Gets the Keys, for browser
	// extensions. Stage one is a made-up browser's store, where the student
	// reads a listing and its install dialog and decides to add it, add it with
	// site access on click, or leave it. Stage two is the extensions page,
	// where one extension already installed changed after an update and only
	// its details show how. The play is the Library host's; the listings and
	// words are extension.yaml.
	import { untrack } from 'svelte';
	import { Icon } from 'showcase';
	import { Ladder, type Attempt } from '../../games/ladder.svelte.js';
	import Session from '../../Session.svelte';
	import { playOf, stageOf } from '../../session/play.js';
	import StoreListing from './StoreListing.svelte';
	import Manager from './Manager.svelte';
	import { EXTENSION, type Listing } from './extension.gen.js';

	let { level: startAt, onanswer }: { level?: number; onanswer?: (a: Attempt) => void } = $props();
	// Read once: a new starting level remounts the game.
	const ladder = untrack(() => new Ladder('extension', { start: startAt, onanswer }));
	const play = playOf(EXTENSION.plays);
	const ROUNDS = stageOf(play, 'inspect').rounds;

	let found = $state(false);
	const label = (c: string) => EXTENSION.choices.find((x) => x.id === c)?.label ?? c;
</script>

<Session
	{ladder}
	{play}
	onstart={() => (found = false)}
	inspect={{
		items: EXTENSION.listings,
		pick: (used) => ladder.pick(EXTENSION.listings, used),
		callsOf: (l) => EXTENSION.choices.map((c) => ({ id: c.id, label: c.label, sub: c.sub, why: l.says[c.id] })),
		accepts: (l, c) => (l.ok as string[]).includes(c),
		verdict: (l, c, right) => (right ? `Right. ${label(c)}.` : `Not quite. Best call: “${label(l.answer)}.”`),
		why: (l, c) => l.says[c as Listing['answer']].replace(/^(Right|Not quite)\.\s*/, '')
	}}
	debrief={{
		score: () => {
			const s = ladder.score;
			return s >= 5 && found ? 2 : s >= 4 || found ? 1 : 0;
		},
		line: () =>
			`${ladder.score} of ${ROUNDS} store calls right · ${found ? 'found the changed extension' : 'missed the changed extension'} · finished at level ${ladder.level}`
	}}
>
	{#snippet surface({ item })}
		<StoreListing l={item} />
	{/snippet}
	{#snippet answered({ item })}
		<div class="clues">
			<span class="label">What to look at</span>
			<ul>
				{#each item.clues as c (c.text)}
					<li class:good={c.good}>
						<Icon name={c.good ? 'check' : 'alert-triangle'} size={13} strokeWidth={2.2} />
						<span>{c.text}</span>
					</li>
				{/each}
			</ul>
		</div>
	{/snippet}
	{#snippet screen({ next, restart })}
		<Manager storeRight={ladder.score} rounds={ROUNDS} bind:found onfinish={next} onrestart={restart} />
	{/snippet}
</Session>

<style>
	.label {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	ul {
		list-style: none;
		margin: 8px 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	li {
		display: flex;
		gap: 8px;
		font-size: 0.84rem;
		line-height: 1.4;
		color: var(--fg-muted);
	}
	li :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
		color: var(--bad);
	}
	li.good :global(svg) {
		color: var(--good);
	}
</style>
