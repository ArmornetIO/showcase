// ── Relay activity scene — the console, doing the four steps ────────────────
// docs/how-to/relay-activity/relay-activity.md pins one beat per step (`beat: N`,
// captions off), so each beat is a screen: the components the Relays and
// Exposure pages are built from, with sample data, and a burst on whatever the
// reader is told to click. No mesh — this is the product, not a diagram of it.
//
// Every component sits on one 440×380 stage, the pinned pane's own size, so the
// camera fits at about 1:1 and the console's type stays readable — a whole page
// shrunk into the pane is not. Each beat is a crop of the page, not the page,
// and the fit holds still from beat to beat because every crop shares the box.
// Labels are the pages' own (Relay Status, Top Blocked, Open/Acked/Resolved,
// Block/Warn/Allow) so the stage says what the step on the left just said.
//
// The blocked package is flatmap-stream@0.1.1, the payload of the 2018
// event-stream compromise. Counts and scores are illustrative.

import type { Scene, SceneObject } from './types.js';

const W = 440;
const X = 220;

// Rendered heights, measured off the pane, so the camera frames what is there.
// A DataTable's depends on its rows, so those set their own.
const H: Record<string, number> = { LayoutHeader: 20, Chip: 26, StatStrip: 84, SegmentGroup: 36, Select: 40, Button: 40 };

function ui(
	id: string,
	componentId: string,
	x: number,
	y: number,
	w: number,
	props: Record<string, unknown>,
	opacity = 0,
	h = H[componentId],
): SceneObject {
	return {
		id,
		name: id,
		kind: 'component',
		place: { mode: 'fixed', x, y },
		tags: ['stage'],
		component: { componentId, props, w, h, opacity },
	};
}

const json = (v: unknown) => JSON.stringify(v);

