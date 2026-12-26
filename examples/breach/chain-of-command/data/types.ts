import type { Match, Order, Step, Trace } from '../../minigames/rounds.gen.js';

// The shapes every mission is written in. A mission is data (engine/breach/chainofcommand/missions,
// printed to missions.gen.ts): the game never knows which incident it is
// running, so a new mission is a new YAML file and nothing else.

/** The tower's stops, bottom to top, plus the café across the street. */
export type FloorId = 'B1' | 'G' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | 'out';

/** The badge ladder, lowest first. */
export type Badge = 'staff' | 'engineering' | 'security' | 'risk' | 'executive';

export type ToolId = 'log-lens' | 'signature-checker' | 'vendor-file' | 'policy-card';

export type CastId =
	| 'morgan'
	| 'jordan'
	| 'sam'
	| 'devi'
	| 'rosa'
	| 'theo'
	| 'marisol'
	| 'ken'
	| 'ada'
	| 'dana'
	| 'elliot'
	| 'gus'
	| 'lena';

/** What a clue looks like when it is opened. Each renders as the thing it is:
 *  a log as a log, a sticky note as a sticky note. */
export type Doc =
	| { type: 'log'; source: string; head: string[]; rows: string[][]; mark?: number[] }
	| { type: 'note'; text: string }
	| { type: 'email'; from: string; to: string; subject: string; date: string; body: string }
	| { type: 'chat'; channel: string; msgs: { who: string; t: string; text: string }[] }
	| { type: 'doc'; title: string; lines: string[]; mark?: number[] }
	| { type: 'diff'; file: string; changes: { t: string; op?: '+' | '-' }[] }
	| { type: 'ticket'; id: string; title: string; fields: [string, string][]; body?: string }
	| { type: 'calendar'; owner: string; entries: { when: string; what: string }[]; mark?: number[] };

export interface Clue {
	id: string;
	title: string;
	/** One line, the way it reads in the Case File. */
	gist: string;
	doc: Doc;
	/** Not needed to close the case; finding it unlocks an extra Field Guide card. */
	bonus?: boolean;
	/** A dead end: looks like a lead, connects to nothing. It goes in the Case
	 *  File and onto the Evidence Board like any clue, and the review lists it
	 *  as ruled out. */
	dead?: boolean;
	/** For a dead end: one sentence on why it doesn't connect. */
	ruledOut?: string;
	/** Only readable with this toolkit item. Without it the clue shows locked. */
	tool?: ToolId;
}

/** Something to click on a floor: an object at one of the floor's spots, or a
 *  person. A person talks first, then may hand over a clue. */
export interface Hotspot {
	floor: FloorId;
	/** A spot key from building.ts SPOTS[floor], or `npc` for the cast member. */
	spot: string;
	/** What the marker says: "Call recorder", "Devi's laptop". */
	label: string;
	npc?: CastId;
	/** What the person says, in order, before any clue. */
	lines?: string[];
	clue?: Clue;
}

/** A string on the Evidence Board between two clues, and what it proves. */
export interface Link {
	a: string;
	b: string;
	why: string;
}

/** A sort's card; answer is the bin it belongs in, by its label. */
export interface SortCard {
	text: string;
	sub?: string;
	answer: string;
	why: string;
}

/** A score's factor: what it was last time, a pick-one step, and the points
 *  each option adds, in option order. */
export interface Factor {
	was: string;
	step: Step;
	points: number[];
}

export interface DiffLine {
	a: string;
	b: string;
	/** The line that matters. */
	key?: boolean;
	why?: string;
}

export interface ChainStop {
	floor: FloorId;
	who: CastId;
	ask: string;
	options: { text: string; good: boolean }[];
	gives: string;
}

/** The floor's mini-game: its kind and the content under that kind's key
 *  (engine/breach/chainofcommand). Steps, order, match and trace are the
 *  shared mechanics; sort plays on the inspect round, score on steps; chain
 *  is this game's own. A steps game's ask heads the frame. */
export type MiniGame = { title: string; prompt?: string } & (
	| { kind: 'steps'; step: Step }
	| { kind: 'sort'; sort: { bins: [string, string]; cards: SortCard[] } }
	| { kind: 'order'; order: Order }
	| { kind: 'match'; match: Match }
	| { kind: 'trace'; trace: Trace }
	| { kind: 'score'; score: { appetite: number; factors: Factor[]; decide: Step } }
	| { kind: 'diff'; diff: { left: string; right: string; lines: DiffLine[] } }
	| { kind: 'chain'; chain: { seconds: number; stops: ChainStop[] } }
);

export interface Choice {
	text: string;
	good: boolean;
	/** Morgan's answer when this is picked. */
	why: string;
}

export interface Mission {
	n: number;
	id: string;
	title: string;
	/** The core problem, in a few words. */
	problem: string;
	/** In the order the case climbs; the first is the starting floor. */
	floors: FloorId[];
	brief: {
		what: string;
		objective: string;
		/** Morgan, handing it over. */
		lines: string[];
	};
	hotspots: Hotspot[];
	links: Link[];
	contain: MiniGame;
	debrief: {
		happened: Choice[];
		/** Who needs to know: the right people, and why. */
		inform: { who: CastId[]; why: string };
		changes: Choice[];
	};
	review: {
		summary: string;
		well: string[];
		change: string[];
		takeaway: string;
	};
	unlocks: Unlock[];
	/** The finale only: its floors open one at a time, each once the floor
	 *  below has given up its piece, and the CEO makes a call at the top. */
	finale?: {
		decision: { prompt: string; options: { text: string; outcome: string }[] };
	};
	/** The Field Guide card this mission teaches (an id from guide.ts). */
	guide: string;
	/** The extra card that finding every bonus clue unlocks. */
	bonusCard?: GuideCard;
}

export interface GuideCard {
	id: string;
	title: string;
	/** Two or three plain sentences. */
	body: string;
	/** A real-world example to look up. */
	lookup?: string;
}

export type Unlock =
	| { kind: 'badge'; badge: Badge }
	| { kind: 'tool'; tool: ToolId }
	| { kind: 'floor'; floors: FloorId[]; label: string }
	| { kind: 'guide'; card: string };
