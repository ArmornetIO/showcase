// The table as the page draws it. Every rule runs in the engine
// (engine/breach/pathtoprod): offline in prod-rules.wasm through LocalProd,
// online on the table. This holds the seat's view, plays each verb's beats
// before drawing what it did, and turns a button into a verb. The member
// names are the ones the components read from before the rules moved.
import {
	BOARD_ORDER,
	CAREERS,
	JUNIOR_SALARY,
	SALARY,
	exitsOf,
	FORKS,
	spaceById,
	spaceLabel,
	VENDORS,
	type AttackId,
	type BoardId,
	type CareerId,
	type Clash,
	type DefenseId,
	type EventId,
	type ThreatId,
	type ControlId,
	type ForkId,
	type JuniorId,
	type Level,
	type MiniGameId,
	type Space,
	type Theme,
	type Track,
	type VendorId
} from './game.js';
import { figureFor, startingLook } from './cast.js';
import type { Appearance } from '../internal/appearance.js';
import type { FigureLook } from '../insider/figures.js';
import type { FxKind } from './landmarks.js';
import { Beats } from './beats.svelte.js';
import type { ProdCard, ProdIntent, ProdSeat, ProdView, Question, Refusal, Round } from './engine.js';

export type { Theme } from './game.js';

export interface HeldVendor {
	id: VendorId;
	/** Within or outside the holder's risk appetite, once it has one. */
	fit?: 'within' | 'outside';
}

/** A seat as the components draw it: the view's, with its figure resolved. */
export interface Player extends Omit<ProdSeat, 'career' | 'junior' | 'track' | 'controls' | 'vendors' | 'appetite' | 'routes'> {
	appearance: Appearance;
	look: FigureLook;
	track: Track | null;
	junior: JuniorId | null;
	career: CareerId | null;
	controls: ControlId[];
	vendors: HeldVendor[];
	appetite: Level | null;
	routes: Partial<Record<ForkId, string>>;
}

export type ThreatResult = NonNullable<ProdCard['results']>[number];

/** The open card, in the page's own Card union: the view's card with its
 *  type's fields typed and defaulted. */
export type Card =
	| { type: 'release'; amount: number; note?: string }
	| { type: 'scenario'; game: MiniGameId; challenge?: Question; picked?: number; won?: boolean; coop?: number[]; edges: string[]; round?: Round }
	| {
			type: 'vendor';
			vendor: VendorId;
			price: number;
			seen: { criticality?: string; posture?: string; signal?: string; note?: string };
			peeked?: 'criticality' | 'posture' | 'signal';
			decided?: 'signed' | 'passed';
			outcome?: string;
	  }
	| { type: 'threat'; threat: ThreatId; vendor?: VendorId; results: ThreatResult[] }
	| { type: 'quiz'; quiz: Question; reason: 'threat' | 'bonus'; threat?: ThreatId; picked?: number; right?: boolean }
	| { type: 'moment'; chose?: string }
	| { type: 'event'; event: EventId }
	| { type: 'fork'; fork: ForkId; landed?: boolean }
	| { type: 'career'; options: CareerId[] }
	| { type: 'promotion'; options: CareerId[]; chose?: CareerId; was?: CareerId | null }
	| { type: 'audit'; finished?: string }
	| { type: 'renewal'; decided: Partial<Record<VendorId, 'renew' | 'offboard'>> }
	| { type: 'gate'; board: BoardId }
	| {
			type: 'duel';
			from: 'tile' | 'space';
			opponent?: number;
			step: 'opponent' | 'attack' | 'defend' | 'reveal';
			/** Red's card: absent to everyone else until the flip. */
			attack?: AttackId;
			attacked: boolean;
			throws: { attack: AttackId; defense: DefenseId; result: Clash; backed?: ControlId; took?: number }[];
	  }
	| { type: 'result'; game: MiniGameId; won: boolean; correct: number; total: number; trust?: number; debt?: number; round?: Round }
	| { type: 'exit' }
	/** threat: the Researcher's alone, absent to every other seat. */
	| { type: 'peek'; threat?: ThreatId; warned?: boolean }
	| { type: 'buy'; picked: ControlId[] };

/** The view's card as the page's Card. */
export function toCard(c: ProdCard): Card {
	switch (c.type) {
		case 'renewal':
			return { type: 'renewal', decided: (c.renewed ?? {}) as Partial<Record<VendorId, 'renew' | 'offboard'>> };
		case 'buy':
			return { type: 'buy', picked: (c.chosen ?? []) as ControlId[] };
		case 'result':
			return { won: false, correct: 0, total: 0, ...c } as unknown as Card;
	}
	return { options: [], throws: [], results: [], edges: [], seen: {}, attacked: false, amount: 0, ...c } as unknown as Card;
}

