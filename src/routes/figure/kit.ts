// What every README figure shares: the palette, the clock maths and the
// octagon the endpoints are cut from. A figure is a pure function of one time
// value, so these are all plain functions of numbers.
import { boundaryPoint, type ShapeSpec } from '$lib/mesh-studio/node-shapes.js';

export const ACCENT = '#5eead4';
export const DANGER = '#ff6b4a';
export const WARN = '#fbbf24';
export const TXT = '#8fb3ac';
export const DIM = '#23413c';

export const rgba = (hex: string, a: number) => {
	const n = parseInt(hex.slice(1), 16);
	return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a.toFixed(3)})`;
};
export const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** 0 → 1 across [a, b]. */
export const ramp = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const ease = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - (-2 * v + 2) ** 3 / 2);
/** Up across [a, a+r], held, down across [b-r, b]. */
export const pulse = (t: number, a: number, b: number, r = 0.18) =>
	Math.min(ramp(t, a, a + r), 1 - ramp(t, b - r, b));

export type Pt = { x: number; y: number };

/** The mesh's own octagon, so the chamfer a rail aims at and the chamfer that
 *  is drawn are the same points. */
const OCT: ShapeSpec = { kind: 'octagon', polyPhase: 22.5 };

export const octClip = (r: number) =>
	`polygon(${Array.from({ length: 8 }, (_, i) => {
		const { dx, dy } = boundaryPoint(OCT, 22.5 + i * 45, r);
		return `${(((dx + r) / (2 * r)) * 100).toFixed(2)}% ${(((dy + r) / (2 * r)) * 100).toFixed(2)}%`;
	}).join(', ')})`;

export const octPath = (c: Pt, r: number) =>
	Array.from({ length: 8 }, (_, i) => {
		const { dx, dy } = boundaryPoint(OCT, 22.5 + i * 45, r);
		return `${i ? 'L' : 'M'}${(c.x + dx).toFixed(1)} ${(c.y + dy).toFixed(1)}`;
	}).join(' ') + 'Z';

/** Where the line from `c` toward `to` leaves an octagon of radius `r`. */
export const face = (c: Pt, to: Pt, r: number): Pt => {
	const deg = (Math.atan2(to.y - c.y, to.x - c.x) * 180) / Math.PI;
	const { dx, dy } = boundaryPoint(OCT, deg, r);
	return { x: c.x + dx, y: c.y + dy };
};

export const along = (a: Pt, b: Pt, v: number): Pt => ({ x: a.x + (b.x - a.x) * v, y: a.y + (b.y - a.y) * v });

/** `b`, pulled back toward `a` by `by` px. */
export const short = (a: Pt, b: Pt, by: number): Pt => {
	const len = Math.hypot(b.x - a.x, b.y - a.y);
	return along(a, b, Math.max(0, (len - by) / len));
};

/** Half a pill's width: 16px mono is ~9.6px a character, plus its padding. */
export const half = (text: string) => (text.length * 9.6 + 76) / 2;

/** One row of a decision log, already formatted. */
export type LogRow = { key: string | number; cells: string[]; verdict: { text: string; color: 'success' | 'error' | 'warn' }; bad?: boolean };
