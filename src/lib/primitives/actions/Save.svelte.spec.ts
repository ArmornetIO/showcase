import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import Save from './Save.svelte';
import { hookPolicy, liveHooks } from '../../agent/hooks.svelte.js';

const label = createRawSnippet(() => ({ render: () => '<span>Save route</span>' }));

describe('Save', () => {
	it('refuses an agent on a sensitive save, even after Apply (SC-003a)', async () => {
		const onclick = vi.fn();
		render(Save, { name: 'revoke', onclick, children: label });
		const hook = liveHooks().find((h) => h.id === 'save:revoke');
		expect(await hook?.apply?.({ hook: 'save:revoke', move: 'click' })).toEqual({ error: 'only a person can press this' });
		expect(onclick).not.toHaveBeenCalled();
	});

	it('presses a versioned save for an agent', async () => {
		const onclick = vi.fn();
		render(Save, { name: 'alert-route', guard: 'versioned', onclick, children: label });
		const hook = liveHooks().find((h) => h.id === 'save:alert-route');
		expect(await hook?.apply?.({ hook: 'save:alert-route', move: 'click' })).toEqual({ ok: true });
		expect(onclick).toHaveBeenCalledOnce();
	});

	it('lets an org force a versioned save to sensitive', async () => {
		hookPolicy.forcedSensitive = ['alert-route'];
		const onclick = vi.fn();
		render(Save, { name: 'alert-route', guard: 'versioned', onclick, children: label });
		const hook = liveHooks().find((h) => h.id === 'save:alert-route');
		expect(await hook?.apply?.({ hook: 'save:alert-route', move: 'click' })).toEqual({ error: 'only a person can press this' });
		hookPolicy.forcedSensitive = [];
	});
});
