<script lang="ts">
	// Phish or Legit, as an inbox. One to three emails a play, at random and
	// drawn in turn from the pool, since another player is waiting. Every part of an email can be inspected:
	// the sender, the reply-to, the subject, the greeting, what it asks, the
	// attachment, and (by hovering the button) where its link really goes.
	// Clicking the button itself follows the link. Then report it or keep it.
	// Email filtering you hold quarantines a phish first; phishing-resistant MFA
	// turns a followed link into a refused sign-in. Nobody is blamed: reporting
	// is what scores.
	import { onDestroy, onMount, untrack } from 'svelte';
	import { Icon } from 'showcase';
	import SimFrame from './SimFrame.svelte';
	import { Clock } from './clock.svelte.js';
	import { BOARDS, KIND, payLine } from './game.js';
	import type { Game } from './game.svelte.js';

	interface Props {
		game: Game;
		/** A still copy, for the game studio: the clock never starts. */
		frozen?: boolean;
	}
	let { game, frozen = false }: Props = $props();

	type Spot = 'subject' | 'from' | 'replyTo' | 'greeting' | 'ask' | 'attachment' | 'link' | 'signoff';
	interface Mail {
		id: string;
		/** Phish or not: known once it is called (or filtered). */
		phish?: boolean;
		fromName: string;
		fromAddr: string;
		replyTo?: string;
		time: string;
		subject: string;
		greeting: string;
		body: { text: string; ask?: boolean }[];
		cta?: { label: string; url: string };
		attachment?: string;
		signoff: string;
		/** What is wrong with each suspicious part. Anything absent looks fine. */
		flags: Partial<Record<Spot, string>>;
		fine: string;
		/** Why, once called. */
		why?: string;
	}

	// The engine deals the inbox and judges each call (D11). A phish your
	// email filtering caught arrives already settled.
	const dealt = $derived(game.round_);
	const verdictOf = (i: number) => dealt?.verdict.find((v) => v.item === dealt.items[i]?.id);
	const MAIL: Mail[] = $derived(
		(dealt?.items ?? []).map((it, i) => {
			const v = verdictOf(i);
			return { id: it.id, ...(it.show as Omit<Mail, 'id'>), phish: v ? v.correct?.[0] === 1 : undefined, why: v?.reason };
		})
	);
	const need = $derived(dealt?.need ?? 2);
	const { hasMfa } = untrack(() => ({ hasMfa: game.current!.controls.includes('mfa') }));
	const edges = $derived(dealt?.edges ?? []);
	const seconds = $derived(dealt?.seconds ?? 60);
	const BASE = $derived(seconds - edges.length * 10);
	const tone = KIND.scenario.color;
	const board = untrack(() => game.boardOf(game.current!));

	type Local = { seen: Spot[]; followed?: 'hit' | 'blocked' | 'fine'; linkSeen: boolean };
	type State = Local & { verdict?: 'phish' | 'legit'; quarantined: boolean };
	let loc = $state<Local[]>(untrack(() => (game.round_?.items ?? []).map(() => ({ seen: [], linkSeen: false }))));
	const st: State[] = $derived(
		MAIL.map((_, i) => {
			const v = verdictOf(i);
			const settled = !!dealt?.items[i]?.settled;
			return { ...loc[i], quarantined: settled, verdict: !settled && v ? (v.pick === 1 ? 'phish' : 'legit') : undefined };
		})
	);
	let sel = $state(0);
	let hover = $state(false);
	let note = $state<{ text: string; sus: boolean } | null>(null);
	let stage = $state<'play' | 'done'>('play');

	const clock = new Clock(untrack(() => seconds), () => finish());
	onMount(() => begin());
	onDestroy(() => clock.stop());

	const m = $derived(MAIL[sel]);
	const s = $derived(st[sel]);
	const decided = (i: number) => st[i].quarantined || !!st[i].verdict;
	const right = (i: number) => !!verdictOf(i)?.right;
	const found = (i: number) => st[i].seen.filter((k) => MAIL[i].flags[k]).length;
	const total = (i: number) => Object.keys(MAIL[i].flags).length;
	const done = $derived(MAIL.filter((_, i) => decided(i)).length);
	const flagged = $derived(MAIL.reduce((n, _, i) => n + found(i), 0));
	const correct = $derived(MAIL.filter((_, i) => decided(i) && right(i)).length);

	function begin() {
		stage = 'play';
		const first = st.findIndex((x) => !x.quarantined);
		sel = first < 0 ? 0 : first;
		if (!frozen) clock.start();
	}
	function open(i: number) {
		sel = i;
		note = null;
		hover = false;
	}
	function inspect(k: Spot) {
		if (stage !== 'play') return;
		if (!loc[sel].seen.includes(k)) loc[sel].seen = [...loc[sel].seen, k];
		const why = m.flags[k];
		note = { text: why ?? m.fine, sus: !!why };
	}
	/** Following the link: a lookalike link is a phish's, which MFA refuses. */
	function follow() {
		if (stage !== 'play' || !m.cta) return;
		if (!m.flags.link) {
			loc[sel].followed = 'fine';
			note = { text: `Opened on ${new URL(m.cta.url).hostname}. Fine.`, sus: false };
			return;
		}
		if (hasMfa) {
			loc[sel].followed = 'blocked';
			note = {
				text: `Your security key refused to sign in on ${new URL(m.cta.url).hostname}. Phishing-resistant MFA covers this; it doesn’t stop malware or a stolen session.`,
				sus: true
			};
			return;
		}
		loc[sel].followed = 'hit';
		clock.take(8000);
		note = {
			text: 'You followed a phishing link. Recovery step: change your password and rotate your tokens. Reporting it now still helps.',
			sus: true
		};
	}
	function call(v: 'phish' | 'legit') {
		if (stage !== 'play' || decided(sel)) return;
		game.pick(MAIL[sel].id, v === 'phish' ? 1 : 0);
		note = null;
		if (MAIL.every((_, i) => i === sel || decided(i))) clock.stop();
	}
	function nextMail() {
		const n = MAIL.findIndex((_, i) => !decided(i));
		if (n < 0) return finish();
		open(n);
	}
	function finish() {
		clock.stop();
		stage = 'done';
	}
	const won = $derived(correct >= need);
	const keyhaven = untrack(() => !!game.current?.vendors.some((v) => v.id === 'keyhaven'));
	/** The bonus, as the engine pays it: a win with every phish that arrived reported. */
	const reportedAll = $derived(won && MAIL.some((x, i) => x.phish && !st[i].quarantined) && MAIL.every((x, i) => !x.phish || st[i].quarantined || st[i].verdict === 'phish'));
	function leave() {
		game.finish();
	}
	const host = (url: string) => new URL(url).hostname;
