<script lang="ts">
	// Locked Out: one week, two halves. Monday the student sets up an
	// account's security page; Friday someone takes a run at it, and what
	// happens is computed from Monday's settings (lockedout/week.ts), so a
	// choice that sounded fine on Monday shows its cost on Friday. The shared
	// Ladder rule sets Friday's attacker: a level up is a better trick, a level
	// down an easier one, said in the verdict bar. A weak week can always be
	// tried again, and moving on is always allowed. The play is the Library host's;
	// the weeks and the words are lockedout.yaml.
	import { untrack } from 'svelte';
	import { Icon } from 'showcase';
	import { Ladder, type Attempt } from '../../games/ladder.svelte.js';
	import Session from '../../Session.svelte';
	import { playOf, stageOf } from '../../session/play.js';
	import type { Call, SettingsRules, SettingsStep as Step } from '../../session/settings.svelte.js';
	import ActivityLog from './ActivityLog.svelte';
	import Choices from './Choices.svelte';
	import LockScreen from './LockScreen.svelte';
	import SecurityPage from './SecurityPage.svelte';
	import WeekSummary from './WeekSummary.svelte';
	import { activity, fridayOptions, had as attackerHad, outcome, type Option, type Setup } from './week.js';
	import {
		LOCKEDOUT,
		type Choice,
		type CodesId,
		type Level,
		type MethodId,
		type RecoveryId
	} from './lockedout.gen.js';

	const { weeks: WEEKS, screens: SCREENS, hints: HINTS } = LOCKEDOUT;
	const ROUNDS = WEEKS.length;
	const STEPS = ['method', 'codes', 'recovery', 'devices'] as const;
	const MOVES_PER_WEEK = STEPS.length + 2;
	const control = (id: string): Choice[] => LOCKEDOUT.settings.find((s) => s.id === id)!.options;
	const METHODS = control('method');
	const CODES = control('codes');
	type Stage = 'mon' | 'fri' | 'log' | 'week';

	let { level: startAt, onanswer }: { level?: number; onanswer?: (a: Attempt) => void } = $props();
	// Read once: a new starting level remounts the game.
	const ladder = untrack(() => new Ladder('lockedout', { start: startAt, onanswer }));

	interface WeekResult {
		inside: boolean;
		back: Option['back'] | null;
		mondayRight: number;
		level: Level;
	}

	let week = $state(0);
	let stage = $state<Stage>('mon');
	let step = $state(0);
	let method = $state<MethodId | null>(null);
	let codes = $state<CodesId | null>(null);
	let recovery = $state<RecoveryId | null>(null);
	let removed = $state<string[]>([]);
	let mondayRight = $state(0);
	let picked = $state<string | null>(null);
	let answered = $state(false);
	// The attacker's level is fixed when Friday starts, so a level change during
	// Friday shapes next week rather than rewriting this one.
	let attack = $state<Level>(1);
	let back = $state<Option['back'] | null>(null);
	let tapped = $state<number[]>([]);
	let results = $state<(WeekResult | null)[]>(WEEKS.map(() => null));
	// The step about to be built; null once the play is over.
	let cursor: { stage: Stage; step: number } | null = { stage: 'mon', step: 0 };

	const w = $derived(WEEKS[week]);
	const shared = $derived(w.devices.find((d) => d.shared)!);
	const setup = $derived<Setup>({
		method: method ?? 'off',
		codes: codes ?? 'skip',
		recovery: recovery ?? 'old',
		removed
	});
	const out = $derived(outcome(setup, attack));
	const options = $derived(fridayOptions(w, out, setup));
	const rows = $derived(activity(w, setup, attack, out, back));
	const theirs = $derived(rows.map((r, i) => (r.mine ? -1 : i)).filter((i) => i >= 0));
	const result = $derived(results[week]);
	const had = $derived(
		out.via === 'device'
			? `Your password, from an old leak, but they never needed it. Someone picked up where you left off on ${shared.called ?? shared.name}, still signed in as you.`
			: attackerHad(attack, w)
	);
	const fill = (s: string) => s.replace('{shared}', shared.name);
	const safe = (id: string, v: string) =>
		!!(SCREENS[id as keyof typeof SCREENS].safe?.[id] ?? []).includes(v);
	const stepChoices = $derived<Choice[]>(
		STEPS[step] === 'method' ? METHODS : STEPS[step] === 'codes' ? CODES : STEPS[step] === 'recovery' ? w.recovery : []
	);
	// What Monday's page shows for each row: the saved value, or the pick
	// being considered, so the setting previews before it's confirmed.
	const preview = (list: Choice[], saved: string | null, at: string) =>
		list.find((m) => m.id === (saved ?? (STEPS[step] === at && stage === 'mon' ? picked : null)));

	const weekHeadline = (r: WeekResult) =>
		!r.inside ? 'They never got in.' : r.back === 'form' ? 'Back in, a day later.' : 'Back in before school.';
	const weakWeek = (r: WeekResult) => r.mondayRight < STEPS.length || (r.inside && r.back === 'form');
	const safeWeeks = $derived(results.filter((r) => r && (!r.inside || r.back !== 'form')).length);

	function start() {
		week = 0;
		results = WEEKS.map(() => null);
		beginWeek();
	}
	function beginWeek() {
		cursor = { stage: 'mon', step: 0 };
		method = codes = recovery = null;
		removed = [];
		mondayRight = 0;
		back = null;
		tapped = [];
	}

	const item = (name: string) => `w${week}-${name}`;

	function monday(): Call {
		const s = STEPS[step];
		let call: Call;
		if (s === 'devices') {
			const ok = removed.includes('shared');
			const own = removed.filter((id) => id !== 'shared').length;
			call = {
				ok,
				title: ok ? 'Strong choice.' : 'Not quite.',
				text: ok
					? `${fill(SCREENS.devices.why!)}${own ? ' Removing your own devices is fine too, you’d just sign in again.' : ''}`
					: fill(SCREENS.devices.cost!)
			};
		} else {
			const c = stepChoices.find((x) => x.id === picked)!;
			if (s === 'method') method = c.id as MethodId;
			if (s === 'codes') codes = c.id as CodesId;
			if (s === 'recovery') recovery = c.id as RecoveryId;
			const ok = safe(s, c.id);
			call = { ok, title: ok ? 'Strong choice.' : 'Not quite.', text: c.why };
		}
		if (call.ok) mondayRight += 1;
		return { ...call, item: item(s) };
	}

	function friday(): Call {
		const o = options.find((x) => x.id === picked)!;
		back = out.inside ? (o.right ? (o.back ?? 'form') : 'form') : null;
		const fallback =
			out.inside && !o.right
				? ` With a parent, you file the official recovery form on ${w.host.split('/')[0]} instead. It takes a day.`
				: '';
		return { item: item('fri'), ok: o.right, title: o.right ? 'Right move.' : 'Not quite.', text: o.why + fallback };
	}

	function log(): Call {
		const found = theirs.filter((i) => tapped.includes(i)).length;
		const wrong = tapped.filter((i) => rows[i].mine).length;
		const ok = found === theirs.length && wrong === 0;
		return {
			item: item('log'),
			ok,
			title: ok ? 'Right. You found every one.' : 'Not quite.',
			text: ok
				? 'Device and place give it away: your own week is your phone, your laptop, the family desktop and Tuesday’s trip.'
				: `${found} of ${theirs.length} of the attacker’s rows found${wrong ? `, and ${wrong} of your own sign-ins flagged` : ''}. The red rows below are what they did.`
		};
	}

	const pick = (judge: () => Call): Step['judge'] => () => {
		answered = true;
		return judge();
	};

	// A week is four Monday settings, Friday's first move, the activity log,
	// then the week's summary, which can send the student back to Monday.
	function next(): Step | null {
		answered = false;
		picked = null;
		if (!cursor) return null;
		const at = cursor;
		stage = at.stage;
		step = at.step;
		if (at.stage === 'mon') {
			if (at.step + 1 < STEPS.length) cursor = { stage: 'mon', step: at.step + 1 };
			else cursor = { stage: 'fri', step: 0 };
			const s = STEPS[at.step];
			return {
				hint: SCREENS[s].hint,
				ready: () => s === 'devices' || picked !== null,
				judge: pick(monday),
				next: at.step + 1 < STEPS.length ? 'Next setting' : 'On to Friday'
			};
		}
		if (at.stage === 'fri') {
			attack = ladder.level as Level;
			cursor = { stage: 'log', step: 0 };
			return { hint: HINTS.friday, ready: () => picked !== null, judge: pick(friday), next: 'See what happened' };
		}
		if (at.stage === 'log') {
			tapped = [];
			cursor = { stage: 'week', step: 0 };
			return {
				hint: HINTS.activity,
				judge: pick(() => {
					const c = log();
					results[week] = { inside: out.inside, back, mondayRight, level: attack };
					return c;
				}),
				next: 'See the week'
			};
		}
		const r = results[week]!;
		const last = week + 1 >= ROUNDS;
		cursor = last ? null : { stage: 'mon', step: 0 };
		return {
			wide: true,
			go: last ? 'See your debrief' : 'Next week',
			alt: weakWeek(r) ? { label: 'Try the week again', icon: 'rotate-ccw', run: beginWeek } : undefined,
			judge: () => {
				if (!last) {
					week += 1;
					beginWeek();
				}
				return null;
			}
		};
	}

	const progress = () =>
		(week * MOVES_PER_WEEK +
			(stage === 'mon' ? step : stage === 'fri' ? STEPS.length : stage === 'log' ? STEPS.length + 1 : MOVES_PER_WEEK) +
			(answered && stage !== 'week' ? 1 : 0)) /
		(ROUNDS * MOVES_PER_WEEK);

	const play = playOf(LOCKEDOUT.plays);
	const stageWords = stageOf(play, 'settings');
	const rules: SettingsRules = {
		width: 'minmax(0, 0.8fr)',
		stats: () => [
			{ label: 'Week', value: `${Math.min(week + 1, ROUNDS)}/${ROUNDS}` },
			{ label: 'Right moves', value: `${ladder.score}` },
			{ label: 'Attacker', value: `Lv ${ladder.level}` }
		],
		progress,
		start,
		next,
		miss: (hadSupport) => (hadSupport ? null : (stageWords.miss?.any ?? null))
	};
