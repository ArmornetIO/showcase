import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import { demoVariantPlugin } from './scripts/demoVariantPlugin.js';
import { internalMockupsPlugin } from './scripts/internalMockupsPlugin.js';

export default defineConfig({
	plugins: [
		internalMockupsPlugin(),
		demoVariantPlugin(),
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({
				fallback: 'index.html'
			}),
			// The only place each alias is declared. SvelteKit feeds these to Vite
			// AND writes them into the generated `.svelte-kit/tsconfig.json` alongside
			// its own mappings — so runtime resolution and type resolution cannot
			// drift, and `tsconfig.json` does not re-declare them.
			//
			// `showcase` exists because `examples/` sits OUTSIDE `src/` and imports the
			// library by its package name, exactly as `app-ui` does. That is the whole
			// point of an example: it is a consumer, so it must not be able to reach
			// into `src/lib` internals by relative path. In dev the name resolves to
			// source; a published consumer gets `dist` through package.json exports.
			//
			// `$lib` is ours since SvelteKit 3 stopped generating it; keeping it saves
			// rewriting every import to `#lib`.
			alias: {
				$lib: 'src/lib',
				showcase: 'src/lib/index.ts',
				$examples: 'examples'
			},
			paths: {
				// Vitest browser mode serves its harness from `/__vitest__/`. The base
				// rewrites those asset URLs to `/showcase/__vitest__/`, which 404s, so the
				// harness page never boots and every browser spec dies on a closed
				// connection. Builds and dev are unaffected — VITEST is only set by the
				// test runner.
				base: process.env.VITEST ? '' : '/showcase'
			}
		})
	],
	test: {
		projects: [
			{
				// ── Browser tests (*.svelte.spec.ts) ──────────────────────────────
				extends: './vite.config.ts',
				test: {
					name: 'browser',
					include: ['src/**/*.svelte.spec.ts', 'examples/**/*.svelte.spec.ts'],
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }]
					}
				}
			},
			{
				// ── Node tests (*.spec.ts, no DOM needed) ─────────────────────────
				extends: './vite.config.ts',
				test: {
					name: 'node',
					include: ['src/**/*.spec.ts', 'examples/**/*.spec.ts', 'scripts/**/*.spec.ts'],
					exclude: ['src/**/*.svelte.spec.ts', 'examples/**/*.svelte.spec.ts'],
					environment: 'node'
				}
			}
		]
	}
});
