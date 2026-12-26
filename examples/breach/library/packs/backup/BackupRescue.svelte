<script lang="ts">
	// Backup Rescue: set up a backup plan on a kid's tablet, live through one bad
	// day of three accidents, then fix the plan and live through it again. The
	// move that is scored is predicting which files survive each accident, so
	// the student has to reason about where each copy lives, not just watch.
	// Levels follow the shared Ladder rule; here a level up makes the next
	// accident trickier, so the stage words its own notes for each change. The
	// play is the Library host's; the tablet, the day and the words are
	// backup.yaml, and which file an accident takes is the named rule in
	// fate.ts.
	import { untrack } from 'svelte';
	import { Icon } from 'showcase';
	import TaskText from '../../../minigames/parts/Task.svelte';
	import DayTablet from './DayTablet.svelte';
	import PlanCompare from './PlanCompare.svelte';
	import PlanTablet from './PlanTablet.svelte';
	import { fate, type Fate } from './fate.js';
	import { Ladder, type Attempt } from '../../games/ladder.svelte.js';
	import Session from '../../Session.svelte';
	import { playOf } from '../../session/play.js';
	import type { Call, SettingsRules, SettingsStep as Step } from '../../session/settings.svelte.js';
	import { BACKUP, type FileKind, type PlanId } from './backup.gen.js';

	const { day: DAY, files: FILES, kid: KID } = BACKUP;
	const ROUNDS = DAY.length * 2;

	const blank = () => ({ ...BACKUP.plan.start }) as Record<FileKind, PlanId>;
	const nameList = (ids: FileKind[]) => {
		const n = ids.map((id) => FILES.find((f) => f.id === id)!.name);
		return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
	};

	let { level: startAt, onanswer }: { level?: number; onanswer?: (a: Attempt) => void } = $props();
	// Read once: a new starting level remounts the game.
	const ladder = untrack(() => new Ladder('backup', { start: startAt, onanswer }));

	let phase = $state<'plan' | 'day' | 'done'>('plan');
	let day = $state(1);
	let plans = $state(blank());
	let updates = $state(false);
	let firstPlans = $state<Record<FileKind, PlanId>>(blank());
	let firstUpdates = $state(false);
	let ev = $state(0);
	// Which accident took each file, by index into the day.
	let gone = $state<Partial<Record<FileKind, number>>>({});
	let firstGone = $state<Partial<Record<FileKind, number>>>({});
	let kept = $state<number[]>([]);
	let picked = $state<FileKind[]>([]);
	let fates = $state<Partial<Record<FileKind, Fate>> | null>(null);
	let evLevel = $state(1);

	const thing = $derived(DAY[ev]);
	// The accident reads at the level it was played at, even after the call
	// moves the level.
	const shown = $derived(fates ? evLevel : ladder.level);
	const round = $derived((day - 1) * DAY.length + ev + 1);

	function start() {
		phase = 'plan';
		day = 1;
		plans = blank();
		updates = false;
		firstPlans = blank();
		firstUpdates = false;
		firstGone = {};
		kept = [];
		at = -1;
		ev = 0;
		gone = {};
		fates = null;
	}

	function toggle(id: FileKind) {
		if (fates) return;
		picked = picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id];
	}

	function planStep(): Step {
		phase = 'plan';
		return {
			go: day === 1 ? 'Continue' : 'Replay the bad day',
			// Setting up isn't scored: the day's predictions are.
			judge: () => null
		};
	}

	function accidentStep(): Step {
		phase = 'day';
		picked = [];
		fates = null;
		const t = DAY[ev];
		return {
			hint: t.hint,
			judge: () => commit(),
			next: ev < DAY.length - 1 ? 'Next thing' : day === 1 ? 'Fix the plan' : 'See your debrief'
		};
	}

	function commit(): Call {
		const still = FILES.filter((f) => gone[f.id] === undefined);
		evLevel = ladder.level;
		const out: Partial<Record<FileKind, Fate>> = {};
		const lost: Partial<Record<FileKind, number>> = { ...gone };
		for (const f of still) {
			out[f.id] = fate(f, plans[f.id], thing, ladder.level, updates);
			if (out[f.id] === 'lost') lost[f.id] = ev;
		}
		fates = out;
		const live = FILES.filter((f) => gone[f.id] === undefined || gone[f.id] === ev);
		gone = lost;
		if (!still.length)
			return {
				ok: false,
				title: 'Nothing left to lose.',
				text: 'Every file was already gone before this happened. Only a backup gets a file through a day like this.'
			};
		const truth = still.filter((f) => out[f.id] !== 'lost').map((f) => f.id);
		const ok = truth.length === picked.length && truth.every((id) => picked.includes(id));
		const left = live.filter((f) => out[f.id] !== 'lost').map((f) => f.id);
		const lostNow = live.filter((f) => out[f.id] === 'lost').map((f) => f.id);
		return {
			item: thing.id,
			ok,
			title: ok ? 'Right.' : 'Not quite.',
			text: `${left.length ? `${KID} still has ${nameList(left)}.` : `${KID} has nothing left.`}${lostNow.length ? ` Gone: ${nameList(lostNow)}.` : ''} ${thing.lesson}`
		};
	}

	// The day runs plan, three accidents, plan again, the same three. `at` is
	// the step about to be shown: -1 the plan page, then each accident.
	let at = -1;
	function next(): Step | null {
		if (at === -1) {
			at = 0;
			return planStep();
		}
		if (at < DAY.length) {
			ev = at;
			at += 1;
			return accidentStep();
		}
		kept = [...kept, FILES.length - Object.keys(gone).length];
		if (day === 2) {
			phase = 'done';
			return null;
		}
		firstPlans = { ...plans };
		firstUpdates = updates;
		firstGone = { ...gone };
		day = 2;
		at = 0;
		ev = 0;
		gone = {};
		fates = null;
		return planStep();
	}

	const keptNow = $derived(kept[1] ?? 0);

	const play = playOf(BACKUP.plays);
	const rules: SettingsRules = {
		stats: () => [
			{ label: 'Day', value: `${day}/2` },
			{ label: 'Round', value: `${Math.min(round, ROUNDS)}/${ROUNDS}` },
			{ label: 'Level', value: `${ladder.level}` }
		],
		progress: () =>
			phase === 'plan' ? ((day - 1) * DAY.length) / ROUNDS : (round - 1 + (fates ? 1 : 0)) / ROUNDS,
		start,
		next,
		// A level down says the hint is back already.
		miss: () => (ladder.misses > 0 ? (play.stages[0].miss?.any ?? null) : null)
	};
	// The headline compares the two days: all back, better than day 1, or not.
	const headline = () =>
		play.debrief.headline[keptNow === FILES.length ? 0 : keptNow > kept[0] ? 1 : 2].text;
