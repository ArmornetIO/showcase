// ── Tile tokens ──────────────────────────────────────────────────────────────
// What floats over each tile: a solid rounded square in its kind's colour,
// turning slowly, with the kind's icon in black on both faces: the same look
// as the tile key and the studio's tile colours. The token is a mesh drawn by
// Board3D; the icons are drawn once, in white, into one strip of cells, and
// each face takes a copy tinted black.
import { ICONS } from 'showcase';
import type { IconName } from 'showcase';
import type { SpaceKind } from './game.js';

/** The kinds with a token over every tile. A crossroads has its signpost, a
 *  checkpoint its plinth and label, so neither needs one. */
export const CHIP_KINDS: SpaceKind[] = ['release', 'scenario', 'vendor', 'threat', 'moment', 'event', 'versus', 'study'];

/** Pixels per cell: large enough to stay crisp close up. */
const CELL = 128;

/** The icon glyphs on a token's faces. */
export const ICON_INK = '#06090d';

/** One strip of icons as an SVG image, and where each sits in it (u0, v0, u1, v1). */
export function chipAtlas(icons: IconName[]) {
	const w = CELL * icons.length;
	const cells = icons.map((_, i) => [(i * CELL) / w, 0, ((i + 1) * CELL) / w, 1] as [number, number, number, number]);
	// A heavier stroke than the UI's: the glyph sits small on a token across the board.
	const glyph = (name: IconName, i: number) =>
		`<g transform="translate(${i * CELL + 12} 12) scale(4.33)" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</g>`;
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${CELL}" viewBox="0 0 ${w} ${CELL}">${icons.map(glyph).join('')}</svg>`;
	return { url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, cells };
}

/** A square at a point in the world, spanning `uRight` and `uUp`: a face of a token. */
export const CHIP_VERT = `#version 300 es
in vec2 aCorner;
uniform mat4 uVP; uniform vec3 uCenter; uniform vec3 uRight; uniform vec3 uUp;
uniform float uSize; uniform vec4 uCell; uniform vec3 uEye;
out vec2 vUV; out float vDist;
void main() {
	vec3 w = uCenter + (uRight * aCorner.x + uUp * aCorner.y) * uSize;
	vUV = vec2(mix(uCell.x, uCell.z, aCorner.x + 0.5), mix(uCell.w, uCell.y, aCorner.y + 0.5));
	vDist = distance(w, uEye);
	gl_Position = uVP * vec4(w, 1.0);
}`;

/** The icon, tinted; premultiplied, and faded with distance like the map's fog. */
export const CHIP_FRAG = `#version 300 es
precision mediump float;
in vec2 vUV; in float vDist;
uniform sampler2D uTex; uniform vec3 uColor; uniform float uFar;
out vec4 o;
void main() {
	vec4 t = texture(uTex, vUV);
	float fade = 1.0 - smoothstep(uFar * 0.4, uFar * 0.95, vDist);
	o = vec4(uColor * t.rgb, t.a) * fade;
}`;
