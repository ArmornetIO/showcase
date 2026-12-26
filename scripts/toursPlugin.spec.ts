import { describe, expect, it } from 'vitest';
import { slugOf } from './toursPlugin.js';

describe('slugOf', () => {
	it('makes a file name that cannot leave the tours directory', () => {
		expect(slugOf('Vendors redesign')).toBe('vendors-redesign');
		expect(slugOf('../../etc/passwd')).toBe('etc-passwd');
		expect(slugOf('  ')).toBe('');
		expect(slugOf('x'.repeat(100))).toHaveLength(80);
	});
});
