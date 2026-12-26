// Playing one tour on the live page: the page camera. A step is shown by going
// to its page, scrolling its element into view and outlining it (TourLayer
// draws the outline and the caption). A step can compare a switch the app
// lends: it shows the side the reviewer chose (after, to begin with), and
// every switch goes back to where it was when the tour ends, on whichever page
// that is. Shared by the dev cog (recording and reviewing) and by apps playing
// tours to their users.
import {
	createTour,
	holdRect,
	mergeRestore,
	restoreSwitches,
	textKey,
	type PageTour,
	type PageTourStep,
	type TourCompareMode,
	type TourController,
	type TourRestore,
	type TourSwitch,
	type TourPace
} from './tour.js';
import { liveHooks, onHookChange } from '../agent/hooks.svelte.js';

/** How long auto pace holds a step. */
const AUTO_HOLD_MS = 2000;

export interface TourRect {
	top: number;
	left: number;
	width: number;
	height: number;
}

export interface TourPlaybackOptions {
	/** sessionStorage key of the tour playing in this tab, so a page load (a
	 *  step on another page, a reload) carries on with it. */
	resumeKey: string;
	/** The switches steps may compare, read when a step needs one. */
	switches?: () => readonly TourSwitch[];
	/** An attribute marking chrome that is never a tour's target (the dev cog's own). */
	skipAttr?: string;
	/** The tour ended: `finished` when the user reached its last step and closed it. */
	onEnd?: (tour: PageTour, finished: boolean) => void;
	/** The app's router. When given, a step on another page navigates with it
	 *  (no reload) and the tour keeps playing in this document. Without it:
	 *  location.assign, and the owner resumes the tour on the new page. */
	navigate?: (path: string) => void | Promise<void>;
}

/** What `resumeKey` holds; `after` is the reviewer's chosen side. */
interface ResumeRecord {
	name: string;
	step: number;
	after?: boolean;
}

// A router has drawn the new page when navigate resolves, but its data may
// still be arriving; past this the step shows and says what is missing.
const ARRIVE_MS = 3000;
// While the element is gone, how often to look for it again: a flip remounts
// the component and the outline should land on the new one within a frame or so.
const REFIND_MS = 100;

export class TourPlayback {
	readonly #opts: TourPlaybackOptions;
	#playing = $state<{ tour: PageTour; step: number } | null>(null);
	#rect = $state.raw<TourRect | null>(null);
	#missing = $state(false);
	#ghost = $state.raw<TourRect | null>(null);
	#navigating = $state<string | null>(null);
	#after = $state(true);
	#peeking = $state(false);
	#mode = $state<TourCompareMode>('flip');
	#amount = $state(0.5);
	#ctrl: TourController | null = null;
	/** The switch drawn in split or overlay, to put back to one version. */
	#modeSwitch: TourSwitch | null = null;
	/** The switch a held peek flipped, to put back when the step changes under it. */
	#peekSwitch: TourSwitch | null = null;
	#el: Element | null = null;
	#frame = 0;
	#observer: MutationObserver | null = null;
	/** Bumped by every step shown and by stop: a navigation that finishes after
	 *  the reviewer moved on must not show its step. */
	#seq = 0;
	#restore: TourRestore = {};

	constructor(opts: TourPlaybackOptions) {
		this.#opts = opts;
	}

