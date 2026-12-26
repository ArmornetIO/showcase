import { describe, it, expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ArmornetFace from './ArmornetFace.svelte';
import { CRESTLINK_NODES } from './ArmornetCrestMesh.svelte';

describe('ArmornetFace', () => {
	// At rest it must be the logo: three ringed satellites, each on a straight spoke.
	it('draws the logo figure at rest', async () => {
		const { container } = render(ArmornetFace, { size: 64 });
		const figure = container.querySelector('defs g[id$="-fig"]')!;
		expect(figure.querySelectorAll('ellipse')).toHaveLength(CRESTLINK_NODES.length);
		const spokes = [...figure.querySelectorAll('path')].map((p) => p.getAttribute('d')!);
		for (const d of spokes) {
			const [, mx, my, cx, cy, x, y] = d.match(/M(\S+) (\S+) Q(\S+) (\S+) (\S+) (\S+)/)!.map(Number);
			expect(cx).toBeCloseTo((mx + x) / 2);
			expect(cy).toBeCloseTo((my + y) / 2);
		}
	});

	it('gives each instance its own figure id', async () => {
		const { container } = render(ArmornetFace, { expression: 'thinking' });
		render(ArmornetFace, {});
		const ids = [...document.querySelectorAll('g[id$="-fig"]')].map((g) => g.id);
		expect(new Set(ids).size).toBe(ids.length);
		expect(container.querySelector('use')!.getAttribute('href')).toMatch(/-fig$/);
	});
});
