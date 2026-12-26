<script lang="ts">
	// Patch Priority (grades 11–12). Friday afternoon, twelve updates waiting,
	// room for five slots. The student ranks from the raw advisories, the
	// weekend plays out against whatever was left open, and Monday brings news
	// that changes the list, plus mitigations for when a patch won't fit. The
	// dashboard sorts by score by default, the way real ones do, because
	// learning to look past that column is the skill. The play is the Library
	// host's; the devices and the words are patch.yaml.
	//
	// Levels change the list around the same weekend. The list is fixed once
	// Friday starts, so each locked-in plan records whether every attack it
	// faces was covered, and the level that reaches sets the next play's list,
	// said in the debrief. Within level 2 and up, a clean Friday still earns a
	// tighter Monday.
	import { untrack } from 'svelte';
	import { Ladder, type Attempt } from '../../games/ladder.svelte.js';
	import Session from '../../Session.svelte';
	import { playOf } from '../../session/play.js';
	import type { RankStage } from '../../../minigames/rank/RankRound.svelte';
	import { Plan } from '../../../minigames/rank/plan.svelte.js';
	import PatchConsole from './PatchConsole.svelte';
	import PatchFriday from './PatchFriday.svelte';
	import PatchMonday from './PatchMonday.svelte';
	import PatchEvents, { type Status } from './PatchEvents.svelte';
	import PatchTakeaways from './PatchTakeaways.svelte';
	import { PATCH, type Device, type Exposure, type SortKey } from './patch.gen.js';

	const { friday: FRI, monday: MON } = PATCH;
	const byId = (id: string) => PATCH.devices.find((d) => d.id === id)!;
	const setupFor = (level: number) => ({
		level,
		name: PATCH.levelNames[level],
		...PATCH.levels[level],
		devices: PATCH.levels[level].devices.map(byId)
	});
	/** The four the weekend hits if left open; together they fill the window exactly. */
	const WEEKEND_HITS = PATCH.devices.filter((d) => d.weekend.hit).map((d) => d.id);
	const EXPOSURE_RANK: Record<Exposure, number> = { internet: 0, school: 1, offline: 2 };
	const byExposure = (a: Device, b: Device) =>
		EXPOSURE_RANK[a.exposure] - EXPOSURE_RANK[b.exposure] || b.score - a.score;
	const mitigationFor = (id: string) => MON.mitigations.find((m) => m.device === id);
	const units = (n: number) => `${n} ${n === 1 ? 'slot' : 'slots'}`;

	let { level: startAt, onanswer }: { level?: number; onanswer?: (a: Attempt) => void } = $props();
	// Read once: a new starting level remounts the game.
	// Level 2 is the original list, so a game opened with no level plays as before.
	const ladder = untrack(() => new Ladder('patch', { start: startAt ?? 2, onanswer }));
	let setup = $state.raw(setupFor(ladder.level));
	const DEVICES = $derived(setup.devices);
	// One step at most, so a clean short list leads to the full list, not the look-alikes.
	const nextLevel = $derived(Math.max(setup.level - 1, Math.min(setup.level + 1, ladder.level)));
	const COUNT_WORD: Record<number, string> = { 8: 'Eight', 12: 'Twelve', 14: 'Fourteen' };

	let stage = $state(0);
	const play = playOf(PATCH.plays);
	let hints = $state(0);
	let note = $state<{ ok: boolean; text: string } | null>(null);
	let hinted = $state<string | null>(null);
	let hintedIds: string[] = [];
	let sortKey = $state<SortKey>(untrack(() => setup.sort));
	let selected = $state<string | null>(null);

	const friday = new Plan<'patch'>(() => FRI.slots, (id) => byId(id).cost);
	const monday = new Plan<'patch' | 'mitigate'>(
		() => mondaySlots,
		(id, o) => (o === 'patch' ? byId(id).cost : 0)
	);
	const picks = $derived(friday.ids());

	const sorted = $derived.by(() => {
		const list = [...DEVICES];
		if (sortKey === 'score') list.sort((a, b) => b.score - a.score);
		else if (sortKey === 'exposure') list.sort(byExposure);
		else if (sortKey === 'exploited') list.sort((a, b) => Number(b.exploited) - Number(a.exploited) || b.score - a.score);
		else list.sort((a, b) => a.name.localeCompare(b.name));
		return list;
	});

	const fridayStopped = $derived(WEEKEND_HITS.filter((id) => picks.includes(id)).length);
	const fridayPerfect = $derived(fridayStopped === WEEKEND_HITS.length);
	// Adaptation: a clean Friday earns a tighter Monday, said out loud in the prompt.
	const tightened = $derived(fridayPerfect && setup.tightMonday);
	const mondaySlots = $derived(tightened ? MON.tightSlots : MON.slots);
	const incidents = $derived(WEEKEND_HITS.filter((id) => !picks.includes(id)));
	const mondayRows = $derived(
		DEVICES.filter((d) => !picks.includes(d.id) && !incidents.includes(d.id)).sort(byExposure)
	);
	const mondayPatches = $derived(monday.ids('patch'));
	const covered = (id: string) =>
		picks.includes(id) || monday.has(id, 'patch') || (monday.has(id, 'mitigate') && !!mitigationFor(id)?.stops);
	const mondayStopped = $derived(MON.threats.filter((t) => covered(t.id)).length);
	const totalStopped = $derived(fridayStopped + mondayStopped);
	const TOTAL = WEEKEND_HITS.length + MON.threats.length;
	const answer = (item: string, right: boolean, hint: boolean) => ladder.answer(item, right, hint, setup.level);

	const disruptions = $derived.by(() => {
		const out: string[] = [];
		for (const id of picks) {
			const r = byId(id).reboot;
			if (r) out.push(`Friday: ${r}.`);
		}
		if (stage < 3) return out;
		for (const id of mondayPatches) {
			const o = MON.outage[id];
			if (o) out.push(`Monday: ${o}.`);
		}
		for (const id of monday.ids('mitigate')) {
			const m = mitigationFor(id);
			if (m?.cost) out.push(`Monday: ${m.cost}`);
		}
		return out;
	});

	const mins = (t: string) => {
		const m = /^(Sat|Sun|Mon) (\d+):(\d+) (AM|PM)$/.exec(t);
		if (!m) return 1e9;
		const h = (Number(m[2]) % 12) + (m[4] === 'PM' ? 12 : 0);
		return ['Sat', 'Sun', 'Mon'].indexOf(m[1]) * 1440 + h * 60 + Number(m[3]);
	};
	const weekendRows = $derived(
		[...DEVICES]
			.sort((a, b) => Number(b.weekend.hit) - Number(a.weekend.hit) || mins(a.weekend.t) - mins(b.weekend.t))
			.map((d) => {
				const p = picks.includes(d.id);
				const status: Status = d.weekend.hit ? (p ? 'stopped' : 'hit') : p ? 'patched' : 'quiet';
				return { d, status, text: p ? d.weekend.closed : d.weekend.open, when: d.weekend.t, why: d.weekend.why };
			})
	);
	function how(id: string) {
		if (picks.includes(id)) return 'Patched Friday';
		if (monday.has(id, 'patch')) return 'Patched this morning';
		const m = mitigationFor(id);
		if (monday.has(id, 'mitigate') && m) return m.label;
		return 'Left open';
	}
	const mondayReport = $derived(
		MON.threats.map((t) => {
			const ok = covered(t.id);
			const m = mitigationFor(t.id);
			const viaMitigation = !picks.includes(t.id) && monday.has(t.id, 'mitigate') && m;
			return {
				d: byId(t.id),
				status: (ok ? 'stopped' : 'hit') as Status,
				when: t.t,
				text: ok ? t.closed : t.open,
				why: viaMitigation ? `${m.label}: ${m.note}` : ok ? `${how(t.id)}.` : t.why
			};
		})
	);
	const wasted = $derived(
		monday
			.ids('mitigate')
			.map((id) => mitigationFor(id)!)
			.filter((m) => !m.stops)
			.map((m) => `${m.label}: ${m.cost} ${m.note}`)
	);

	const lower = (s: string) => s[0].toLowerCase() + s.slice(1);
	const listed = (ids: string[]) => {
		const names = ids.map((id) => lower(byId(id).name));
		return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
	};
	const say = (ok: boolean, text: string) => (note = { ok, text });

	function toggle(id: string) {
		const d = byId(id);
		if (!friday.choose(id, 'patch'))
			return say(false, `${d.name} needs ${units(d.cost)} and you have ${friday.free} left. Take something out first.`);
		if (friday.has(id) && hinted === id) hinted = null;
		note = null;
	}
	function choose(id: string, kind: 'patch' | 'mitigate') {
		if (!monday.choose(id, kind))
			return say(
				false,
				`That patch needs ${units(byId(id).cost)} and you have ${monday.free} left. Take one out, or look for a mitigation.`
			);
		if (monday.has(id) && hinted === id) hinted = null;
		note = null;
	}

	function hint() {
		hints += 1;
		if (stage === 0) {
			const id = WEEKEND_HITS.find((h) => !picks.includes(h));
			if (!id) return say(true, 'Everything the weekend will reach is in your window. Run the weekend.');
			hinted = id;
			hintedIds.push(id);
			selected = id;
			const spare = picks.find((p) => !WEEKEND_HITS.includes(p));
			if (friday.short(id, 'patch') > 0 && spare)
				return say(
					true,
					`${FRI.hints[id]} To make room, take out the ${lower(byId(spare).name)}. ${byId(spare).weekend.why}`
				);
			return say(true, FRI.hints[id] ?? '');
		}
		const t = MON.threats.find((x) => !covered(x.id));
		if (!t) return say(true, 'Every risk for today is covered. Lock it in.');
		hinted = t.id;
		hintedIds.push(t.id);
		const spare = mondayPatches.find((p) => !MON.threats.some((x) => x.id === p));
		if (t.id === 'pay' && monday.short(t.id, 'patch') > 0) {
			const swap = spare ?? mondayPatches.find((p) => p !== 'pay' && mitigationFor(p)?.stops);
			if (swap)
				return say(
					true,
					`${MON.hints.pay} Free up the slots from the ${lower(byId(swap).name)}${mitigationFor(swap)?.stops ? ' and use its mitigation instead' : ''}.`
				);
		}
		say(true, MON.hints[t.id] ?? '');
	}

	function lockIn(s: number) {
		if (s === 0) for (const id of WEEKEND_HITS) answer(`fri-${id}`, picks.includes(id), hintedIds.includes(id));
		else for (const t of MON.threats) answer(`mon-${t.id}`, covered(t.id), hintedIds.includes(t.id));
	}
	function cleared() {
		note = null;
		hinted = null;
		selected = null;
	}
	function restart() {
		hintedIds = [];
		// The next play's list is the level this one reached.
		const next = nextLevel;
		ladder.reset(next);
		setup = setupFor(next);
		stage = 0;
		cleared();
		hints = 0;
		friday.clear();
		monday.clear();
		sortKey = setup.sort;
	}

	const topScore = $derived.by(() => {
		const out: string[] = [];
		let left = FRI.slots;
		for (const d of [...DEVICES].sort((a, b) => b.score - a.score)) {
			if (d.cost <= left) {
				out.push(d.id);
				left -= d.cost;
			}
		}
		return out;
	});
	const topScoreStops = $derived(topScore.filter((id) => WEEKEND_HITS.includes(id)).length);
	const pickedTraps = $derived(picks.filter((id) => FRI.traps.includes(id)));
	const SORTS = $derived(
		(
			[
				['score', 'Severity'],
				['exposure', 'Exposure'],
				['exploited', 'Attacks seen'],
				['name', 'Name']
			] as [SortKey, string][]
		).filter(([k]) => k !== 'exposure' || setup.exposureColumn)
	);
	const CRUMBS = $derived([
		`Updates waiting · ${DEVICES.length} devices`,
		'Security events · Sat–Sun',
		`Updates waiting · ${mondayRows.length} devices`,
		'Security events · Monday'
	]);

	const stages = $derived<RankStage[]>([
		{
			kind: 'plan',
			prompt: `Friday, 2:00 PM. ${COUNT_WORD[DEVICES.length] ?? DEVICES.length} devices have updates waiting, and Northfield IT has room for ${FRI.slots} slots before the weekend. Pick what to fix first.`,
			plan: friday,
			label: `Friday window · ${FRI.window}`,
			show: (id) => ({ icon: byId(id).icon, name: byId(id).name, sub: units(byId(id).cost) }),
			onremove: toggle,
			empty: 'Nothing picked yet.',
			full: 'Window full.',
			foot: 'Click a device to read its advisory. Sort by any column.',
			lock: 'Lock in and run the weekend'
		},
		{
			kind: 'outcome',
			label: 'The weekend',
			tally: [
				{ value: fridayStopped, label: 'attacks stopped', tone: 'good' },
				{ value: incidents.length, label: 'got through', tone: 'bad' },
				{ value: DEVICES.length - WEEKEND_HITS.length, label: 'devices nothing tried' }
			],
			sections: [{ label: 'Cost to the school', lines: disruptions }],
			verdict: {
				ok: fridayPerfect,
				title: fridayPerfect
					? `All ${WEEKEND_HITS.length} weekend attacks stopped.`
					: `${incidents.length} of ${WEEKEND_HITS.length} weekend attacks got through.`,
				text: fridayPerfect
					? 'You fixed what was reachable and already under attack, and let the offline 9.8 wait. Monday brings new news.'
					: pickedTraps.length
						? `Every hit was reachable and already under attack. Your slots on the ${listed(pickedTraps)} went to flaws nothing tried this weekend.`
						: 'Every hit was reachable and already under attack. Northfield IT is cleaning those up; Monday is a fresh plan.',
				next: 'Next: Monday morning'
			}
		},
		{
			kind: 'plan',
			prompt: `Monday, 7:00 AM. Here’s what changed since Friday. You have ${mondaySlots} slots before lunch${tightened ? ', one fewer than usual: Friday went cleanly, so Monday is tighter' : ''}. Patch, mitigate or leave each one.`,
			plan: monday,
			label: 'Monday · before lunch',
			show: (id, o) => ({
				icon: o === 'patch' ? 'download' : 'shield',
				name: byId(id).name,
				sub: o === 'patch' ? 'Patch' : (mitigationFor(id)?.label ?? '')
			}),
			empty: 'Nothing planned yet.',
			full: 'Slots full.',
			sections: [
				{
					label: 'Cleanup underway',
					lines: incidents.map((id) => `${byId(id).name}: Northfield IT is rebuilding and patching it today.`)
				}
			],
			lock: 'Lock in Monday’s plan'
		},
		{
			kind: 'outcome',
			label: 'Monday',
			tally: [
				{ value: mondayStopped, label: 'attacks stopped', tone: 'good' },
				{ value: MON.threats.length - mondayStopped, label: 'got through', tone: 'bad' }
			],
			sections: [{ label: 'Cost to the school', lines: disruptions }],
			verdict: {
				ok: mondayStopped === MON.threats.length,
				title:
					mondayStopped === MON.threats.length
						? 'Nothing got in on Monday.'
						: `${MON.threats.length - mondayStopped} of ${MON.threats.length} Monday attacks got through.`,
				text:
					mondayStopped === MON.threats.length
						? 'You re-planned from the news, and covered what you couldn’t patch.'
						: 'Each one was reachable today and under attack. A mitigation can buy time when a patch won’t fit.',
				next: 'See your debrief'
			}
		}
	]);
