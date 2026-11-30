import { afterEach, describe, expect, it, vi } from 'vitest';
import { nitSinks, onNitSinks, registerNitSink, type NitSink } from './sinks.js';

// node has no window; the registry only needs an event target to hang on.
const target = new EventTarget() as unknown as Window & typeof globalThis;
vi.stubGlobal('window', target);

const sink = (id: string): NitSink => ({ id, actions: [{ id: 'a', label: 'A' }], send: () => {} });

describe('nit sinks', () => {
	const removals: (() => void)[] = [];
	afterEach(() => removals.splice(0).forEach((r) => r()));

	it('tells a subscriber about sinks registered before and after it subscribed', () => {
		removals.push(registerNitSink(sink('early')));
		const seen: string[][] = [];
		const stop = onNitSinks((s) => seen.push(s.map((x) => x.id)));
		removals.push(registerNitSink(sink('late')));
		stop();
		expect(seen).toEqual([['early'], ['early', 'late']]);
	});

	it('replaces a sink with the same id and removes it on request', () => {
		const first = sink('one');
		removals.push(registerNitSink(first));
		const second = sink('one');
		const remove = registerNitSink(second);
		expect(nitSinks()).toEqual([second]);
		remove();
		expect(nitSinks()).toEqual([]);
	});
});
