// ── The game: progress across missions, and the case in hand ─────────────────
// One rune class. Progress (badge, toolkit, Field Guide, stars) is kept in
// localStorage so a reload carries on; the case in hand is not, and a reload
// mid-case starts it again from the brief.
import { BADGES, badgeRank, FLOOR, floorName } from './data/building.js';
import { CARD } from './data/guide.js';
import { MISSIONS } from './data/missions/index.js';
import type { Badge, CastId, Clue, FloorId, Hotspot, Link, Mission, ToolId, Unlock } from './data/types.js';

export type Phase = 'title' | 'hub' | 'dossier' | 'explore' | 'board' | 'contain' | 'debrief' | 'decision' | 'review' | 'guide' | 'end';

/** The panel open over the floor: a clue being read, or a person talking. */
export type Open = { kind: 'spot'; key: string } | null;

export interface Result {
	stars: [boolean, boolean, boolean];
	minutes: number;
	bonus: boolean;
}

const KEY = 'mockup.chain-of-command.progress';

/** Minutes the case clock moves for each thing done. Wrong links cost time,
 *  not lives. */
export const COST = { ride: 3, read: 4, talk: 6, wrongLink: 15, wrongPlay: 5 };

/** A hotspot's own key, unique within its mission. */
export const spotKey = (h: Hotspot) => (h.npc ? `npc:${h.npc}` : `${h.floor}:${h.spot}`);

export class Game {
	// ── Progress ─────────────────────────────────────────────────────────────
	badge = $state<Badge>('staff');
	passes = $state<FloorId[]>([]);
	tools = $state<ToolId[]>([]);
	cards = $state<string[]>([]);
	results = $state<Record<number, Result>>({});

	// ── The case in hand ─────────────────────────────────────────────────────
	phase = $state<Phase>('title');
	/** Where the guide was opened from, to go back. */
	back = $state<Phase>('hub');
	n = $state(1);
	floor = $state<FloorId | null>(null);
	found = $state<string[]>([]);
	/** Hotspots opened, by spotKey: a person talked to, an object looked at. */
	visited = $state<string[]>([]);
	links = $state<Link[]>([]);
	wrong = $state(0);
	minutes = $state(0);
	open = $state<Open>(null);
	contained = $state(false);
	play = $state<{ right: number; total: number } | null>(null);
	answers = $state<{ happened: number[]; inform: CastId[] | null; informTries: number; changes: number[]; decision: number | null }>({
		happened: [],
		inform: null,
		informTries: 0,
		changes: [],
		decision: null
	});
	/** What this case just unlocked, shown on the review. */
	unlocked = $state<Unlock[]>([]);
	toast = $state<{ text: string; tone: 'good' | 'warn' | 'info'; at: number } | null>(null);

	/** Off: progress is neither read nor saved, so a posed game (the Game
	 *  studio's) never touches the player's own. */
	readonly #persist: boolean;

	constructor({ persist = true }: { persist?: boolean } = {}) {
		this.#persist = persist;
		if (persist) this.#load();
	}

	get mission(): Mission {
		return MISSIONS[this.n - 1];
	}

	// ── Floors and clearance ─────────────────────────────────────────────────
	/** Open with the player's own clearance, case aside. */
	cleared(id: FloorId): boolean {
		if (id === 'out') return true;
		if (this.passes.includes(id)) return true;
		const f = FLOOR[id];
		return badgeRank(this.badge) >= badgeRank(f.clearance) && !f.pass;
	}
	/** Can the elevator take the player there now. */
	canGo(id: FloorId): boolean {
		return this.cleared(id) || this.onCase(id);
	}
	onCase(id: FloorId): boolean {
		return this.phase !== 'title' && this.phase !== 'hub' && this.mission.floors.includes(id);
	}
	/** The finale opens its floors one at a time, each once the floor below has
	 *  given up its piece. */
	floorOpen(id: FloorId): boolean {
		const m = this.mission;
		if (!m.finale) return true;
		const i = m.floors.indexOf(id);
		if (i <= 0) return true;
		const prev = m.floors[i - 1];
		return this.required.filter((h) => h.floor === prev).every((h) => this.found.includes(h.clue!.id));
	}
	needs(id: FloorId): string {
		const f = FLOOR[id];
		if (f.pass && badgeRank(this.badge) >= badgeRank(f.clearance)) return `${floorName(id)} access`;
		return `${BADGES[badgeRank(f.clearance)].name} badge`;
	}

	ride(id: FloorId) {
		if (id === this.floor || !this.canGo(id)) return;
		this.open = null;
		this.floor = id;
		if (this.phase === 'explore') this.minutes += COST.ride;
	}