</script>

<Session
	{ladder}
	{play}
	rank={{
		stages: () => stages,
		kicker: () => `${play.stages[0].kicker} · Level ${setup.level}: ${setup.name}`,
		stats: () => [
			{ label: 'Stage', value: `${Math.min(stage + 1, stages.length)}/${stages.length}` },
			{ label: 'Slots', value: stage < 2 ? `${friday.used}/${FRI.slots}` : `${monday.used}/${mondaySlots}` },
			{ label: 'Stopped', value: `${stage >= 3 ? totalStopped : stage >= 1 ? fridayStopped : 0}/${TOTAL}` },
			{ label: 'Hints', value: String(hints) }
		],
		onstage: (s) => {
			stage = s;
			cleared();
		},
		onlock: lockIn,
		onstart: restart,
		note: () => note,
		onhint: hint
	}}
	debrief={{
		score: () => totalStopped,
		line: () =>
			`Weekend: ${fridayStopped} of ${WEEKEND_HITS.length} stopped · Monday: ${mondayStopped} of ${MON.threats.length} · ${disruptions.length} ${disruptions.length === 1 ? 'disruption' : 'disruptions'} · ${hints} ${hints === 1 ? 'hint' : 'hints'} · Next: level ${nextLevel}, ${PATCH.levelNames[nextLevel].toLowerCase()}`
	}}
>
	{#snippet board(s)}
		<PatchConsole crumb={CRUMBS[s]}>
			{#if s === 0}
				<PatchFriday
					devices={sorted}
					plan={friday}
					window={FRI.window}
					exposureColumn={setup.exposureColumn}
					sorts={SORTS}
					bind:sortKey
					bind:selected
					{hinted}
					ontoggle={toggle}
				/>
			{:else if s === 1}
				<PatchEvents rows={weekendRows} />
			{:else if s === 2}
				<PatchMonday devices={mondayRows} plan={monday} {hinted} onchoose={choose} />
			{:else}
				<PatchEvents rows={mondayReport} {wasted} />
			{/if}
		</PatchConsole>
	{/snippet}
	{#snippet summary()}
		<PatchTakeaways plan={listed(topScore)} stops={topScoreStops} hits={WEEKEND_HITS.length} stopped={fridayStopped} />
	{/snippet}
</Session>
