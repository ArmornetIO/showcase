<script lang="ts" module>
	import { SvelteSet } from 'svelte/reactivity';
	export type SheetDrawerSize = 'sm' | 'md' | 'lg' | 'xl';
	/** `scroll` — the sheet scrolls its body. `fill` — the body is a flex column
	 *  the child fills and scrolls itself (tables with sticky headers). */
	export type SheetDrawerBody = 'scroll' | 'fill';

	// ── Handoff between sheets ───────────────────────────────────────────────────
	// Sheets share one visual layer. When one replaces another — the vendor
	// register handing off to the vendor editor — the scrim never actually goes
	// away, so replaying the slide-in reads as "dismissed, then a second sheet
	// arrived" instead of "this panel changed what it is showing". A handoff is an
	// open that lands while another sheet is live, OR within a frame of one
	// closing: the two toggle in the same flush and effect order between sibling
	// components is not guaranteed, so neither check alone is sufficient.
	const HANDOFF_MS = 80;
	let liveSheets = 0;
	let lastClosedAt = -Infinity;
	// Open sheets, oldest first. A sheet can open another on top of itself (a
	// settings sheet opening a person editor); Escape belongs to the top one.
	const stack: symbol[] = [];
	// Reactive twin of `stack`, so chrome beside the sheet (the console's chat)
	// can rise over the scrim while one is open.
	const openSheets = new SvelteSet<symbol>();
	/** Whether any sheet is open. */
	export function sheetOpen(): boolean {
		return openSheets.size > 0;
	}
</script>

<script lang="ts">
	// ── SheetDrawer — the generic right-hand sheet ────────────────────────────────
	// The content-agnostic sibling of IncidentDrawer: same scrim, same slide-in
	// sheet, same Esc / scrim-click dismissal — but the body is yours. Reach for it
	// when a surface needs a *working* panel (a register, a form, a queue) rather
	// than a centred Modal that steals the whole viewport.
	//
	// Layout contract: the header is pinned and the body scrolls, so a table dropped
	// in here keeps its own sticky chrome instead of pushing the close button off
	// screen. `actions` sits in the header rail for controls that belong to the
	// sheet as a whole (New / Import / Refresh); `footer` pins under the body.
	import { getContext, type Snippet } from 'svelte';
	import { instanceKey, registerHook } from '../../agent/hooks.svelte.js';
	import Icon from '../../icons/Icon.svelte';
	import type { BreadcrumbItem } from '../../navigation/Breadcrumbs.svelte';

	interface Props {
		open: boolean;
		/** Sheet heading. */
		title: string;
		/** Small mono label above the title — what KIND of surface this is. */
		eyebrow?: string;
		/** Sheet width: sm 440 · md 640 · lg 900 · xl 1200 (all capped at 96vw). */
		size?: SheetDrawerSize;
		/** Who scrolls — the sheet (default) or the body's own child. */
		body?: SheetDrawerBody;
		/** Drop the body gutter so the content meets the sheet edges — for content
		 *  that IS the sheet (a table, a list) rather than sitting on it. */
		flush?: boolean;
		/** Whether Esc and a scrim click close the sheet. Set false for a sheet
		 *  holding unsaved work — a stray click shouldn't discard a long form; the
		 *  header close button still fires `onclose` so it stays escapable. */
		dismissible?: boolean;
		onclose: () => void;
		/** Controls pinned to the header rail, left of the close button. */
		actions?: Snippet;
		/** Sheet body — scrolls independently of the header. */
		children: Snippet;
		/** Pinned under the body, e.g. a save/cancel rail. */
		footer?: Snippet;
	}

	let {
		open,
		title,
		eyebrow,
		size = 'md',
		body = 'scroll',
		flush = false,
		dismissible = true,
		onclose,
		actions,
		children,
		footer
	}: Props = $props();

	// A host that draws page breadcrumbs as the full path (LayoutHeader's
	// 'layout-header-trail' context) gets the same path here, ending in this
	// sheet's own title, in place of the eyebrow. Hosts without one are unchanged.
	const hostTrail = getContext<(() => BreadcrumbItem[]) | undefined>('layout-header-trail');

	// An open sheet is part of what the person is looking at (the snapshot's focus).
	let sheetEl = $state<HTMLElement | null>(null);
	$effect(() => {
		if (!sheetEl || !open) return;
		const key = instanceKey('drawer', {}, sheetEl, title);
		return registerHook({
			id: `drawer:${key}`,
			decl: { name: 'drawer', kind: 'read', description: 'An open side sheet.', moves: ['read', 'point'] },
			summary: () => `${title} (open)`,
			read: () => ({ open, title, eyebrow }),
			element: () => sheetEl
		});
	});
	const trail = $derived(hostTrail?.() ?? []);

	// Resolved BEFORE the DOM update so the class is on the element's first frame —
	// set it afterwards and the entrance animation has already begun.
	let handoff = $state(false);
	$effect.pre(() => {
		if (open) handoff = liveSheets > 0 || performance.now() - lastClosedAt < HANDOFF_MS;
	});

	const me = Symbol();
	$effect(() => {
		if (!open) return;
		liveSheets += 1;
		stack.push(me);
		openSheets.add(me);
		return () => {
			openSheets.delete(me);
			stack.splice(stack.indexOf(me), 1);
			liveSheets -= 1;
			lastClosedAt = performance.now();
		};
	});
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key !== 'Escape' || !open || !dismissible || stack.at(-1) !== me) return;
		// A sheet is a working panel, so it routinely opens a <dialog> on top of
		// itself (an editor, a confirm). Those live in the top layer and handle
		// their own Escape — but the keydown still reaches window, which would
		// close the sheet out from under them. One Escape, one dismissal.
		if (document.querySelector('dialog[open]')) return;
		onclose();
	}}
