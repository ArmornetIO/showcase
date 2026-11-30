import { describe, it, expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import AgentMark from './AgentMark.svelte';

describe('AgentMark', () => {
	it('names the mode and state', async () => {
		const { container } = render(AgentMark, { mode: 'language', line: 'live' });
		const mark = container.querySelector('.agent-mark')!;
		expect(mark.getAttribute('data-line')).toBe('live');
		expect(mark.getAttribute('title')).toBe('Language · live');
	});

	it('draws an unknown mode with its raw name rather than hiding it', async () => {
		const { container } = render(AgentMark, {
			mode: 'from-a-newer-agent',
			line: 'closed'
		});
		const mark = container.querySelector('.agent-mark')!;
		expect(mark.getAttribute('title')).toBe('from-a-newer-agent · closed');
		expect(mark.querySelector('svg')).not.toBeNull();
	});
});
