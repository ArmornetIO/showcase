// What a host lends tours, registered on `window` like nit sinks (the host and
// an injected console are separate bundles with separate copies of this
// module):
//
//   switches  a before/after a step can flip: a draft, a feature flag, a theme.
//             The host knows what its switches are; devcog only flips them.
//   store     where tours are kept when the browser's own storage is not
//             enough, e.g. files in the repo so a team shares them.
//   navigator the host's router, so a step on another page keeps the tour in
//             this document instead of reloading into it.
//
// Pure: no Svelte.
import type { PageTour, TourSwitch } from '../../tour/tour.js';

export type { TourSwitch };

export interface TourStore {
	/** Every tour, now and whenever the store's copy changes. Returns the unsubscribe. */
	subscribe(cb: (tours: PageTour[]) => void): () => void;
	save(tour: PageTour): void;
	remove(name: string): void;
}

const SWITCHES = Symbol.for('devcog.tourSwitches');
const STORE = Symbol.for('devcog.tourStore');
const NAVIGATOR = Symbol.for('devcog.tourNavigator');
const SWITCHES_EVENT = 'devcog:tourswitches';
const STORE_EVENT = 'devcog:tourstore';
const NAVIGATOR_EVENT = 'devcog:tournavigator';

export type TourNavigator = (path: string) => void | Promise<void>;

type Holder = Record<symbol, unknown>;
const holder = () => window as unknown as Holder;

function switchList(): TourSwitch[] {
	return ((holder()[SWITCHES] as TourSwitch[] | undefined) ??= []) as TourSwitch[];
}

export function tourSwitches(): TourSwitch[] {
	return typeof window === 'undefined' ? [] : [...switchList()];
}

/** Register a switch, replacing one with the same id. Returns its removal. */
export function registerTourSwitch(sw: TourSwitch): () => void {
	if (typeof window === 'undefined') return () => {};
	const all = switchList();
	const at = all.findIndex((s) => s.id === sw.id);
	if (at >= 0) all.splice(at, 1, sw);
	else all.push(sw);
	window.dispatchEvent(new Event(SWITCHES_EVENT));
	return () => {
		const i = switchList().indexOf(sw);
		if (i >= 0) switchList().splice(i, 1);
		window.dispatchEvent(new Event(SWITCHES_EVENT));
	};
}

/** Call `cb` with the switches now and on every change. Returns the unsubscribe. */
export function onTourSwitches(cb: (switches: TourSwitch[]) => void): () => void {
	if (typeof window === 'undefined') return () => {};
	const fire = () => cb(tourSwitches());
	fire();
	window.addEventListener(SWITCHES_EVENT, fire);
	return () => window.removeEventListener(SWITCHES_EVENT, fire);
}

/** The switch that changes `el`, if one says it does. */
export function switchFor(el: Element): TourSwitch | null {
	return tourSwitches().find((s) => s.owns?.(el)) ?? null;
}

/** Hand tours a store. One per page; a second replaces the first. Returns its removal. */
export function registerTourStore(store: TourStore): () => void {
	if (typeof window === 'undefined') return () => {};
	holder()[STORE] = store;
	window.dispatchEvent(new Event(STORE_EVENT));
	return () => {
		if (holder()[STORE] === store) holder()[STORE] = undefined;
		window.dispatchEvent(new Event(STORE_EVENT));
	};
}

/** Call `cb` with the registered store (or null) now and whenever it changes. */
export function onTourStore(cb: (store: TourStore | null) => void): () => void {
	if (typeof window === 'undefined') return () => {};
	const fire = () => cb((holder()[STORE] as TourStore | undefined) ?? null);
	fire();
	window.addEventListener(STORE_EVENT, fire);
	return () => window.removeEventListener(STORE_EVENT, fire);
}

/** Hand tours the host's router. One per page; a second replaces the first. Returns its removal. */
export function registerTourNavigator(nav: TourNavigator): () => void {
	if (typeof window === 'undefined') return () => {};
	holder()[NAVIGATOR] = nav;
	window.dispatchEvent(new Event(NAVIGATOR_EVENT));
	return () => {
		if (holder()[NAVIGATOR] === nav) holder()[NAVIGATOR] = undefined;
		window.dispatchEvent(new Event(NAVIGATOR_EVENT));
	};
}

/** Call `cb` with the registered navigator (or null) now and whenever it changes. */
export function onTourNavigator(cb: (nav: TourNavigator | null) => void): () => void {
	if (typeof window === 'undefined') return () => {};
	const fire = () => cb((holder()[NAVIGATOR] as TourNavigator | undefined) ?? null);
	fire();
	window.addEventListener(NAVIGATOR_EVENT, fire);
	return () => window.removeEventListener(NAVIGATOR_EVENT, fire);
}
