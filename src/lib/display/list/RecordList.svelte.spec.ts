import { describe, it, expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import { liveHooks } from '../../agent/hooks.svelte.js';
import RecordList from './RecordList.svelte';

type Ev = { id: string; what: string; day: string };
const ITEMS: Ev[] = [
	{ id: 'a', what: 'Opened', day: 'Mon' },
	{ id: 'b', what: 'Answered', day: 'Mon' },
	{ id: 'c', what: 'Closed', day: 'Tue' }
];
const item = createRawSnippet((e: () => Ev) => ({
	render: () => `<span>${e().what}</span>`
}));
const detail = createRawSnippet((e: () => Ev) => ({
	render: () => `<em>detail ${e().id}</em>`
}));
const hook = () => liveHooks().find((h) => h.id === 'list:history')!;

describe('RecordList', () => {
	it('reads as plain records, grouped, and opens a detail by index', async () => {
		const screen = render(RecordList<Ev>, {
			items: ITEMS,
			key: (e) => e.id,
			record: (e) => ({ what: e.what }),
			group: (e) => e.day,
			item,
			detail,
			layout: 'rows',
			name: 'history'
		});
		await expect.element(screen.getByText('Tue')).toBeVisible();
		expect(hook().read()).toEqual({
			count: 3,
			items: [
				{ group: 'Mon', what: 'Opened' },
				{ group: 'Mon', what: 'Answered' },
				{ group: 'Tue', what: 'Closed' }
			]
		});
		expect(
			await hook().apply!({
				move: 'select',
				hook: 'list:history',
				params: { item: 2 }
			})
		).toEqual({
			ok: true
		});
		await expect.element(screen.getByText('detail c')).toBeVisible();
	});

	it('says so when empty', async () => {
		const screen = render(RecordList<Ev>, {
			items: [],
			key: (e) => e.id,
			record: (e) => ({ what: e.what }),
			item,
			empty: 'No events'
		});
		await expect.element(screen.getByText('No events')).toBeVisible();
	});

	it('pads rows by its gutter', () => {
		const screen = render(RecordList<Ev>, {
			items: ITEMS,
			key: (e) => e.id,
			record: (e) => ({ what: e.what }),
			item,
			gutter: '0px'
		});
		const list = screen.container.querySelector('ul') as HTMLElement;
		expect(list.style.getPropertyValue('--rl-gutter')).toBe('0px');
	});

	it('picks a row, and a heading picks its whole group', async () => {
		const picks: string[][] = [];
		const screen = render(RecordList<Ev>, {
			items: ITEMS,
			key: (e) => e.id,
			record: (e) => ({ what: e.what }),
			item,
			group: () => 'All of them',
			picked: [],
			onpick: (k: string[]) => picks.push(k)
		});
		await screen.getByText('Opened').click();
		expect(picks.at(-1)).toEqual(['a']);
		await screen.getByText('All of them').click();
		expect(picks.at(-1)).toEqual(ITEMS.map((e) => e.id));
	});
});
