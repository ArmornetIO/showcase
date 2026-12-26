// Tours: a walk through a page, one element and one caption at a time. This
// file is the engine (play, pause, step and hold over a list of steps, with no
// idea what a step looks like on screen; the camera is handed in as `show`)
// and the shape a tour is stored in. The page camera is playback.svelte.ts.
// The dev cog records and plays tours; an app plays them to its users when a
// trigger says so. Pure: no Svelte, no DOM, tested in node.

/** One stop. A step with no `holdMs` waits for next(); one with a hold advances on its own. */
export interface TourStepBase {
	/** How long the camera takes to arrive, in ms. */
	duration?: number;
	holdMs?: number;
}

export interface TourController {
	play(): void;
	pause(): void;
	stop(): void;
	next(): void;
	prev(): void;
	/** Show a step without playing on from it. */
	goTo(idx: number): void;
	readonly currentStep: number;
	readonly isPlaying: boolean;
	onUpdate?: (currentStep: number, isPlaying: boolean) => void;
}

/** Drive `steps` through `show`, the camera that puts a step on screen. */
export function createTour<S extends TourStepBase>(
	steps: readonly S[],
	show: (step: S, idx: number) => void
): TourController {
	return new TourControllerImpl(steps, show);
}

class TourControllerImpl<S extends TourStepBase> implements TourController {
	currentStep = 0;
	isPlaying = false;
	onUpdate?: (currentStep: number, isPlaying: boolean) => void;

	private _session = 0;
	private _pendingResolve?: () => void;
	private _pendingTimer?: ReturnType<typeof setTimeout>;

	constructor(
		private readonly _steps: readonly S[],
		private readonly _show: (step: S, idx: number) => void
	) {}

	private _notify(): void {
		this.onUpdate?.(this.currentStep, this.isPlaying);
	}

	play(): void {
		if (this.isPlaying || this._steps.length === 0) return;
		this.isPlaying = true;
		this._notify();
		const session = ++this._session;
		void this._runFrom(this.currentStep, session);
	}

	pause(): void {
		this.isPlaying = false;
		this._notify();
		// Pending timers fire naturally; the session and isPlaying checks stop the advance.
	}

	stop(): void {
		this._session++;
		this.isPlaying = false;
		this._resolvePending();
		this.currentStep = 0;
		this._notify();
	}

	next(): void {
		if (this.currentStep < this._steps.length - 1) this._jump(this.currentStep + 1);
		else {
			this._session++;
			this._resolvePending();
			this.isPlaying = false;
			this._notify();
		}
	}

	prev(): void {
		if (this.currentStep > 0) this._jump(this.currentStep - 1);
	}

	goTo(idx: number): void {
		if (idx < 0 || idx >= this._steps.length) return;
		this.isPlaying = false;
		this._jump(idx);
	}

	private _jump(idx: number): void {
		const session = ++this._session;
		this._resolvePending();
		this.currentStep = idx;
		this._notify();
		if (this.isPlaying) void this._runFrom(idx, session);
		else void this._navigateTo(idx);
	}

	private _navigateTo(idx: number): Promise<void> {
		const step = this._steps[idx];
		if (!step) return Promise.resolve();
		this._show(step, idx);
		return this._holdFor(step.duration ?? 600);
	}

	private _holdFor(ms: number): Promise<void> {
		return new Promise<void>((resolve) => {
			this._pendingResolve = resolve;
			this._pendingTimer = setTimeout(() => {
				this._pendingTimer = undefined;
				this._pendingResolve = undefined;
				resolve();
			}, ms);
		});
	}

	private _resolvePending(): void {
		clearTimeout(this._pendingTimer);
		this._pendingTimer = undefined;
		const r = this._pendingResolve;
		this._pendingResolve = undefined;
		r?.();
	}

	private async _runFrom(startIdx: number, session: number): Promise<void> {
		let idx = startIdx;
		while (idx < this._steps.length) {
			if (session !== this._session || !this.isPlaying) return;
			this.currentStep = idx;
			this._notify();
			await this._navigateTo(idx);
			if (session !== this._session || !this.isPlaying) return;
			const holdMs = this._steps[idx]?.holdMs ?? 0;
			if (holdMs <= 0) return; // a manual step: stays until next()
			await this._holdFor(holdMs);
			if (session !== this._session || !this.isPlaying) return;
			idx++;
		}
		this.isPlaying = false;
		this._notify();
	}
}

// ── Page tours: what the dev cog records and stores ─────────────────────────

/** A stop on a page: which element, on which path, and what to say about it. */
export interface PageTourStep extends TourStepBase {
	/** Pathname the element lives on; playing a step on another page goes there first. */
	path: string;
	/** CSS path to the element (nits' getCssPath). */
	target: string;
	/** The element's text when recorded: finds it again when the path no longer matches. */
	text?: string;
	label: string;
	/** A host switch (host.ts) this step shows before and after: off, then on. */
	compare?: string;
	/** A live page hook's id. When set, the element is the hook's, not `target`'s. */
	anchor?: string;
	/** How a step moves on: when its element is clicked, when its hook reports a
	 *  change (a file picked, a field filled), or after its hold. */
	advance?: 'click' | 'change' | 'hold';
	/** Something only the person can give here: auto pace stops and waits. */
	elicits?: string;
}

