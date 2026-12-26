#!/usr/bin/env node
/**
 * gen-favicon.mjs
 *
 * Emits the tab icon for every app in this repo, from the one component that
 * decides what the logo IS.
 *
 * A favicon has to be a FILE — the browser fetches a URL for it, so
 * `<ArmornetLogo>` cannot serve one — and every app bundles its own assets, so
 * there is no single file three apps can share. That is three copies of the
 * mark on disk, and hand-cutting them is exactly the "three votes on the logo"
 * ArmornetLogo.svelte exists to prevent: the next silhouette tweak wins the one
 * a human remembers to re-export and the other two quietly become a different
 * product's icon.
 *
 * So the copies are DERIVED. The shield choice comes from `LOGO_SHAPE` and the
 * geometry from `CREST_MESH_GEOMETRY`, both read out of the components
 * themselves, and `--check` fails the build when a written file has drifted
 * from what they currently say.
 *
 * The module script of ArmornetCrestMesh.svelte is plain TypeScript with no
 * imports, so it is transpiled and executed rather than read as source — unlike
 * the Go generators, the values wanted here are computed (mitred inner walls, fitted
 * figure transforms), not literals sitting in the source.
 *
 * What this file DOES decide is the favicon's treatment, and it is deliberately
 * not the component's defaults. All three came out of looking at the thing at
 * 16, 20, 24, 32 and 48px on a dark and a light tab strip:
 *
 *   · `filled`, not `outline`. Drawn in line, the figure's three ringed
 *     satellites are a 0.5 stroke around a radius-1 counter — both far under a
 *     pixel at 16px — and the interior silts into one blob, which is the exact
 *     failure CRESTLINK_SPOKES' own comment describes. Filled, the shield is a
 *     solid the browser can always resolve and the figure is knocked THROUGH
 *     it, so what silts up is the hole and the mark keeps its silhouette. It
 *     also needs no ground: the tab strip shows through the counters, which is
 *     what the component's docs say the inverse is for.
 *   · glow off — a 0.7 blur under a 16px mark is a smear the width of the mark.
 *   · inner wall off — the component's own docs say to drop it below ~32px.
 *
 * Usage:  node scripts/gen-favicon.mjs [--check]
 */

import ts from 'typescript';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { emit, report, Lang } from '../../scripts/emit.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const showcase = resolve(__dirname, '..');
const repo = resolve(showcase, '..');

const check = process.argv.includes('--check');

// ── The mark's colour, baked ─────────────────────────────────────────────────
// A favicon is fetched as a standalone document: no stylesheet, so no
// `var(--accent)`. This is the dark theme's `--accent` from tokens.css, and it
// is one of the few places in this repo a token is duplicated as a literal for
// a reason other than first paint. One colour only — the mark is monochrome and
// the knockouts are transparent.
const ACCENT = '#5eead4';

// The mark's weight AT TAB SIZE, which is not the component's 0.5. This is an
// optical size, the same idea as a type family cutting a heavier face for small
// text: at 16px the counters between the figure and the shield wall close up,
// and opening them costs stroke. Wall and figure move together, so the "one
// weight for both" rule the component states still holds.
const WEIGHT = 0.8;

// ── Where each app keeps its own icon ────────────────────────────────────────
// Three apps, three bundlers — the console and showcase serve it
// from static/ (a URL, never an import: Vite inlines a small import as a data:
// URI, which search engines will not show), BREACH from public/. Adding an app
// means adding a line here.
const TARGETS = [
	'app-ui/static/favicon.svg',
	'showcase/static/favicon.svg',
	'showcase/examples/breach/public/favicon.svg'
];

/** Run a .svelte file's `<script module>` as a module and return its exports. */
async function moduleScript(file) {
	const src = readFileSync(file, 'utf8');
	const m = src.match(/<script[^>]*\bmodule\b[^>]*>([\s\S]*?)<\/script>/);
	if (!m) throw new Error(`no <script module> in ${file}`);
	const js = ts.transpileModule(m[1], {
		compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }
	}).outputText;
	const tmp = join(mkdtempSync(join(tmpdir(), 'gen-favicon-')), 'mod.mjs');
	writeFileSync(tmp, js);
	return import(pathToFileURL(tmp).href);
}

