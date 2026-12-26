import fs from 'node:fs';
import path from 'node:path';
import type { Plugin, ViteDevServer } from 'vite';
import { parseTours, type PageTour } from '../src/lib/tour/tour.js';

/**
 * Dev cog tours kept as files, one per tour, in `<root>/tours/<slug>.json`, so
 * they are committed with the work they walk through and a teammate pulling
 * the branch can play them. The browser asks over the dev server's HMR socket;
 * the host registers a TourStore that speaks it (showcase/devcog `registerTourStore`).
 *
 *   tours:list    server → client, every tour
 *   tours:save    { tour }   write it, replacing the tour of the same name
 *   tours:remove  { name }
 *
 * Serve-only: a build never runs it, and nothing imports from tours/.
 */
export function toursPlugin(opts: { dir?: string } = {}): Plugin {
	let dir = '';
	let server: ViteDevServer | undefined;

	const files = () =>
		fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')) : [];

	const read = (): { file: string; tour: PageTour }[] =>
		files().flatMap((file) => {
			const [tour] = parseTours(`[${safeRead(path.join(dir, file))}]`);
			return tour ? [{ file, tour }] : [];
		});

	const broadcast = () =>
		server?.ws.send({
			type: 'custom',
			event: 'tours:list',
			data: { tours: read().map((t) => t.tour) }
		});

	return {
		name: 'devcog-tours',
		apply: 'serve',

		configResolved(config) {
			dir = path.resolve(config.root, opts.dir ?? 'tours');
		},

		// The app also builds these files in (its tour triggers). Left to Vite, a
		// tour edited from the dev cog hot-reloads the root layout, which remounts
		// the dev cog and ends the tour being edited. tours:list already carries
		// the change; the bundled copy catches up on the next reload.
		hotUpdate({ file }) {
			if (path.dirname(file) === dir) return [];
		},

		configureServer(s) {
			server = s;
			s.watcher.add(dir);
			s.watcher.on('all', (_event, file) => {
				if (path.dirname(file) === dir) broadcast();
			});

			s.ws.on('tours:list', () => broadcast());

			s.ws.on('tours:save', (data: { tour?: unknown }) => {
				const [tour] = parseTours(JSON.stringify([data?.tour]));
				if (!tour) return;
				const slug = slugOf(tour.name);
				if (!slug) return;
				// One file per name: a renamed slug collision must not keep the old tour too.
				for (const t of read()) if (t.tour.name === tour.name) fs.rmSync(path.join(dir, t.file));
				fs.mkdirSync(dir, { recursive: true });
				fs.writeFileSync(path.join(dir, `${slug}.json`), JSON.stringify(tour, null, '\t') + '\n');
				broadcast();
			});

			s.ws.on('tours:remove', (data: { name?: unknown }) => {
				for (const t of read()) if (t.tour.name === data?.name) fs.rmSync(path.join(dir, t.file));
				broadcast();
			});
		}
	};
}

/** `Vendors redesign` → `vendors-redesign`: a file name that cannot leave the directory. */
export function slugOf(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 80);
}

function safeRead(file: string): string {
	try {
		return fs.readFileSync(file, 'utf8');
	} catch {
		return '';
	}
}