	// ── Clues ────────────────────────────────────────────────────────────────
	get hotspots(): Hotspot[] {
		return this.mission.hotspots;
	}
	/** The clues the case needs: every one is in a link on the board. */
	get required(): Hotspot[] {
		return this.hotspots.filter((h) => h.clue && !h.clue.bonus && !h.clue.dead);
	}
	get bonus(): Hotspot[] {
		return this.hotspots.filter((h) => h.clue?.bonus);
	}
	/** Leads that go nowhere. They look like any clue until the board. */
	get dead(): Hotspot[] {
		return this.hotspots.filter((h) => h.clue?.dead);
	}
	/** Places on a floor with something to read that the player hasn't looked
	 *  at yet: real clues, bonus clues and dead ends alike, so the count gives
	 *  nothing away. */
	unlooked(floor: FloorId): number {
		return this.hotspots.filter((h) => h.floor === floor && h.clue && !h.npc && !this.visited.includes(spotKey(h))).length +
			this.hotspots.filter((h) => h.floor === floor && h.npc && h.clue && !this.found.includes(h.clue.id)).length;
	}
	clue(id: string): Clue | undefined {
		return this.hotspots.find((h) => h.clue?.id === id)?.clue;
	}
	hotspotOf(key: string): Hotspot | undefined {
		return this.hotspots.find((h) => spotKey(h) === key);
	}
	floorOfClue(id: string): FloorId | undefined {
		return this.hotspots.find((h) => h.clue?.id === id)?.floor;
	}
	/** The toolkit on this case: the player's own, plus anything the cases
	 *  before it hand out, lent by Morgan when a case is taken out of order. */
	get kit(): ToolId[] {
		const lent = MISSIONS.slice(0, this.n - 1).flatMap((m) => m.unlocks.flatMap((u) => (u.kind === 'tool' ? [u.tool] : [])));
		return [...new Set([...this.tools, ...lent])];
	}
	/** Tools lent for this case only. */
	get lent(): ToolId[] {
		return this.kit.filter((t) => !this.tools.includes(t));
	}
	readable(c: Clue): boolean {
		return !c.tool || this.kit.includes(c.tool);
	}
	get foundClues(): Clue[] {
		return this.found.map((id) => this.clue(id)).filter((c): c is Clue => !!c);
	}
	/** Every real and bonus clue; dead ends don't count. */
	get allFound(): boolean {
		return this.hotspots.every((h) => !h.clue || h.clue.dead || this.found.includes(h.clue.id));
	}

	visit(key: string) {
		const h = this.hotspotOf(key);
		if (!h) return;
		this.open = { kind: 'spot', key };
		if (!this.visited.includes(key)) {
			this.visited = [...this.visited, key];
			this.minutes += h.npc ? COST.talk : COST.read;
		}
		// An object hands its clue over on sight; a person, once they've talked.
		if (!h.npc) this.take(h);
	}
	take(h: Hotspot) {
		const c = h.clue;
		if (!c || this.found.includes(c.id) || !this.readable(c)) return;
		this.found = [...this.found, c.id];
		this.say(c.bonus ? `Bonus clue: ${c.title}` : `Added to your Case File: ${c.title}`, c.bonus ? 'good' : 'info');
	}

	// ── The Evidence Board ───────────────────────────────────────────────────
	/** The link between two clues, if they connect. */
	linkOf(a: string, b: string): Link | undefined {
		return this.mission.links.find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
	}
	linked(a: string, b: string): boolean {
		return this.links.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
	}
	connect(a: string, b: string): 'new' | 'had' | 'wrong' {
		if (this.linked(a, b)) return 'had';
		const l = this.linkOf(a, b);
		if (!l) {
			this.wrong++;
			this.minutes += COST.wrongLink;
			this.say(`Those don't connect. +${COST.wrongLink} min`, 'warn');
			return 'wrong';
		}
		this.links = [...this.links, l];
		return 'new';
	}
	get boardDone(): boolean {
		return this.links.length >= this.mission.links.length;
	}

	// ── Contain, report back, review ─────────────────────────────────────────
	finishPlay(right: number, total: number) {
		this.play = { right, total };
		this.minutes += (total - right) * COST.wrongPlay;
		this.contained = true;
	}

	get stars(): [boolean, boolean, boolean] {
		const m = this.mission;
		const inform = this.answers.inform;
		const want = m.debrief.inform.who;
		const informed = this.answers.informTries === 1 && !!inform && inform.length === want.length && want.every((w) => inform.includes(w));
		const changed = this.answers.changes.length > 0 && m.debrief.changes[this.answers.changes[0]]?.good;
		return [this.allFound, informed, !!changed];
	}

