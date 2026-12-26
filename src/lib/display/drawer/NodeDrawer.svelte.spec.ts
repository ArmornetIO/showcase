import { page } from 'vitest/browser';
import { describe, it, expect, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render } from 'vitest-browser-svelte';
import NodeDrawer from './NodeDrawer.svelte';
import type { MeshNodeType } from './NodeDrawer.svelte';

const BASE = {
	open: true, type: 'server' as MeshNodeType, icon: 'CP',
	title: 'Armornet Core',
	nodeId: 'ctrl.plane.01', nodeState: 'healthy' as const,
	onclose: () => {},
};

describe('NodeDrawer', () => {
	it('has role="dialog" with aria-modal', async () => {
		render(NodeDrawer, BASE);
		await expect.element(page.locator('[role="dialog"][aria-modal="true"]')).toBeInTheDocument();
	});

	it('is-open class present when open=true', async () => {
		render(NodeDrawer, BASE);
		await expect.element(page.locator('.drawer.is-open')).toBeInTheDocument();
	});

	it('is-open class absent when open=false', async () => {
		render(NodeDrawer, { ...BASE, open: false });
		await expect.element(page.locator('.is-open')).not.toBeInTheDocument();
	});

	it('title renders, with node state in place of the old eyebrow', async () => {
		render(NodeDrawer, BASE);
		await expect.element(page.getByText('Armornet Core')).toBeInTheDocument();
		await expect.element(page.getByText('HEALTHY')).toBeInTheDocument();
	});

	it('node state chip tracks nodeState and appears exactly once', async () => {
		render(NodeDrawer, { ...BASE, nodeState: 'degraded' as const });
		await expect.element(page.getByText('DEGRADED')).toBeInTheDocument();
		// The metadata-row duplicate is gone — status is stated once, above the title.
		expect(page.getByText('DEGRADED').elements()).toHaveLength(1);
	});

	it('onclose fires when close button clicked', async () => {
		let closed = false;
		render(NodeDrawer, { ...BASE, onclose: () => (closed = true) });
		await page.locator('button[aria-label="Close"]').click();
		expect(closed).toBe(true);
	});

	it('all mesh node types render without throwing', async () => {
		const types: MeshNodeType[] = ['server', 'agent', 'relay', 'library', 'external'];
		for (const type of types) {
			expect(() => render(NodeDrawer, { ...BASE, type })).not.toThrow();
		}
	});

	it('server shows Agents and Push Queue tabs', async () => {
		render(NodeDrawer, { ...BASE, type: 'server' });
		await expect.element(page.getByRole('tab', { name: 'Agents' })).toBeInTheDocument();
		await expect.element(page.getByRole('tab', { name: 'Push Queue' })).toBeInTheDocument();
	});

	it('agent shows Tools and no Reasoning tab', async () => {
		render(NodeDrawer, { ...BASE, type: 'agent' });
		await expect.element(page.getByRole('tab', { name: 'Tools' })).toBeInTheDocument();
		// Talking to an agent is the chat drawer's job, not a drawer tab.
		await expect.element(page.getByRole('tab', { name: 'Reasoning' })).not.toBeInTheDocument();
	});

	it('relay shows Intercepts and Block Log tabs', async () => {
		render(NodeDrawer, { ...BASE, type: 'relay' });
		await expect.element(page.getByRole('tab', { name: 'Intercepts' })).toBeInTheDocument();
		await expect.element(page.getByRole('tab', { name: 'Block Log' })).toBeInTheDocument();
	});

	it('library shows History tab', async () => {
		render(NodeDrawer, { ...BASE, type: 'library' });
		await expect.element(page.getByRole('tab', { name: 'History' })).toBeInTheDocument();
	});

	it('tab buttons render with role="tab"', async () => {
		render(NodeDrawer, BASE);
		const tabs = page.getByRole('tab');
		expect(await tabs.count()).toBeGreaterThanOrEqual(4);
	});

	it('degraded nodeState renders with correct status', async () => {
		render(NodeDrawer, { ...BASE, nodeState: 'degraded' });
		await expect.element(page.getByText('DEGRADED')).toBeInTheDocument();
	});

	// A tab renders agent-reported data; a record it can't render costs that
	// tab only. The drawer, its tabs and the page stay up.
	it('a tab that throws shows its own failure, and the drawer stays usable', async () => {
		const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
		const broken = createRawSnippet(() => ({
			render: () => {
				throw new Error('bad record');
			}
		}));
		const fine = createRawSnippet(() => ({ render: () => '<p>the agents list</p>' }));
		render(NodeDrawer, { ...BASE, type: 'server', overview: broken, agents: fine });
		await expect.element(page.getByRole('alert')).toBeInTheDocument();
		await expect.element(page.getByText("couldn't show this agent's data")).toBeInTheDocument();
		// A DOM click: the drawer header overlaps the tab strip in the test frame.
		(page.getByRole('tab', { name: 'Agents' }).element() as HTMLElement).click();
		await expect.element(page.getByText('the agents list')).toBeInTheDocument();
		expect(quiet).toHaveBeenCalled();
		quiet.mockRestore();
	});
});
