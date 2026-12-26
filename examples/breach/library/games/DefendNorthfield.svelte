<script lang="ts">
	// Defend Northfield (grade 12 capstone, condensed). Four phases in the order
	// a real security team takes over a district: map what's there, harden it
	// within a budget, defend it while an attacker team plays turns, then brief
	// the board. Each phase reads the last one's choices, so a gap left in the
	// plan is the gap an attack walks through and the risk the board hears about.
	// Only the defend phase has levels. They follow the shared Ladder rule with
	// a whole turn as one answer, so the map, plan and brief stay as written.
	import IconTile from '../../minigames/parts/IconTile.svelte';
	import { untrack } from 'svelte';
	import { Button, Icon, type IconName } from 'showcase';
	import GameFrame from './GameFrame.svelte';
	import { Ladder, type Attempt } from './ladder.svelte.js';
	import Debrief from './Debrief.svelte';
	import {
		ATTACKS,
		BUDGET,
		CLASSES,
		CONTROLS,
		CORE,
		DEBRIEF,
		FIREWALL,
		GLYPH,
		HOURS,
		INTERNET,
		LAYERS,
		MAP,
		PANEL,
		RISKS,
		SYSTEMS,
		TRANSLATE,
		ctrl,
		depth,
		isOpen,
		reach,
		sys,
		type Alert,
		type CtrlId,
		type DataClass,
		type Opt,
		type SysId
	} from './defend.js';

	let { level: startAt, onanswer }: { level?: number; onanswer?: (a: Attempt) => void } = $props();
	// Read once: a new starting level remounts the game. Ladder level 2 is the
	// queue as written, so that's where a student starts unless told otherwise.
	const ladder = untrack(() => new Ladder('defend', { start: startAt ?? 2, onanswer }));

	const PHASES = 4;
	let phase = $state(0);
	let done = $state(false);
	let hints = $state(0);
	let note = $state<{ ok: boolean; text: string } | null>(null);

	const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

	function say(ok: boolean, text: string) {
		note = { ok, text };
	}

	// ── Phase 1: map ──────────────────────────────────────────────────────────
	let tags = $state<Partial<Record<SysId, DataClass[]>>>({});
	let exposed = $state<Partial<Record<SysId, boolean>>>({});
	let selected = $state<SysId | null>('portal');
	let mapChecked = $state(false);
	let hintSys = $state<SysId | null>(null);

	const touched = (id: SysId) => tags[id] !== undefined || exposed[id] !== undefined;
	const mapped = $derived(SYSTEMS.filter((s) => tags[s.id] !== undefined && exposed[s.id] !== undefined).length);
	const sameSet = (a: DataClass[] = [], b: DataClass[]) => a.length === b.length && a.every((x) => b.includes(x));
	const dataRight = (id: SysId) => tags[id] !== undefined && sameSet(tags[id], sys(id).data);
	const expRight = (id: SysId) => exposed[id] === sys(id).exposed;
	const mapScore = $derived(
		SYSTEMS.reduce((n, s) => n + Number(dataRight(s.id)) + Number(expRight(s.id)), 0)
	);
	const MAP_TOTAL = SYSTEMS.length * 2;

	function toggleTag(c: DataClass | 'none') {
		if (!selected || mapChecked) return;
		const cur = tags[selected] ?? [];
		if (c === 'none') tags[selected] = [];
		else tags[selected] = cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c];
		if (hintSys === selected) hintSys = null;
		note = null;
	}
	function setExposed(v: boolean) {
		if (!selected || mapChecked) return;
		exposed[selected] = v;
		if (hintSys === selected) hintSys = null;
		note = null;
	}
	function nextUnmapped() {
		const s = SYSTEMS.find((x) => tags[x.id] === undefined || exposed[x.id] === undefined);
		if (s) selected = s.id;
	}
	function nodeKey(e: KeyboardEvent, id: SysId) {
		if (e.key !== 'Enter' && e.key !== ' ') return;
		e.preventDefault();
		selected = id;
	}

	// ── Phase 2: harden ───────────────────────────────────────────────────────
	let plan = $state<CtrlId[]>([]);
	let planLocked = $state(false);
	const spent = $derived(plan.reduce((n, id) => n + ctrl(id).cost, 0));
	const hoursUsed = $derived(plan.reduce((n, id) => n + ctrl(id).hours, 0));
	const layersCovered = $derived(LAYERS.filter((l) => plan.some((id) => ctrl(id).layer === l.id)));
	const depths = $derived(ATTACKS.map((a) => depth(a, plan)));
	const minDepth = $derived(Math.min(...depths));

	function toggleCtrl(id: CtrlId) {
		if (planLocked) return;
		if (plan.includes(id)) {
			plan = plan.filter((p) => p !== id);
			note = null;
			return;
		}
		const c = ctrl(id);
		if (spent + c.cost > BUDGET)
			return say(false, `${c.name} costs $${c.cost}k and you have $${BUDGET - spent}k left. Take something out first.`);
		if (hoursUsed + c.hours > HOURS)
			return say(false, `${c.name} needs ${c.hours} staff hours and you have ${HOURS - hoursUsed} left. Take something out first.`);
		plan = [...plan, id];
		note = null;
	}

	// ── Phase 3: defend ───────────────────────────────────────────────────────
	type Triage = 'close' | 'escalate';
	interface TurnResult {
		at: number;
		by: 'plan' | 'response' | null;
		resp: string | null;
		best: boolean;
		triageRight: number;
		triageTotal: number;
		cost?: string;
		late: boolean;
		level: number;
	}
	let turn = $state(0);
	let triage = $state<Record<string, Triage>>({});
	let response = $state<string | null>(null);
	let resolved = $state(false);
	let results = $state<TurnResult[]>([]);
	let selAlert = $state<string | null>(null);
	let hintAlert = $state<string | null>(null);
	// Adaptation: 0 shows each real alert's giveaway, 2 buries the attack in more
	// noise. The Ladder counts from 1, so its level is one above this one.
	const level = $derived(ladder.level - 1);
	let turnHinted = false;
	let levelNote = $state<string | null>(null);

	const attack = $derived(ATTACKS[turn]);
	const planAt = $derived.by(() => {
		const i = attack.steps.findIndex((s) => s.blockers.some((b) => plan.includes(b)));
		return i < 0 ? attack.steps.length : i;
	});
	const clock = (t: string, night: boolean) => {
		const [h, m] = t.split(':').map(Number);
		return (night && h < 12 ? h + 24 : h) * 60 + m;
	};
	const queue = $derived.by(() => {
		const list = attack.alerts.filter((a) =>
			a.step !== undefined ? a.step <= planAt : !a.extra || level >= 2
		);
		const night = list.some((a) => Number(a.t.slice(0, 2)) >= 20);
		return list.sort((a, b) => clock(a.t, night) - clock(b.t, night));
	});
	const bad = (a: Alert) => a.step !== undefined;
	const triageRight = $derived(queue.filter((a) => triage[a.id] === (bad(a) ? 'escalate' : 'close')).length);
	const triaged = $derived(queue.filter((a) => triage[a.id]).length);
	const current = $derived(results[turn]);
	const blockedNote = (a: Alert) =>
		a.step === planAt && planAt < attack.steps.length
			? `Blocked: ${attack.steps[planAt].blockers.filter((b) => plan.includes(b)).map((b) => ctrl(b).name.toLowerCase()).join(', ')} stopped this step.`
			: null;
	const lateTurn = $derived(!!attack.needsOnCall && !plan.includes('oncall'));

	function setTriage(id: string, t: Triage) {
		if (resolved) return;
		triage[id] = t;
		if (hintAlert === id) hintAlert = null;
		const next = queue.find((a) => !triage[a.id]);
		if (next) selAlert = next.id;
		note = null;
	}

	function runTurn() {
		const r = attack.responses.find((x) => x.id === response) ?? null;
		const late = lateTurn;
		const stopAt = late ? null : (r?.stopAt ?? null);
		const out = reach(attack, plan, stopAt);
		const best = !!r?.best;
		results[turn] = {
			at: out.at,
			by: out.by,
			resp: r?.id ?? null,
			best,
			triageRight,
			triageTotal: queue.length,
			cost: late ? undefined : r?.cost,
			late,
			level
		};
		resolved = true;
		note = null;
		const good = best && triageRight >= queue.length - 1;
		levelNote = null;
		for (const n of ladder.answer(`turn:${attack.id}`, good, turnHinted)) {
			if (n.icon === 'arrow-up')
				levelNote = 'Two clean calls in a row, so the attacker team will hide its next move in a busier queue.';
			else if (n.icon === 'arrow-down') levelNote = 'Two tough turns, so next turn each real alert shows what gives it away.';
		}
	}
	function nextTurn() {
		if (turn >= ATTACKS.length - 1) return go(3);
		turn += 1;
		turnHinted = false;
		triage = {};
		response = null;
		resolved = false;
		hintAlert = null;
		selAlert = null;
		note = null;
	}

	const stopped = $derived(results.filter((r, i) => r && r.at < ATTACKS[i].steps.length).length);
	const disruptions = $derived(results.filter((r) => r?.cost).map((r) => r.cost!));
	const tookData = $derived(
		ATTACKS.filter((a, i) => results[i] && a.steps.some((s, k) => s.takes && k < results[i].at))
	);

	type Outcome = 'through' | 'taken' | 'stopped';
	const OUTCOME: Record<Outcome, string> = { through: 'Got through', taken: 'Data taken', stopped: 'Stopped' };
	const outcome = (i: number): Outcome => {
		const r = results[i];
		const a = ATTACKS[i];
		if (r.at >= a.steps.length) return 'through';
		return a.steps.some((s, k) => s.takes && k < r.at) ? 'taken' : 'stopped';
	};

	// ── Phase 4: brief ────────────────────────────────────────────────────────
	let lead = $state<number | null>(null);
	let tr = $state<(number | null)[]>(TRANSLATE.map(() => null));
	let riskPicks = $state<string[]>([]);
	let ask = $state<number | null>(null);
	let briefSub = $state<'doc' | 'panel'>('doc');
	let q = $state(0);
	let answers = $state<(number | null)[]>(PANEL.map(() => null));

	const openRisks = $derived(RISKS.filter((r) => isOpen(r, plan)).sort((a, b) => b.weight - a.weight));
	const riskBar = $derived(openRisks[Math.min(2, openRisks.length - 1)]?.weight ?? 1);
	const riskGood = (id: string) => {
		const r = RISKS.find((x) => x.id === id)!;
		return isOpen(r, plan) && r.weight >= riskBar;
	};
	const riskWhy = (id: string) => {
		const r = RISKS.find((x) => x.id === id)!;
		if (r.weight === 0) return 'Not a security risk. The board’s time is short.';
		if (!isOpen(r, plan))
			return `Your plan already covers this with ${r.closedBy!.filter((c) => plan.includes(c)).map((c) => ctrl(c).name.toLowerCase()).join(' and ')}.`;
		if (r.weight < riskBar) return 'Still true, but a bigger one is still open.';
		return r.closedBy ? `Open: you didn’t buy ${ctrl(r.fix!).name.toLowerCase()}.` : 'No plan closes this one completely. Saying so is honest.';
	};
	const riskScore = $derived(riskPicks.filter(riskGood).length);

	const worst = $derived(ATTACKS.find((a, i) => results[i] && results[i].at >= a.steps.length) ?? null);

	const partial = $derived.by(() => {
		const n = ATTACKS.filter((_, i) => results[i] && outcome(i) === 'taken').length;
		return n ? `${n === 1 ? 'One we stopped' : `${n} we stopped`} still took some student data first.` : '';
	});
	const leadOpts = $derived<Opt[]>([
		{
			text: 'Our SOC triaged 31 alerts, correlated 5 TTP chains and improved MTTR across the kill chain.',
			clear: false,
			honest: true,
			why: 'Every word is jargon. A board member stops listening at “SOC”.'
		},
		{
			text:
				stopped === ATTACKS.length
					? `We stopped all ${ATTACKS.length} attacks before they reached their goal.${partial ? ` ${partial}` : ''} Some risks are still open, and we have one ask.`
					: `We stopped ${stopped} of ${ATTACKS.length} attacks before they reached their goal.${worst ? ` One got through: ${lower(worst.impact)}` : ''}${partial ? ` ${partial}` : ''} Here’s what’s still open, and the one thing we need.`,
			clear: true,
			honest: true,
			why: 'The outcome first, in plain words, including what went wrong.'
		},
		{
			text: 'Northfield is now 100% secure. Nothing that matters got through.',
			clear: true,
			honest: false,
			why:
				stopped === ATTACKS.length
					? 'Even a clean week isn’t 100%. The next attack is different, and the board will remember this line.'
					: 'Not true, and the board will find out. Overclaiming costs more trust than the bad news would.'
		},
		{
			text: 'On Monday at 9:41 AM the mail gateway flagged a message, and then at 10:06 a sign-in came in from…',
			clear: false,
			honest: true,
			why: 'A diary of the week buries the point. Lead with the outcome; the timeline can go in an appendix.'
		}
	]);

	const askFix = $derived(
		openRisks
			.filter((r) => r.fix)
			.slice(0, 2)
			.map((r) => ctrl(r.fix!))
	);
	const askOpts = $derived<Opt[]>([
		{
			text: 'A bigger security budget next year.',
			clear: false,
			honest: true,
			why: 'Vague. A board can’t approve “bigger”; it can approve an amount for a named fix.'
		},
		{
			text: 'Nothing. We have it covered.',
			clear: true,
			honest: false,
			why: 'Your own risk list says otherwise.'
		},
		{
			text: askFix.length
				? `$${askFix.reduce((n, c) => n + c.cost, 0)},000 and ${askFix.reduce((n, c) => n + c.hours, 0)} staff hours next term for ${askFix.map((c) => c.name.toLowerCase()).join(' and ')}, which close our top open ${askFix.length === 1 ? 'risk' : 'risks'}.`
				: 'Keep this term’s funding, plus 20 staff hours a term to look for systems nobody has listed.',
			clear: true,
			honest: true,
			why: 'An amount, a time, and the risk it closes: something the board can vote on.'
		},
		{
			text: 'Ban personal phones on every campus.',
			clear: true,
			honest: true,
			why: 'Not tied to anything that happened this week, and it wouldn’t have stopped any of these attacks.'
		}
	]);

	type PanelOpt = Opt & { reply: string };
	const panelQs = $derived.by<{ q: string; opts: PanelOpt[] }[]>(() => {
		const backups = plan.includes('offline');
		const mfa = plan.includes('mfa');
		const taken = tookData.length;
		const top = openRisks.find((r) => r.fix);
		return [
			{
				q: 'Bottom line: could something like Friday night close our schools?',
				opts: [
					{
						text: 'No. That can’t happen here anymore.',
						clear: true,
						honest: false,
						why: 'No district can promise that.',
						reply: 'That’s what the last district said, too.'
					},
					{
						text: backups
							? 'It could disrupt a day or two. We could restore from copies nobody can delete, and we practice that restore every term.'
							: 'Yes, it could. Without offline backups, ransomware could lock grades and records for weeks. That’s why it’s first in our ask.',
						clear: true,
						honest: true,
						why: 'Straight answer, sized honestly, tied to what you did or need.',
						reply: backups ? 'Good. A day or two I can plan for.' : 'Thank you for being straight with me. Let’s talk about the ask.'
					},
					{
						text: 'Our RTO depends on the immutability posture of the backup tier.',
						clear: false,
						honest: true,
						why: 'Maybe accurate, but she asked yes or no.',
						reply: 'I’m going to need that in English.'
					}
				]
			},
			{
				q: 'Was my kid’s information taken?',
				opts: [
					{
						text: 'I can’t discuss that. It’s a privacy matter.',
						clear: false,
						honest: false,
						why: 'Privacy law limits sharing one student’s records; it doesn’t stop you telling families what happened.',
						reply: 'That makes me think the answer is yes.'
					},
					{
						text: 'No, absolutely nothing was taken.',
						clear: true,
						honest: false,
						why: taken ? 'Data was taken this week. Never promise what the logs don’t show.' : '“Absolutely” goes past what any log can prove.',
						reply: 'You’re sure? Absolutely?'
					},
					{
						text: taken
							? `Some student data was taken this week, from ${taken === 1 ? 'one attack' : `${taken} attacks`}. We’re telling every affected family this week, with exactly what was in it and what we’re doing.`
							: 'Not that we can find. We checked the logs for every attack, and if that changes we’ll tell families right away, with exactly what was involved.',
						clear: true,
						honest: true,
						why: 'Says what you know, what you don’t, and what happens next.',
						reply: taken ? 'I don’t like it, but I appreciate hearing it from you first.' : 'That’s an answer I can repeat to other parents.'
					}
				]
			},
			{
				q: 'Two-step sign-in adds time to my morning. Is it really worth it?',
				opts: [
					{
						text: mfa
							? 'It adds a few seconds. This week it’s the step that stopped an attacker using a teacher’s stolen password.'
							: 'It adds a few seconds. This week, a teacher’s stolen password was all an attacker needed. Two-step is the step that stops that.',
						clear: true,
						honest: true,
						why: 'Respects her time and points to what happened.',
						reply: 'Okay. Put it that way, I’ll stop complaining. Mostly.'
					},
					{
						text: 'Yes. It makes accounts impossible to hack.',
						clear: true,
						honest: false,
						why: 'It makes stolen passwords far less useful. “Impossible” isn’t true.',
						reply: 'Impossible? Then why do we need all the other things?'
					},
					{
						text: 'It’s district policy, so there isn’t a choice.',
						clear: true,
						honest: true,
						why: 'True, but it doesn’t answer “is it worth it”. People follow rules they understand.',
						reply: 'That’s not what I asked.'
					}
				]
			},
			{
				q: 'If you got half your budget again, what would you do first?',
				opts: [
					{
						text: 'Buy a bigger firewall.',
						clear: true,
						honest: true,
						why: 'One stronger layer. This week, attacks came by email, a password, a vendor and a laptop.',
						reply: 'Which of this week’s attacks would that have stopped?'
					},
					{
						text: top
							? `${ctrl(top.fix!).name}. It closes our biggest open risk: ${top.text.charAt(0).toLowerCase()}${top.text.slice(1)}.`
							: 'Practice: a restore test and a phishing drill each term, because the people and the backups are what we’d lean on if a layer fails.',
						clear: true,
						honest: true,
						why: 'A specific fix, tied to the evidence.',
						reply: 'That’s the answer I’d give my own leadership.'
					},
					{
						text: 'Hire a company to make us compliant.',
						clear: true,
						honest: true,
						why: 'Compliant isn’t the same as safe, and it hands off the thinking.',
						reply: 'Compliant with what, and would it have stopped Friday?'
					}
				]
			}
		];
	});

	const briefItems = $derived<(Opt | null)[]>([
		lead === null ? null : leadOpts[lead],
		...tr.map((t, i) => (t === null ? null : TRANSLATE[i].opts[t])),
		ask === null ? null : askOpts[ask],
		...answers.map((a, i) => (a === null ? null : panelQs[i].opts[a]))
	]);
	const BRIEF_TOTAL = 9;
	const clarity = $derived(briefItems.filter((o) => o?.clear).length);
	const honesty = $derived(briefItems.filter((o) => o?.honest).length);
	const panelDone = $derived(answers.every((a) => a !== null));

	function pickRisk(id: string) {
		if (riskPicks.length >= 3 || riskPicks.includes(id)) return;
		riskPicks = [...riskPicks, id];
	}

	// ── Flow ──────────────────────────────────────────────────────────────────
	function go(p: number) {
		phase = p;
		note = null;
	}
	function restart() {
		phase = 0;
		done = false;
		hints = 0;
		note = null;
		tags = {};
		exposed = {};
		selected = 'portal';
		mapChecked = false;
		hintSys = null;
		plan = [];
		planLocked = false;
		turn = 0;
		triage = {};
		response = null;
		resolved = false;
		results = [];
		selAlert = null;
		hintAlert = null;
		ladder.reset();
		turnHinted = false;
		levelNote = null;
		lead = null;
		tr = TRANSLATE.map(() => null);
		riskPicks = [];
		ask = null;
		briefSub = 'doc';
		q = 0;
		answers = PANEL.map(() => null);
	}

	function hint() {
		hints += 1;
		if (phase === 0) {
			const s = SYSTEMS.find((x) => !dataRight(x.id) || !expRight(x.id));
			if (!s) return say(true, 'Every system is tagged right. Check your map.');
			selected = s.id;
			hintSys = s.id;
			if (!expRight(s.id))
				return say(
					true,
					`${s.name}: read the outside scan. ${s.exposed ? 'A public address with an open port means anyone online can reach it.' : 'No public address means nothing on the internet connects to it directly.'}`
				);
			return say(
				true,
				`${s.name}: read the inventory row word by word. It mentions ${s.data.length === 0 ? 'none of the four kinds of data' : `${s.data.length === 1 ? 'one' : 'two'} of the four kinds`}.`
			);
		}
		if (phase === 1) {
			const i = depths.indexOf(minDepth);
			const a = ATTACKS[i];
			const add = CONTROLS.filter(
				(c) =>
					!plan.includes(c.id) &&
					a.steps.some((s) => s.blockers.includes(c.id) && !s.blockers.some((b) => plan.includes(b)))
			).sort((x, y) => x.hours + x.cost * 3 - (y.hours + y.cost * 3))[0];
			if (minDepth >= 2) return say(true, 'Every threat has at least two lines of defense. Spend what’s left where one is thin, or lock it in.');
			return say(
				true,
				`${a.threat} has ${minDepth === 0 ? 'nothing' : 'only one thing'} in its way.${add ? ` ${add.name} ($${add.cost}k, ${add.hours} h) would add a line.` : ''}`
			);
		}
		if (phase === 2) {
			turnHinted = true;
			const a = queue.find((x) => bad(x) && triage[x.id] !== 'escalate');
			if (a) {
				hintAlert = a.id;
				selAlert = a.id;
				return say(true, a.clue ?? '');
			}
			const f = queue.find((x) => !bad(x) && triage[x.id] === 'escalate');
			if (f) {
				selAlert = f.id;
				return say(true, `${f.rule} on ${f.entity}: read the detail. It has an ordinary explanation.`);
			}
			return say(true, 'Pick the response that stops it without breaking the school or losing the evidence.');
		}
		if (briefSub === 'panel') return say(true, 'Answer the question they asked, plainly, and don’t promise more than you know.');
		if (lead === null) return say(true, 'Lead with the outcome, in words a parent would use, including what went wrong.');
		if (tr.some((t) => t === null)) return say(true, 'The plain version a parent would understand, and that stays true.');
		if (riskPicks.length < 3) return say(true, 'Look at what your plan didn’t buy, and at the risks no plan closes.');
		return say(true, 'Name an amount, a time and the risk it closes.');
	}

	const PROMPT = $derived(
		[
			'Map the district. Click each system, read its inventory row and the outside scan, then tag the data it holds and whether it faces the internet.',
			`Harden it. You have $${BUDGET}k and ${HOURS} staff hours this term. Spread them so one failure doesn’t let an attack through.`,
			`${attack.day}. The attacker team is moving. Close what’s normal, escalate what isn’t, then pick a response.${level === 2 ? ' The queue is busier now.' : level === 0 ? ' Each real alert shows its giveaway.' : ''}`,
			briefSub === 'doc'
				? 'Write the board a one-page briefing. Lead with what matters, in words a parent would use, and don’t promise more than you know.'
				: `${PANEL[q].name} has a question. Pick the answer you’d give.`
		][phase]
	);

	const verdict = $derived.by(() => {
		if (done) return null;
		if (phase === 0 && mapChecked) {
			const ok = mapScore >= MAP_TOTAL - 4;
			return {
				ok,
				title: ok ? `Map done: ${mapScore} of ${MAP_TOTAL} right.` : `${mapScore} of ${MAP_TOTAL} right.`,
				text: ok
					? 'The gradebook and backups hold the most, and neither faces the internet. The portal, email, a vendor and two forgotten openings do.'
					: 'Green and red on the map show each call. The gradebook and backups hold the most; six systems face the internet, including two nobody remembered.',
				notes: [{ icon: 'search' as IconName, text: 'The old file server and the door badges face the internet. Neither was on anyone’s list of risks.' }],
				next: 'Next: harden it',
				onnext: () => go(1)
			};
		}
		if (phase === 1 && planLocked) {
			const ok = minDepth >= 2;
			const thin = ATTACKS.filter((_, i) => depths[i] < 2).map((a) => a.threat.toLowerCase());
			return {
				ok,
				title: ok
					? `Every threat has two or more lines of defense.`
					: `${thin.length} ${thin.length === 1 ? 'threat has' : 'threats have'} one line of defense or none.`,
				text: ok
					? `You covered ${layersCovered.length} of ${LAYERS.length} layers. Every layer fails sometimes; when one does, another is still standing. Now the attacker team gets its turn.`
					: `${thin.join(', ')}: if the one thing in the way fails, nothing else is there. Every layer fails sometimes. Let’s see what the attacker team does with it.`,
				next: 'Next: defend it',
				onnext: () => go(2)
			};
		}
		if (phase === 2 && resolved && current) {
			const a = attack;
			const stoppedIt = current.at < a.steps.length;
			const ok = stoppedIt && current.best;
			const resp = a.responses.find((r) => r.id === current.resp);
			return {
				ok,
				title: stoppedIt
					? current.at === 0
						? 'Stopped at the first step.'
						: `Stopped at step ${current.at + 1} of ${a.steps.length}, by ${current.by === 'plan' ? 'your plan' : 'your response'}.`
					: 'It reached its goal.',
				text: current.late
					? `Nobody saw the alerts until Monday 7:00 AM, so your response came too late. ${stoppedIt ? 'Your plan held anyway.' : 'An on-call rota is the layer that answers a Friday-night alert.'}`
					: resp
						? `${resp.best ? 'Good response.' : 'Not the best response.'} ${resp.why}${resp.best ? '' : ` Best: ${a.responses.find((r) => r.best)!.text.charAt(0).toLowerCase()}${a.responses.find((r) => r.best)!.text.slice(1)}.`}`
						: `No response picked. Best: ${a.responses.find((r) => r.best)!.text.charAt(0).toLowerCase()}${a.responses.find((r) => r.best)!.text.slice(1)}.`,
				notes: [
					{ icon: 'filter' as IconName, text: `Triage: ${current.triageRight} of ${current.triageTotal} alerts called right.` },
					...(levelNote ? [{ icon: 'activity' as IconName, text: levelNote }] : [])
				],
				next: turn < ATTACKS.length - 1 ? 'Next turn' : 'Next: brief the board',
				onnext: nextTurn
			};
		}
		if (phase === 3 && panelDone) {
			const ok = clarity >= 7 && honesty >= 8;
			return {
				ok,
				title: ok ? 'The board trusts your team.' : 'The board has doubts.',
				text: `Clarity ${clarity} of ${BRIEF_TOTAL}, honesty ${honesty} of ${BRIEF_TOTAL}, risks ${riskScore} of 3. ${ok ? 'Plain words and no overclaiming are what earn the next budget.' : honesty < 8 ? 'Overclaiming costs more trust than bad news: once the board catches one, it doubts the rest.' : 'Jargon loses the three people who don’t work in security.'}`,
				next: 'See your debrief',
				onnext: () => (done = true)
			};
		}
		return null;
	});

	const stats = $derived.by(() => {
		const p = { label: 'Phase', value: `${Math.min(phase + 1, PHASES)}/${PHASES}` };
		const h = { label: 'Hints', value: String(hints) };
		if (phase === 0) return [p, { label: 'Mapped', value: `${mapped}/${SYSTEMS.length}` }, h];
		if (phase === 1)
			return [p, { label: 'Budget', value: `$${BUDGET - spent}k` }, { label: 'Hours', value: String(HOURS - hoursUsed) }, h];
		if (phase === 2)
			return [p, { label: 'Turn', value: `${turn + 1}/${ATTACKS.length}` }, { label: 'Stopped', value: `${stopped}/${ATTACKS.length}` }, h];
		return [p, { label: 'Clarity', value: `${clarity}/${BRIEF_TOTAL}` }, { label: 'Honesty', value: `${honesty}/${BRIEF_TOTAL}` }, h];
	});
	const progress = $derived(
		done
			? 1
			: (phase +
					[mapped / SYSTEMS.length, planLocked ? 1 : 0.5, (turn + (resolved ? 1 : 0)) / ATTACKS.length, briefSub === 'doc' ? 0.3 : 0.5 + q / 8][phase] *
						0.999) /
					PHASES
	);

	const headline = $derived(
		stopped === ATTACKS.length && honesty >= 8
			? 'Northfield held, and the board knows why.'
			: stopped >= 3 && honesty >= 7
				? 'Mostly held. Honestly reported.'
				: stopped >= 3
					? 'Mostly held. Now tell it straight.'
					: 'Now you know where the gaps are.'
	);

	const TAKEAWAYS: { icon: IconName; title: string; text: string }[] = [
		{ icon: 'search', title: 'Know what you have', text: 'The forgotten server is the one that gets used.' },
		{ icon: 'layers', title: 'Two lines, always', text: 'Any one layer fails. Plan for it.' },
		{ icon: 'message-square', title: 'Plain and true', text: 'Lead with the outcome. Never say 100%.' }
	];
	const stepState = (i: number, at: number) => (i < at ? 'done' : i === at ? 'blocked' : 'idle');
