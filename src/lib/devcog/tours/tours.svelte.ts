// Tours in the dev cog: the saved tours, the one being recorded, and the
// playback (the library's TourPlayback, the same camera an app uses to play
// tours to its users). Recording borrows the inspector through `pickOnce`, so
// there is still one armed-click mode on the page. Steps on an element a host
// switch owns (host.ts: a draft) compare that switch Before/After. A step on
// another page goes there with the host's router when it lends one (host.ts).
import { DEVCOG_ATTR, type NitsController } from '../qa/nits.svelte.js';
import {
	onTourNavigator,
	onTourStore,
	onTourSwitches,
	switchFor,
	type TourNavigator,
	type TourStore,
	type TourSwitch
} from './host.js';
import { parseTours, textKey, type PageTour, type PageTourStep } from '../../tour/tour.js';
import { TourPlayback, positionPath, takeResume } from '../../tour/playback.svelte.js';

export interface ToursConfig {
	/** localStorage key for saved tours, used when the host lends no store. */
	storageKey: string;
	/** sessionStorage key for a tour that is mid-play across a page load. */
	resumeKey: string;
}

export const DEFAULT_TOURS_CONFIG: ToursConfig = {
	storageKey: 'devcog_tours',
	resumeKey: 'devcog_tour_playing'
};

export class ToursController {
	readonly #config: ToursConfig;
	#tours = $state<PageTour[]>([]);
	#recording = $state<PageTourStep[] | null>(null);
	#switches = $state<TourSwitch[]>([]);
	#store = $state<TourStore | null>(null);
	#resume: { name: string; step: number } | null = null;
	#navigate: TourNavigator | null = null;

	readonly playback: TourPlayback;

	constructor(config: ToursConfig = DEFAULT_TOURS_CONFIG) {
		this.#config = config;
		const router = () => this.#navigate ?? undefined;
		this.playback = new TourPlayback({
			resumeKey: config.resumeKey,
			switches: () => this.#switches,
			skipAttr: DEVCOG_ATTR,
			// A getter: the playback reads it when a step changes page, and the
			// host's router can register after the console has mounted. Without
			// one the playback reloads into the page and load() resumes the tour.
			get navigate() {
				return router();
			}
		});
	}

	get tours(): readonly PageTour[] {
		return this.#tours;
	}
	get recording(): readonly PageTourStep[] | null {
		return this.#recording;
	}
	get playing(): { tour: PageTour; step: number } | null {
		return this.playback.playing;
	}
	get switches(): readonly TourSwitch[] {
		return this.#switches;
	}
	/** Whether tours are kept somewhere shared (the host's store) or in this browser. */
	get shared(): boolean {
		return this.#store !== null;
	}

