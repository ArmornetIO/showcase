// ── Doc diagrams: a few lines of text, drawn as the mesh ──────────────────────
// A ```d2 fence in a doc is not handed to the d2 tool. It is parsed here into a
// one-frame Scene of mesh nodes and edges, and ScenePlayer draws it with the same
// primitives and layout solver as the console's mesh. A hand-authored scene
// (showcase/src/lib/scene/*-scene.ts) is for walkthroughs that move; this is for
// a picture of how parts connect.
//
// The syntax is a strict subset of d2, so existing fences keep working:
//
//   direction: right                      accepted; the mesh solver decides placement
//   id: Label                             a node (quote a label with "…"; \n becomes " · ")
//   id: Label { type: agent }             block keys: label, type, shape
//   id: Label {
//     type: relay
//   }
//   a -> b: label                         also <-, <-> and --; the label is optional
//   a -> b: label { style.stroke-dash: 4 }  block keys: label, data, style.stroke-dash
//
// type is server | agent | cloud-agent | relay | library | external (default agent);
// `shape: cloud` means external. The first server is the hub at the centre.
// Containers, classes, icons and anything else d2 has are refused with the line
// number, so a typo fails where an author can see it instead of drawing wrong.

import type { Scene, SceneObject, NodePayload } from '../scene/types.js';
import type { DataType, MeshNodeType, NodeState } from '../primitives/canvas/canvas.types.js';

export class DiagramError extends Error {
	readonly line: number;
	constructor(line: number, message: string) {
		super(`line ${line}: ${message}`);
		this.line = line;
	}
}

const HUB_ID = '__hub__';

// The README scenes' proportions (sample-scene.ts): a node wide enough that a
// two-word name sits on one line, and a hub a size up. Smaller discs packed in
// close, then zoomed to fill the box, read as a few big wrapped words on rings.
const HUB_R = 52;
// Long enough that a link and its label read between the hub and a node.
const HUB_MARGIN = 96;
const NODE_TYPES: Record<string, { type: MeshNodeType; state: NodeState; r: number }> = {
	server: { type: 'server', state: 'healthy', r: HUB_R },
	agent: { type: 'agent', state: 'healthy', r: 34 },
	'cloud-agent': { type: 'agent', state: 'healthy', r: 34 },
	relay: { type: 'relay', state: 'healthy', r: 30 },
	library: { type: 'library', state: 'healthy', r: 30 },
	// Not ours: plain and powered down, so the eye reads it as outside the mesh.
	external: { type: 'external', state: 'dormant', r: 28 }
};

const DATA_TYPES: DataType[] = ['query', 'config', 'feed', 'verdict', 'lifecycle', 'intercept'];

interface NodeDecl {
	id: string;
	label: string;
	kind: string;
	line: number;
}

interface EdgeDecl {
	from: string;
	to: string;
	label?: string;
	dashed: boolean;
	data: DataType;
}

const ID = /^[A-Za-z0-9_-]+$/;
const ARROWS = ['<->', '->', '<-', '--'];

/** Text → Scene. Throws DiagramError on anything outside the subset. */
export function diagramScene(source: string): Scene {
	const nodes = new Map<string, NodeDecl>();
	const edges: EdgeDecl[] = [];
	const lines = source.split('\n');

	for (let i = 0; i < lines.length; i++) {
		const n = i + 1;
		let text = lines[i].trim();
		if (text === '' || text.startsWith('#')) continue;

		// Gather a block: inline `{ … }` on this line, or lines up to a lone `}`.
		let block: [number, string][] = [];
		const open = indexOutsideQuotes(text, '{');
		if (open >= 0) {
			const rest = text.slice(open + 1).trim();
			text = text.slice(0, open).trim();
			if (rest.endsWith('}')) {
				block = splitInline(rest.slice(0, -1)).map((s) => [n, s]);
			} else if (rest !== '') {
				throw new DiagramError(n, 'put a block on one line, or open it with `{` alone at the end');
			} else {
				for (i++; i < lines.length; i++) {
					const inner = lines[i].trim();
					if (inner === '}') break;
					if (inner === '' || inner.startsWith('#')) continue;
					if (indexOutsideQuotes(inner, '{') >= 0) {
						throw new DiagramError(i + 1, 'containers are not supported: declare nodes at the top level');
					}
					block.push([i + 1, inner]);
				}
				if (i >= lines.length) throw new DiagramError(n, 'block opened with `{` is never closed');
			}
		}

		const arrow = findArrow(text);
		if (arrow) {
			edges.push(parseEdge(n, text, arrow, block));
			continue;
		}

		const [head, label] = splitKey(text);
		if (head === 'direction') {
			if (block.length) throw new DiagramError(n, '`direction` takes no block');
			continue;
		}
		if (!ID.test(head)) throw new DiagramError(n, `"${head}" is not a node id (letters, digits, - and _)`);
		const decl: NodeDecl = nodes.get(head) ?? { id: head, label: head, kind: 'agent', line: n };
		if (label !== undefined) decl.label = unquote(n, label);
		for (const [bn, entry] of block) {
			const [k, v] = splitKey(entry);
			if (v === undefined) throw new DiagramError(bn, `"${entry}" needs a value`);
			const val = unquote(bn, v);
			if (k === 'label') decl.label = val;
			else if (k === 'type') {
				if (!NODE_TYPES[val]) throw new DiagramError(bn, `type "${val}" is not one of ${Object.keys(NODE_TYPES).join(', ')}`);
				decl.kind = val;
			} else if (k === 'shape') {
				if (val !== 'cloud') throw new DiagramError(bn, 'the only shape is `cloud`, meaning an external service');
				decl.kind = 'external';
			} else throw new DiagramError(bn, `"${k}" is not a node key (label, type, shape)`);
		}
		nodes.set(head, decl);
	}

	// d2 creates a node an edge names; so do we, so an author can sketch with edges alone.
	for (const e of edges) {
		for (const id of [e.from, e.to]) {
			if (!nodes.has(id)) nodes.set(id, { id, label: id, kind: 'agent', line: 0 });
		}
	}

	const hub = [...nodes.values()].find((d) => d.kind === 'server');
	const ref = (id: string) => (hub && id === hub.id ? HUB_ID : id);

	const objects: SceneObject[] = [];
	for (const d of nodes.values()) {
		if (d === hub) continue;
		const t = NODE_TYPES[d.kind];
		const node: NodePayload = { type: t.type, state: t.state, label: d.label, r: t.r, flow: 0.6, opacity: 1 };
		objects.push({ id: d.id, name: d.label, kind: 'mesh.node', place: { mode: 'solved' }, node });
	}
	edges.forEach((e, k) => {
		objects.push({
			id: `e${k + 1}`,
			name: `${e.from} → ${e.to}`,
			kind: 'mesh.edge',
			place: { mode: 'solved' },
			edge: {
				from: ref(e.from),
				to: ref(e.to),
				dataType: e.data,
				style: e.dashed ? 'dashed' : 'energy',
				sig: 0.6,
				active: true,
				label: e.label
			}
		});
	});

	return {
		id: 'diagram',
		label: hub?.label ?? 'diagram',
		runMs: 1000,
		layout: 'radial',
		hub: { x: 0, y: 0, r: HUB_R, label: hub?.label, hidden: !hub, margin: HUB_MARGIN },
		beats: [{ id: 'b1', at: 0, caption: '', spin: false, camera: { kind: 'fit' } }],
		objects,
		cues: []
	};
}

