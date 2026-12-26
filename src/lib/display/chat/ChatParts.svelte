<script lang="ts" module>
	import type { LineState } from '../entity/AgentMark.svelte';
	import type { MoveKind } from '../../agent/hooks.svelte';

	/** A move the agent made, or proposed, on the page. */
	export interface ChatMove {
		move: MoveKind;
		/** The hook it acts on, `table:repository`; absent for navigate and tour. */
		hook?: string;
		/** What it set or searched for, the page it went to, a point's label, a tour's name. */
		value?: string;
	}

	/** One voter in a yes/no fan-out. `resolved: false` means the vote was
	 *  dropped and its answer means nothing. */
	export interface ChatVote {
		voter: string;
		answer: boolean;
		resolved: boolean;
		latencyMs: number;
	}

	/** One piece of an agent's reply. A reply is a list of these, drawn in order. */
	export type ChatPart =
		| { kind: 'text'; body: string }
		| { kind: 'verdict'; question: string; votes: ChatVote[] }
		| {
				kind: 'task';
				taskId: string;
				/** The mode running it, drawn with its mark. */
				mode: string;
				title?: string;
				state: 'held' | 'working' | 'done' | 'failed';
				error?: string;
		  }
		| {
				/** Moves that change no data, run as the reply arrived. */
				kind: 'moves';
				moves: ChatMove[];
		  }
		| {
				/** Changes an agent proposed to the page. Nothing happens
				 *  until the operator presses Apply. */
				kind: 'proposal';
				id: string;
				changes: ChatMove[];
				state: ProposalState;
				/** Why it failed, went, or was refused. */
				reason?: string;
		  }
		| {
				/** A tour the agent composed, offered for keeping. Saved
				 *  only when the operator presses Save. */
				kind: 'save-tour';
				id: string;
				/** One line per step. */
				lines: string[];
				state: 'shown' | 'saved' | 'failed';
				reason?: string;
		  };

	export type SaveTourShare = 'me' | 'org';

	export type ProposalState = 'shown' | 'applied' | 'failed' | 'gone' | 'dismissed' | 'dropped' | 'refused';
</script>

