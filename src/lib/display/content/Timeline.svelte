<script lang="ts">
	/** What an event MEANS, as a colour. Absent reads as the neutral accent. */
	export type TimelineTone = 'ok' | 'warn' | 'bad' | 'info';

	/** How the same events are drawn.
	 *  - `rail`  — dot-and-connector history. Few events, read top to bottom.
	 *  - `feed`  — dense ticker rows with a tone bar and a right-aligned age.
	 *              For a live stream in a narrow column.
	 *  - `hud`   — `feed` at half the height: one line per event on hairlines,
	 *              the rail only on `major` rows, `group` dividers. For a feed
	 *              floating among HUD readouts, where every row lit is none lit. */
	export type TimelineVariant = 'rail' | 'feed' | 'hud';

	import { fly } from 'svelte/transition';
	import { untrack } from 'svelte';
	import { hookChanged, instanceKey, registerHook } from '../../agent/hooks.svelte.js';
	import Icon from '../../icons/Icon.svelte';
	import type { IconName } from '../../icons/Icon.svelte';

	export interface TimelineEvent {
		id?: string;
		/** Timestamp or age — the small dim text (above the title on `rail`,
		 *  right-aligned on `feed`). */
		when: string;
		/** The headline. With `subject` set this is the words BEFORE it.
		 *  IGNORED by `feed`, where the icon is the verb. */
		title: string;
		/** The thing acted on — the bright element of a `feed` row. */
		subject?: string;
		/** Words after the subject. `rail` only. */
		trail?: string;
		/** Second line — the "so what". On `feed` it is a fallback, rendered only
		 *  when neither `transition` nor `qualifiers` is set. */
		desc?: string;
		/** Dim trailing tokens after the subject. Tokens, never a sentence. */
		qualifiers?: string[];
		/** Occurrence multiplier for a collapsed streak. Rendered `×N` when > 1. */
		count?: number;
		/** Trailing emphasis glyph — a "medal" on an exceptional row. */
		accent?: IconName;
		/** A state change. `to` is the loudest thing on the row: a state change
		 *  means what it moved TO. */
		transition?: {
			from: string;
			to: string;
			/** Meaning of the DESTINATION. Overrides `tone` for the rail, the icon
			 *  and the `to` chip. */
			tone?: TimelineTone;
		};
		/** The verb, as a glyph. Never spell out what the icon already says. */
		icon?: IconName;
		/** Where the row goes for the full story. Makes it a link. */
		href?: string;
		/** Significant: a glowing dot on `rail`, a lit rail on `feed`. */
		major?: boolean;
		tone?: TimelineTone;
		/** `hud` only: a divider is drawn wherever this changes between rows. */
		group?: string;
	}

	interface TimelineProps {
		events: TimelineEvent[];
		variant?: TimelineVariant;
		/** Names the timeline for the org's agent; else its first event's title. */
		name?: string;
		/** `hud` and `feed`: one glowing rail down the list, each row's stretch in
		 *  its tone, with a pulse flowing top to bottom. */
		edge?: boolean;
	}

	let { events, variant = 'rail', name, edge = false }: TimelineProps = $props();

	// The org's agent reads the events as plain records, in the order drawn.
	const READ_CAP = 200;
	let rootEl = $state<HTMLElement | null>(null);
	let hookId = '';
	const box = () => (rootEl?.firstElementChild as HTMLElement | null) ?? null;
	$effect(() => {
		const el = box();
		if (!el) return;
		const key = instanceKey('timeline', { name }, el, events[0]?.title);
		hookId = `timeline:${key}`;
		return registerHook({
			id: hookId,
			decl: {
				name: 'timeline',
				kind: 'read',
				description: `A history of events, drawn as ${variant}.`,
				moves: ['read', 'point']
			},
			summary: () => `${key}: ${events.length} ${events.length === 1 ? 'event' : 'events'}`,
			read: () => ({
				count: events.length,
				events: events.slice(0, READ_CAP).map((e) => ({
					when: e.when,
					title: e.title,
					...(e.subject ? { subject: e.subject } : {}),
					...(e.trail ? { trail: e.trail } : {}),
					...(e.desc ? { desc: e.desc } : {}),
					...(e.transition ? { change: `${e.transition.from} → ${e.transition.to}` } : {}),
					...(e.qualifiers?.length ? { qualifiers: e.qualifiers } : {}),
					...((e.count ?? 0) > 1 ? { count: e.count } : {}),
					...(e.group ? { group: e.group } : {}),
					...(e.tone ? { tone: e.tone } : {})
				})),
				...(events.length > READ_CAP ? { cut: `first ${READ_CAP} of ${events.length}` } : {})
			}),
			element: box,
			apply: async () => ({ ok: true })
		});
	});
	$effect(() => {
		void events.length;
		untrack(() => hookId && hookChanged(hookId));
	});

	const TONE_COLOR: Record<TimelineTone, string> = {
		ok: '#34d399',
		warn: '#fbbf24',
		bad: '#fb7185',
		info: '#60a5fa'
	};
	const NEUTRAL = 'rgba(95,234,213,0.9)';
	// A transition's destination outranks the row's own tone — a rejection is not
	// "info" just because vendor bookkeeping usually is.
	const toneOf = (e: TimelineEvent) => e.transition?.tone ?? e.tone;
	const toneColor = (e: TimelineEvent) => {
		const t = toneOf(e);
		return t ? TONE_COLOR[t] : NEUTRAL;
	};
	// Hostile subjects (a package or domain that attacked us) wear the tone;
	// friendly ones (our vendor, our agent) stay bright neutral. Two allegiances,
	// no extra field.
	const subjectColor = (e: TimelineEvent) => {
		const t = toneOf(e);
		return t === 'bad' || t === 'warn' ? TONE_COLOR[t] : 'var(--fg)';
	};
	const keyOf = (e: TimelineEvent) => e.id ?? e.when + e.title + (e.subject ?? '');

	// Middle-ellipsis, not tail: npm scopes and Go module hosts are shared
	// prefixes, so tail-truncating renders @babel/plugin-transform-runtime and
	// @babel/plugin-transform-classes as the same string.
	const MAX_SUBJECT = 32;
	function midTruncate(s: string, max = MAX_SUBJECT): string {
		if (s.length <= max) return s;
		const head = Math.ceil((max - 1) * 0.6);
		return s.slice(0, head) + '…' + s.slice(s.length - (max - 1 - head));
	}

	// A streak count is a magnitude, not a figure to read off: "×45434" is six
	// characters of precision nobody wants in a 240px column.
	function compactCount(n: number): string {
		if (n < 1000) return String(n);
		if (n < 1_000_000) return (n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, '') + 'k';
		return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
	}
