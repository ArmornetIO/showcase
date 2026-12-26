// ── Path to Prod's rules, in the page ────────────────────────────────────────
// A typed façade over cmd/prodwasm: engine/breach/pathtoprod compiled for the
// browser. The page sends a verb and gets the seat's view back, the same view
// a table sends online (TableView.prod). There is no fallback: a page without
// the module says so rather than playing rules of its own (FR-011).

import { loadWasmModule } from 'showcase';

const WASM_URL = '/prod-rules.wasm';
/** TinyGo's shim, as breach-rules.wasm takes it (internal/rules-engine.ts). */
const EXEC_URL = '/wasm_exec_tinygo.js';

interface ProdModule {
	version: string;
	open(setup: string): string;
	view(seat: string): string;
	do(seat: string, intent: string, nowMs: number): string;
	expire(nowMs: number): boolean;
	bot(nowMs: number): boolean;
	practice(game: string, seed: number): string;
	save(): string;
	restore(save: string, me: string): string;
	catalog(): string;
}

/** Every question bank, answers and all, as the studio's gallery shows them.
 *  Keyed by Go field name: engine/breach/pathtoprod/banks.go. */
export interface Catalog {
	Banks: {
		Challenges: { Game: string; Items: { ID: string; Prompt: string; Setup?: string[]; Options: string[]; Answer: number; Why: string }[] }[];
		Install: CatalogRequest[];
		AIInstall: CatalogRequest[];
	};
	Vendors: { ID: string; Criticality: string; Posture: string; Signal: string; Note: string }[];
}
export interface CatalogRequest {
	ID: string;
	Cmd: string;
	Who: string;
	Facts: string[];
	Kind: string;
	Answer: string;
	Also?: string[];
	Why: string;
}

// The wire, mirrored from engine/breach/breachview/prod.go.

export interface ProdView {
	version: number;
	you: string;
	acting: string;
	phase: 'setup' | 'spin' | 'card' | 'actions' | 'launch' | 'over';
	turn: number;
	round: number;
	spin?: number;
	players: ProdSeat[];
	card?: ProdCard;
	card_seq: number;
	queue: number;
	log: { id: number; who: number | null; text: string; tone?: 'good' | 'bad' | 'info' }[];
	beats?: Beat[];
	roam: Record<string, string>;
	threats_drawn: number;
	over: boolean;
	standing?: { player: number; place: number; score: Score }[];
	theme: string;
}

export interface Score {
	budget: number;
	trust: number;
	xp: number;
	debt: number;
	total: number;
}

export interface ProdSeat {
	id: number;
	seat: string;
	name: string;
	bot?: boolean;
	present: boolean;
	lean?: string;
	appearance?: unknown;
	color: string;
	track?: 'cert' | 'entry';
	junior?: string;
	certified: boolean;
	career?: string;
	path: string[];
	switched: boolean;
	budget: number;
	trust: number;
	debt: number;
	xp: number;
	controls: string[];
	vendors: { id: string; fit?: 'within' | 'outside' }[];
	appetite?: 'Low' | 'Medium' | 'High';
	pos: string;
	trail: string[];
	routes: Record<string, string>;
	done: boolean;
	exit?: { choice: 'founder' | 'stable'; spin?: number; amount: number; label: string };
	replayed: string[];
	salary: number;
	score: Score;
	can_peek?: boolean;
	can_replay?: boolean;
}

export interface Question {
	who?: string;
	cmd?: string;
	prompt: string;
	lines?: string[];
	options: { label: string; icon?: string }[];
	struck?: number[];
	correct?: number[];
	best?: number;
	why?: string;
	kind?: string;
}

export interface Verdict {
	item: string;
	pick: number;
	right: boolean;
	reason: string;
	detail?: string[];
	correct?: number[];
	/** What the item turned out to be, once found: a pipeline line's issue. */
	key?: string;
	/** The parts that gave an inspected item away, and why: an email's red flags. */
	red?: Record<string, string>;
}

export interface Round {
	game: string;
	items: { id: string; show: Record<string, unknown>; settled?: boolean; hint?: string }[];
	seconds: number;
	ends_at_ms?: number;
	edges?: string[];
	need: number;
	verdict: Verdict[];
}