export interface LogEntry {
	id: number;
	who: number | null;
	text: string;
	tone?: 'good' | 'bad' | 'info';
}

export type Screen = 'board' | 'minigame' | 'exit';
/** intro is the opening look at the whole board; the rest are the engine's,
 *  with moving while a verb's beats play. */
export type Phase = 'intro' | 'setup' | 'spin' | 'moving' | 'card' | 'actions' | 'launch';
/** How long the launch plays on the board before the final tally. */
export const LAUNCH_MS = 9500;

/** A Release Day's pay: the engine's for the seat as it stands, or what a
 *  career would pay it (a promotion card's before and after). */
export const salaryOf = (p: Player, career?: CareerId | null): number => {
	if (career === undefined) return p.salary;
	const base = career ? SALARY[CAREERS[career].pay] : p.junior ? JUNIOR_SALARY : 0;
	return base + (p.vendors.some((v) => v.id === 'ledgerline') ? 1 : 0);
};
export const scoreOf = (p: Player) => p.score;

export class Game {
	/** The view drawn: the newest one once its beats have played. */
	view = $state<ProdView | null>(null);
	refusal = $state<(Refusal & { at: number }) | null>(null);
	readonly beats = new Beats();
	/** Ship fast, ticked before a Software Developer spins. */
	shipFast = $state(false);
	/** The final tally has played once; the standings open straight after. */
	tallied = $state(false);
	/** From the standings back to the finished board. */
	#board = $state(false);
	#launched = $state(false);
	#act: (intent: ProdIntent) => void;

	constructor(act: (intent: ProdIntent) => void = () => {}) {
		this.#act = act;
	}

	/** Swaps where verbs go: LocalProd offline, the socket online. */
	connect(act: (intent: ProdIntent) => void) {
		this.#act = act;
	}

	/** A new view from the engine. One that follows the drawn view plays its
	 *  beats first; anything else (a load, a restore, a reconnect) is drawn
	 *  as it stands. */
	receive(next: ProdView | null) {
		const prev = this.view;
		if (!prev && next && next.version === 0) this.beats.opening();
		if (!next || !prev || next.version !== prev.version + 1 || !next.beats?.length) {
			this.beats.stop();
			this.view = next;
			this.#watchLaunch();
			return;
		}
		this.beats.play(next.beats, () => {
			this.view = next;
			this.#watchLaunch();
		});
	}

	#watchLaunch() {
		if (this.view?.over && !this.#launched) {
			this.#launched = true;
			this.beats.after(LAUNCH_MS, () => (this.#board = false));
			this.#board = true;
		}
	}

	#send(intent: ProdIntent) {
		if (this.beats.playing) return;
		this.#act({ ...intent, card_seq: this.view?.card_seq });
	}

	// ── What the components read ─────────────────────────────────────────

	/** A theme the page picked over the table's: the studio's. */
	#theme = $state<Theme | null>(null);
	get theme(): Theme {
		return this.#theme ?? ((this.view?.theme ?? 'standard') as Theme);
	}
	set theme(t: Theme) {
		this.#theme = t;
	}

	players = $derived<Player[]>(
		(this.view?.players ?? []).map((s) => {
			const look = (s.appearance as Appearance | undefined) ?? startingLook(s.id);
			const walking = this.beats.walker?.seat === s.id;
			return {
				...s,
				pos: walking ? this.beats.walker!.pos : s.pos,
				appearance: look,
				look: figureFor(look, `seat-${s.id}`, s.name),
				track: s.track ?? null,
				junior: (s.junior as JuniorId) ?? null,
				career: (s.career as CareerId) ?? null,
				controls: s.controls as ControlId[],
				vendors: s.vendors as HeldVendor[],
				appetite: s.appetite ?? null,
				routes: s.routes as Player['routes']
			};
		})
	);

	get turn(): number {
		return this.view?.turn ?? 0;
	}
	get round(): number {
		return this.view?.round ?? 1;
	}
	get current(): Player | undefined {
		return this.players[this.turn];
	}
	/** The seat this page plays. */
	get me(): Player | undefined {
		return this.players.find((p) => p.seat === this.view?.you);
	}
	/** Whether this page's seat must act: it holds the turn, or defends. */
	get mine(): boolean {
		return !!this.view && this.view.acting === this.view.you;
	}

