// The shapes every mission is written in. A mission is data: the game never
// knows which incident it is running, so a new mission is a new file in
// missions/ and nothing else.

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
	| { type: 'diff'; file: string; lines: { t: string; op?: '+' | '-' }[] }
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

/** The floor's mini-game. One of a few kinds, so each is a component and a
 *  mission only supplies its words. */
export type MiniGame =
	| {
			kind: 'steps';
			title: string;
			prompt: string;
			/** A replayed call or chat, shown above the choices. */
			transcript?: { who: string; line: string }[];
			items: { text: string; good: boolean; why: string }[];
	  }
	| {
			kind: 'sort';
			title: string;
			prompt: string;
			bins: [string, string];
			items: { text: string; sub?: string; bin: 0 | 1; why: string }[];
	  }
	| {
			kind: 'order';
			title: string;
			prompt: string;
			/** In the right order; play shuffles them. */
			steps: { text: string; why: string }[];
	  }
	| {
			kind: 'match';
			title: string;
			prompt: string;
			left: { id: string; text: string; sub?: string }[];
			/** `unattributed` is always offered too. */
			right: { id: string; text: string }[];
			answer: Record<string, string>;
			why: Record<string, string>;
	  }
	| {
			kind: 'trace';
			title: string;
			prompt: string;
			/** A tree: each node names its parent. The roots are the affected
			 *  package versions; click every node that pulled one. */
			nodes: { id: string; label: string; type: 'package' | 'repo' | 'build' | 'service' | 'cache'; parent?: string; hit: boolean; why: string }[];
	  }
	| {
			kind: 'score';
			title: string;
			prompt: string;
			/** The appetite line: a total above it is outside appetite. */
			appetite: number;
			factors: { label: string; was: string; options: { text: string; points: number }[]; answer: number; why: string }[];
			decide: { text: string; good: boolean; why: string }[];
	  }
	| {
			kind: 'diff';
			title: string;
			prompt: string;
			left: string;
			right: string;
			/** Side by side; click the line that matters. */
			lines: { a: string; b: string; key?: boolean; why?: string }[];
	  }
	| {
			kind: 'chain';
			title: string;
			prompt: string;
			seconds: number;
			stops: { floor: FloorId; who: CastId; ask: string; options: { text: string; good: boolean }[]; gives: string }[];
	  };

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
