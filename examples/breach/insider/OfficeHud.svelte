<script module lang="ts">
	import { OFFICE_DATA as DATA } from '../internal/office.gen.js';
	import { klassByKey as klassOf } from '../internal/rules.js';

	export { place } from './meeting-talk.js';

	/** A skill as a player reads it. */
	export const SKILL_WORD: Record<string, string> = { social: 'People', tech: 'Tech', analysis: 'Analysis', opsec: 'Opsec' };
	/** Seconds a task's mini-game gains per point of the character's skill in
	 *  the task's kind of work. Nothing at 0 or below: a perk, never a penalty. */
	export const PERK_S = 3;
	/** The time a character earns at a task's mini-game, and why. Worm steps
	 *  have no skill, so no perk. */
	export function perkFor(klassKey: string | undefined, task: string): { seconds: number; label: string } | undefined {
		const skill = DATA.tasks.find((t) => t.key === task)?.skill;
		if (!skill || !klassKey) return undefined;
		const k = klassOf(klassKey);
		const n = k.skills[skill as keyof typeof k.skills] ?? 0;
		return n > 0 ? { seconds: PERK_S * n, label: `${k.name.replace(/^The /, '')} · ${SKILL_WORD[skill] ?? skill} +${n}` } : undefined;
	}

	/** A sweep's read, in words: how lucky it was decides how much it says. */
	export const READ: Record<string, string> = { botch: 'bad luck', fail: 'bad luck', partial: 'fair read', clean: 'good read', critical: 'best read' };
</script>

