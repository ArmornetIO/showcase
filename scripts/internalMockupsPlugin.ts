import path from 'node:path';
import type { Plugin } from 'vite';

/**
 * Keeps every mockup out of every build. /showcase is public on armornet.io,
 * stage and every PR preview, and mockups are drafts (some hold team-only
 * material), so each module under src/routes/mockups/ loads as an empty one and
 * nothing in them is bundled. `vite dev` is untouched.
 *
 * Not a route guard, because a guarded route still emits its chunks (text,
 * images, video) at URLs the client manifest lists. Anything other than a plain
 * code module reaching the folder (an asset, a `?url` import) can only come from
 * a page outside it, so it fails the build rather than shipping.
 */
export function internalMockupsPlugin(): Plugin {
	let dir = '';
	return {
		name: 'internal-mockups',
		apply: 'build',
		enforce: 'pre',
		configResolved(config) {
			dir = path.join(config.root, 'src/routes/mockups') + path.sep;
		},
		load(id) {
			const [file, query] = id.split('?', 2);
			if (!file.startsWith(dir)) return null;
			if (!query && file.endsWith('.svelte')) return '';
			if (!query && /\.(ts|js|mjs)$/.test(file)) return 'export {};';
			this.error(`${id} is in a mockup and must not reach a build`);
		}
	};
}
