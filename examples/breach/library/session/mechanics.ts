// The mechanics whose stages carry their own items, by kind: what the item
// loop deals, how it judges, and the round that plays it. A new mechanic of
// this shape is one entry here, not a new branch in the host.
import Editor from '../../minigames/editor/Editor.svelte';
import Match from '../../minigames/match/Match.svelte';
import Order from '../../minigames/order/Order.svelte';
import Trace from '../../minigames/trace/Trace.svelte';
import { judgeEditor, judgeMatch, judgeOrder, judgeTrace } from '../../minigames/judge.js';
import type { EditorStage, MatchStage, OrderStage, Stage, TraceStage } from '../../minigames/rounds.gen.js';
import type { Mechanic } from './item.svelte.js';

const list = <T>(one: T | undefined, many: T[] | undefined): T[] => many ?? (one ? [one] : []);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const MECHANICS: Partial<Record<Stage['kind'], Mechanic<any, any, any>>> = {
	order: { items: (s) => list((s as OrderStage).order, (s as OrderStage).orders), judge: judgeOrder, round: Order },
	match: { items: (s) => list((s as MatchStage).match, (s as MatchStage).matches), judge: judgeMatch, round: Match },
	trace: { items: (s) => list((s as TraceStage).trace, (s as TraceStage).traces), judge: judgeTrace, round: Trace },
	editor: { items: (s) => (s as EditorStage).files, judge: judgeEditor, round: Editor }
};
