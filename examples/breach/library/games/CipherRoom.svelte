<script lang="ts">
	// Cipher Room (grades 9–10): an escape room of four locks, each a step in
	// how codes got better. A shift cipher falls to trying every key; a keyword
	// cipher holds while its keyword is secret; a hash can't be undone at all;
	// and a public key opens a lock without a secret ever crossing the hall.
	// Every lock has two hints and then "Show me", so no class stalls on one.
	// Grades 3–5 play only the first lock, on a cipher wheel, then write a code
	// of their own; grades 6–8 get the whole room with a smaller first shift.
	//
	// Levels change how much the room gives away (cipher.ts), never the locks or
	// the story. The room is one escape, so its level is fixed once it starts;
	// the Ladder records each lock as it is left (a miss if "Show me" opened it)
	// and each pick across the hall, and the level it reaches sets the next
	// escape, said in the debrief. Grades 3–5 play their own first lock and stay
	// on one level. Two hints then "Show me" stays the room's own hint rule.
	import { untrack } from 'svelte';
	import type { IconName } from 'showcase';
	import type { Band } from '../rules.js';
	import GameFrame from './GameFrame.svelte';
	import { Ladder, type Attempt } from './ladder.svelte.js';
	import Debrief from './Debrief.svelte';
	import HallLock from './cipher/HallLock.svelte';
	import HashLock from './cipher/HashLock.svelte';
	import HintSteps from './cipher/HintSteps.svelte';
	import KeywordLock from './cipher/KeywordLock.svelte';
	import LockRecap from './cipher/LockRecap.svelte';
	import LockTrack from './cipher/LockTrack.svelte';
	import ShiftLock from './cipher/ShiftLock.svelte';
	import Wheel from './cipher/Wheel.svelte';
	import YoungNotes from './cipher/YoungNotes.svelte';
	import {
		cells,
		keyword,
		LEVEL_NAME,
		setupFor,
		sha256,
		shift,
		HALL,
		type CipherLevel,
		type Pass
	} from './cipher.js';
	import {
		YOUNG_FRIEND,
		YOUNG_HINTS,
		YOUNG_NOTES,
		YOUNG_SAMPLE,
		YOUNG_STAGES,
		YOUNG_VERDICTS,
		YOUNG_WRITE_PROMPT,
		type FriendPick
	} from './cipher-young.js';

	let {
		band,
		level: startAt,
		onanswer
	}: { band?: Band; level?: number; onanswer?: (a: Attempt) => void } = $props();
	// The Library remounts the game when the band changes, so read it once.
	const level = untrack(() => band);
	const young = level === '3-5';
	// Level 2 is the original room, so a game opened with no level plays as before.
	const ladder = untrack(
		() => new Ladder('cipher', { edition: young ? '3-5' : 'main', start: startAt ?? 2, onanswer })
	);
	let setup = $state.raw(setupFor(young ? 2 : (ladder.level as CipherLevel)));
	// One level up or down at most, so a perfect easy room leads to the normal one.
	const nextLevel = $derived(
		Math.max(setup.level - 1, Math.min(setup.level + 1, ladder.level)) as CipherLevel
	);
	const answer = (item: string, right: boolean, hinted: boolean) =>
		ladder.answer(item, right, hinted, young ? ladder.level : setup.level);

	const LOCKS: { name: string; icon: IconName; lesson: string }[] = [
		{
			name: 'Shift cipher',
			icon: 'rotate-ccw',
			lesson: 'Only 25 keys, so a computer tries them all.'
		},
		{ name: 'Keyword cipher', icon: 'key', lesson: 'The method is public. The key is the secret.' },
		{ name: 'Hash', icon: 'fingerprint', lesson: 'One way only. Guesses get hashed and compared.' },
		{
			name: 'Public key',
			icon: 'lock',
			lesson: 'Anyone can lock with it. Only the private key opens.'
		}
	];

	const PROMPT = [
		'A note is taped to the lab door. Turn the dial until it reads as words.',
		'This card uses a keyword: each letter moves by a different amount. Find the keyword somewhere in the room.',
		'The lab computer doesn’t store its password, only a hash of it. Get in anyway.',
		'Sam, across the hall, has the exit code. Get it without Riley ever being able to read it.'
	];

	const HINTS = $derived([
		[
			'Every letter moved the same number of places along the alphabet. Turn the dial until words appear.',
			'Short words give it away: a three-letter word is often THE.'
		],
		setup.keyHints,
		setup.hashHints,
		[
			'Riley copies whatever crosses the hall, so never send anything that opens a lock.',
			'Send something that can only close a lock, and keep what opens it.'
		]
	]);
	const hints = $derived(young ? YOUNG_HINTS : HINTS);
	const stages = young ? YOUNG_STAGES : LOCKS;

	let lock = $state(0);
	let solved = $state([false, false, false, false]);
	let hintsSeen = $state([0, 0, 0, 0]);
	let done = $state(false);
	const hintsUsed = $derived(hintsSeen.reduce((a, b) => a + b, 0));
	const solvedCount = $derived(solved.filter(Boolean).length);

	// An escape room runs against a clock.
	let started = $state(Date.now());
	let now = $state(Date.now());
	$effect(() => {
		if (done) return;
		const t = setInterval(() => (now = Date.now()), 1000);
		return () => clearInterval(t);
	});
	function clock(ms: number) {
		const s = Math.max(0, Math.floor(ms / 1000));
		return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
	}

	// Lock 1: a shift cipher.
	const PLAIN1 = 'LOOK UNDER THE MICROSCOPE';
	// A first lock of 3 lets grades 6–8 find it in a few clicks.
	const KEY1 = level === '6-8' ? 3 : 7;
	const CIPHER1 = shift(PLAIN1, KEY1);
	let dial = $state(0);
	// The wheel's turns, uncapped, so it never spins the long way round from Z to A.
	let spin = $state(0);
	function turn(n: number) {
		if (solved[lock] || (young && sent)) return;
		const next = (n + 26) % 26;
		spin += ((next - dial + 39) % 26) - 13;
		dial = next;
		if (young) {
			if (lock < YOUNG_NOTES.length && dial === YOUNG_NOTES[lock].key) solved[lock] = true;
		} else if (dial === KEY1) solved[0] = true;
	}

	// Grades 3–5: a note of their own, built from word tiles.
	let words = $state<string[]>([]);
	let sent = $state(false);
	let friendWrong = $state<FriendPick | null>(null);
	function pick(o: FriendPick) {
		answer('friend', o.ok, hintsSeen[3] > 0);
		if (o.ok) solved[3] = true;
		else friendWrong = o;
	}

	// Lock 2: a keyword cipher.
	const PLAIN2 = 'THE LAB COMPUTER ONLY STORES A HASH';
	const KEY2 = $derived(setup.keyword);
	const CIPHER2 = $derived(keyword(PLAIN2, KEY2, 1));
	const ROOM = $derived(setup.room);
	let looked = $state<string[]>([]);
	let key2 = $state('');
	const grid2 = $derived(cells(CIPHER2, key2));
	function type2(v: string) {
		if (solved[1]) return;
		key2 = v;
		if (v.toUpperCase().replace(/[^A-Z]/g, '') === KEY2) solved[1] = true;
	}

	// Lock 3: a hash.
	const PASS3 = 'nova';
	const PETS = $derived(setup.pets);
	let stored = $state('');
	sha256(PASS3).then((h) => (stored = h));
	let guess3 = $state('');
	let tries = $state<{ text: string; hash: string }[]>([]);
	let reversed = $state(false);
	async function hashGuess(text: string) {
		const t = text.trim();
		if (!t || solved[2]) return;
		const hash = await sha256(t);
		tries = [{ text: t, hash }, ...tries.filter((x) => x.text !== t)];
		guess3 = '';
		if (hash === stored) solved[2] = true;
	}

	// Lock 4: a public key, as a padlock passed across a watched hall.
	let step4 = $state(0);
	let notebook = $state<string[]>([]);
	let leaked = $state<Pass | null>(null);
	function pass(o: Pass) {
		answer(`hall-${step4 + 1}`, o.ok, hintsSeen[3] > 0);
		if (o.riley) notebook = [...notebook, o.riley];
		if (!o.ok) {
			leaked = o;
			return;
		}
		if (step4 + 1 >= HALL.length) solved[3] = true;
		else step4 += 1;
	}
	function retry() {
		if (leaked?.riley) notebook = notebook.slice(0, -1);
		leaked = null;
	}

	function hint(i: number) {
		hintsSeen[i] += 1;
		if (hintsSeen[i] <= hints[i].length) return;
		// "Show me": solve it, so the class sees the answer and moves on.
		if (young) {
			if (i < YOUNG_NOTES.length) turn(YOUNG_NOTES[i].key);
			else {
				if (!words.length) words = [...YOUNG_SAMPLE];
				if (!sent && dial === 0) turn(4);
				sent = true;
				friendWrong = null;
				solved[3] = true;
			}
			return;
		}
		if (i === 0) turn(KEY1);
		if (i === 1) type2(KEY2);
		if (i === 2) hashGuess(PASS3);
		if (i === 3) {
			notebook = ['An open padlock', 'A box locked with your padlock'];
			leaked = null;
			step4 = HALL.length - 1;
			solved[3] = true;
		}
	}

	function leaveLock() {
		const i = lock;
		answer(`lock-${i + 1}`, hintsSeen[i] <= hints[i].length, hintsSeen[i] > 0);
	}

	const VERDICTS = [
		{
			title: 'Unlocked: a shift cipher.',
			text: `Every letter moved ${KEY1} places. There are only 25 possible shifts, so a computer tries them all in an instant. Keeping the method secret was its only protection, and that isn’t enough.`
		},
		{
			title: 'Unlocked: a keyword cipher.',
			text: 'Anyone can know how a keyword cipher works. Without the keyword, the card stays scrambled. Modern encryption follows the same rule: the method is public, and only the key is secret.'
		},
		{
			title: 'Unlocked: a hash.',
			text: 'You never undid the hash. You guessed, hashed and compared, the way attackers test a stolen password list. That only works on guessable passwords: a long passphrase leaves too many guesses to try.',
			note: 'Hash “Nova” with a capital N and you get a completely different hash.'
		},
		{
			title: 'Unlocked: public-key encryption.',
			text: 'The open padlock is your public key: anyone can have it, and it only locks. The key you kept is your private key. Your browser and your messaging apps trade secrets with strangers this way, without ever sending one.'
		}
	];

	const verdict = $derived.by(() => {
		if (done) return null;
		if (young) {
			if (lock === 3 && friendWrong)
				return {
					ok: false,
					title: 'Not quite.',
					text: friendWrong.why,
					next: 'Try again',
					onnext: () => (friendWrong = null)
				};
			if (!solved[lock]) return null;
			const last = lock === stages.length - 1;
			return {
				ok: true,
				...YOUNG_VERDICTS[lock],
				next: last ? 'See how you did' : lock === 2 ? 'Write your own' : 'Next note',
				onnext: () => {
					leaveLock();
					if (last) done = true;
					else {
						lock += 1;
						dial = spin = 0;
					}
				}
			};
		}
		if (lock === 3 && leaked)
			return {
				ok: false,
				title: `Riley has ${leaked.takes}.`,
				text: leaked.why,
				next: 'Try again',
				onnext: retry
			};
		if (!solved[lock]) return null;
		const v = VERDICTS[lock];
		return {
			ok: true,
			title: v.title,
			text: v.text,
			notes: v.note ? [{ icon: 'info' as IconName, text: v.note }] : undefined,
			next: lock === LOCKS.length - 1 ? 'Escape the lab' : 'Next lock',
			onnext: () => {
				leaveLock();
				if (lock === LOCKS.length - 1) done = true;
				else lock += 1;
			}
		};
	});

	function restart() {
		lock = 0;
		solved = [false, false, false, false];
		hintsSeen = [0, 0, 0, 0];
		done = false;
		started = now = Date.now();
		dial = spin = 0;
		words = [];
		sent = false;
		friendWrong = null;
		key2 = '';
		looked = [];
		guess3 = '';
		tries = [];
		reversed = false;
		step4 = 0;
		notebook = [];
		leaked = null;
		// The next escape starts at the level this one reached.
		const next = nextLevel;
		ladder.reset(next);
		if (!young) setup = setupFor(next);
	}