</script>

<Session
	{ladder}
	{play}
	settings={rules}
	debrief={{
		headline,
		line: () =>
			`Day 1: kept ${kept[0]} of ${FILES.length} · Day 2: kept ${keptNow} of ${FILES.length} · ${ladder.score} of ${ladder.rounds} calls right · finished at level ${ladder.level}`
	}}
>
	{#snippet brief()}
		{#if phase === 'plan'}
			{#if day === 1}
				<TaskText>This is {KID}’s tablet. She’s in fourth grade, and these four things matter to her.</TaskText>
				<TaskText>
					For each one, pick where its backup lives. Then decide about updates. Next, a bad day happens, and
					you’ll see what comes back.
				</TaskText>
			{:else}
				<TaskText>Day 1 is over. {KID} kept {kept[0]} of {FILES.length}.</TaskText>
				<ul class="recap">
					{#each FILES as f (f.id)}
						{@const at = firstGone[f.id]}
						<li class:lost={at !== undefined}>
							<Icon name={at === undefined ? 'check' : 'x'} size={14} strokeWidth={2.4} />
							<span><b>{f.name}</b> {at === undefined ? 'made it' : `lost at “${DAY[at].title}”`}</span>
						</li>
					{/each}
				</ul>
				<TaskText>Change any plan you want. The same three things will happen.</TaskText>
			{/if}
		{:else}
			<span class="kicker">Day {day} · Thing {ev + 1} of {DAY.length}</span>
			<h3>{thing.title}</h3>
			<TaskText>{thing.text[shown - 1]}</TaskText>
			{#if thing.aside}<p class="aside"><Icon name="info" size={14} /><span>{thing.aside}</span></p>{/if}
			{#if !fates}
				<TaskText small>
					Tap each file on the tablet that you think {KID} will still have afterward. If you think they’re
					all gone, tap none. Then Continue.
				</TaskText>
			{:else}
				<TaskText small>The tablet shows what came back and why.</TaskText>
			{/if}
		{/if}
	{/snippet}

	{#snippet device()}
		{#if phase === 'plan'}
			<PlanTablet {day} bind:plans bind:updates {firstGone} />
		{:else}
			<DayTablet {ev} {thing} level={shown} {plans} {updates} {gone} {picked} {fates} ontoggle={toggle} />
		{/if}
	{/snippet}

	{#snippet summary()}
		<PlanCompare before={firstPlans} after={plans} updatesBefore={firstUpdates} updatesAfter={updates} />
	{/snippet}
</Session>

<style>
	.recap {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: 0.86rem;
	}
	.recap li {
		display: flex;
		gap: 8px;
		align-items: flex-start;
	}
	.recap li :global(svg) {
		flex-shrink: 0;
		margin-top: 3px;
		color: var(--good);
	}
	.recap li.lost :global(svg) {
		color: var(--bad);
	}
	.kicker {
		font-family: var(--mono);
		font-size: 0.62rem;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--accent) 80%, var(--fg));
	}
	h3 {
		margin: -4px 0 0;
		font-size: 1.35rem;
		font-weight: 700;
	}
	.aside {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		margin: 0;
		padding: 9px 12px;
		border-radius: var(--radius-control);
		background: var(--surface-strong);
		color: var(--fg-muted);
		font-size: 0.84rem;
		line-height: 1.45;
	}
	.aside :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
	}
</style>