<script lang="ts">
	// An agent's reply, part by part: prose, a yes/no fan-out with each voter's
	// answer, and work handed to an agent as a task. One renderer per kind, picked
	// by `kind`, so a new kind is a new branch here and nowhere else.
	import AgentMark from '../entity/AgentMark.svelte';
	import ConsensusBar from '../progress/ConsensusBar.svelte';
	import StatusBadge from '../../primitives/status/StatusBadge.svelte';
	import Button from '../../primitives/actions/Button.svelte';
	import Input from '../../primitives/forms/Input.svelte';
	import SegmentGroup from '../../primitives/actions/SegmentGroup.svelte';
	import Prose from '../../docs/Prose.svelte';
	import Icon, { type IconName } from '../../icons/Icon.svelte';
	import { hookLabel } from '../../agent/hooks.svelte';

	interface Props {
		parts: ChatPart[];
		/**
		 * Renders a text part's markdown to safe HTML. Injected, not imported: the
		 * renderer is the host's (app-ui passes docengine, the one publishing uses),
		 * so the library carries no second markdown dialect. Absent, or returning
		 * undefined, the text shows as written.
		 */
		markdown?: (body: string) => string | undefined;
		/** Apply a proposal part, by its id. */
		onapply?: (id: string) => void;
		/** Dismiss a proposal part, by its id. */
		ondismiss?: (id: string) => void;
		/** Save a composed tour, by its part id. */
		onsavetour?: (id: string, name: string, share: SaveTourShare) => void;
		/** Show a move's target on the page again. Absent, targets are plain text. */
		onpoint?: (hook: string) => void;
	}

	let { parts, markdown, onapply, ondismiss, onsavetour, onpoint }: Props = $props();

	type Group = 'look' | 'narrow' | 'guide' | 'change';
	const GROUP: Record<MoveKind, Group> = {
		read: 'look',
		filter: 'narrow',
		select: 'narrow',
		point: 'guide',
		navigate: 'guide',
		tour: 'guide',
		fill: 'change',
		click: 'change'
	};

	const hookName = (hook = '') => hook.split(':')[0];
	const words = (s: string) => {
		const w = s.replace(/[-_]+/g, ' ').trim();
		return w ? w[0].toUpperCase() + w.slice(1) : w;
	};

	/** A move as one sentence: verb, the thing it touched, and what it carried. */
	function say(m: ChatMove): { icon: IconName; verb: string; target: string; after?: string } {
		const target = m.hook ? hookLabel(m.hook) : words(m.value ?? '');
		switch (m.move) {
			case 'read':
				return { icon: 'eye', verb: 'Looked at', target };
			case 'filter':
				return m.value
					? { icon: 'filter', verb: 'Searched', target, after: m.value }
					: { icon: 'filter', verb: 'Cleared', target };
			case 'select':
				return hookName(m.hook) === 'table' && m.value !== undefined
					? { icon: 'mouse-pointer', verb: `Opened row ${Number(m.value) + 1} of`, target }
					: { icon: 'layers', verb: 'Switched', target, after: m.value };
			case 'point':
				return { icon: 'mouse-pointer', verb: 'Pointed at', target, after: m.value || undefined };
			case 'navigate':
				return { icon: 'arrow-right', verb: 'Went to', target };
			case 'tour':
				return { icon: 'play', verb: 'Started', target: m.value || 'a tour' };
			default:
				return { icon: 'pencil', verb: words(m.move), target };
		}
	}

	const CHANGE_ICON: Record<string, IconName> = {
		field: 'pencil',
		select: 'layers',
		chips: 'flag',
		date: 'clock',
		toggle: 'power',
		save: 'save',
		button: 'mouse-pointer'
	};

	let tourNames = $state<Record<string, string>>({});
	let tourShares = $state<Record<string, SaveTourShare>>({});

	const PROPOSAL: Record<
		Exclude<ProposalState, 'shown'>,
		{ label: string; level: 'healthy' | 'degraded' | 'offline' }
	> = {
		applied: { label: 'Applied', level: 'healthy' },
		failed: { label: 'Failed', level: 'offline' },
		gone: { label: 'No longer on the page', level: 'degraded' },
		dismissed: { label: 'Dismissed', level: 'degraded' },
		dropped: { label: 'Dropped', level: 'degraded' },
		refused: { label: 'Refused', level: 'offline' }
	};

	const TASK: Record<
		'held' | 'working' | 'done' | 'failed',
		{ label: string; level: 'healthy' | 'degraded' | 'offline'; line: LineState }
	> = {
		held: { label: 'Held', level: 'degraded', line: 'resuming' },
		working: { label: 'Running', level: 'healthy', line: 'live' },
		done: { label: 'Done', level: 'healthy', line: 'live' },
		failed: { label: 'Failed', level: 'offline', line: 'closed' }
	};

	function consensus(votes: ChatVote[]): number {
		const counted = votes.filter((v) => v.resolved);
		if (counted.length === 0) return 0;
		return Math.round((counted.filter((v) => v.answer).length / counted.length) * 100);
	}
</script>

