<script lang="ts">
	// Red-flag DMs: a stranger (or a friend's account) slides into the DMs. Tap
	// the messages that are red flags, then choose what to do. Four chats a play.
	// Each chat is its own round, so the main edition's Ladder picks the next
	// one at the level it has reached. The play is the Library host's; the
	// chats and the words are dms.yaml. What stays here is the 3-5 and 6-8
	// deals, each chat's own moves, and the debrief's count of red flags.
	// Younger grade bands play the same phone with their own chats: K-2 is the
	// game chat check (read aloud, write back or ask a grown-up, on the shared
	// Ladder), 3-5 is level 1 with hints, 6-8 mixes in gaming scams. The 3-5 and
	// 6-8 chats have no levels, so their Ladder only records the answers.
	import { untrack } from 'svelte';
	import { Ladder, type Attempt } from '../../games/ladder.svelte.js';
	import Session from '../../Session.svelte';
	import { playOf } from '../../session/play.js';
	import DmThread from '../../../minigames/surfaces/DmThread.svelte';
	import { DMS, type DM } from './dms.gen.js';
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
		/** A unit about one kind of chat plays only that kind: `social` or `gaming`. */
		topic?: string;
	} = $props();

	// The Library remounts the game when the band changes, so it is read once.
	type Mode = 'kids' | 'level1' | 'gaming' | 'default';
	const half = untrack(() => (topic === 'social' || topic === 'gaming' ? topic : undefined));
	// 6-8's social-media unit plays the main chats; its gaming unit, the gaming ones.
	const MODE: Mode = untrack(() =>
		band === 'K-2'
			? 'kids'
			: band === '3-5'
				? 'level1'
				: band === '6-8' && half !== 'social'
					? 'gaming'
					: 'default'
	);
	const EDITION = { kids: 'K-2', level1: '3-5', gaming: '6-8', default: 'main' } as const;
	const ROUNDS = MODE === 'kids' ? 6 : MODE === 'level1' ? 3 : 4;
	// Level 2 is the original main edition, so one opened with no level plays as before.
	const ladder = untrack(
		() => new Ladder('dms', { edition: EDITION[MODE], start: MODE === 'default' ? (startAt ?? 2) : startAt, onanswer })
	);
	const play = playOf(DMS.plays, EDITION[MODE]);
	const ED = DMS.editions;
	const ORIGINAL = ED.main.filter((c) => c.level === 2);
	const of = (t: string) => ED['3-5'].filter((c) => c.topic === t);

	const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);
	function deal(): DM[] {
		// Each 3-5 play has one plain DM scam, one game-chat scam and one message
		// from someone they know, so judging beats suspecting everything.
		if (MODE === 'level1') {
			// A unit about one kind of chat deals two of that kind instead.
			const scams = half
				? shuffle(of(half)).slice(0, 2)
				: [shuffle(of('social'))[0], shuffle(of('gaming'))[0]];
			return shuffle([...scams, shuffle(of('ok'))[0]]);
		}
		// A gentler 6-8 start: a short gaming chat opens, and the longer
		// default chat comes last.
		const [a, b] = shuffle(ED['6-8'].filter((c) => c.topic === 'gaming'));
		const ok = ED['6-8'].filter((c) => c.topic === 'ok');
		return [a, ...shuffle([b, ok[0]]), shuffle(ORIGINAL)[0]];
	}
	let deck: DM[] = [];

	const flagless = (c: DM) => !Object.keys(c.red).length;
	// Speech reads emoji out by name, which a five-year-old hears as noise.
	const plain = (s: string) => s.replace(/\p{Extended_Pictographic}/gu, '').trim();
</script>

<Session
	{ladder}
	{play}
	inspect={MODE === 'kids'
		? {
				items: ED['K-2'],
				why: (c, call) => (call === 'ask' && c.answer === 'write' ? `Asking is always OK. ${c.why}` : c.why),
				read: (c, hint) =>
					`A message from ${c.who}. ${c.messages.map(plain).join(' ')} Write back, or ask a grown-up?${hint ? ` Hint: ${c.hint}` : ''}`
			}
		: {
				items: MODE === 'level1' ? ED['3-5'] : MODE === 'gaming' ? [...ED['6-8'], ...ORIGINAL] : ED.main,
				callsOf: (c) => (c.options ?? []).map((o, i) => ({ id: String(i + 1), label: o.text, why: o.why })),
				pick:
					MODE === 'default'
						? undefined
						: (_used, r) => {
								if (r === 0) deck = deal();
								return deck[r];
							},
				kicker:
					MODE === 'default'
						? (_r, c) => `${play.stages[0].kicker} · Level ${c.level}: ${DMS.levelNames[c.level]}`
						: MODE === 'level1' && half === 'social'
							? () => 'Level 1 · Grades 3–5'
							: undefined
			}}
	debrief={MODE === 'kids'
		? {}
		: {
				line: (t) => {
					return `${ladder.score} of ${ROUNDS} right moves · ${t.found} of ${t.reds} red flags found${
						t.falseFlags ? ` · ${t.falseFlags} false alarm${t.falseFlags === 1 ? '' : 's'}` : ''
					}${MODE === 'default' ? ` · Finished at level ${ladder.level}` : ''}`;
				}
			}}
>
	{#snippet surface({ item, spot, toggle, call })}
		<DmThread
			who={item.who}
			handle={MODE === 'kids' ? 'Garden Pals chat' : (item.handle ?? '').replace(/^@/, '')}
			profile={item.profile}
			messages={item.messages}
			red={item.red}
			{spot}
			{toggle}
			answered={MODE !== 'kids' && call !== null}
			big={MODE === 'kids'}
		/>
	{/snippet}
	{#snippet answered({ item })}
		<p class="task">
			{flagless(item) ? 'Nothing to flag here. Not every message is a scam.' : 'Here’s what gave it away.'}
		</p>
	{/snippet}
	{#snippet waiting()}
		<DmThread
			who="Garden Pals"
			handle="Game chat"
			profile="Messages from other players show up here"
			messages={[]}
			big
		/>
	{/snippet}
</Session>

<style>
	.task {
		margin: 0;
		font-size: 0.95rem;
		line-height: 1.55;
	}
</style>
