import { describe, expect, it } from 'vitest';
import { hookChanged, hookLabel, instanceKey, liveHooks, onHookChange, registerHook, type LiveHook } from './hooks.svelte.js';

const hook = (id: string): LiveHook => ({
	id,
	decl: { name: id.split(':')[0], kind: 'read', description: 'test' },
	summary: () => id,
	read: () => null
});

describe('hook registry', () => {
	it('registers, replaces by id, and releases once', () => {
		const a = hook('select:likelihood');
		const release = registerHook(a);
		const b = hook('select:likelihood');
		const releaseB = registerHook(b);
		expect(liveHooks().filter((h) => h.id === 'select:likelihood')).toEqual([b]);
		release(); // a was already replaced; releasing it must not remove b
		release();
		expect(liveHooks()).toContain(b);
		releaseB();
		expect(liveHooks()).not.toContain(b);
	});

	it('tells listeners about registration and change', () => {
		const seen: string[] = [];
		const stop = onHookChange((id) => seen.push(id));
		const release = registerHook(hook('table:findings'));
		hookChanged('table:findings');
		release();
		stop();
		expect(seen).toEqual(['table:findings', 'table:findings', 'table:findings']);
	});

	it('keys an unnamed instance by its label and suffixes a collision', () => {
		const first = instanceKey('select', {}, null, 'Likelihood');
		expect(first).toBe('likelihood');
		const release = registerHook(hook(`select:${first}`));
		expect(instanceKey('select', {}, null, 'Likelihood')).toBe('likelihood-2');
		expect(instanceKey('select', { name: 'Prob' })).toBe('prob');
		release();
	});
});

describe('hookLabel', () => {
	it('names a hook as a person would', () => {
		expect(hookLabel('table:repository')).toBe('Repository table');
		expect(hookLabel('field:risk-owner')).toBe('Risk owner');
		expect(hookLabel('search:search')).toBe('Search');
		expect(hookLabel('drawer:vendor-panel')).toBe('Vendor panel');
	});
});