<div class="chat-parts">
	{#each parts as p, i (i)}
		{#if p.kind === 'text'}
			{@const html = markdown?.(p.body)}
			{#if html}
				<Prose {html} as="div" density="compact" maxWidth="none" />
			{:else}
				<p class="cp-prose">{p.body}</p>
			{/if}
		{:else if p.kind === 'verdict'}
			{@const counted = p.votes.filter((v) => v.resolved).length}
			<div class="cp-card">
				<div class="cp-eyebrow">Fan-out · {counted} of {p.votes.length} voters</div>
				<div class="cp-title">{p.question}</div>
				<ConsensusBar pct={consensus(p.votes)} />
				<div class="cp-votes">
					{#each p.votes as v, vi (vi)}
						<span class="cp-vote" class:no={!v.answer} class:dropped={!v.resolved}>
							<span class="cp-vote-dot"></span>{v.voter}
							<span class="cp-dim">{v.resolved ? `${v.latencyMs}ms` : 'dropped'}</span>
						</span>
					{/each}
				</div>
			</div>
		{:else if p.kind === 'moves'}
			<ul class="cp-moves" aria-label="What the agent did on the page">
				{#each p.moves as m, mi (mi)}
					{@const s = say(m)}
					<li class="cp-move {GROUP[m.move]}" style:--i={mi}>
						<span class="cp-move-icon"><Icon name={s.icon} size={12} /></span>
						<span class="cp-move-text">
							{s.verb}
							{#if m.hook && onpoint}
								<button
									type="button"
									class="cp-target"
									title="Show it on the page"
									onclick={() => onpoint(m.hook!)}>{s.target}</button
								>
							{:else}
								<span class="cp-target">{s.target}</span>
							{/if}
							{#if s.after}
								<span class="cp-after" style:--n={Math.min(s.after.length, 40)}>{s.after}</span>
							{/if}
						</span>
					</li>
				{/each}
			</ul>
		{:else if p.kind === 'proposal'}
			<div class="cp-card cp-proposal" data-state={p.state}>
				<div class="cp-eyebrow">
					Proposed {p.changes.length === 1 ? 'change' : `changes · ${p.changes.length}`}
				</div>
				<ul class="cp-change-list">
					{#each p.changes as c, ci (ci)}
						{@const name = hookName(c.hook)}
						<li class="cp-change" style:--i={ci}>
							<span class="cp-move-icon">
								<Icon name={p.state === 'applied' ? 'check' : (CHANGE_ICON[name] ?? 'pencil')} size={12} />
							</span>
							<span class="cp-change-target">{c.hook ? hookLabel(c.hook) : words(c.move)}</span>
							<span class="cp-change-value">
								{#if c.move === 'click'}
									<span class="cp-chip">Press</span>
								{:else if name === 'toggle'}
									<span class="cp-switch" class:on={c.value === 'true'} aria-label={c.value === 'true' ? 'On' : 'Off'}
										><span></span></span
									>
								{:else if name === 'chips'}
									{#each (c.value ?? '').split(',').map((t) => t.trim()).filter(Boolean) as tag, ti (ti)}
										<span class="cp-chip">{tag}</span>
									{/each}
								{:else if name === 'date' || name === 'select'}
									<span class="cp-chip" class:cp-mono={name === 'date'}>{c.value}</span>
								{:else}
									<span class="cp-quote">{c.value}</span>
								{/if}
							</span>
						</li>
					{/each}
				</ul>
				{#if p.state === 'shown'}
					<div class="cp-actions">
						<Button variant="primary" size="sm" hook={false} onclick={() => onapply?.(p.id)}>Apply</Button>
						<Button size="sm" hook={false} onclick={() => ondismiss?.(p.id)}>Dismiss</Button>
					</div>
				{:else}
					<StatusBadge status={PROPOSAL[p.state].level} label={PROPOSAL[p.state].label} dot />
					{#if p.reason}<div class="cp-error">{p.reason}</div>{/if}
				{/if}
			</div>
		{:else if p.kind === 'save-tour'}
			<div class="cp-card">
				<div class="cp-eyebrow">Save this tour</div>
				<ol class="cp-changes">
					{#each p.lines as line, li (li)}<li>{line}</li>{/each}
				</ol>
				{#if p.state === 'shown'}
					<Input name="tour-name" size="sm" placeholder="Name" bind:value={() => tourNames[p.id] ?? '', (v) => (tourNames[p.id] = v)} />
					<SegmentGroup
						name="tour-share"
						options={[
							{ value: 'me', label: 'Just me' },
							{ value: 'org', label: 'Org' }
						]}
						value={tourShares[p.id] ?? 'me'}
						onchange={(v) => (tourShares[p.id] = v as SaveTourShare)}
					/>
					<div class="cp-actions">
						<Button
							variant="primary"
							size="sm"
							hook={false}
							disabled={!(tourNames[p.id] ?? '').trim()}
							onclick={() => onsavetour?.(p.id, (tourNames[p.id] ?? '').trim(), tourShares[p.id] ?? 'me')}
							>Save</Button
						>
					</div>
				{:else}
					<StatusBadge
						status={p.state === 'saved' ? 'healthy' : 'offline'}
						label={p.state === 'saved' ? 'Saved' : 'Not saved'}
						dot
					/>
					{#if p.reason}<div class="cp-error">{p.reason}</div>{/if}
				{/if}
			</div>
		{:else if p.kind === 'task'}
			{@const t = TASK[p.state]}
			<div class="cp-card cp-task">
				<AgentMark mode={p.mode} line={t.line} size={26} />
				<div class="cp-task-body">
					<div class="cp-eyebrow">Task {p.taskId}</div>
					{#if p.title}<div class="cp-title">{p.title}</div>{/if}
					{#if p.error}<div class="cp-error">{p.error}</div>{/if}
				</div>
				<StatusBadge status={t.level} label={t.label} dot />
			</div>
		{/if}
	{/each}
</div>

<style>
	.chat-parts {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.cp-prose {
		margin: 0;
		font-family: var(--sans);
		font-size: 13px;
		line-height: 1.55;
		color: var(--fg);
		white-space: pre-wrap;
		word-break: break-word;
	}
	.cp-changes {
		margin: 0;
		padding-left: 1.1rem;
		font-size: 0.82rem;
		line-height: 1.5;
	}
	.cp-actions {
		display: flex;
		gap: 0.5rem;
	}
	.cp-card {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 10px 12px;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: var(--radius-inset);
	}
	.cp-eyebrow {
		font-family: var(--mono);
		font-size: 9px;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.cp-title {
		font-family: var(--sans);
		font-size: 12.5px;
		color: var(--fg);
	}
	.cp-error {
		font-family: var(--mono);
		font-size: 10px;
		color: var(--palette-red);
	}
	.cp-votes {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 12px;
	}
	.cp-vote {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		font-family: var(--mono);
		font-size: 10px;
		color: var(--fg-muted);
	}
	.cp-vote-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--palette-emerald);
	}
	.cp-vote.no .cp-vote-dot {
		background: var(--palette-red);
	}
	.cp-vote.dropped {
		opacity: 0.5;
	}
	.cp-vote.dropped .cp-vote-dot {
		background: var(--fg-dim);
	}
	.cp-dim {
		color: var(--fg-dim);
	}
	.cp-task {
		flex-direction: row;
		align-items: center;
		gap: 10px;
	}
	.cp-task-body {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}

	/* What the agent did on the page: one line a move, toned by what kind of move
	   it was, each arriving a beat after the last. */
	.cp-moves {
		display: flex;
		flex-direction: column;
		gap: 2px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.cp-move {
		--tone: var(--palette-sky);
		position: relative;
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 3px 6px 3px 0;
		overflow: hidden;
		font-family: var(--sans);
		font-size: 12px;
		color: var(--fg-muted);
		border-radius: var(--radius-inset);
		animation: cp-in 320ms cubic-bezier(0.2, 0.7, 0.2, 1) both;
		animation-delay: calc(var(--i) * 90ms);
	}
	.cp-move.narrow {
		--tone: var(--palette-violet);
	}
	.cp-move.guide {
		--tone: var(--palette-amber);
	}
	.cp-move-icon {
		display: grid;
		flex: none;
		place-items: center;
		width: 20px;
		height: 20px;
		color: var(--tone);
		background: color-mix(in srgb, var(--tone) 14%, transparent);
		border-radius: 50%;
	}
	.cp-move-text {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px;
		min-width: 0;
	}
	.cp-target {
		padding: 0;
		font: inherit;
		font-weight: 500;
		color: var(--fg);
		background: none;
		border: 0;
	}
	button.cp-target {
		cursor: pointer;
		text-decoration: underline dotted color-mix(in srgb, var(--tone) 70%, transparent);
		text-underline-offset: 3px;
	}
	button.cp-target:hover,
	button.cp-target:focus-visible {
		color: var(--tone);
	}
	.cp-after {
		max-width: 100%;
		padding: 0 5px;
		overflow: hidden;
		font-family: var(--mono);
		font-size: 11px;
		color: var(--fg);
		white-space: nowrap;
		text-overflow: ellipsis;
		background: color-mix(in srgb, var(--tone) 12%, transparent);
		border-radius: var(--radius-xs);
	}
	/* A read: the agent's eye passes over the line once. */
	.cp-move.look::after {
		position: absolute;
		inset: 0;
		pointer-events: none;
		content: '';
		background: linear-gradient(
			90deg,
			transparent,
			color-mix(in srgb, var(--tone) 22%, transparent),
			transparent
		);
		transform: translateX(-100%);
		animation: cp-scan 900ms ease-out both;
		animation-delay: calc(var(--i) * 90ms + 200ms);
	}
	/* A search: its text types itself in. */
	.cp-move.narrow .cp-after {
		animation: cp-type calc(var(--n) * 45ms + 120ms) steps(var(--n)) both;
		animation-delay: calc(var(--i) * 90ms + 250ms);
	}
	/* A point, a page or a tour: the ring the page shows, echoed on the icon. */
	.cp-move.guide .cp-move-icon {
		animation: cp-ping 1.2s ease-out 2;
		animation-delay: calc(var(--i) * 90ms + 200ms);
	}

	/* Proposed changes: hairline rows, each value drawn as its control would show
	   it, the card's top edge carrying where it stands. */
	.cp-proposal {
		/* Amber while it waits on the person; green once it went. */
		--tone: var(--palette-amber);
		border-top: 2px solid var(--tone);
		transition: border-color 300ms ease;
	}
	.cp-proposal[data-state='applied'] {
		--tone: var(--palette-emerald);
	}
	.cp-proposal[data-state='failed'],
	.cp-proposal[data-state='refused'] {
		--tone: var(--palette-red);
	}
	.cp-proposal[data-state='dismissed'],
	.cp-proposal[data-state='gone'],
	.cp-proposal[data-state='dropped'] {
		--tone: var(--fg-dim);
	}
	.cp-change-list {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.cp-change {
		display: grid;
		grid-template-columns: 20px minmax(0, 1fr) auto;
		align-items: center;
		gap: 8px;
		padding: 6px 0;
		animation: cp-in 320ms cubic-bezier(0.2, 0.7, 0.2, 1) both;
		animation-delay: calc(var(--i) * 80ms);
	}
	.cp-change + .cp-change {
		border-top: 1px solid var(--border);
	}
	.cp-proposal[data-state='applied'] .cp-move-icon {
		animation: cp-pop 380ms cubic-bezier(0.3, 1.6, 0.5, 1) both;
		animation-delay: calc(var(--i) * 80ms);
	}
	.cp-proposal:is([data-state='dismissed'], [data-state='gone'], [data-state='dropped']) .cp-change {
		opacity: 0.55;
	}
	.cp-proposal:is([data-state='dismissed'], [data-state='gone'], [data-state='dropped'])
		.cp-change-target {
		text-decoration: line-through;
	}
	.cp-change-target {
		overflow: hidden;
		font-family: var(--sans);
		font-size: 12px;
		color: var(--fg);
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.cp-change-value {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 4px;
		max-width: 16rem;
	}
	.cp-chip {
		padding: 1px 7px;
		font-family: var(--sans);
		font-size: 11px;
		color: var(--fg);
		background: var(--surface-raised);
		border: 1px solid var(--border);
		border-radius: 999px;
	}
	.cp-mono {
		font-family: var(--mono);
	}
	.cp-quote {
		display: -webkit-box;
		padding-left: 6px;
		overflow: hidden;
		font-family: var(--sans);
		font-size: 12px;
		color: var(--fg);
		border-left: 2px solid var(--tone);
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
	}
	.cp-switch {
		position: relative;
		width: 26px;
		height: 14px;
		background: var(--border);
		border-radius: 999px;
	}
	.cp-switch > span {
		position: absolute;
		top: 2px;
		left: 2px;
		width: 10px;
		height: 10px;
		background: var(--fg);
		border-radius: 50%;
	}
	/* The switch flips into the proposed position as the card arrives. */
	.cp-switch.on {
		background: var(--tone);
		animation: cp-fill 420ms 300ms both;
	}
	.cp-switch.on > span {
		transform: translateX(12px);
		animation: cp-slide-on 420ms 300ms cubic-bezier(0.3, 1.4, 0.5, 1) both;
	}
	.cp-switch:not(.on) > span {
		animation: cp-slide-off 420ms 300ms cubic-bezier(0.3, 1.4, 0.5, 1) both;
	}

	@keyframes cp-in {
		from {
			opacity: 0;
			transform: translateY(4px);
		}
	}
	@keyframes cp-scan {
		to {
			transform: translateX(100%);
		}
	}
	@keyframes cp-type {
		from {
			clip-path: inset(0 100% 0 0);
		}
		to {
			clip-path: inset(0);
		}
	}
	@keyframes cp-ping {
		from {
			box-shadow: 0 0 0 0 color-mix(in srgb, var(--tone) 55%, transparent);
		}
		to {
			box-shadow: 0 0 0 8px transparent;
		}
	}
	@keyframes cp-pop {
		from {
			opacity: 0;
			transform: scale(0.4);
		}
	}
	@keyframes cp-fill {
		from {
			background: var(--border);
		}
	}
	@keyframes cp-slide-on {
		from {
			transform: none;
		}
	}
	@keyframes cp-slide-off {
		from {
			transform: translateX(12px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.chat-parts *,
		.chat-parts *::after {
			animation: none !important;
		}
	}
</style>
