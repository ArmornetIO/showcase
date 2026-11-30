<script lang="ts">
	// Dependency Tower: three releases arrive one at a time, drawn in turn
	// from the pool so each play is different. Wait out the release-age delay,
	// or install now, which for anything newer than the delay means the
	// security-patch exception. Right calls stack straight; a wrong call knocks
	// the tower off true. Two and it falls. Kept short: someone is waiting.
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

	type Call = 'wait' | 'now';
	interface Release {
		id: string;
		pkg: string;
		from: string;
		to: string;
		age: string;
		/** Hours since it was published. */
		hours: number;
		advisory?: { level: 'Critical' | 'High' | 'Moderate'; text: string };
		notes: string;
		/** The right call, once this release is called. */
		answer?: Call;
		/** What happened next, once called. */
		after?: string;
	}

	const DELAY = 24;
	const CALLS: Call[] = ['wait', 'now'];

	// The engine deals the three releases and judges each call (D11).
	const round = $derived(game.round_);
	const ROUNDS: Release[] = $derived(
		(round?.items ?? []).map((it) => {
			const v = round?.verdict.find((x) => x.item === it.id);
			return { id: it.id, ...(it.show as Omit<Release, 'id'>), answer: v ? CALLS[v.correct?.[0] ?? 0] : undefined, after: v?.reason };
		})
	);
	const calls = $derived(ROUNDS.flatMap((r) => (round?.verdict.find((x) => x.item === r.id) ? [CALLS[round!.verdict.find((x) => x.item === r.id)!.pick]] : [])));

	const edges = $derived(round?.edges ?? []);
	const seconds = $derived(round?.seconds ?? 40);
	/** The clock before edges: SimFrame shows what they added. */
	const BASE = $derived(seconds - edges.length * 10);
	const tone = KIND.scenario.color;
	const board = untrack(() => game.boardOf(game.current!));

	let stage = $state<'play' | 'done'>('play');
	let i = $state(0);
	const reveal = $derived(calls.length > i);

	const clock = new Clock(untrack(() => seconds), () => finish());
	onMount(() => begin());
	onDestroy(() => clock.stop());

	const r = $derived(ROUNDS[i]);
	const wrong = $derived(calls.filter((c, k) => c !== ROUNDS[k].answer).length);
	const fallen = $derived(wrong >= 2);

	function begin() {
		stage = 'play';
		if (!frozen) clock.start();
	}
	function call(c: Call) {
		if (reveal || stage !== 'play' || !r) return;
		clock.stop();
		game.pick(r.id, CALLS.indexOf(c));
	}
	$effect(() => {
		if (fallen && stage === 'play') setTimeout(finish, 1800);
	});
	function next() {
		if (fallen) return;
		if (i + 1 >= ROUNDS.length) return finish();
		i += 1;
		if (!frozen) clock.start();
	}
	function finish() {
		clock.stop();
		stage = 'done';
	}
	function onkey(e: KeyboardEvent) {
		// The studio shows every simulation at once: a key would answer them all.
		if (stage !== 'play' || frozen) return;
		if (reveal && e.key === 'Enter') return next();
		if (e.key === '1') call('wait');
		if (e.key === '2') call('now');
	}

	const won = $derived(!fallen && calls.length === ROUNDS.length);
	function leave() {
		game.finish();
	}

	/** Each crooked block shifts the rest of the stack a little further over. */
	const placed = $derived(
		calls.map((c, k) => {
			const bad = c !== ROUNDS[k].answer;
			const before = calls.slice(0, k).filter((x, n) => x !== ROUNDS[n].answer).length;
			return { r: ROUNDS[k], bad, shift: (before + (bad ? 1 : 0)) * 14 * (k % 2 ? 1 : -1) * (bad ? 1 : 0.4), tilt: bad ? (k % 2 ? 6 : -5) : 0 };
		})
	);
</script>

<svelte:window onkeydown={onkey} />

<SimFrame
	{tone}
	kicker="Challenge · {board ? BOARDS[board].name : 'The Pipeline'}"
	title="Dependency Tower"
	{stage}
	meters={[
		{ label: 'Release', value: `${Math.min(i + 1, ROUNDS.length)}/${ROUNDS.length}` },
		{ label: 'Wobble', value: `${wrong}/2`, low: wrong > 0 },
		{ label: 'Time', value: `${clock.secs}s`, low: clock.left < 15000 }
	]}
	pct={clock.pct}
	how={[
		'Your team waits 24 hours before installing any new version, in case it turns out to be malicious.',
		'Choose Wait for a brand-new version. Choose Install now if it fixes a security hole or is already more than 24 hours old.',
		'Each right call stacks a block. Two wrong calls and the tower falls. Keys: 1 Wait, 2 Install now.'
	]}
	{edges}
	{seconds}
	baseSeconds={BASE}
	result={{
		won,
		headline: fallen ? 'The tower fell' : won ? 'The tower stands' : 'Out of time',
		text: won
			? `${payLine('dependency-tower', won, calls.length - wrong, ROUNDS.length)} ${calls.length - wrong} of ${ROUNDS.length} right: wait on what's new, patch what's urgent.`
			: `${payLine('dependency-tower', won, calls.length - wrong, ROUNDS.length, game.current?.career === 'architect')} The delay is for brand-new versions; the exception is for fixes you can’t wait on.`
	}}
	ondone={leave}