/** Guided waits for the person at every step; auto moves on by itself. */
export type TourPace = 'guided' | 'auto';

export interface PageTour {
	name: string;
	steps: PageTourStep[];
	/** When the app plays this tour to its users on its own. Absent: only on demand. */
	trigger?: TourTrigger;
}

/** Play a tour once to each user, when they land on its page while its flag is
 *  on. "Once" is the app's to remember (a mark per browser is enough); a user
 *  who reaches for the feature before the tour starts has shown they know it. */
export interface TourTrigger {
	/** A feature flag that must be on. Absent: any time. */
	flag?: string;
	/** The page it plays on. Absent: the first step's page. */
	path?: string;
	/** How long the user has on the page before it starts, in ms. */
	delayMs?: number;
}

/** How a step shows its switch: one side at a time, or both at once. */
export type TourCompareMode = 'flip' | 'split' | 'overlay';

/** A before/after a step can flip, lent by the app: a draft, a flag, a theme.
 *  The tour only flips it; what it switches is the app's business. */
export interface TourSwitch {
	id: string;
	/** Human readable, e.g. "Vendor profile" (not a file name). */
	label: string;
	/** Whether it is showing "after" now. */
	on(): boolean;
	/** Must be fast: Before/After is a reviewer flicking between the two. */
	set(on: boolean): void;
	/** Whether `el` is something this switch changes: a step recorded on it
	 *  compares this switch by default. */
	owns?(el: Element): boolean;
	/** Comparison views this switch can draw besides flipping. */
	modes?: readonly ('split' | 'overlay')[];
	/** Draw both versions at once; 'flip' returns to one version. `amount` is
	 *  0..1: the split divider's position, or the overlay's opacity of "after". */
	setMode?(mode: TourCompareMode, amount?: number): void;
}

/** Where a step's outline goes while its element comes and goes. */
export interface HeldRect<R> {
	rect: R | null;
	/** Gone for longer than a redraw takes. */
	missing: boolean;
	/** Where it last was, once missing; null when it was never seen. */
	ghost: R | null;
}

/** How long an element may be gone before the step says so: flipping a switch
 *  remounts the component, and an outline that blinks out for that moment
 *  reads as the page breaking. */
export const TOUR_HOLD_MS = 1000;

/** The outline for a step at `now`: the element's rect when it is there, the
 *  last one through a gap shorter than `holdMs`, else missing. A step that
 *  never found its element gets `holdMs` from `settledAt` before it is missing. */
export function holdRect<R>(
	seen: R | null,
	last: { rect: R; at: number } | null,
	settledAt: number,
	now: number,
	holdMs = TOUR_HOLD_MS
): HeldRect<R> {
	if (seen) return { rect: seen, missing: false, ghost: null };
	if (last) {
		return now - last.at < holdMs
			? { rect: last.rect, missing: false, ghost: null }
			: { rect: null, missing: true, ghost: last.rect };
	}
	return { rect: null, missing: now - settledAt >= holdMs, ghost: null };
}

/** Each switch a tour flipped, and how it was before the tour touched it. */
export type TourRestore = Record<string, boolean>;

/** Two records of one tour (an earlier page's and this one's): a switch's
 *  first record wins, because that is how it was before the tour began. */
export function mergeRestore(earlier: TourRestore, later: TourRestore): TourRestore {
	return { ...later, ...earlier };
}

/** Put every switch in `record` back, and return what could not be: a switch
 *  this page does not lend yet stays recorded until one that does. */
export function restoreSwitches(record: TourRestore, switches: readonly TourSwitch[]): TourRestore {
	const left: TourRestore = {};
	for (const [id, was] of Object.entries(record)) {
		const sw = switches.find((s) => s.id === id);
		if (!sw) left[id] = was;
		else if (sw.on() !== was) sw.set(was);
	}
	return left;
}

/** Tours from storage; anything that is not a list of named tours with steps is dropped. */
export function parseTours(raw: string | null): PageTour[] {
	if (!raw) return [];
	try {
		const v: unknown = JSON.parse(raw);
		if (!Array.isArray(v)) return [];
		return v.filter(
			(t): t is PageTour =>
				!!t &&
				typeof t.name === 'string' &&
				Array.isArray(t.steps) &&
				t.steps.every(
					(s: unknown) =>
						!!s &&
						typeof (s as PageTourStep).path === 'string' &&
						typeof (s as PageTourStep).target === 'string'
				)
		);
	} catch {
		return [];
	}
}

/** First words of an element's text, enough to find it again and short enough to store. */
export function textKey(text: string | null | undefined): string {
	return (text ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
}

/** The tour an app should start on `path` now: one with a trigger for that
 *  page, whose flag (if it names one) is on, that this user has not seen. The
 *  first such in `tours`' order; null when none is due. */
export function dueTour(
	tours: readonly PageTour[],
	ctx: { path: string; flagOn: (flag: string) => boolean; seen: (name: string) => boolean }
): PageTour | null {
	return (
		tours.find((t) => {
			const tr = t.trigger;
			if (!tr || !t.steps.length || ctx.seen(t.name)) return false;
			if (tr.flag && !ctx.flagOn(tr.flag)) return false;
			return (tr.path ?? t.steps[0].path) === ctx.path;
		}) ?? null
	);
}
