<script lang="ts">
	// "Something feels off": a short case. Examine the clues, work out what
	// happened, then say who to tell. Reporting is part of solving it, which is
	// the gap the research found (no gains on incident reporting). Two cases
	// alternate on replay. The play is the Library host's; the cases are
	// feelsoff.yaml, every level already built.
	//
	// Younger grade bands play the same game with a setting (k12.ts): K-2 gets
	// picture stories, read aloud (PictureStories); 3-5 gets level 1, shorter
	// cases that end on being an upstander; 6-8 opens on the gentler case.
	import { untrack } from 'svelte';
	import { Ladder, type Attempt } from '../../games/ladder.svelte.js';
	import Session from '../../Session.svelte';
	import { playOf } from '../../session/play.js';
	import type { CaseRules } from '../../session/case.svelte.js';
	import PictureStories from './PictureStories.svelte';
	import { FEELS_OFF } from './feelsoff.gen.js';
	import type { Band } from '../../rules.js';

	let {
		band,
		level: startAt,
		onanswer
	}: { band?: Band; level?: number; onanswer?: (a: Attempt) => void } = $props();

	// The Library remounts the game when the band changes, so it's read once.
	const startBand = untrack(() => band);
	const pictures = startBand === 'K-2';
	const level1 = startBand === '3-5';
	// The 3-5 cases are one level, so their Ladder never moves and just records
	// each answer. The main edition starts on level 2, the original cases, so a
	// game opened with no level plays as before.
	const leveled = !pictures && !level1;
	const ladder = untrack(
		() =>
			new Ladder('mystery', {
				edition: pictures ? 'K-2' : level1 ? '3-5' : startBand === '6-8' ? '6-8' : 'main',
				start: leveled ? (startAt ?? 2) : startAt,
				onanswer
			})
	);
	const name = (lv: number) => FEELS_OFF.levelNames[lv];

	const play = playOf(FEELS_OFF.plays);
	const cases: CaseRules = {
		leveled,
		casesAt: (lv) => (level1 ? FEELS_OFF['3-5'] : FEELS_OFF.levels[lv]),
		kicker: (lv) =>
			level1
				? 'Level 1 · Grades 3–5'
				: `${play.stages[0].kicker}${startBand === '6-8' ? ' · Grades 6–8' : ''} · Level ${lv}: ${name(lv)}`,
		next: (lv) => `Next case: level ${lv}, ${name(lv).toLowerCase()}`,
		// 6-8 opens on the shared Chromebook: one habit, no phishing to untangle.
		first: startBand === '6-8' ? 1 : 0,
		item: (which, q) => `${level1 ? 'young-' : ''}case-${which + 1}-${q.id}`,
		big: level1
	};
</script>

{#if pictures}
	<PictureStories {ladder} kicker="Picture stories · Grades K–2" />
{:else}
	<Session {ladder} {play} {cases} />
{/if}