>
	<div class="play">
		<section class="desk">
			<div class="policy"><Icon name="clock" size={14} /> Release-age delay: <b>{DELAY} hours</b> · security-patch exception: on</div>
			{#key i}
				<article class="release" class:advisory={!!r.advisory}>
					<header>
						<Icon name="package" size={18} />
						<b>{r.pkg}</b>
						<code>{r.from} → {r.to}</code>
					</header>
					<dl>
						<dt>Published</dt>
						<dd class:fresh={r.hours < DELAY}>{r.age}{r.hours < DELAY ? ' · inside your delay' : ' · past your delay'}</dd>
						<dt>Advisory</dt>
						<dd>
							{#if r.advisory}<span class="sev {r.advisory.level.toLowerCase()}">{r.advisory.level}</span> {r.advisory.text}{:else}None{/if}
						</dd>
						<dt>Notes</dt>
						<dd>{r.notes}</dd>
					</dl>
				</article>
			{/key}
			{#if !reveal}
				<div class="calls">
					<button class="call wait" onclick={() => call('wait')}>
						<span class="key">1</span><Icon name="clock" size={18} /><b>Wait out the delay</b>
						<small>Install it once it is {DELAY} hours old</small>
					</button>
					<button class="call now" onclick={() => call('now')}>
						<span class="key">2</span><Icon name="download" size={18} /><b>Install now</b>
						<small>{r.hours < DELAY ? 'Uses the security-patch exception' : 'It’s already past the delay'}</small>
					</button>
				</div>
			{:else}
				{@const ok = calls[i] === r.answer}
				<div class="after" class:ok>
					<span class="v">{ok ? 'Good call' : fallen ? 'Too wobbly' : 'The tower wobbles'}</span>
					<p>{r.after}</p>
					{#if !fallen}
						<button class="btn primary" onclick={next}>{i + 1 >= ROUNDS.length ? 'See the tower' : 'Next release'} <Icon name="arrow-right" size={14} /></button>
					{/if}
				</div>
			{/if}
		</section>

		<section class="stage" aria-label="The tower">
			<div class="tower" class:fallen class:sway={wrong > 0 && !fallen} style="--sway:{wrong * 1.4}deg">
				{#each placed as b, k (k)}
					<div class="block" class:bad={b.bad} style="--x:{b.shift}px; --t:{b.tilt}deg; --k:{k}">
						<Icon name={b.bad ? 'alert-triangle' : 'check'} size={12} strokeWidth={2.4} />
						{b.r.pkg}@{b.r.to}
					</div>
				{/each}
			</div>
			<div class="ground"></div>
			<span class="cap">{fallen ? 'Two wrong calls: down it goes.' : `${ROUNDS.length - calls.length} to go`}</span>
		</section>
	</div>

	{#snippet recap()}
		<ul class="recap">
			{#each ROUNDS as x, k (k)}
				{@const c = calls[k]}
				<li class:good={c === x.answer}>
					<Icon name={c === x.answer ? 'check' : 'x'} size={14} strokeWidth={2.5} />
					<span>{x.pkg}@{x.to} · {x.advisory ? `${x.advisory.level} fix` : 'no advisory'}, {x.age}</span>
					<em>{x.answer === 'wait' ? 'Wait' : 'Install now'}{c && c !== x.answer ? ` · you chose ${c === 'wait' ? 'wait' : 'install'}` : ''}{!c ? ' · not reached' : ''}</em>
				</li>
			{/each}
		</ul>
	{/snippet}
</SimFrame>

<style>
	.play {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 360px;
		gap: 18px;
		align-items: stretch;
	}
	.desk {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.policy {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 8px 12px;
		border-radius: 10px;
		background: rgba(45, 212, 191, 0.07);
		border: 1px solid rgba(45, 212, 191, 0.22);
		font-size: 0.8rem;
		color: #99f6e4;
	}
	.release {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 18px 20px;
		border-radius: 16px;
		background: #070c12;
		border: 1px solid rgba(255, 255, 255, 0.1);
		box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
		animation: arrive 360ms ease-out both;
	}
	.release.advisory {
		border-color: rgba(251, 146, 60, 0.4);
	}
	@keyframes arrive {
		from {
			opacity: 0;
			transform: translateY(-14px);
		}
	}
	.release header {
		display: flex;
		align-items: center;
		gap: 10px;
		color: #fdba74;
	}
	.release header b {
		font-size: 1.3rem;
		color: #eef4f6;
	}
	.release header code {
		margin-left: auto;
		font-family: var(--mono);
		font-size: 0.9rem;
		color: #c9d4d9;
	}
	dl {
		display: grid;
		grid-template-columns: 90px 1fr;
		gap: 8px 12px;
		margin: 0;
		font-size: 0.86rem;
	}
	dt {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: #7b8a92;
		padding-top: 3px;
	}
	dd {
		margin: 0;
		color: #dbe5ea;
		line-height: 1.45;
	}
	dd.fresh {
		color: #fde68a;
	}
	.sev {
		display: inline-block;
		padding: 1px 8px;
		margin-right: 4px;
		border-radius: 999px;
		font-size: 0.68rem;
		font-weight: 800;
		text-transform: uppercase;
	}
	.sev.critical {
		background: #fb7185;
		color: #1a0509;
	}
	.sev.high {
		background: #fb923c;
		color: #1a0b04;
	}
	.sev.moderate {
		background: #fde68a;
		color: #1a1204;
	}
	.calls {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
	}
	.call {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
		padding: 16px;
		border-radius: 14px;
		border: 1px solid rgba(255, 255, 255, 0.12);
		background: rgba(255, 255, 255, 0.03);
		text-align: left;
		cursor: pointer;
		transition: transform 120ms, border-color 120ms;
	}
	.call:hover {
		transform: translateY(-2px);
	}
	.call.wait {
		color: #5eead4;
	}
	.call.wait:hover {
		border-color: #5eead4;
	}
	.call.now {
		color: #fdba74;
	}
	.call.now:hover {
		border-color: #fdba74;
	}
	.call b {
		font-size: 0.98rem;
		color: #eef4f6;
	}
	.call small {
		font-size: 0.74rem;
		color: #9fb0b8;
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
	.after {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		padding: 16px 18px;
		border-radius: 14px;
		background: rgba(251, 113, 133, 0.07);
		border: 1px solid rgba(251, 113, 133, 0.3);
	}
	.after.ok {
		background: rgba(52, 211, 153, 0.07);
		border-color: rgba(52, 211, 153, 0.3);
	}
	.after .v {
		font-family: var(--mono);
		font-size: 0.62rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #fda4af;
	}
	.after.ok .v {
		color: #34d399;
	}
	.after p {
		margin: 0;
		font-size: 0.92rem;
		line-height: 1.5;
		color: #e6eef1;
	}
	.after .btn {
		align-self: flex-end;
	}

	/* The tower. */
	.stage {
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		align-items: center;
		min-height: 380px;
		padding: 16px;
		border-radius: 18px;
		overflow: hidden;
		background:
			radial-gradient(80% 60% at 50% 100%, rgba(45, 212, 191, 0.12), transparent 70%),
			#060b10;
		border: 1px solid rgba(255, 255, 255, 0.08);
	}
	.tower {
		display: flex;
		flex-direction: column-reverse;
		align-items: center;
		gap: 3px;
		transform-origin: 50% 100%;
	}
	.tower.sway {
		animation: sway 2.4s ease-in-out infinite;
	}
	@keyframes sway {
		0%,
		100% {
			transform: rotate(calc(var(--sway) * -1));
		}
		50% {
			transform: rotate(var(--sway));
		}
	}
	.tower.fallen {
		animation: fall 1.2s cubic-bezier(0.55, 0, 0.9, 0.4) forwards;
	}
	@keyframes fall {
		to {
			transform: rotate(78deg) translateY(40px);
			opacity: 0.35;
		}
	}
	.block {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		width: 220px;
		height: 38px;
		border-radius: 6px;
		background: linear-gradient(180deg, rgba(45, 212, 191, 0.32), rgba(45, 212, 191, 0.14));
		border: 1px solid rgba(94, 234, 212, 0.6);
		color: #ccfbf1;
		font-family: var(--mono);
		font-size: 0.74rem;
		transform: translateX(var(--x)) rotate(var(--t));
		animation: drop 420ms cubic-bezier(0.3, 1.4, 0.5, 1) both;
	}
	.block.bad {
		background: linear-gradient(180deg, rgba(251, 113, 133, 0.32), rgba(251, 113, 133, 0.14));
		border-color: rgba(251, 113, 133, 0.65);
		color: #fecdd3;
	}
	@keyframes drop {
		from {
			opacity: 0;
			transform: translateX(var(--x)) translateY(-220px) rotate(var(--t));
		}
	}
	.ground {
		width: 280px;
		height: 10px;
		margin-top: 4px;
		border-radius: 3px;
		background: #f5c451;
		box-shadow: 0 0 20px rgba(245, 196, 81, 0.4);
	}
	.cap {
		margin-top: 10px;
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: #8fa0a8;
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
	}
	.recap em {
		font-style: normal;
		font-size: 0.74rem;
		color: #9fb0b8;
	}
	@media (prefers-reduced-motion: reduce) {
		.tower.sway,
		.block,
		.release {
			animation: none;
		}
	}
	@media (max-width: 900px) {
		.play {
			grid-template-columns: 1fr;
		}
		.calls {
			grid-template-columns: 1fr;
		}
	}
</style>
