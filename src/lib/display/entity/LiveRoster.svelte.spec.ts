import { page } from 'vitest/browser';
import { describe, it, expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import LiveRoster, { rosterAlias, rosterInitials } from './LiveRoster.svelte';

describe('LiveRoster', () => {
	it('draws the others who are present and folds the rest into a count', async () => {
		render(LiveRoster, {
			youId: 'me',
			max: 2,
			people: [
				{ id: 'me', name: 'Me Myself', present: true },
				{ id: 'a', name: 'Ada King', present: true },
				{ id: 'b', name: 'grace@example.com', present: true },
				{ id: 'c', name: 'Gone Away', present: false },
				{ id: 'd', name: 'Dee', present: true }
			]
		});
		await expect.element(page.getByText('AK')).toBeInTheDocument();
		await expect.element(page.getByText('GE')).toBeInTheDocument();
		await expect.element(page.getByText('+1')).toBeInTheDocument();
		expect(document.body.textContent).not.toContain('MM');
		expect(document.body.textContent).not.toContain('GA');
	});

	it('gives an unnamed seat the same stand-in every time', () => {
		expect(rosterAlias('seat-1')).toBe(rosterAlias('seat-1'));
		expect(rosterAlias('seat-1').length).toBeGreaterThan(0);
	});

	it('takes initials from a single word or nothing', () => {
		expect(rosterInitials('dee')).toBe('DE');
		expect(rosterInitials('')).toBe('?');
	});
});