/>

{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="scrim"
		class:sd-handoff={handoff}
		onclick={() => dismissible && onclose()}
		role="presentation"
	></div>
	<aside bind:this={sheetEl} class="drawer size-{size}" class:sd-handoff={handoff} aria-label={title}>
		<header class="sd-head">
			<div class="sd-titles">
				{#if trail.length}
					<nav class="sd-trail" aria-label="Breadcrumb">
						{#each trail as c, i (i)}<span>{c.label}</span><span class="sep" aria-hidden="true">/</span
							>{/each}<span class="here" aria-current="page">{title}</span>
					</nav>
				{:else if eyebrow}<span class="sd-eyebrow">{eyebrow}</span>{/if}
				<h2 class="sd-title">{title}</h2>
			</div>
			<div class="sd-rail">
				{#if actions}<div class="sd-actions">{@render actions()}</div>{/if}
				<button class="sd-close" onclick={onclose} aria-label="Close">
					<Icon name="x" size={18} strokeWidth={2} />
				</button>
			</div>
		</header>

		<div class="sd-body body-{body}" class:sd-flush={flush}>{@render children()}</div>

		{#if footer}
			<footer class="sd-foot">{@render footer()}</footer>
		{/if}
	</aside>
{/if}

<style>
	.scrim {
		position: fixed;
		inset: 0;
		background: var(--sheet-scrim, rgba(3, 6, 10, 0.55));
		backdrop-filter: blur(2px);
		/* Above AppShell's icon rail (45): an xl sheet at 96vw reaches under it on
		   a 1280px screen. Below the z-50 popovers. */
		z-index: 46;
		animation: sd-fade 160ms ease;
	}
	.drawer {
		/* A host restyles the sheet by setting these on an ancestor (they inherit
		   through a portal's wrapper): --sheet-scrim, --sheet-face,
		   --sheet-face-backdrop, --sheet-edge, --sheet-glow, and --sheet-head /
		   --sheet-head-backdrop for sticky chrome. Hooks rather than a variant prop,
		   so a console draft can try a look on one sheet and switch it off again.
		   The defaults are the sheet as it has always looked. */
		/* Published so flush content can paint its own sticky chrome (a table head)
		   in the sheet's colour instead of guessing at a card token and banding.
		   A pair, because a translucent face has no flat colour that matches it:
		   chrome over one takes the blur as well. */
		--sheet-surface: var(--sheet-head, #0b1017);
		--sheet-backdrop: var(--sheet-head-backdrop, none);
		position: fixed;
		top: 0;
		/* AppShell publishes the width held for chrome docked at its end (the
		   console's chat); the sheet opens beside it rather than over it. */
		right: var(--shell-reserve-end, 0px);
		bottom: 0;
		z-index: 47;
		display: flex;
		flex-direction: column;
		min-height: 0;
		background: var(--sheet-face, linear-gradient(160deg, #0b1017, #070b10));
		backdrop-filter: var(--sheet-face-backdrop, none);
		border-left: 1px solid var(--sheet-edge, var(--border));
		box-shadow: var(--sheet-glow, -24px 0 60px -20px rgba(0, 0, 0, 0.7));
		animation: sd-slide 200ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	/* Never under the shell's nav: AppShell publishes its column as --shell-start
	   (0 on mobile, where the nav is a top bar). Outside a shell it is unset. */
	.drawer {
		--sheet-max: calc(100vw - var(--shell-start, 0px) - var(--shell-reserve-end, 0px));
	}
	.size-sm {
		width: min(440px, 96vw, var(--sheet-max));
	}
	.size-md {
		width: min(640px, 96vw, var(--sheet-max));
	}
	.size-lg {
		width: min(900px, 96vw, var(--sheet-max));
	}
	.size-xl {
		width: min(1200px, 96vw, var(--sheet-max));
	}
	@keyframes sd-fade {
		from {
			opacity: 0;
		}
	}
	@keyframes sd-slide {
		from {
			transform: translateX(30px);
			opacity: 0;
		}
	}
	.sd-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		flex-shrink: 0;
		padding: 1.2rem 1.4rem 0.9rem;
		border-bottom: 1px solid var(--border);
	}
	.sd-titles {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		min-width: 0;
	}
	/* The page's trail, then this sheet: the same mono path the page header draws. */
	.sd-trail {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.45rem;
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.sd-trail .sep {
		opacity: 0.5;
	}
	.sd-trail .here {
		color: var(--accent);
	}
	.sd-eyebrow {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--fg-muted);
	}
	.sd-title {
		margin: 0;
		font-size: 1.05rem;
		font-weight: 600;
		color: var(--fg);
		line-height: 1.2;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	/* The rail can be a whole control bar, so it takes the room it needs and the
	   title truncates — but the close button never gets squeezed out of reach. */
	.sd-rail {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-width: 0;
	}
	.sd-actions {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;
	}
	.sd-close {
		display: flex;
		flex-shrink: 0;
		background: transparent;
		border: 1px solid var(--border);
		border-radius: var(--radius-control);
		padding: 5px;
		color: var(--fg-muted);
		cursor: pointer;
	}
	.sd-close:hover {
		color: var(--fg);
		border-color: var(--accent);
	}
	.sd-body {
		flex: 1;
		min-height: 0;
		padding: 1.1rem 1.4rem 1.6rem;
	}
	.body-scroll {
		overflow-y: auto;
	}
	/* The child owns the scroll — keep it boxed so a sticky table header sticks
	   to the sheet rather than sliding under the pinned header. */
	.body-fill {
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}
	.sd-flush {
		padding: 0;
	}

	/* Handoff — the panel is already on screen and staying put, so the shell holds
	   still and only the contents change over. Declared after .scrim/.drawer so it
	   wins on source order at equal specificity. */
	.sd-handoff {
		animation: none;
	}
	.sd-handoff .sd-head,
	.sd-handoff .sd-body,
	.sd-handoff .sd-foot {
		animation: sd-swap 140ms ease;
	}
	@keyframes sd-swap {
		from {
			opacity: 0;
		}
	}
	.sd-foot {
		flex-shrink: 0;
		padding: 0.9rem 1.4rem;
		border-top: 1px solid var(--border);
	}
</style>