</script>

{#snippet help(i: number)}
	{#if !solved[i] && !(i === 3 && (leaked || friendWrong))}
		<HintSteps hints={hints[i]} seen={hintsSeen[i]} onhint={() => hint(i)} />
	{/if}
{/snippet}

<GameFrame
	title="Cipher Room"
	kicker={young
		? 'First lock · Grades 3–5'
		: `${level === '6-8' ? 'Escape room · Grades 6–8' : 'Escape room · Codes and keys'} · Level ${setup.level}: ${setup.name}`}
	prompt={done || verdict
		? undefined
		: young
			? lock < YOUNG_NOTES.length
				? `Note ${lock + 1} of ${YOUNG_NOTES.length}: ${YOUNG_NOTES[lock].prompt}`
				: sent
					? YOUNG_FRIEND.ask
					: YOUNG_WRITE_PROMPT
			: `Lock ${lock + 1} of ${LOCKS.length}: ${PROMPT[lock]}`}
	stats={young
		? [
				{ label: 'Codes', value: `${solvedCount}/${stages.length}` },
				{ label: 'Hints', value: `${hintsUsed}` }
			]
		: [
				{ label: 'Locks', value: `${solvedCount}/${LOCKS.length}` },
				{ label: 'Time', value: clock(now - started) },
				{ label: 'Hints', value: `${hintsUsed}` }
			]}
	progress={solvedCount / stages.length}
	onrestart={restart}
	{verdict}
>
	{#if done && young}
		<Debrief
			headline={hintsUsed === 0 ? 'You cracked every code on your own.' : 'You cracked every code.'}
			score="{YOUNG_NOTES.length} of {YOUNG_NOTES.length} notes · your own code sent · {hintsUsed} {hintsUsed === 1
				? 'hint'
				: 'hints'}"
			realLife="Messages online are protected by codes like these, only much stronger. A computer turns the wheel for you, faster than you can blink."
			action="Look for the lock in your browser, next to the web address. It means the page is using a secret code to protect what you send."
			onreplay={restart}
		>
			<LockRecap {stages} />
		</Debrief>
	{:else if young}
		<LockTrack {stages} now={lock} {solved} label="Codes" />
		<div class="young">
			<Wheel {dial} {spin} disabled={solved[lock] || sent} onturn={turn} />
			<div class="side">
				<YoungNotes {lock} {dial} {solved} bind:words bind:sent {friendWrong} onpick={pick} />
				{@render help(lock)}
			</div>
		</div>
	{:else if done}
		<Debrief
			headline={hintsUsed === 0 ? 'Escaped without a hint.' : 'Escaped.'}
			score="{LOCKS.length} of {LOCKS.length} locks · {clock(now - started)} · {hintsUsed} {hintsUsed === 1
				? 'hint'
				: 'hints'} · Next escape: level {nextLevel}, {LEVEL_NAME[nextLevel].toLowerCase()}"
			realLife="Encryption is everywhere: the lock in your browser’s address bar, your messaging apps, the storage on your phone. It works because the methods are public and tested by everyone, and only the keys stay secret."
			action="If your phone has no passcode, set one. On most phones the passcode is what switches on the encryption that protects everything stored on it."
			onreplay={restart}
		>
			<LockRecap stages={LOCKS} />
		</Debrief>
	{:else}
		<LockTrack stages={LOCKS} now={lock} {solved} label="Locks" />
		{#if lock === 0}
			<ShiftLock cipher={CIPHER1} plain={PLAIN1} {dial} {setup} solved={solved[0]} onturn={turn} />
		{:else if lock === 1}
			<KeywordLock {setup} grid={grid2} value={key2} solved={solved[1]} bind:looked ontype={type2} />
		{:else if lock === 2}
			<HashLock
				{setup}
				{stored}
				{tries}
				pass={PASS3}
				solved={solved[2]}
				bind:guess={guess3}
				bind:reversed
				onguess={hashGuess}
			/>
		{:else}
			<HallLock step={step4} {notebook} {leaked} solved={solved[3]} onpass={pass} />
		{/if}
		{@render help(lock)}
	{/if}
</GameFrame>

<style>
	.young {
		display: grid;
		grid-template-columns: minmax(0, 300px) minmax(0, 1fr);
		gap: 20px;
		align-items: start;
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	@container player (max-width: 620px) {
		.young {
			grid-template-columns: 1fr;
		}
	}
</style>
