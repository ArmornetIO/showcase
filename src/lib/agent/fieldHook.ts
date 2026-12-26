// The page hooks the primitives share: text fields, switches, choices, buttons
// and search boxes.

import { hookChanged, instanceKey, registerHook } from './hooks.svelte.js';

export interface ButtonHookOptions {
	/** What a point lands on. A menu row that isn't mounted anchors on its trigger. */
	el: HTMLElement;
	name?: string;
	label?: string;
	/** It only opens a drawer, dialog or menu, follows a link, or changes the view,
	 *  and saves nothing, so an agent may press it. Any other button is pointed at. */
	opens: boolean;
	disabled(): boolean;
	/** Runs what a person's click runs. */
	press(): void;
}

/** Registers a button (Button, a context strip action, a menu row) as `button`. */
export function registerButtonHook(o: ButtonHookOptions): { release: () => void; changed: () => void } {
	const text = () => o.label ?? o.el.textContent?.trim() ?? '';
	const key = instanceKey('button', { name: o.name }, o.el, text() || undefined);
	const id = `button:${key}`;
	const release = registerHook({
		id,
		decl: { name: 'button', kind: 'move', description: 'A button.', moves: ['click', 'point'], anchor: true },
		opens: o.opens,
		summary: () => text() || key,
		read: () => ({ disabled: o.disabled(), opens: o.opens }),
		element: () => o.el,
		apply: async (m) => {
			if (m.move === 'point') return { ok: true };
			if (!o.opens) return { error: 'only a person can press this' };
			if (o.disabled()) return { error: 'this button is not available right now' };
			o.press();
			return { ok: true };
		}
	});
	return { release, changed: () => hookChanged(id) };
}

export interface SearchHookOptions {
	el: HTMLElement;
	placeholder?: string;
	value(): string;
	set(v: string): void;
	/** More the agent reads beside the text, e.g. `resultCount`. */
	extra?(): { resultCount?: number } & Record<string, unknown>;
}

/** Registers a search box over a list as `search`; a filter move sets its text. */
export function registerSearchHook(o: SearchHookOptions): { release: () => void; changed: () => void } {
	const key = instanceKey('search', {}, o.el, o.placeholder);
	const id = `search:${key}`;
	const release = registerHook({
		id,
		decl: {
			name: 'search',
			kind: 'move',
			description: 'A search box over a list.',
			moves: ['read', 'filter', 'point'],
			params: { text: { type: 'string', max: 200 } }
		},
		summary: () => {
			const shown = o.extra?.().resultCount;
			return `search: ${o.value() ? `"${o.value()}"` : 'empty'}${shown !== undefined ? `, ${shown} shown` : ''}`;
		},
		read: () => ({ text: o.value(), ...o.extra?.() }),
		element: () => o.el,
		apply: async (m) => {
			if (m.move === 'read' || m.move === 'point') return { ok: true };
			const t = m.params?.text;
			if (m.move !== 'filter' || typeof t !== 'string' || t.length > 200) return { error: 'filter takes text' };
			o.set(t);
			return { ok: true };
		}
	});
	return { release, changed: () => hookChanged(id) };
}

export interface FieldHookOptions {
	el: HTMLInputElement | HTMLTextAreaElement;
	name?: string;
	id?: string;
	placeholder?: string;
	/** Never read, summarised or filled: secrets, type-to-confirm. Pointable only. */
	off: boolean;
	/** The field saves when it changes (click-away, toggle): the Save rule applies. */
	saves?: 'versioned' | 'sensitive';
	value(): string;
	set(v: string): void;
}

/** Registers a text field. A fill sets the value and fires input, change and
 *  blur, so the page's own handlers run exactly as they would for a person. */