</script>

<Session
	{ladder}
	{play}
	settings={rules}
	debrief={{
		score: () => safeWeeks,
		line: () =>
			`${safeWeeks} of ${ROUNDS} weeks kept safe or fixed fast · ${ladder.score} of ${ladder.rounds} right moves · attacker reached level ${ladder.level}`
	}}
>
	{#snippet brief({ answered })}
		{#if stage === 'week' && result}
			<WeekSummary week={w} headline={weekHeadline(result)} {had} {setup} {out} weak={weakWeek(result)} />
		{:else if stage === 'mon'}
			<span class="day">Monday · {w.kind} · setting {step + 1} of {STEPS.length}</span>
			{#if step === 0}<p class="context"><Icon name="info" size={14} />{w.intro}</p>{/if}
			{#if STEPS[step] === 'method'}
				<p class="task">How should {w.brand} check it’s really you when you sign in?</p>
			{:else if STEPS[step] === 'codes'}
				<p class="task">
					{w.brand} gave you ten backup codes. Each one gets you in once if you lose your phone. Where do you keep
					them?
				</p>
			{:else if STEPS[step] === 'recovery'}
				<p class="task">If anything about the account changes, {w.brand} warns this address. Which one?</p>
			{:else}
				<p class="task">
					These devices stay signed in without asking for a code. Remove any that shouldn’t be on the list, then
					continue.
				</p>
				<p class="sub">{removed.length ? `${removed.length} removed` : 'Nothing removed yet. Use Remove on the page.'}</p>
			{/if}
			{#if STEPS[step] !== 'devices'}
				<Choices
					list={STEPS[step] === 'recovery' ? w.recovery.map((r) => ({ ...r, label: r.detail, detail: r.label })) : stepChoices}
					bind:picked
					{answered}
					right={(id) => safe(STEPS[step], id)}
				/>
			{/if}
		{:else if stage === 'fri'}
			<span class="day">Friday · 7:02 AM</span>
			<p class="context"><Icon name="info" size={14} />You pick up your phone before school.</p>
			<p class="task">
				{out.inside ? `You can’t get into ${w.brand}. What do you do first?` : `Someone tried to get into ${w.brand}. What do you do first?`}
			</p>
			<Choices list={options} bind:picked {answered} right={(id) => !!options.find((o) => o.id === id)?.right} />
		{:else}
			<span class="day">Friday · {out.inside ? 'back in' : 'after school'}</span>
			<p class="context">
				<Icon name="info" size={14} />Your week: your phone, your home laptop, the family desktop, and Tuesday’s
				class trip to Lakeview.
			</p>
			{#if !answered}
				<p class="task">Open {w.brand}’s security activity. Tap every row that wasn’t you, then continue.</p>
				<p class="sub">{tapped.length} flagged</p>
			{:else}
				<p class="task"><b>What the attacker had:</b> {had}</p>
				<p class="sub">The red rows are their timeline. Green rows were you.</p>
			{/if}
		{/if}
	{/snippet}

	{#snippet device({ answered })}
		{#if stage === 'mon'}
			<SecurityPage
				week={w}
				at={STEPS[step]}
				past={step}
				shownMethod={preview(METHODS, method, 'method')}
				shownCodes={preview(CODES, codes, 'codes')}
				shownRecovery={preview(w.recovery, recovery, 'recovery')}
				bind:removed
				{answered}
			/>
		{:else if stage === 'fri'}
			<LockScreen week={w} {out} recovery={setup.recovery} {attack} />
		{:else}
			<ActivityLog week={w} {rows} bind:tapped {answered} />
		{/if}
	{/snippet}

	{#snippet summary()}
		<div>
			<span class="label">Your weeks</span>
			<div class="weeks">
				{#each WEEKS as wk, i (wk.brand)}
					{@const r = results[i]}
					{#if r}
						<div class="wk" class:good={!r.inside || r.back !== 'form'}>
							<b>{wk.brand}</b>
							<span>{weekHeadline(r)}</span>
							<small>{LOCKEDOUT.attacks[r.level].name} · {r.mondayRight} of {STEPS.length} settings strong</small>
						</div>
					{/if}
				{/each}
			</div>
		</div>
	{/snippet}
</Session>

<style>
	.day {
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--accent) 80%, var(--fg));
	}
	.task {
		margin: 0;
		font-size: 0.95rem;
		line-height: 1.55;
	}
	.sub {
		margin: 0;
		font-size: 0.82rem;
		color: var(--fg-dim);
	}
	.context {
		display: flex;
		gap: 8px;
		margin: 0;
		padding: 10px 12px;
		border-radius: var(--radius-control);
		background: var(--surface-strong);
		font-size: 0.84rem;
		line-height: 1.5;
		color: var(--fg-muted);
	}
	.context :global(svg) {
		flex-shrink: 0;
		margin-top: 3px;
	}
	.label {
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.weeks {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
		margin-top: 8px;
	}
	.wk {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 10px 12px;
		border-radius: var(--radius-control);
		border: 1px solid color-mix(in srgb, var(--bad) 45%, var(--border));
		font-size: 0.84rem;
	}
	.wk.good {
		border-color: color-mix(in srgb, var(--good) 45%, var(--border));
	}
	.wk small {
		color: var(--fg-dim);
		font-size: 0.74rem;
	}
	@container player (max-width: 760px) {
		.weeks {
			grid-template-columns: 1fr;
		}
	}
</style>
