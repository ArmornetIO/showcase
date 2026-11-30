<script lang="ts">
	// Should This Install? The brief's first prototype: every request is unsafe,
	// and the player picks the control that stops it. Checking the name is one
	// answer of four, because hijacked real packages come up as often as fakes.
	// The engine deals the round and judges each pick; this draws them.
	import { onDestroy, onMount } from 'svelte';
	import { Icon } from 'showcase';
	import { BOARDS, FIXES, MINI_GAMES, payLine, TRUST_RULE, type Fix, type MiniGameId } from './game.js';
	import type { Game } from './game.svelte.js';

	interface Props {
		game: Game;
		/** Which version, when not the one the game is playing. */
		version?: MiniGameId;
		/** A still copy, for the game studio: the clock never starts. */
		frozen?: boolean;
	}
	let { game, version, frozen = false }: Props = $props();

	const ORDER: Fix[] = ['verify', 'lockfile', 'release-age', 'registry'];

	const p = $derived(game.current!);
	const round = $derived(game.round_);
	const id = $derived((version ?? round?.game ?? 'should-install') as MiniGameId);
	const ai = $derived(id === 'ai-should-install');
	const meta = $derived(MINI_GAMES[id]);
	const board = $derived(BOARDS[ai ? 'ai' : 'workstation']);
	const deck = $derived(
		(round?.items ?? []).map((it) => ({ id: it.id, ...(it.show as { cmd: string; who: string; facts: string[] }) }))
	);
	const seconds = $derived(round?.seconds ?? 40);
	const edges = $derived(round?.edges ?? []);
	const need = $derived(round?.need ?? 2);
	const verdictOf = (item: string) => round?.verdict.find((v) => v.item === item);

	let stage = $state<'play' | 'done'>('play');
	let i = $state(0);
	let left = $state(0);
	let timer: ReturnType<typeof setInterval> | undefined;

	const req = $derived(deck[i]);
	const verdict = $derived(req ? verdictOf(req.id) : undefined);
	const correct = $derived(deck.filter((r) => verdictOf(r.id)?.right).length);

	function tick() {
		clearInterval(timer);
		let last = performance.now();
		timer = setInterval(() => {
			const now = performance.now();
			left = Math.max(0, left - (now - last));
			last = now;
			if (left <= 0) timeUp();
		}, 100);
	}
	function pick(f: Fix) {
		if (verdict || stage !== 'play' || !req) return;
		clearInterval(timer);
		game.pick(req.id, ORDER.indexOf(f));
	}
	function advance() {
		if (!verdict) return;
		if (i + 1 >= deck.length) return finish();
		i += 1;
		if (!frozen) tick();
	}
	function timeUp() {
		clearInterval(timer);
		finish();
	}
	function finish() {
		clearInterval(timer);
		stage = 'done';
	}
	function onkey(e: KeyboardEvent) {
		// The studio shows every simulation at once: a key would answer them all.
		if (stage !== 'play' || frozen) return;
		if (verdict && (e.key === 'Enter' || e.key === ' ')) {
			e.preventDefault();
			return advance();
		}
		const n = Number(e.key);
		if (n >= 1 && n <= 4) pick(ORDER[n - 1]);
	}
	// No start screen: the card on the board explained it, so the clock runs now.
	onMount(() => {
		left = seconds * 1000;
		if (!frozen) tick();
	});
	onDestroy(() => clearInterval(timer));

	const won = $derived(correct >= need);
	const pct = $derived(left / (seconds * 1000));
	const best = (item: string) => verdictOf(item)?.correct?.[0];
</script>

<svelte:window onkeydown={onkey} />

