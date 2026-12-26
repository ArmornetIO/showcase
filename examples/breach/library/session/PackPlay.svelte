<script lang="ts">
	// A pack played straight from its YAML: the play written for the student's
	// grade band (or the one for every other band), a Ladder on that edition's
	// levels, and the Library host. A pack whose behaviour is all data mounts
	// only this; the rest of the props go to the host as they are.
	import { untrack } from 'svelte';
	import type { Play } from '../../minigames/rounds.gen.js';
	import { Ladder, type Attempt } from '../games/ladder.svelte.js';
	import type { Band, Edition } from '../rules.js';
	import type { DemoId } from '../titles.js';
	import Session from '../Session.svelte';
	import { playOf } from './play.js';

	let {
		game,
		plays,
		band,
		level,
		start,
		onanswer,
		onladder,
		...host
	}: {
		game: DemoId;
		plays: Play[];
		band?: Band;
		level?: number;
		/** The level a play opened with none starts at. */
		start?: number;
		onanswer?: (a: Attempt) => void;
		/** Hands the pack its Ladder, for a debrief that reads it. */
		onladder?: (l: Ladder) => void;
		[key: string]: unknown;
	} = $props();

	// The Library remounts the game when the band or level changes, so they're read once.
	const edition = untrack(() => (plays.some((p) => p.edition === band) ? (band as Edition) : undefined));
	const ladder = untrack(() => new Ladder(game, { edition: edition ?? 'main', start: level ?? start, onanswer }));
	untrack(() => onladder?.(ladder));
	const play = untrack(() => playOf(plays, edition));
</script>

<Session {ladder} {play} {...host} />
