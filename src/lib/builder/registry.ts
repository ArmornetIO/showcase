// Every backdrop the app can paint — the five standalone families plus the
// Möbius compositions. Imported rather than restated so the builder's menu
// cannot drift from the ids that actually resolve.
import type { HookDecl } from '../agent/hooks.svelte.js';
import { BACKDROP_IDS, BLEND_MODES, DEFAULT_BLEND } from '../backdrop/backdrops.js';
import { MODES } from '../mesh-studio/modes.gen.js';
import { ALL_PIECES } from '../mesh-studio/pieces/piece-catalogue.js';
import { SCENE_IDS } from '../scene/catalogue.js';
import { OBJECT3D, SUBJECTS } from './scene3d.js';

/** Every building the piece catalogue can draw, for `PieceCrest`'s menu. Derived
 *  for the same reason `BACKDROP_IDS` is imported above: a hand-typed copy is a
 *  menu that silently stops offering the newest building. */
const PIECE_KEYS: readonly string[] = Object.keys(ALL_PIECES).sort();

export type PropKind = 'text' | 'textarea' | 'boolean' | 'number' | 'enum';

export interface PropDef {
	kind: PropKind;
	label: string;
	default: unknown;
	options?: readonly string[];
	min?: number;
	max?: number;
	step?: number;
	/**
	 * How an `enum` should be DRAWN. Purely presentational — `kind` stays `enum`,
	 * the value is still one of `options`, and everything downstream (the scene
	 * channel vocabulary, the registry invariants) is untouched.
	 *
	 * It exists because a dropdown is the wrong control for most of the enums in
	 * here: `variant`, `size` and `tone` are 3–5 mutually exclusive choices that
	 * fit on one line, and a colour enum rendered as a list of token NAMES makes
	 * you read the palette instead of seeing it. A hint rather than a new `kind`
	 * so opting in is one word per prop and opting out is deleting it.
	 *
	 *   select   — the house `Select` dropdown (the default; right past ~8 options)
	 *   chips    — pressed-state buttons in a row
	 *   swatches — colour squares; `options` must be colours the CSS can paint
	 *   icons    — glyph grid; `options` must be `ICONS` keys
	 */
	presentation?: 'select' | 'chips' | 'swatches' | 'icons';
	/**
	 * Let an `enum` hold SEVERAL of its options at once, stored comma-joined.
	 *
	 * A flag rather than a `'multi-enum'` kind because nothing downstream needs
	 * to care: the value is still a string, still drawn by the chips branch,
	 * still animatable as a `step` channel, and a single-valued default still
	 * satisfies "default is one of options". Only the chip's click handler and
	 * its pressed test change.
	 *
	 * `chips` is the only presentation that honours it — the editor's `Select`
	 * and a swatch grid are drawn single-valued, and chips are already the
	 * better multi-pick control.
	 */
	multi?: boolean;
	/**
	 * This `text` prop is written into an anchor's href. Embed hydration
	 * (docs/embeds.ts) refuses schemes that execute — a document fence saying
	 * `ctaHref: "javascript:…"` must not become a clickable script on the
	 * public reader. Unflagged text props are rendered as text by Svelte and
	 * need no such filter.
	 */
	href?: boolean;
	/** Only show this prop when another prop matches one of the given values. */
	showWhen?: { key: string; values: readonly string[] };
	/** Renders a named section divider immediately before this prop row. */
	section?: string;
	/**
	 * Whether the scene builder may drive this prop over time, and how.
	 *
	 *   lerp — interpolate between two values across a cue's span (numbers)
	 *   step — change at the cue's onset and hold (enums, booleans, short text)
	 *   none — not animatable
	 *
	 * OPTIONAL, and defaulted by `kind` in `scene/component-channels.ts`, so the
	 * animatable vocabulary for the whole library is derived rather than
	 * authored. Set it only where the default is wrong — a `number` that is
	 * really an id, or a `textarea` short enough to be worth swapping.
	 */
	animate?: 'none' | 'step' | 'lerp';
}

export interface ComponentMeta {
	id: string;
	label: string;
	category: 'Primitives' | 'Layout' | 'Navigation' | 'Display' | 'Storyboard';
	/** What an agent may read or do on a mounted instance. Collected
	 *  into generated/hook-catalog.json by cmd/canvasgen. */
	hooks?: HookDecl[];
	defaultW: number;
	defaultH: number;
	resizable: boolean;
	/** If false, component is an overlay/trigger target — not shown in the drag palette. */
	placeable: boolean;
	/**
	 * May a document mount this component via a ```component fence?
	 *
	 * Opt-in and deliberately narrower than the palette: fence props come from
	 * repo markdown that other people write, and the public docs reader hydrates
	 * too, so this flag is a security allowlist, not a menu preference. Leave it
	 * off anything interactive, stateful, or canvas-bound — a doc has no
	 * business mounting MeshStudio, and a Button that does nothing is a lie.
	 */
	embeddable?: boolean;
	props: Record<string, PropDef>;
}

// ── Trigger interaction props — shared by Button and IconButton ──────────────
const TRIGGER_PROPS: Record<string, PropDef> = {
	__trigger: {
		kind: 'enum',
		label: 'On Click',
		default: 'none',
		options: ['none', 'alert-info', 'alert-success', 'alert-warn', 'alert-danger', 'open-drawer', 'open-modal'],
		section: 'INTERACTION'
	},
	__triggerTitle: {
		kind: 'text',
		label: 'Alert title',
		default: '',
		showWhen: { key: '__trigger', values: ['alert-info', 'alert-success', 'alert-warn', 'alert-danger'] }
	},
	__triggerMessage: {
		kind: 'text',
		label: 'Alert message',
		default: 'Action triggered',
		showWhen: { key: '__trigger', values: ['alert-info', 'alert-success', 'alert-warn', 'alert-danger'] }
	},
	__drawerType: {
		kind: 'enum',
		label: 'Node type',
		default: 'server',
		options: ['server', 'agent', 'relay', 'library', 'external'],
		showWhen: { key: '__trigger', values: ['open-drawer'] }
	},
	__drawerPosition: {
		kind: 'enum',
		label: 'Position',
		default: 'bottom',
		options: ['bottom', 'top', 'left', 'right'],
		showWhen: { key: '__trigger', values: ['open-drawer'] }
	},
	__drawerTitle: {
		kind: 'text',
		label: 'Drawer title',
		default: 'Node Details',
		showWhen: { key: '__trigger', values: ['open-drawer'] }
	},
	__drawerIcon: {
		kind: 'text',
		label: 'Icon glyph',
		default: 'CP',
		showWhen: { key: '__trigger', values: ['open-drawer'] }
	},
	__drawerNodeId: {
		kind: 'text',
		label: 'Node ID',
		default: 'ctrl.plane.01',
		showWhen: { key: '__trigger', values: ['open-drawer'] }
	},
	__drawerState: {
		kind: 'enum',
		label: 'Node state',
		default: 'healthy',
		options: ['healthy', 'degraded', 'offline'],
		showWhen: { key: '__trigger', values: ['open-drawer'] }
	},
	__modalTitle: {
		kind: 'text',
		label: 'Modal title',
		default: 'Confirm Action',
		showWhen: { key: '__trigger', values: ['open-modal'] }
	},
	__modalBody: {
		kind: 'textarea',
		label: 'Modal content',
		default: 'Are you sure you want to proceed?',
		showWhen: { key: '__trigger', values: ['open-modal'] }
	},
	__modalVariant: {
		kind: 'enum',
		label: 'Variant',
		default: 'default',
		options: ['default', 'danger', 'warn', 'success'],
		showWhen: { key: '__trigger', values: ['open-modal'] }
	},
	__modalSize: {
		kind: 'enum',
		label: 'Size',
		default: 'md',
		options: ['sm', 'md', 'lg'],
		showWhen: { key: '__trigger', values: ['open-modal'] }
	}
};

/**
 * Shape fills and strokes: real colour VALUES, not token names, so the swatch
 * grid paints what it sets. The tokens would re-theme, but a wireframe rectangle
 * is scaffolding rather than product surface — it is meant to stay grey while
 * the components around it change, and `none` has to be in the same list as the
 * colours for a fill you can turn off.
 */
const SHAPE_COLORS = [
	'none',
	'#5FEAD5',
	'#4ADE80',
	'#38BDF8',
	'#C4A8FF',
	'#FB7185',
	'#FDBA74',
	'#FCD34D',
	'#94A3B8',
	'#1E293B'
] as const;

/** Stroke controls shared by every shape — one definition, three entries. */
const SHAPE_STROKE_PROPS: Record<string, PropDef> = {
	stroke: {
		kind: 'enum',
		label: 'Stroke',
		default: '#94A3B8',
		presentation: 'swatches',
		options: SHAPE_COLORS
	},
	strokeWidth: { kind: 'number', label: 'Stroke width', default: 1, min: 0, max: 12, step: 1 },
	dash: {
		kind: 'enum',
		label: 'Dash',
		default: 'solid',
		options: ['solid', 'dashed', 'dotted'],
		presentation: 'chips'
	},
	opacity: { kind: 'number', label: 'Opacity', default: 1, min: 0, max: 1, step: 0.05 }
};

