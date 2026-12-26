import { describe, it, expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Pips from './Pips.svelte';

const pipEls = (c: HTMLElement) => c.querySelectorAll('[role="img"] > span');

describe('Pips', () => {
	it('fills from the left when counted', () => {
		const screen = render(Pips, { total: 4, filled: 1 });
		expect(pipEls(screen.container).length).toBe(4);
		expect(screen.container.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe(
			'1 of 4'
		);
	});

	it('draws each pip in its own state when given pips', () => {
		const screen = render(Pips, {
			pips: [
				{ variant: 'success', title: 'Jan passed' },
				{ variant: 'empty', title: 'Feb nothing due' },
				{ variant: 'error', title: 'Mar failed' }
			]
		});
		const els = pipEls(screen.container);
		expect(els.length).toBe(3);
		expect(els[2].getAttribute('title')).toBe('Mar failed');
		expect((els[1] as HTMLElement).style.boxShadow).toBe('none');
		expect(screen.container.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe(
			'Jan passed; Feb nothing due; Mar failed'
		);
	});
});
