<script lang="ts">
	// Passphrase Lab, the first advanced game (grades 9–10). Three stages in the
	// order accounts really fall: guessing (length beats complexity), reuse (a
	// leaked password is tried everywhere) and fake pages (a passkey can't be
	// typed into one). Students arrive thinking the first is the whole story;
	// the next two are why it isn't.
	//
	// Younger bands play the same lab with a setting (passphrase-young.ts):
	// 3-5 builds passphrases from word tiles with no typing, hears the guess
	// time in kid terms and skips reuse (it comes back as a takeaway); 6-8 is
	// this game with a gentler first goal.
	//
	// Levels change each stage's knobs, never the stages (passphrase.ts): level 1
	// compares two passwords and has fewer accounts, level 3 adds a site's odd
	// rules and reuse hidden in a password manager. The lab is one sitting, so
	// its level is fixed once it starts; the Ladder records each call (the guess
	// stage when it is left, every comparison pick, every breach run, every
	// sign-in on the fake page) and the level it reaches sets the next sitting,
	// said in the debrief. Grades 3–5 keep their own single level.
	import IconTile from '../../minigames/parts/IconTile.svelte';
	import { untrack } from 'svelte';
	import { Icon, type IconName } from 'showcase';
	import GameFrame from './GameFrame.svelte';
	import { Ladder, type Attempt } from './ladder.svelte.js';
	import Debrief from './Debrief.svelte';
	import GuessStage from './passphrase/GuessStage.svelte';
	import ReuseStage, { type Outcome } from './passphrase/ReuseStage.svelte';
	import FakeStage, { type Way } from './passphrase/FakeStage.svelte';
	import type { Band } from '../rules.js';
	import {
		COMPARE,
		COMPARE_RIGHT,
		GOAL_SECONDS,
		isJumble,
		isPlainWords,
		isRulePhrase,
		LEVEL_NAME,
		read,
		sameAs,
		SITES as SITES_AT,
		timeText,
		YEAR,
		type LabLevel
	} from './passphrase.js';
	import { JUMBLES, kidReason, kidTime, MAX_WORDS } from './passphrase-young.js';

	let {
		band,
		level: startAt,
		onanswer
	}: { band?: Band; level?: number; onanswer?: (a: Attempt) => void } = $props();

	// The Library remounts the game when the band changes, so read it once.
	const setting = untrack(() => band);
	const kid = setting === '3-5';
	// Level 2 is the original lab, so a game opened with no level plays as before.
	const ladder = untrack(
		() => new Ladder('passphrase', { edition: kid ? '3-5' : 'main', start: startAt ?? 2, onanswer })
	);
	let lab = $state<LabLevel>(kid ? 2 : (ladder.level as LabLevel));
	// One level up or down at most, so a perfect easy lab leads to the normal one.
	const nextLevel = $derived(Math.max(lab - 1, Math.min(lab + 1, ladder.level)) as LabLevel);
	const answer = (item: string, right: boolean) =>
		ladder.answer(item, right, false, kid ? ladder.level : lab);
	const KICKER = $derived(
		kid
			? 'Lab · Level 1 · Grades 3–5'
			: `${setting === '6-8' ? 'Lab · Grades 6–8' : 'Lab · Passwords and passkeys'} · Level ${lab}: ${LEVEL_NAME[lab]}`
	);
	type Screen = 'guess' | 'reuse' | 'fake';
	const SCREENS: Screen[] = kid ? ['guess', 'fake'] : ['guess', 'reuse', 'fake'];
	const STAGES = SCREENS.length;
	const GOALS = kid ? 3 : 4;
	// A first goal 6-8 can reach with a jumble they'd still type: 100 years
	// takes ten random characters, a year takes nine.
	const JUMBLE_GOAL = setting === '6-8' ? YEAR : GOAL_SECONDS;
	let stage = $state(0);
	const screen = $derived(SCREENS[stage]);
	let done = $state(false);

	// Stage 1: guessing.
	let pw = $state('');
	let tried = $state(false);
	let bestAny = $state(0);
	let bestJumble = $state(0);
	let bestWords = $state(0);
	const reading = $derived(pw ? read(pw) : null);

	// Level 1 picks the stronger of two before building one; level 3 builds one
	// that fits the portal's rules.
	let compared = $state<string | null>(null);
	function compare(c: string) {
		if (compared === COMPARE_RIGHT) return;
		compared = c;
		answer('compare', c === COMPARE_RIGHT);
		test(c);
	}
	let bestRule = $state(0);

	// Level 1 taps words instead of typing them, and compares a few jumbles.
	let words = $state<string[]>([]);
	let jumbleTried = $state(false);
	const kidWon = $derived(jumbleTried && bestWords >= GOAL_SECONDS);
	function tap(w: string) {
		if (words.length >= MAX_WORDS || words.includes(w)) return;
		words = [...words, w];
		test(words.join(' '));
	}
	function undo() {
		words = words.slice(0, -1);
		test(words.join(' '));
	}
	function tryJumble(j: string) {
		words = [];
		jumbleTried = true;
		test(j);
	}
	const kidWhy = $derived(
		!pw
			? ''
			: words.length
				? kidReason(words.length)
				: (JUMBLES.find((j) => j.pw === pw)?.why ?? '')
	);

	function test(v: string) {
		pw = v;
		if (!v) return;
		tried = true;
		const s = read(v).seconds;
		bestAny = Math.max(bestAny, s);
		if (isJumble(v)) bestJumble = Math.max(bestJumble, s);
		if (isPlainWords(v)) bestWords = Math.max(bestWords, s);
		if (isRulePhrase(v)) bestRule = Math.max(bestRule, s);
	}

	const goals = $derived(
		kid
			? [
					{
						label: 'Test a jumble',
						hint: 'Tap one of the jumbled passwords.',
						best: bestJumble,
						met: jumbleTried
					},
					{
						label: 'A passphrase that lasts 100 years',
						hint: 'Tap word tiles. Every word you add makes it stronger.',
						best: bestWords,
						met: bestWords >= GOAL_SECONDS
					}
				]
			: [
					lab === 1
						? {
								label: 'Pick the stronger password',
								hint: 'One is a jumble, one is plain words. Pick first, then see the times.',
								best: compared === COMPARE_RIGHT ? read(COMPARE_RIGHT).seconds : 0,
								met: compared === COMPARE_RIGHT
							}
						: {
								label: `A jumble that lasts ${JUMBLE_GOAL === YEAR ? 'a year' : '100 years'}`,
								hint: 'Capitals, lowercase, numbers and symbols. No spaces.',
								best: bestJumble,
								met: bestJumble >= JUMBLE_GOAL
							},
					lab === 3
						? {
								label: '100 years under the portal’s rules',
								hint: 'Still words, at least three. Join them with - or a number, since spaces aren’t allowed.',
								best: bestRule,
								met: bestRule >= GOAL_SECONDS
							}
						: {
								label: '100 years with plain words',
								hint: 'Only lowercase letters and spaces. Random words, not a sentence about you.',
								best: bestWords,
								met: bestWords >= GOAL_SECONDS
							}
				]
	);
	const lengthWon = $derived(!kid && goals.every((g) => g.met));
	const guessWon = $derived(kid ? kidWon : lengthWon);
	const said = (s: number) => (kid ? kidTime(s) : timeText(s));
	const lc = (t: string) => t[0].toLowerCase() + t.slice(1);

	// Stage 2: reuse. The first site is the one that gets breached.
	const SITES = $derived(SITES_AT[lab]);

	// Sized for the longest list; a level only reads its own sites.
	let own = $state(SITES_AT[3].map(() => false));
	let twoStep = $state(SITES_AT[3].map(() => false));
	/** How many sites the breach has reached; -1 before it runs. */
	let shown = $state(-1);
	let firstLost = $state<number | null>(null);

	// Level 3's store has already leaked, so only the accounts that share its
	// password, tweaks and all, are at risk; changing one is what saves it.
	const reused = (i: number) =>
		lab === 3 ? sameAs(SITES[i].saved ?? '', SITES[0].saved ?? '') : true;
	const outcome = (i: number): Outcome =>
		i === 0
			? 'leaked'
			: (lab !== 3 && own[0]) || own[i] || !reused(i)
				? 'safe'
				: twoStep[i]
					? 'blocked'
					: 'taken';
	const lost = $derived(SITES.filter((_, i) => outcome(i) === 'taken').length);
	const blocked = $derived(SITES.filter((_, i) => outcome(i) === 'blocked').length);
	const ran = $derived(shown >= SITES.length);

	function breach() {
		answer('reuse', lost === 0);
		firstLost ??= lost;
		shown = 0;
	}
	// The breach spreads one site at a time, so the dominoes are seen to fall.
	$effect(() => {
		if (shown < 0 || shown >= SITES.length) return;
		const t = setTimeout(() => (shown += 1), shown === 0 ? 700 : 550);
		return () => clearTimeout(t);
	});

	// Stage 3: the fake page.
	let choice = $state<Way | null>(null);
	let firstChoice = $state<Way | null>(null);
	function signIn(w: Way) {
		choice = w;
		firstChoice ??= w;
		answer('fake', w === 'passkey');
	}

	const cleared = $derived(
		done || { guess: guessWon, reuse: ran && lost === 0, fake: choice === 'passkey' }[screen]
	);
	const goalsMet = $derived(
		goals.filter((g) => g.met).length +
			Number(!kid && (screen === 'fake' || (screen === 'reuse' && ran && lost === 0))) +
			Number(done || choice === 'passkey')
	);

	function restart() {
		stage = 0;
		done = false;
		pw = '';
		tried = false;
		bestAny = bestJumble = bestWords = 0;
		words = [];
		jumbleTried = false;
		own = SITES_AT[3].map(() => false);
		twoStep = SITES_AT[3].map(() => false);
		shown = -1;
		firstLost = null;
		choice = firstChoice = null;
		compared = null;
		bestRule = 0;
		// The next sitting starts at the level this one reached.
		const next = nextLevel;
		ladder.reset(next);
		if (!kid) lab = next;
	}

	// The guess stage is open play toward a goal, so it counts once, when the
	// student moves on: right if the goal was met, a miss if they skipped it.
	function leaveGuess() {
		answer('guess', guessWon);
		stage = 1;
	}

	const PROMPT: Record<Screen, string> = $derived(
		kid
			? {
					guess:
						'Tap words to build a passphrase. See how long a computer needs to guess it. Then try a jumble.',
					reuse: '',
					fake: 'A message says your school account is locked. Sign in on the page it links to.'
				}
			: {
					guess: [
						'',
						'Pick the stronger of two passwords, then build a passphrase of your own. Don’t type one you really use: nothing here leaves this screen.',
						'Make up passwords and see how long a guessing attack would take. Don’t type one you really use: nothing here leaves this screen.',
						'Make up passwords and see how long a guessing attack would take, then fit one to the portal’s rules. Don’t type one you really use: nothing here leaves this screen.'
					][lab],
					reuse: [
						'',
						'Your strong password is on three sites. Then the sneaker store gets breached. Set up each account, then run the breach.',
						'Your strong password is on four sites. Then the sneaker store gets breached. Set up each account, then run the breach.',
						'The sneaker store was breached last night and its passwords are online. Your password manager shows what each account uses. Change every one the leak would open, then run the attack.'
					][lab],
					fake: 'A text says your school account is locked. Sign in on the page it links to.'
				}
	);

	const verdict = $derived.by(() => {
		if (done) return null;
		if (screen === 'guess' && kidWon)
			return {
				ok: true,
				title: 'Longer is stronger.',
				text: `Your words: ${lc(kidTime(bestWords))}. Your best jumble: ${lc(kidTime(bestJumble))}. And the words are easy to remember.`,
				next: 'Next: a fake sign-in page',
				onnext: leaveGuess
			};
		if (screen === 'guess' && lengthWon)
			return {
				ok: true,
				title: 'Length beats complexity.',
				text:
					lab === 1
						? `The jumble lasts ${timeText(read(COMPARE[0]).seconds)}. Your plain words last ${timeText(bestWords)}, and you could say them out loud.`
						: lab === 3
							? `Your jumble lasts ${timeText(bestJumble)}, if you can remember it. Your passphrase fits the portal’s rules and lasts ${timeText(bestRule)}, and you could still say it out loud.`
							: `Your jumble lasts ${timeText(bestJumble)}, if you can remember it. Your plain words last ${timeText(bestWords)}, and you could say them out loud.`,
				next: 'Next: reuse',
				onnext: leaveGuess
			};
		if (screen === 'reuse' && ran)
			return lost === 0
				? {
						ok: true,
						title: 'Breach contained.',
						text: 'Only the store’s password leaked, and it opens nothing else. Change it there and you’re done.',
						notes: blocked
							? [
									{
										icon: 'shield-check' as IconName,
										text: `Two-step stopped a working password on ${blocked} ${blocked === 1 ? 'account' : 'accounts'}. Change ${blocked === 1 ? 'that password' : 'those passwords'} too.`
									}
								]
							: undefined,
						next: 'Next: a fake sign-in page',
						onnext: () => (stage = 2)
					}
				: {
						ok: false,
						title: `${lost} ${lost === 1 ? 'account' : 'accounts'} taken over.`,
						text:
							lab === 3
								? 'A capital, a symbol or a new number on the end doesn’t make a new password: attackers try those tweaks first. Change every account that shares the store’s password, or turn on two-step, and run it again.'
								: 'Your password was strong, but nobody had to guess it. The store leaked it, and the attacker tried it everywhere else. Give each account its own password, or turn on two-step, and run it again.',
						next: 'Change the setup',
						onnext: () => (shown = -1)
					};
		if (screen === 'fake' && choice && kid)
			return choice === 'passkey'
				? {
						ok: true,
						title: 'Nothing to steal.',
						text: 'Your fingerprint only works for the real school site, so the fake page got nothing. There was no password to type.',
						next: 'See your debrief',
						onnext: () => (done = true)
					}
				: {
						ok: false,
						title: 'The fake page has your password.',
						text: 'Look at the address: northfie1d, with a 1 instead of an l. A fake page can ask for any password, even a long one.',
						next: 'Try the fingerprint',
						onnext: () => (choice = null)
					};
		if (screen === 'fake' && choice)
			return choice === 'passkey'
				? {
						ok: true,
						title: 'Nothing to steal.',
						text: 'Your passkey belongs to the real site, so it refused the fake one, even though the page looked right. There was no password to type, leak or reuse.',
						notes: [
							{
								icon: 'lock' as IconName,
								text: 'The school stores only a public key. If it’s breached, nothing leaks that signs you in.'
							}
						],
						next: 'See your debrief',
						onnext: () => (done = true)
					}
				: {
						ok: false,
						title: 'The fake page has your password.',
						text: 'Look at the address: northfie1d, with a 1 for the l. However long a password is, a fake page can simply ask for it, and a texted code can be typed in too.',
						next: 'Try the passkey',
						onnext: () => (choice = null)
					};
		return null;
	});

	const KID_TAKEAWAYS: { icon: IconName; title: string; text: string }[] = [
		{
			icon: 'key',
			title: 'Longer is stronger',
			text: 'More words beat a jumble, and you can remember them.'
		},
		{
			icon: 'layers',
			title: 'One for each account',
			text: 'If one site leaks your password, your other accounts stay safe.'
		},
		{
			icon: 'fingerprint',
			title: 'Fingerprints can’t be tricked',
			text: 'A passkey only works on the real site.'
		}
	];
	const TAKEAWAYS: { icon: IconName; title: string; text: string }[] = [
		{
			icon: 'key',
			title: 'Length beats complexity',
			text: 'Five random words outlast a jumble you can’t remember.'
		},
		{
			icon: 'layers',
			title: 'Reuse is the real risk',
			text: 'One breached site opens every account that shares its password.'
		},
		{
			icon: 'fingerprint',
			title: 'Passkeys can’t be phished',
			text: 'They only work on the real site, and there’s nothing to leak.'
		}
	];
