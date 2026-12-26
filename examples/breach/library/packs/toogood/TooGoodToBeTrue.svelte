<script lang="ts">
	// Too Good to Be True: deals, payments and job offers on the screens a teen
	// really sees them on. Inspect the parts, check another way if you want to,
	// then go ahead or skip. Real offers outnumber scams in every play, and the
	// last stage is what to do once money is already gone. Levels follow the
	// shared Ladder rule; this pack keeps its own picker so every play gets its
	// share of scams. The play is the Library host's; the cases, the recovery
	// steps and the words are toogood.yaml.
	import { untrack } from 'svelte';
	import { Button, Icon } from 'showcase';
	import { Ladder, type Attempt } from '../../games/ladder.svelte.js';
	import Session from '../../Session.svelte';
	import { playOf, stageOf } from '../../session/play.js';
	import OfferPage from './OfferPage.svelte';
	import OfferPhone from './OfferPhone.svelte';
	import RecoverDesk from './RecoverDesk.svelte';
	import { TOOGOOD, type Case } from './toogood.gen.js';

	const play = playOf(TOOGOOD.plays);
	const ROUNDS = stageOf(play, 'inspect').rounds;
	const RECOVER = stageOf(play, 'steps').steps;
	// At most this many scams a play, so real cases outnumber them.
	const SCAMS = 3;
	const CASES = TOOGOOD.cases;

	let { level: startAt, onanswer }: { level?: number; onanswer?: (a: Attempt) => void } = $props();
	// Read once: a new starting level remounts the game.
	const ladder = untrack(() => new Ladder('toogood', { start: startAt, onanswer }));

	// The Ladder records right or wrong; which cases were checked first is this pack's own.
	let checkedIds = $state<string[]>([]);
	let checked = $state(false);
	let inspected = $state<string[]>([]);
	let rRight = $state(0);
	let cur: Case = CASES[0];

	function pick(used: string[]): Case {
		// The first case is always an easy one, read with a hint on offer.
		if (used.length === 0) {
			checkedIds = [];
			rRight = 0;
			const firsts = CASES.filter((c) => c.level === 1);
			return firsts[Math.floor(Math.random() * firsts.length)];
		}
		const fresh = CASES.filter((c) => !used.includes(c.id));
		const shownScams = used.filter((id) => CASES.find((c) => c.id === id)?.answer === 'skip').length;
		const need = SCAMS - shownScams;
		const left = ROUNDS - used.length;
		const wantScam = need <= 0 ? false : need >= left ? true : Math.random() < need / left;
		let kind = fresh.filter((c) => (c.answer === 'skip') === wantScam);
		if (!kind.length) kind = fresh;
		// Nearest level first, so a student at level 3 who has used up level 3
		// gets level 2, not level 1.
		for (const d of [0, 1, -1, 2, -2]) {
			const at = kind.filter((c) => c.level === ladder.level + d);
			if (at.length) return at[Math.floor(Math.random() * at.length)];
		}
		return kind[0] ?? CASES[0];
	}

	function check() {
		checked = true;
		checkedIds = [...checkedIds, cur.id];
	}
	const look = (toggle: (part: string) => void) => (part: string) => {
		if (!inspected.includes(part)) inspected = [...inspected, part];
		toggle(part);
	};
</script>

<Session
	{ladder}
	{play}
	inspect={{
		items: CASES,
		partsOf: (c) => c.spots.map((s) => ({ id: s.id, label: '' })),
		pick,
		onround: (c) => {
			cur = c;
			checked = false;
			inspected = [];
		},
		callsOf: (c) => [
			{ id: 'go', label: c.go, icon: 'arrow-right' },
			{ id: 'skip', label: c.skip, icon: 'flag' }
		],
		task: () =>
			checked
				? 'You checked. Now make the call.'
				: 'Tap any part of the screen to inspect it and flag it. Check another way if you like, then make the call.',
		miss: (c) => ({
			icon: 'search',
			text: checked
				? 'The check had the answer. Trust what you find when you check.'
				: c.answer === 'skip'
					? 'Checking another way first would have caught this one. A hint comes back for the next.'
					: 'Checking first would have shown it was real. A hint comes back for the next.'
		})
	}}
	steps={{
		stats: () => [
			{ label: 'Right calls', value: `${ladder.score}/${ROUNDS}` },
			{ label: 'Recovery', value: `${rRight}/${RECOVER.length}` }
		],
		progress: (i, answered) => 0.8 + ((i + (answered ? 1 : 0)) / RECOVER.length) * 0.2,
		onanswer: (_s, ok) => ok && (rRight += 1)
	}}
	debrief={{
		score: () => (ladder.score >= 7 && rRight === RECOVER.length ? 2 : ladder.score >= 5 ? 1 : 0),
		line: (t) =>
			`${ladder.score} of ${ROUNDS} right calls · ${checkedIds.length} checked another way · ${t.found} of ${t.reds} red flags found${
				t.falseFlags ? ` · ${t.falseFlags} false alarm${t.falseFlags === 1 ? '' : 's'}` : ''
			} · ${rRight} of ${RECOVER.length} recovery steps · finished at level ${ladder.level}`,
		marked: (id) => checkedIds.includes(id)
	}}
>
	{#snippet surface({ item, spot, toggle })}
		{#if item.surface === 'store' || item.surface === 'posting' || item.surface === 'mail'}
			<OfferPage c={item} {spot} toggle={look(toggle)} {inspected} />
		{:else}
			<OfferPhone c={item} {spot} toggle={look(toggle)} {inspected} />
		{/if}
	{/snippet}
	{#snippet tools({ item, call })}
		{#if checked}
			<div class="checked">
				<span class="label"><Icon name="search" size={12} />{item.check.source}</span>
				<p>{item.check.result}</p>
			</div>
		{:else if call === null}
			<Button full onclick={check}><Icon name="search" size={14} />{item.check.label}</Button>
		{/if}
	{/snippet}
	{#snippet beside({ step })}
		<RecoverDesk look={step.view as 'card' | 'thread' | 'dm'} />
	{/snippet}
</Session>

<style>
	.checked {
		padding: 10px 12px;
		border-radius: var(--radius-control);
		border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent);
		background: color-mix(in srgb, var(--accent) 8%, transparent);
	}
	.checked p {
		margin: 6px 0 0;
		font-size: 0.88rem;
		line-height: 1.5;
	}
	.label {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--accent) 80%, var(--fg));
	}
</style>