<div class="mg" style="--tone:{board.tone}">
	<header class="top">
		<div>
			<span class="kicker">Challenge · {board.name}</span>
			<h1>{meta.name}</h1>
		</div>
		<div class="meters">
			<span><em>Request</em><b>{Math.min(i + 1, deck.length)}/{deck.length}</b></span>
			<span><em>Stopped</em><b>{correct}</b></span>
			<span class:low={pct < 0.25}><em>Time</em><b>{Math.ceil(left / 1000)}s</b></span>
		</div>
		<div class="bar"><i style="transform:scaleX({pct})"></i></div>
	</header>

	<p class="tips">
		Every request is unsafe: pick the control that stops it. Stop {need} of {deck.length} to win. {TRUST_RULE} Keys 1–4 answer, Enter continues.
		{#if edges.length}<span class="edge">{edges.join(' and ')}: +{edges.length * 10}s</span>{/if}
	</p>
	{#if stage === 'play' && req}
		<section class="play">
			<div class="term" class:answered={!!verdict}>
				<div class="term-bar">
					<span class="dots"><i></i><i></i><i></i></span>
					<span class="from">{req.who}</span>
				</div>
				<pre class="cmd"><span class="ps">$</span> {req.cmd}</pre>
				<ul class="facts">
					{#each req.facts as f (f)}<li>{f}</li>{/each}
				</ul>
			</div>

			<div class="answers">
				{#each ORDER as f, n (f)}
					{@const isRight = !!verdict?.correct?.includes(n)}
					<button
						class="ans"
						class:chosen={verdict?.pick === n}
						class:right={!!verdict && isRight}
						class:wrong={verdict?.pick === n && !isRight}
						disabled={!!verdict}
						onclick={() => pick(f)}
					>
						<span class="key">{n + 1}</span>
						<Icon name={FIXES[f].icon} size={20} strokeWidth={2} />
						<b>{FIXES[f].label}</b>
						{#if FIXES[f].control && p.controls.includes(FIXES[f].control!)}<span class="held">In your hand</span>{/if}
					</button>
				{/each}
			</div>

			{#if verdict}
				{@const ok = verdict.right}
				{@const b = verdict.correct?.[0] ?? 0}
				<div class="why" class:ok>
					<div>
						<span class="verdict">{ok ? (verdict.pick === b ? 'Stopped' : 'Stopped, another way') : 'Here’s what stops it'}</span>
						<span class="kind">{verdict.detail?.[0]} · best answer: {FIXES[ORDER[b]].label}</span>
						<p>{verdict.reason}</p>
					</div>
					<button class="btn primary" onclick={advance}>{i + 1 >= deck.length ? 'See result' : 'Next'} <Icon name="arrow-right" size={14} /></button>
				</div>
			{/if}
		</section>
	{:else}
		<section class="done">
			<span class="kicker">{won ? 'Won' : 'Not this time'}</span>
			<h2>{correct} of {deck.length} stopped</h2>
			<p class="lead">
				{won ? payLine(id, won, correct, deck.length) : `You needed ${need}. ${payLine(id, won, correct, deck.length, game.current?.career === 'architect')}`}
			</p>
			<ol class="recap">
				{#each deck as r (r.id)}
					{@const a = verdictOf(r.id)}
					{@const b = best(r.id)}
					<li class:ok={a?.right}>
						<Icon name={a?.right ? 'check' : 'x'} size={14} strokeWidth={2.5} />
						<code>{r.cmd}</code>
						{#if a}<span>{a.detail?.[0]} · {b !== undefined ? FIXES[ORDER[b]].label : ''}</span>{/if}
					</li>
				{/each}
			</ol>
			<div class="go">
				<button class="btn primary lg" onclick={() => game.finish()}>
					Back to the board
				</button>
			</div>
		</section>
	{/if}
</div>

<style>
	.mg {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 22px;
		width: min(980px, 100%);
		margin: 0 auto;
		padding: 28px 28px 32px;
		box-sizing: border-box;
	}
	.top {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: end;
		gap: 12px 20px;
	}
	.kicker {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-family: var(--mono);
		font-size: 0.7rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--tone) 80%, white);
	}
	.kicker::before {
		content: '';
		width: 14px;
		height: 1.5px;
		background: var(--tone);
	}
	h1,
	h2 {
		margin: 6px 0 0;
		font-size: clamp(1.8rem, 4vw, 2.8rem);
		font-weight: 650;
		font-style: italic;
		text-transform: uppercase;
		letter-spacing: -0.01em;
		line-height: 1;
	}
	.meters {
		display: flex;
		gap: 8px;
	}
	.meters span {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 76px;
		padding: 8px 10px;
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid rgba(255, 255, 255, 0.08);
	}
	.meters em,
	.term-bar,
	.kind,
	.verdict {
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #8fa0a8;
	}
	.meters b {
		font-size: 1.3rem;
		font-variant-numeric: tabular-nums;
	}
	.meters .low b {
		color: #fda4af;
	}
	.bar {
		grid-column: 1 / -1;
		height: 4px;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.08);
		overflow: hidden;
	}
	.bar i {
		display: block;
		height: 100%;
		background: var(--tone);
		transform-origin: left;
		transition: transform 100ms linear;
	}

	.tips {
		margin: -8px 0 0;
		font-size: 0.8rem;
		line-height: 1.45;
		color: #aab8bf;
	}
	.tips .edge {
		margin-left: 8px;
		color: #f5c451;
	}
	.done {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.lead {
		margin: 0;
		font-size: 1.05rem;
		line-height: 1.5;
		color: #e6eef1;
	}
	.ans {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
		padding: 16px;
		border-radius: 16px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		background: rgba(255, 255, 255, 0.03);
		color: #e6eef1;
		font: inherit;
		text-align: left;
	}
	.ans b {
		color: #eef4f6;
		font-size: 0.92rem;
	}
	.key {
		position: absolute;
		top: 12px;
		right: 12px;
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border-radius: 6px;
		border: 1px solid rgba(255, 255, 255, 0.18);
		font-family: var(--mono);
		font-size: 0.7rem;
		color: #8fa0a8;
	}
	.held {
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		padding: 2px 7px;
		border-radius: 999px;
		background: rgba(94, 234, 212, 0.14);
		color: #5eead4;
	}
	.go {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 16px;
	}

	.play {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.term {
		border-radius: 16px;
		overflow: hidden;
		border: 1px solid color-mix(in srgb, var(--tone) 35%, transparent);
		background: #03070b;
		box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
	}
	.term-bar {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 10px 14px;
		background: rgba(255, 255, 255, 0.04);
		border-bottom: 1px solid rgba(255, 255, 255, 0.06);
	}
	.dots {
		display: flex;
		gap: 6px;
	}
	.dots i {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.16);
	}
	.from {
		color: #c9d4d9;
	}
	.cmd {
		margin: 0;
		padding: 22px 22px 8px;
		font-family: var(--mono);
		font-size: clamp(1rem, 2.4vw, 1.45rem);
		color: #eef4f6;
		white-space: pre-wrap;
		word-break: break-word;
	}
	.ps {
		color: var(--tone);
	}
	.facts {
		margin: 0;
		padding: 6px 22px 20px 40px;
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-family: var(--mono);
		font-size: 0.82rem;
		color: #9fb0b8;
	}
	.facts li::marker {
		content: '# ';
		color: #56646c;
	}
	.answers {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 10px;
	}
	.ans {
		color: var(--tone);
		cursor: pointer;
		transition:
			border-color 120ms,
			background 120ms,
			transform 120ms;
	}
	.ans:hover:not(:disabled) {
		border-color: var(--tone);
		background: color-mix(in srgb, var(--tone) 8%, transparent);
		transform: translateY(-2px);
	}
	.ans:disabled {
		cursor: default;
		opacity: 0.5;
	}
	.ans.right {
		opacity: 1;
		border-color: #5eead4;
		background: rgba(94, 234, 212, 0.1);
		color: #5eead4;
	}
	.ans.wrong {
		opacity: 1;
		border-color: #fb7185;
		background: rgba(251, 113, 133, 0.08);
		color: #fb7185;
	}
	.why {
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 16px 18px;
		border-radius: 16px;
		background: rgba(251, 113, 133, 0.06);
		border: 1px solid rgba(251, 113, 133, 0.25);
	}
	.why.ok {
		background: rgba(94, 234, 212, 0.06);
		border-color: rgba(94, 234, 212, 0.28);
	}
	.why > div {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.verdict {
		font-size: 0.7rem;
		color: #fda4af;
	}
	.ok .verdict {
		color: #5eead4;
	}
	.why p {
		margin: 4px 0 0;
		font-size: 0.9rem;
		line-height: 1.5;
		color: #e6eef1;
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
	.recap li.ok {
		color: #5eead4;
	}
	.recap code {
		font-family: var(--mono);
		font-size: 0.8rem;
		color: #e6eef1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.recap span {
		font-size: 0.72rem;
		color: #9fb0b8;
	}
	@media (max-width: 760px) {
		.mg {
			padding: 18px 16px 24px;
		}
		.answers {
			grid-template-columns: 1fr 1fr;
		}
		.top {
			grid-template-columns: 1fr;
		}
		.why {
			flex-direction: column;
			align-items: stretch;
		}
		.recap li {
			grid-template-columns: 18px minmax(0, 1fr);
		}
		.recap span {
			grid-column: 2;
		}
	}
</style>