</script>

<GameFrame
	title="Passphrase Lab"
	kicker={KICKER}
	prompt={done || verdict ? undefined : PROMPT[screen]}
	stats={[
		{ label: 'Stage', value: `${Math.min(stage + 1, STAGES)}/${STAGES}` },
		{ label: 'Goals', value: `${goalsMet}/${GOALS}` }
	]}
	progress={(stage + (cleared ? 1 : 0)) / STAGES}
	onrestart={restart}
	{verdict}
>
	{#if done && kid}
		<Debrief
			headline={firstChoice === 'passkey' && bestWords >= GOAL_SECONDS
				? 'Locked down.'
				: 'Now you know how to lock it down.'}
			score="Best passphrase: {bestWords
				? kidTime(bestWords)
				: 'not built yet'} · Fake page: {firstChoice === 'passkey'
				? 'refused on the first try'
				: 'refused on the second try'}"
			realLife="Computers guess short passwords fast. A long passphrase takes them ages. A fingerprint or passkey only works on the real site, so a fake page can’t trick it."
			action="Use a long passphrase, a different one for each account."
			onreplay={restart}
		>
			<ol class="takeaways">
				{#each KID_TAKEAWAYS as t (t.title)}
					<li>
						<IconTile><Icon name={t.icon} size={16} /></IconTile>
						<span><b>{t.title}</b><small>{t.text}</small></span>
					</li>
				{/each}
			</ol>
		</Debrief>
	{:else if done}
		<Debrief
			headline={firstLost === 0 && firstChoice === 'passkey'
				? 'Locked down.'
				: 'Now you know how accounts really fall.'}
			score="Strongest password: {timeText(bestAny)} · First breach: {firstLost} of {SITES.length -
				1} accounts lost · Fake page: {firstChoice === 'passkey'
				? 'refused on the first try'
				: 'refused on the second try'} · Next lab: level {nextLevel}, {LEVEL_NAME[
				nextLevel
			].toLowerCase()}"
			realLife="Most accounts aren’t lost to guessing. A password leaks from a site that gets breached and is tried everywhere else, or it’s typed into a fake page. Length handles guessing, a password manager handles reuse, and two-step and passkeys handle the rest."
			action="Give your email a long passphrase you use nowhere else, and turn on two-step verification. Your email can reset every other account."
			onreplay={restart}
		>
			<ol class="takeaways">
				{#each TAKEAWAYS as t (t.title)}
					<li>
						<IconTile><Icon name={t.icon} size={16} /></IconTile>
						<span><b>{t.title}</b><small>{t.text}</small></span>
					</li>
				{/each}
			</ol>
		</Debrief>
	{:else if screen === 'guess'}
		<GuessStage
			{kid}
			{lab}
			{goals}
			{pw}
			{words}
			{compared}
			{reading}
			{kidWhy}
			{tried}
			won={guessWon}
			{said}
			ontest={test}
			ontap={tap}
			onundo={undo}
			onclear={() => ((words = []), test(''))}
			onjumble={tryJumble}
			oncompare={compare}
			onleave={leaveGuess}
		/>
	{:else if screen === 'reuse'}
		<ReuseStage
			{lab}
			sites={SITES}
			{own}
			{twoStep}
			{shown}
			{ran}
			{outcome}
			onown={(i, on) => (own[i] = on)}
			ontwostep={(i) => (twoStep[i] = !twoStep[i])}
			onbreach={breach}
		/>
	{:else}
		<FakeStage {kid} {choice} onsignin={signIn} />
	{/if}
</GameFrame>

<style>
	/* Debrief */
	.takeaways {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 10px;
		width: 100%;
	}
	.takeaways li {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 12px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border);
		background: var(--surface-raised);
	}
	.takeaways b {
		display: block;
		font-size: 0.88rem;
	}
	.takeaways small {
		font-size: 0.78rem;
		line-height: 1.4;
		color: var(--fg-muted);
	}

	@container player (max-width: 620px) {
		.takeaways {
			grid-template-columns: 1fr;
		}
	}
</style>