<script lang="ts">
	// ── The office HUD ────────────────────────────────────────────────────────
	// Everything Insider Threat puts over the first-person view: the scoreboard,
	// who you are, your actions, the work at the station you stand at, what you
	// perceived, your case file, the meeting, and the end. It renders the
	// server's view and sends intents; it decides nothing. A station offered here
	// is offered because office.gen.ts says it hosts that work — whether it
	// takes is the server's answer. Designed in showcase/src/routes/mockups/
	// office-hud; the radar and the waypoints are InsiderThreat.svelte's, since
	// they ride the camera.
	//
	// Keyboard only, and none of it needs the mouse: 1–9 pick work or a choice,
	// Q sweeps, R plays the signature (on whoever you aim at, where it takes a
	// person), B lifts from whoever is lit up in reach, M calls a meeting, X
	// stops work, J opens the case file, 0 skips a vote. Every press is
	// answered under the crosshair: what happened, or why not.
	import { setContext, untrack } from 'svelte';
	import { TASK_GAMES, TASK_HOST, type TaskHost, type TaskKey, type TaskResult } from './tasks/index.js';
	import { Figure, HudCard, Icon, Pips, type IconName } from 'showcase';
	import { OFFICE_DATA, type OfficeStation } from '../internal/office.gen.js';
	import { klassByKey } from '../internal/rules.js';
	import { kitFor } from '../hud/kit.js';
	import type { FigureLook } from './figures.js';
	import ShiftOver from './ShiftOver.svelte';
	import MeetingTalk from './MeetingTalk.svelte';
	import VoteBoard from './VoteBoard.svelte';
	import { voteRows, voteSummary } from './vote-result.js';
	import { SIGNS, place } from './meeting-talk.js';
	import { BadgePrinter, Drawer, HAZARD_SCENE, SealedDoor } from './scenes/index.js';
	import { SHIFT_ICON, SHIFT_TONE, shiftRows } from './shift-list.js';
	import type { Perceived } from '../net.svelte.js';
	import type { OfficeView } from '../wire.gen.js';

	export interface OfficeActions {
		channel(station: string, act: string): void;
		lift(seat: string): void;
		cancel(): void;
		sweep(): void;
		signature(site?: string, seat?: string): void;
		callMeeting(): void;
		vote(seat: string): void;
	}

	/** A move the office said no to, stamped so two alike are said twice. */
	export interface Refusal {
		text: string;
		at: number;
	}

	/** One line said in a meeting, by seat. */
	export interface MeetingSay {
		seat: string;
		text: string;
	}
	/** The meeting's talk: what has been said, and how to say more. */
	export interface MeetingChat {
		messages: MeetingSay[];
		onsend: (text: string) => void;
		/** A word on where the talk is, beside the panel's title: "offline". */
		note?: string;
	}

	/** A shift a server restart brought back. key names the table object (id
	 *  and epoch), so the toast is said once per restart, not per refresh. */
	export interface Resumed {
		key: string;
		downMs: number;
	}

	interface Props {
		office: OfficeView;
		reactions: Perceived[];
		/** The station this player is standing at, if any. */
		near: OfficeStation | null;
		/** The zone this player is standing in. */
		zone: string;
		act: OfficeActions;
		/** This player's lobby character, for the plate. */
		look?: FigureLook;
		/** Whoever a lift would take: in reach, nearest the crosshair, in sight. */
		liftable?: string | null;
		/** Whoever the crosshair is on, in sight. */
		aimed?: string | null;
		/** Whether the one a lift would take is facing you (within the office's
		 *  lift cone): a lift lands from behind and fumbles face to face. */
		liftSeen?: boolean | null;
		refusal?: Refusal | null;
		resumed?: Resumed | null;
		/** Ends the match for the table. Absent for a player who may not. */
		onleave?: () => void;
		/** A phone: the board shrinks, the bottom corners clear for the thumbs,
		 *  and the work here is a slot held under the right thumb. */
		touch?: boolean;
		/** Everybody's lobby character, by seat: a meeting shows faces, which
		 *  stick in the memory better than generated names. */
		looks?: Record<string, FigureLook>;
		/** A meeting's talk. Without it there is no chat panel: the office has
		 *  no way to carry words between players yet. */
		chat?: MeetingChat;
		/** Told when a task's mini-game opens over the view and when it closes:
		 *  the scene stops walking and looking while it is open. */
		onbusy?: (open: boolean) => void;
	}
	let {
		office,
		reactions,
		near,
		zone,
		act,
		look,
		liftable = null,
		aimed = null,
		liftSeen = null,
		refusal = null,
		resumed = null,
		onleave,
		touch = false,
		looks,
		chat,
		onbusy
	}: Props = $props();

	// The clock does not stop for a restart, so a resumed shift can open with a
	// meeting gone or a cooldown jumped; the toast says why. Keyed on the string
	// alone: `resumed` is rebuilt on every view, and an effect that tracked it
	// would cancel its own timer on the next frame.
	const resumedKey = $derived(resumed?.key ?? '');
	let resumedToast = $state('');
	$effect(() => {
		const key = resumedKey;
		if (!key) return;
		const seen = `breach:resumed:${key}`;
		if (sessionStorage.getItem(seen)) return;
		sessionStorage.setItem(seen, '1');
		const secs = Math.max(1, Math.round(untrack(() => resumed?.downMs ?? 0) / 1000));
		resumedToast = `Back on shift — server restarted, ${secs}s passed.`;
		const t = setTimeout(() => (resumedToast = ''), 6000);
		return () => clearTimeout(t);
	});

	const D = OFFICE_DATA;
	/** The area a station stands in, first rectangle that holds it, as the server reads it. */
	function zoneOfStation(id: string): string {
		const s = D.stations.find((x) => x.id === id);
		if (!s) return '';
		return D.zones.find((z) => s.x >= z.rect.x0 && s.x <= z.rect.x1 && s.z >= z.rect.z0 && s.z <= z.rect.z1)?.key ?? '';
	}
	const nameOf = {
		station: (id: string) => D.stations.find((s) => s.id === id)?.name ?? id,
		zone: (k: string) => D.zones.find((z) => z.key === k)?.name ?? k,
		task: (k: string) => D.tasks.find((t) => t.key === k)?.name ?? D.milestones.find((m) => m.key === k)?.name ?? k,
		job: (k: string) => D.archetypes.find((a) => a.key === k)?.name ?? k,
		handle: (id: string) => office.players.find((x) => x.seatId === id)?.handle ?? id,
		seat: (id: string) => {
			const p = office.players.find((x) => x.seatId === id);
			return p ? `${p.handle} · ${nameOf.job(p.archetype)}` : id;
		}
	};

	// ── The clock ─────────────────────────────────────────────────────────────
	let now = $state(Date.now());
	$effect(() => {
		const t = setInterval(() => (now = Date.now()), 250);
		return () => clearInterval(t);
	});
	const secs = (ms: number) => Math.max(0, Math.ceil((ms - now) / 1000));
	const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

	type Cooldown = { untilUnixMs: number; lengthMs: number; charges: number };
	/** One action's clock as the slot draws it: ready, and how far round the
	 *  next charge is. A banked charge (Patience) is ready while the rest come. */
	function cool(c: Cooldown | undefined) {
		if (!c?.lengthMs) return { ready: true, frac: 1, left: 0 };
		const wait = Number(c.untilUnixMs) - now - (c.charges - 1) * Number(c.lengthMs);
		return { ready: wait <= 0, frac: Math.min(1, 1 - wait / Number(c.lengthMs)), left: Math.max(0, Math.ceil(wait / 1000)) };
	}

	const me = $derived(office.me);
	const kit = $derived(me?.klassKey ? klassByKey(me.klassKey) : null);
	const hue = $derived(kit?.color ?? 'var(--accent)');
	/** Where the insider is on the worm's path. No `next` means every step is done. */
	const nextOrder = $derived(
		me?.next ? (D.milestones.find((m) => m.key === me.next!.milestone)?.order ?? 0) : D.milestones.length + 1
	);
	const playing = $derived(office.phase === 'playing' && !!me?.seatId && !me.escorted);

	// ── The scoreboard ───────────────────────────────────────────────────────
	/** The match clock: the worm has until it runs out, and holding out to it is
	 *  the loyal win. A meeting stops it, and then the view says what is left. */
	const left = $derived(
		office.phase === 'playing' ? secs(Number(office.endsUnixMs)) : Math.ceil(Number(office.leftMs) / 1000)
	);
	const urgency = $derived(office.phase !== 'playing' ? '' : left <= 30 ? 'red' : left <= 60 ? 'amber' : '');
	/** hud-state's one ladder: when the clock goes amber the chrome does too. */
	const chrome = $derived(urgency === 'red' ? 'var(--palette-red)' : urgency === 'amber' ? 'var(--palette-amber)' : 'var(--accent)');
	const heldPct = $derived(Math.min(100, 100 * (1 - left / D.tunables.matchS)));
	/** The team bar: every loyal list tick, shown on the worm counter's lag. */
	const barPct = $derived(office.barTarget ? Math.min(100, (100 * office.barShown) / office.barTarget) : 0);
	/** Who is nearer their finish, in the race's own fractions. The loyal side
	 *  has two: fill the bar, or hold out to the clock. */
	const wormAhead = $derived(office.wormShown / D.milestones.length > Math.max(heldPct, barPct) / 100);

	// ── Your shift ───────────────────────────────────────────────────────────
	const rows = $derived(shiftRows(me, D));
	const listDone = $derived(me?.list?.filter((it) => it.done).length ?? 0);

	// ── Work at this station ─────────────────────────────────────────────────
	/** What can be done here: its tasks, and — for the insider, at the right
	 *  kind of station — the worm's next step, listed as just another job. */
	const work = $derived.by(() => {
		if (!near) return [];
		// Lit when it is on your list here, so the prompt agrees with the list.
		// The same task anywhere in this area is yours: the server ticks it there too.
		const here = zoneOfStation(near.id);
		const item = (k: string) =>
			me?.list?.find((it) => it.task === k && !it.done && it.station === near.id) ??
			me?.list?.find((it) => it.task === k && !it.done && zoneOfStation(it.station) === here);
		const out: { key: string; label: string; mine: boolean; task?: boolean; waiting?: string[] }[] = near.tasks.map((k) => {
			const it = item(k);
			return { key: k, label: nameOf.task(k), mine: !!it, task: true, waiting: it?.after?.length ? it.after.map(nameOf.task) : undefined };
		});
		const next = me?.next;
		if (next && next.stations.includes(near.id)) {
			out.push({ key: next.milestone, label: `${nameOf.task(next.milestone)}${next.ready ? '' : ' (worm still spreading)'}`, mine: true });
		}
		// Clean desk: a snapped key shows only to whoever stands at the desk.
		const drawer = me?.drawers?.find((d) => d.station === near.id);
		if (drawer?.papers) out.push({ key: 'swipe_papers', label: 'Swipe the papers from the open drawer', mine: false });
		if (drawer && fixer) out.push({ key: 'fix_drawer', label: 'Fix the drawer lock', mine: true });
		if (near.id === D.badges.reissueAt) out.push({ key: 'reissue_badge', label: 'Get your badge reissued', mine: false });
		// A hazard here: secure it, or for the insider, use it. Either charges
		// the Signature, and either looks like work to whoever is watching.
		const hz = me?.hazards?.find((h) => h.station === near.id);
		const kind = hz && D.hazards.kinds.find((k) => k.key === hz.kind);
		if (kind) out.unshift({ key: 'hazard', label: `${me?.insider ? kind.use : kind.secure} · +1 signature charge`, mine: true });
		return out;
	});
	/** Work in progress, as a ring round the reticle. The view says only when it
	 *  ends, so its start is when this HUD first saw it (a plain cache, not state). */
	let workFrom = { key: '', at: 0 };
	const working = $derived.by(() => {
		const c = me?.channel;
		if (!c) return null;
		const key = `${c.station}|${c.act}|${c.endsUnixMs}`;
		if (workFrom.key !== key) workFrom = { key, at: now };
		const ends = Number(c.endsUnixMs);
		const step = D.milestones.some((m) => m.key === c.act);
		// A won task is done on the office's next beat: nothing to wait out.
		if (hasGame(c.act) && !step) return null;
		// A worm step is too, unless the station slows it; a beat's leftover is no wait.
		if (step && ends - now < 500) return null;
		const st = D.stations.find((x) => x.id === c.station);
		const rack = st?.kind === 'build_rack' || st?.kind === 'registry_rack';
		const name = step
			? `${rack ? 'Hardened, or the Architect’s racks' : 'Hardened station'}: ${secs(ends)}s more`
			: c.act === 'hazard'
				? me?.insider
					? 'Using the hazard'
					: 'Securing the hazard'
				: (CHORES[c.act] ?? nameOf.task(c.act));
		return { name, step, frac: Math.min(1, (now - workFrom.at) / Math.max(1, ends - workFrom.at)), left: secs(ends) };
	});
	/** The acts beyond office.yaml's tasks, by the names the prompt gives them. */
	const CHORES: Record<string, string> = {
		swipe_papers: 'Swiping the papers',
		fix_drawer: 'Fixing the drawer lock',
		reissue_badge: 'Getting your badge reissued'
	};
	/** Drawers are the fixing job's, or anybody's once nobody with it is left. */
	const fixer = $derived(
		me?.archetype === D.drawers.fixedBy || !office.players.some((p) => !p.escorted && p.archetype === D.drawers.fixedBy)
	);

	// ── The scenes: what is at this station, and the hold you are in ─────────
	type HazardKey = keyof typeof HAZARD_SCENE;
	const isHazard = (k: string | undefined): k is HazardKey => !!k && k in HAZARD_SCENE;
	type Scene =
		| { kind: 'hazard'; hazard: HazardKey; act: 'none' | 'secure' | 'use' }
		| { kind: 'drawer'; drawer: 'swipe' | 'fix' }
		| { kind: 'badge' };
	/** A mistake or a broken drawer at the station you stand at, drawn beside
	 *  the prompt as it sits there. The hazard first, as the prompt lists it. */
	const hereScene = $derived.by((): Scene | null => {
		if (!near) return null;
		const hz = me?.hazards?.find((h) => h.station === near.id)?.kind;
		if (isHazard(hz)) return { kind: 'hazard', hazard: hz, act: 'none' };
		const d = me?.drawers?.find((x) => x.station === near.id);
		if (d && (d.papers || fixer)) return { kind: 'drawer', drawer: d.papers ? 'swipe' : 'fix' };
		return null;
	});
	/** The hold's own scene, for the work that has no mini-game. */
	const holdScene = $derived.by((): Scene | null => {
		const c = me?.channel;
		if (!c) return null;
		if (c.act === 'hazard') {
			const hz = me?.hazards?.find((h) => h.station === c.station)?.kind;
			return isHazard(hz) ? { kind: 'hazard', hazard: hz, act: me?.insider ? 'use' : 'secure' } : null;
		}
		if (c.act === 'swipe_papers') return { kind: 'drawer', drawer: 'swipe' };
		if (c.act === 'fix_drawer') return { kind: 'drawer', drawer: 'fix' };
		if (c.act === 'reissue_badge') return { kind: 'badge' };
		return null;
	});
	/** How far the hold is, every frame: the ring's own clock ticks four times
	 *  a second, which would make a scene jerk. */
	let holdP = $state(0);
	const holdKey = $derived(holdScene && me?.channel ? `${me.channel.station}|${me.channel.act}|${me.channel.endsUnixMs}` : '');
	$effect(() => {
		if (!holdKey) return;
		const ends = untrack(() => Number(me?.channel?.endsUnixMs ?? 0));
		let raf = requestAnimationFrame(function tick() {
			holdP = Math.min(1, Math.max(0, (Date.now() - workFrom.at) / Math.max(1, ends - workFrom.at)));
			raf = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(raf);
	});

	// ── Actions ──────────────────────────────────────────────────────────────
	/** SeatPlate's slot states: ready glows, locked is hatched, and a slot on
	 *  its cooldown draws its outline back round as the time comes. The
	 *  signature is its own wide key, charging amber from the floor. */
	const cds = $derived.by(() => {
		void now; // re-read on the clock, so a ring fills as it goes
		const c = me?.cooldowns;
		return { work: cool(c?.work), sweep: cool(c?.sweep), lift: cool(c?.lift), call: cool(c?.call) };
	});
	/** The Signature is paid in hazard charges, not waited for: secure (or, for
	 *  the insider, use) hazards to fill it. */
	const sigNeed = D.hazards.signatureCharges;
	const sigHave = $derived(Math.min(me?.charges ?? 0, sigNeed));
	const sigSay = $derived(`${sigHave}/${sigNeed} charges`);
	// ── Calling a meeting ────────────────────────────────────────────────────
	/** office.yaml's meeting_window_s: how long a worm sign you saw lets you
	 *  call a meeting. */
	const WINDOW_S = 20;
	/** The worm's signs as a witness would put them. Ordinary work (a job's
	 *  lamp, a clatter) never opens a window. */
	const SIGN: Record<string, string> = Object.fromEntries(SIGNS.map((x) => [x.key, x.text]));
	/** The window you have now: the latest to close, and the sign that opened
	 *  it while that sign is still in what you perceived. */
	const callWindow = $derived.by(() => {
		const open = (me?.windows ?? []).filter((w) => Number(w.closesUnixMs) > now);
		if (!open.length) return null;
		const w = open.reduce((a, b) => (Number(a.closesUnixMs) >= Number(b.closesUnixMs) ? a : b));
		const r = reactions.find((x) => x.id === w.reaction);
		return { sign: r ? SIGN[r.key] : undefined, left: secs(Number(w.closesUnixMs)) };
	});
	const isManager = $derived(me?.archetype === 'manager');
	function callMeeting() {
		if (me?.canCall || callWindow) return act.callMeeting();
		if (isManager) return tell(`Meeting ready in ${cds.call.left}s`, 'no');
		tell(`Nothing to report: you can call a meeting within ${WINDOW_S} s of seeing a worm sign`, 'no');
	}
	const meetingTip = `Call a meeting: within ${WINDOW_S} s of seeing a worm sign (lights flicker, screens glitch, racks turn amber, every screen goes green). Ordinary work never counts. The Manager can call one any time.`;

	/** The one place chance stays: a sweep is 2d6 plus your analysis. */
	const analysis = $derived(me?.klassKey ? (klassByKey(me.klassKey).skills.analysis ?? 0) : 0);
	const slots = $derived<{ key: string; icon: IconName; name: string; sub?: string; subTone?: string; title?: string; hot?: boolean; ready: boolean; cd: ReturnType<typeof cool> }[]>([
		{
			key: 'Q',
			icon: 'search',
			name: 'Sweep',
			sub: 'chance + analysis',
			title: `Sweep · chance + your analysis (${analysis >= 0 ? '+' : ''}${analysis}): luck decides how much it tells you`,
			ready: playing && cds.sweep.ready,
			cd: cds.sweep
		},
		{ key: 'B', icon: 'hand', name: 'Lift', ready: playing && cds.lift.ready && !!liftable && !me?.channel, cd: cds.lift },
		// Only the Manager's own call waits on a clock; a witness's is the window.
		{
			key: 'M',
			icon: 'bell',
			name: 'Meeting',
			sub: callWindow ? `${callWindow.left}s to call` : isManager ? (cds.call.ready ? 'ready' : undefined) : 'after a sign',
			subTone: callWindow || isManager ? 'go' : 'dim',
			title: meetingTip,
			hot: !!callWindow,
			ready: playing && (!!me?.canCall || !!callWindow),
			cd: callWindow || !isManager ? cool(undefined) : cds.call
		}
	]);
	const sigReady = $derived(sigHave >= sigNeed);

	// ── The phone's station slot ─────────────────────────────────────────────
	/** Held to work: the first job here on your list, else the first job here.
	 *  The prompt's rows still offer the rest to a tap. */
	const useWork = $derived(work.find((w) => w.mine) ?? work[0]);
	const useVerb = $derived(D.tasks.find((t) => t.key === useWork?.key)?.verb ?? 'use');
	let holding = false;
	function useDown(e: PointerEvent) {
		if (!near || !useWork || !playing) return;
		navigator.vibrate?.(10);
		if (hasGame(useWork.key)) return startWork(near.id, useWork.key);
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		holding = true;
		act.channel(near.id, useWork.key);
	}
	// ponytail: a release before the server's channel lands cancels nothing, so
	// that work runs on; track the sent intent if quick taps start jobs.
	function useUp() {
		if (holding && me?.channel) act.cancel();
		holding = false;
	}

	// ── Under the crosshair: what just happened ──────────────────────────────
	/** One line under the reticle for a few seconds — the server's no, a result,
	 *  a finding that matters now — so no press goes unanswered. Newest wins. */
	const SAY_MS = 3500;
	let say = $state<{ text: string; tone: 'no' | 'ok' | 'news'; at: number } | null>(null);
	const tell = (text: string, tone: 'no' | 'ok' | 'news' = 'news') => (say = { text, tone, at: performance.now() });
	const saying = $derived.by(() => {
		void now; // re-read on the clock, so the line leaves on time
		return say && performance.now() - say.at < SAY_MS ? say : null;
	});
	/** "illegal: get closer first" → "Get closer first": the code is the wire's. */
	const plain = (s: string) => {
		const t = s.replace(/^[a-z_]+: /, '');
		return t.charAt(0).toUpperCase() + t.slice(1);
	};
	$effect(() => {
		if (!refusal) return;
		// A refusal of a win just sent is said in the game's own result card.
		const t = untrack(() => task);
		if (t?.sentAt && refusal.at >= t.sentAt - 50) {
			untrack(() => task && (task = { ...task, status: { text: `Couldn’t count it: ${plain(refusal.text).replace(/^./, (c) => c.toLowerCase())}`, tone: 'no' } }));
			return;
		}
		tell(plain(refusal.text), 'no');
	});
	// A new finding or a new badge is said as it lands; what was there when the
	// HUD mounted is not news.
	let lastNote: string | null = null;
	$effect(() => {
		const n = me?.notes?.at(-1);
		const key = n ? JSON.stringify(n) : '';
		if (lastNote !== null && key && key !== lastNote) tell(urgent(n!), n!.kind === 'denied' || n!.kind === 'bumped' ? 'no' : 'news');
		lastNote = key;
	});
	let badgesHeld: number | null = null;
	$effect(() => {
		const held = me?.badges ?? [];
		if (badgesHeld !== null && held.length > badgesHeld) tell(`Got ${nameOf.handle(held[held.length - 1])}'s badge`, 'ok');
		badgesHeld = held.length;
	});

	// ── Pickers: a signature with more than one target, a vote ───────────────
	type Choice = { label: string; value: string };
	/** A strip above the action bar, not a modal: you keep walking and looking.
	 *  `confirm` is what R again picks. */
	let picker = $state<{ title: string; choices: Choice[]; confirm?: string; pick: (v: string) => void } | null>(null);

	/** Whoever is lit up in reach. The server checks the reach again, and
	 *  whether they were facing you decides whether it came away. */
	function lift() {
		if (!me) return;
		if (me.channel) return tell('Your hands are busy — X stops the work', 'no');
		if (!liftable) return tell('Nobody in reach — walk right up to them', 'no');
		if (!cds.lift.ready) return tell(`Lift ready in ${cds.lift.left}s`, 'no');
		act.lift(liftable);
		tell(`You reach for ${nameOf.handle(liftable)}'s badge`);
	}

	// ── What a lift, an accusation and a sweep will do, before you try ──────
	/** A read printout (the insider's): the next lift lands even face to face. */
	const pretext = $derived(!!me?.pretext);
	const liftSay = $derived(
		pretext
			? { text: 'Your pretext: it will land', tone: 'ok' }
			: liftSeen === false
				? { text: 'Behind them: it will land', tone: 'ok' }
				: liftSeen
					? { text: 'They’re facing you: it will fumble', tone: 'warn' }
					: null
	);
	/** Any revealed worm step, anybody's: what an accusation stands on. The
	 *  server tells only a Threat Hunter, who is the one who can accuse. */
	const evidence = $derived(!!me?.evidence);

	/** The signature on what is in front of you: whoever you aim at, the zone you
	 *  stand in, the one thing sealed. A list only when that does not decide. */
	function signature() {
		if (!me) return;
		if (!sigReady) return tell(`Signature at ${sigSay} — find a hazard to charge it`, 'no');
		const others = office.players.filter((p) => p.seatId !== me.seatId && !p.escorted);
		switch (me.klassKey) {
			case 'hunter':
				if (aimed) return act.signature(undefined, aimed);
				picker = {
					title: 'Attribution — aim at them, or name who',
					choices: others.map((p) => ({ label: nameOf.seat(p.seatId), value: p.seatId })),
					pick: (seat) => act.signature(undefined, seat)
				};
				return;
			case 'architect': {
				const zones = D.zones.filter((z) => z.key !== 'break');
				const here = zones.some((z) => z.key === zone) ? zone : undefined;
				picker = {
					title: here ? `Segment — R again seals the ${nameOf.zone(here)}` : 'Segment — seal which area',
					confirm: here,
					choices: zones.map((z) => ({ label: z.name, value: z.key })),
					pick: (z) => act.signature(z)
				};
				return;
			}
			case 'state':
				if (me.insider) break;
				if (office.sealed.length === 0) return tell('Nothing is sealed to break open', 'no');
				if (office.sealed.length === 1) return act.signature(office.sealed[0]);
				picker = {
					title: 'Break-glass — open which area',
					choices: office.sealed.map((z) => ({ label: nameOf.zone(z), value: z })),
					pick: (z) => act.signature(z)
				};
				return;
			case 'maintainer':
				if (!me.insider && !near) return tell('Stand at a station to leave a canary', 'no');
		}
		act.signature();
	}

	/** A vote may be cast from the moment a meeting opens: it ends as soon as
	 *  everybody has voted, or when its clock runs out. */
	/** At a station with nothing running: its work is offered under the crosshair. */
	const atStation = $derived(playing && !!near && !me?.channel);
	/** Somebody in front of you a key can act on. */
	const ctxShown = $derived(playing && !me?.channel && (!!liftable || (!!aimed && me?.klassKey === 'hunter')));
	const voting = $derived(
		!!office.meeting && (office.meeting.stage === 'vote' || office.meeting.stage === 'discuss') && !office.meeting.myVote && !!me?.seatId && !me.escorted && me.seatId !== office.meeting.defendant
	);
	/** Everybody with a vote here: the accused of a trial has none. */
	const voters = $derived(office.players.filter((p) => !p.escorted && p.seatId !== office.meeting?.defendant).length);
	/** Who you can vote for: everybody still in the building but you. */
	const candidates = $derived(office.players.filter((p) => !p.escorted && p.seatId !== me?.seatId));
	let caseOpen = $state(false);

	// ── The meeting's talk ───────────────────────────────────────────────────
	/** Talk is open for the whole meeting, before and after your vote. */
	const talking = $derived(!!chat && !!office.meeting && office.meeting.stage !== 'result' && !!me?.seatId && !me.escorted);

	// ── The count ────────────────────────────────────────────────────────────
	/** Once a vote is counted the room sees who voted for whom, and who goes,
	 *  for a few seconds before the shift picks up. */
	const counted = $derived(office.meeting?.stage === 'result' ? office.meeting : null);
	/** Everybody who could vote in it: the one walked out was still in. */
	const countedVoters = $derived(
		counted ? office.players.filter((p) => (!p.escorted || p.seatId === counted.escorted) && p.seatId !== counted.defendant).map((p) => p.seatId) : []
	);
	const summary = $derived(
		counted
			? voteSummary(counted.votes, { out: counted.escorted, trial: counted.kind === 'trial', voters: countedVoters.length, me: me?.seatId, nameOf: nameOf.handle })
			: null
	);
	/** The rows come in one by one; the headline lands after them. */
	const ROW_S = 0.3;
	const headlineAt = $derived(counted ? voteRows(counted.votes, counted.escorted, countedVoters).length * ROW_S + 0.15 : 0);
	/** Where you were before the meeting pulled everybody to the break room:
	 *  what "I was at…" starts on. */
	let lastPlace = $state<string | null>(null);
	$effect(() => {
		if (office.meeting || office.phase !== 'playing') return;
		const here = near ? near.name : zone ? nameOf.zone(zone) : null;
		if (here) lastPlace = here;
	});
	/** Places this player can name: where they were, where their list and
	 *  findings took them, then every station and area. */
	const places = $derived.by(() => {
		const out: string[] = [];
		const add = (p: string | null | undefined) => p && !out.includes(p) && out.push(p);
		add(lastPlace);
		for (const it of me?.list ?? []) if (it.done || it.next) add(nameOf.station(it.station));
		for (const n of [...(me?.notes ?? [])].reverse()) add(n.station ? nameOf.station(n.station) : nameOf.zone(n.zone));
		for (const st of D.stations) add(st.name);
		for (const z of D.zones) add(z.name);
		return out;
	});
	const lastSweep = $derived([...(me?.notes ?? [])].reverse().find((n) => n.kind === 'sweep'));
	const sweepPlace = $derived(lastSweep ? (lastSweep.station ? nameOf.station(lastSweep.station) : nameOf.zone(lastSweep.zone)) : undefined);
	/** The worm sign you saw last, if you saw one. */
	const lastSign = $derived([...reactions].reverse().find((r) => SIGN[r.key])?.key);
	const handleOf = (seat: string | null) => (seat ? nameOf.handle(seat) : '…');
	const talkPeople = $derived(candidates.map((p) => ({ seat: p.seatId, name: nameOf.handle(p.seatId), job: nameOf.job(p.archetype) })));

	function onKey(e: KeyboardEvent) {
		if ((e.target as HTMLElement)?.closest?.('input, textarea, select, [data-own-keys]')) return;
		press(e.code, e.key >= '0' && e.key <= '9' ? Number(e.key) : -1);
	}
	/** A key, or a tap on whatever shows that key: a phone has only the taps. */
	function press(code: string, n = -1) {
		if (code === 'KeyJ' && me?.seatId) caseOpen = !caseOpen;
		const open = picker;
		if (open) {
			const choice = n >= 1 && n <= open.choices.length ? open.choices[n - 1].value : code === 'KeyR' ? open.confirm : undefined;
			if (choice !== undefined) open.pick(choice);
			if (choice !== undefined || code === 'Escape') picker = null;
			return;
		}
		if (voting) {
			if (n === 0) act.vote('');
			else if (n >= 1 && n <= candidates.length) act.vote(candidates[n - 1].seatId);
			return;
		}
		if (!playing || task) return;
		if (n >= 1 && n <= work.length && near) startWork(near.id, work[n - 1].key);
		else if (code === 'KeyQ') act.sweep();
		else if (code === 'KeyR') signature();
		else if (code === 'KeyB') lift();
		// Sent even when it will be refused: the refusal says why.
		else if (code === 'KeyM') callMeeting();
		else if (code === 'KeyX' && me?.channel) act.cancel();
	}
	$effect(() => {
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});

	// ── A task's mini-game, in place of the hold ─────────────────────────────
	// Choosing a task (or the insider's worm step) opens its game over the view.
	// Winning it sends the work to the office as before, whose ring then
	// finishes the job; losing, running out of time or stopping sends nothing.
	// The office still times every task, so a won game is followed by that ring.
	const hasGame = (k: string): k is TaskKey => k in TASK_GAMES;
	type OpenTask = {
		key: TaskKey;
		station: string;
		zone: string;
		seed: number;
		result: TaskResult | null;
		/** Sent to the office the moment it was won, and when. */
		sentAt?: number;
		/** The list row it should cross off, by index, or -1 for work that is
		 *  not on your list; the list as it stood, to tell a fresh deal. */
		row?: number;
		listKey?: string;
		/** The worm step it was, for the insider. */
		step?: string;
		/** What the office made of it, said in the result card. */
		status?: { text: string; tone: 'ok' | 'no' | 'wait' };
	};
	let task = $state<OpenTask | null>(null);
	const listKeyOf = () => (me?.list ?? []).map((it) => `${it.task}@${it.station}`).join(',');
	/** The row a won task crosses off, as the office picks it (shift.go tick):
	 *  this station's first, then the same task anywhere in the area. */
	function rowFor(key: string, station: string) {
		const list = me?.list ?? [];
		const open = (it: (typeof list)[number]) => it.task === key && !it.done && !it.after?.length;
		const i = list.findIndex((it) => open(it) && it.station === station);
		return i >= 0 ? i : list.findIndex((it) => open(it) && zoneOfStation(it.station) === zoneOfStation(station));
	}
	let seedNext = Math.floor(Math.random() * 100000);
	let closeAfter: ReturnType<typeof setTimeout> | undefined;
	/** How long a game's result stays up before it closes on its own. */
	const RESULT_MS = 6000;

	/** The work at a station: its game when it has one, else the hold. The
	 *  checks the office would refuse on are made first, so a game is never
	 *  won for nothing. */
	function startWork(station: string, key: string) {
		if (!hasGame(key)) return act.channel(station, key);
		const waiting = work.find((w) => w.key === key)?.waiting;
		if (waiting?.length) return tell(`Do ${waiting[0]} first`, 'no');
		// A badge door the office will not let you through: you are not really in.
		const area = D.zones.find((z) => z.key === zoneOfStation(station));
		if (area?.badge && me && !area.badge.includes(me.archetype) && !me.badges?.length)
			return tell(`Your badge doesn’t open the ${area.name.toLowerCase()}: lift one that does`, 'no');
		if (!cds.work.ready) return tell(`Hands free in ${cds.work.left}s`, 'no');
		if (office.sealed.includes(zone)) return tell('That area is sealed off', 'no');
		const next = me?.next;
		if (next?.milestone === key && !next.ready && !(me?.papers && key !== 'call')) return tell('The worm has not spread far enough yet', 'no');
		task = { key, station, zone, seed: seedNext++, result: null };
		onbusy?.(true);
	}
	/** Closes the game. A win was sent the moment it landed; anything else
	 *  is not done, and says so. */
	function closeTask(why = 'The work isn’t done') {
		clearTimeout(closeAfter);
		const t = task;
		if (!t) return;
		task = null;
		onbusy?.(false);
		if (!t.sentAt) tell(why, 'no');
	}
	/** A won game is the work: sent to the office at once, so nothing that
	 *  closes the card afterwards can lose it. The card stays up to be read,
	 *  and says what the office made of it. */
	function finished(r: TaskResult) {
		const t = task;
		if (!t || t.result) return;
		clearTimeout(closeAfter);
		if (!r.ok) {
			task = { ...t, result: r };
			closeAfter = setTimeout(() => closeTask(), RESULT_MS);
			return;
		}
		const step = D.milestones.some((m) => m.key === t.key) ? t.key : undefined;
		const row = step ? -1 : rowFor(t.key, t.station);
		task = {
			...t,
			result: r,
			sentAt: performance.now(),
			row,
			listKey: listKeyOf(),
			step,
			status: { text: step ? 'Taking the step…' : 'Counting it…', tone: 'wait' }
		};
		act.channel(t.station, t.key);
		closeAfter = setTimeout(() => closeTask(), RESULT_MS);
	}
	const SLOWED = 'Slowed here: stay by the station until the ring fills.';
	// What the office made of a sent win: crossed off, a step taken, done but
	// not on your list, or refused (said here, not in the middle of the view).
	$effect(() => {
		const t = task;
		if (!t?.sentAt || t.status?.tone !== 'wait') return;
		let status: OpenTask['status'];
		if (t.step) {
			if (me?.next?.milestone !== t.step) status = { text: 'Step done: the worm moved on.', tone: 'ok' };
			else if (me?.channel?.act === t.step && t.status?.text !== SLOWED)
				status = { text: SLOWED, tone: 'wait' };
		} else if (t.row !== undefined && (me?.list?.[t.row]?.done || listKeyOf() !== t.listKey)) {
			status = { text: `Counted: ${nameOf.task(t.key)} is crossed off your list.`, tone: 'ok' };
		}
		if (status) untrack(() => task && (task = { ...task, status }));
	});
	// An extra job crosses nothing off: it is done if no refusal comes back.
	$effect(() => {
		if (task?.row !== -1 || task.step || task.status?.tone !== 'wait') return;
		const t = setTimeout(() => task && task.status?.tone === 'wait' && (task = { ...task, status: { text: 'Done: this one wasn’t on your list.', tone: 'ok' } }), 600);
		return () => clearTimeout(t);
	});
	setContext<TaskHost & { oncontinue?: () => void; status?: { text: string; tone: string } }>(TASK_HOST, {
		onstop: () => closeTask(),
		oncontinue: () => closeTask(),
		get status() {
			return task?.status;
		},
		// Read by the game's frame as it opens: this task, this character.
		get perk() {
			return task ? perkFor(me?.klassKey, task.key) : undefined;
		}
	});
	// The shift moves on without you: a meeting, the end, being walked out or
	// the area sealed under you all drop the game unfinished.
	$effect(() => {
		if (!task) return;
		const why =
			office.phase !== 'playing' || office.meeting
				? 'Work dropped: everybody is called away'
				: me?.escorted
					? 'Work dropped: you were walked out'
					: office.sealed.includes(task.zone)
						? 'Work dropped: the area was sealed off'
						: '';
		if (why) untrack(() => closeTask(why));
	});
	// Keys reach only the game while it is open: stopped at the document, after
	// the game's own handlers and before the scene's and the HUD's on the window.
	$effect(() => {
		if (!task) return;
		const hush = (e: KeyboardEvent) => e.stopPropagation();
		document.addEventListener('keydown', hush);
		document.addEventListener('keyup', hush);
		return () => {
			document.removeEventListener('keydown', hush);
			document.removeEventListener('keyup', hush);
		};
	});
	$effect(() => () => {
		clearTimeout(closeAfter);
		if (task) onbusy?.(false);
	});
	const TaskGame = $derived(task ? TASK_GAMES[task.key] : null);
	// A development build's way for a script to win the open game, through the
	// same path a real win takes. Stripped from production builds.
	if (import.meta.env.DEV) {
		$effect(() => {
			const w = window as unknown as { __insider?: object };
			w.__insider = {
				open: () => task?.key ?? null,
				win: () => (task && !task.result ? (finished({ ok: true, line: 'Won by the dev hook.' }), true) : false),
				status: () => task?.status?.text ?? null,
				close: () => closeTask()
			};
			return () => delete w.__insider;
		});
	}

	// ── What you perceived ────────────────────────────────────────────────────
	/** Public news as an icon and a noun: read in the corner of an eye. */
	const SAID: Record<string, { icon: IconName; say: string }> = {
		lobby_flicker: { icon: 'sun', say: 'Lobby · lights flicker' },
		bay_screens: { icon: 'activity', say: 'Bays · screens flash' },
		server_flicker: { icon: 'sun', say: 'Server room · lights flicker' },
		rack_amber: { icon: 'cpu', say: 'Rack monitor · amber' },
		all_green: { icon: 'check', say: 'Every screen · green' },
		strobe: { icon: 'zap', say: 'Strobe' },
		task_done: { icon: 'check', say: 'Job done' },
		worm_hint: { icon: 'activity', say: 'A monitor glitched' },
		noise: { icon: 'bell', say: 'Something clattered' },
		canary: { icon: 'bell', say: 'Canary tripped' },
		badge_log: { icon: 'key', say: 'Badge log · server room' },
		visitor_log: { icon: 'user', say: 'Visitor log · lobby' },
		badge_swipe: { icon: 'key', say: 'Server room door · badge of' },
		badge_reissue: { icon: 'key', say: 'New badge issued to' }
	};
	const said = (r: Perceived) =>
		`${SAID[r.key]?.say ?? r.key}${r.badge ? ` ${nameOf.handle(r.badge)}` : r.station ? ` · ${nameOf.station(r.station)}` : r.zone ? ` · ${nameOf.zone(r.zone)}` : ''}`;
	/** Notes that are not findings: what happened to you. */
	const HAPPENED: Record<string, (zone: string) => string> = {
		denied: (z) => `your badge does not open the ${nameOf.zone(z)}`,
		bumped: () => 'somebody reached for your badge'
	};
	type Note = NonNullable<OfficeView['me']>['notes'][number];
	/** A hazard you dealt with; `outcome` carries its kind. */
	const hazardName = (k: string) => D.hazards.kinds.find((x) => x.key === k)?.name.replace(/^An? /, '') ?? k;
	/** A sweep's note says how lucky the read was and what it told you. A bad
	 *  read is not a clean bill: it learned nothing. */
	const sweepSay = (n: Note) =>
		!n.found
			? READ[n.outcome] === 'bad luck'
				? `sweep, bad luck: no read of ${place(nameOf.zone(n.zone))}`
				: `sweep, ${READ[n.outcome] ?? 'read'}: nothing in ${place(nameOf.zone(n.zone))}`
			: n.station
				? `sweep, ${READ[n.outcome] ?? 'read'}: the worm came in at ${place(nameOf.station(n.station))}${n.fresh ? ', worked in the last minute' : ''}`
				: `sweep, ${READ[n.outcome] ?? 'read'}: the worm is in ${place(nameOf.zone(n.zone))}`;
	const noteOf = (n: Note) =>
		n.kind === 'sweep'
			? `${clock(n.s)} · ${sweepSay(n)}`
			: n.kind === 'reveal'
				? `${clock(n.s)} · found a worm step at ${n.station ? nameOf.station(n.station) : nameOf.zone(n.zone)}`
				: n.kind === 'secured' || n.kind === 'used'
			? `${clock(n.s)} · ${n.kind} ${hazardName(n.outcome)} · ${nameOf.station(n.station)}`
			: HAPPENED[n.kind]
			? `${clock(n.s)} · ${HAPPENED[n.kind](n.zone)}`
			: `${clock(n.s)} ${n.kind}${n.outcome ? ` (${n.outcome})` : ''} · ${n.found ? (n.station ? nameOf.station(n.station) : nameOf.zone(n.zone)) : `nothing in ${nameOf.zone(n.zone)}`}${n.fresh ? ' · worked in the last minute' : ''}`;
	/** A note as it is said the moment it lands. A door that should open for
	 *  your job and did not means your badge is gone, which only you can tell. */
	const urgent = (n: Note) => {
		const z = D.zones.find((x) => x.key === n.zone);
		if (n.kind === 'denied' && me && z?.badge?.includes(me.archetype)) return `Your badge was lifted — get it reissued at ${nameOf.station(D.badges.reissueAt)}`;
		return HAPPENED[n.kind] ? plain(HAPPENED[n.kind](n.zone)) : plain(noteOf(n).replace(/^\S+ (· )?/, ''));
	};
	/** The last few seconds of reactions, newest on top. The flash itself is on
	 *  the lamp or screen that did it (InsiderThreat.svelte), not over the view. */
	const recent = $derived.by(() => {
		void now; // re-read on the clock, so a line leaves on time
		return reactions.filter((r) => performance.now() - r.seen < 8000).slice(-4).reverse();
	});

	/** Which ending this is, so a closed end screen stays closed through the
	 *  snapshots that keep arriving and the next match's still opens. */
	const ending = $derived(
		office.phase === 'over' ? JSON.stringify([office.winner, office.reason, office.leftMs, office.reveal]) : ''
	);
	let dismissed = $state('');
</script>

<!-- Scoreboard, built as TopClock is: one plate, a spine in the moment's
     colour, halves split on a diagonal the way ScoreSplit splits red and blue,
     the leader's half lit. The dial sits on the seam and hangs below. -->
<div class="board" class:touch style:--hue={chrome}>
	<div class="half h-worm" class:ahead={wormAhead}>
		<span class="mark"><Icon name="cpu" size={64} /></span>
		<span class="num"><b>{office.wormShown}</b><i>/{D.milestones.length}</i></span>
		<span class="half-body">
			<span class="half-cap">WORM</span>
			<Pips total={D.milestones.length} filled={office.wormShown} shape="diamond" size={touch ? 7 : 10} gap={touch ? 3 : 4} variant="error" hollow label="Worm {office.wormShown} of {D.milestones.length}" />
		</span>
	</div>
	<div class="dial {urgency}" style:--drain="{100 - heldPct}%">
		<span class="secs">{clock(left)}</span>
		<span class="rnd">{office.phase === 'playing' ? 'LEFT' : 'PAUSED'}</span>
	</div>
	<!-- The loyal half: the team bar every loyal list tick fills. The clock in
	     the dial is the other way to win, by holding out to it. -->
	<div class="half h-door" class:ahead={!wormAhead}>
		<span class="mark"><Icon name="clipboard-check" size={64} /></span>
		<span class="half-body">
			<span class="half-cap">SHIFT</span>
			<span class="gauge"><span style:width="{barPct}%"></span></span>
		</span>
		<span class="num"><b>{office.barShown}</b><i>/{office.barTarget}</i></span>
	</div>
</div>
{#if office.sealed.length}
	<!-- The door itself, taped and locked, so a seal reads at a glance. -->
	<div class="sealed">
		<span class="doors">
			{#each office.sealed as z (z)}<span class="door"><SealedDoor zone={nameOf.zone(z)} /></span>{/each}
		</span>
		<p><Icon name="lock" size={12} /> SEALED · {office.sealed.map(nameOf.zone).join(' · ').toUpperCase()}</p>
	</div>
{/if}
{#if office.lastMeeting?.escorted && office.phase === 'playing'}
	<p class="banner" class:low={office.sealed.length > 0}>{nameOf.seat(office.lastMeeting.escorted)} was escorted out.</p>
{/if}
<!-- One slot over the crosshair: the latest thing said about what you just did. -->
{#if saying && saying.tone !== 'no'}
	<p class="say {saying.tone}">{saying.text}</p>
{/if}
{#if working}
	<span class="work-ring" style:--p="{100 * working.frac}%"></span>
{/if}

<!-- Under the crosshair, only what you can do right in front of you: the work
     you are in, the work here, whoever is in reach. One column, so none of it
     can sit on another. -->
{#if working || atStation || ctxShown}
	<div class="under" class:touch>
		{#if working}
			<!-- Work in progress: the reticle fills round, and the way out is named. -->
			<p class="work-say">{working.step ? working.name : `${working.name} · ${working.left}s`} · <button type="button" class="stop" onclick={() => press('KeyX')}><kbd class="cap sm">X</kbd> stop</button> · walking off drops it</p>
			{#if holdScene}
				<!-- The work itself, played as the ring fills. -->
				<div class="hold-scene">
					{#if holdScene.kind === 'hazard'}
						{@const Hazard = HAZARD_SCENE[holdScene.hazard]}
						<Hazard act={holdScene.act} progress={holdP} />
					{:else if holdScene.kind === 'drawer'}
						<Drawer act={holdScene.drawer} progress={holdP} />
					{:else}
						<BadgePrinter progress={holdP} holder={me?.seatId ? nameOf.handle(me.seatId) : undefined} />
					{/if}
				</div>
			{/if}
		{:else if atStation && near}
			<div class="prompt" class:resting={!cds.work.ready} class:with-scene={!!hereScene}>
				<p class="prompt-at">
					{nameOf.zone(zone) === near.name ? '' : `${nameOf.zone(zone).toUpperCase()} · `}{near.name.toUpperCase()}{cds.work.ready ? '' : ` · HANDS FREE IN ${cds.work.left}s`}
				</p>
				{#if hereScene}
					<!-- What is lying here, as it sits: seen before it is dealt with. -->
					<div class="here-scene">
						{#if hereScene.kind === 'hazard'}
							{@const Hazard = HAZARD_SCENE[hereScene.hazard]}
							<Hazard act="none" />
						{:else if hereScene.kind === 'drawer'}
							<Drawer act={hereScene.drawer} progress={0} />
						{/if}
					</div>
				{/if}
				<div class="prompt-rows">
					{#each work as w, i (w.key)}
						{@const perk = hasGame(w.key) ? perkFor(me?.klassKey, w.key) : undefined}
						<button type="button" class="prompt-row" class:mine={w.mine && !w.waiting} class:extra={w.task && !w.mine} class:waiting={!!w.waiting} onclick={() => press('', i + 1)}>
							<kbd class="cap">{i + 1}</kbd>{w.label}
							{#if perk && !w.waiting}<span class="perk" title="{perk.label}: more time in the mini-game">+{perk.seconds}s</span>{/if}
							{#if w.waiting}<span class="row-tag">after {w.waiting.join(', ')}</span>
							{:else if w.task && w.mine}<span class="row-tag mine">your task</span>
							{:else if w.task}<span class="row-tag">extra: doesn’t count for your list</span>{/if}
						</button>
					{/each}
				</div>
			</div>
		{/if}
		{#if ctxShown}
			<!-- What a key does to whoever is in front of you. The figure it
			     names is lit in the world to match. -->
			<div class="ctx">
				{#if liftable}
					<button type="button" class:wait={!cds.lift.ready} onclick={() => press('KeyB')}>
						<kbd class="cap">B</kbd>Lift · {nameOf.handle(liftable)}{cds.lift.ready ? '' : ` · ${cds.lift.left}s`}
						{#if liftSay}<span class="odds {liftSay.tone}">{liftSay.text}</span>{/if}
					</button>
				{/if}
				{#if aimed && me?.klassKey === 'hunter'}
					<button type="button" class:wait={!sigReady} onclick={() => press('KeyR')}>
						<kbd class="cap">R</kbd>Attribute · {nameOf.handle(aimed)}{sigReady ? '' : ` · ${sigSay}`}
						<span class="odds {evidence ? 'ok' : 'warn'}">{evidence ? 'Opens a trial' : 'Needs a revealed worm step first'}</span>
					</button>
				{/if}
			</div>
		{/if}
	</div>
{/if}

<!-- The lane over the action bar: everything else that is said, one under
     another, so nothing lands on the crosshair or on each other. -->
<div class="lane" class:touch>
	{#if resumedToast}
		<p class="resumed" role="status"><Icon name="refresh-cw" size={12} /> {resumedToast}</p>
	{/if}
	{#if saying && saying.tone === 'no'}
		<p class="say no">{saying.text}</p>
	{/if}
	{#if playing && callWindow && !picker}
		<!-- A worm sign you saw: the one thing that lets anybody but the Manager call a meeting. -->
		<p class="window" role="status">
			<Icon name="bell" size={13} />
			<span>You saw {callWindow.sign ?? 'a worm sign'} — press <kbd class="cap sm">M</kbd> to call a meeting</span>
			<b>{callWindow.left}s</b>
		</p>
	{/if}
	{#if picker}
		<!-- Over the action bar, not over the view: the game goes on while you pick. -->
		<div class="strip">
			<p class="strip-title">{picker.title}</p>
			<ol>
				{#each picker.choices as c, i (c.value)}<li class:here={c.value === picker.confirm}><button type="button" onclick={() => press('', i + 1)}><kbd>{i + 1}</kbd> {c.label}</button></li>{/each}
			</ol>
			<button type="button" class="mono" onclick={() => press('Escape')}>Esc to cancel</button>
		</div>
	{/if}
</div>

<div class="side" class:touch>
	{#if playing && rows.length}
		<!-- Your shift: what to do, in order, each row in its waypoint's colour. -->
		<section class="shift" aria-label="Your shift">
			<p class="shift-cap"><span>YOUR SHIFT</span><span>{listDone}/{me?.list?.length ?? 0}</span></p>
			{#each rows as r (r.key)}
				<div class="row" class:done={r.done} class:next={r.next} class:waiting={r.after.length > 0} style:--tone="var({SHIFT_TONE[r.kind]})">
					<Icon name={r.done ? 'check' : SHIFT_ICON[r.kind]} size={14} />
					<span class="row-text">
						<b>{r.task}</b>
						<i>{r.after.length ? `after ${r.after.join(', ')}` : r.note ? `${r.station} · ${r.note}` : r.station}</i>
					</span>
					{#if r.next}<span class="row-next">NEXT</span>{/if}
				</div>
			{/each}
		</section>
	{/if}
	{#if recent.length}
		<div class="feed">
			{#each recent as r, i (r.id)}
				<p class="news" style:opacity={1 - i * 0.22}><Icon name={SAID[r.key]?.icon ?? 'info'} size={13} />{said(r)}</p>
			{/each}
		</div>
	{/if}
</div>

{#if me?.seatId}
	<!-- The plate: you, standing in TableStrip's socket made round, leaning out
	     of it; a rail out of its centre with who you are above and what you
	     have below. -->
	<div class="plate" class:touch style:--tone={hue}>
		<div class="medal">
			<span class="halo"></span>
			<span class="fig">
				<Figure
					klass={look?.skin ?? klassByKey(me.klassKey)}
					crop="bust"
					zoom={1.9}
					art={{ ...(look?.art ?? { worn: kitFor(me.klassKey), trim: hue }), crest: { sides: 40 } }}
				/>
			</span>
		</div>
		<div class="rail"></div>
		<div class="above">
			<b>{nameOf.handle(me.seatId)}</b>
			<span>{me.insider ? 'INSIDER' : nameOf.job(me.archetype)}</span>
			{#if me.escorted}<em>escorted out</em>{/if}
		</div>
		<div class="below">
			<span class="stat"><b>{me.rep}</b><i>REP</i></span>
			{#if me.papers}<span class="stat"><b>{me.papers}</b><i>PAPERS</i></span>{/if}
		</div>
		<!-- Insider: the worm's steps, done and next. Loyal: your shift list, done
		     and next. -->
		<div class="track" title={me.insider && me.next ? `${nameOf.task(me.next.milestone)} at ${me.next.stations.map(nameOf.station).join(' / ')} · spread ${me.next.spread}/${me.next.need}` : ''}>
			{#if me.insider}
				{#each D.milestones as m (m.key)}
					<span class="step" class:done={m.order < nextOrder} class:now={m.order === nextOrder} title={m.name}></span>
				{/each}
				{#if me.next}
					<i class="track-say">{me.next.ready ? `${nameOf.task(me.next.milestone)} · ready` : `spread ${me.next.spread}/${me.next.need}`}</i>
				{/if}
			{:else}
				{#each me.list ?? [] as it (it.task)}
					<span class="step" class:done={it.done} class:now={it.next} title={nameOf.task(it.task)}></span>
				{/each}
			{/if}
		</div>
	</div>

	<div class="bar" class:touch>
		{#each slots as s (s.key)}
			<button type="button" class="slot" class:locked={!s.ready} class:hot={s.hot} title={s.title ?? s.name} onclick={() => press(`Key${s.key}`)}>
				{#if !s.cd.ready}<span class="ring" style:--p="{100 * s.cd.frac}%"></span>{/if}
				<Icon name={s.icon} size={18} />
				<b class="corner">{s.key}</b>
				<span class="slot-name">{s.name}{s.cd.ready ? '' : ` · ${s.cd.left}s`}{#if s.sub}<span class="slot-sub {s.subTone ?? ''}">{s.sub}</span>{/if}</span>
			</button>
		{/each}
		<span class="divider"></span>
		<!-- The signature, as SeatPlate's: one wide key in the kit's hue, its name
		     across it. Each hazard charge fills it amber from the floor. -->
		<button type="button" class="sig" class:charging={!sigReady} style:--hue={hue} title={kit?.name} onclick={() => press('KeyR')}>
			{#if !sigReady}
				<span class="fill" style:height="{(100 * sigHave) / sigNeed}%"></span>
			{/if}
			<span class="sig-icon"><Icon name={sigReady ? 'zap' : 'lock'} size={24} /></span>
			<span class="sig-text">
				<b>{sigReady ? (kit?.name.replace(/^The /, '') ?? 'Signature') : sigSay}</b>
				<span>signature</span>
			</span>
			<b class="corner">R</b>
		</button>
		{#if me.badges?.length}
			<span class="divider"></span>
			<div class="badges">
				{#each me.badges as b (b)}<span class="badge-tok"><Icon name="key" size={12} />{nameOf.handle(b)}</span>{/each}
			</div>
		{/if}
	</div>

	<!-- Your private evidence, apart from the public news: green, and it stays. -->
	<button type="button" class="case" class:touch class:open={caseOpen} class:fresh={me.notes?.some((n) => n.fresh)} onclick={() => press('KeyJ')}>
		<span class="tag">CASE FILE</span>
		<span class="count">{me.notes?.length ?? 0}</span>
		<kbd class="cap sm">J</kbd>
		{#each (me.notes ?? []).slice(caseOpen ? -8 : -1) as n, i (i)}
			<span class="latest">{noteOf(n)}</span>
		{/each}
	</button>
{/if}

{#if touch && playing && near && (useWork || working)}
	<!-- Over the jump slot (TouchControls.svelte), under the same thumb. The ring
	     is the server's clock on the work, not the hold's. -->
	<button
		type="button"
		class="slot use"
		class:locked={!working && !cds.work.ready}
		aria-label="Hold to {useVerb} at {near.name}"
		onpointerdown={useDown}
		onpointerup={useUp}
		onpointercancel={useUp}
	>
		{#if working}<span class="ring" style:--p="{100 * working.frac}%"></span>{/if}
		<Icon name="hand" size={22} />
		<span class="use-say"><b>{working ? `${working.left}s` : useVerb}</b>{near.name}</span>
	</button>
{/if}


{#snippet face(seat: string, size: number)}
	{@const l = looks?.[seat]}
	<span class="face" style:width="{size}px" style:height="{size}px" style:--tone={l?.art.trim ?? 'var(--accent)'}>
		{#if l}<Figure klass={l.skin} art={l.art} crop="bust" />{:else}<b>{handleOf(seat).slice(0, 1)}</b>{/if}
	</span>
{/snippet}

{#snippet votesIn(mt: NonNullable<OfficeView['meeting']>)}
	<!-- How the vote stands: how many are in, never for whom. -->
	<div class="votes-in">
		<Pips total={voters} filled={mt.votesCast} size={8} gap={3} label="{mt.votesCast} of {voters} have voted" />
		<p class="mono">
			{#if mt.myVote}You voted {mt.myVote === 'skip' ? 'to skip' : `for ${nameOf.handle(mt.myVote)}`} · waiting for {Math.max(0, voters - mt.votesCast)} more
			{:else if mt.defendant === me?.seatId}You are on trial: the room votes without you · {mt.votesCast} of {voters} in
			{:else}{mt.votesCast} of {voters} have voted{/if}
		</p>
	</div>
	{#if !mt.myVote && mt.defendant !== me?.seatId}
		<p class="vote-rule">Vote any time · the meeting ends when everyone has voted</p>
	{/if}
{/snippet}

{#if counted && summary}
	<!-- The count: the room sees who voted for whom, then who goes. -->
	<div class="center counted" role="status" aria-live="polite">
		<div class="count-card" class:went={summary.out} style:--h="{headlineAt}s">
			<p class="count-eyebrow">{counted.kind === 'trial' ? 'THE TRIAL' : 'THE VOTE'}</p>
			<h2 class="count-head">{summary.headline}</h2>
			<p class="count-line">{summary.line}</p>
			<VoteBoard votes={counted.votes} out={counted.escorted} eligible={countedVoters} me={me?.seatId} nameOf={nameOf.handle} {looks} step={ROW_S} />
			<p class="count-back">Back to work in {secs(Number(counted.endsUnixMs))}s</p>
		</div>
	</div>
{:else if office.meeting && (looks || chat)}
	{@const mt = office.meeting}
	<!-- Faces, not just names: a coworker is remembered by what they looked
	     like across the room, and the generated names show only up close. -->
	<div class="center docked">
		<HudCard eyebrow={mt.kind === 'trial' ? 'TRIAL' : 'MEETING'} title="{mt.stage === 'vote' ? 'Vote' : 'Discuss'} · {secs(Number(mt.endsUnixMs))}s">
			<p class="caller">{@render face(mt.calledBy, 30)}<span>called by <b>{nameOf.seat(mt.calledBy)}</b></span></p>
			{#if mt.defendant}
				<div class="dock">
					{@render face(mt.defendant, 72)}
					<p>Accused: <b>{nameOf.seat(mt.defendant)}</b><br />Evidence at the {nameOf.station(mt.evidence)}. They cannot vote; the most votes convicts.</p>
				</div>
			{/if}
			<ol class="faces">
				{#each candidates as p, i (p.seatId)}
					<li class:mine={mt.myVote === p.seatId} class:accused={mt.defendant === p.seatId}>
						<button type="button" disabled={!voting} onclick={() => press('', i + 1)}>
							{@render face(p.seatId, 64)}
							<span class="who"><kbd>{i + 1}</kbd><b>{nameOf.handle(p.seatId)}</b></span>
							<span class="job">{nameOf.job(p.archetype)}</span>
						</button>
					</li>
				{/each}
				{#if voting || mt.myVote === 'skip'}
					<li class="skip" class:mine={mt.myVote === 'skip'}>
						<button type="button" disabled={!voting} onclick={() => press('', 0)}>
							<span class="face blank" style:width="64px" style:height="64px"><Icon name="minus" size={22} /></span>
							<span class="who"><kbd>0</kbd><b>Skip</b></span>
							<span class="job">nobody goes</span>
						</button>
					</li>
				{/if}
			</ol>
			{@render votesIn(mt)}
		</HudCard>
	</div>
	{#if chat}
		<MeetingTalk
			{chat}
			me={me?.seatId}
			people={talkPeople}
			{face}
			nameOf={nameOf.handle}
			{places}
			{sweepPlace}
			sign={lastSign ? SIGN[lastSign] : undefined}
			person={mt.defendant || (mt.calledBy && mt.calledBy !== me?.seatId ? mt.calledBy : undefined)}
			open={talking}
			status={mt.myVote ? 'you voted · keep talking' : 'say it now'}
		/>
	{/if}
{:else if office.meeting}
	{@const mt = office.meeting}
	<!-- Docked to the side, undimmed: a meeting is for reading the room's faces. -->
	<div class="center docked">
		<HudCard eyebrow={mt.kind === 'trial' ? 'TRIAL' : 'MEETING'} title="{mt.stage === 'vote' ? 'Vote' : 'Discuss'} · {secs(Number(mt.endsUnixMs))}s">
			<p class="mono">called by {nameOf.seat(mt.calledBy)}</p>
			{#if mt.defendant}
				<p>Accused: <b>{nameOf.seat(mt.defendant)}</b> — evidence at the {nameOf.station(mt.evidence)}. They cannot vote; the most votes convicts.</p>
			{/if}
			<ol>
				{#each candidates as p, i (p.seatId)}
					<li><button type="button" disabled={!voting} onclick={() => press('', i + 1)}><kbd>{i + 1}</kbd> {nameOf.seat(p.seatId)}</button></li>
				{/each}
				{#if voting}<li><button type="button" onclick={() => press('', 0)}><kbd>0</kbd> skip</button></li>{/if}
			</ol>
			{@render votesIn(mt)}
		</HudCard>
	</div>
{/if}

{#if task && TaskGame}
	<!-- The work itself, over the view: the office waits while it is played. -->
	<div class="task-over" role="dialog" aria-modal="true" aria-label="{nameOf.task(task.key)} at {nameOf.station(task.station)}">
		{#key task.seed}
			<TaskGame seed={task.seed} onfinish={finished} />
		{/key}
	</div>
{/if}

{#if ending && ending !== dismissed}
	<ShiftOver {office} {look} {looks} {onleave} onclose={() => (dismissed = ending)} />
{/if}

<style>
	p {
		margin: 0;
		font-size: var(--t-micro);
		color: var(--fg-dim);
	}
	/* Every key drawn here is also a tap target; dressed by its own class. */
	button {
		font: inherit;
		color: inherit;
		text-align: inherit;
		background: none;
		border: 0;
		padding: 0;
		cursor: pointer;
		touch-action: manipulation;
	}
	button:disabled {
		cursor: default;
	}
	.strip > button {
		color: var(--fg-dim);
	}
	.mono,
	.tag,
	i {
		font-family: var(--mono);
		font-size: var(--t-micro);
		font-style: normal;
	}
	.tag,
	i {
		letter-spacing: 0.18em;
		color: var(--fg-dim);
	}

	/* ── Scoreboard: hud-state's plateFill and lifted shadow, TopClock's spine. */
	.board {
		position: absolute;
		top: var(--sp-4);
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		align-items: stretch;
		height: 58px;
		padding: 4px;
		border: 1px solid color-mix(in srgb, var(--hue) 55%, transparent);
		border-radius: 10px;
		background: radial-gradient(120% 120% at 14% 30%, color-mix(in srgb, var(--hue) 18%, var(--bg-elev)) 0%, var(--bg-elev) 64%);
		box-shadow:
			inset 3px 0 0 0 var(--hue),
			0 14px 30px color-mix(in srgb, var(--bg) 80%, transparent);
	}
	.half {
		--side: var(--palette-red);
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		width: 190px;
		padding: 0 var(--sp-4);
		overflow: hidden;
		border-radius: 7px;
		background: color-mix(in srgb, var(--fg) 4%, transparent);
		clip-path: polygon(0 0, 100% 0, calc(100% - 18px) 100%, 0 100%);
		transition: background 260ms ease;
	}
	.half.h-door {
		--side: var(--palette-emerald);
		justify-content: flex-end;
		clip-path: polygon(18px 0, 100% 0, 100% 100%, 0 100%);
	}
	/* The wash is strongest at the seam and gone behind the numbers. */
	.half.ahead {
		background: linear-gradient(100deg, color-mix(in srgb, var(--side) 5%, transparent) 30%, color-mix(in srgb, var(--side) 30%, transparent));
	}
	.half.h-door.ahead {
		background: linear-gradient(280deg, color-mix(in srgb, var(--side) 5%, transparent) 30%, color-mix(in srgb, var(--side) 30%, transparent));
	}
	/* ScoreSplit's watermark, under the seam so it never sits under the numbers. */
	.mark {
		position: absolute;
		top: 50%;
		right: -6px;
		transform: translateY(-50%);
		color: var(--side);
		opacity: 0.06;
	}
	.h-door .mark {
		right: auto;
		left: -6px;
	}
	.ahead .mark {
		opacity: 0.12;
	}
	.num,
	.half-body {
		position: relative;
	}
	.num {
		display: flex;
		align-items: baseline;
		gap: 1px;
	}
	.num b {
		font-family: var(--mono);
		font-size: 1.75rem;
		font-weight: 900;
		line-height: 1;
		color: var(--fg-dim);
		font-variant-numeric: tabular-nums;
	}
	.ahead .num b {
		color: var(--fg);
		text-shadow: 0 0 14px color-mix(in srgb, var(--side) 80%, transparent);
	}
	.num i {
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0;
	}
	.half-body {
		display: grid;
		gap: 6px;
	}
	.h-door .half-body {
		justify-items: end;
	}
	.half-cap {
		font-family: var(--mono);
		font-size: 0.55rem;
		font-weight: 900;
		letter-spacing: 0.22em;
		color: color-mix(in srgb, var(--side) 55%, var(--fg));
	}
	.gauge {
		display: block;
		width: 92px;
		height: 6px;
		background: var(--border);
		clip-path: polygon(3px 0, 100% 0, calc(100% - 3px) 100%, 0 100%);
	}
	.gauge span {
		display: block;
		height: 100%;
		margin-left: auto;
		background: var(--palette-emerald);
	}
	.dial {
		--ring: var(--accent);
		position: relative;
		z-index: 1;
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 84px;
		height: 84px;
		margin: -4px -14px -30px;
		border-radius: var(--r-pill);
		background: conic-gradient(var(--ring) var(--drain), var(--border) 0);
		box-shadow:
			0 0 0 4px var(--bg-elev),
			0 0 18px color-mix(in srgb, var(--ring) 40%, transparent);
	}
	.dial::before {
		content: '';
		position: absolute;
		inset: 5px;
		border-radius: inherit;
		background: var(--bg-elev);
	}
	.dial.amber {
		--ring: var(--palette-amber);
	}
	.dial.red {
		--ring: var(--palette-red);
		animation: throb 1s ease-in-out infinite;
	}
	@keyframes throb {
		50% {
			transform: scale(1.08);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.dial.red {
			animation: none;
		}
	}
	.secs,
	.rnd {
		position: relative;
		grid-area: 1 / 1;
	}
	.secs {
		font-family: var(--sans-brand);
		font-size: 1.9rem;
		line-height: 1;
		color: var(--ring);
	}
	.rnd {
		align-self: end;
		margin-bottom: 14px;
		font-family: var(--mono);
		font-size: 0.45rem;
		font-weight: 900;
		letter-spacing: 0.2em;
		color: var(--fg-dim);
	}
	.sealed,
	.banner {
		position: absolute;
		left: 50%;
		transform: translateX(-50%);
	}
	.sealed,
	.banner,
	.resumed {
		display: flex;
		align-items: center;
		gap: var(--sp-1);
		font-family: var(--mono);
		letter-spacing: 0.18em;
		color: var(--palette-amber);
		white-space: nowrap;
	}
	.sealed {
		top: 112px;
		flex-direction: column;
		gap: 4px;
	}
	.sealed p {
		display: flex;
		align-items: center;
		gap: var(--sp-1);
		color: var(--palette-amber);
	}
	.doors {
		display: flex;
		gap: var(--sp-2);
	}
	.door {
		display: block;
		width: 120px;
		border-radius: var(--r-sm);
		overflow: hidden;
		box-shadow: 0 0 0 1px color-mix(in srgb, var(--palette-red) 45%, transparent), 0 6px 18px color-mix(in srgb, var(--bg) 70%, transparent);
	}
	.door :global(svg),
	.here-scene :global(svg),
	.hold-scene :global(svg) {
		display: block;
		width: 100%;
		height: auto;
	}
	.banner {
		top: 142px;
	}
	/* Under the sealed door, when both are up. */
	.banner.low {
		top: 222px;
	}
	/* Below the escorted-out banner, so the two never overlap. A pill rather
	   than bare text: it lands on whatever the camera faces at that moment. */
	.resumed {
		padding: 0.35rem 0.8rem;
		border: 1px solid color-mix(in srgb, var(--palette-amber) 45%, transparent);
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-amber) 12%, rgba(11, 15, 22, 0.85));
		backdrop-filter: blur(8px);
		font-size: 0.7rem;
		letter-spacing: 0.08em;
		animation: resumed 6s ease both;
	}
	@keyframes resumed {
		0% {
			opacity: 0;
			transform: translateY(-6px);
		}
		6%,
		88% {
			opacity: 1;
			transform: none;
		}
		100% {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.resumed {
			animation: none;
		}
	}

	/* ── The prompt under the reticle ──────────────────────────────────────── */
	/* Over the reticle: the keys for whoever is in front of you. */
	/* Under the crosshair: one column for what is in front of you. */
	.under {
		position: absolute;
		top: calc(50% + 26px);
		left: 50%;
		transform: translateX(-50%);
		display: grid;
		justify-items: center;
		gap: var(--sp-2);
		max-width: min(720px, 92%);
	}
	/* A phone's short screen: closer to the crosshair, and smaller, to clear the keys. */
	.under.touch {
		top: calc(50% + 16px);
		scale: 0.85;
		transform-origin: top center;
	}
	.under.touch .hold-scene,
	.under.touch .here-scene {
		width: 96px;
	}
	/* Over the action bar: everything else said, stacked, newest at the foot. */
	.lane {
		position: absolute;
		bottom: calc(var(--sp-4) + 104px);
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		max-width: 92%;
		pointer-events: none;
	}
	.lane > :global(*) {
		pointer-events: auto;
	}
	.lane.touch {
		bottom: calc(env(safe-area-inset-bottom) + 108px);
	}
	.ctx {
		display: grid;
		justify-items: center;
		gap: var(--sp-1);
	}
	.ctx button {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		font-size: var(--t-small, 0.85rem);
		color: var(--fg);
		text-shadow: 0 1px 4px var(--bg);
	}
	.ctx button.wait {
		color: var(--fg-dim);
	}
	/* What the key will do, said before you press it. */
	.odds {
		padding: 1px 7px;
		border-radius: var(--r-pill);
		font-family: var(--mono);
		font-size: var(--t-micro);
		letter-spacing: 0.04em;
	}
	.odds.ok {
		background: color-mix(in srgb, var(--palette-emerald) 16%, transparent);
		color: var(--palette-emerald);
	}
	.odds.warn {
		background: color-mix(in srgb, var(--palette-amber) 16%, transparent);
		color: var(--palette-amber);
	}
	/* A character's extra time at a task's mini-game. */
	.perk {
		margin-left: var(--sp-1);
		padding: 0 6px;
		border-radius: var(--r-pill);
		background: color-mix(in srgb, var(--palette-emerald) 16%, transparent);
		color: var(--palette-emerald);
		font-family: var(--mono);
		font-size: var(--t-micro);
	}
	/* The answer to the last press, above everything at the reticle. */
	.say {
		padding: 2px var(--sp-2);
		border-radius: var(--r-sm);
		background: color-mix(in srgb, var(--bg) 70%, transparent);
		font-family: var(--mono);
		font-size: var(--t-micro);
		letter-spacing: 0.06em;
		white-space: nowrap;
		color: var(--fg);
	}
	.say.no {
		color: var(--palette-amber);
	}
	/* The one slot over the crosshair. */
	.say:not(.no) {
		position: absolute;
		bottom: calc(50% + 30px);
		left: 50%;
		transform: translateX(-50%);
	}
	.say.ok {
		color: var(--palette-emerald);
	}
	/* Work in progress: the reticle's own ring, filling round from the top. */
	.work-ring {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 34px;
		height: 34px;
		margin: -17px 0 0 -17px;
		padding: 3px;
		border-radius: var(--r-pill);
		background: conic-gradient(var(--accent) var(--p), color-mix(in srgb, var(--fg) 14%, transparent) 0);
		mask:
			linear-gradient(#000 0 0) content-box exclude,
			linear-gradient(#000 0 0);
		pointer-events: none;
	}
	.work-say {
		display: flex;
		align-items: center;
		gap: var(--sp-1);
		white-space: nowrap;
		font-family: var(--mono);
		color: var(--fg-muted);
		text-shadow: 0 1px 4px var(--bg);
	}
	/* A signature's choices, over the action bar: the view stays open. */
	.strip {
		display: grid;
		justify-items: center;
		gap: var(--sp-1);
		padding: var(--sp-2) var(--sp-3);
		border: 1px solid var(--border);
		border-radius: 8px;
		background: color-mix(in srgb, var(--bg-elev) 88%, transparent);
	}
	.strip-title {
		font-family: var(--mono);
		letter-spacing: 0.1em;
		color: var(--fg);
	}
	.strip ol {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--sp-2) var(--sp-3);
		margin: 0;
	}
	.prompt {
		display: grid;
		justify-items: start;
		gap: var(--sp-1);
	}
	.prompt.with-scene {
		grid-template-columns: auto auto;
		column-gap: var(--sp-3);
		align-items: start;
	}
	.prompt.with-scene .prompt-at {
		grid-column: 1 / -1;
	}
	.prompt-rows {
		display: grid;
		justify-items: start;
		gap: var(--sp-1);
	}
	.here-scene,
	.hold-scene {
		width: 160px;
		border-radius: var(--r-sm);
		overflow: hidden;
		box-shadow: 0 0 0 1px var(--border), 0 6px 18px color-mix(in srgb, var(--bg) 70%, transparent);
	}
	.hold-scene {
		width: 180px;
	}
	.prompt-at {
		justify-self: center;
		font-family: var(--mono);
		letter-spacing: 0.2em;
		color: var(--accent);
	}
	.prompt-row {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		font-size: var(--t-small, 0.85rem);
		color: var(--fg-muted);
		text-shadow: 0 1px 4px var(--bg);
	}
	.prompt-row.mine {
		color: var(--fg);
	}
	/* Work that does not cross anything off, or cannot yet: muted. */
	.prompt-row.extra,
	.prompt-row.waiting {
		color: var(--fg-dim);
	}
	.row-tag {
		font-family: var(--mono);
		font-size: 9px;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.row-tag.mine {
		color: var(--accent);
	}
	.prompt.resting .prompt-row {
		opacity: 0.45;
	}
	.cap {
		display: inline-grid;
		place-items: center;
		min-width: 22px;
		height: 22px;
		border: 1px solid var(--border-strong);
		border-bottom-width: 3px;
		border-radius: var(--r-sm);
		background: var(--bg-elev);
		color: var(--fg);
		font-family: var(--mono);
		font-size: var(--t-micro);
	}
	.cap.sm {
		min-width: 18px;
		height: 18px;
	}

	/* ── Perception feed ───────────────────────────────────────────────────── */
	/* The right column: your shift on top, the news under it. */
	.side {
		position: absolute;
		top: 64px;
		right: var(--sp-4);
		display: grid;
		justify-items: end;
		gap: var(--sp-3);
	}
	.feed {
		display: grid;
		justify-items: end;
		gap: var(--sp-1);
	}

	/* ── Your shift ────────────────────────────────────────────────────────── */
	.shift {
		display: grid;
		gap: 2px;
		width: 260px;
		padding: var(--sp-2);
		font-family: var(--mono);
		background: linear-gradient(to left, color-mix(in srgb, var(--bg) 85%, transparent), color-mix(in srgb, var(--bg) 40%, transparent));
		border-right: 2px solid var(--accent);
	}
	.shift-cap {
		display: flex;
		justify-content: space-between;
		margin: 0 0 var(--sp-1);
		font-size: var(--t-micro);
		letter-spacing: 0.18em;
		color: var(--fg-dim);
	}
	.row {
		display: grid;
		grid-template-columns: 20px 1fr auto;
		align-items: center;
		gap: var(--sp-2);
		padding: 3px var(--sp-1);
		color: var(--tone);
		border-left: 2px solid transparent;
	}
	.row-text {
		display: grid;
		min-width: 0;
	}
	.row-text b {
		font-size: var(--t-small);
		font-weight: 500;
		color: var(--fg);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.row-text i {
		font-size: var(--t-micro);
		font-style: normal;
		color: var(--fg-dim);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.row.next {
		border-left-color: var(--tone);
		background: color-mix(in srgb, var(--tone) 16%, transparent);
	}
	.row.next b {
		font-weight: 700;
	}
	.row-next {
		font-size: var(--t-micro);
		font-weight: 700;
		letter-spacing: 0.18em;
	}
	.row.waiting,
	.row.done {
		opacity: 0.5;
	}
	.row.done b {
		text-decoration: line-through;
	}
	.news {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		padding: var(--sp-1) var(--sp-2);
		font-family: var(--mono);
		color: var(--fg);
		background: linear-gradient(to left, color-mix(in srgb, var(--bg) 80%, transparent), transparent);
		border-right: 2px solid var(--accent);
	}

	/* ── Your plate ────────────────────────────────────────────────────────── */
	.plate {
		position: absolute;
		left: var(--sp-4);
		bottom: var(--sp-4);
		width: 340px;
		height: 92px;
	}
	.medal {
		position: absolute;
		left: 0;
		top: 50%;
		z-index: 1;
		width: 84px;
		height: 84px;
		transform: translateY(-50%);
	}
	.halo {
		position: absolute;
		inset: 8px -6px -10px;
		border-radius: var(--r-pill);
		background: radial-gradient(closest-side, color-mix(in srgb, var(--tone) 40%, transparent), transparent);
	}
	/* Unclipped: wider than the medal so the head and the ring's far rim are
	   allowed past it. Shadow and glow off the one silhouette, TableStrip's
	   three passes. */
	.fig {
		position: absolute;
		left: -26px;
		right: -26px;
		top: -14px;
		height: 88px;
		filter: drop-shadow(0 1px 0.5px color-mix(in srgb, var(--bg) 80%, transparent))
			drop-shadow(0 6px 8px color-mix(in srgb, var(--bg) 70%, transparent))
			drop-shadow(0 0 7px color-mix(in srgb, var(--tone) 60%, transparent));
	}
	.rail {
		position: absolute;
		left: 42px;
		top: 50%;
		width: 290px;
		height: 1px;
		background: linear-gradient(to right, var(--tone), color-mix(in srgb, var(--tone) 50%, transparent) 70%, transparent);
	}
	.rail::after {
		content: '';
		position: absolute;
		left: 248px;
		top: -2px;
		width: 5px;
		height: 5px;
		transform: rotate(45deg);
		background: var(--tone);
	}
	.above,
	.below,
	.track {
		position: absolute;
		left: 98px;
		display: flex;
		align-items: center;
		gap: var(--sp-3);
	}
	.above {
		bottom: calc(50% + 6px);
		align-items: baseline;
		gap: var(--sp-2);
	}
	.above b {
		font-family: var(--sans-brand);
		font-size: 1.05rem;
		color: var(--fg);
	}
	.above span {
		font-family: var(--mono);
		font-size: var(--t-micro);
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--tone);
	}
	.above em {
		font-family: var(--mono);
		font-size: var(--t-micro);
		font-style: normal;
		color: var(--palette-red);
	}
	.below {
		top: calc(50% + 7px);
	}
	.track {
		top: calc(50% + 28px);
		gap: 5px;
	}
	.track-say {
		margin-left: var(--sp-2);
		letter-spacing: 0.08em;
	}
	.stat {
		display: flex;
		align-items: center;
		gap: 5px;
		color: var(--fg);
		font-family: var(--mono);
		font-size: var(--t-micro);
	}
	.step {
		width: 18px;
		height: 4px;
		border-radius: var(--r-pill);
		background: var(--border-strong);
	}
	.step.done {
		background: color-mix(in srgb, var(--tone) 55%, transparent);
	}
	.step.now {
		background: var(--tone);
		box-shadow: 0 0 8px var(--tone);
	}

	/* ── Actions: SeatPlate's slot grammar. Tinted, not filled — 22% of the hue
	   inside, 75% on the edge, a glow when it is yours to press, the key
	   stamped in the corner where the card game stamps +1. ───────────────── */
	.bar {
		position: absolute;
		bottom: calc(var(--sp-4) + 14px);
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		align-items: flex-start;
		gap: var(--sp-2);
	}
	.slot {
		--hue: var(--accent);
		position: relative;
		display: grid;
		place-items: center;
		width: 52px;
		height: 52px;
		border: 1px solid color-mix(in srgb, var(--hue) 75%, transparent);
		border-radius: 8px;
		background: color-mix(in srgb, var(--hue) 22%, transparent);
		box-shadow: 0 0 14px color-mix(in srgb, var(--hue) 30%, transparent);
		color: var(--hue);
	}
	.slot.locked {
		color: var(--fg-dim);
		border-color: color-mix(in srgb, var(--fg) 14%, transparent);
		background: repeating-linear-gradient(45deg, transparent 0 5px, color-mix(in srgb, var(--fg) 8%, transparent) 5px 10px);
		box-shadow: none;
	}
	/* The cooldown: the slot's outline drawn back round from the top as the
	   time comes, over the hatched locked face. */
	.ring {
		position: absolute;
		inset: -3px;
		padding: 2px;
		border-radius: 10px;
		background: conic-gradient(var(--hue) var(--p), transparent 0);
		mask:
			linear-gradient(#000 0 0) content-box exclude,
			linear-gradient(#000 0 0);
		pointer-events: none;
	}
	.corner {
		position: absolute;
		right: 4px;
		bottom: 3px;
		font-family: var(--mono);
		font-size: 0.55rem;
		font-weight: 900;
		line-height: 1;
	}
	.slot-sub {
		display: block;
		margin-top: 2px;
		letter-spacing: 0.06em;
		text-align: center;
		color: var(--palette-amber);
	}
	.slot-sub.go {
		color: var(--palette-emerald);
	}
	.slot-sub.dim {
		color: var(--fg-dim);
	}
	/* A window to call a meeting is open: the key asks to be pressed. */
	.slot.hot {
		--hue: var(--palette-emerald);
		animation: hot 1.1s ease-in-out infinite;
	}
	@keyframes hot {
		50% {
			box-shadow: 0 0 22px color-mix(in srgb, var(--hue) 70%, transparent);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.slot.hot {
			animation: none;
		}
	}
	.window {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		padding: 6px 12px;
		border: 1px solid color-mix(in srgb, var(--palette-emerald) 55%, transparent);
		border-radius: var(--r-pill);
		background: color-mix(in srgb, var(--palette-emerald) 14%, rgba(5, 9, 13, 0.85));
		color: var(--fg);
		font-size: var(--t-small, 0.85rem);
		white-space: nowrap;
	}
	.window b {
		font-family: var(--mono);
		color: var(--palette-emerald);
	}
	.slot-name {
		position: absolute;
		top: calc(100% + 4px);
		font-family: var(--mono);
		font-size: 0.5rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
		white-space: nowrap;
	}
	.divider {
		align-self: center;
		width: 1px;
		height: 40px;
		background: var(--border);
	}
	.sig {
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		width: 200px;
		height: 52px;
		padding: 0 var(--sp-3);
		overflow: hidden;
		border: 1px solid color-mix(in srgb, var(--hue) 78%, transparent);
		border-radius: 8px;
		background: color-mix(in srgb, var(--hue) 22%, transparent);
		box-shadow: 0 0 18px color-mix(in srgb, var(--hue) 35%, transparent);
		color: var(--hue);
	}
	.sig.charging {
		--hue: var(--palette-amber);
		background: color-mix(in srgb, var(--palette-amber) 8%, var(--bg-elev));
		border-color: color-mix(in srgb, var(--palette-amber) 55%, transparent);
		box-shadow: none;
	}
	.fill {
		position: absolute;
		inset: auto 0 0;
		background: color-mix(in srgb, var(--palette-amber) 22%, transparent);
	}
	.sig-icon,
	.sig-text {
		position: relative;
	}
	.sig-text {
		display: grid;
		gap: 5px;
	}
	.sig-text b {
		font-family: var(--mono);
		font-size: 0.75rem;
		font-weight: 900;
		letter-spacing: 0.06em;
		line-height: 1;
		text-transform: uppercase;
	}
	.sig-text span {
		font-family: var(--mono);
		font-size: 0.6rem;
		line-height: 1;
		color: var(--fg-dim);
	}
	.badges {
		display: grid;
		gap: 3px;
		align-self: center;
	}
	.badge-tok {
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 2px var(--sp-2);
		border: 1px solid var(--palette-amber);
		border-radius: var(--r-pill);
		color: var(--palette-amber);
		font-family: var(--mono);
		font-size: var(--t-micro);
	}

	/* ── Case file ─────────────────────────────────────────────────────────── */
	.case {
		position: absolute;
		right: var(--sp-4);
		bottom: var(--sp-4);
		display: grid;
		grid-template-columns: 1fr auto auto;
		justify-items: end;
		align-items: center;
		gap: var(--sp-1) var(--sp-2);
		max-width: 280px;
		padding: var(--sp-2) var(--sp-3);
		border-right: 2px solid var(--palette-emerald);
		background: linear-gradient(to left, color-mix(in srgb, var(--bg) 80%, transparent), transparent);
	}
	.case.open {
		background: linear-gradient(to left, color-mix(in srgb, var(--bg) 92%, transparent), color-mix(in srgb, var(--bg) 40%, transparent));
	}
	.case .tag {
		color: var(--palette-emerald);
	}
	.count {
		font-family: var(--sans-brand);
		color: var(--palette-emerald);
	}
	.case.fresh .count {
		text-shadow: 0 0 10px var(--palette-emerald);
	}
	.latest {
		grid-column: 1 / -1;
		font-size: var(--t-micro);
		font-family: var(--mono);
		color: var(--fg);
		text-align: right;
	}

	/* ── Pickers, the meeting, the end ─────────────────────────────────────── */
	.center {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		background: color-mix(in srgb, var(--bg) 45%, transparent);
	}
	.center :global(> *) {
		width: min(420px, 90vw);
	}
	.center p {
		margin-top: var(--sp-1);
	}
	ol {
		margin: var(--sp-2) 0 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: var(--sp-1);
		font-size: var(--t-micro);
	}
	.center.docked {
		place-items: center end;
		padding-right: var(--sp-5, 32px);
		background: none;
	}
	li.here {
		color: var(--accent);
	}

	/* ── A task's game, over the view ─────────────────────────────────────── */
	.task-over {
		position: absolute;
		inset: 0;
		z-index: 5;
		display: grid;
		place-items: center;
		padding: var(--sp-4);
		overflow: auto;
		background: color-mix(in srgb, var(--bg) 62%, transparent);
		backdrop-filter: blur(2px);
	}

	/* ── The meeting with faces, and its talk ─────────────────────────────── */
	.face {
		display: inline-grid;
		place-items: center;
		flex: none;
		overflow: hidden;
		border-radius: 50%;
		border: 2px solid color-mix(in srgb, var(--tone) 70%, transparent);
		background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--tone) 28%, var(--bg)), var(--bg) 78%);
		color: var(--fg);
		font-family: var(--mono);
	}
	.face :global(svg) {
		width: 100%;
		height: 100%;
	}
	.face.blank {
		--tone: var(--border-strong);
		color: var(--fg-dim);
	}
	.caller {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		font-family: var(--mono);
	}
	.dock {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		margin-top: var(--sp-2);
		padding: var(--sp-2);
		border: 1px solid color-mix(in srgb, var(--palette-red) 40%, transparent);
		border-radius: var(--r-md);
		background: color-mix(in srgb, var(--palette-red) 8%, transparent);
	}
	.dock .face {
		--tone: var(--palette-red) !important;
	}
	.dock p {
		margin: 0;
		color: var(--fg);
		line-height: 1.4;
	}
	ol.faces {
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--sp-2);
	}
	ol.faces button {
		display: grid;
		justify-items: center;
		gap: 4px;
		width: 100%;
		padding: var(--sp-2) 4px;
		border: 1px solid var(--border);
		border-radius: var(--r-md);
		background: color-mix(in srgb, var(--bg) 60%, transparent);
		text-align: center;
	}
	ol.faces button:not(:disabled):hover {
		border-color: var(--accent);
	}
	ol.faces li.mine button {
		border-color: var(--accent);
		background: color-mix(in srgb, var(--accent) 14%, transparent);
	}
	ol.faces li.accused button {
		border-color: color-mix(in srgb, var(--palette-red) 60%, transparent);
	}
	.who {
		display: flex;
		align-items: center;
		gap: 4px;
		min-width: 0;
		max-width: 100%;
		color: var(--fg);
	}
	.who b {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.job {
		font-family: var(--mono);
		font-size: 9px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--fg-dim);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 100%;
	}
	/* ── The count ───────────────────────────────────────────────────────── */
	.center.counted {
		z-index: 3;
		padding: var(--sp-4);
		background: color-mix(in srgb, var(--bg) 55%, transparent);
	}
	.center.counted .count-card {
		width: min(640px, 92vw);
	}
	.count-card {
		display: grid;
		gap: var(--sp-2);
		padding: var(--sp-5, 24px);
		border: 1px solid var(--border-strong);
		border-radius: var(--r-lg, 14px);
		background: color-mix(in srgb, var(--bg) 92%, transparent);
		box-shadow: 0 24px 60px color-mix(in srgb, var(--bg) 70%, black);
	}
	.count-card.went {
		border-color: color-mix(in srgb, var(--palette-red) 55%, transparent);
	}
	.count-eyebrow {
		font-family: var(--mono);
		letter-spacing: 0.22em;
		color: var(--accent);
	}
	/* After the rows: the room reads the count, then the verdict. */
	.count-head,
	.count-line {
		animation: head-in 0.4s ease both;
		animation-delay: var(--h, 0s);
	}
	@keyframes head-in {
		from {
			opacity: 0;
			transform: scale(0.96);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.count-head,
		.count-line {
			animation: none;
		}
	}
	.count-head {
		margin: 0;
		font-family: var(--sans-brand, inherit);
		font-size: 1.9rem;
		font-weight: 900;
		font-style: italic;
		line-height: 1.1;
		text-transform: uppercase;
		color: var(--fg);
	}
	.count-card.went .count-head {
		color: var(--palette-red);
	}
	.count-line {
		margin-bottom: var(--sp-2);
		font-size: var(--t-small, 0.85rem);
		color: var(--fg);
	}
	.count-back {
		justify-self: end;
		margin-top: var(--sp-1);
		font-family: var(--mono);
		letter-spacing: 0.12em;
		color: var(--fg-dim);
	}
	.votes-in {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		margin-top: var(--sp-2);
	}
	.votes-in p {
		margin: 0;
	}
	.vote-rule {
		margin-top: 4px;
		color: var(--accent);
		font-family: var(--mono);
		letter-spacing: 0.04em;
	}
	kbd {
		font-family: var(--mono);
		padding: 0 var(--sp-1);
		border: 1px solid var(--border-strong);
		border-radius: var(--r-sm);
	}

	/* ── A phone: the board shrunk, the bottom corners cleared for the thumbs ── */
	.board.touch {
		top: 10px;
		height: 40px;
		padding: 3px;
	}
	.board.touch .half {
		width: 128px;
		gap: 8px;
		padding: 0 12px;
	}
	.board.touch .mark,
	.board.touch .rnd {
		display: none;
	}
	.board.touch .num b {
		font-size: 1.15rem;
	}
	.board.touch .num i {
		font-size: 0.6rem;
	}
	.board.touch .half-body {
		gap: 4px;
	}
	.board.touch .half-cap {
		font-size: 0.5rem;
	}
	.board.touch .gauge {
		width: 60px;
		height: 5px;
	}
	.board.touch .dial {
		width: 54px;
		height: 54px;
		margin: -3px -10px -20px;
		box-shadow:
			0 0 0 3px var(--bg-elev),
			0 0 14px color-mix(in srgb, var(--ring) 40%, transparent);
	}
	.board.touch .dial::before {
		inset: 4px;
	}
	.board.touch .secs {
		font-size: 1.1rem;
	}
	/* Under the radar, out of the stick's way, and not a tap target over it. */
	/* Under the radar and its drone line, never on them. */
	.plate.touch {
		left: calc(env(safe-area-inset-left) + 12px);
		top: 140px;
		bottom: auto;
		scale: 0.6;
		transform-origin: top left;
		pointer-events: none;
	}
	/* High enough that the keys' second lines stay on screen. */
	.bar.touch {
		bottom: calc(env(safe-area-inset-bottom) + 26px);
		scale: 0.8;
		transform-origin: bottom center;
	}
	/* Beside the menu: the count, and the notes only when opened. */
	.case.touch {
		top: 10px;
		right: calc(env(safe-area-inset-right) + 68px);
		bottom: auto;
		max-width: 110px;
	}
	.case.touch.open {
		max-width: 280px;
	}
	.case.touch:not(.open) .latest {
		display: none;
	}
	/* Clear of the station slot: the next job and the newest news only. */
	.side.touch {
		right: calc(env(safe-area-inset-right) + 12px);
	}
	.side.touch .row:not(.next),
	.side.touch .news:nth-child(n + 3) {
		display: none;
	}
	.slot.use {
		position: absolute;
		/* The jump slot's box (right 28, bottom 30, 72 square) centred, then up 112. */
		right: calc(env(safe-area-inset-right) + 34px);
		bottom: calc(env(safe-area-inset-bottom) + 148px);
		width: 60px;
		height: 60px;
		border-radius: 9px;
		background: color-mix(in srgb, var(--hue) 22%, color-mix(in srgb, var(--bg) 70%, transparent));
		backdrop-filter: blur(8px);
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		animation: pop 0.18s ease-out;
	}
	.use-say {
		position: absolute;
		right: calc(100% + 10px);
		top: 50%;
		translate: 0 -50%;
		display: grid;
		justify-items: end;
		gap: 2px;
		font-family: var(--mono);
		font-size: 0.55rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
		white-space: nowrap;
		text-shadow: 0 1px 4px var(--bg);
	}
	.use-say b {
		font-size: var(--t-micro);
		font-weight: 900;
		color: var(--accent);
	}
	@keyframes pop {
		from {
			scale: 0.7;
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.slot.use {
			animation: none;
		}
	}
</style>