export function registerFieldHook(o: FieldHookOptions): { release: () => void; changed: () => void } {
	const key = instanceKey('field', { name: o.name, id: o.id }, o.el, o.placeholder);
	const id = `field:${key}`;
	const release = registerHook({
		id,
		decl: o.off
			? { name: 'field', kind: 'read', description: 'A private field.', moves: ['point'], anchor: true }
			: {
					name: 'field',
					kind: 'move',
					description: 'A text field.',
					moves: ['read', 'fill', 'point'],
					params: { value: { type: 'string', max: 2000 } },
					anchor: true
				},
		guard: o.saves,
		summary: () => (o.off ? `${key}: (private)` : `${key}: ${o.value() ? `"${o.value().slice(0, 60)}"` : 'empty'}`),
		read: () => (o.off ? { private: true } : { value: o.value() }),
		element: () => o.el,
		apply: async (m) => {
			if (m.move === 'point') return { ok: true };
			if (o.off) return { error: 'only a person can see or change this field' };
			if (m.move === 'read') return { ok: true };
			if (o.saves === 'sensitive') return { error: 'only a person can change this field' };
			const v = m.params?.value;
			if (m.move !== 'fill' || typeof v !== 'string' || v.length > 2000) return { error: 'fill takes text' };
			o.set(v);
			o.el.value = v;
			o.el.dispatchEvent(new Event('input', { bubbles: true }));
			o.el.dispatchEvent(new Event('change', { bubbles: true }));
			o.el.dispatchEvent(new FocusEvent('blur'));
			o.el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
			return { ok: true };
		}
	});
	return { release, changed: () => hookChanged(id) };
}

export interface SwitchHookOptions {
	el: HTMLElement;
	name?: string;
	label?: string;
	/** The switch saves when flipped: the Save rule applies. */
	saves?: 'versioned' | 'sensitive';
	checked(): boolean;
	disabled(): boolean;
	/** Flips it the way a person's click does, so the page's handler runs. */
	toggle(): void;
}

/** Registers an on/off control (Toggle, Checkbox) as the `toggle` hook. */
export function registerSwitchHook(o: SwitchHookOptions): { release: () => void; changed: () => void } {
	const key = instanceKey('toggle', { name: o.name }, o.el, o.label ?? o.el.textContent ?? undefined);
	const id = `toggle:${key}`;
	const release = registerHook({
		id,
		decl: {
			name: 'toggle',
			kind: 'move',
			description: 'An on/off switch.',
			moves: ['read', 'fill', 'point'],
			params: { value: { type: 'boolean' } },
			anchor: true
		},
		guard: o.saves,
		summary: () => `${key}: ${o.checked() ? 'on' : 'off'}`,
		read: () => ({ value: o.checked() }),
		element: () => o.el,
		apply: async (m) => {
			if (m.move === 'point' || m.move === 'read') return { ok: true };
			if (o.saves === 'sensitive') return { error: 'only a person can change this switch' };
			const v = m.params?.value;
			if (m.move !== 'fill' || typeof v !== 'boolean') return { error: 'fill takes true or false' };
			if (o.disabled()) return { error: 'this switch is not available right now' };
			if (v !== o.checked()) o.toggle();
			return { ok: true };
		}
	});
	return { release, changed: () => hookChanged(id) };
}

export interface ChoiceHookOptions {
	el: HTMLElement;
	name?: string;
	label?: string;
	value(): string;
	options(): string[];
	/** Picks it the way a person's click does, so the page's handler runs. */
	pick(v: string): void;
}

/** Registers a one-of-a-set control (Tabs, SegmentGroup, ViewToggle) as `choice`.
 *  Picking a tab or a view changes no data, so it runs as it arrives. */
export function registerChoiceHook(o: ChoiceHookOptions): { release: () => void; changed: () => void } {
	const key = instanceKey('choice', { name: o.name }, o.el, o.label);
	const id = `choice:${key}`;
	const release = registerHook({
		id,
		decl: {
			name: 'choice',
			kind: 'move',
			description: 'One of a set: tabs, a segmented control, a view switch.',
			moves: ['read', 'select', 'point'],
			params: { value: { type: 'enum', options: 'from-props' } },
			anchor: true
		},
		summary: () => `${key}: ${o.value() || 'none'}`,
		read: () => ({ value: o.value(), options: o.options() }),
		element: () => o.el,
		apply: async (m) => {
			if (m.move === 'point' || m.move === 'read') return { ok: true };
			const v = m.params?.value;
			if (m.move !== 'select' || typeof v !== 'string' || !o.options().includes(v))
				return { error: 'not one of its options' };
			if (v !== o.value()) o.pick(v);
			return { ok: true };
		}
	});
	return { release, changed: () => hookChanged(id) };
}