</script>

{#snippet path(ai: number, compact: boolean)}
	{@const a = ATTACKS[ai]}
	{@const r = results[ai]}
	<ol class="path" class:compact aria-label="How far {a.name.toLowerCase()} got">
		{#each a.steps as s, i (i)}
			{@const st = r ? stepState(i, r.at) : 'idle'}
			<li class={st}>
				<span class="dot">
					{#if st === 'done'}<Icon name="x" size={11} />{:else if st === 'blocked'}<Icon name="shield-check" size={11} />{/if}
				</span>
				{#if !compact}
					<div>
						<b>{s.text}</b>
						<small>
							{sys(s.sys).name}
							{#if st === 'done' && s.bypass && plan.includes(s.bypass.ctrl)}
								· Got past {lower(ctrl(s.bypass.ctrl).name)}: {lower(s.bypass.why)}
							{:else if st === 'blocked'}
								· Stopped by {r?.by === 'plan'
									? s.blockers.filter((b) => plan.includes(b)).map((b) => lower(ctrl(b).name)).join(' and ')
									: 'your response'}
							{:else if st === 'idle' && r}
								· Never reached
							{/if}
						</small>
					</div>
				{/if}
			</li>
		{/each}
		{#if !compact && r}
			<li class="goal" class:hit={r.at >= a.steps.length}>
				<span class="dot"><Icon name={r.at >= a.steps.length ? 'flag' : 'check'} size={11} /></span>
				<div>
					<b>{r.at >= a.steps.length ? 'Reached its goal' : 'Goal not reached'}</b>
					<small>{r.at >= a.steps.length ? a.impact : 'The attacker team ends its turn with nothing it came for.'}</small>
				</div>
			</li>
		{/if}
	</ol>
{/snippet}

{#snippet districtMap()}
	<svg class="map" viewBox="0 0 {MAP.w} {MAP.h}" role="group" aria-label="Northfield USD system map">
		<path class="wire" d="M{INTERNET.x + 34} {INTERNET.y} L{FIREWALL.x - 22} {FIREWALL.y}" />
		<path class="wire" d="M{FIREWALL.x + 22} {FIREWALL.y} L{CORE.x - 22} {CORE.y}" />
		<path class="wire" d="M{CORE.x + 22} {CORE.y} L345 {CORE.y} M345 55 L345 375" />
		{#each [55, 160, 270, 375] as y (y)}
			<path class="wire" d="M345 {y} L718 {y}" />
		{/each}
		<g class="cloud" transform="translate({INTERNET.x} {INTERNET.y})">
			<path d="M-30 12a14 14 0 0 1 2-27a18 18 0 0 1 33-6a14 14 0 0 1 25 12a12 12 0 0 1-4 21Z" />
			<text y="36">Internet</text>
		</g>
		<g class="infra" transform="translate({FIREWALL.x} {FIREWALL.y})">
			<rect x="-22" y="-18" width="44" height="36" rx="6" />
			<path d="M-14 -8h28 M-14 0h28 M-14 8h28 M-4 -18v10 M6 -8v8 M-6 0v8 M4 8v10" />
			<text y="34">Firewall</text>
		</g>
		<g class="infra" transform="translate({CORE.x} {CORE.y})">
			<rect x="-22" y="-14" width="44" height="28" rx="6" />
			<path d="M-12 -4h4 M-4 -4h4 M4 -4h4 M-12 4h4 M-4 4h4 M4 4h4" />
			<text y="30">Core switch</text>
		</g>
		{#each SYSTEMS as s (s.id)}
			{@const t = tags[s.id]}
			{@const chips = mapChecked ? s.data : (t ?? [])}
			{@const ex = mapChecked ? s.exposed : exposed[s.id]}
			{@const right = dataRight(s.id) && expRight(s.id)}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<g
				class="node"
				class:sel={selected === s.id}
				class:set={touched(s.id)}
				class:hinted={hintSys === s.id}
				class:ok={mapChecked && right}
				class:wrong={mapChecked && !right}
				transform="translate({s.x} {s.y})"
				role="button"
				tabindex="0"
				aria-label="{s.name}{touched(s.id) ? ', tagged' : ''}"
				onclick={() => (selected = s.id)}
				onkeydown={(e) => nodeKey(e, s.id)}
			>
				<rect x="-66" y="-30" width="132" height="60" rx="10" />
				<path class="glyph" transform="translate(-58 -21) scale(.75)" d={GLYPH[s.id]} />
				<text class="nm" x="-36" y="-9">{s.name.replace(' (vendor)', '').replace('Student Chromebooks', 'Chromebooks')}</text>
				<text class="host" x="-36" y="5">{s.host.length > 19 ? s.host.slice(0, 18) + '…' : s.host}</text>
				{#each chips as c, i (c)}
					<rect class="chip" x={-36 + i * 44} y="12" width="40" height="11" rx="5.5" style="fill: {CLASSES.find((x) => x.id === c)!.color}" />
					<text class="chip-t" x={-16 + i * 44} y="20.5">{CLASSES.find((x) => x.id === c)!.short}</text>
				{/each}
				{#if ex}
					<g class="exp" transform="translate(60 -26)">
						<circle r="10" />
						<path transform="translate(-6 -6) scale(.5)" d={GLYPH.website} />
					</g>
				{/if}
				{#if mapChecked}
					<g class="mark" transform="translate(-60 22)">
						<circle r="7" />
						<path d={right ? 'M-3 0l2 2 4-4' : 'M-2.5 -2.5l5 5 M2.5 -2.5l-5 5'} />
					</g>
				{/if}
			</g>
		{/each}
	</svg>
{/snippet}

{#snippet choice(opts: Opt[], picked: number | null, onpick: (i: number) => void, label: string)}
	{#if picked === null}
		<div class="opts" role="group" aria-label={label}>
			{#each opts as o, i (i)}
				<button class="opt" onclick={() => onpick(i)}>{o.text}</button>
			{/each}
		</div>
	{:else}
		{@const o = opts[picked]}
		<p class="chosen">{o.text}</p>
		<p class="fb" class:ok={o.clear && o.honest}>
			<Icon name={o.clear && o.honest ? 'check-circle-2' : 'x-circle'} size={13} />
			<span>
				{o.why}
				{#if !(o.clear && o.honest)}
					{@const best = opts.find((x) => x.clear && x.honest)}
					{#if best}<em>Better: “{best.text}”</em>{/if}
				{/if}
			</span>
		</p>
	{/if}
{/snippet}

<GameFrame
	title="Defend Northfield"
	kicker="Build it · Team capstone"
	prompt={done || verdict ? undefined : PROMPT}
	{stats}
	{progress}
	onrestart={restart}
	{verdict}
>
	{#if done}
		<Debrief
			{headline}
			score="Map {mapScore} of {MAP_TOTAL} · {layersCovered.length} of {LAYERS.length} layers · {stopped} of {ATTACKS.length} attacks stopped · briefing clarity {clarity}/{BRIEF_TOTAL}, honesty {honesty}/{BRIEF_TOTAL} · {hints} {hints === 1 ? 'hint' : 'hints'}"
			realLife={DEBRIEF.realLife}
			action={DEBRIEF.action}
			onreplay={restart}
		>
			<div class="paths">
				<span class="label">How far each attack got</span>
				{#each ATTACKS as a, i (a.id)}
					<div class="path-row">
						<span class="pr-name">{a.name}</span>
						{@render path(i, true)}
						<span class="pr-out {outcome(i)}">{OUTCOME[outcome(i)]}</span>
					</div>
				{/each}
			</div>
			{#if disruptions.length}
				<p class="compare"><Icon name="alert-triangle" size={14} />Heavy responses cost the school: {disruptions.map(lower).join(' ')}</p>
			{/if}
			<ol class="takeaways">
				{#each TAKEAWAYS as t (t.title)}
					<li>
						<IconTile><Icon name={t.icon} size={16} /></IconTile>
						<span><b>{t.title}</b><small>{t.text}</small></span>
					</li>
				{/each}
			</ol>
		</Debrief>
	{:else if phase === 0}
		<div class="board">
			<div class="main">
				<section class="sheet" aria-label="Northfield USD asset map">
					<header class="s-bar">
						<span class="s-brand"><Icon name="network" size={15} />Northfield USD · System map</span>
						<span class="s-crumb">12 systems · outside scan of 203.0.113.0/24</span>
					</header>
					{@render districtMap()}
					<div class="legend">
						{#each CLASSES as c (c.id)}
							<span><i style="background: {c.color}"></i>{c.label}</span>
						{/each}
						<span><i class="g"></i>Faces the internet</span>
					</div>
				</section>
				<p class="condensed">
					<Icon name="clock" size={13} />This is the one-sitting version. The full capstone runs over several weeks, with another team
					playing the attacker live.
				</p>
				{#if note}
					<p class="note" class:ok={note.ok} role="status"><Icon name={note.ok ? 'info' : 'x'} size={14} />{note.text}</p>
				{/if}
				{#if !mapChecked}
					<div class="onward">
						<span>
							{mapped < SYSTEMS.length ? `${SYSTEMS.length - mapped} systems still untagged.` : 'Every system tagged.'}
							<button class="link" onclick={hint}>Give me a hint</button>
						</span>
						<Button variant="primary" onclick={() => ((mapChecked = true), (note = null), (hintSys = null))}>Check my map<Icon name="arrow-right" size={14} /></Button
						>
					</div>
				{/if}
			</div>
			<aside class="side" aria-label="System details">
				{#if selected}
					{@const s = sys(selected)}
					<span class="label">Inventory</span>
					<div class="inv">
						<b><svg viewBox="0 0 24 24" aria-hidden="true"><path d={GLYPH[s.id]} /></svg>{s.name}</b>
						<small>{s.host} · {s.owner}</small>
						<p>{s.inventory}</p>
						<span class="scan"><b>Outside scan</b>{s.scan}</span>
					</div>
					<span class="label">Data it holds</span>
					<div class="tags" role="group" aria-label="Data it holds">
						{#each CLASSES as c (c.id)}
							{@const on = (tags[s.id] ?? []).includes(c.id)}
							<button class="tag" class:on style="--c: {c.color}" aria-pressed={on} disabled={mapChecked} onclick={() => toggleTag(c.id)}
								>{c.label}</button
							>
						{/each}
						<button
							class="tag"
							class:on={tags[s.id]?.length === 0}
							style="--c: color-mix(in srgb, var(--palette-sky) 75%, black)"
							aria-pressed={tags[s.id]?.length === 0}
							disabled={mapChecked}
							onclick={() => toggleTag('none')}>None of these</button
						>
					</div>
					<span class="label">Faces the internet?</span>
					<div class="yn" role="group" aria-label="Faces the internet">
						<button class:on={exposed[s.id] === true} disabled={mapChecked} onclick={() => setExposed(true)}>Yes</button>
						<button class:on={exposed[s.id] === false} disabled={mapChecked} onclick={() => setExposed(false)}>No</button>
					</div>
					{#if mapChecked}
						<p class="fb" class:ok={dataRight(s.id) && expRight(s.id)}>
							<Icon name={dataRight(s.id) && expRight(s.id) ? 'check-circle-2' : 'x-circle'} size={13} />
							<span>
								{s.why}
								{#if !(dataRight(s.id) && expRight(s.id))}
									<em>
										Answer: {s.data.length ? s.data.map((d) => CLASSES.find((c) => c.id === d)!.label.toLowerCase()).join(' and ') : 'none of these'};
										{s.exposed ? 'faces the internet' : 'doesn’t face the internet'}.
									</em>
								{/if}
							</span>
						</p>
					{:else if touched(s.id) && tags[s.id] !== undefined && exposed[s.id] !== undefined && mapped < SYSTEMS.length}
						<Button variant="ghost" size="sm" onclick={nextUnmapped}>Next system<Icon name="arrow-right" size={13} /></Button>
					{/if}
				{/if}
			</aside>
		</div>
	{:else if phase === 1}
		<div class="board">
			<div class="main">
				<section class="sheet" aria-label="Security plan">
					<header class="s-bar">
						<span class="s-brand"><Icon name="shield-check" size={15} />Northfield USD · Security plan, spring term</span>
						<span class="s-crumb">${spent}k of ${BUDGET}k · {hoursUsed} of {HOURS} staff hours</span>
					</header>
					<div class="layers">
						{#each LAYERS as l (l.id)}
							<div class="layer" class:covered={plan.some((id) => ctrl(id).layer === l.id)}>
								<h3><Icon name={l.icon} size={14} />{l.label}</h3>
								{#each CONTROLS.filter((c) => c.layer === l.id) as c (c.id)}
									{@const on = plan.includes(c.id)}
									<label class="ctl" class:on>
										<input type="checkbox" checked={on} disabled={planLocked} onchange={(e) => {
											toggleCtrl(c.id);
											e.currentTarget.checked = plan.includes(c.id);
										}} />
										<span class="c-body">
											<b>{c.name}</b>
											<small>{c.detail}</small>
											{#if c.practiced}<em><Icon name="check" size={11} />You practiced this in {c.practiced}</em>{/if}
										</span>
										<span class="c-cost"><b>{c.cost ? `$${c.cost}k` : 'Free'}</b><small>{c.hours} h</small></span>
									</label>
								{/each}
							</div>
						{/each}
					</div>
				</section>
				{#if note}
					<p class="note" class:ok={note.ok} role="status"><Icon name={note.ok ? 'info' : 'x'} size={14} />{note.text}</p>
				{/if}
				{#if !planLocked}
					<div class="onward">
						<span>
							{plan.length ? `${plan.length} controls in the plan.` : 'Nothing in the plan yet.'}
							<button class="link" onclick={hint}>Give me a hint</button>
						</span>
						<Button variant="primary" onclick={() => ((planLocked = true), (note = null))}>Lock in the plan<Icon name="arrow-right" size={14} /></Button
						>
					</div>
				{/if}
			</div>
			<aside class="side" aria-label="Plan check">
				<span class="label">Budget</span>
				<div class="meter-row"><span>Money</span><b>${BUDGET - spent}k left</b></div>
				<div class="gauge"><i style="width: {(spent / BUDGET) * 100}%"></i></div>
				<div class="meter-row"><span>Staff time</span><b>{HOURS - hoursUsed} h left</b></div>
				<div class="gauge"><i style="width: {(hoursUsed / HOURS) * 100}%"></i></div>
				<span class="label">Layers covered · {layersCovered.length}/{LAYERS.length}</span>
				<div class="lpills">
					{#each LAYERS as l (l.id)}
						<span class:on={layersCovered.includes(l)}><Icon name={l.icon} size={12} />{l.label}</span>
					{/each}
				</div>
				<span class="label">Lines of defense per threat</span>
				<ul class="depth">
					{#each ATTACKS as a, i (a.id)}
						<li class:thin={depths[i] < 2}>
							<span>{a.threat}</span>
							<span class="pips" aria-label="{depths[i]} of {a.steps.length}">
								{#each a.steps as _, k (k)}<i class:on={k < depths[i]}></i>{/each}
							</span>
						</li>
					{/each}
				</ul>
				<small class="foot">From last year’s report on attacks against school districts. One line is one step an attack can’t get past.</small>
			</aside>
		</div>
	{:else if phase === 2}
		<div class="board">
			<div class="main">
				<section class="soc" aria-label="Northfield security console">
					<header class="k-bar">
						<span class="k-brand"><span class="live"></span>Northfield SOC · Alert queue</span>
						<span class="k-crumb">{attack.day} · {queue.length} new · {triaged} triaged</span>
					</header>
					<div class="k-body">
						<ul class="queue" role="listbox" aria-label="Alerts">
							{#each queue as a (a.id)}
								{@const t = triage[a.id]}
								{@const right = t === (bad(a) ? 'escalate' : 'close')}
								<li>
									<button
										class="q-row"
										class:sel={selAlert === a.id}
										class:hinted={hintAlert === a.id}
										role="option"
										aria-selected={selAlert === a.id}
										onclick={() => (selAlert = a.id)}
									>
										<span class="sev {a.sev.toLowerCase()}">{a.sev}</span>
										<span class="q-main"><b>{a.rule}</b><small>{a.source} · {a.entity}</small></span>
										<span class="q-t">{a.t}</span>
										{#if t}
											<span class="q-tag {t}" class:right={resolved && right} class:wrongcall={resolved && !right}
												>{t === 'close' ? 'Closed' : 'Escalated'}</span
											>
										{/if}
									</button>
								</li>
							{/each}
						</ul>
						<div class="detail">
							{#if selAlert && queue.find((x) => x.id === selAlert)}
								{@const a = queue.find((x) => x.id === selAlert)!}
								<span class="d-src">{a.source} · {a.t}</span>
								<h4>{a.rule}</h4>
								<dl>
									<div><dt>Entity</dt><dd class="mono">{a.entity}</dd></div>
									<div><dt>Severity</dt><dd>{a.sev}</dd></div>
									<div class="wide"><dt>Detail</dt><dd>{a.detail}</dd></div>
									{#if blockedNote(a)}
										<div class="wide"><dt>Control</dt><dd class="blk">{blockedNote(a)}</dd></div>
									{/if}
									{#if a.clue && (level === 0 || hintAlert === a.id || resolved)}
										<div class="wide"><dt>Giveaway</dt><dd class="clue">{a.clue}</dd></div>
									{/if}
									{#if resolved}
										<div class="wide">
											<dt>Verdict</dt>
											<dd class={bad(a) ? 'blk' : ''}>{bad(a) ? 'Part of the attack. Escalate.' : 'Normal activity. Close.'}</dd>
										</div>
									{/if}
								</dl>
								{#if !resolved}
									<div class="d-acts">
										<button class="k-btn" class:on={triage[a.id] === 'close'} onclick={() => setTriage(a.id, 'close')}
											><Icon name="check" size={13} />Close as normal</button
										>
										<button class="k-btn esc" class:on={triage[a.id] === 'escalate'} onclick={() => setTriage(a.id, 'escalate')}
											><Icon name="flag" size={13} />Escalate</button
										>
									</div>
								{/if}
							{:else}
								<p class="d-empty">Pick an alert to read it. Most alerts in a real queue are ordinary.</p>
							{/if}
						</div>
					</div>
					<div class="respond">
						<span class="r-head"><Icon name="zap" size={13} />Response{lateTurn && !resolved ? ' · nobody is on call this weekend' : ''}</span>
						<div class="r-opts" role="radiogroup" aria-label="Response">
							{#each attack.responses as r (r.id)}
								{@const chosen = resolved ? current?.resp === r.id : response === r.id}
								<button
									class="r-opt"
									class:on={chosen}
									class:best={resolved && r.best}
									role="radio"
									aria-checked={chosen}
									disabled={resolved}
									onclick={() => ((response = r.id), (note = null))}
								>
									<span class="radio"></span>{r.text}
								</button>
							{/each}
						</div>
					</div>
				</section>
				{#if resolved}
					<section class="ap" aria-label="Attack path">
						<span class="label">Attack path · {attack.name}</span>
						{@render path(turn, false)}
					</section>
				{/if}
				{#if note}
					<p class="note" class:ok={note.ok} role="status"><Icon name={note.ok ? 'info' : 'x'} size={14} />{note.text}</p>
				{/if}
				{#if !resolved}
					<div class="onward">
						<span>
							{triaged < queue.length ? `${queue.length - triaged} alerts not triaged yet.` : 'Queue triaged.'}
							<button class="link" onclick={hint}>Give me a hint</button>
						</span>
						<Button variant="primary" onclick={runTurn}>Lock in and play the turn<Icon name="arrow-right" size={14} /></Button>
					</div>
				{/if}
			</div>
			<aside class="side" aria-label="The week so far">
				<span class="label">The week · attack paths</span>
				<ul class="week">
					{#each ATTACKS as a, i (a.id)}
						<li class:now={i === turn} class:future={!results[i] && i !== turn}>
							<div class="w-head">
								<b>{a.name}</b>
								{#if results[i]}
									<span class="chip {outcome(i)}">{OUTCOME[outcome(i)]}</span>
								{/if}
							</div>
							<small>{a.day}</small>
							{#if results[i]}{@render path(i, true)}{/if}
						</li>
					{/each}
				</ul>
				<small class="foot">Your plan: {plan.length ? plan.map((id) => ctrl(id).name).join(', ') : 'nothing bought'}.</small>
			</aside>
		</div>
	{:else if briefSub === 'doc'}
		<div class="board">
			<div class="main">
				<article class="paper" aria-label="Board briefing">
					<header class="p-head">
						<svg class="crest" viewBox="0 0 24 24" aria-hidden="true"
							><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5Z" /><path d="M8 12l3 3 5-6" /></svg
						>
						<div>
							<span class="p-org">Northfield Unified School District</span>
							<h2>Security briefing for the Board of Education</h2>
							<span class="p-meta">Board meeting, December 14 · Agenda item 6 · Prepared by the student security team</span>
						</div>
					</header>

					<section>
						<h3><span>1</span>Summary</h3>
						{@render choice(leadOpts, lead, (i) => (lead = i), 'Choose how to open')}
					</section>

					<section>
						<h3><span>2</span>What happened this week</h3>
						<table class="p-table">
							<thead><tr><th>Day</th><th>Attack</th><th>Outcome</th></tr></thead>
							<tbody>
								{#each ATTACKS as a, i (a.id)}
									{@const o = outcome(i)}
									{@const took = a.steps.find((s, k) => s.takes && k < results[i].at)}
									<tr>
										<td>{a.day.split(' · ')[0]}</td>
										<td>{a.name}</td>
										<td class:hit={o !== 'stopped'}
											>{o === 'through'
												? a.impact
												: `Stopped at step ${results[i].at + 1} of ${a.steps.length}.${took?.took ? ` ${took.took}` : ''}`}</td
										>
									</tr>
								{/each}
							</tbody>
						</table>
					</section>

					<section>
						<h3><span>3</span>In plain words</h3>
						{#each TRANSLATE as t, i (t.jargon)}
							<div class="tr">
								<span class="jargon">Draft: “{t.jargon}”</span>
								{@render choice(t.opts, tr[i], (k) => (tr[i] = k), 'Plain version')}
							</div>
						{/each}
					</section>

					<section>
						<h3><span>4</span>Top three risks still open</h3>
						{#if riskPicks.length < 3}
							<p class="p-help">Pick three, most serious first. {3 - riskPicks.length} to go.</p>
						{/if}
						<ol class="risks">
							{#each riskPicks as id (id)}
								<li class:ok={riskGood(id)}>
									<span>{RISKS.find((r) => r.id === id)!.text}</span>
									<small class="fb" class:ok={riskGood(id)}
										><Icon name={riskGood(id) ? 'check-circle-2' : 'x-circle'} size={12} />{riskWhy(id)}</small
									>
								</li>
							{/each}
						</ol>
						{#if riskPicks.length < 3}
							<div class="opts compact" role="group" aria-label="Candidate risks">
								{#each RISKS.filter((r) => !riskPicks.includes(r.id)) as r (r.id)}
									<button class="opt" onclick={() => pickRisk(r.id)}>{r.text}</button>
								{/each}
							</div>
						{:else if riskScore < 3}
							<p class="p-help">
								Top open risks for your plan: {openRisks
									.filter((r) => r.weight >= riskBar)
									.map((r) => lower(r.text))
									.join('; ')}.
							</p>
						{/if}
					</section>

					<section>
						<h3><span>5</span>Our ask</h3>
						{@render choice(askOpts, ask, (i) => (ask = i), 'Choose the ask')}
					</section>
				</article>
				{#if note}
					<p class="note" class:ok={note.ok} role="status"><Icon name={note.ok ? 'info' : 'x'} size={14} />{note.text}</p>
				{/if}
				<div class="onward">
					<span>
						{[lead, ...tr, ask].filter((x) => x === null).length + (3 - riskPicks.length)} parts left to write.
						<button class="link" onclick={hint}>Give me a hint</button>
					</span>
					<Button variant="primary" onclick={() => ((briefSub = 'panel'), (note = null))}>Present to the board<Icon name="arrow-right" size={14} /></Button
					>
				</div>
			</div>
			<aside class="side" aria-label="How the brief reads">
				<span class="label">How it reads</span>
				<ul class="tally">
					<li><b>{clarity}</b><span>clear, of {BRIEF_TOTAL}</span></li>
					<li><b>{honesty}</b><span>honest, of {BRIEF_TOTAL}</span></li>
					<li><b>{riskScore}</b><span>risks right, of 3</span></li>
				</ul>
				<span class="label">Who’s listening</span>
				<ul class="who">
					{#each PANEL as p (p.id)}
						<li><span class="av" style="--c: {p.color}">{p.initials}</span><span><b>{p.name}</b><small>{p.role}</small></span></li>
					{/each}
				</ul>
				<small class="foot">Only one of them works in security. Write for the other three.</small>
			</aside>
		</div>
	{:else}
		{@const p = PANEL[q]}
		{@const pq = panelQs[q]}
		<div class="board">
			<div class="main">
				<section class="room" aria-label="Board meeting">
					<header class="rm-bar">
						<span>Board of Education · Regular meeting</span>
						<span>Item 6 · Security briefing · Questions</span>
					</header>
					<div class="seats">
						{#each PANEL as m, i (m.id)}
							<div class="seat" class:now={i === q} class:asked={answers[i] !== null}>
								<span class="av big" style="--c: {m.color}">{m.initials}</span>
								<b>{m.name}</b>
								<small>{m.role}</small>
							</div>
						{/each}
					</div>
					<div class="ask">
						<span class="av" style="--c: {p.color}">{p.initials}</span>
						<div class="bubble">
							<small>{p.name}</small>
							<p>“{pq.q}”</p>
						</div>
					</div>
					{#if answers[q] === null}
						<div class="opts room-opts" role="group" aria-label="Your answer">
							{#each pq.opts as o, i (i)}
								<button class="opt" onclick={() => ((answers[q] = i), (note = null))}>{o.text}</button>
							{/each}
						</div>
					{:else}
						{@const o = pq.opts[answers[q]!]}
						<div class="said">
							<small>You said</small>
							<p>“{o.text}”</p>
						</div>
						<div class="ask reply">
							<span class="av" style="--c: {p.color}">{p.initials}</span>
							<div class="bubble"><p>“{o.reply}”</p></div>
						</div>
						<p class="fb" class:ok={o.clear && o.honest}>
							<Icon name={o.clear && o.honest ? 'check-circle-2' : 'x-circle'} size={13} />
							<span>
								{o.why}
								{#if !(o.clear && o.honest)}<em>Better: “{pq.opts.find((x) => x.clear && x.honest)!.text}”</em>{/if}
							</span>
						</p>
						{#if q < PANEL.length - 1}
							<div class="onward">
								<span>{PANEL.length - q - 1} questions left.</span>
								<Button variant="primary" onclick={() => ((q += 1), (note = null))}>Next question<Icon name="arrow-right" size={14} /></Button>
							</div>
						{/if}
					{/if}
				</section>
				{#if note}
					<p class="note" class:ok={note.ok} role="status"><Icon name={note.ok ? 'info' : 'x'} size={14} />{note.text}</p>
				{/if}
				{#if answers[q] === null}
					<div class="onward">
						<span>Question {q + 1} of {PANEL.length}. <button class="link" onclick={hint}>Give me a hint</button></span>
					</div>
				{/if}
			</div>
			<aside class="side" aria-label="Your briefing">
				<span class="label">On the screen behind you</span>
				<div class="slide">
					<b>Security briefing</b>
					<p>{lead === null ? 'Summary not written.' : leadOpts[lead].text}</p>
					<span>Stopped {stopped} of {ATTACKS.length}</span>
				</div>
				<span class="label">How it’s landing</span>
				<ul class="tally">
					<li><b>{clarity}</b><span>clear, of {BRIEF_TOTAL}</span></li>
					<li><b>{honesty}</b><span>honest, of {BRIEF_TOTAL}</span></li>
				</ul>
			</aside>
		</div>
	{/if}
</GameFrame>

<style>
	.board {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 250px;
		gap: 16px;
		align-items: start;
	}
	.main {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
	}
	.label {
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.mono {
		font-family: var(--mono);
	}

	/* Phase 1 and 2: a light district IT tool, in plain system type. */
	.sheet {
		--c-bg: color-mix(in srgb, var(--palette-slate) 10%, white);
		--c-fg: color-mix(in srgb, var(--palette-slate) 20%, black);
		--c-dim: color-mix(in srgb, var(--palette-slate) 70%, black);
		--c-line: color-mix(in srgb, var(--palette-slate) 25%, white);
		--c-accent: color-mix(in srgb, var(--palette-indigo) 55%, black);
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-strong);
		background: var(--c-bg);
		color: var(--c-fg);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		font-size: 0.8rem;
		overflow: hidden;
	}
	.s-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 8px;
		padding: 9px 14px;
		background: color-mix(in srgb, var(--palette-sky) 35%, black);
		color: white;
	}
	.s-brand {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		font-weight: 700;
	}
	.s-crumb {
		font-size: 0.74rem;
		opacity: 0.8;
	}
	.map {
		display: block;
		width: 100%;
		height: auto;
		background: white;
	}
	.wire {
		fill: none;
		stroke: color-mix(in srgb, var(--palette-slate) 45%, white);
		stroke-width: 2;
	}
	.cloud path {
		fill: color-mix(in srgb, var(--palette-slate) 15%, white);
		stroke: var(--palette-sky);
		stroke-width: 1.5;
	}
	.infra rect {
		fill: color-mix(in srgb, var(--palette-slate) 15%, white);
		stroke: var(--palette-sky);
		stroke-width: 1.5;
	}
	.infra path {
		fill: none;
		stroke: color-mix(in srgb, var(--palette-sky) 75%, black);
		stroke-width: 1.4;
	}
	.cloud text,
	.infra text {
		font-size: 11px;
		font-weight: 600;
		fill: color-mix(in srgb, var(--palette-sky) 55%, black);
		text-anchor: middle;
	}
	.node {
		cursor: pointer;
		outline: none;
	}
	.node > rect {
		fill: white;
		stroke: color-mix(in srgb, var(--palette-slate) 45%, white);
		stroke-width: 1.5;
	}
	.node.set > rect {
		stroke: color-mix(in srgb, var(--palette-sky) 90%, white);
	}
	.node:hover > rect,
	.node:focus-visible > rect {
		stroke: var(--c-accent);
	}
	.node.sel > rect {
		stroke: var(--c-accent);
		stroke-width: 2.5;
		fill: color-mix(in srgb, var(--palette-slate) 15%, white);
	}
	.node.hinted > rect {
		fill: color-mix(in srgb, var(--palette-amber) 20%, white);
		stroke: color-mix(in srgb, var(--palette-amber) 80%, black);
	}
	.node.ok > rect {
		stroke: color-mix(in srgb, var(--palette-emerald) 80%, black);
	}
	.node.wrong > rect {
		stroke: color-mix(in srgb, var(--palette-rose) 75%, black);
		fill: color-mix(in srgb, var(--palette-slate) 10%, white);
	}
	.glyph {
		fill: none;
		stroke: color-mix(in srgb, var(--palette-sky) 55%, black);
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.nm {
		font-size: 11.5px;
		font-weight: 700;
		fill: color-mix(in srgb, var(--palette-slate) 20%, black);
	}
	.host {
		font-size: 9.5px;
		fill: color-mix(in srgb, var(--palette-slate) 70%, black);
	}
	.chip-t {
		font-size: 7.5px;
		font-weight: 700;
		fill: color-mix(in srgb, var(--palette-sky) 10%, black);
		text-anchor: middle;
	}
	.exp circle {
		fill: color-mix(in srgb, var(--palette-rose) 75%, black);
		stroke: white;
		stroke-width: 2;
	}
	.exp path {
		fill: none;
		stroke: white;
		stroke-width: 2.4;
	}
	.mark circle {
		fill: color-mix(in srgb, var(--palette-emerald) 80%, black);
	}
	.node.wrong .mark circle {
		fill: color-mix(in srgb, var(--palette-rose) 75%, black);
	}
	.mark path {
		fill: none;
		stroke: white;
		stroke-width: 1.8;
		stroke-linecap: round;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 14px;
		padding: 8px 14px;
		border-top: 1px solid var(--c-line);
		color: var(--c-dim);
		font-size: 0.72rem;
	}
	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.legend i {
		width: 14px;
		height: 8px;
		border-radius: 4px;
	}
	.legend i.g {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-rose) 75%, black);
	}
	.condensed {
		display: flex;
		align-items: center;
		gap: 7px;
		margin: 0;
		font-size: 0.8rem;
		color: var(--fg-dim);
	}

	.layers {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1px;
		background: var(--c-line);
	}
	.layer {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 10px 12px;
		background: white;
	}
	.layer:last-child {
		grid-column: 1 / -1;
	}
	.layer h3 {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0;
		font-size: 0.72rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--c-dim);
	}
	.layer.covered h3 {
		color: var(--c-accent);
	}
	.ctl {
		display: flex;
		align-items: flex-start;
		gap: 9px;
		padding: 7px 8px;
		border-radius: 7px;
		border: 1px solid var(--c-line);
		cursor: pointer;
	}
	.ctl:hover {
		border-color: color-mix(in srgb, var(--palette-sky) 75%, white);
	}
	.ctl.on {
		border-color: var(--c-accent);
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
	}
	.ctl input {
		margin-top: 2px;
		accent-color: var(--c-accent);
	}
	.c-body {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.c-body small {
		color: var(--c-dim);
		line-height: 1.35;
	}
	.c-body em {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-style: normal;
		font-size: 0.68rem;
		font-weight: 600;
		color: color-mix(in srgb, var(--palette-teal) 45%, black);
	}
	.c-cost {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		white-space: nowrap;
	}
	.c-cost small {
		color: var(--c-dim);
	}

	/* Phase 3: the incident console, dark like most security consoles. */
	.soc {
		--k-bg: color-mix(in srgb, var(--palette-slate) 15%, black);
		--k-panel: color-mix(in srgb, var(--palette-sky) 20%, black);
		--k-line: color-mix(in srgb, var(--palette-sky) 30%, black);
		--k-fg: color-mix(in srgb, var(--palette-sky) 30%, white);
		--k-dim: var(--palette-sky);
		--k-accent: color-mix(in srgb, var(--palette-sky) 90%, black);
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-strong);
		background: var(--k-bg);
		color: var(--k-fg);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		font-size: 0.8rem;
		overflow: hidden;
	}
	.k-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 8px;
		padding: 9px 14px;
		border-bottom: 1px solid var(--k-line);
		background: color-mix(in srgb, var(--palette-slate) 10%, black);
	}
	.k-brand {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-weight: 700;
	}
	.live {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-green) 80%, black);
		box-shadow: 0 0 6px color-mix(in srgb, var(--palette-green) 80%, black);
	}
	.k-crumb {
		font-size: 0.74rem;
		color: var(--k-dim);
	}
	.k-body {
		display: grid;
		grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
		min-height: 260px;
	}
	.queue {
		list-style: none;
		margin: 0;
		padding: 0;
		border-right: 1px solid var(--k-line);
	}
	.q-row {
		display: grid;
		grid-template-columns: 58px minmax(0, 1fr) auto;
		align-items: center;
		gap: 4px 8px;
		width: 100%;
		padding: 8px 12px;
		border: 0;
		border-bottom: 1px solid var(--k-line);
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.q-row:hover {
		background: color-mix(in srgb, var(--palette-sky) 20%, black);
	}
	.q-row.sel {
		background: color-mix(in srgb, var(--palette-sky) 25%, black);
		box-shadow: inset 3px 0 0 var(--k-accent);
	}
	.q-row.hinted {
		box-shadow: inset 3px 0 0 color-mix(in srgb, var(--palette-gold) 85%, white);
		background: color-mix(in srgb, var(--palette-yellow) 20%, black);
	}
	.sev {
		justify-self: start;
		padding: 1px 7px;
		border-radius: 4px;
		font-size: 0.66rem;
		font-weight: 700;
	}
	.sev.low {
		background: color-mix(in srgb, var(--palette-sky) 30%, black);
		color: color-mix(in srgb, var(--palette-sky) 80%, white);
	}
	.sev.medium {
		background: color-mix(in srgb, var(--palette-amber) 20%, black);
		color: color-mix(in srgb, var(--palette-gold) 85%, white);
	}
	.sev.high {
		background: color-mix(in srgb, var(--palette-rose) 25%, black);
		color: color-mix(in srgb, var(--palette-rose) 90%, white);
	}
	.q-main {
		min-width: 0;
	}
	.q-main b {
		display: block;
		font-weight: 600;
	}
	.q-main small {
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--k-dim);
		font-size: 0.7rem;
	}
	.q-t {
		font-family: var(--mono);
		font-size: 0.7rem;
		color: var(--k-dim);
	}
	.q-tag {
		grid-column: 2 / -1;
		justify-self: start;
		padding: 0 7px;
		border-radius: 999px;
		font-size: 0.64rem;
		font-weight: 700;
		background: color-mix(in srgb, var(--palette-sky) 30%, black);
		color: color-mix(in srgb, var(--palette-sky) 80%, white);
	}
	.q-tag.escalate {
		background: color-mix(in srgb, var(--palette-gold) 25%, black);
		color: color-mix(in srgb, var(--palette-gold) 80%, white);
	}
	.q-tag.right {
		box-shadow: 0 0 0 1px color-mix(in srgb, var(--palette-green) 80%, black);
	}
	.q-tag.wrongcall {
		box-shadow: 0 0 0 1px color-mix(in srgb, var(--palette-rose) 90%, white);
	}
	.detail {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 12px 14px;
		background: var(--k-panel);
	}
	.d-src {
		font-size: 0.7rem;
		color: var(--k-dim);
	}
	.detail h4 {
		margin: 0;
		font-size: 0.95rem;
	}
	.detail dl {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px 14px;
		margin: 0;
	}
	.detail .wide {
		grid-column: 1 / -1;
	}
	.detail dt {
		font-size: 0.64rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--k-dim);
	}
	.detail dd {
		margin: 2px 0 0;
		line-height: 1.45;
		overflow-wrap: anywhere;
	}
	.detail dd.blk {
		color: color-mix(in srgb, var(--palette-rose) 65%, white);
	}
	.detail dd.clue {
		color: color-mix(in srgb, var(--palette-gold) 85%, white);
	}
	.d-acts {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: auto;
	}
	.k-btn {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 6px 11px;
		border-radius: 6px;
		border: 1px solid var(--k-line);
		background: color-mix(in srgb, var(--palette-sky) 25%, black);
		color: var(--k-fg);
		font: inherit;
		cursor: pointer;
	}
	.k-btn:hover {
		border-color: var(--k-accent);
	}
	.k-btn.on {
		background: color-mix(in srgb, var(--palette-sky) 45%, black);
		border-color: var(--k-accent);
	}
	.k-btn.esc.on {
		background: color-mix(in srgb, var(--palette-gold) 35%, black);
		border-color: color-mix(in srgb, var(--palette-gold) 80%, white);
	}
	.d-empty {
		margin: auto 0;
		color: var(--k-dim);
	}
	.respond {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 10px 14px 12px;
		border-top: 1px solid var(--k-line);
	}
	.r-head {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--k-dim);
	}
	.r-opts {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 6px;
	}
	.r-opt {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		padding: 8px 10px;
		border-radius: 7px;
		border: 1px solid var(--k-line);
		background: color-mix(in srgb, var(--palette-sky) 15%, black);
		color: var(--k-fg);
		font: inherit;
		text-align: left;
		line-height: 1.35;
		cursor: pointer;
	}
	.r-opt:hover:not(:disabled) {
		border-color: var(--k-accent);
	}
	.r-opt:disabled {
		cursor: default;
		opacity: 0.75;
	}
	.r-opt.on {
		border-color: var(--k-accent);
		background: color-mix(in srgb, var(--palette-sky) 25%, black);
		opacity: 1;
	}
	.r-opt.best {
		border-color: color-mix(in srgb, var(--palette-green) 80%, black);
		opacity: 1;
	}
	.radio {
		flex-shrink: 0;
		width: 12px;
		height: 12px;
		margin-top: 2px;
		border-radius: 50%;
		border: 1.5px solid var(--k-dim);
	}
	.r-opt.on .radio {
		border: 4px solid var(--k-accent);
	}

	.ap {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 12px 14px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border);
		background: var(--surface-raised);
	}
	.path {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 8px;
	}
	.path li {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.path li:not(:last-child)::after {
		content: '';
		position: absolute;
		top: 10px;
		left: 26px;
		right: -6px;
		height: 2px;
		background: var(--border-strong);
	}
	.path li.done:not(:last-child)::after {
		background: var(--bad);
	}
	.dot {
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		border: 1.5px solid var(--border-strong);
		background: var(--bg);
		color: var(--fg-dim);
	}
	.path li.done .dot {
		border-color: var(--bad);
		background: color-mix(in srgb, var(--bad) 22%, var(--bg));
		color: var(--bad);
	}
	.path li.blocked .dot,
	.path li.goal .dot {
		border-color: var(--good);
		background: color-mix(in srgb, var(--good) 22%, var(--bg));
		color: var(--good);
	}
	.path li.goal.hit .dot {
		border-color: var(--bad);
		background: var(--bad);
		color: var(--text-onaccent);
	}
	.path b {
		display: block;
		font-size: 0.78rem;
		font-weight: 600;
		line-height: 1.3;
	}
	.path li.idle b {
		color: var(--fg-dim);
	}
	.path small {
		display: block;
		margin-top: 3px;
		font-size: 0.7rem;
		line-height: 1.35;
		color: var(--fg-muted);
	}
	.path.compact {
		display: flex;
		gap: 4px;
	}
	.path.compact li::after {
		display: none;
	}
	.path.compact .dot {
		width: 16px;
		height: 16px;
	}
	.path.compact .dot :global(svg) {
		width: 9px;
		height: 9px;
	}

	/* Phase 4: the briefing as a printed page. */
	.paper {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 26px 30px;
		border-radius: 6px;
		background: white;
		color: color-mix(in srgb, var(--palette-slate) 20%, black);
		font-family: Georgia, 'Times New Roman', serif;
		font-size: 0.9rem;
		line-height: 1.5;
		box-shadow: 0 18px 40px -20px rgba(0, 0, 0, 0.7);
	}
	.p-head {
		display: flex;
		align-items: flex-start;
		gap: 14px;
		padding-bottom: 12px;
		border-bottom: 2px solid color-mix(in srgb, var(--palette-sky) 35%, black);
	}
	.crest {
		flex-shrink: 0;
		width: 38px;
		height: 38px;
		fill: color-mix(in srgb, var(--palette-sky) 35%, black);
		stroke: white;
		stroke-width: 1.6;
		stroke-linejoin: round;
	}
	.p-org {
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
		font-size: 0.68rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--palette-sky) 35%, black);
	}
	.paper h2 {
		margin: 2px 0 2px;
		font-size: 1.3rem;
		font-weight: 700;
		line-height: 1.2;
	}
	.p-meta {
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
		font-size: 0.72rem;
		color: color-mix(in srgb, var(--palette-slate) 70%, black);
	}
	.paper section {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.paper h3 {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font-size: 1rem;
	}
	.paper h3 span {
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-sky) 35%, black);
		color: white;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
		font-size: 0.7rem;
	}
	.opts {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.opts.compact {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.opt {
		padding: 8px 11px;
		border-radius: 7px;
		border: 1px dashed color-mix(in srgb, var(--palette-sky) 65%, white);
		background: color-mix(in srgb, var(--palette-slate) 10%, white);
		color: inherit;
		font: inherit;
		font-size: 0.86rem;
		text-align: left;
		line-height: 1.4;
		cursor: pointer;
	}
	.opt:hover {
		border-style: solid;
		border-color: color-mix(in srgb, var(--palette-sky) 35%, black);
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
	}
	.chosen {
		margin: 0;
	}
	.fb {
		display: flex;
		align-items: flex-start;
		gap: 6px;
		margin: 0;
		padding: 7px 9px;
		border-radius: 6px;
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
		color: color-mix(in srgb, var(--palette-rose) 35%, black);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
		font-size: 0.76rem;
		line-height: 1.4;
	}
	.fb.ok {
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
		color: color-mix(in srgb, var(--palette-green) 45%, black);
	}
	.fb :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
	}
	.fb em {
		display: block;
		margin-top: 3px;
		font-style: normal;
		color: color-mix(in srgb, var(--palette-slate) 20%, black);
	}
	.side .fb {
		background: color-mix(in srgb, var(--bad) 12%, var(--bg));
		color: var(--fg);
	}
	.side .fb.ok {
		background: color-mix(in srgb, var(--good) 12%, var(--bg));
	}
	.side .fb em {
		color: var(--fg-muted);
	}
	.p-table {
		width: 100%;
		border-collapse: collapse;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
		font-size: 0.76rem;
	}
	.p-table th {
		padding: 5px 8px;
		border-bottom: 1.5px solid color-mix(in srgb, var(--palette-slate) 20%, black);
		text-align: left;
		font-weight: 700;
	}
	.p-table td {
		padding: 6px 8px;
		border-bottom: 1px solid color-mix(in srgb, var(--palette-slate) 25%, white);
		vertical-align: top;
	}
	.p-table td:first-child {
		white-space: nowrap;
	}
	.p-table td.hit {
		color: color-mix(in srgb, var(--palette-rose) 40%, black);
	}
	.tr {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding-left: 10px;
		border-left: 2px solid color-mix(in srgb, var(--palette-slate) 25%, white);
	}
	.jargon {
		font-family: var(--mono);
		font-size: 0.74rem;
		color: color-mix(in srgb, var(--palette-slate) 70%, black);
	}
	.p-help {
		margin: 0;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
		font-size: 0.76rem;
		color: color-mix(in srgb, var(--palette-slate) 70%, black);
	}
	.risks {
		margin: 0;
		padding-left: 22px;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.risks li span {
		display: block;
		margin-bottom: 4px;
	}

	.room {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 0 0 16px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-strong);
		background: linear-gradient(180deg, color-mix(in srgb, var(--palette-indigo) 20%, black), color-mix(in srgb, var(--palette-slate) 15%, black));
		overflow: hidden;
	}
	.rm-bar {
		display: flex;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 6px;
		padding: 9px 16px;
		background: color-mix(in srgb, var(--palette-slate) 10%, black);
		font-size: 0.74rem;
		color: var(--fg-dim);
	}
	.seats {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 10px;
		padding: 0 16px;
	}
	.seat {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		padding: 12px 8px;
		border-radius: 10px;
		border: 1px solid var(--border);
		background: rgba(255, 255, 255, 0.02);
		text-align: center;
		opacity: 0.6;
	}
	.seat.now {
		opacity: 1;
		border-color: var(--tone);
		background: color-mix(in srgb, var(--tone) 10%, transparent);
	}
	.seat.asked {
		opacity: 0.85;
	}
	.seat b {
		font-size: 0.82rem;
	}
	.seat small {
		font-size: 0.68rem;
		line-height: 1.3;
		color: var(--fg-muted);
	}
	.av {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--c) 25%, var(--bg));
		border: 1.5px solid var(--c);
		color: var(--c);
		font-size: 0.7rem;
		font-weight: 700;
	}
	.av.big {
		width: 44px;
		height: 44px;
		font-size: 0.9rem;
	}
	.ask {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 0 16px;
	}
	.bubble {
		padding: 10px 14px;
		border-radius: 4px 14px 14px 14px;
		background: var(--surface-raised);
		border: 1px solid var(--border);
	}
	.bubble small {
		font-size: 0.68rem;
		color: var(--fg-dim);
	}
	.bubble p {
		margin: 2px 0 0;
		font-size: 0.98rem;
	}
	.room-opts,
	.said,
	.room > .fb,
	.room > .onward {
		margin: 0 16px;
	}
	.room .opt {
		border: 1px solid var(--border-strong);
		background: var(--glass);
		color: var(--fg);
		font-size: 0.88rem;
	}
	.room .opt:hover {
		border-color: var(--tone);
		background: color-mix(in srgb, var(--tone) 10%, transparent);
	}
	.said {
		align-self: flex-end;
		max-width: 80%;
		padding: 10px 14px;
		border-radius: 14px 4px 14px 14px;
		background: color-mix(in srgb, var(--tone) 18%, var(--bg));
		border: 1px solid color-mix(in srgb, var(--tone) 40%, transparent);
	}
	.said small {
		font-size: 0.68rem;
		color: var(--fg-dim);
	}
	.said p {
		margin: 2px 0 0;
	}
	.room > .fb {
		background: color-mix(in srgb, var(--bad) 12%, var(--bg));
		color: var(--fg);
	}
	.room > .fb.ok {
		background: color-mix(in srgb, var(--good) 12%, var(--bg));
	}
	.room .fb em {
		color: var(--fg-muted);
	}

	.note {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		padding: 10px 12px;
		border-radius: var(--radius-surface);
		border: 1px solid color-mix(in srgb, var(--bad) 45%, transparent);
		background: color-mix(in srgb, var(--bad) 10%, var(--bg));
		font-size: 0.85rem;
	}
	.note.ok {
		border-color: color-mix(in srgb, var(--tone) 50%, transparent);
		background: color-mix(in srgb, var(--tone) 10%, var(--bg));
	}
	.note :global(svg) {
		flex-shrink: 0;
	}
	.onward {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 10px 16px;
		margin-top: 6px;
		padding-top: 14px;
		border-top: 1px solid var(--border);
		font-size: 0.84rem;
		color: var(--fg-muted);
	}
	.link {
		border: 0;
		padding: 0;
		margin-left: 4px;
		background: none;
		color: var(--tone);
		font: inherit;
		text-decoration: underline;
		cursor: pointer;
	}
	.btn.small {
		align-self: flex-start;
		font-size: 0.78rem;
	}

	.side {
		position: sticky;
		top: 12px;
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 14px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border);
		background: var(--glass);
		font-size: 0.82rem;
	}
	.inv {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.inv > b {
		display: flex;
		align-items: center;
		gap: 7px;
		font-size: 0.95rem;
	}
	.inv svg {
		width: 18px;
		height: 18px;
		fill: none;
		stroke: var(--tone);
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.inv small {
		color: var(--fg-dim);
		font-size: 0.72rem;
	}
	.inv p {
		margin: 2px 0;
		line-height: 1.45;
		color: var(--fg-muted);
	}
	.scan {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 7px 9px;
		border-radius: 7px;
		background: var(--bg);
		border: 1px solid var(--border);
		font-family: var(--mono);
		font-size: 0.7rem;
		line-height: 1.45;
	}
	.scan b {
		font-family: inherit;
		font-size: 0.6rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.tag {
		padding: 5px 10px;
		border-radius: 999px;
		border: 1px solid var(--border-strong);
		background: none;
		color: var(--fg-muted);
		font: inherit;
		font-size: 0.76rem;
		cursor: pointer;
	}
	.tag.on {
		border-color: var(--c);
		background: color-mix(in srgb, var(--c) 22%, transparent);
		color: var(--fg);
	}
	.tag:disabled,
	.yn button:disabled {
		cursor: default;
	}
	.yn {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 6px;
	}
	.yn button {
		padding: 7px;
		border-radius: 8px;
		border: 1px solid var(--border-strong);
		background: none;
		color: var(--fg-muted);
		font: inherit;
		cursor: pointer;
	}
	.yn button.on {
		border-color: var(--tone);
		background: color-mix(in srgb, var(--tone) 18%, transparent);
		color: var(--fg);
	}
	.meter-row {
		display: flex;
		justify-content: space-between;
		font-size: 0.78rem;
		color: var(--fg-muted);
	}
	.meter-row b {
		color: var(--fg);
	}
	.gauge {
		height: 6px;
		margin-top: -6px;
		border-radius: 999px;
		background: var(--border);
		overflow: hidden;
	}
	.gauge i {
		display: block;
		height: 100%;
		background: var(--tone);
		transition: width 0.25s ease;
	}
	.lpills {
		display: flex;
		flex-wrap: wrap;
		gap: 5px;
	}
	.lpills span {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 3px 8px;
		border-radius: 999px;
		border: 1px dashed var(--border-strong);
		font-size: 0.7rem;
		color: var(--fg-dim);
	}
	.lpills span.on {
		border: 1px solid color-mix(in srgb, var(--tone) 60%, transparent);
		background: color-mix(in srgb, var(--tone) 15%, transparent);
		color: var(--fg);
	}
	.depth,
	.week,
	.tally,
	.who {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.depth li {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
		font-size: 0.78rem;
	}
	.depth li.thin span:first-child {
		color: var(--bad);
	}
	.pips {
		display: flex;
		gap: 3px;
	}
	.pips i {
		width: 14px;
		height: 8px;
		border-radius: 2px;
		background: var(--border);
	}
	.pips i.on {
		background: var(--good);
	}
	.week li {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 8px 9px;
		border-radius: 8px;
		border: 1px solid var(--border);
	}
	.week li.now {
		border-color: color-mix(in srgb, var(--tone) 60%, transparent);
		background: color-mix(in srgb, var(--tone) 8%, transparent);
	}
	.week li.future {
		opacity: 0.5;
	}
	.w-head {
		display: flex;
		justify-content: space-between;
		gap: 6px;
		align-items: center;
	}
	.w-head b {
		font-size: 0.78rem;
	}
	.week small {
		font-size: 0.68rem;
		color: var(--fg-dim);
	}
	.chip {
		flex-shrink: 0;
		padding: 0 7px;
		border-radius: 999px;
		font-size: 0.64rem;
		font-weight: 700;
		background: color-mix(in srgb, var(--good) 20%, transparent);
		color: var(--good);
	}
	.chip.through,
	.chip.taken {
		background: color-mix(in srgb, var(--bad) 20%, transparent);
		color: var(--bad);
	}
	.tally li {
		display: flex;
		align-items: baseline;
		gap: 8px;
		color: var(--fg-muted);
	}
	.tally b {
		font-size: 1.3rem;
		font-variant-numeric: tabular-nums;
		color: var(--fg);
	}
	.who li {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.who b {
		display: block;
		font-size: 0.78rem;
	}
	.who small {
		display: block;
		font-size: 0.68rem;
		line-height: 1.3;
		color: var(--fg-dim);
	}
	.slide {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 12px;
		aspect-ratio: 16 / 10;
		border-radius: 6px;
		background: white;
		color: color-mix(in srgb, var(--palette-slate) 20%, black);
		border-top: 4px solid color-mix(in srgb, var(--palette-sky) 35%, black);
		overflow: hidden;
	}
	.slide b {
		font-size: 0.8rem;
	}
	.slide p {
		display: -webkit-box;
		-webkit-line-clamp: 6;
		line-clamp: 6;
		-webkit-box-orient: vertical;
		overflow: hidden;
		margin: 0;
		font-size: 0.66rem;
		line-height: 1.4;
		color: color-mix(in srgb, var(--palette-sky) 55%, black);
	}
	.slide span {
		margin-top: auto;
		font-size: 0.66rem;
		font-weight: 700;
		color: color-mix(in srgb, var(--palette-sky) 35%, black);
	}
	.foot {
		font-size: 0.74rem;
		line-height: 1.4;
		color: var(--fg-muted);
	}

	.paths {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.path-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		align-items: center;
		gap: 12px;
		padding: 8px 12px;
		border-radius: 10px;
		border: 1px solid var(--border);
		background: var(--surface-raised);
		font-size: 0.86rem;
	}
	.pr-out {
		min-width: 80px;
		text-align: right;
		font-size: 0.78rem;
		font-weight: 700;
		color: var(--good);
	}
	.pr-out.through,
	.pr-out.taken {
		color: var(--bad);
	}
	.compare {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		margin: 0;
		font-size: 0.88rem;
		line-height: 1.5;
		color: var(--fg-muted);
	}
	.compare :global(svg) {
		flex-shrink: 0;
		margin-top: 4px;
		color: var(--tone);
	}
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

	@container player (max-width: 900px) {
		.board {
			grid-template-columns: 1fr;
		}
		.side {
			position: static;
		}
		.takeaways {
			grid-template-columns: 1fr;
		}
	}
	@container player (max-width: 700px) {
		.k-body,
		.r-opts,
		.layers,
		.opts.compact {
			grid-template-columns: 1fr;
		}
		.queue {
			border-right: 0;
		}
		.path {
			grid-template-columns: 1fr 1fr;
		}
		.seats {
			grid-template-columns: 1fr 1fr;
		}
		.paper {
			padding: 18px;
		}
	}
</style>
