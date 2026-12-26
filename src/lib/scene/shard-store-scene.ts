// ── Shard store scene — the shard store's architecture, one step at a time ──
// docs/development/shard-store.md pins one beat per step (`beat: N`, captions
// off). Every part of the finished design is on the stage from the first beat:
// what a step has not built yet is drawn dormant and its links dotted, so the
// reader always sees where a piece will go, and each beat only wakes what that
// step adds. Positions are pinned; nothing moves between beats.
//
// Names are the design's own (shard_coordinator, shard_store, shardkv). The
// four persistence targets are kv_store agents, labelled by their backing; the
// doc says so. If the spec renames one, rename it here.

import type { Cue, Scene, SceneObject } from './types.js';
import type { DataType, EdgeStyle, MeshNodeType } from '../primitives/canvas/canvas.types.js';

const HUB = '__hub__';

type Beat = 1 | 2 | 3 | 4 | 5;

interface NodeDef {
	id: string;
	label: string;
	x: number;
	y: number;
	/** The beat that builds it. 1 = exists today. */
	beat: Beat;
	external?: boolean;
}

interface EdgeDef {
	id: string;
	from: string;
	to: string;
	label?: string;
	beat: Beat;
	/** How it looks once built: Line traffic pulses, storage writes flow. */
	live: EdgeStyle;
	data: DataType;
}

const NODES: NodeDef[] = [
	{ id: 'coord', label: 'shard_coordinator', x: 520, y: 230, beat: 1 },
	{ id: 'm1', label: 'shard_store', x: 800, y: 150, beat: 1 },
	{ id: 'm2', label: 'shard_store', x: 840, y: 230, beat: 1 },
	{ id: 'm3', label: 'shard_store', x: 800, y: 310, beat: 1 },
	{ id: 'ioc', label: 'consumer agent', x: 200, y: 230, beat: 2 },
	{ id: 't-volume', label: 'volume', x: 300, y: 420, beat: 3 },
	{ id: 's-disk', label: 'disk', x: 300, y: 560, beat: 3, external: true },
	{ id: 't-postgres', label: 'postgres', x: 450, y: 420, beat: 4 },
	{ id: 's-postgres', label: 'Postgres', x: 450, y: 560, beat: 4, external: true },
	{ id: 't-gcs', label: 'gcs', x: 600, y: 420, beat: 4 },
	{ id: 's-bucket', label: 'GCS bucket', x: 600, y: 560, beat: 4, external: true },
	{ id: 't-forward', label: 'forward', x: 750, y: 420, beat: 4 },
	{ id: 'sec-kv', label: 'secured kv_store', x: 880, y: 560, beat: 4 },
	{ id: 'sec-postgres', label: 'secured Postgres', x: 1040, y: 560, beat: 4, external: true },
	{ id: 'grafana', label: 'Grafana', x: 860, y: 40, beat: 5, external: true }
];

const EDGES: EdgeDef[] = [
	{ id: 'e-journal', from: 'coord', to: HUB, label: 'journal', beat: 1, live: 'pulse', data: 'config' },
	{ id: 'e-m1', from: 'coord', to: 'm1', beat: 1, live: 'energy', data: 'query' },
	{ id: 'e-m2', from: 'coord', to: 'm2', label: 'peer Line', beat: 1, live: 'energy', data: 'query' },
	{ id: 'e-m3', from: 'coord', to: 'm3', beat: 1, live: 'energy', data: 'query' },
	{ id: 'e-locate', from: 'ioc', to: HUB, label: 'locate', beat: 2, live: 'pulse', data: 'config' },
	{ id: 'e-kv', from: 'ioc', to: 'coord', label: 'shardkv', beat: 2, live: 'energy', data: 'query' },
	{ id: 'e-volume', from: 'coord', to: 't-volume', label: 'every write', beat: 3, live: 'energy', data: 'feed' },
	{ id: 'e-disk', from: 't-volume', to: 's-disk', beat: 3, live: 'energy', data: 'feed' },
	{ id: 'e-postgres', from: 'coord', to: 't-postgres', beat: 4, live: 'energy', data: 'feed' },
	{ id: 'e-pg-store', from: 't-postgres', to: 's-postgres', beat: 4, live: 'energy', data: 'feed' },
	{ id: 'e-gcs', from: 'coord', to: 't-gcs', beat: 4, live: 'energy', data: 'feed' },
	{ id: 'e-bucket', from: 't-gcs', to: 's-bucket', beat: 4, live: 'energy', data: 'feed' },
	{ id: 'e-forward', from: 'coord', to: 't-forward', beat: 4, live: 'energy', data: 'feed' },
	{ id: 'e-hop', from: 't-forward', to: 'sec-kv', label: 'forward', beat: 4, live: 'energy', data: 'feed' },
	{ id: 'e-sec-store', from: 'sec-kv', to: 'sec-postgres', beat: 4, live: 'energy', data: 'feed' },
	{ id: 'e-metrics', from: 'coord', to: 'grafana', label: 'metrics', beat: 5, live: 'pulse', data: 'lifecycle' }
];

