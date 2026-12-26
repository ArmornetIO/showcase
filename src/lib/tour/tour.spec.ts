import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	createTour,
	dueTour,
	holdRect,
	mergeRestore,
	parseTours,
	restoreSwitches,
	textKey,
	type TourStepBase,
	type TourSwitch
} from './tour.js';

type Step = TourStepBase & { id: string };

describe('createTour', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	const steps: Step[] = [
		{ id: 'a', duration: 10 },
		{ id: 'b', duration: 10 },
		{ id: 'c', duration: 10 }
	];

	it('shows the first step and waits on a manual step', async () => {
		const shown: string[] = [];
		const t = createTour(steps, (s) => shown.push(s.id));
		t.play();
		await vi.runAllTimersAsync();
		expect(shown).toEqual(['a']);
		expect(t.isPlaying).toBe(true);
		t.next();
		await vi.runAllTimersAsync();
		expect(shown).toEqual(['a', 'b']);
		expect(t.currentStep).toBe(1);
	});

	it('advances held steps on its own and stops at the end', async () => {
		const shown: string[] = [];
		const held = steps.map((s) => ({ ...s, holdMs: 5 }));
		const t = createTour(held, (s) => shown.push(s.id));
		t.play();
		await vi.runAllTimersAsync();
		expect(shown).toEqual(['a', 'b', 'c']);
		expect(t.isPlaying).toBe(false);
	});

	it('prev, goTo and stop move without playing on', async () => {
		const shown: string[] = [];
		const t = createTour(steps, (s) => shown.push(s.id));
		t.goTo(2);
		t.prev();
		await vi.runAllTimersAsync();
		expect(shown).toEqual(['c', 'b']);
		expect(t.isPlaying).toBe(false);
		t.stop();
		expect(t.currentStep).toBe(0);
	});
});

describe('parseTours', () => {
	it('keeps named tours whose steps have a path and a target', () => {
		const ok = { name: 'x', steps: [{ path: '/', target: 'main', label: '' }] };
		const bad = { name: 'y', steps: [{ target: 'main' }] };
		expect(parseTours(JSON.stringify([ok, bad, 3]))).toEqual([ok]);
		expect(parseTours('nope')).toEqual([]);
		expect(parseTours(null)).toEqual([]);
	});
});

describe('textKey', () => {
	it('collapses whitespace and caps the length', () => {
		expect(textKey('  a \n b  ')).toBe('a b');
		expect(textKey('x'.repeat(80))).toHaveLength(60);
	});
});

describe('dueTour', () => {
	const step = { path: '/risk', target: 'main', label: '' };
	const tours = [
		{ name: 'untriggered', steps: [step] },
		{ name: 'flagged', steps: [step], trigger: { flag: 'risk_automation' } },
		{ name: 'elsewhere', steps: [step], trigger: { path: '/vendor' } }
	];
	const ctx = (over: Partial<Parameters<typeof dueTour>[1]> = {}) => ({
		path: '/risk',
		flagOn: () => true,
		seen: () => false,
		...over
	});

	it('plays a triggered tour on its page while its flag is on', () => {
		expect(dueTour(tours, ctx())?.name).toBe('flagged');
	});
	it('skips a tour whose flag is off or that this user has seen', () => {
		expect(dueTour(tours, ctx({ flagOn: () => false }))).toBeNull();
		expect(dueTour(tours, ctx({ seen: (n) => n === 'flagged' }))).toBeNull();
	});
	it('matches the trigger path, else the first step path', () => {
		expect(dueTour(tours, ctx({ path: '/vendor' }))?.name).toBe('elsewhere');
		expect(dueTour(tours, ctx({ path: '/other' }))).toBeNull();
	});
});

describe('holdRect', () => {
	const r = { top: 1 };

	it('follows the element while it is there', () => {
		expect(holdRect(r, null, 0, 50)).toEqual({ rect: r, missing: false, ghost: null });
	});
	it('holds the last place through a short gap, then says it is gone', () => {
		const last = { rect: r, at: 100 };
		expect(holdRect(null, last, 0, 1099)).toEqual({ rect: r, missing: false, ghost: null });
		expect(holdRect(null, last, 0, 1100)).toEqual({ rect: null, missing: true, ghost: r });
	});
	it('gives an element never seen the same time from settling, with no ghost', () => {
		expect(holdRect(null, null, 200, 1199)).toEqual({ rect: null, missing: false, ghost: null });
		expect(holdRect(null, null, 200, 1200)).toEqual({ rect: null, missing: true, ghost: null });
	});
});

describe('mergeRestore', () => {
	it("keeps a switch's earliest record", () => {
		expect(mergeRestore({ a: false }, { a: true, b: true })).toEqual({ a: false, b: true });
	});
});

describe('restoreSwitches', () => {
	const sw = (id: string, on: boolean): TourSwitch & { sets: boolean[] } => {
		const sets: boolean[] = [];
		return { id, label: id, sets, on: () => on, set: (v) => sets.push(v) };
	};

	it('puts back the switches it can and keeps the rest', () => {
		const a = sw('a', true);
		const b = sw('b', false);
		expect(restoreSwitches({ a: false, b: false, c: true }, [a, b])).toEqual({ c: true });
		expect(a.sets).toEqual([false]);
		expect(b.sets).toEqual([]);
	});
});