const mesh = await moduleScript(resolve(showcase, 'src/lib/icons/ArmornetCrestMesh.svelte'));
// ArmornetLogo's module script imports the mesh, which the transpiled copy
// cannot resolve — and the only thing wanted from it is the shape name, which
// is a literal. Read it rather than run it.
const logoSrc = readFileSync(resolve(showcase, 'src/lib/icons/ArmornetLogo.svelte'), 'utf8');
const shapeMatch = logoSrc.match(/LOGO_SHAPE:\s*CrestMeshShape\s*=\s*'([^']+)'/);
if (!shapeMatch) throw new Error('LOGO_SHAPE not found in ArmornetLogo.svelte');
const shape = shapeMatch[1];

const g = mesh.CREST_MESH_GEOMETRY[shape];
if (!g) throw new Error(`LOGO_SHAPE '${shape}' is not a shape in CREST_MESH_GEOMETRY`);

const outline = mesh.outlinePath(g);
const fit = mesh.fitTransform(g);
// Centred on the shield's own bbox, same as the component — a tab icon that
// rides low is the one place nobody can nudge it back.
const box = mesh.viewBoxFor(g);
const {
	CRESTLINK_SPOKES,
	CRESTLINK_NODES,
	CRESTLINK_HUB,
	CRESTLINK_NODE_R,
	CRESTLINK_HUB_R,
	placeFigure
} = mesh;

// Stroked with NO fill, so each satellite cuts a RING and leaves its own centre
// solid — the hollow dot the outline variant draws, read the other way round.
const nodes = CRESTLINK_NODES.map(
	([cx, cy]) => `\t\t\t\t<circle cx="${cx}" cy="${cy}" r="${CRESTLINK_NODE_R}" />`
).join('\n');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="64" height="64" role="img" aria-labelledby="t">
	<title id="t">Armornet</title>

	<!--
		GENERATED by showcase/scripts/gen-favicon.mjs. Do not edit — run
		\`npm run gen:favicon\` in showcase/ instead.

		The '${shape}' shield and the crestlink figure inside it come from
		ArmornetCrestMesh.svelte, which is where the logo is decided. This is the
		mark's inverse cut heavier, because it is read at 16px on whatever colour
		a browser paints its tab strip; the generator says why.
	-->

	<defs>
		<!-- White keeps, black cuts. -->
		<mask id="cut" maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32">
			<rect x="-4" y="-4" width="32" height="32" fill="#fff" />
			<g transform="${fit}" fill="none" stroke="#000" stroke-width="${WEIGHT}" stroke-linecap="round" stroke-linejoin="round">
				<path d="${CRESTLINK_SPOKES}" />
${nodes}
				<circle cx="${CRESTLINK_HUB[0]}" cy="${CRESTLINK_HUB[1]}" r="${CRESTLINK_HUB_R}" fill="#000" />
			</g>
		</mask>
	</defs>

	<path d="${outline}" fill="${ACCENT}" stroke="${ACCENT}" stroke-width="${WEIGHT}" stroke-linejoin="round" mask="url(#cut)" />
</svg>
`;

// ── /favicon.ico, drawn from the same geometry ───────────────────────────────
// Browsers and crawlers ask for /favicon.ico whether or not the page links an
// icon. Without the file that request met the console's sign-in gate and got
// the login page's HTML, which is how Google came to show a globe for
// armornet.io. Only the console needs it: it is the app at the site root.
//
// Rasterised here rather than by an SVG renderer because the mark is one
// shield and one figure, and the generator already holds both as numbers.
// Each pixel is 8×8 point samples of "inside the shield (fill or stroke) and
// outside every cut", which is the SVG above evaluated directly.
const ICO_TARGET = 'app-ui/static/favicon.ico';
const ICO_SIZES = [16, 32, 48];
const SUPERSAMPLE = 8;

/** The shield outline as a polygon, each cubic flattened to short chords. */
function shieldPolygon() {
	const pts = [g.start];
	let p0 = g.start;
	for (const s of g.segs) {
		if ('c1' in s) {
			const steps = 24;
			for (let i = 1; i <= steps; i++) {
				const t = i / steps;
				const u = 1 - t;
				const a = u * u * u,
					b = 3 * u * u * t,
					c = 3 * u * t * t,
					d = t * t * t;
				pts.push([
					a * p0[0] + b * s.c1[0] + c * s.c2[0] + d * s.to[0],
					a * p0[1] + b * s.c1[1] + c * s.c2[1] + d * s.to[1]
				]);
			}
		} else {
			pts.push(s.to);
		}
		p0 = s.to;
	}
	return pts;
}

function segDist(px, py, [ax, ay], [bx, by]) {
	const dx = bx - ax,
		dy = by - ay;
	const len2 = dx * dx + dy * dy;
	const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
	const ex = px - (ax + t * dx),
		ey = py - (ay + t * dy);
	return Math.sqrt(ex * ex + ey * ey);
}