export const RELAY_ACTIVITY_SCENE: Scene = {
	id: 'relay-activity',
	label: 'Relay activity: check, open, triage, rule',
	runMs: 20000,
	layout: 'radial',
	hub: { x: X, y: 190, r: 0 },

	// Captions are authoring labels; the doc embeds each beat with captions off.
	beats: [
		{ id: 'b1', at: 0, caption: 'Check coverage.', spin: false, camera: { kind: 'fit' } },
		{ id: 'b2', at: 5000, caption: 'Open a block.', spin: false, camera: { kind: 'fit' } },
		{ id: 'b3', at: 10000, caption: 'Triage it.', spin: false, camera: { kind: 'fit' } },
		{ id: 'b4', at: 15000, caption: 'Add a rule.', spin: false, camera: { kind: 'fit' } },
	],

	objects: [
		// ── Relays ──────────────────────────────────────────────────────────
		ui('relays-header', 'LayoutHeader', X, 0, W, { eyebrow: '// endpoints · relays' }, 1),
		ui('eco-npm', 'Chip', 35, 50, 70, { __children: 'npm', look: 'filled', color: 'success', pulse: true }, 1),
		ui('eco-pip', 'Chip', 115, 50, 70, { __children: 'pip', look: 'filled', color: 'success', pulse: true }, 1),
		ui('eco-go', 'Chip', 195, 50, 70, { __children: 'go', look: 'filled', color: 'success', pulse: true }, 1),
		ui('eco-docker', 'Chip', 320, 50, 150, { __children: 'docker · inactive', look: 'ghost', color: 'default' }, 1),
		ui(
			'stats',
			'StatStrip',
			X,
			120,
			W,
			{
				items: json([
					{ value: '1,284', label: 'Requests' },
					{ value: '7', label: 'Blocked', color: 'danger' },
					{ value: '1', label: 'Warned', color: 'warn' },
					{ value: '2m', label: 'Threat feed', color: 'good' },
				]),
			},
			1,
		),
		ui(
			'relay-status',
			'DataTable',
			X,
			280,
			W,
			{
				variant: 'table',
				columns: json([
					{ key: 'relay', header: 'Relay Status' },
					{ key: 'state', header: 'State' },
					{ key: 'day', header: 'Last 24h' },
				]),
				tableRows: json([
					{ relay: 'npm', state: 'active', day: '7 blocked · 1 warned' },
					{ relay: 'pip', state: 'active', day: 'clean' },
					{ relay: 'go', state: 'active', day: 'clean' },
					{ relay: 'docker', state: 'inactive', day: '—' },
				]),
			},
			1,
			222,
		),

		// ── Top Blocked → detail ────────────────────────────────────────────
		ui(
			'top-blocked',
			'DataTable',
			X,
			110,
			W,
			{
				variant: 'table',
				columns: json([
					{ key: 'pkg', header: 'Top Blocked' },
					{ key: 'threat', header: 'Threat' },
					{ key: 'n', header: 'Blocks' },
				]),
				tableRows: json([
					{ pkg: 'flatmap-stream@0.1.1', threat: 'malware', n: '5' },
					{ pkg: 'ua-parser-js@0.7.29', threat: 'malware', n: '1' },
					{ pkg: 'colors@1.4.1', threat: 'sabotage', n: '1' },
				]),
			},
			0,
			177,
		),
		ui('detail-chip', 'Chip', 70, 225, 140, { __children: 'MALWARE · 98', look: 'filled', color: 'critical' }),
		ui(
			'detail',
			'DataTable',
			X,
			300,
			W,
			{
				variant: 'kv',
				rows: 'Package: flatmap-stream@0.1.1\nAffected agents: your-laptop, ci-runner\nRecommendation: Pin event-stream below 3.3.6',
			},
			0,
			79,
		),

		// ── Exposure ────────────────────────────────────────────────────────
		ui('exposure-header', 'LayoutHeader', X, 0, W, { eyebrow: '// risk management · exposure' }),
		ui('surface', 'SegmentGroup', 100, 55, 200, {
			options: json([
				{ value: 'package', label: 'Package' },
				{ value: 'dns', label: 'DNS' },
			]),
			value: 'package',
		}),
		ui(
			'queue',
			'DataTable',
			X,
			170,
			W,
			{
				variant: 'table',
				columns: json([
					{ key: 'item', header: 'Interception' },
					{ key: 'agents', header: 'Agents' },
				]),
				tableRows: json([
					{ item: 'flatmap-stream@0.1.1', agents: '2' },
					{ item: 'ua-parser-js@0.7.29', agents: '1' },
				]),
			},
			0,
			128,
		),
		ui('triage', 'SegmentGroup', X, 310, 320, {
			options: json([
				{ value: 'open', label: 'Open' },
				{ value: 'ack', label: 'Acked' },
				{ value: 'resolved', label: 'Resolved' },
			]),
			value: 'open',
		}),

		// ── New rule ────────────────────────────────────────────────────────
		ui('rule-header', 'LayoutHeader', X, 0, W, { eyebrow: '// endpoints · relays · add rule' }),
		ui('rule-target', 'SegmentGroup', X, 60, 320, {
			options: json([
				{ value: 'package', label: 'Package' },
				{ value: 'publisher', label: 'Publisher' },
				{ value: 'license', label: 'License' },
			]),
			value: 'package',
		}),
		ui('rule-value', 'Chip', X, 120, 120, { __children: 'GPL-3.0', look: 'ghost', color: 'error' }),
		ui('rule-scope', 'Select', X, 180, 320, {
			placeholder: 'Global (all registries)',
			options: json([{ value: 'global', label: 'Global (all registries)' }]),
		}),
		ui('rule-action', 'SegmentGroup', X, 240, 320, {
			options: json([
				{ value: 'block', label: 'Block' },
				{ value: 'warn', label: 'Warn' },
				{ value: 'allow', label: 'Allow' },
			]),
			value: 'warn',
		}),
		ui('rule-add', 'Button', 310, 310, 140, { __children: 'Add rule', variant: 'primary', size: 'md' }),
		ui('rule-done', 'Chip', X, 370, 140, { __children: 'Rule added', look: 'filled', color: 'success' }),
	],

	cues: [
		// ── Beat 1 — read the pills, the strip, the per-relay table.
		{ id: 'c1-stats', target: 'stats', burst: 'flourish.aurora', anchor: { beatId: 'b1', offset: 800 }, at: 0, dur: 1200 },
		{ id: 'c1-table', target: 'relay-status', burst: 'flourish.aurora', anchor: { beatId: 'b1', offset: 2600 }, at: 0, dur: 1200 },

		// ── Beat 2 — the Relays screen gives way to Top Blocked; a row is opened.
		...['eco-npm', 'eco-pip', 'eco-go', 'eco-docker', 'stats', 'relay-status'].map((t) => fade(t, 'b2', 0, 1, 0)),
		fade('top-blocked', 'b2', 300, 0, 1),
		{ id: 'c2-open', target: 'top-blocked', burst: 'flourish.aurora', anchor: { beatId: 'b2', offset: 1500 }, at: 0, dur: 1000 },
		fade('detail-chip', 'b2', 2300, 0, 1),
		fade('detail', 'b2', 2400, 0, 1),

		// ── Beat 3 — Exposure: filter, then move the item along.
		...['relays-header', 'top-blocked', 'detail-chip', 'detail'].map((t) => fade(t, 'b3', 0, 1, 0)),
		...['exposure-header', 'surface', 'queue', 'triage'].map((t) => fade(t, 'b3', 300, 0, 1)),
		{ id: 'c3-ack', target: 'triage', channel: 'props.SegmentGroup.value', anchor: { beatId: 'b3', offset: 1600 }, at: 0, dur: 100, to: 'ack' },
		{ id: 'c3-resolve', target: 'triage', channel: 'props.SegmentGroup.value', anchor: { beatId: 'b3', offset: 3000 }, at: 0, dur: 100, to: 'resolved' },
		{ id: 'c3-done', target: 'triage', burst: 'flourish.sparkle', anchor: { beatId: 'b3', offset: 3100 }, at: 0, dur: 900 },

		// ── Beat 4 — the add-rule form, filled in and submitted.
		...['exposure-header', 'surface', 'queue', 'triage'].map((t) => fade(t, 'b4', 0, 1, 0)),
		...['rule-header', 'rule-target', 'rule-scope', 'rule-action', 'rule-add'].map((t) => fade(t, 'b4', 300, 0, 1)),
		{ id: 'c4-license', target: 'rule-target', channel: 'props.SegmentGroup.value', anchor: { beatId: 'b4', offset: 1000 }, at: 0, dur: 100, to: 'license' },
		fade('rule-value', 'b4', 1300, 0, 1),
		{ id: 'c4-block', target: 'rule-action', channel: 'props.SegmentGroup.value', anchor: { beatId: 'b4', offset: 2000 }, at: 0, dur: 100, to: 'block' },
		{ id: 'c4-add', target: 'rule-add', burst: 'flourish.aurora', anchor: { beatId: 'b4', offset: 2900 }, at: 0, dur: 1000 },
		fade('rule-done', 'b4', 3600, 0, 1),
		{ id: 'c4-done', target: 'rule-done', burst: 'flourish.sparkle', anchor: { beatId: 'b4', offset: 3700 }, at: 0, dur: 900 },
	],
};

function fade(target: string, beatId: string, offset: number, from: number, to: number) {
	return {
		id: `fade-${target}-${beatId}`,
		target,
		channel: 'component.opacity',
		anchor: { beatId, offset },
		at: 0,
		dur: 400,
		from,
		to,
		ease: 'out' as const,
	};
}