</script>

{#snippet spot(k: Spot, text: string, cls = '')}
	{@const seen = s.seen.includes(k)}
	{@const bad = !!m.flags[k]}
	<button
		class="spot {cls}"
		class:sus={seen && bad}
		class:ok={seen && !bad}
		class:missed={!!s.verdict && !seen && bad}
		onclick={() => inspect(k)}
	>
		{#if seen && bad}<Icon name="flag" size={12} strokeWidth={2.4} />{/if}{text}
	</button>
{/snippet}

<SimFrame
	{tone}
	kicker="Challenge · {board ? BOARDS[board].name : 'The Workstation'}"
	title="Phish or Legit"
	{stage}
	meters={[
		{ label: 'Handled', value: `${done}/${MAIL.length}` },
		{ label: 'Red flags', value: flagged },
		{ label: 'Time', value: `${clock.secs}s`, low: clock.left < 15000 }
	]}
	pct={clock.pct}
	how={[
		'Click anything that looks off: the sender, the reply-to, the subject, the greeting, what it asks, an attachment.',
		'Hover a button to see where its link really goes, then click that address to flag it. Clicking the button itself follows the link.',
		'Report the phish and keep the rest. Reporting every phish that reaches you earns Trust.'
	]}
	{edges}
	{seconds}
	baseSeconds={BASE}
	result={{
		won,
		headline: `${correct} of ${MAIL.length} called right`,
		text: won
			? `${payLine('phish-or-legit', won, correct, MAIL.length)}${reportedAll ? ' You reported every phish that reached you: +1 more Trust.' : ''}${keyhaven ? ' Keyhaven’s sign-in: +1 more.' : ''}`
			: `${payLine('phish-or-legit', won, correct, MAIL.length)} Phishing is defended in layers, and reporting is the layer you control.`
	}}
	ondone={leave}
>
	<div class="client">
		<aside class="list">
			<div class="folder"><Icon name="message-square" size={14} /> Inbox <b>{MAIL.length - done}</b></div>
			{#each MAIL as x, i (i)}
				<button class="row" class:on={i === sel} class:handled={decided(i)} onclick={() => open(i)}>
					<span class="who">{x.fromName}</span>
					<span class="time">{x.time}</span>
					<span class="subj">{x.subject}</span>
					{#if st[i].quarantined}
						<span class="tag q"><Icon name="shield-check" size={11} /> Quarantined</span>
					{:else if st[i].verdict}
						<span class="tag" class:good={right(i)} class:bad={!right(i)}>
							{st[i].verdict === 'phish' ? 'Reported' : 'Kept'}{right(i) ? '' : ' · missed'}
						</span>
					{/if}
				</button>
			{/each}
		</aside>

		<section class="read">
			{#if s.quarantined}
				<div class="banner"><Icon name="shield-check" size={14} /> Email filtering quarantined this one: the sender failed its checks. Some phish still get through.</div>
			{/if}
			<div class="head">
				<h3>{@render spot('subject', m.subject)}</h3>
				<div class="line"><em>From</em>{@render spot('from', `${m.fromName} <${m.fromAddr}>`)}</div>
				{#if m.replyTo}<div class="line"><em>Reply-To</em>{@render spot('replyTo', m.replyTo)}</div>{/if}
				<div class="line"><em>To</em><span class="plain">you@acme.example</span><span class="time">{m.time}</span></div>
			</div>
			<div class="body">
				<p>{@render spot('greeting', m.greeting)}</p>
				{#each m.body as para (para.text)}
					<p>{#if para.ask}{@render spot('ask', para.text)}{:else}{para.text}{/if}</p>
				{/each}
				{#if m.cta}
					<button
						class="cta"
						class:followed={s.followed === 'hit'}
						onmouseenter={() => ((hover = true), (loc[sel].linkSeen = true))}
						onmouseleave={() => (hover = false)}
						onfocus={() => ((hover = true), (loc[sel].linkSeen = true))}
						onblur={() => (hover = false)}
						onclick={follow}
					>
						{m.cta.label}
					</button>
				{/if}
				{#if m.attachment}
					<div class="attach">{@render spot('attachment', m.attachment, 'file')}</div>
				{/if}
				<p class="sig">{@render spot('signoff', m.signoff)}</p>
			</div>
			<div class="status" class:hot={hover}>
				{#if m.cta && (hover || s.linkSeen)}
					<Icon name="link" size={12} />{@render spot('link', m.cta.url, 'url')}
				{:else if m.cta}
					<span>Hover a link to see where it really goes</span>
				{:else}
					<span>No links in this email</span>
				{/if}
			</div>
		</section>

		<aside class="notes">
			<span class="label">Your findings</span>
			{#if note}
				<p class="note" class:sus={note.sus}><Icon name={note.sus ? 'flag' : 'check'} size={13} strokeWidth={2.4} /> {note.text}</p>
			{:else if !decided(sel)}
				<p class="hint">Click parts of the email to inspect them.</p>
			{/if}
			{#if s.verdict || s.quarantined}
				<div class="reveal" class:good={right(sel)}>
					<b>{m.phish ? 'Phish' : 'Legit'}{s.quarantined ? ', caught by filtering' : right(sel) ? ', and you called it' : ''}</b>
					<p>{m.why}</p>
					{#if total(sel)}
						<span class="label">Red flags · {found(sel)} of {total(sel)} found</span>
						<ul>
							{#each Object.entries(m.flags) as [k, why] (k)}
								<li class:got={s.seen.includes(k as Spot)}><Icon name={s.seen.includes(k as Spot) ? 'check' : 'x'} size={12} strokeWidth={2.4} /> {why}</li>
							{/each}
						</ul>
					{/if}
				</div>
				<button class="btn primary" onclick={nextMail}>{done === MAIL.length ? 'See results' : 'Next email'} <Icon name="arrow-right" size={14} /></button>
			{:else}
				<div class="calls">
					<button class="call phish" onclick={() => call('phish')}><Icon name="flag" size={15} /> Report phish</button>
					<button class="call legit" onclick={() => call('legit')}><Icon name="check" size={15} /> Keep it</button>
				</div>
			{/if}
		</aside>
	</div>

	{#snippet recap()}
		<ul class="recap">
			{#each MAIL as x, i (i)}
				<li class:good={right(i)}>
					<Icon name={right(i) ? 'check' : 'x'} size={14} strokeWidth={2.5} />
					<span>{x.subject}</span>
					<em>{x.phish === undefined ? 'Not called' : x.phish ? 'Phish' : 'Legit'}{x.phish ? ` · ${found(i)}/${total(i)} flags` : ''}</em>
				</li>
			{/each}
		</ul>
	{/snippet}
</SimFrame>

<style>
	.client {
		display: grid;
		grid-template-columns: 250px minmax(0, 1fr) 270px;
		min-height: 520px;
		border-radius: 18px;
		overflow: hidden;
		border: 1px solid rgba(255, 255, 255, 0.1);
		background: #070c12;
		box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
	}
	.list {
		display: flex;
		flex-direction: column;
		border-right: 1px solid rgba(255, 255, 255, 0.07);
		background: rgba(255, 255, 255, 0.02);
	}
	.folder {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 14px 16px;
		font-size: 0.8rem;
		font-weight: 700;
		border-bottom: 1px solid rgba(255, 255, 255, 0.07);
	}
	.folder b {
		margin-left: auto;
		padding: 1px 8px;
		border-radius: 999px;
		background: rgba(52, 211, 153, 0.16);
		color: #34d399;
		font-size: 0.7rem;
	}
	.row {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 3px 8px;
		padding: 12px 16px;
		border: 0;
		border-bottom: 1px solid rgba(255, 255, 255, 0.05);
		background: none;
		text-align: left;
		cursor: pointer;
	}
	.row:hover {
		background: rgba(255, 255, 255, 0.03);
	}
	.row.on {
		background: rgba(52, 211, 153, 0.08);
		box-shadow: inset 3px 0 0 #34d399;
	}
	.row.handled .who,
	.row.handled .subj {
		opacity: 0.55;
	}
	.who {
		font-size: 0.8rem;
		font-weight: 700;
		color: #eef4f6;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.time {
		font-family: var(--mono);
		font-size: 0.64rem;
		color: #7b8a92;
	}
	.subj {
		grid-column: 1 / -1;
		font-size: 0.74rem;
		color: #b9c5cc;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.tag {
		grid-column: 1 / -1;
		justify-self: start;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px 8px;
		border-radius: 999px;
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.tag.good,
	.tag.q {
		background: rgba(52, 211, 153, 0.14);
		color: #34d399;
	}
	.tag.bad {
		background: rgba(251, 113, 133, 0.14);
		color: #fb7185;
	}

	.read {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.banner {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 10px 18px;
		background: rgba(52, 211, 153, 0.1);
		color: #6ee7b7;
		font-size: 0.78rem;
	}
	.head {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 18px 22px 14px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.07);
	}
	.head h3 {
		margin: 0 0 4px;
		font-size: 1.12rem;
		line-height: 1.3;
	}
	.line {
		display: flex;
		align-items: baseline;
		gap: 10px;
		font-size: 0.82rem;
	}
	.line em {
		width: 62px;
		flex-shrink: 0;
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: #7b8a92;
	}
	.line .plain {
		color: #b9c5cc;
	}
	.line .time {
		margin-left: auto;
	}
	.body {
		flex: 1;
		padding: 18px 22px;
		font-size: 0.9rem;
		line-height: 1.55;
		color: #dbe5ea;
	}
	.body p {
		margin: 0 0 12px;
	}
	.sig {
		color: #9fb0b8;
	}

	/* Anything that can be inspected. */
	.spot {
		display: inline;
		padding: 1px 3px;
		margin: -1px -3px;
		border: 0;
		border-radius: 4px;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: zoom-in;
		outline: 1px dashed transparent;
		transition:
			outline-color 100ms,
			background 100ms;
	}
	.spot:hover {
		outline-color: rgba(255, 255, 255, 0.35);
		background: rgba(255, 255, 255, 0.04);
	}
	.spot.sus {
		background: rgba(251, 113, 133, 0.16);
		outline: 1px solid rgba(251, 113, 133, 0.6);
		color: #fecdd3;
	}
	.spot.sus :global(svg) {
		margin-right: 4px;
		vertical-align: -1px;
		color: #fb7185;
	}
	.spot.ok {
		background: rgba(52, 211, 153, 0.08);
		outline: 1px solid rgba(52, 211, 153, 0.35);
	}
	.spot.missed {
		outline: 1px dashed #fb7185;
	}
	.cta {
		display: inline-block;
		margin: 4px 0 16px;
		padding: 11px 20px;
		border: 0;
		border-radius: 8px;
		background: #2563eb;
		color: #fff;
		font-size: 0.86rem;
		font-weight: 700;
		cursor: pointer;
	}
	.cta.followed {
		background: #7f1d1d;
	}
	.attach {
		margin: 0 0 14px;
	}
	.spot.file {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 8px 12px;
		margin: 0;
		border-radius: 8px;
		border: 1px solid rgba(255, 255, 255, 0.14);
		font-family: var(--mono);
		font-size: 0.78rem;
	}
	.status {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 8px 16px;
		border-top: 1px solid rgba(255, 255, 255, 0.07);
		background: rgba(0, 0, 0, 0.35);
		font-family: var(--mono);
		font-size: 0.74rem;
		color: #7b8a92;
	}
	.status.hot {
		color: #e6eef1;
		background: rgba(37, 99, 235, 0.14);
	}
	.spot.url {
		font-family: var(--mono);
		color: #93c5fd;
	}

	.notes {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 16px;
		border-left: 1px solid rgba(255, 255, 255, 0.07);
		background: rgba(255, 255, 255, 0.02);
	}
	.label {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #8fa0a8;
	}
	.hint {
		margin: 0;
		font-size: 0.8rem;
		color: #8fa0a8;
	}
	.note {
		margin: 0;
		padding: 10px 12px;
		border-radius: 10px;
		font-size: 0.8rem;
		line-height: 1.45;
		background: rgba(52, 211, 153, 0.07);
		border: 1px solid rgba(52, 211, 153, 0.25);
		color: #d1fae5;
	}
	.note.sus {
		background: rgba(251, 113, 133, 0.08);
		border-color: rgba(251, 113, 133, 0.3);
		color: #fecdd3;
	}
	.note :global(svg) {
		vertical-align: -2px;
	}
	.calls {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-top: auto;
	}
	.call {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		height: 48px;
		border-radius: 12px;
		font-size: 0.92rem;
		font-weight: 800;
		cursor: pointer;
	}
	.call.phish {
		border: 1px solid rgba(251, 113, 133, 0.6);
		background: rgba(251, 113, 133, 0.14);
		color: #fda4af;
	}
	.call.legit {
		border: 1px solid rgba(52, 211, 153, 0.5);
		background: rgba(52, 211, 153, 0.1);
		color: #6ee7b7;
	}
	.call:hover {
		filter: brightness(1.2);
	}
	.reveal {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 12px;
		border-radius: 12px;
		background: rgba(251, 113, 133, 0.06);
		border: 1px solid rgba(251, 113, 133, 0.25);
	}
	.reveal.good {
		background: rgba(52, 211, 153, 0.06);
		border-color: rgba(52, 211, 153, 0.28);
	}
	.reveal b {
		font-size: 0.9rem;
	}
	.reveal p {
		margin: 0;
		font-size: 0.78rem;
		line-height: 1.45;
		color: #c9d4d9;
	}
	.reveal ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 5px;
	}
	.reveal li {
		display: flex;
		gap: 6px;
		font-size: 0.72rem;
		line-height: 1.4;
		color: #fda4af;
	}
	.reveal li.got {
		color: #a7f3d0;
	}
	.reveal li :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
	}
	.notes > .btn {
		margin-top: auto;
	}

	.recap {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.recap li {
		display: grid;
		grid-template-columns: 18px minmax(0, 1fr) auto;
		align-items: center;
		gap: 10px;
		padding: 8px 12px;
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.03);
		color: #fb7185;
	}
	.recap li.good {
		color: #34d399;
	}
	.recap span {
		font-size: 0.82rem;
		color: #e6eef1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.recap em {
		font-style: normal;
		font-size: 0.72rem;
		color: #9fb0b8;
	}
	@media (max-width: 1000px) {
		.client {
			grid-template-columns: 1fr;
		}
		.list {
			flex-direction: row;
			overflow-x: auto;
		}
		.row {
			min-width: 200px;
		}
		.folder {
			display: none;
		}
	}
</style>