function inPolygon(px, py, poly) {
	let inside = false;
	for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
		const [xi, yi] = poly[i],
			[xj, yj] = poly[j];
		if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
	}
	return inside;
}

const poly = shieldPolygon();
const fig = placeFigure(g);
// The figure's stroke sits inside the fit transform, so it scales with it.
const figHalf = (WEIGHT / 2) * (fig.nodeR / CRESTLINK_NODE_R);

/** Whether the SVG paints point (x, y), in viewBox units. */
function painted(x, y) {
	let shield = inPolygon(x, y, poly);
	for (let i = 0; !shield && i < poly.length - 1; i++) {
		shield = segDist(x, y, poly[i], poly[i + 1]) <= WEIGHT / 2;
	}
	if (!shield) return false;
	const dist = (c) => Math.sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2);
	if (dist(fig.hub) <= fig.hubR + figHalf) return false;
	for (const n of fig.nodes) {
		if (segDist(x, y, fig.hub, n) <= figHalf) return false;
		if (Math.abs(dist(n) - fig.nodeR) <= figHalf) return false;
	}
	return true;
}

/** Straight-alpha RGBA rows, each led by PNG's "no filter" byte. */
function raster(size) {
	const [vx, vy, vw, vh] = box.split(/\s+/).map(Number);
	const [r, gr, b] = [1, 3, 5].map((i) => parseInt(ACCENT.slice(i, i + 2), 16));
	const row = 1 + size * 4;
	const out = Buffer.alloc(row * size);
	for (let py = 0; py < size; py++) {
		for (let px = 0; px < size; px++) {
			let hits = 0;
			for (let sy = 0; sy < SUPERSAMPLE; sy++) {
				for (let sx = 0; sx < SUPERSAMPLE; sx++) {
					const x = vx + ((px + (sx + 0.5) / SUPERSAMPLE) / size) * vw;
					const y = vy + ((py + (sy + 0.5) / SUPERSAMPLE) / size) * vh;
					if (painted(x, y)) hits++;
				}
			}
			const o = py * row + 1 + px * 4;
			out[o] = r;
			out[o + 1] = gr;
			out[o + 2] = b;
			out[o + 3] = Math.round((hits * 255) / (SUPERSAMPLE * SUPERSAMPLE));
		}
	}
	return out;
}

function chunk(type, data) {
	const head = Buffer.alloc(8);
	head.writeUInt32BE(data.length, 0);
	head.write(type, 4, 'ascii');
	const crc = Buffer.alloc(4);
	crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
	return Buffer.concat([head, data, crc]);
}

function png(size) {
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(size, 0);
	ihdr.writeUInt32BE(size, 4);
	ihdr.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA, no interlace
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk('IHDR', ihdr),
		// Level 0 stores the bytes as they are: compressed output can differ
		// between zlib builds, and --check compares the file byte for byte.
		chunk('IDAT', deflateSync(raster(size), { level: 0 })),
		chunk('IEND', Buffer.alloc(0))
	]);
}

/** An ICO is a directory of images; every browser since 2007 takes PNG ones. */
function ico(sizes) {
	const images = sizes.map(png);
	const head = Buffer.alloc(6 + 16 * images.length);
	head.writeUInt16LE(1, 2); // type: icon
	head.writeUInt16LE(images.length, 4);
	let offset = head.length;
	images.forEach((img, i) => {
		const e = 6 + 16 * i;
		head[e] = sizes[i];
		head[e + 1] = sizes[i];
		head.writeUInt16LE(1, e + 4); // colour planes
		head.writeUInt16LE(32, e + 6); // bits per pixel
		head.writeUInt32LE(img.length, e + 8);
		head.writeUInt32LE(offset, e + 12);
		offset += img.length;
	});
	return Buffer.concat([head, ...images]);
}

// Three identical copies, one per app's asset convention. Lang.none: an SVG
// takes no comment banner here — the mark is the whole file, and a comment node
// before the root element is a thing some tooling strips and some does not.
//
// This script's check mode was the reference the shared contract was written
// from; adopting it aligns the reporting rather than correcting anything.
const res = emit(repo, { check, gen: 'gen-favicon' }, [
	...TARGETS.map((path) => ({ path, content: svg, lang: Lang.none })),
	{ path: ICO_TARGET, content: ico(ICO_SIZES) }
]);
report(res, 'gen-favicon', 'npm run gen:favicon');
if (!check) for (const t of [...TARGETS, ICO_TARGET]) console.log(`favicon → ${t}`);