const BEAT_AT: Record<Beat, number> = { 1: 0, 2: 4000, 3: 8000, 4: 12000, 5: 16000 };
const beatId = (b: Beat) => `b${b}`;

// Unbuilt parts stay faintly visible: enough to read the shape, not enough to
// be mistaken for something running.
const PLANNED_OPACITY = 0.25;

function node(n: NodeDef): SceneObject {
	const type: MeshNodeType = n.external ? 'external' : 'agent';
	const built = n.beat === 1;
	return {
		id: n.id,
		name: n.label,
		kind: 'mesh.node',
		place: { mode: 'pinned', x: n.x, y: n.y },
		tags: [n.external ? 'external' : 'agent'],
		node: {
			type,
			// External systems stay dormant: the mesh's way of saying "not ours".
			state: n.external || !built ? 'dormant' : 'healthy',
			label: n.label,
			r: n.external ? 20 : 26,
			flow: 0,
			opacity: built ? 1 : PLANNED_OPACITY
		}
	};
}

function edge(e: EdgeDef): SceneObject {
	const built = e.beat === 1;
	return {
		id: e.id,
		name: `${e.from} → ${e.to}`,
		kind: 'mesh.edge',
		place: { mode: 'solved' },
		tags: ['link'],
		edge: {
			from: e.from,
			to: e.to,
			dataType: e.data,
			style: built ? e.live : 'latent',
			sig: built ? 0.6 : 0.15,
			active: built,
			label: e.label
		}
	};
}

function wakeNode(n: NodeDef): Cue[] {
	if (n.beat === 1) return [];
	const anchor = { beatId: beatId(n.beat), offset: 0 };
	const cues: Cue[] = [
		{ id: `c-${n.id}-in`, target: n.id, channel: 'node.opacity', anchor, at: 0, dur: 600, from: PLANNED_OPACITY, to: 1, ease: 'out' }
	];
	if (!n.external) {
		cues.push({ id: `c-${n.id}-up`, target: n.id, channel: 'node.state', anchor, at: 0, dur: 300, to: 'healthy' });
	}
	return cues;
}

function wakeEdge(e: EdgeDef): Cue[] {
	if (e.beat === 1) return [];
	const anchor = { beatId: beatId(e.beat), offset: 400 };
	return [
		{ id: `c-${e.id}-active`, target: e.id, channel: 'edge.active', anchor, at: 0, dur: 200, to: 'true' },
		{ id: `c-${e.id}-style`, target: e.id, channel: 'edge.style', anchor, at: 0, dur: 400, to: e.live },
		{ id: `c-${e.id}-sig`, target: e.id, channel: 'edge.sig', anchor, at: 0, dur: 600, from: 0.15, to: 0.6, ease: 'out' }
	];
}

export const SHARD_STORE_SCENE: Scene = {
	id: 'shard-store',
	label: 'Shard store: today, shared, mirrored, more targets, deployed',
	runMs: 20000,
	layout: 'radial',
	hub: { x: 520, y: 40, r: 34 },

	// Captions are authoring labels; the doc embeds each beat with captions off.
	beats: [
		{ id: 'b1', at: BEAT_AT[1], caption: 'Today.', spin: false, camera: { kind: 'fit' } },
		{ id: 'b2', at: BEAT_AT[2], caption: 'A shared store.', spin: false, camera: { kind: 'fit' } },
		{ id: 'b3', at: BEAT_AT[3], caption: 'A persistent copy.', spin: false, camera: { kind: 'fit' } },
		{ id: 'b4', at: BEAT_AT[4], caption: 'More places for the copy.', spin: false, camera: { kind: 'fit' } },
		{ id: 'b5', at: BEAT_AT[5], caption: 'Running for real.', spin: false, camera: { kind: 'fit' } }
	],

	objects: [...NODES.map(node), ...EDGES.map(edge)],

	cues: [
		...NODES.flatMap(wakeNode),
		...EDGES.flatMap(wakeEdge),
		// The coordinator declares its cluster from config once it is deployed.
		{ id: 'c-journal-label', target: 'e-journal', channel: 'edge.label', anchor: { beatId: 'b5', offset: 400 }, at: 0, dur: 200, to: 'journal · put' }
	]
};
