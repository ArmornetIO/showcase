// Path to Prod's simulations as shared minigame rounds. The engine holds
// every answer and judges each pick (D11); these map what it deals onto a
// round's item, and its verdicts onto the round's verdict types, so the
// rounds play here exactly as they do in the Library. Nothing here judges.
import type { InspectVerdict, StepsVerdict } from '../minigames/round.js';
import type { InspectItem, InspectPart, Step } from '../minigames/rounds.gen.js';
import type { Message } from '../minigames/surfaces/message.js';
import type { AccessShow } from './surfaces/Consent.svelte';
import type { DiffLine } from './surfaces/Diff.svelte';
import type { ReleaseShow } from './surfaces/Release.svelte';
import type { Question, Round, Verdict } from './engine.js';
import { FIXES, type Fix, type MiniGameId } from './game.js';

/** Which mechanic plays a simulation. Pipeline Plumber is not here: it plays
 *  the editor and steps rounds itself (PipelinePlumber.svelte), since a
 *  line's fixes arrive only once the engine has opened it. */
export type Mechanic = 'inspect' | 'steps' | 'settings';

export const MECHANIC: Partial<Record<MiniGameId, Mechanic>> = {
	'phish-or-legit': 'inspect',
	'dependency-tower': 'inspect',
	'commit-check': 'inspect',
	'should-install': 'steps',
	'ai-should-install': 'steps',
	'least-privilege': 'settings'
};

/** One thing the player commits as a single call, and the round items that
 *  call picks: a mail, a release, a request; a commit is all its lines. */
export interface Unit {
	ids: string[];
	/** Decided before play: a phish your email filtering caught. */
	settled: boolean;
}

export function units(game: MiniGameId, round: Round): Unit[] {
	if (game === 'commit-check') return [{ ids: round.items.map((it) => it.id), settled: false }];
	return round.items.map((it) => ({ ids: [it.id], settled: !!it.settled }));
}

/** The engine's verdicts on a unit, once every item in it is judged. */
export function judged(round: Round, u: Unit): Verdict[] | null {
	const vs = u.ids.map((id) => round.verdict.find((v) => v.item === id));
	return vs.every((v) => v) ? (vs as Verdict[]) : null;
}

/** An inspect item with nothing to give away: the engine keeps the answer,
 *  the red flags and the lesson until the call is judged. */
function blank<T>(id: string, show: T): InspectItem & T {
	return { ...show, id, level: 0, answer: '', red: {}, hint: '', why: '' };
}

// ── Phish or Legit: inspect, on the Library's mail surface ──────────────────

export type PhishShow = Message & { parts: string[] };

const PART_LABEL: Record<string, string> = {
	from: 'Sender',
	replyTo: 'Reply-To',
	subject: 'Subject',
	greeting: 'Greeting',
	ask: 'What it asks',
	attachment: 'Attachment',
	link: 'Link'
};

export function phishItem(round: Round, u: Unit) {
	const it = round.items.find((x) => x.id === u.ids[0])!;
	return blank(it.id, it.show as unknown as PhishShow);
}

export const phishParts = (show: PhishShow): InspectPart[] => show.parts.map((id) => ({ id, label: PART_LABEL[id] ?? id }));

/** 1 reports it; the engine's correct pick says which call was right. */
export function phishVerdict(v: Verdict): InspectVerdict {
	return { ok: v.right, calls: (v.correct ?? []).map((c) => (c === 1 ? 'phish' : 'legit')), red: v.red ?? {} };
}

// ── Dependency Tower: inspect with nothing to flag, sorted wait or now ───────

export const TOWER_CALLS = ['wait', 'now'] as const;

export function releaseItem(round: Round, u: Unit) {
	const it = round.items.find((x) => x.id === u.ids[0])!;
	return blank(it.id, it.show as unknown as ReleaseShow);
}

export function releaseVerdict(v: Verdict): InspectVerdict {
	return { ok: v.right, calls: (v.correct ?? []).map((c) => TOWER_CALLS[c]), red: {} };
}

// ── Commit Check: inspect one commit, its lines the parts ───────────────────

export function commitItem(round: Round) {
	const lines: DiffLine[] = round.items.map((it) => ({ id: it.id, hint: it.hint, ...(it.show as unknown as Omit<DiffLine, 'id' | 'hint'>) }));
	const message = (round.items[0]?.show.message as string | undefined) ?? '';
	return blank('commit', { lines, message });
}

export const commitParts = (lines: DiffLine[]): InspectPart[] =>
	lines.map((l, i) => ({ id: l.id, label: `${l.path}, line ${i + 1}` }));

/** Each line judged on the push: a leak is a red flag, whether caught or not. */
export function commitVerdict(vs: Verdict[]): InspectVerdict {
	const red: Record<string, string> = {};
	for (const v of vs) if (v.correct?.[0] === 1) red[v.item] = v.reason;
	const ok = vs.every((v) => v.right);
	return { ok, calls: ok ? ['push'] : [], red };
}

// ── Should This Install? and the quizzes: steps, pick the one ───────────────

export const FIX_ORDER: Fix[] = ['verify', 'lockfile', 'release-age', 'registry'];

/** A step with nothing to give away: no option is marked right until the
 *  verdict, and then only the best one carries the engine's reason. */
function step(ask: string, options: string[], why?: { best: number; text: string }): Step {
	return { ask, options: options.map((text, i) => ({ text, right: false, why: why && i === why.best ? why.text : '' })) };
}

export function installStep(v: Verdict | undefined): Step {
	return step(
		'Pick the control that stops it.',
		FIX_ORDER.map((f) => FIXES[f].label),
		v && { best: v.correct?.[0] ?? 0, text: v.reason }
	);
}

export const stepsVerdict = (v: Verdict): StepsVerdict => ({ ok: v.right, right: v.correct ?? [] });

/** A question's options less any an edge struck out, with each shown
 *  option's index in the question. */
export function quizStep(q: Question, struck: number): { step: Step; at: number[] } {
	const at = q.options.flatMap((_, i) => (i === struck ? [] : [i]));
	const best = q.best === undefined ? undefined : at.indexOf(q.best);
	return {
		step: step(
			q.prompt,
			at.map((i) => q.options[i].label),
			q.why && best !== undefined && best >= 0 ? { best, text: q.why } : undefined
		),
		at
	};
}

// ── Least Privilege: settings, each permission a switch ─────────────────────

export const accessShow = (round: Round, u: Unit) => round.items.find((x) => x.id === u.ids[0])!.show as unknown as AccessShow;

/** The switches as the engine takes them: one bit per permission left on. */
export const permMask = (on: boolean[]) => on.reduce((m, v, k) => (v ? m | (1 << k) : m), 0);
