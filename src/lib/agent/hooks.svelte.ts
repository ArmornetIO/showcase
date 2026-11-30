// ── Page hooks ────────────────────────────────────────────────────
// What an agent may read from, or do to, a component mounted on this page.
//
// A component declares its hooks once, on its builder registry entry
// (`ComponentMeta.hooks`), and the generator collects every declaration into
// generated/hook-catalog.json. A mounted instance registers here and leaves on
// unmount. The library knows nothing about agents or transport: app-ui reads
// `liveHooks()` and owns everything that travels.

import { untrack } from 'svelte';

/** The whole move vocabulary. A hook takes a subset; nothing else exists. */
export type MoveKind = 'point' | 'navigate' | 'filter' | 'select' | 'fill' | 'click' | 'tour' | 'read';

export interface ParamSpec {
	type: 'string' | 'number' | 'boolean' | 'enum';
	/** `'from-props'`: check against the live instance's own options (a Select's). */
	options?: 'from-props' | string[];
	max?: number;
}

/** A hook as a component declares it. */
export interface HookDecl {
	/** Unique across the catalog; the live id is `<name>:<instanceKey>`. */
	name: string;
	kind: 'read' | 'move';
	/** One line, written for the agent. */
	description: string;
	moves?: MoveKind[];
	params?: Record<string, ParamSpec>;
	/** 0–3. Changes below the listener's threshold never reach the agent. */
	significance?: 0 | 1 | 2 | 3;
	/** The element can be pointed at or be a tour step. */
	anchor?: boolean;
	/** A store hook's schema type, e.g. `Risk[]`; redaction is keyed by it. */
	type?: string;
}

export interface Move {
	hook?: string;
	move: MoveKind;
	params?: Record<string, unknown>;
}

export type MoveResult = { ok: true } | { error: string };

/** One mounted instance. */
export interface LiveHook {
	id: string;
	decl: HookDecl;
	summary(): string;
	read(): unknown;
	apply?(move: Move): Promise<MoveResult>;
	element?(): HTMLElement | null;
	/** Set by a control whose action saves (a Save, a field with `saves`). Unset on
	 *  a control that saves means `sensitive`: the agent can never trigger it. */
	guard?: 'versioned' | 'sensitive';
	/** A Button that only opens a drawer, dialog or menu, or follows a link. */
	opens?: boolean;
}

// Raw, not deep: a deep `$state` stores a proxy of each hook, so the release's
// identity check never matched and every unmount or effect re-run left its hook
// behind (1,005 `select:filter-N` on Vendors). The list is only ever replaced.
let hooks = $state.raw<LiveHook[]>([]);

/** The org's tightening of save guards (FR-012d): `Save` names it forces to
 *  `sensitive`. app-ui sets it from the org profile. It can only tighten. */
export const hookPolicy = $state<{ forcedSensitive: string[] }>({ forcedSensitive: [] });

const listeners = new Set<(id: string) => void>();

/** Registers a mounted instance; the returned function releases it, and is safe
 *  to call twice. A second registration under the same id replaces the first. */
export function registerHook(hook: LiveHook): () => void {
	hooks = [...current().filter((h) => h.id !== hook.id), hook];
	notify(hook.id);
	let released = false;
	return () => {
		if (released) return;
		released = true;
		hooks = current().filter((h) => h !== hook);
		notify(hook.id);
	};
}

/** Every hook mounted on the page right now. */
export function liveHooks(): LiveHook[] {
	return hooks;
}

/** Called with a hook's id when it registers, leaves, or reports a change. */
export function onHookChange(cb: (id: string) => void): () => void {
	listeners.add(cb);
	return () => listeners.delete(cb);
}

/** A component calls this when its summary changes, so a listener can decide
 *  whether the agent should hear about it. */
export function hookChanged(id: string): void {
	notify(id);
}

/** An instance's key: `name`, else `id`, else its accessible label, slugified.
 *  Every mounted primitive gets one, so a page needs no hook code to be readable
 *  (FR-004a). A key already live for the same hook name gets `-2`, `-3`, … */
export function instanceKey(
	hookName: string,
	props: { name?: string; id?: string },
	el?: HTMLElement | null,
	label?: string
): string {
	const raw =
		props.name ||
		props.id ||
		el?.getAttribute('aria-label') ||
		label ||
		(el ? labelText(el) : '') ||
		hookName;
	const base = slug(raw) || hookName;
	const taken = new Set(current().map((h) => h.id));
	let key = base;
	for (let n = 2; taken.has(`${hookName}:${key}`); n++) key = `${base}-${n}`;
	return key;
}

/** What a hook is called next to its key, when the key does not say it already. */
const HOOK_NOUN: Record<string, string> = {
	table: 'table',
	search: 'search',
	drawer: 'panel',
	chips: 'tags',
	toggle: 'switch',
	button: 'button',
	save: 'button',
	date: 'date'
};

/** A live hook's id in a person's words: `table:repository` → "Repository table".
 *  The id is what the agent and the page agree on; this is only for showing it. */
export function hookLabel(id: string): string {
	const at = id.indexOf(':');
	const name = at < 0 ? id : id.slice(0, at);
	const words = (at < 0 ? '' : id.slice(at + 1)).replace(/-/g, ' ').trim() || name;
	const base = words[0].toUpperCase() + words.slice(1);
	const noun = HOOK_NOUN[name];
	return noun && !base.toLowerCase().endsWith(noun) ? `${base} ${noun}` : base;
}

function labelText(el: HTMLElement): string {
	const id = el.getAttribute('id');
	if (id) {
		const forLabel = el.ownerDocument?.querySelector(`label[for="${CSS.escape(id)}"]`);
		if (forLabel?.textContent) return forLabel.textContent;
	}
	return el.closest('label')?.textContent || el.textContent || '';
}

function slug(s: string): string {
	return s
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 48);
}

// Untracked: a component registers from its own `$effect`, so a listener run
// inline would hand that effect everything it reads. The drawer reads the hook
// list it was just told changed, so the effect invalidated itself until Svelte
// gave up (effect_update_depth_exceeded) mid-navigation, stalling the page.
function notify(id: string): void {
	untrack(() => {
		for (const cb of listeners) cb(id);
	});
}

function current(): LiveHook[] {
	return untrack(() => hooks);
}