</script>

<div class="tl-root" bind:this={rootEl}>
{#if variant === 'hud'}
	<ul class="hud" class:tl-edged={edge}>
		{#each events as event, i (keyOf(event))}
			{#if event.group && event.group !== events[i - 1]?.group}
				<li class="hud-group">{event.group}</li>
			{/if}
			<!-- A row that arrives after mount slides in; the first row flashes its
			     tone so "streaming" is something you can see. -->
			<li
				class="hud-row"
				class:major={event.major}
				style:--tone={toneColor(event)}
				in:fly={{ x: -16, duration: 260 }}
			>
				<svelte:element this={event.href ? 'a' : 'div'} href={event.href} class="hud-link">
					{#if event.icon}<span class="hud-icon"><Icon name={event.icon} size={11} /></span>{/if}
					<span
						class="hud-subject"
						style:color={event.subject ? subjectColor(event) : 'var(--fg-muted)'}
						title={event.subject ?? event.title}>{midTruncate(event.subject ?? event.title)}</span
					>
					{#if event.transition}
						<span class="hud-to">→ {event.transition.to}</span>
					{:else if event.qualifiers?.length}
						<span class="hud-qual" title={event.qualifiers.join(' · ')}
							>{event.qualifiers.join(' · ')}</span
						>
					{/if}
				</svelte:element>
				{#if event.accent}<span class="hud-tone"><Icon name={event.accent} size={10} /></span>{/if}
				{#if (event.count ?? 0) > 1}
					<span class="hud-tone" title="{event.count} occurrences"
						>×{compactCount(event.count!)}</span
					>
				{/if}
				<span class="hud-when">{event.when}</span>
			</li>
		{/each}
	</ul>
{:else if variant === 'feed'}
	<!-- Feed: two lines per event on a tone rail — ⟨verb glyph⟩ TARGET on top, the
	     detail (a state change, or qualifier tokens) under it, with the streak and
	     age pinned right across both.
	     The verb is NEVER spelled: the glyph is the verb, and it leads every row so
	     it forms one column the eye runs down without reading.
	     EVERY ROW IS THE SAME HEIGHT — a ragged feed can't be scanned — so the row
	     is sized for two lines and a row with nothing to say on the second simply
	     centres the first. The detail owns its own line because sharing one with
	     the target meant whichever was `shrink-0` starved the other: agent names
	     were being squeezed to "v…" and "su" by their own qualifiers. -->
	<ul class="flex flex-col gap-1 m-0 p-0 list-none" class:tl-edged={edge}>
		{#each events as event (keyOf(event))}
			<!-- The rail carries severity as hue AND as brightness: a `major` row lights
			     up, so a block reads as louder than routine bookkeeping without
			     anyone reading a word. -->
			<li
				class="flex items-center gap-2 h-[42px] pl-2.5 pr-1 rounded-r border-l-2"
				style:--tone={toneColor(event)}
				style:border-color={edge
					? 'transparent'
					: event.major
					? toneColor(event)
					: `color-mix(in srgb, ${toneColor(event)} 50%, transparent)`}
			>
				<svelte:element
					this={event.href ? 'a' : 'div'}
					href={event.href}
					class="flex-1 min-w-0 flex flex-col justify-center gap-0.5 font-(family-name:--mono) no-underline
					       {event.href ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}"
				>
					<!-- Line 1: the verb glyph and what it happened to. -->
					<span class="flex items-center gap-1.5 min-w-0">
						{#if event.icon}
							<span class="shrink-0 flex" style:color={toneColor(event)}>
								<Icon name={event.icon} size={13} />
							</span>
						{/if}
						<span
							class="flex-1 min-w-0 truncate text-[0.74rem] font-semibold leading-tight"
							style:color={event.subject ? subjectColor(event) : 'var(--fg-muted)'}
							title={event.subject ?? event.title}
							>{midTruncate(event.subject ?? event.title)}</span
						>
						{#if event.accent}
							<span class="shrink-0 flex" style:color={toneColor(event)}>
								<Icon name={event.accent} size={10} />
							</span>
						{/if}
					</span>

					<!-- Line 2: the "so what", indented to sit under the target rather than
					     under the glyph column. -->
					{#if event.transition}
						<span class="flex items-center gap-1 pl-[19px] min-w-0">
							<!-- Where it came from recedes: it's context. -->
							<span class="shrink truncate text-[0.6rem] font-normal text-[var(--fg-muted)]"
								>{event.transition.from}</span
							>
							<span class="shrink-0 flex text-[var(--fg-dim)]"
								><Icon name="arrow-right" size={10} /></span
							>
							<!-- Where it LANDED is the payload — boldest, coloured by what it
							     means, and it never truncates. -->
							<span
								class="shrink-0 text-[0.68rem] font-bold tracking-wide"
								style:color={toneColor(event)}>{event.transition.to}</span
							>
						</span>
					{:else if event.qualifiers?.length}
						<span
							class="pl-[19px] text-[0.6rem] tracking-wide uppercase text-[var(--fg-muted)] truncate"
							title={event.qualifiers.join(' · ')}>{event.qualifiers.join(' · ')}</span
						>
					{:else if event.desc}
						<span
							class="pl-[19px] text-[0.6rem] text-[var(--fg-muted)] truncate"
							title={event.desc}>{event.desc}</span
						>
					{/if}
				</svelte:element>

				{#if (event.count ?? 0) > 1}
					<span
						class="shrink-0 font-(family-name:--mono) text-[0.6rem] tabular-nums opacity-75"
						style:color={toneColor(event)}
						title="{event.count} occurrences">×{compactCount(event.count!)}</span
					>
				{/if}
				<span class="shrink-0 font-(family-name:--mono) text-[0.6rem] text-[var(--fg-muted)] tabular-nums"
					>{event.when}</span
				>
			</li>
		{/each}
	</ul>
{:else}
	<div class="flex flex-col">
		{#each events as event, i (keyOf(event))}
			<div class="flex gap-[14px] relative">
				<!-- Rail: dot + connector line -->
				<div class="flex flex-col items-center shrink-0 w-[9px]">
					<span
						class="w-[9px] h-[9px] rounded-full bg-transparent shrink-0 mt-[3px] border transition-shadow duration-[150ms] ease-in-out"
						style:border-color={event.tone ? toneColor(event) : 'rgba(95,234,213,0.5)'}
						style:background={event.major || event.tone ? toneColor(event) : 'transparent'}
						style:box-shadow={event.major ? `0 0 8px ${toneColor(event)}` : 'none'}
					></span>
					{#if i < events.length - 1}
						<span
							class="flex-1 w-px bg-[linear-gradient(180deg,rgba(95,234,213,0.4),rgba(95,234,213,0.1))] mt-[4px]"
						></span>
					{/if}
				</div>
				<!-- Content -->
				<div class="flex flex-col gap-[2px] pb-[16px] min-w-0">
					<span class="font-(family-name:--mono) text-[10px] text-[var(--fg-dim)]">{event.when}</span>
					<span
						class="font-(family-name:--sans-brand) text-[14px] text-[var(--fg)] leading-[1.2]"
					>
						{event.title}{#if event.subject}&nbsp;<b
								class="font-semibold"
								style:color={toneColor(event)}>{event.subject}</b
							>{#if event.trail}&nbsp;{event.trail}{/if}{/if}
					</span>
					{#if event.desc}
						<span class="font-(family-name:--mono) text-[10px] text-[var(--fg-dim)]">{event.desc}</span>
					{/if}
				</div>
			</div>
		{/each}
	</div>
{/if}
</div>

<style>
	/* A wrapper only so the hook can find the drawn list; it draws nothing. */
	.tl-root {
		display: contents;
	}
	.hud {
		list-style: none;
		margin: 0;
		padding: 0;
		font-family: var(--mono);
	}
	.hud-group {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0.5rem 0 0.15rem;
		font-size: 0.5rem;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.hud-group:first-child {
		margin-top: 0;
	}
	.hud-group::after {
		content: '';
		flex: 1;
		height: 1px;
		background: var(--border);
	}
	.hud-row {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		height: 24px;
		padding: 0 0.25rem 0 0.4rem;
		border-left: 2px solid transparent;
		border-bottom: 1px solid color-mix(in srgb, var(--border) 50%, transparent);
	}
	.hud-row.major {
		border-left-color: var(--tone);
		background: linear-gradient(
			90deg,
			color-mix(in srgb, var(--tone) 14%, transparent),
			transparent 70%
		);
	}
	/* One rail down the whole list: each row lights its stretch of it in its tone,
	   the gaps between rows stay a dim hairline, and one pulse of light runs down
	   it top to bottom. */
	.tl-edged {
		position: relative;
	}
	.tl-edged::before,
	.tl-edged::after {
		content: '';
		position: absolute;
		left: 0;
		width: 2px;
		pointer-events: none;
	}
	.tl-edged::before {
		top: 0;
		bottom: 0;
		background: var(--border);
	}
	.tl-edged::after {
		z-index: 1;
		height: 3rem;
		top: -3rem;
		background: linear-gradient(
			180deg,
			transparent,
			color-mix(in srgb, var(--accent) 50%, white) 70%,
			transparent
		);
		box-shadow: 0 0 6px color-mix(in srgb, var(--accent) 60%, transparent);
		animation: hud-edge-flow 2.8s linear infinite;
	}
	@keyframes hud-edge-flow {
		to {
			top: 100%;
		}
	}
	.tl-edged > li:not(.hud-group) {
		position: relative;
		border-left-color: transparent;
	}
	/* -1px at the foot covers the row's hairline, so segments meet. */
	.tl-edged > li:not(.hud-group)::before {
		content: '';
		position: absolute;
		inset: 0 auto -1px -2px;
		width: 2px;
		background: var(--tone);
		box-shadow: 0 0 6px color-mix(in srgb, var(--tone) 50%, transparent);
	}
	@media (prefers-reduced-motion: reduce) {
		.tl-edged::after {
			display: none;
		}
	}
	.hud > .hud-row:first-child,
	.hud > .hud-group:first-child + .hud-row {
		animation: hud-land 1.6s ease-out;
	}
	@keyframes hud-land {
		from {
			box-shadow: inset 0 0 0 1px var(--tone);
			background-color: color-mix(in srgb, var(--tone) 22%, transparent);
		}
	}
	.hud-link {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: baseline;
		gap: 0.4rem;
		color: inherit;
		text-decoration: none;
	}
	a.hud-link:hover .hud-subject {
		text-decoration: underline;
	}
	/* A finger needs the whole row to be the link, not the one text line inside
	   a 24px row — that left a 14px strip to hit. */
	@media (pointer: coarse) {
		.hud-row {
			height: 36px;
		}
		.hud-link {
			align-self: stretch;
			align-items: center;
		}
	}
	.hud-icon {
		flex-shrink: 0;
		display: flex;
		align-self: center;
		color: var(--tone);
	}
	.hud-subject {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.66rem;
		font-weight: 600;
	}
	/* Qualifiers give way first; the subject and a transition's destination
	   are what the row is for. */
	.hud-qual,
	.hud-to {
		flex-shrink: 999;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.52rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.hud-to {
		flex-shrink: 0;
		font-weight: 700;
		color: var(--tone);
	}
	.hud-tone {
		flex-shrink: 0;
		display: flex;
		font-size: 0.58rem;
		font-variant-numeric: tabular-nums;
		color: var(--tone);
	}
	.hud-when {
		flex-shrink: 0;
		width: 2.2em;
		text-align: right;
		font-size: 0.56rem;
		font-variant-numeric: tabular-nums;
		color: var(--fg-dim);
	}
</style>
