// ── model-studio/models — what the studio can put on its stage ───────────────
// One entry per physical object. Adding a model is adding an entry here; the
// studio draws whatever `build` returns. `blank` is the starting point for a
// new one: an empty stage with the grid, to be filled in as it is worked out.

import type { Model } from './model-geometry.js';
import { CARTRIDGE_FIT, FOUNDER_MAINTAINER, FOUNDERS, HEAD_COUPLER, PRINT_DROP } from './print-drop.js';

const BLANK: Model = {
	id: 'blank',
	name: 'New canvas',
	blurb: 'Empty stage — parts are added in models.ts',
	zoom: 4,
	pivot: 0,
	build: () => [],
	stats: []
};

// Models of one person's own things live in private/, which never leaves this
// repo's private side; each file there exports its `models`. A glob, not an
// import, so the published tree builds without the folder.
const PRIVATE = Object.values(import.meta.glob<{ models: Model[] }>(['./private/*.ts', '!./private/*.spec.ts'], { eager: true })).flatMap((m) => m.models ?? []);

export const MODELS: Model[] = [BLANK, PRINT_DROP, FOUNDERS, FOUNDER_MAINTAINER, CARTRIDGE_FIT, HEAD_COUPLER, ...PRIVATE];
