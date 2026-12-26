// ── Mesh node taxonomy ────────────────────────────────────────────────────

// What an object on the mesh IS, and nothing finer: which mode an agent runs
// is its mode key and piece, never its type. `external` is anything outside
// Armornet (a person, an IdP, a registry, an attacker) and draws plain: no
// ports and no type label, because it has neither.
export type MeshNodeType = 'server' | 'agent' | 'relay' | 'library' | 'external';

/**
 * `offline` and `dormant` look alike and mean opposite things, which is why both
 * exist. `offline` is something that SHOULD be running and is not — an alarm, and
 * drawn red. `dormant` is something nobody has switched on yet — a capability not
 * set up, an empty library — and is drawn as the same hologram powered down: dim,
 * cooler, and never alarmed. Folding the two together is what painted every
 * unconfigured mode on the overview in the colour reserved for a breach blind
 * spot.
 */
export type NodeState = 'healthy' | 'degraded' | 'offline' | 'dormant';

/** Drawn powered down — dim, still, no traffic — whether that is a failure or
 *  simply not set up. Colour is the one thing the two states do NOT share. */
export function isUnpowered(state: NodeState): boolean {
	return state === 'offline' || state === 'dormant';
}

export type DataType = 'query' | 'config' | 'feed' | 'verdict' | 'lifecycle' | 'intercept';

export type EdgeStyle =
	| 'energy'
	| 'pulse'
	| 'dashed'
	| 'degraded'
	| 'blocked'
	| 'latent'
	| 'scanning'
	| 'encrypted';

// Dash patterns for a line's transmission status. Colours are not fixed here —
// MeshStudio drives them from live tuning.
// The rhythm carries the meaning: a long mark with a short gap reads as moving
// (energy, degraded); a short mark with a long gap reads as intermittent or
// severed (blocked, latent). `encrypted` is deliberately absent — a secure link
// is solid, and the padlock at its midpoint is what marks it.
export const EDGE_STYLE_DASH: Partial<Record<EdgeStyle, string>> = {
	energy: '7 7',
	dashed: '8 6',
	degraded: '9 7',
	blocked: '2 8',
	latent: '1 8',
};
/** Dash pattern for a health/edge state (degraded / offline). */
export const EDGE_STATE_DASH: Record<'degraded' | 'offline', string> = {
	degraded: '9 7',
	offline: '2 8',
};

// ── Port ─────────────────────────────────────────────────────────────────

export interface Port {
	id: string;
	/** Degrees. 0=right · 90=bottom · 180=left · 270=top. */
	angle: number;
	role: 'in' | 'out' | 'inout';
	dataType: DataType;
}

// ── Mesh node base palette ────────────────────────────────────────────────

export const MESH_NODE_COLOR: Record<MeshNodeType, string> = {
	'server':   '#5FEAD5',
	'agent':    '#C4A8FF',
	'relay':    '#38BDF8',
	'library':  '#6EE7B7',
	'external': '#94A3B8',
};

export const MESH_NODE_FILL: Record<MeshNodeType, string> = {
	'server':   'rgba(95,234,213,0.14)',
	'agent':    'rgba(196,168,255,0.14)',
	'relay':    'rgba(56,189,248,0.14)',
	'library':  'rgba(110,231,183,0.14)',
	'external': 'rgba(148,163,184,0.10)',
};

export const MESH_NODE_LABEL: Record<MeshNodeType, string> = {
	'server':   'SERVER',
	'agent':    'AGENT',
	'relay':    'RELAY',
	'library':  'LIBRARY',
	'external': '',
};

// ── Data-type color palette ───────────────────────────────────────────────

export const DATA_TYPE_COLOR: Record<DataType, string> = {
	query:     '#22D3EE',
	config:    '#A78BFA',
	feed:      '#FB923C',
	verdict:   '#4ADE80',
	lifecycle: '#60A5FA',
	intercept: '#FBBF24',
};

export const DATA_TYPE_GLOW: Record<DataType, string> = {
	query:     'rgba(34,211,238,0.65)',
	config:    'rgba(167,139,250,0.65)',
	feed:      'rgba(251,146,60,0.65)',
	verdict:   'rgba(74,222,128,0.65)',
	lifecycle: 'rgba(96,165,250,0.65)',
	intercept: 'rgba(251,191,36,0.65)',
};