	get playing(): { tour: PageTour; step: number } | null {
		return this.#playing;
	}
	/** Where the current step's element is on screen, held at its last place
	 *  through a gap shorter than TOUR_HOLD_MS; null when it is not on the page. */
	get rect(): TourRect | null {
		return this.#rect;
	}
	/** The element has been gone long enough to say so. */
	get missing(): boolean {
		return this.#missing;
	}
	/** Where a missing element last was; null when it was never seen. */
	get ghost(): TourRect | null {
		return this.#ghost;
	}
	/** The path a step is taking the tour to, until it gets there. */
	get navigating(): string | null {
		return this.#navigating;
	}
	get current(): PageTourStep | null {
		return this.#playing ? (this.#playing.tour.steps[this.#playing.step] ?? null) : null;
	}
	/** The switch the current step compares, if the app still lends it. */
	get comparing(): TourSwitch | null {
		const id = this.current?.compare;
		return id ? (this.#switches().find((s) => s.id === id) ?? null) : null;
	}
	/** The side the reviewer chose; every compared step shows it. */
	get after(): boolean {
		return this.#after;
	}
	/** The other side is showing while a peek is held. */
	get peeking(): boolean {
		return this.#peeking;
	}
	get mode(): TourCompareMode {
		return this.#mode;
	}
	get amount(): number {
		return this.#amount;
	}
	get isLast(): boolean {
		return !!this.#playing && this.#playing.step >= this.#playing.tour.steps.length - 1;
	}

	/** The pace of the tour now playing. */
	pace: TourPace = 'guided';
	#advanceOff: (() => void) | null = null;

	play(tour: PageTour, from = 0, pace: TourPace = 'guided'): void {
		if (!tour.steps.length) return;
		this.pace = pace;
		// A new document picking up the tour this tab was playing keeps the
		// reviewer's side; one already playing here is being restarted.
		const resume = this.#playing ? null : readJSON<ResumeRecord>(this.#opts.resumeKey);
		const resuming = resume?.name === tour.name;
		this.#restore = mergeRestore(readJSON<TourRestore>(this.#restoreKey) ?? {}, this.#restore);
		this.#after = resuming && typeof resume.after === 'boolean' ? resume.after : true;
		this.#endCompare();
		if (this.#ctrl) this.#ctrl.onUpdate = undefined;
		this.#ctrl?.stop();
		this.#playing = { tour, step: from };
		// Auto pace holds each step about two seconds, except where the person
		// must act: a step that elicits something, or one advanced by a click.
		const steps =
			pace === 'auto'
				? tour.steps.map((s) => (s.elicits || s.advance === 'click' || s.advance === 'change' ? s : { ...s, holdMs: s.holdMs ?? AUTO_HOLD_MS }))
				: tour.steps;
		const ctrl = createTour(steps, (step) => void this.#show(step));
		ctrl.onUpdate = (step) => {
			this.#playing = { tour, step };
			this.#saveResume();
		};
		this.#ctrl = ctrl;
		ctrl.goTo(from);
		if (pace === 'auto') ctrl.play();
	}

	next(): void {
		this.#ctrl?.next();
	}
	prev(): void {
		this.#ctrl?.prev();
	}
	goTo(idx: number): void {
		this.#ctrl?.goTo(idx);
	}

	/** Swap in an edited copy of the tour that is playing and show `step`
	 *  (clamped). Unlike play(), the reviewer's side and the switches the tour
	 *  already flipped carry over: editing is not starting again. */
	refresh(tour: PageTour, step = this.#playing?.step ?? 0): void {
		if (this.#playing?.tour.name !== tour.name) return;
		if (!tour.steps.length) return this.stop();
		const at = Math.min(Math.max(0, step), tour.steps.length - 1);
		if (this.#ctrl) this.#ctrl.onUpdate = undefined;
		this.#ctrl?.stop();
		this.#playing = { tour, step: at };
		const ctrl = createTour(tour.steps, (s) => void this.#show(s));
		ctrl.onUpdate = (s) => {
			this.#playing = { tour, step: s };
			this.#saveResume();
		};
		this.#ctrl = ctrl;
		ctrl.goTo(at);
	}

	/** Choose the side compared steps show, this one and those after it. */
	setAfter(after: boolean): void {
		this.#after = after;
		this.#peeking = false;
		this.#peekSwitch = null;
		this.#saveResume();
		const sw = this.comparing;
		if (sw) this.#flip(sw, after);
	}

	/** Hold to see the other side; let go to come back. A held key repeats:
	 *  only the first press flips. */
	peek(down: boolean): void {
		const sw = this.comparing;
		if (!sw || down === this.#peeking) return;
		this.#peeking = down;
		this.#peekSwitch = down ? sw : null;
		this.#flip(sw, down ? !this.#after : this.#after);
	}

	/** Show the comparison as one side at a time ('flip') or both at once. */
	setMode(mode: TourCompareMode, amount?: number): void {
		const sw = this.comparing;
		// A view the switch cannot draw is not one to claim.
		if (mode !== 'flip' && !sw?.setMode) return;
		this.#mode = mode;
		if (amount !== undefined) this.#amount = Math.min(1, Math.max(0, amount));
		sw?.setMode?.(mode, this.#amount);
		this.#modeSwitch = mode === 'flip' ? null : sw;
		if (mode === 'flip' && sw) this.#flip(sw, this.#peeking ? !this.#after : this.#after);
	}

	/** End the tour. `finished` says the user saw it through, rather than left it.
	 *  Every switch any page of the tour flipped goes back. */
	stop(finished = false): void {
		const tour = this.#playing?.tour;
		this.#seq++;
		this.#endCompare();
		// With nothing playing here, the records are a tour this tab has yet to
		// resume (an owner tearing down before it got to), not this one's.
		if (tour) {
			const record = mergeRestore(readJSON<TourRestore>(this.#restoreKey) ?? {}, this.#restore);
			// A switch this page does not lend stays recorded for restorePending.
			writeJSON(this.#restoreKey, restoreSwitches(record, this.#switches()));
			writeJSON(this.#opts.resumeKey, null);
		}
		this.#restore = {};
		if (this.#ctrl) this.#ctrl.onUpdate = undefined;
		this.#ctrl?.stop();
		this.#ctrl = null;
		this.#playing = null;
		this.#untrack();
		this.#navigating = null;
		if (tour) this.#opts.onEnd?.(tour, finished);
	}

	/** Put back switches a tour left flipped when it was cut short (the tab
	 *  went elsewhere and nothing resumed it). Owners call it once switches are
	 *  lent; until a switch is, its record waits. */
	restorePending(): void {
		if (this.#playing || readJSON(this.#opts.resumeKey)) return;
		const record = readJSON<TourRestore>(this.#restoreKey);
		if (!record || !Object.keys(record).length) return;
		writeJSON(this.#restoreKey, restoreSwitches(record, this.#switches()));
	}

	get #restoreKey(): string {
		return `${this.#opts.resumeKey}:restore`;
	}

	#switches(): readonly TourSwitch[] {
		return this.#opts.switches?.() ?? [];
	}

	#saveResume(): void {
		const p = this.#playing;
		if (p) writeJSON(this.#opts.resumeKey, { name: p.tour.name, step: p.step, after: this.#after });
	}

	#flip(sw: TourSwitch, on: boolean): void {
		if (!(sw.id in this.#restore)) {
			this.#restore[sw.id] = sw.on();
			// Now, not at the end: the tab may be on another page by then.
			writeJSON(this.#restoreKey, mergeRestore(readJSON(this.#restoreKey) ?? {}, this.#restore));
		}
		if (sw.on() !== on) sw.set(on);
	}

	/** Back to one version, on the side chosen, before the step changes. */
	#endCompare(): void {
		if (this.#mode !== 'flip') this.#modeSwitch?.setMode?.('flip');
		this.#modeSwitch = null;
		this.#mode = 'flip';
		if (this.#peekSwitch) this.#flip(this.#peekSwitch, this.#after);
		this.#peekSwitch = null;
		this.#peeking = false;
	}

	/** Moves on when the person does the step's action. In auto pace, a step on a
	 *  Button that only opens something is pressed for them, never one that saves. */
	#armAdvance(step: PageTourStep): void {
		this.#advanceOff?.();
		this.#advanceOff = null;
		const el = this.#el;
		if (step.advance === 'click' && el) {
			const go = () => this.next();
			el.addEventListener('click', go, { once: true });
			let timer: ReturnType<typeof setTimeout> | undefined;
			const hook = step.anchor ? liveHooks().find((h) => h.id === step.anchor) : undefined;
			if (this.pace === 'auto' && hook?.opens) timer = setTimeout(() => (el as HTMLElement).click(), AUTO_HOLD_MS);
			this.#advanceOff = () => {
				el.removeEventListener('click', go);
				clearTimeout(timer);
			};
		} else if (step.advance === 'change' && step.anchor) {
			const anchor = step.anchor;
			this.#advanceOff = onHookChange((id) => {
				if (id === anchor) this.next();
			});
		}
	}

	#untrack(): void {
		this.#advanceOff?.();
		this.#advanceOff = null;
		cancelAnimationFrame(this.#frame);
		this.#observer?.disconnect();
		this.#observer = null;
		this.#el = null;
		this.#rect = null;
		this.#missing = false;
		this.#ghost = null;
	}

	async #show(step: PageTourStep): Promise<void> {
		const seq = ++this.#seq;
		this.#endCompare();
		this.#untrack();
		// Before going anywhere, so the page draws once, on the chosen side.
		const sw = step.compare ? this.#switches().find((s) => s.id === step.compare) : null;
		if (sw) this.#flip(sw, this.#after);
		// Pathname only: a query on the recorded path (?preview) would never match and reload forever.
		if (new URL(step.path, location.href).pathname !== location.pathname) {
			this.#navigating = step.path;
			const nav = this.#opts.navigate;
			if (!nav) {
				// A full load: the resume and restore records are already stored,
				// and whoever owns the tour list picks it up there (takeResume).
				location.assign(step.path);
				return;
			}
			try {
				await nav(step.path);
			} catch {
				/* the router refused: the step says its element is not here */
			}
			if (seq !== this.#seq) return;
			await this.#arrive(step, seq);
			if (seq !== this.#seq) return;
			this.#navigating = null;
		}
		this.#track(step);
	}

	/** Until the step's element is on the new page, or ARRIVE_MS. */
	#arrive(step: PageTourStep, seq: number): Promise<void> {
		const skip = this.#opts.skipAttr;
		return new Promise((resolve) => {
			let queued = 0;
			const done = () => {
				cancelAnimationFrame(queued);
				clearTimeout(timer);
				obs.disconnect();
				if (this.#observer === obs) this.#observer = null;
				resolve();
			};
			const look = () => {
				queued = 0;
				if (seq !== this.#seq || visible(findStep(step, skip))) done();
			};
			// findStep can walk the whole page: once a frame however much changed.
			const obs = new MutationObserver(() => {
				if (!queued) queued = requestAnimationFrame(look);
			});
			const timer = setTimeout(done, ARRIVE_MS);
			this.#observer = obs;
			obs.observe(document.body, { childList: true, subtree: true, characterData: true });
			look();
		});
	}

	#track(step: PageTourStep): void {
		const skip = this.#opts.skipAttr;
		// The component may only now exist (a draft lent on arrival).
		const sw = this.comparing;
		if (sw) this.#flip(sw, this.#after);
		this.#el = findStep(step, skip);
		this.#armAdvance(step);
		let scrolled = false;
		const settledAt = performance.now();
		let lastLook = settledAt;
		let last: { rect: TourRect; at: number } | null = null;
		// Re-measured every frame: the scroll is animating and the page can
		// redraw under it. A gone element is looked for again, and the outline
		// holds where it was meanwhile (holdRect).
		const frame = () => {
			const now = performance.now();
			let r = visible(this.#el);
			if (!r && now - lastLook >= REFIND_MS) {
				lastLook = now;
				this.#el = findStep(step, skip);
				r = visible(this.#el);
			}
			if (r && !scrolled) {
				scrolled = true;
				if (this.#el) centerInView(this.#el);
			}
			if (r) last = { rect: r, at: now };
			const held = holdRect(r, last, settledAt, now);
			this.#rect = held.rect;
			this.#missing = held.missing;
			this.#ghost = held.ghost;
			this.#frame = requestAnimationFrame(frame);
		};
		frame();
	}
}

/** Centres `el` in its own page. scrollIntoView also scrolls every ancestor
 *  across a frame, so a tour playing in a doc's hero iframe dragged the reader
 *  back up to the hero at every step; framed, only the frame's page moves. */
function centerInView(el: Element) {
	if (window.self === window.top) {
		el.scrollIntoView({ behavior: 'smooth', block: 'center' });
		return;
	}
	const r = el.getBoundingClientRect();
	for (let p = el.parentElement; p; p = p.parentElement) {
		const oy = getComputedStyle(p).overflowY;
		if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) {
			const pr = p.getBoundingClientRect();
			p.scrollBy({ top: r.top - pr.top - (p.clientHeight - r.height) / 2, behavior: 'smooth' });
			return;
		}
	}
	window.scrollBy({ top: r.top - (window.innerHeight - r.height) / 2, behavior: 'smooth' });
}

/** A tour this tab is playing, left by `TourPlayback` under `key`. Read, not
 *  taken: a reload resumes it too; the tour's stop() clears it. */
export function takeResume(key: string): { name: string; step: number } | null {
	const r = readJSON<ResumeRecord>(key);
	return r && typeof r.name === 'string' && typeof r.step === 'number'
		? { name: r.name, step: r.step }
		: null;
}

function readJSON<T>(key: string): T | null {
	try {
		const raw = sessionStorage.getItem(key);
		return raw ? (JSON.parse(raw) as T) : null;
	} catch {
		return null;
	}
}

/** Stores `value`; null or an empty object removes the key. */
function writeJSON(key: string, value: object | null): void {
	try {
		if (!value || !Object.keys(value).length) sessionStorage.removeItem(key);
		else sessionStorage.setItem(key, JSON.stringify(value));
	} catch {
		/* no storage: the tour ends with the page */
	}
}

function visible(el: Element | null): TourRect | null {
	if (!el?.isConnected) return null;
	const r = el.getBoundingClientRect();
	return r.width + r.height > 0
		? { top: r.top, left: r.left, width: r.width, height: r.height }
		: null;
}

/** Where `el` sits: tag and position up from the nearest id. No classes: utility
 *  classes are not valid bare selectors (`text-[0.64rem]`) and change when a
 *  component is redrawn differently, which is exactly what a tour is shown over.
 *  .claude/skills/pr-tour/record.mjs computes the same path; change both. */
export function positionPath(el: Element): string {
	const parts: string[] = [];
	for (let cur: Element | null = el; cur && cur !== document.body; cur = cur.parentElement) {
		if (cur.id) {
			parts.unshift(`#${CSS.escape(cur.id)}`);
			break;
		}
		const tag = cur.tagName.toLowerCase();
		const same = cur.parentElement
			? [...cur.parentElement.children].filter((c) => c.tagName === cur!.tagName)
			: [];
		parts.unshift(same.length > 1 ? `${tag}:nth-of-type(${same.indexOf(cur) + 1})` : tag);
	}
	return parts.join(' > ');
}

/** The step's element. Its recorded path, if that still holds the same text
 *  (or text that starts the same: a count in it may have moved); else an
 *  element with that text in the same place in the tree, judged by the last three
 *  steps of its path; else none. The place matters: with a component swapped
 *  for its original, the same words elsewhere (a sidebar label for a
 *  breadcrumb) are not the thing the step is about. */
export function findStep(step: PageTourStep, skipAttr?: string): Element | null {
	if (step.anchor) return liveHooks().find((h) => h.id === step.anchor)?.element?.() ?? null;
	let byPath: Element | null = null;
	try {
		byPath = document.querySelector(step.target);
	} catch {
		/* a path that is no longer a valid selector */
	}
	if (!step.text) return byPath;
	if (byPath && sameStart(textKey(byPath.textContent), step.text)) return byPath;
	const tail = step.target.split(' > ').slice(-3).join(' > ');
	let best: Element | null = null;
	for (const el of document.body.querySelectorAll('*')) {
		if (skipAttr && el.closest(`[${skipAttr}]`)) continue;
		if (textKey(el.textContent) !== step.text) continue;
		if (positionPath(el).endsWith(tail)) best = el; // later is deeper: keep the innermost
	}
	return best ?? loose(step, skipAttr);
}

/** A hand-written step (a doc tour) names a kind of element and words it shows,
 *  not a recorded place: the innermost such element containing those words. */
function loose(step: PageTourStep, skipAttr?: string): Element | null {
	const want = textKey(step.text);
	let els: NodeListOf<Element>;
	try {
		els = document.body.querySelectorAll(step.target || '*');
	} catch {
		return null;
	}
	let best: Element | null = null;
	for (const el of els) {
		if (skipAttr && el.closest(`[${skipAttr}]`)) continue;
		if (!textKey(el.textContent).includes(want)) continue;
		if (!best || best.contains(el)) best = el;
	}
	return best;
}

function sameStart(a: string, b: string): boolean {
	const n = Math.min(12, b.length);
	return a.slice(0, n) === b.slice(0, n);
}