	/** Connect to the host's switches and store, and pick up a tour that changed
	 *  page mid-play. Call once mounted; returns the teardown. */
	load(): () => void {
		this.#resume = takeResume(this.#config.resumeKey);
		const offNavigator = onTourNavigator((nav) => (this.#navigate = nav));
		// Polled: SvelteKit's pushState fires no event, and this knows no framework.
		const pathTimer = setInterval(() => {
			if (location.pathname !== this.#path) this.#path = location.pathname;
		}, 400);
		const offSwitches = onTourSwitches((s) => {
			this.#switches = s;
			// A tour cut short (the tab went elsewhere) left its switches flipped,
			// and a switch can only be put back once the host lends it.
			this.playback.restorePending();
		});
		let offStore = () => {};
		const offRegistry = onTourStore((store) => {
			offStore();
			this.#store = store;
			if (store) offStore = store.subscribe((t) => this.#loaded(parseTours(JSON.stringify(t))));
			else {
				offStore = () => {};
				this.#loaded(parseTours(safeGet(this.#config.storageKey)));
			}
		});
		return () => {
			clearInterval(pathTimer);
			offNavigator();
			offSwitches();
			offStore();
			offRegistry();
			this.stop();
		};
	}

	#loaded(tours: PageTour[]): void {
		this.#tours = tours;
		const r = this.#resume;
		if (r && tours.some((t) => t.name === r.name)) {
			this.#resume = null;
			// Straight away: the playback looks for a step's element until it draws.
			this.play(r.name, r.step);
		} else if (r && this.#store) {
			// The shared list is the authority: a resume naming a tour it no longer
			// has would otherwise sit in the tab and block restorePending forever.
			this.#resume = null;
			try {
				sessionStorage.removeItem(this.#config.resumeKey);
			} catch {
				/* no storage: nothing stored */
			}
			this.playback.restorePending();
		}
	}

	#put(tour: PageTour): void {
		this.#tours = [...this.#tours.filter((t) => t.name !== tour.name), tour];
		if (this.#store) this.#store.save(tour);
		else safeSet(this.#config.storageKey, JSON.stringify(this.#tours));
	}

	// ── Recording ─────────────────────────────────────────────────────────────

	startRecording(): void {
		this.stop();
		this.#recording = [];
	}

	/** Arm the inspector for one click; the clicked element becomes the next step. */
	pickStep(nits: NitsController): void {
		nits.pickOnce((el) => {
			if (this.#recording) this.#recording = [...this.#recording, stepFrom(el)];
		});
	}

	// ── Editing a saved tour from its step list ───────────────────────────────
	// Every edit saves straight away (to the shared store when there is one) and
	// hands the playing tour the new copy, staying on the step being edited.

	#edit(name: string, change: (steps: PageTourStep[]) => PageTourStep[], step?: number): void {
		const tour = this.#tours.find((t) => t.name === name);
		if (!tour) return;
		const next = { ...tour, steps: change([...tour.steps]) };
		this.#put(next);
		this.playback.refresh(next, step);
	}

	updateStep(name: string, i: number, patch: Partial<PageTourStep>): void {
		this.#edit(name, (st) => st.map((s, j) => (j === i ? { ...s, ...patch } : s)), i);
	}

	moveStep(name: string, i: number, by: -1 | 1): void {
		this.#edit(
			name,
			(st) => {
				const j = i + by;
				if (j < 0 || j >= st.length) return st;
				[st[i], st[j]] = [st[j], st[i]];
				return st;
			},
			i + by
		);
	}

	deleteStep(name: string, i: number): void {
		this.#edit(name, (st) => st.filter((_, j) => j !== i), i);
	}

	/** Point step `i` at the next element clicked, keeping its caption. */
	repickStep(name: string, i: number, nits: NitsController): void {
		nits.pickOnce((el) => {
			const { path, target, text } = stepFrom(el);
			this.updateStep(name, i, { path, target, text });
		});
	}

	/** Add the next element clicked as a new step after `i`. */
	insertStepAfter(name: string, i: number, nits: NitsController): void {
		nits.pickOnce((el) =>
			this.#edit(name, (st) => [...st.slice(0, i + 1), stepFrom(el), ...st.slice(i + 1)], i + 1)
		);
	}

	setLabel(i: number, label: string): void {
		if (!this.#recording) return;
		this.#recording = this.#recording.map((s, j) => (j === i ? { ...s, label } : s));
	}

	/** Which switch step `i` compares; undefined for none. */
	setCompare(i: number, compare: string | undefined): void {
		if (!this.#recording) return;
		this.#recording = this.#recording.map((s, j) => (j === i ? { ...s, compare } : s));
	}

	removeStep(i: number): void {
		if (this.#recording) this.#recording = this.#recording.filter((_, j) => j !== i);
	}

	/** Save under `name`, replacing a tour of the same name. With `flag`, the
	 *  app plays it once to each user on its first step's page while that flag
	 *  is on (TourTrigger). */
	saveRecording(name: string, flag = ''): void {
		const n = name.trim();
		if (!n || !this.#recording?.length) return;
		const f = flag.trim();
		this.#put({ name: n, steps: this.#recording, ...(f ? { trigger: { flag: f } } : {}) });
		this.#recording = null;
	}

	cancelRecording(): void {
		this.#recording = null;
	}

	remove(name: string): void {
		if (this.playback.playing?.tour.name === name) this.stop();
		this.#tours = this.#tours.filter((t) => t.name !== name);
		if (this.#store) this.#store.remove(name);
		else safeSet(this.#config.storageKey, JSON.stringify(this.#tours));
	}

	// ── Playing ───────────────────────────────────────────────────────────────

	/** True while the tour was entered from the step list: the console stays
	 *  open beside it, because the list is how the reviewer is moving. */
	keepConsole = $state(false);

	/** The page's path, kept current: the app's router moves without telling us. */
	#path = $state(typeof location === 'undefined' ? '' : location.pathname);

	/** The first tour with a step on this page, and that step, so the cluster
	 *  can say a tour is here and start it at this page. */
	get here(): { tour: PageTour; step: number } | null {
		for (const tour of this.#tours) {
			const step = tour.steps.findIndex(
				(s) => new URL(s.path, location.href).pathname === this.#path
			);
			if (step >= 0) return { tour, step };
		}
		return null;
	}

	/** Play the tour that has a step on this page, from that step. */
	startHere(): void {
		const h = this.here;
		if (h) this.play(h.tour.name, h.step);
	}

	play(name: string, from = 0): void {
		const tour = this.#tours.find((t) => t.name === name);
		if (!tour) return;
		this.keepConsole = false;
		this.playback.play(tour, from);
	}

	/** Go to one step from the list: within the tour that is playing, or by
	 *  starting that tour there. */
	exploreStep(name: string, idx: number): void {
		const tour = this.#tours.find((t) => t.name === name);
		if (!tour) return;
		this.keepConsole = true;
		if (this.playback.playing?.tour.name === name) this.playback.goTo(idx);
		else this.playback.play(tour, idx);
	}

	stop(): void {
		this.playback.stop();
	}

	/** The Escape ladder's rung: a playing tour stops before the console closes. */
	escape(): boolean {
		if (!this.playback.playing) return false;
		this.playback.stop();
		return true;
	}
}

/** A step on `el`, comparing the switch that owns it if any. */
function stepFrom(el: Element): PageTourStep {
	return {
		path: location.pathname,
		target: positionPath(el),
		text: textKey(el.textContent),
		label: '',
		compare: switchFor(el)?.id
	};
}

function safeGet(key: string): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

function safeSet(key: string, value: string): void {
	try {
		localStorage.setItem(key, value);
	} catch {
		/* storage unavailable: tours last this session */
	}
}
