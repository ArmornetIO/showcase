import { describe, expect, it, vi } from 'vitest';
import { onTourNavigator, registerTourNavigator, type TourNavigator } from './host.js';

// node has no window; the registry only needs an event target to hang on.
vi.stubGlobal('window', new EventTarget() as unknown as Window & typeof globalThis);

describe('tour navigator', () => {
	it('tells a subscriber the navigator now, on registration and on removal', () => {
		const seen: (TourNavigator | null)[] = [];
		const stop = onTourNavigator((n) => seen.push(n));
		const nav: TourNavigator = () => {};
		const remove = registerTourNavigator(nav);
		remove();
		stop();
		expect(seen).toEqual([null, nav, null]);
	});

	it("does not clear a later navigator when an earlier one's removal runs", () => {
		const removeFirst = registerTourNavigator(() => {});
		const second: TourNavigator = () => {};
		const removeSecond = registerTourNavigator(second);
		removeFirst();
		let now: TourNavigator | null = null;
		onTourNavigator((n) => (now = n))();
		expect(now).toBe(second);
		removeSecond();
	});
});
