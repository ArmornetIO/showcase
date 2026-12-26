// The contract every round keeps (docs/development/game-bible/reviews/
// minigame-consolidation.md). A round is one mechanic playing one item: it
// draws the item, takes the answer and hands it up with oncommit; the verdict
// comes back down as a prop and the round shows what was right and why. The
// round never judges, so a host whose content carries no answers (Path to
// Prod, where the engine holds them) plays the same round. A round styles
// itself only from the semantic tokens its host declares: --fg, --fg-muted,
// --fg-dim, --accent, --good, --bad, --border, --border-strong,
// --surface-raised, --surface-strong, --radius-control, --mono.

/** What every round takes. V is null until the host has judged the answer. */
export interface RoundProps<I, A, V extends { ok: boolean }> {
	item: I;
	verdict: V | null;
	oncommit: (answer: A) => void;
}

/** An inspect answer: the call, and the parts flagged before it. */
export interface InspectAnswer {
	call: string;
	flagged: string[];
}

/** An inspect verdict: every call that would have been right, and the parts
 *  that really were red flags, with why. */
export interface InspectVerdict {
	ok: boolean;
	calls: string[];
	red: Record<string, string>;
}

/** A steps verdict: the options that should have been picked. A pick-one
 *  step is right when its one pick is among them; a pick-every step, when the
 *  picks are exactly them. */
export interface StepsVerdict {
	ok: boolean;
	right: number[];
}

/** An order verdict: whether each slot holds the step that belongs there. */
export interface OrderVerdict {
	ok: boolean;
	slots: boolean[];
}

/** A match verdict: each thing's real owner. */
export interface MatchVerdict {
	ok: boolean;
	answer: Record<string, string>;
}

/** A trace verdict: every node a bad root reached. */
export interface TraceVerdict {
	ok: boolean;
	hit: string[];
}

/** An editor answer: the lines marked, and the fix picked when the file
 *  offers fixes. */
export interface EditorAnswer {
	marked: number[];
	fix: number | null;
}

/** An editor verdict: the lines that should have been marked, and the right
 *  fix when there were fixes. */
export interface EditorVerdict {
	ok: boolean;
	marked: number[];
	fix: number | null;
}

/** A case verdict: the right answer to the question just asked. */
export interface CaseVerdict {
	ok: boolean;
	right: number;
}

/** What a judged answer scored, for a host that counts parts of it. */
export interface Scored<V> {
	verdict: V;
	right: number;
	total: number;
}