	get phase(): Phase {
		if (this.beats.intro) return 'intro';
		if (this.beats.playing) return 'moving';
		const p = this.view?.phase;
		return p === 'over' ? 'launch' : (p ?? 'setup');
	}
	get screen(): Screen {
		if (this.view?.over && !this.#board) return 'exit';
		return this.view?.card?.round ? 'minigame' : 'board';
	}
	get card(): Card | undefined {
		if (this.beats.playing) return undefined;
		const c = this.view?.card;
		return c ? toCard(c) : undefined;
	}
	/** Counts new cards, so each new card animates in. */
	get dealt(): number {
		return this.view?.card_seq ?? 0;
	}
	get queue(): Card[] {
		const c = this.card;
		return c ? [c] : [];
	}
	get log(): LogEntry[] {
		return this.view?.log ?? [];
	}
	get spin(): number | null {
		return this.beats.spinning || this.beats.playing ? this.beats.spin : (this.view?.spin ?? null);
	}
	get spinning(): boolean {
		return this.beats.spinning;
	}
	get left(): number {
		return this.beats.left;
	}
	get fx() {
		return this.beats.fx;
	}
	get roam(): Record<string, MiniGameId> {
		return (this.view?.roam ?? {}) as Record<string, MiniGameId>;
	}
	get threatsDrawn(): number {
		return this.view?.threats_drawn ?? 0;
	}
	/** The round being played, while one is. */
	get round_(): Round | undefined {
		return this.view?.card?.round;
	}
	get miniGame(): MiniGameId {
		return (this.view?.card?.round?.game ?? 'should-install') as MiniGameId;
	}

	spaceOf(p: Player): Space {
		return spaceById(p.pos);
	}
	boardOf(p: Player): BoardId | null {
		const b = this.spaceOf(p).board;
		return b === 'start' || b === 'exit' ? null : b;
	}
	/** 0 at the start, 1–5 by board, 6 at The Exit. */
	stageOf(p: Player): number {
		const b = this.spaceOf(p).board;
		if (b === 'start') return 0;
		if (b === 'exit') return 6;
		return BOARD_ORDER.indexOf(b) + 1;
	}
	/** The next `n` spaces, following routes already chosen; stops at an open
	 *  crossroads. Drawing only: the walk itself is the engine's. */
	ahead(p: Player, n = 10): { space: Space; choice?: ForkId }[] {
		const out: { space: Space; choice?: ForkId }[] = [];
		let at = p.pos;
		for (let i = 0; i < n; i++) {
			const exits = exitsOf(at);
			if (!exits.length) break;
			let to = exits[0];
			if (exits.length > 1) {
				const f = spaceById(at).fork!;
				const lane = FORKS[f].lanes.find((l) => l.key === p.routes[f]);
				if (!lane) {
					out.push({ space: spaceById(at), choice: f });
					break;
				}
				to = lane.first;
			}
			out.push({ space: spaceById(to) });
			at = to;
		}
		return out;
	}
	describe(p: Pick<Player, 'pos'>): string {
		return spaceLabel(spaceById(p.pos));
	}
	/** What helps in the open challenge, as the engine counted it. */
	edgeFor(_p: Player, game: MiniGameId): string[] {
		const c = this.view?.card;
		if (c?.round?.game === game) return c.round.edges ?? [];
		return c?.game === game ? (c.edges ?? []) : [];
	}
	canPeek(p: Player): boolean {
		return !!p.can_peek;
	}
	canReplay(p: Player): boolean {
		return !!p.can_replay;
	}
	vendorPrice(_p: Player, id: VendorId): number {
		const c = this.view?.card;
		return c?.vendor === id && c.price !== undefined ? c.price : VENDORS[id].cost;
	}
	/** What the seat can see of a vendor: what the engine let through. */
	sees(_p: Player, card: Card): { criticality?: string; posture?: string; signal?: string; note?: string } {
		return card.type === 'vendor' ? card.seen : {};
	}
	/** The lowest-scoring other seat still playing, when it trails p. */
	lastPlace(p: Player): Player | undefined {
		const low = this.players.filter((o) => o.id !== p.id && !o.done).sort((a, b) => a.score.total - b.score.total)[0];
		return low && low.score.total < p.score.total ? low : undefined;
	}

	// ── Verbs: each button is one ────────────────────────────────────────

	chooseRoute(fork: ForkId, key: string, junior?: JuniorId) {
		if (fork === 'start') this.#send({ act_key: 'track', card_key: key, site_id: junior ?? '' });
		else this.#send({ act_key: 'route', site_id: fork, card_key: key });
	}
	doSpin() {
		this.#send({ act_key: 'spin', card_key: this.shipFast ? 'fast' : '' });
		this.shipFast = false;
	}
	next() {
		this.#send({ act_key: 'next' });
	}
	endTurn() {
		if (this.view?.over) {
			this.#board = false;
			return;
		}
		this.#send({ act_key: 'end_turn' });
	}
	chooseCareer(id: CareerId, promotion = false) {
		this.#send({ act_key: promotion ? 'promote' : 'career', card_key: id });
	}
	answer(_card: Card, picked: number) {
		this.#send({ act_key: 'answer', pick: picked });
	}
	finishScenario(_card: Card) {
		this.next();
	}
	play(game: MiniGameId) {
		this.#send({ act_key: 'play', card_key: game });
	}
	replay(_game: MiniGameId) {
		this.#send({ act_key: 'replay' });
	}
	/** One decision in the round: an item and the choice made on it. */
	pick(item: string, choice: number) {
		this.#act({ act_key: 'pick', site_id: item, pick: choice, card_seq: this.view?.card_seq });
	}
	/** Ends the round, scoring what was picked. */
	finish() {
		this.#act({ act_key: 'finish', card_seq: this.view?.card_seq });
	}
	draftRegister(appetite: Level) {
		this.#send({ act_key: 'register', card_key: appetite });
	}
	skipRegister() {
		this.#send({ act_key: 'register', card_key: 'skip' });
	}
	signVendor(_card: Card) {
		this.#send({ act_key: 'vendor_sign' });
	}
	passVendor(_card: Card) {
		this.#send({ act_key: 'vendor_pass' });
	}
	peekVendor(_card: Card, stat: 'criticality' | 'posture' | 'signal') {
		this.#send({ act_key: 'vendor_peek', card_key: stat });
	}
	resolveThreat(_card: Card) {
		this.#send({ act_key: 'threat' });
	}
	bonusQuiz(_card: Card) {
		this.#send({ act_key: 'bonus_quiz' });
	}
	answerQuiz(_card: Card, picked: number) {
		this.#send({ act_key: 'quiz', pick: picked });
	}
	peek() {
		this.#send({ act_key: 'peek' });
	}
	warn(_card: Card) {
		this.#send({ act_key: 'warn' });
	}
	closePeek() {
		this.#send({ act_key: 'close_peek' });
	}
	moment(kind: 'talk' | 'publish' | 'mentor') {
		this.#send({ act_key: 'moment', card_key: kind });
	}
	payDebt(_p: Player) {
		this.#send({ act_key: 'pay_debt' });
	}
	finishAudit() {
		this.#send({ act_key: 'audit' });
	}
	renew(_card: Card, id: VendorId, how: 'renew' | 'offboard') {
		this.#send({ act_key: 'renew', card_key: id, site_id: how });
	}
	duelOpponent(_card: Card, opponent: number) {
		this.#send({ act_key: 'duel_opponent', seat_id: this.players[opponent]?.seat });
	}
	duelAttack(_card: Card, attack: string | undefined) {
		this.#send({ act_key: 'duel_attack', card_key: attack ?? '' });
	}
	duelPass(_card: Card) {
		this.#send({ act_key: 'duel_pass' });
	}
	duelDefend(_card: Card, defense: string) {
		this.#send({ act_key: 'duel_defend', card_key: defense });
	}
	duelAgain(_card: Card) {
		this.#send({ act_key: 'duel_again' });
	}
	toggleControl(_card: Card, id: ControlId) {
		this.#send({ act_key: 'buy_toggle', card_key: id });
	}
	buy(_card: Card) {
		this.#send({ act_key: 'buy' });
	}
	openBuy() {
		this.#send({ act_key: 'open_buy' });
	}
	exitWith(choice: 'founder' | 'stable') {
		this.#send({ act_key: 'exit', card_key: choice });
	}
	leaveExit() {
		this.next();
	}
	/** From the standings back to the finished board. */
	backToBoard() {
		this.#board = true;
	}
	/** Pushes a board effect the page plays on its own (the studio's demo). */
	emit(kind: FxKind) {
		this.beats.fx.push({ kind, at: performance.now() });
	}
	/** Leaving is the lobby's: the host page passes its own. */
	quit = () => {};
}
