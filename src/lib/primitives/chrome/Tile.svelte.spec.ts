import { page } from 'vitest/browser';
import { describe, it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Tile from './Tile.svelte';

describe('Tile', () => {
	it('is a link when given an href', async () => {
		render(Tile, { title: 'Docs', href: '/docs' });
		await expect.element(page.locator('a[href="/docs"]')).toBeInTheDocument();
	});

	it('is a toggle button when given onclick, and reports pressed', async () => {
		const onclick = vi.fn();
		render(Tile, { title: 'How-To', onclick, pressed: true });
		const btn = page.getByRole('button', { name: /How-To/ });
		await expect.element(btn).toHaveAttribute('aria-pressed', 'true');
		await btn.click();
		expect(onclick).toHaveBeenCalledOnce();
	});

	it('draws the count and its unit', async () => {
		render(Tile, { title: 'How-To', count: 17, countLabel: 'articles' });
		await expect.element(page.getByText('17')).toBeInTheDocument();
		await expect.element(page.getByText('articles')).toBeInTheDocument();
	});
});