function parseEdge(
	n: number,
	text: string,
	arrow: { at: number; token: string },
	block: [number, string][]
): EdgeDecl {
	const left = text.slice(0, arrow.at).trim();
	const [right, label] = splitKey(text.slice(arrow.at + arrow.token.length).trim());
	for (const id of [left, right]) {
		if (!ID.test(id)) throw new DiagramError(n, `"${id}" is not a node id (letters, digits, - and _)`);
	}
	const reversed = arrow.token === '<-';
	const e: EdgeDecl = {
		from: reversed ? right : left,
		to: reversed ? left : right,
		label: label !== undefined ? unquote(n, label) : undefined,
		dashed: false,
		data: 'config'
	};
	for (const [bn, entry] of block) {
		const [k, v] = splitKey(entry);
		if (v === undefined) throw new DiagramError(bn, `"${entry}" needs a value`);
		const val = unquote(bn, v);
		if (k === 'label') e.label = val;
		else if (k === 'style.stroke-dash') e.dashed = Number(val) > 0;
		else if (k === 'data') {
			if (!DATA_TYPES.includes(val as DataType)) throw new DiagramError(bn, `data "${val}" is not one of ${DATA_TYPES.join(', ')}`);
			e.data = val as DataType;
		} else throw new DiagramError(bn, `"${k}" is not an edge key (label, data, style.stroke-dash)`);
	}
	return e;
}

/** The first arrow outside quotes, longest token first so `<->` is not read as `->`. */
function findArrow(text: string): { at: number; token: string } | null {
	let quoted = false;
	for (let i = 0; i < text.length; i++) {
		if (text[i] === '"' && text[i - 1] !== '\\') quoted = !quoted;
		if (quoted) continue;
		for (const token of ARROWS) {
			if (text.startsWith(token, i)) return { at: i, token };
		}
		// A `:` before any arrow starts a node's label, which may itself contain arrows.
		if (text[i] === ':') return null;
	}
	return null;
}

/** "key: value" → [key, value]; a bare key gives [key, undefined]. */
function splitKey(text: string): [string, string | undefined] {
	const at = indexOutsideQuotes(text, ':');
	if (at < 0) return [text.trim(), undefined];
	return [text.slice(0, at).trim(), text.slice(at + 1).trim()];
}

function splitInline(text: string): string[] {
	const out: string[] = [];
	let quoted = false;
	let start = 0;
	for (let i = 0; i <= text.length; i++) {
		if (text[i] === '"' && text[i - 1] !== '\\') quoted = !quoted;
		if (i === text.length || (!quoted && text[i] === ';')) {
			const part = text.slice(start, i).trim();
			if (part) out.push(part);
			start = i + 1;
		}
	}
	return out;
}

function indexOutsideQuotes(text: string, ch: string): number {
	let quoted = false;
	for (let i = 0; i < text.length; i++) {
		if (text[i] === '"' && text[i - 1] !== '\\') quoted = !quoted;
		else if (!quoted && text[i] === ch) return i;
	}
	return -1;
}

function unquote(n: number, raw: string): string {
	let v = raw.trim();
	if (v.startsWith('"')) {
		if (!v.endsWith('"') || v.length < 2) throw new DiagramError(n, 'unterminated quote');
		v = v.slice(1, -1).replace(/\\"/g, '"');
	}
	return v.replace(/\\n/g, ' · ').trim();
}
