// Judging an answer against content that carries its answers, for a host
// that has them (the Library, Chain of Command). A host whose answers stay on
// a server gets the same verdicts from there instead; the rounds can't tell.
import type {
	CaseVerdict,
	EditorAnswer,
	EditorVerdict,
	InspectAnswer,
	InspectVerdict,
	MatchVerdict,
	OrderVerdict,
	Scored,
	StepsVerdict,
	TraceVerdict
} from './round.js';
import type { EditorFile, InspectItem, Match, Order, Question, Step, Trace } from './rounds.gen.js';

/** An inspect call: right when it's the item's answer, the stage's
 *  always-right call, or one `accepts` takes. */
export function judgeInspect<T extends InspectItem>(
	item: T,
	answer: InspectAnswer,
	calls: string[],
	accepts?: (item: T, call: string) => boolean,
	alwaysRight?: string
): InspectVerdict {
	const ok = (c: string) => (accepts ? accepts(item, c) : c === item.answer || c === alwaysRight);
	return { ok: ok(answer.call), calls: calls.filter(ok), red: item.red };
}

export function judgeSteps(step: Step, picks: number[]): Scored<StepsVerdict> {
	const right = step.options.flatMap((o, i) => (o.right ? [i] : []));
	const every = right.length > 1 && !step.any;
	const got = step.options.filter((o, i) => o.right === picks.includes(i)).length;
	const ok = every ? got === step.options.length : picks.length === 1 && right.includes(picks[0]);
	return {
		verdict: { ok, right },
		right: every ? got : ok ? 1 : 0,
		total: every ? step.options.length : 1
	};
}

/** `order` is the steps' indexes in the order the player put them. */
export function judgeOrder(o: Order, order: number[]): Scored<OrderVerdict> {
	const slots = o.steps.map((_, k) => order[k] === k);
	const right = slots.filter(Boolean).length;
	return { verdict: { ok: right === slots.length, slots }, right, total: slots.length };
}

export function judgeMatch(m: Match, picks: Record<string, string>): Scored<MatchVerdict> {
	const right = m.left.filter((l) => picks[l.id] === m.answer[l.id]).length;
	return { verdict: { ok: right === m.left.length, answer: m.answer }, right, total: m.left.length };
}

/** Scored on the nodes below the roots: the roots are given. */
export function judgeTrace(t: Trace, marked: string[]): Scored<TraceVerdict> {
	const rest = t.nodes.filter((n) => n.parent);
	const right = rest.filter((n) => !!n.hit === marked.includes(n.id)).length;
	const hit = rest.filter((n) => n.hit).map((n) => n.id);
	return { verdict: { ok: right === rest.length, hit }, right, total: rest.length };
}

export function judgeQuestion(q: Question, pick: number): CaseVerdict {
	const right = q.options.findIndex((o) => o.right);
	return { ok: pick === right, right };
}

/** Scored on every line, marked or left as it should be; right only when
 *  the fix is right too. */
export function judgeEditor(f: EditorFile, a: EditorAnswer): Scored<EditorVerdict> {
	const marked = f.lines.flatMap((l, i) => (l.mark ? [i] : []));
	const right = f.lines.filter((l, i) => !!l.mark === a.marked.includes(i)).length;
	const fix = f.fixes ? f.fixes.findIndex((o) => o.right) : null;
	const ok = right === f.lines.length && (fix === null || a.fix === fix);
	return { verdict: { ok, marked, fix }, right, total: f.lines.length };
}