export const REGISTRY: ComponentMeta[] = [
	// ── Primitives ──────────────────────────────────────────────────────────────
	{
		// The one entry backed by NO library component: freeform text, for the
		// labels, section headings and callouts a layout needs before any of it
		// is real. Everything else in here carries semantic meaning, so people
		// were reaching for SectionBar to write a note.
		id: 'Text',
		label: 'Text',
		category: 'Primitives',
		defaultW: 200,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			content: { kind: 'textarea', label: 'Content', default: 'Label' },
			size: {
				kind: 'enum',
				label: 'Size',
				default: 'sm',
				options: ['xs', 'sm', 'md', 'lg', 'xl', '2xl'],
				presentation: 'chips'
			},
			weight: {
				kind: 'enum',
				label: 'Weight',
				default: 'normal',
				options: ['normal', 'medium', 'bold'],
				presentation: 'chips'
			},
			color: {
				kind: 'enum',
				label: 'Color',
				default: 'fg-muted',
				options: ['fg', 'fg-muted', 'fg-dim', 'accent', 'warn', 'error', 'success']
			},
			align: {
				kind: 'enum',
				label: 'Align',
				default: 'left',
				options: ['left', 'center', 'right'],
				presentation: 'chips'
			},
			mono: { kind: 'boolean', label: 'Monospace', default: false },
			uppercase: { kind: 'boolean', label: 'Uppercase', default: false }
		}
	},
	{
		// Usually arrives by dropping an image file on the canvas, which fills in
		// `src` and the natural aspect. Still placeable from the palette, because
		// `placeable: false` means something specific here — an overlay opened by
		// a trigger, never a canvas item — and an Image is a canvas item that
		// simply starts empty. Dragging one in and pasting a URL is a real way to
		// use it; the card renders the same "no source" placeholder it would on
		// the canvas, so the palette is not promising anything it won't deliver.
		id: 'Image',
		embeddable: true,
		label: 'Image',
		category: 'Display',
		defaultW: 320,
		defaultH: 200,
		resizable: true,
		placeable: true,
		props: {
			src: { kind: 'textarea', label: 'Source (URL or data URI)', default: '' },
			alt: { kind: 'text', label: 'Alt text', default: '' },
			fit: {
				kind: 'enum',
				label: 'Fit',
				default: 'contain',
				options: ['contain', 'cover', 'fill'],
				presentation: 'chips'
			},
			radius: { kind: 'number', label: 'Corner radius', default: 2, min: 0, max: 64, step: 1 },
			opacity: { kind: 'number', label: 'Opacity', default: 1, min: 0, max: 1, step: 0.05 }
		}
	},
	{
		// Wireframe scaffolding: a box standing in for something not designed yet,
		// a panel behind a group, a redaction over a screenshot. Like Text, backed
		// by no library component — a Card would carry meaning this must not.
		id: 'Rectangle',
		label: 'Rectangle',
		category: 'Primitives',
		defaultW: 200,
		defaultH: 120,
		resizable: true,
		placeable: true,
		props: {
			fill: {
				kind: 'enum',
				label: 'Fill',
				default: 'none',
				presentation: 'swatches',
				options: SHAPE_COLORS
			},
			radius: { kind: 'number', label: 'Corner radius', default: 2, min: 0, max: 64, step: 1 },
			...SHAPE_STROKE_PROPS
		}
	},
	{
		id: 'Ellipse',
		label: 'Ellipse',
		category: 'Primitives',
		defaultW: 140,
		defaultH: 140,
		resizable: true,
		placeable: true,
		props: {
			fill: {
				kind: 'enum',
				label: 'Fill',
				default: 'none',
				presentation: 'swatches',
				options: SHAPE_COLORS
			},
			...SHAPE_STROKE_PROPS
		}
	},
	{
		// A rule, not a connector: it sits where it is put and joins nothing, which
		// is what a section divider or a crop mark needs. Anything that should
		// follow two components as they move is a connector instead.
		id: 'Line',
		label: 'Line',
		category: 'Primitives',
		defaultW: 200,
		defaultH: 40,
		resizable: true,
		placeable: true,
		props: {
			orientation: {
				kind: 'enum',
				label: 'Orientation',
				default: 'horizontal',
				options: ['horizontal', 'vertical', 'diagonal'],
				presentation: 'chips'
			},
			...SHAPE_STROKE_PROPS
		}
	},
	{
		id: 'Checkbox',
		label: 'Checkbox',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			__children: { kind: 'text', label: 'Label', default: 'Enabled' },
			checked: { kind: 'boolean', label: 'Checked', default: false },
			indeterminate: { kind: 'boolean', label: 'Indeterminate', default: false },
			disabled: { kind: 'boolean', label: 'Disabled', default: false }
		}
	},
	{
		id: 'MeshLayoutPicker',
		label: 'Mesh Layout Picker',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			value: {
				kind: 'enum',
				label: 'Layout',
				default: 'grouped',
				options: ['grouped', 'packed', 'radial', 'fan', 'globe']
			},
			label: { kind: 'text', label: 'Heading', default: 'Arrangement' },
			columns: { kind: 'number', label: 'Columns', default: 2, min: 1, max: 5, step: 1 }
		}
	},
	{
		id: 'Button',
		label: 'Button',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			__children: { kind: 'text', label: 'Label', default: 'Button' },
			variant: {
				kind: 'enum',
				label: 'Variant',
				default: 'ghost',
				options: ['primary', 'ghost', 'danger', 'solid', 'solid-ghost']
			},
			size: { kind: 'enum', label: 'Size', default: 'md', options: ['sm', 'md', 'lg'] },
			disabled: { kind: 'boolean', label: 'Disabled', default: false },
			loading: { kind: 'boolean', label: 'Loading', default: false },
			...TRIGGER_PROPS
		},
		hooks: [
			{
				name: 'button',
				kind: 'move',
				description:
					'A button. Point at any; press only one that opens a drawer, dialog or menu or follows a link (it says opens). Anything else is the person\'s to press.',
				moves: ['click', 'point'],
				significance: 1,
				anchor: true
			}
		]
	},
	{
		id: 'Save',
		label: 'Save',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: false,
		props: {
			guard: { kind: 'enum', label: 'Guard', default: 'sensitive', options: ['sensitive', 'versioned'] }
		},
		hooks: [
			{
				name: 'save',
				kind: 'move',
				description:
					'A button that saves. Versioned saves may be clicked after the person presses Apply; sensitive ones only the person can press, so point at them instead.',
				moves: ['click', 'point'],
				significance: 1,
				anchor: true
			}
		]
	},
	{
		id: 'IconButton',
		label: 'Icon Button',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			variant: { kind: 'enum', label: 'Variant', default: 'default', presentation: 'chips', options: ['default', 'danger'] },
			disabled: { kind: 'boolean', label: 'Disabled', default: false },
			label: { kind: 'text', label: 'Aria label', default: 'Action' },
			icon: { kind: 'text', label: 'Icon glyph', default: '⚙' },
			...TRIGGER_PROPS
		}
	},
	{
		id: 'Chip',
		embeddable: true,
		label: 'Chip',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			__children: { kind: 'text', label: 'Label', default: 'ACTIVE' },
			look: {
				kind: 'enum',
				label: 'Look',
				default: 'ghost',
				presentation: 'chips',
				options: ['ghost', 'filled']
			},
			color: {
				kind: 'enum',
				label: 'Color',
				default: 'accent',
				// Chips, not swatches: these are token NAMES, and a swatch can only
				// paint a value the CSS can resolve.
				presentation: 'chips',
				options: ['default', 'accent', 'success', 'warn', 'error', 'cyan', 'blue', 'critical', 'get', 'post', 'delete', 'patch']
			},
			pulse: { kind: 'boolean', label: 'Pulse dot', default: false }
		}
	},
	{
		id: 'Icon',
		embeddable: true,
		label: 'Icon',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			// A curated subset, not all ~105 keys: a picker you have to scroll is a
			// search problem, and the registry invariant needs `default` to be one of
			// `options` anyway. Free choice of the full set stays available in code.
			name: {
				kind: 'enum',
				label: 'Glyph',
				default: 'shield-check',
				presentation: 'icons',
				options: [
					'shield-check', 'shield-alert', 'alert-triangle', 'alert-circle',
					'check-circle-2', 'x-circle', 'clipboard-list', 'clipboard-check',
					'file-text', 'message-square', 'bar-chart-2', 'table-2',
					'layout-grid', 'layout-dashboard', 'layout-template', 'panel-right',
					'git-branch', 'git-merge', 'git-fork', 'share-2',
					'settings-2', 'refresh-cw', 'flask-conical', 'credit-card'
				]
			},
			size: { kind: 'number', label: 'Size (px)', default: 20, min: 10, max: 64, step: 1 }
		}
	},
	{
		id: 'StatusDot',
		embeddable: true,
		label: 'Status Dot',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			status: {
				kind: 'enum',
				label: 'Status',
				default: 'healthy',
				options: ['healthy', 'degraded', 'offline']
			},
			glow: { kind: 'boolean', label: 'Glow', default: true }
		}
	},
	{
		id: 'StatusBadge',
		embeddable: true,
		label: 'Status Badge',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			status: {
				kind: 'enum',
				label: 'Status',
				default: 'healthy',
				options: ['healthy', 'degraded', 'offline']
			},
			bordered: { kind: 'boolean', label: 'Bordered', default: true }
		}
	},
	{
		id: 'Toggle',
		label: 'Toggle',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			checked: { kind: 'boolean', label: 'Checked', default: false },
			disabled: { kind: 'boolean', label: 'Disabled', default: false },
			label: { kind: 'text', label: 'Label', default: 'Enable feature' }
		},
		hooks: [{ name: 'toggle', kind: 'move', description: 'An on/off switch (Toggle or Checkbox). Read it; fill it with true or false. One that saves when flipped follows the Save rule.', moves: ['read', 'fill', 'point'], params: { value: { type: 'boolean' } }, significance: 1, anchor: true }]
	},
	{
		id: 'Input',
		label: 'Input',
		category: 'Primitives',
		defaultW: 240,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			placeholder: { kind: 'text', label: 'Placeholder', default: 'Enter value…' }
		},
		hooks: [{ name: 'field', kind: 'move', description: 'A text field (Input or Textarea). Read and fill it; a private field (agent="off", passwords) can only be pointed at, and a field that saves on change follows the Save rule.', moves: ['read', 'fill', 'point'], params: { value: { type: 'string', max: 2000 } }, significance: 1, anchor: true }]
	},
	{
		id: 'Textarea',
		label: 'Textarea',
		category: 'Primitives',
		defaultW: 240,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			placeholder: { kind: 'text', label: 'Placeholder', default: 'Enter text…' },
			rows: { kind: 'number', label: 'Rows', default: 4, min: 1, max: 20, step: 1 }
		}
	},
	{
		id: 'DateSelect',
		label: 'Date Select',
		category: 'Primitives',
		defaultW: 280,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			variant: {
				kind: 'enum',
				label: 'Variant',
				default: 'input',
				options: ['input', 'picker', 'calendar', 'range']
			},
			disabled: { kind: 'boolean', label: 'Disabled', default: false }
		},
		hooks: [{ name: 'date', kind: 'move', description: 'A date field. Read it; fill it with a date as YYYY-MM-DD.', moves: ['read', 'fill', 'point'], params: { value: { type: 'string', max: 10 } }, significance: 1, anchor: true }]
	},
	{
		id: 'SearchInput',
		label: 'Search Input',
		category: 'Primitives',
		defaultW: 240,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			placeholder: { kind: 'text', label: 'Placeholder', default: 'Search…' },
			variant: {
				kind: 'enum',
				label: 'Variant',
				default: 'default',
				options: ['default', 'command-trigger']
			}
		}
	},
	{
		id: 'PasswordInput',
		label: 'Password Input',
		category: 'Primitives',
		defaultW: 240,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			placeholder: { kind: 'text', label: 'Placeholder', default: 'Enter password…' },
			size: { kind: 'enum', label: 'Size', default: 'md', options: ['sm', 'md', 'lg'] },
			status: {
				kind: 'enum',
				label: 'Status',
				default: 'default',
				options: ['default', 'error', 'success', 'warn']
			},
			disabled: { kind: 'boolean', label: 'Disabled', default: false }
		}
	},
	{
		id: 'ChipInput',
		label: 'Chip Input',
		category: 'Primitives',
		defaultW: 280,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			value: { kind: 'textarea', label: 'Chips (JSON)', default: '["prod", "api"]' },
			placeholder: { kind: 'text', label: 'Placeholder', default: 'Add tag…' },
			sortable: { kind: 'boolean', label: 'Sortable', default: false },
			disabled: { kind: 'boolean', label: 'Disabled', default: false }
		},
		hooks: [{ name: 'chips', kind: 'move', description: 'A list of tags. Read it; fill it with comma-separated text. One that saves on change follows the Save rule.', moves: ['read', 'fill', 'point'], params: { value: { type: 'string', max: 2000 } }, significance: 1, anchor: true }]
	},
	{
		id: 'FileUpload',
		label: 'File Upload',
		category: 'Primitives',
		defaultW: 320,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			placeholder: {
				kind: 'text',
				label: 'Placeholder',
				default: 'Drag & drop, paste, or click to browse'
			},
			accept: { kind: 'text', label: 'Accept', default: '*' },
			filename: { kind: 'text', label: 'Filename', default: '' },
			disabled: { kind: 'boolean', label: 'Disabled', default: false }
		}
	},
	{
		id: 'SettingRow',
		label: 'Setting Row',
		category: 'Primitives',
		defaultW: 380,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			title: { kind: 'text', label: 'Title', default: 'Require MFA' },
			description: {
				kind: 'text',
				label: 'Description',
				default: 'Every member must enrol a second factor.'
			},
			checked: { kind: 'boolean', label: 'Checked', default: true },
			disabled: { kind: 'boolean', label: 'Disabled', default: false }
		}
	},
	{
		id: 'UserBlock',
		embeddable: true,
		label: 'User Block',
		category: 'Primitives',
		defaultW: 260,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			initials: { kind: 'text', label: 'Initials', default: 'AR' },
			name: { kind: 'text', label: 'Name', default: 'A. Rivera' },
			email: { kind: 'text', label: 'Email', default: 'arivera@example.com' },
			role: { kind: 'text', label: 'Role', default: 'Admin' }
		}
	},
	{
		id: 'DangerBanner',
		embeddable: true,
		label: 'Danger Banner',
		category: 'Primitives',
		defaultW: 440,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			title: { kind: 'text', label: 'Title', default: 'Delete this organisation' },
			message: {
				kind: 'text',
				label: 'Message',
				default: 'This removes every agent, rule, and report. It cannot be undone.'
			}
		}
	},
	{
		id: 'EmptyState',
		embeddable: true,
		label: 'Empty State',
		category: 'Primitives',
		defaultW: 320,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			message: { kind: 'text', label: 'Message', default: 'Nothing here yet' },
			sub: { kind: 'text', label: 'Sub-text', default: 'Once an agent reports, it shows up here.' },
			variant: { kind: 'enum', label: 'Variant', default: 'inline', options: ['inline', 'card'] }
		}
	},
	{
		id: 'CommandPalette',
		label: 'Command Palette',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: false,
		props: {
			placeholder: { kind: 'text', label: 'Placeholder', default: 'Type a command or search…' }
		}
	},
	{
		id: 'Select',
		label: 'Select',
		category: 'Primitives',
		defaultW: 240,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			placeholder: { kind: 'text', label: 'Placeholder', default: 'Choose an option…' },
			options: {
				kind: 'textarea',
				label: 'Options (JSON array)',
				default: '[{"value":"global","label":"Global (all registries)"},{"value":"npm","label":"NPM"},{"value":"go","label":"Go Modules"},{"value":"pip","label":"PIP"}]'
			},
			disabled: { kind: 'boolean', label: 'Disabled', default: false }
		},
		hooks: [
			{
				name: 'select',
				kind: 'move',
				description: 'A single-choice field. Read its label, value and options; fill it with one of its options.',
				moves: ['read', 'fill', 'point'],
				params: { value: { type: 'enum', options: 'from-props' } },
				significance: 2,
				anchor: true
			}
		]
	},
	{
		id: 'SectionBar',
		label: 'Section Bar',
		category: 'Primitives',
		defaultW: 300,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			label: { kind: 'text', label: 'Label', default: 'SECTION' }
		}
	},
	{
		id: 'Avatar',
		embeddable: true,
		label: 'Avatar',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			initials: { kind: 'text', label: 'Initials', default: 'AB' },
			size: { kind: 'number', label: 'Size (px)', default: 40, min: 24, max: 120, step: 4 }
		}
	},
	{
		id: 'ViewToggle',
		label: 'View Toggle',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			options: {
				kind: 'text',
				label: 'Options (val:Label,…)',
				default: 'grid:Grid,list:List,table:Table'
			},
			value: { kind: 'text', label: 'Active value', default: 'grid' }
		}
	},
	{
		id: 'Card',
		embeddable: true,
		label: 'Card',
		category: 'Primitives',
		defaultW: 320,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			type: {
				kind: 'enum',
				label: 'Type',
				default: 'stat',
				options: ['composite', 'article', 'data-input', 'profile', 'stat', 'doc', 'summary', 'hud', 'pricing']
			},
			variant: {
				kind: 'enum',
				label: 'Variant',
				default: 'accent',
				options: ['accent', 'cyan', 'emerald', 'blue'],
				showWhen: { key: 'type', values: ['composite', 'article', 'data-input', 'profile', 'doc', 'hud', 'pricing'] }
			},
			title: {
				kind: 'text',
				label: 'Title',
				default: 'Card Title',
				showWhen: { key: 'type', values: ['composite', 'article', 'data-input', 'doc', 'hud'] }
			},
			eyebrow: {
				kind: 'text',
				label: 'Eyebrow',
				default: 'THREAT INTEL',
				showWhen: { key: 'type', values: ['composite', 'data-input', 'hud'] }
			},
			description: {
				kind: 'textarea',
				label: 'Description',
				default: 'Card description text.',
				showWhen: { key: 'type', values: ['composite'] }
			},
			excerpt: {
				kind: 'textarea',
				label: 'Excerpt',
				default: 'A short summary of the article.',
				showWhen: { key: 'type', values: ['article'] }
			},
			category: {
				kind: 'text',
				label: 'Category',
				default: 'SECURITY',
				showWhen: { key: 'type', values: ['article'] }
			},
			readTime: {
				kind: 'text',
				label: 'Read Time',
				default: '5 min',
				showWhen: { key: 'type', values: ['article'] }
			},
			label: {
				kind: 'text',
				label: 'Label',
				default: 'SCORE',
				showWhen: { key: 'type', values: ['stat'] }
			},
			value: {
				kind: 'text',
				label: 'Value',
				default: '94',
				showWhen: { key: 'type', values: ['stat'] }
			},
			statVariant: {
				kind: 'enum',
				label: 'Stat Variant',
				default: 'default',
				options: ['default', 'accent', 'warn', 'error', 'dim'],
				showWhen: { key: 'type', values: ['stat'] }
			},
			size: {
				kind: 'enum',
				label: 'Size',
				default: 'md',
				options: ['sm', 'md', 'md-long', 'lg', 'xl'],
				showWhen: { key: 'type', values: ['stat'] }
			},
			initials: {
				kind: 'text',
				label: 'Initials',
				default: 'AS',
				showWhen: { key: 'type', values: ['profile'] }
			},
			name: {
				kind: 'text',
				label: 'Name',
				default: 'Alice Smith',
				showWhen: { key: 'type', values: ['profile'] }
			},
			role: {
				kind: 'text',
				label: 'Role',
				default: 'Security Engineer',
				showWhen: { key: 'type', values: ['profile'] }
			},
			tag: {
				kind: 'text',
				label: 'Tag',
				default: 'POLICY',
				showWhen: { key: 'type', values: ['doc'] }
			},
			meta: {
				kind: 'text',
				label: 'Meta',
				default: 'Updated 2 days ago',
				showWhen: { key: 'type', values: ['doc'] }
			},
			docStatus: {
				kind: 'enum',
				label: 'Doc Status',
				default: 'draft',
				options: ['draft', 'active', 'approved'],
				showWhen: { key: 'type', values: ['doc'] }
			},
			// ── hud ──────────────────────────────────────────────────────────
			body: {
				kind: 'textarea',
				label: 'Body text',
				default: 'Supporting description for this card.',
				showWhen: { key: 'type', values: ['hud'] }
			},
			num: {
				kind: 'text',
				label: 'Outline numeral',
				default: '',
				showWhen: { key: 'type', values: ['hud'] }
			},
			windowLabel: {
				kind: 'text',
				label: 'Window label',
				default: '',
				showWhen: { key: 'type', values: ['hud'] }
			},
			ctaLabel: {
				kind: 'text',
				label: 'CTA label',
				default: '',
				showWhen: { key: 'type', values: ['hud', 'pricing'] }
			},
			ctaHref: {
				kind: 'text',
				label: 'CTA href',
				default: '',
				href: true,
				showWhen: { key: 'type', values: ['hud', 'pricing'] }
			},
			featured: {
				kind: 'boolean',
				label: 'Featured',
				default: false,
				showWhen: { key: 'type', values: ['hud', 'pricing'] }
			},
			// ── pricing ───────────────────────────────────────────────────────
			tier: {
				kind: 'text',
				label: 'Tier name',
				default: 'Professional',
				showWhen: { key: 'type', values: ['pricing'] }
			},
			price: {
				kind: 'text',
				label: 'Price',
				default: '$299',
				showWhen: { key: 'type', values: ['pricing'] }
			},
			priceUnit: {
				kind: 'text',
				label: 'Price unit',
				default: '/mo',
				showWhen: { key: 'type', values: ['pricing'] }
			},
			priceSub: {
				kind: 'text',
				label: 'Price sub-note',
				default: '',
				showWhen: { key: 'type', values: ['pricing'] }
			},
			badge: {
				kind: 'text',
				label: 'Badge label',
				default: '',
				showWhen: { key: 'type', values: ['pricing'] }
			},
			pending: {
				kind: 'boolean',
				label: 'Coming soon',
				default: false,
				showWhen: { key: 'type', values: ['pricing'] }
			},
			// ── profile ───────────────────────────────────────────────────────
			profileLayout: {
				kind: 'enum',
				label: 'Layout',
				default: 'horizontal',
				options: ['horizontal', 'vertical'],
				showWhen: { key: 'type', values: ['profile'] }
			}
		}
	},

	{
		id: 'HudCorners',
		label: 'Hud Corners',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			color: { kind: 'text', label: 'Color', default: 'var(--accent)' },
			size: { kind: 'number', label: 'Size (px)', default: 9, min: 4, max: 24, step: 1 },
			offset: { kind: 'number', label: 'Offset (px)', default: 6, min: 2, max: 20, step: 1 }
		}
	},

	// ── Layout ──────────────────────────────────────────────────────────────────
	{
		id: 'Panel',
		label: 'Panel',
		category: 'Layout',
		defaultW: 320,
		defaultH: 160,
		resizable: true,
		placeable: true,
		props: {
			__header: { kind: 'text', label: 'Header text', default: 'Panel Title' },
			__children: { kind: 'textarea', label: 'Body text', default: 'Panel body content goes here.' }
		}
	},
	{
		id: 'Tabs',
		label: 'Tabs',
		category: 'Layout',
		defaultW: 440,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			tabs: {
				kind: 'textarea',
				label: 'Tabs (JSON array)',
				default:
					'[{"id":"overview","label":"Overview"},{"id":"logs","label":"Logs"},{"id":"config","label":"Config"}]'
			},
			active: { kind: 'text', label: 'Active tab ID', default: 'overview' }
		},
		hooks: [{ name: 'choice', kind: 'move', description: 'One of a set (Tabs, SegmentGroup, ViewToggle). Read the current value and options; select one of its options. Changes no data.', moves: ['read', 'select', 'point'], params: { value: { type: 'enum', options: 'from-props' } }, significance: 1, anchor: true }]
	},
	{
		id: 'LayoutHeader',
		label: 'Layout Header',
		category: 'Layout',
		defaultW: 560,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			eyebrow: { kind: 'text', label: 'Eyebrow', default: '// vendor management' }
		}
	},
	{
		id: 'ActionBar',
		label: 'Action Bar',
		category: 'Layout',
		defaultW: 400,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			actions: {
				kind: 'textarea',
				label: 'Actions (JSON array)',
				default:
					'[{"label":"Save","variant":"primary"},{"label":"Cancel","variant":"ghost"},{"label":"Delete","variant":"danger"}]'
			}
		}
	},
	{
		id: 'Modal',
		label: 'Modal',
		category: 'Layout',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: false,
		props: {}
	},
	{
		id: 'PageHero',
		label: 'Page Hero',
		category: 'Layout',
		defaultW: 800,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			headline: { kind: 'text', label: 'Headline', default: 'Defend Your Stack' },
			kicker: { kind: 'text', label: 'Kicker', default: 'PLATFORM' },
			lede: { kind: 'textarea', label: 'Lede', default: 'Automate your compliance program end-to-end.' },
			overlay: { kind: 'boolean', label: 'Grid overlay', default: true }
		}
	},
	{
		id: 'ClosingCTA',
		label: 'Closing CTA',
		category: 'Layout',
		defaultW: 600,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			headline: { kind: 'text', label: 'Headline', default: 'Ready to ship compliance?' },
			kicker: { kind: 'text', label: 'Kicker', default: 'GET STARTED' },
			lede: { kind: 'textarea', label: 'Lede', default: 'Book a 30-minute intro call with our team.' },
			primaryLabel: { kind: 'text', label: 'Primary CTA', default: 'Book a demo' },
			primaryHref: { kind: 'text', label: 'Primary href', default: '/demo' },
			secondaryLabel: { kind: 'text', label: 'Secondary CTA', default: 'View pricing' },
			secondaryHref: { kind: 'text', label: 'Secondary href', default: '/pricing' },
			overlay: { kind: 'boolean', label: 'Grid overlay', default: true }
		}
	},

	// ── Navigation ──────────────────────────────────────────────────────────────
	{
		id: 'SidebarNav',
		label: 'Sidebar Nav',
		category: 'Navigation',
		defaultW: 220,
		defaultH: 400,
		resizable: true,
		placeable: true,
		props: {
			sections: {
				kind: 'textarea',
				label: 'Sections (JSON)',
				default:
					'[{"title":"Main","items":[{"label":"Dashboard","href":"/","icon":"home"},{"label":"Docs","href":"/docs","icon":"file-text"}]}]'
			}
		}
	},
	{
		id: 'EcoTabBar',
		label: 'Eco Tab Bar',
		category: 'Navigation',
		defaultW: 460,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			tabs: {
				kind: 'textarea',
				label: 'Tabs (JSON)',
				default:
					'[{"id":"all"},{"id":"npm","name":"npm","mode":"3/5 active"},{"id":"pypi","name":"PyPI","mode":"inactive · BLOCK"}]'
			},
			active: { kind: 'text', label: 'Active tab id', default: 'all' }
		}
	},
	{
		id: 'Breadcrumbs',
		label: 'Breadcrumbs',
		category: 'Navigation',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			items: {
				kind: 'textarea',
				label: 'Items (JSON array)',
				default:
					'[{"label":"Dashboard","href":"/"},{"label":"Vendors","href":"/vendors"},{"label":"Armornet"}]'
			},
			separator: { kind: 'text', label: 'Separator', default: '/' }
		}
	},

	// ── Display ─────────────────────────────────────────────────────────────────
	{
		/**
		 * The animated backdrop.
		 *
		 * Its real input is a `StripSpec[]` — an array of records with ~25 fields
		 * each — which no `PropDef` kind can express, and which does not justify
		 * adding one for a single consumer. So the builder chooses a named
		 * COMPOSITION and the four things worth varying per placement; per-strip
		 * authoring lives in the background studio, and this consumes its output
		 * by name.
		 *
		 * `mr robot` is the default deliberately: the palette mounts every
		 * placeable entry live, so the default is a per-frame cost in the toolbox
		 * as well as on the canvas. It is the cheapest preset — 3 strips, 1
		 * traveller, no hue flow, no ghost pass. `misregistered` is roughly 10×
		 * that (every strip drawn twice for its misregistration ghost), so think
		 * before making it anyone's default.
		 */
		id: 'HorizonBackdrop',
		label: 'Backdrop',
		category: 'Display',
		defaultW: 960,
		defaultH: 540,
		resizable: true,
		placeable: true,
		props: {
			preset: {
				kind: 'enum',
				label: 'Backdrop',
				default: 'ash-drift',
				// From the module that owns the list, so the menu cannot drift from
				// what actually resolves.
				options: BACKDROP_IDS,
				presentation: 'chips',
				// Backdrops are LAYERS, and the looks worth having are combinations —
				// Ash Drift's settling dust under Current Field's ink. The value stays
				// a string (`parseStack` reads a comma-joined list), so a single id
				// keeps working and this needed no new prop kind.
				multi: true,
				animate: 'step',
				section: 'BACKDROP'
			},
			/**
			 * How each stacked layer composites over the ones below it.
			 *
			 * Inert on a single backdrop, and shown anyway rather than hidden behind
			 * a `showWhen` — that can only test one prop against a fixed set of
			 * values, and the question here is "does `preset` hold more than one
			 * id", which it cannot ask.
			 */
			blend: {
				kind: 'enum',
				label: 'Layer blend',
				default: DEFAULT_BLEND,
				options: BLEND_MODES,
				presentation: 'chips',
				animate: 'step'
			},
			rainbow: { kind: 'boolean', label: 'Hue flow', default: false, animate: 'step' },
			rainbowSpeed: {
				kind: 'number',
				label: 'Hue cycle',
				default: 18,
				min: 2,
				max: 60,
				step: 1,
				showWhen: { key: 'rainbow', values: ['true'] }
			},
			strength: {
				kind: 'number',
				label: 'Opacity',
				default: 1,
				min: 0,
				max: 1,
				step: 0.05,
				animate: 'lerp'
			},
			cell: { kind: 'number', label: 'Floor cell', default: 34, min: 12, max: 96, step: 2 },
			/**
			 * A composition authored in the Backdrop Studio, as JSON.
			 *
			 * `textarea` because there is no array kind — this is the one place the
			 * scalar-only PropDef vocabulary is worked around, and it is worked
			 * around by serialising rather than by adding a kind. Empty means "use
			 * `preset`"; the studio writes it on Apply. Not animatable: a cue that
			 * swapped an entire composition mid-beat would be a re-layout, not a
			 * transition.
			 */
			strips: { kind: 'textarea', label: 'Composition JSON', default: '', animate: 'none' },
			/**
			 * Per-family knobs from the studio, as `{ styles, params }` JSON.
			 *
			 * The same workaround `strips` uses, for the same reason: Ash Drift's
			 * grain scale and Long Scan's hatch angle are per-LAYER values, and a
			 * scalar prop cannot be keyed by which layer it belongs to. Empty means
			 * every family renders on its own defaults.
			 */
			layers: { kind: 'textarea', label: 'Layer knobs (JSON)', default: '', animate: 'none' }
		}
	},
	{
		id: 'StatStrip',
		embeddable: true,
		label: 'Stat Strip',
		category: 'Display',
		defaultW: 420,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			items: {
				kind: 'textarea',
				label: 'Items (JSON)',
				default:
					'[{"value":"12","label":"Agents"},{"value":"3","label":"Blocked","color":"danger"},{"value":"1","label":"Observing","color":"warn"}]'
			},
			density: {
				kind: 'enum',
				label: 'Density',
				default: 'default',
				options: ['default', 'compact', 'inline', 'band']
			}
		}
	},
	{
		id: 'StatTile',
		embeddable: true,
		label: 'Stat Tile',
		category: 'Display',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			label: { kind: 'text', label: 'Label', default: 'EVENTS' },
			value: { kind: 'text', label: 'Value', default: '1,284' },
			sub: { kind: 'text', label: 'Sub-label', default: '↑ 12% vs last week' },
			subVariant: {
				kind: 'enum',
				label: 'Sub variant',
				default: 'up',
				options: ['up', 'down', 'neutral']
			},
			mono: { kind: 'boolean', label: 'Monospace value', default: false }
		}
	},
	{
		id: 'CountUp',
		embeddable: true,
		label: 'Count Up',
		category: 'Display',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			value: { kind: 'number', label: 'Value', default: 1284, min: 0, max: 1000000, step: 1 },
			duration: { kind: 'number', label: 'Duration (ms)', default: 900, min: 0, max: 5000, step: 50 },
			decimals: { kind: 'number', label: 'Decimals', default: 0, min: 0, max: 4, step: 1 },
			separator: { kind: 'boolean', label: 'Thousands separator', default: true },
			prefix: { kind: 'text', label: 'Prefix', default: '' },
			suffix: { kind: 'text', label: 'Suffix', default: '' },
			mono: { kind: 'boolean', label: 'Monospace', default: true }
		}
	},
	{
		id: 'PostureVerdict',
		embeddable: true,
		label: 'Posture Verdict',
		category: 'Display',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			value: { kind: 'number', label: 'Coverage', default: 82, min: 0, max: 100, step: 1 },
			unit: { kind: 'text', label: 'Unit', default: '%' },
			prefix: { kind: 'text', label: 'Prefix', default: 'You have assurance on' },
			suffix: { kind: 'text', label: 'Suffix', default: 'of your critical third-party risk' }
		}
	},
	{
		id: 'ProgressBar',
		embeddable: true,
		label: 'Progress Bar',
		category: 'Display',
		defaultW: 300,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			type: {
				kind: 'enum',
				label: 'Type',
				default: 'linear',
				options: ['linear', 'radial', 'stepped', 'stacked']
			},
			variant: {
				kind: 'enum',
				label: 'Variant',
				default: 'accent',
				options: ['default', 'accent', 'success', 'warn', 'error']
			},
			value: { kind: 'number', label: 'Value', default: 65, min: 0, max: 100, step: 1 },
			max: { kind: 'number', label: 'Max', default: 100, min: 1, max: 1000, step: 1 },
			label: { kind: 'text', label: 'Label', default: 'Progress' },
			size: { kind: 'enum', label: 'Size', default: 'md', options: ['sm', 'md', 'lg'] },
			showPercent: { kind: 'boolean', label: 'Show percent', default: true },
			indeterminate: { kind: 'boolean', label: 'Indeterminate', default: false }
		}
	},
	{
		id: 'RadialProgress',
		embeddable: true,
		label: 'Radial Progress',
		category: 'Display',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			value: { kind: 'number', label: 'Value', default: 72, min: 0, max: 100, step: 1 },
			size: { kind: 'number', label: 'Diameter (px)', default: 80, min: 40, max: 200, step: 4 },
			variant: {
				kind: 'enum',
				label: 'Variant',
				default: 'accent',
				options: ['default', 'accent', 'success', 'warn', 'error']
			},
			label: { kind: 'text', label: 'Center label', default: 'SCORE' },
			showPercent: { kind: 'boolean', label: 'Show percent', default: true },
			indeterminate: { kind: 'boolean', label: 'Indeterminate', default: false }
		}
	},
	{
		id: 'SteppedProgress',
		embeddable: true,
		label: 'Stepped Progress',
		category: 'Display',
		defaultW: 320,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			steps: {
				kind: 'text',
				label: 'Steps (comma-sep labels or count)',
				default: 'ASSESS,SCAN,ANALYZE,REPORT'
			},
			current: { kind: 'number', label: 'Current step', default: 2, min: 0, max: 20, step: 1 },
			stepStyle: {
				kind: 'enum',
				label: 'Style',
				default: 'blocks',
				options: ['blocks', 'ticks', 'dots']
			},
			variant: {
				kind: 'enum',
				label: 'Variant',
				default: 'accent',
				options: ['default', 'accent', 'success', 'warn', 'error']
			},
			label: { kind: 'text', label: 'Label', default: 'Assessment progress' },
			showCount: { kind: 'boolean', label: 'Show count', default: false }
		}
	},
	{
		id: 'StackedBar',
		embeddable: true,
		label: 'Stacked Bar',
		category: 'Display',
		defaultW: 320,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			label: { kind: 'text', label: 'Label', default: 'Risk breakdown' },
			size: { kind: 'enum', label: 'Size', default: 'md', options: ['sm', 'md', 'lg'] },
			showLegend: { kind: 'boolean', label: 'Show legend', default: true },
			segments: {
				kind: 'textarea',
				label: 'Segments (JSON array)',
				default:
					'[{"label":"Critical","value":12,"variant":"error"},{"label":"High","value":28,"variant":"warn"},{"label":"Medium","value":45,"variant":"accent"},{"label":"Low","value":15,"variant":"success"}]'
			}
		}
	},
	{
		id: 'PanelLoading',
		label: 'Panel Loading',
		category: 'Display',
		defaultW: 300,
		defaultH: 120,
		resizable: true,
		placeable: true,
		props: {}
	},
	{
		id: 'Ticker',
		embeddable: true,
		label: 'Ticker',
		category: 'Display',
		defaultW: 480,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			items: {
				kind: 'textarea',
				label: 'Items (one per line)',
				default:
					'SOC 2 TYPE II\nISO 27001 · 27017 · 27018\nSPF · DKIM · DMARC\nPHISHING SIMULATIONS\nDNS FILTERING\nPENETRATION TESTING\nRISK REGISTERS\nVENDOR RISK MANAGEMENT'
			},
			speed: { kind: 'number', label: 'Speed (s)', default: 30, min: 5, max: 120, step: 5 },
			separator: { kind: 'text', label: 'Separator', default: '●' },
			bordered: { kind: 'boolean', label: 'Bordered', default: true }
		}
	},
	{
		id: 'ConsensusBar',
		embeddable: true,
		label: 'Consensus Bar',
		category: 'Display',
		defaultW: 280,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			pct: { kind: 'number', label: 'Percentage', default: 72, min: 0, max: 100, step: 1 },
			label: { kind: 'text', label: 'Label', default: 'Threat consensus' }
		}
	},
	{
		id: 'FileTree',
		embeddable: true,
		label: 'File Tree',
		category: 'Display',
		defaultW: 320,
		defaultH: 400,
		resizable: true,
		placeable: false,
		props: {}
	},
	{
		id: 'RecordList',
		label: 'Record List',
		category: 'Display',
		defaultW: 480,
		defaultH: 0,
		resizable: true,
		placeable: false,
		props: {},
		hooks: [{ name: 'list', kind: 'move', description: 'A list of records that is not a table: rows or cards, maybe grouped under headings. Read up to 200 items as plain records; select opens an item by its index (or expands its detail) when items are clickable.', moves: ['read', 'select', 'point'], params: { item: { type: 'number' } }, significance: 2, anchor: true }]
	},
	{
		id: 'FilterToolbar',
		label: 'Filter Toolbar',
		category: 'Display',
		defaultW: 720,
		defaultH: 0,
		resizable: true,
		placeable: false,
		props: {},
		hooks: [{ name: 'search', kind: 'move', description: 'The search box over a list. Read the text and result count; filter sets the text.', moves: ['read', 'filter', 'point'], params: { text: { type: 'string', max: 200 } }, significance: 1, anchor: true }]
	},
	{
		id: 'TablePager',
		label: 'Table Pager',
		category: 'Display',
		defaultW: 480,
		defaultH: 0,
		resizable: true,
		placeable: false,
		props: {}
	},
	{
		id: 'BulkActionBar',
		label: 'Bulk Action Bar',
		category: 'Display',
		defaultW: 640,
		defaultH: 0,
		resizable: true,
		placeable: false,
		props: {}
	},
	{
		id: 'LogRow',
		embeddable: true,
		label: 'Log Row',
		category: 'Display',
		defaultW: 500,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			ts: { kind: 'text', label: 'Timestamp', default: '12:04:33' },
			level: { kind: 'enum', label: 'Level', default: 'info', options: ['info', 'warn', 'err', 'ok'] },
			message: { kind: 'text', label: 'Message', default: 'Agent mesh initialized successfully' }
		}
	},
	{
		id: 'CodeBlock',
		embeddable: true,
		label: 'Code Block',
		category: 'Display',
		defaultW: 480,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			title: { kind: 'text', label: 'Title', default: 'example' },
			code: {
				kind: 'textarea',
				label: 'Code',
				default: '<!-- a component -->\n<Button variant="primary" onclick={save}>\n\tSave\n</Button>'
			}
		}
	},
	{
		id: 'ConfigBlock',
		embeddable: true,
		label: 'Config Block',
		category: 'Display',
		defaultW: 340,
		defaultH: 160,
		resizable: true,
		placeable: true,
		props: {
			yaml: {
				kind: 'textarea',
				label: 'YAML',
				default:
					'agent:\n  name: threat-scraper\n  mode: passive\n  enabled: true\n  interval: 30s'
			}
		}
	},
	{
		id: 'Sparkline',
		embeddable: true,
		label: 'Sparkline',
		category: 'Display',
		defaultW: 180,
		defaultH: 60,
		resizable: true,
		placeable: true,
		props: {
			data: {
				kind: 'text',
				label: 'Data (comma-separated)',
				default: '10,24,18,42,30,55,47,62,58,71'
			},
			color: { kind: 'text', label: 'Color', default: 'var(--accent)' },
			width: { kind: 'number', label: 'Width (px)', default: 160, min: 40, max: 600, step: 10 },
			height: { kind: 'number', label: 'Height (px)', default: 60, min: 20, max: 200, step: 5 }
		}
	},
	{
		id: 'PeerCard',
		embeddable: true,
		label: 'Peer Card',
		category: 'Display',
		defaultW: 280,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			name: { kind: 'text', label: 'Name', default: 'threat-scraper-01' },
			id: { kind: 'text', label: 'ID', default: '10.0.0.12:4317' },
			latency: { kind: 'text', label: 'Latency', default: '4 ms' },
			// Real colour VALUES rather than token names, so the swatches paint what
			// they set. Costs free-text entry on this one prop; buys a palette you
			// read by looking instead of by parsing hex.
			color: {
				kind: 'enum',
				label: 'Color',
				default: '#5FEAD5',
				presentation: 'swatches',
				options: ['#5FEAD5', '#4ADE80', '#38BDF8', '#C4A8FF', '#FB7185', '#FDBA74', '#FCD34D', '#94A3B8']
			}
		}
	},
	{
		id: 'AgentMark',
		embeddable: true,
		label: 'Agent Mark',
		category: 'Display',
		defaultW: 40,
		defaultH: 40,
		resizable: false,
		placeable: true,
		props: {
			mode: {
				kind: 'enum',
				label: 'Mode',
				default: 'language',
				options: MODES.map((m) => m.key)
			},
			line: {
				kind: 'enum',
				label: 'Line',
				default: 'live',
				options: ['connecting', 'live', 'resuming', 'closed']
			},
			size: { kind: 'number', label: 'Size', default: 32, min: 16, max: 96, step: 2 }
		}
	},
	{
		id: 'Timeline',
		embeddable: true,
		label: 'Timeline',
		category: 'Display',
		defaultW: 300,
		defaultH: 200,
		resizable: true,
		placeable: true,
		props: {
			variant: { kind: 'enum', label: 'Variant', default: 'rail', options: ['rail', 'feed'] },
			events: {
				kind: 'textarea',
				label: 'Events (JSON array)',
				default:
					'[{"when":"2025-01-14","title":"Agent deployed","desc":"Threat scraper initialized","major":true},{"when":"2025-01-15","title":"First scan completed"},{"when":"2025-01-16","title":"Alert triggered","desc":"Anomalous traffic detected","major":true}]'
			}
		},
		hooks: [{ name: 'timeline', kind: 'read', description: 'A history of events. Read up to 200 as plain records (when, title, subject, change).', moves: ['read', 'point'], significance: 1, anchor: true }]
	},
	{
		id: 'DataTable',
		embeddable: true,
		label: 'Data Table',
		category: 'Display',
		defaultW: 380,
		defaultH: 240,
		resizable: true,
		placeable: true,
		props: {
			variant: { kind: 'enum', label: 'Variant', default: 'kv', options: ['kv', 'table'] },
			flush: { kind: 'boolean', label: 'Flush (no frame)', default: false },
			rows: {
				kind: 'textarea',
				label: 'KV Rows (key: value, one per line)',
				default:
					'Vendor: Armornet\nStatus: Active\nLast scan: 2 hours ago\nRisk score: Low\nFramework: SOC 2 Type II',
				showWhen: { key: 'variant', values: ['kv'] }
			},
			columns: {
				kind: 'textarea',
				label: 'Columns (JSON array)',
				default:
					'[{"key":"name","header":"Name"},{"key":"status","header":"Status"},{"key":"score","header":"Score"}]',
				showWhen: { key: 'variant', values: ['table'] }
			},
			tableRows: {
				kind: 'textarea',
				label: 'Rows (JSON array)',
				default:
					'[{"name":"threat-scraper","status":"active","score":"94"},{"name":"dep-analyzer","status":"active","score":"87"},{"name":"core-agent","status":"degraded","score":"62"}]',
				showWhen: { key: 'variant', values: ['table'] }
			}
		},
		hooks: [{ name: 'table', kind: 'move', description: 'A table of rows. Read its columns and up to 200 rows; select opens a row by its index when rows are clickable.', moves: ['read', 'select', 'point'], params: { row: { type: 'number' } }, significance: 2, anchor: true }]
	},
	{
		id: 'Chart',
		embeddable: true,
		label: 'Chart',
		category: 'Display',
		defaultW: 480,
		defaultH: 220,
		resizable: true,
		placeable: true,
		props: {
			type: {
				kind: 'enum',
				label: 'Chart type',
				default: 'line',
				options: ['line', 'grouped-bar', 'stacked-bar', 'scatter', 'pie', 'radar', 'heatmap', 'candlestick', 'gauge']
			}
		}
	},
	{
		id: 'DonutChart',
		embeddable: true,
		label: 'Donut Chart',
		category: 'Display',
		defaultW: 320,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			title:       { kind: 'text',   label: 'Title',        default: 'Data Exposure' },
			centerLabel: { kind: 'text',   label: 'Center label', default: 'Total' },
			countLabel:  { kind: 'text',   label: 'Count label',  default: 'Count' },
			caption:     { kind: 'text',   label: 'Caption',      default: '' },
		}
	},
	{
		id: 'TerminalBlock',
		embeddable: true,
		label: 'Terminal Block',
		category: 'Display',
		defaultW: 480,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			title: { kind: 'text', label: 'Window title', default: 'agent.yaml' },
			content: {
				kind: 'textarea',
				label: 'Content',
				default: 'agent:\n  name: threat-scraper\n  mode: passive\n  enabled: true'
			}
		}
	},
	{
		id: 'CollapsibleStack',
		embeddable: true,
		label: 'Collapsible Stack',
		category: 'Display',
		defaultW: 520,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			stackRows: {
				kind: 'textarea',
				label: 'Rows (JSON array)',
				default:
					'[{"glyph":"shield-alert","label":"No deletion schedule for PII event streams","body":"Answered \\"no\\"; the scale needs \\"yes\\".","trailing":"46d","accent":"#FB7185"},{"glyph":"alert-triangle","label":"Revocation SLA is 5 business days, not 24 hours","trailing":"52d"}]'
			}
		}
	},
	{
		id: 'FaqAccordion',
		embeddable: true,
		label: 'FAQ Accordion',
		category: 'Display',
		defaultW: 560,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			items: {
				kind: 'textarea',
				label: 'Items (JSON array)',
				default:
					'[{"q":"What is SOC 2?","a":"SOC 2 is a security framework developed by the AICPA."},{"q":"How long does certification take?","a":"Typically 3-6 months depending on your readiness posture."}]'
			}
		}
	},

	// ── Assessment components ─────────────────────────────────────────────────
	{
		id: 'SegmentGroup',
		label: 'Segment Group',
		category: 'Display',
		defaultW: 320,
		defaultH: 44,
		resizable: false,
		placeable: true,
		props: {
			options: {
				kind: 'textarea',
				label: 'Options (JSON)',
				default: '[{"value":"yes","label":"Yes"},{"value":"partial","label":"Partial"},{"value":"no","label":"No"}]'
			},
			value: { kind: 'text', label: 'Selected value', default: '' },
			size: { kind: 'enum', label: 'Size', default: 'md', options: ['md', 'sm'] }
		}
	},
	{
		id: 'RadioList',
		label: 'Radio List',
		category: 'Display',
		defaultW: 280,
		defaultH: 100,
		resizable: true,
		placeable: true,
		props: {
			options: {
				kind: 'textarea',
				label: 'Options (JSON)',
				default: '[{"value":"soc2","label":"SOC 2 Type II"},{"value":"iso27001","label":"ISO 27001"},{"value":"hipaa","label":"HIPAA"},{"value":"none","label":"None of the above"}]'
			},
			value: { kind: 'text', label: 'Selected value', default: '' }
		}
	},
	{
		id: 'CheckboxList',
		label: 'Checkbox List',
		category: 'Display',
		defaultW: 280,
		defaultH: 100,
		resizable: true,
		placeable: true,
		props: {
			options: {
				kind: 'textarea',
				label: 'Options (JSON)',
				default: '[{"value":"soc2","label":"SOC 2 Type II"},{"value":"iso27001","label":"ISO 27001"},{"value":"hipaa","label":"HIPAA"}]'
			},
			selected: {
				kind: 'textarea',
				label: 'Selected values (JSON)',
				default: '[]'
			}
		}
	},
	{
		id: 'StepSwitcher',
		label: 'Step Switcher',
		category: 'Display',
		defaultW: 180,
		defaultH: 32,
		resizable: true,
		placeable: true,
		props: {
			options: {
				kind: 'textarea',
				label: 'Options (JSON)',
				default:
					'[{"value":"low","label":"Low"},{"value":"medium","label":"Medium"},{"value":"high","label":"High"},{"value":"critical","label":"Critical"}]'
			},
			value: { kind: 'text', label: 'Selected value', default: 'medium' },
			label: { kind: 'text', label: 'Accessible label', default: 'Impact' },
			wrap: { kind: 'boolean', label: 'Wrap at the ends', default: false },
			variant: { kind: 'enum', label: 'Variant', default: 'inline', options: ['inline', 'tile'] },
			caption: { kind: 'text', label: 'Caption (tile)', default: '' }
		}
	},
	{
		id: 'HexShield',
		embeddable: true,
		label: 'Hex Shield',
		category: 'Display',
		defaultW: 320,
		defaultH: 320,
		resizable: true,
		placeable: true,
		props: {
			layers: { kind: 'number', label: 'Layers', default: 4, min: 1, max: 20, step: 1 },
			plates: { kind: 'number', label: 'Plates', default: 19, min: 1, max: 100, step: 1 },
			active: { kind: 'boolean', label: 'Active', default: true }
		}
	},

	// ── Brand marks ─────────────────────────────────────────────────────────────
	// All of them are sized by their own `size` prop rather than by the box, so they
	// are not resizable — dragging the frame would leave the art behind.
	{
		id: 'ArmornetLogo',
		embeddable: true,
		label: 'Armornet Logo',
		category: 'Display',
		defaultW: 120,
		defaultH: 120,
		resizable: false,
		placeable: true,
		props: {
			size: { kind: 'number', label: 'Size', default: 64, min: 16, max: 320, step: 4 },
			color: { kind: 'text', label: 'Colour', default: 'var(--accent)' },
			variant: { kind: 'enum', label: 'Variant', default: 'outline', options: ['outline', 'filled'] },
			innerWall: { kind: 'boolean', label: 'Inner wall', default: true },
			glow: { kind: 'boolean', label: 'Glow', default: true }
		}
	},
	{
		id: 'ArmornetFace',
		label: 'Armornet Face',
		category: 'Display',
		defaultW: 120,
		defaultH: 120,
		resizable: false,
		placeable: true,
		props: {
			size: { kind: 'number', label: 'Size', default: 64, min: 16, max: 320, step: 4 },
			expression: {
				kind: 'enum',
				label: 'Expression',
				default: 'thinking',
				options: ['happy', 'sad', 'talking', 'thinking', 'breathe', 'shimmer', 'relay', 'deep']
			},
			once: { kind: 'boolean', label: 'Once', default: false },
			glow: { kind: 'boolean', label: 'Glow', default: true }
		}
	},
	{
		id: 'ArmornetCrestChrome',
		label: 'Armornet Crest — Chrome',
		category: 'Display',
		defaultW: 240,
		defaultH: 260,
		resizable: false,
		placeable: true,
		props: {
			size: { kind: 'number', label: 'Size', default: 192, min: 48, max: 320, step: 4 },
			glow: { kind: 'boolean', label: 'Bloom', default: true },
			bloom: { kind: 'number', label: 'Bloom amount', default: 1, min: 0, max: 1, step: 0.05 },
			traces: { kind: 'boolean', label: 'Etched traces', default: true },
			rim: { kind: 'boolean', label: 'Inner rim', default: true },
			emboss: { kind: 'boolean', label: 'Cast shadow', default: true },
			tethers: { kind: 'boolean', label: 'Wall struts', default: false },
			breakout: { kind: 'number', label: 'Breakout', default: 0, min: 0, max: 1, step: 0.02 }
		}
	},
	{
		id: 'CanvasEdge',
		label: 'Canvas Edge',
		category: 'Display',
		defaultW: 300,
		defaultH: 160,
		resizable: true,
		placeable: true,
		props: {
			style: {
				kind: 'enum',
				label: 'Style',
				default: 'energy',
				options: ['energy', 'pulse', 'dashed', 'degraded', 'blocked', 'latent', 'scanning', 'encrypted']
			},
			dataType: {
				kind: 'enum',
				label: 'Data type',
				default: 'query',
				options: ['query', 'config', 'feed', 'verdict', 'lifecycle', 'intercept'],
				showWhen: { key: 'style', values: ['energy'] }
			},
			showGrid: { kind: 'boolean', label: 'Show grid', default: false }
		}
	},
	{
		// Sized by its own `size` prop, like the brand marks above — the art does
		// not follow the frame, so dragging the frame would leave it behind.
		id: 'PieceCrest',
		label: 'Piece Crest',
		category: 'Display',
		defaultW: 80,
		defaultH: 80,
		resizable: false,
		placeable: true,
		props: {
			// Read off the catalogue, never restated. A building added in
			// `pieces-civic.ts` has to appear in this menu without anybody
			// remembering that this menu exists.
			piece: {
				kind: 'enum',
				label: 'Piece',
				default: 'house',
				options: PIECE_KEYS
			},
			size: { kind: 'number', label: 'Size', default: 46, min: 16, max: 240, step: 2 },
			color: { kind: 'text', label: 'Colour', default: 'var(--accent)' },
			offline: { kind: 'boolean', label: 'Offline', default: false }
		}
	},

	// ── Chat components ──────────────────────────────────────────────────────────
	{
		id: 'ChatMessage',
		label: 'Chat Message',
		category: 'Display',
		defaultW: 280,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			role: {
				kind: 'enum',
				label: 'Role',
				default: 'assistant',
				options: ['user', 'assistant', 'system']
			},
			content: {
				kind: 'textarea',
				label: 'Content',
				default: 'How can I help you design this feature?'
			}
		}
	},
	{
		id: 'ChatThread',
		label: 'Chat Thread',
		category: 'Display',
		defaultW: 320,
		defaultH: 480,
		resizable: true,
		placeable: true,
		props: {
			placeholder: {
				kind: 'text',
				label: 'Placeholder',
				default: 'Describe what you want to build…'
			},
			disabled: { kind: 'boolean', label: 'Disabled', default: false }
		}
	},
	{
		id: 'ChatParts',
		label: 'Chat Parts',
		category: 'Display',
		defaultW: 340,
		defaultH: 0,
		resizable: true,
		placeable: true,
		props: {
			parts: {
				kind: 'textarea',
				label: 'Parts (JSON)',
				default:
					'[{"kind":"text","body":"Their SOC 2 report is current until 2027-01-31."},{"kind":"task","taskId":"t-8f2c","mode":"github","title":"File a renewal request","state":"working"}]'
			}
		}
	},

	// ── Actions & toolbar ───────────────────────────────────────────────────────
	{
		id: 'ActionsMenu',
		label: 'Actions Menu',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			placement: {
				kind: 'enum',
				label: 'Placement',
				default: 'bottom-end',
				// A preference, not an instruction — the side flips when the
				// preferred one has no room. Listed so the builder can express the
				// preference, not because picking one pins it.
				options: ['bottom-end', 'bottom-start', 'top-end', 'top-start']
			},
			disabled: { kind: 'boolean', label: 'Disabled', default: false },
			autoDismiss: { kind: 'boolean', label: 'Auto-dismiss when idle', default: false }
		}
	},
	{
		id: 'ExportMenu',
		label: 'Export Menu',
		category: 'Primitives',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: true,
		props: {
			disabled: { kind: 'boolean', label: 'Disabled', default: false }
		}
	},
	{
		id: 'IconToolbar',
		label: 'Icon Toolbar',
		category: 'Layout',
		defaultW: 44,
		defaultH: 280,
		resizable: true,
		placeable: true,
		props: {
			orientation: {
				kind: 'enum',
				label: 'Orientation',
				default: 'vertical',
				options: ['vertical', 'horizontal']
			}
		}
	},

	// ── Overlay components (placeable: false — triggered via Button/IconButton) ──
	{
		id: 'SelectionModal',
		label: 'Selection Modal',
		category: 'Layout',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: false,
		props: {}
	},
	{
		id: 'NavDrawer',
		label: 'Nav Drawer',
		category: 'Layout',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: false,
		props: {}
	},
	{
		id: 'NodeDrawer',
		label: 'Node Drawer',
		category: 'Display',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: false,
		props: {}
	},
	{
		id: 'AlertBlade',
		label: 'Alert Blade',
		category: 'Display',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: false,
		props: {}
	},
	{
		id: 'EntityOverviewTab',
		label: 'Entity Overview Tab',
		category: 'Display',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: false,
		props: {}
	},
	{
		id: 'OverviewDrawer',
		label: 'Overview Drawer',
		category: 'Display',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: false,
		props: {}
	},
	{
		id: 'IncidentDrawer',
		label: 'Incident Drawer',
		category: 'Display',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: false,
		props: {}
	},
	{
		id: 'SheetDrawer',
		label: 'Sheet Drawer',
		category: 'Display',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: false,
		props: {},
		hooks: [{ name: 'drawer', kind: 'read', description: 'An open side sheet: part of what the person is looking at.', moves: ['read', 'point'], significance: 1, anchor: true }]
	},
	{
		id: 'VerdictLogTab',
		label: 'Verdict Log Tab',
		category: 'Display',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: false,
		props: {}
	},
	{
		id: 'EventLogTab',
		label: 'Event Log Tab',
		category: 'Display',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: false,
		props: {}
	},

	// ── Storyboard ──────────────────────────────────────────────────────────────
	// The hand-drawn storyboard pieces (StoryboardFrame, SwimLane, …) are not
	// here: a builder storyboard is real frames in the filmstrip
	// (`storyboard.svelte.ts`), and a drawn picture of a screen next to the
	// screen itself is the duplicate it replaced.
	{
		// The one registry entry whose prop is a NAME rather than content: a
		// document cannot carry a scene, so it names one from `scene/catalogue.ts`.
		// Embeddable despite being canvas-bound — it takes no input, and the fence
		// chooses among compiled-in scenes rather than describing one.
		id: 'ScenePlayer',
		label: 'Scene Replay',
		category: 'Storyboard',
		defaultW: 640,
		defaultH: 360,
		resizable: true,
		placeable: true,
		embeddable: true,
		props: {
			scene: {
				kind: 'enum',
				label: 'Scene',
				default: SCENE_IDS[0],
				options: SCENE_IDS,
				animate: 'none'
			},
			// Loop off: an animation cycling forever beside prose is a reading
			// problem. Autoplay on because ScenePlayer has no play control — off
			// would leave a first frame with no way to start it.
			autoplay: { kind: 'boolean', label: 'Autoplay', default: true },
			loop: { kind: 'boolean', label: 'Loop', default: false },
			// Off beside a split walkthrough, where the steps already say it.
			captions: { kind: 'boolean', label: 'Captions', default: true },
			// One beat per split step; 0 plays the whole run.
			beat: { kind: 'number', label: 'Beat', default: 0 }
		}
	},

	// A 3D page's item (`scene3d.ts`). Not placeable: it is dropped from the 3D
	// palette onto the scene stage, never onto the 2D canvas. Its props are the
	// transform the inspector edits, in metres and degrees.
	{
		id: OBJECT3D,
		label: '3D Object',
		category: 'Display',
		defaultW: 0,
		defaultH: 0,
		resizable: false,
		placeable: false,
		props: {
			subject: {
				kind: 'enum',
				label: 'Subject',
				default: 'piece:house',
				// A model under two tags is listed twice.
				options: [...new Set(SUBJECTS.map((s) => s.id))]
			},
			// Millimetre steps: a printed figure is 15 cm tall in a scene.
			x: { kind: 'number', label: 'X (m)', default: 0, min: -60, max: 60, step: 0.001, section: 'TRANSFORM', animate: 'none' },
			z: { kind: 'number', label: 'Z (m)', default: 0, min: -60, max: 60, step: 0.001, animate: 'none' },
			lift: { kind: 'number', label: 'Lift (m)', default: 0, min: 0, max: 50, step: 0.001, animate: 'none' },
			yaw: { kind: 'number', label: 'Turn (°)', default: 0, min: -180, max: 180, step: 15, animate: 'none' },
			scale: { kind: 'number', label: 'Scale', default: 1, min: 0.05, max: 20, step: 0.05, animate: 'none' }
		}
	}
];

export const REGISTRY_MAP = new Map(REGISTRY.map((c) => [c.id, c]));

/** Every prop of a component at its registry default: what a fresh placement
 *  starts with, so a palette thumbnail matches what you actually get. */
export function defaultProps(meta: ComponentMeta | undefined): Record<string, unknown> {
	const out: Record<string, unknown> = {};
	if (meta) for (const [k, def] of Object.entries(meta.props)) out[k] = def.default;
	return out;
}
export const CATEGORIES = ['Primitives', 'Layout', 'Navigation', 'Display', 'Storyboard'] as const;
export type Category = (typeof CATEGORIES)[number];
