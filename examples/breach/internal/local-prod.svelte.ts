// ── An offline Path to Prod, hosted by the rules themselves ──────────────────
// local-office's idea for the career game: the game runs in cmd/prodwasm, the
// same engine/breach/pathtoprod a table runs, and this plays the table's part
// (engine/breach/table.go): it applies the person's verbs, closes a round
// whose clock ran out, and keeps the view the server would have sent this
// seat. It is the shape the socket gives online, so the page can't tell the
// two apart.

import { ProdEngine, RefusalError, type ProdIntent, type ProdSetup, type ProdView, type Refusal } from '../path-to-prod/engine.js';
import { PROD_DATA } from '../path-to-prod/prod.gen.js';
import { readJson, writeJson } from 'showcase';

/** One saved game per browser (D5): resumed when Path to Prod is entered
 *  again, cleared when it ends or is left. */
const SAVE_KEY = 'breach.path-to-prod.save';
interface Saved {
	v: string;
	me: string;
	savedAt: number;
	seats: string[];
}
const reviveSave = (raw: unknown): Saved | null =>
	raw && typeof raw === 'object' && typeof (raw as Saved).v === 'string' && typeof (raw as Saved).me === 'string' ? (raw as Saved) : null;

/** engine/breach/registry.go's streetBeat. */
const BEAT_MS = 250;

export class LocalProd {
	view = $state<ProdView | null>(null);
	/** The last verb the rules refused, as a server's error frame would say it. */
	refusal = $state<(Refusal & { at: number }) | null>(null);
	/** Said once on the way in: a save that could not be played on. */
	notice = $state<string | null>(null);

	/** Whether the page is still playing the last view's beats: a bot waits
	 *  for them, as a person watching would. */
	busy: () => boolean = () => false;

	#engine: ProdEngine;
	#me: string;
	#timer: ReturnType<typeof setInterval>;
	#botAt = 0;

	private constructor(engine: ProdEngine, view: ProdView, me: string) {
		this.#engine = engine;
		this.#me = me;
		this.view = view;
		this.#timer = setInterval(() => this.#tick(), BEAT_MS);
	}

	/** Picks up this browser's saved game, or deals one from the lobby's
	 *  seats with `me` the one a person holds. */
	static async open(seats: ProdSetup['seats'], me: string, seed = Date.now() & 0x7fffffff, board?: ProdSetup['board']): Promise<LocalProd> {
		const saved = readJson<Saved | null>(SAVE_KEY, null, reviveSave);
		let notice: string | null = null;
		if (saved) {
			try {
				const { engine, view } = await ProdEngine.restore(saved.v, saved.me);
				return new LocalProd(engine, view, saved.me);
			} catch (err) {
				if (!(err instanceof RefusalError) || err.refusal.code !== 'stale') throw err;
				notice = 'This saved game is from an older version and can’t be continued. Here’s a new one.';
				writeJson(SAVE_KEY, null);
			}
		}
		const { engine, view } = await ProdEngine.open({ seed, seats, me, board });
		const g = new LocalProd(engine, view, me);
		g.notice = notice;
		g.#save();
		return g;
	}

	/** Leaving ends the game: its save goes with it. */
	close() {
		clearInterval(this.#timer);
		writeJson(SAVE_KEY, null);
	}

	/** Every accepted verb is written down, so a reload loses nothing. A
	 *  private window keeps the game in memory only: the write is dropped. */
	#save() {
		const v = this.view;
		if (!v || v.over) return writeJson(SAVE_KEY, null);
		writeJson(SAVE_KEY, { v: this.#engine.save(), me: this.#me, savedAt: Date.now(), seats: v.players.map((p) => p.name) } satisfies Saved);
	}

	/** One verb from this seat. A refused verb changes nothing but is said. */
	act = (intent: ProdIntent) => {
		try {
			this.view = this.#engine.do(this.#me, intent);
			this.refusal = null;
			this.#save();
		} catch (err) {
			const r = err instanceof RefusalError ? err.refusal : { code: 'illegal' as const, message: String(err) };
			this.refusal = { ...r, at: performance.now() };
		}
	};

	#tick() {
		if (this.#engine.expire()) {
			this.view = this.#engine.view(this.#me);
			this.#save();
		}
		const v = this.view;
		if (!v || v.over || this.busy()) return;
		const acting = v.players.find((p) => p.seat === v.acting);
		if (!acting?.bot) return (this.#botAt = 0);
		const now = Date.now();
		if (!this.#botAt) this.#botAt = now + PROD_DATA.botPaceMs;
		if (now < this.#botAt) return;
		this.#botAt = 0;
		if (this.#engine.bot(now)) {
			this.view = this.#engine.view(this.#me);
			this.#save();
		}
	}
}