/** The open card: one shape, the fields of its `type` set. */
export interface ProdCard {
	type: string;
	amount?: number;
	note?: string;
	game?: string;
	challenge?: Question;
	picked?: number;
	won?: boolean;
	coop?: number[];
	edges?: string[];
	vendor?: string;
	price?: number;
	seen?: { criticality?: string; posture?: string; signal?: string; note?: string };
	peeked?: 'criticality' | 'posture' | 'signal';
	decided?: 'signed' | 'passed';
	outcome?: string;
	threat?: string;
	results?: { player: number; status: 'clear' | 'protected' | 'hit' | 'support'; reason: string; loss?: number; short?: boolean; gain?: number }[];
	quiz?: Question;
	reason?: 'threat' | 'bonus';
	right?: boolean;
	chose?: string;
	finished?: string;
	event?: string;
	fork?: string;
	landed?: boolean;
	board?: string;
	options?: string[];
	was?: string;
	renewed?: Record<string, 'renew' | 'offboard'>;
	from?: 'tile' | 'space';
	opponent?: number;
	step?: 'opponent' | 'attack' | 'defend' | 'reveal';
	attack?: string;
	attacked?: boolean;
	throws?: { attack: string; defense: string; result: 'red' | 'blue' | 'standoff'; backed?: string; took?: number }[];
	correct?: number;
	total?: number;
	trust?: number;
	debt?: number;
	warned?: boolean;
	chosen?: string[];
	round?: Round;
}

export interface Beat {
	kind: string;
	seat: number;
	n?: number;
	path?: string[];
	fx?: string;
}

/** A verb, in breachview.Intent's JSON. */
export interface ProdIntent {
	act_key: string;
	card_key?: string;
	site_id?: string;
	seat_id?: string;
	pick?: number;
	card_seq?: number;
}

/** A verb the rules refused, with the stable code the page branches on. */
export interface Refusal {
	code: 'not_your_turn' | 'stale_card' | 'illegal' | 'unknown_id' | 'stale';
	message: string;
}

export interface ProdSetup {
	seed: number;
	seats: { id: string; name: string; bot: boolean; look?: unknown; color: string }[];
	me: string;
	theme?: string;
	/** The studio's tile override: space id → cell (D10). */
	board?: Record<string, string>;
}

export class RefusalError extends Error {
	constructor(readonly refusal: Refusal) {
		super(refusal.message);
	}
}

function refusalOf(err: unknown): Refusal {
	const text = err instanceof Error ? err.message : String(err);
	try {
		const r = JSON.parse(text.slice(text.indexOf('{')));
		if (r && typeof r.code === 'string') return r as Refusal;
	} catch {
		// not a refusal: a broken module
	}
	return { code: 'illegal', message: text };
}

export class ProdEngine {
	#mod: ProdModule;

	private constructor(mod: ProdModule) {
		this.#mod = mod;
	}

	/** Loads the module and deals a game. Rejects when the module won't load. */
	static async open(setup: ProdSetup): Promise<{ engine: ProdEngine; view: ProdView }> {
		const mod = await loadWasmModule<ProdModule>(WASM_URL, 'prodRules', EXEC_URL);
		const engine = new ProdEngine(mod);
		return { engine, view: engine.#call(() => mod.open(JSON.stringify(setup))) };
	}

	/** Plays a saved game on. Rejects with a RefusalError coded `stale` for a
	 *  save from another version or other rules. */
	static async restore(save: string, me: string): Promise<{ engine: ProdEngine; view: ProdView }> {
		const mod = await loadWasmModule<ProdModule>(WASM_URL, 'prodRules', EXEC_URL);
		const engine = new ProdEngine(mod);
		return { engine, view: engine.#call(() => mod.restore(save, me)) };
	}

	/** The game written down, for the page to keep. */
	save(): string {
		return this.#mod.save();
	}

	/** The studio's door: every bank, and a simulation's round dealt on a
	 *  fresh one-seat game, without opening a game of its own. */
	static async studio(): Promise<{ catalog: () => Catalog; practice: (game: string, seed?: number) => ProdView }> {
		const mod = await loadWasmModule<ProdModule>(WASM_URL, 'prodRules', EXEC_URL);
		return {
			catalog: () => JSON.parse(mod.catalog()) as Catalog,
			practice: (game, seed = 7) => JSON.parse(mod.practice(game, seed)) as ProdView
		};
	}

	get version(): string {
		return this.#mod.version;
	}

	view(seat: string): ProdView {
		return this.#call(() => this.#mod.view(seat));
	}

	/** One verb. Throws a RefusalError when the rules refuse it. */
	do(seat: string, intent: ProdIntent, now = Date.now()): ProdView {
		return this.#call(() => this.#mod.do(seat, JSON.stringify(intent), now));
	}

	expire(now = Date.now()): boolean {
		return this.#mod.expire(now);
	}

	/** One move for a bot that must act; true if one moved. */
	bot(now = Date.now()): boolean {
		return this.#mod.bot(now);
	}

	#call(fn: () => string): ProdView {
		try {
			return JSON.parse(fn()) as ProdView;
		} catch (err) {
			throw new RefusalError(refusalOf(err));
		}
	}
}
