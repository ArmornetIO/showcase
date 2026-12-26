// Nit sinks: somewhere other than the clipboard a batch can go.
//
// A script on the page — usually not the app — registers a sink, and the
// CAPTURE group shows one button per action it offers. The list lives on
// `window` under a registered symbol because the registering script and the
// console are separate bundles with separate copies of this module.
//
// Pure: no Svelte. The group subscribes with `onNitSinks`.
import type { Nit } from './nits.js';

export interface NitSinkAction {
	id: string;
	label: string;
}

export interface NitSink {
	id: string;
	actions: NitSinkAction[];
	send(actionId: string, nits: Nit[]): void;
}

const LIST = Symbol.for('devcog.nitSinks');
const EVENT = 'devcog:nitsinks';

type Holder = Record<symbol, NitSink[] | undefined>;

function list(): NitSink[] {
	if (typeof window === 'undefined') return [];
	const w = window as unknown as Holder;
	return (w[LIST] ??= []);
}

/** The registered sinks, in registration order. */
export function nitSinks(): NitSink[] {
	return [...list()];
}

/** Register a sink, replacing one with the same id. Returns its removal. */
export function registerNitSink(sink: NitSink): () => void {
	if (typeof window === 'undefined') return () => {};
	const all = list();
	const at = all.findIndex((s) => s.id === sink.id);
	if (at >= 0) all.splice(at, 1, sink);
	else all.push(sink);
	window.dispatchEvent(new Event(EVENT));
	return () => {
		const i = list().indexOf(sink);
		if (i >= 0) list().splice(i, 1);
		window.dispatchEvent(new Event(EVENT));
	};
}

/** Call `cb` with the sinks now and on every change. Returns the unsubscribe. */
export function onNitSinks(cb: (sinks: NitSink[]) => void): () => void {
	if (typeof window === 'undefined') return () => {};
	const fire = () => cb(nitSinks());
	fire();
	window.addEventListener(EVENT, fire);
	return () => window.removeEventListener(EVENT, fire);
}
