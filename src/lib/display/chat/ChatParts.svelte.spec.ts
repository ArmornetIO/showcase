import { page } from 'vitest/browser';
import { describe, it, expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ChatParts from './ChatParts.svelte';

describe('ChatParts', () => {
	it('draws each part in order', async () => {
		render(ChatParts, {
			parts: [
				{ kind: 'text', body: 'Yes, most likely.' },
				{
					kind: 'task',
					taskId: 't-8f2c',
					mode: 'github',
					title: 'File a renewal request',
					state: 'working'
				}
			]
		});
		await expect.element(page.getByText('Yes, most likely.')).toBeInTheDocument();
		await expect.element(page.getByText('Task t-8f2c')).toBeInTheDocument();
		await expect.element(page.getByText('Running')).toBeInTheDocument();
	});

	it('leaves a dropped vote out of the consensus', async () => {
		render(ChatParts, {
			parts: [
				{
					kind: 'verdict',
					question: 'Does Acme process PII?',
					votes: [
						{ voter: 'blade-1', answer: true, resolved: true, latencyMs: 400 },
						{ voter: 'blade-2', answer: false, resolved: false, latencyMs: 0 }
					]
				}
			]
		});
		await expect.element(page.getByText('Fan-out · 1 of 2 voters')).toBeInTheDocument();
		await expect.element(page.getByText('100% YES')).toBeInTheDocument();
		await expect.element(page.getByText('dropped')).toBeInTheDocument();
	});

	it('says each move in words and points at its target on click', async () => {
		const pointed: string[] = [];
		render(ChatParts, {
			parts: [
				{
					kind: 'moves',
					moves: [
						{ move: 'read', hook: 'table:repository' },
						{ move: 'filter', hook: 'search:find', value: 'auth' }
					]
				}
			],
			onpoint: (h: string) => pointed.push(h)
		});
		await expect.element(page.getByText('Looked at')).toBeInTheDocument();
		await expect.element(page.getByText('auth')).toBeInTheDocument();
		await page.getByRole('button', { name: 'Repository table' }).click();
		expect(pointed).toEqual(['table:repository']);
	});

	it('draws a proposed change by its control', async () => {
		render(ChatParts, {
			parts: [
				{
					kind: 'proposal',
					id: 'p1',
					state: 'shown',
					changes: [
						{ move: 'fill', hook: 'toggle:mfa', value: 'true' },
						{ move: 'fill', hook: 'chips:tags', value: 'soc2, vendor' }
					]
				}
			]
		});
		await expect.element(page.getByText('Proposed changes · 2')).toBeInTheDocument();
		await expect.element(page.getByLabelText('On')).toBeInTheDocument();
		await expect.element(page.getByText('vendor')).toBeInTheDocument();
	});
});