	/** Closes the case: records the result, hands over the unlocks. */
	close() {
		const m = this.mission;
		const prev = this.results[m.n];
		const stars = this.stars;
		const bonus = this.bonus.every((h) => this.found.includes(h.clue!.id));
		const best = prev ? (prev.stars.map((s, i) => s || stars[i]) as Result['stars']) : stars;
		this.results = { ...this.results, [m.n]: { stars: best, minutes: prev ? Math.min(prev.minutes, this.minutes) : this.minutes, bonus: bonus || !!prev?.bonus } };
		this.unlocked = m.unlocks.filter((u) => !this.#has(u));
		for (const u of m.unlocks) this.#grant(u);
		if (!this.cards.includes(m.guide)) this.cards = [...this.cards, m.guide];
		if (bonus && m.bonusCard && !this.cards.includes(m.bonusCard.id)) {
			this.cards = [...this.cards, m.bonusCard.id];
			this.unlocked = [...this.unlocked, { kind: 'guide', card: m.bonusCard.id }];
		}
		this.#save();
	}

	#has(u: Unlock): boolean {
		if (u.kind === 'badge') return badgeRank(this.badge) >= badgeRank(u.badge);
		if (u.kind === 'tool') return this.tools.includes(u.tool);
		if (u.kind === 'floor') return u.floors.every((f) => this.passes.includes(f));
		return this.cards.includes(u.card);
	}
	#grant(u: Unlock) {
		if (u.kind === 'badge' && badgeRank(u.badge) > badgeRank(this.badge)) this.badge = u.badge;
		if (u.kind === 'tool' && !this.tools.includes(u.tool)) this.tools = [...this.tools, u.tool];
		if (u.kind === 'floor') this.passes = [...new Set([...this.passes, ...u.floors])];
		if (u.kind === 'guide' && !this.cards.includes(u.card)) this.cards = [...this.cards, u.card];
	}

	// ── Missions ─────────────────────────────────────────────────────────────
	get next(): number {
		return MISSIONS.find((m) => !this.results[m.n])?.n ?? MISSIONS.length;
	}
	/** Opens a mission's dossier in the Briefing Room. */
	brief(n: number) {
		this.n = n;
		this.#reset();
		this.phase = 'dossier';
		this.floor = 'G';
	}
	/** Takes the case: the elevator goes to its first floor. */
	start() {
		this.phase = 'explore';
		this.floor = this.mission.floors[0];
	}
	#reset() {
		this.found = [];
		this.visited = [];
		this.links = [];
		this.wrong = 0;
		this.minutes = 0;
		this.open = null;
		this.contained = false;
		this.play = null;
		this.answers = { happened: [], inform: null, informTries: 0, changes: [], decision: null };
		this.unlocked = [];
	}
	/** Mission select: the whole tower, every case. */
	toHub() {
		this.#reset();
		this.phase = 'hub';
		this.floor = null;
	}

	say(text: string, tone: 'good' | 'warn' | 'info' = 'info') {
		this.toast = { text, tone, at: performance.now() };
	}

	// ── Mockup jumps ─────────────────────────────────────────────────────────
	/** Lands on mission `n` with everything before it done, as if played. */
	jump(n: number, phase: Phase = 'dossier') {
		this.badge = 'staff';
		this.passes = [];
		this.tools = [];
		this.cards = [];
		const results: Record<number, Result> = {};
		for (const m of MISSIONS.slice(0, n - 1)) {
			for (const u of m.unlocks) this.#grant(u);
			if (!this.cards.includes(m.guide)) this.cards = [...this.cards, m.guide];
			results[m.n] = { stars: [true, true, true], minutes: 90, bonus: false };
		}
		this.results = results;
		this.brief(n);
		if (phase === 'dossier') return;
		this.start();
		const m = this.mission;
		if (phase === 'explore') return;
		this.found = this.required.map((h) => h.clue!.id);
		this.visited = this.required.map(spotKey);
		this.minutes = 60;
		if (phase === 'board') return void (this.phase = 'board');
		this.links = [...m.links];
		if (phase === 'contain') return void (this.phase = 'contain');
		this.finishPlay(4, 5);
		this.floor = 'G';
		if (phase === 'debrief') return void (this.phase = 'debrief');
		this.answers = { happened: [0], inform: [...m.debrief.inform.who], informTries: 1, changes: [m.debrief.changes.findIndex((c) => c.good)], decision: m.finale ? 0 : null };
		if (phase === 'decision' && m.finale) return void (this.phase = 'decision');
		this.close();
		this.phase = 'review';
	}
	unlockAll() {
		this.badge = 'executive';
		this.passes = ['B1', '5', '6', '7'];
		this.tools = ['log-lens', 'policy-card', 'signature-checker', 'vendor-file'];
		this.cards = [...Object.keys(CARD), ...MISSIONS.flatMap((m) => (m.bonusCard ? [m.bonusCard.id] : []))];
		this.#save();
	}
	resetAll() {
		this.badge = 'staff';
		this.passes = [];
		this.tools = [];
		this.cards = [];
		this.results = {};
		this.#reset();
		this.phase = 'title';
		this.floor = null;
		this.#save();
	}

	#save() {
		if (!this.#persist) return;
		try {
			localStorage.setItem(KEY, JSON.stringify({ badge: this.badge, passes: this.passes, tools: this.tools, cards: this.cards, results: this.results }));
		} catch {
			/* private window: progress lasts the visit */
		}
	}
	#load() {
		try {
			const raw = localStorage.getItem(KEY);
			if (!raw) return;
			const p = JSON.parse(raw);
			this.badge = p.badge ?? 'staff';
			this.passes = p.passes ?? [];
			this.tools = p.tools ?? [];
			this.cards = p.cards ?? [];
			this.results = p.results ?? {};
		} catch {
			/* nothing saved, or unreadable: a fresh start */
		}
	}
	get started(): boolean {
		return Object.keys(this.results).length > 0;
	}
}

/** "1 h 05 min" for the case clock. */
export function clock(min: number): string {
	const h = Math.floor(min / 60);
	const m = min % 60;
	return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
}
