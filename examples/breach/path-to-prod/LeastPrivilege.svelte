<script lang="ts">
	// Least Privilege: a bot or an AI agent asks for access to do one job, the
	// way an install or consent screen does: everything it asks for, switched
	// on. Switch off what the job doesn't need, keep what it does, and install.
	// Two requests a play, drawn in turn from the pool.
	import { onDestroy, onMount, untrack } from 'svelte';
	import { Icon, type IconName } from 'showcase';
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

	type Perm = { label: string; scope: string; need?: boolean; why?: string };
	type Request = { id: string; app: string; kind: string; icon: IconName; job: string; perms: Perm[] };

	// The engine deals the two requests and judges each install (D11): what
	// each permission was for arrives with the verdict.
	const dealt = $derived(game.round_);
	const verdictOf = (id: string) => dealt?.verdict.find((v) => v.item === id);
	const asks: Request[] = $derived(
		(dealt?.items ?? []).map((it) => {
			const show = it.show as Omit<Request, 'id'>;
			const v = verdictOf(it.id);
			return { id: it.id, ...show, perms: show.perms.map((p, k) => (v ? { ...p, need: !!v.correct?.includes(k), why: v.detail?.[k] } : p)) };
		})
	);

	const edges = $derived(dealt?.edges ?? []);
	const seconds = $derived(dealt?.seconds ?? 50);
	/** The clock before edges: SimFrame shows what they added. */
	const BASE = $derived(seconds - edges.length * 10);
	const tone = KIND.scenario.color;
	const board = untrack(() => game.boardOf(game.current!));

	let stage = $state<'play' | 'done'>('play');
	let round = $state(0);
	/** What's switched on: everything it asked for, to start. */
	let on = $state<boolean[]>([]);
	$effect(() => {
		if (asks[round] && on.length !== asks[round].perms.length) on = asks[round].perms.map(() => true);
	});

	const ask = $derived(asks[round]);
	const installed = $derived(!!ask && !!verdictOf(ask.id));
	const ok = (k: number) => on[k] === !!ask.perms[k].need;
	const clean = $derived(!!ask && !!verdictOf(ask.id)?.right);
	const right = $derived(asks.filter((a) => verdictOf(a.id)?.right).length);
	const over = $derived(
		asks.reduce((n, a, i) => {
			const v = verdictOf(a.id);
			if (!v) return n;
			return n + a.perms.filter((_, k) => (v.pick >> k) & 1 && !v.correct?.includes(k)).length;
		}, 0)
	);

	const clock = new Clock(untrack(() => seconds), () => (stage = 'done'));
	onMount(() => {
		if (!frozen) clock.start();
	});
	onDestroy(() => clock.stop());

	function install() {
		if (installed || stage !== 'play' || !ask) return;
		game.pick(ask.id, on.reduce((m, v, k) => (v ? m | (1 << k) : m), 0));
	}
	function next() {
		if (round + 1 >= asks.length) {
			clock.stop();
			stage = 'done';
			return;
		}
		round += 1;
		on = asks[round].perms.map(() => true);
	}
	const won = $derived(right === asks.length);
	function leave() {
		game.finish();
	}
</script>

<SimFrame
	{tone}
	kicker="Challenge · {board ? BOARDS[board].name : 'Anywhere'}"
	title="Least Privilege"
	{stage}
	meters={[
		{ label: 'Request', value: `${round + 1}/${asks.length}` },
		{ label: 'Right', value: right },
		{ label: 'Over-granted', value: over, low: over > 0 },
		{ label: 'Time', value: `${clock.secs}s`, low: clock.left < 12000 }
	]}
	pct={clock.pct}
	how={[
		'Read the job. Everything it asked for starts switched on.',
		'Switch off anything the job doesn’t need. Keep what it does need, or it can’t do the job.',
		'Install, see what each permission was for, then take the next request.'
	]}
	{edges}
	{seconds}
	baseSeconds={BASE}
	result={{
		won,
		headline: won ? 'Exactly enough, every time' : `${right} of ${asks.length} installed with just enough`,
		text: won
			? `${payLine('least-privilege', won, right, asks.length)} Each one can do its job and nothing more, so a hijacked bot or a tricked agent can’t do much.`
			: `${payLine('least-privilege', won, right, asks.length)} Review what each integration holds, and take back what its job doesn’t use.`
	}}
	ondone={leave}
>
	<div class="consent">
		<header>
			<i><Icon name={ask.icon} size={22} strokeWidth={2} /></i>
			<span class="who">
				<b>{ask.app}</b>
				<small>{ask.kind} · wants access</small>
			</span>
		</header>
		<p class="job"><em>The job</em>{ask.job}</p>
		<ul class="perms">
			{#each ask.perms as p, k (p.scope)}
				<li class:ok={installed && ok(k)} class:over={installed && on[k] && !p.need} class:under={installed && !on[k] && p.need}>
					<button
						role="switch"
						aria-checked={on[k]}
						class="switch"
						class:on={on[k]}
						disabled={installed || stage !== 'play'}
						onclick={() => (on[k] = !on[k])}
						aria-label="{p.label}: {on[k] ? 'granted' : 'off'}"
					><span></span></button>
					<span class="what">
						<b>{p.label}</b>
						<code>{p.scope}</code>
						{#if installed}
							<small>
								{#if ok(k)}<Icon name="check" size={11} strokeWidth={3} />{:else}<Icon name="x" size={11} strokeWidth={3} />{/if}
								{p.need ? (on[k] ? 'Needed. ' : 'It needed this: the job won’t work. ') : on[k] ? 'Too much. ' : 'Right to leave off. '}{p.why}
							</small>
						{/if}
					</span>
				</li>
			{/each}
		</ul>
		<footer>
			{#if installed}
				<span class="verdict" class:good={clean}>{clean ? 'Just enough.' : 'Not quite: see each permission above.'}</span>
				<button class="btn primary" onclick={next} disabled={stage !== 'play'}>{round + 1 >= asks.length ? 'Finish' : 'Next request'} <Icon name="arrow-right" size={14} /></button>
			{:else}
				<button class="btn primary" onclick={install} disabled={stage !== 'play'}><Icon name="download" size={14} /> Install</button>
			{/if}
		</footer>
	</div>
</SimFrame>

<style>
	.consent {
		display: flex;
		flex-direction: column;
		gap: 14px;
		max-width: 760px;
		margin: 0 auto;
		padding: 22px 24px;
		border-radius: 18px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		background: #070c12;
		box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
	}
	header {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	header i {
		display: grid;
		place-items: center;
		width: 46px;
		height: 46px;
		border-radius: 12px;
		background: #34d399;
		color: #06090d;
	}
	.who {
		display: flex;
		flex-direction: column;
	}
	.who b {
		font-size: 1.15rem;
	}
	.who small {
		font-size: 0.76rem;
		color: #9fb0b8;
	}
	.job {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding: 12px 14px;
		border-radius: 12px;
		background: rgba(52, 211, 153, 0.06);
		border: 1px solid rgba(52, 211, 153, 0.25);
		font-size: 0.95rem;
		line-height: 1.45;
	}
	.job em {
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #34d399;
	}
	.perms {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.perms li {
		display: grid;
		grid-template-columns: 46px minmax(0, 1fr);
		align-items: start;
		gap: 12px;
		padding: 10px 12px;
		border-radius: 12px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		background: rgba(255, 255, 255, 0.02);
	}
	.perms li.ok {
		border-color: rgba(52, 211, 153, 0.4);
	}
	.perms li.over,
	.perms li.under {
		border-color: rgba(251, 113, 133, 0.5);
		background: rgba(251, 113, 133, 0.06);
	}
	.switch {
		position: relative;
		width: 42px;
		height: 24px;
		margin-top: 2px;
		padding: 0;
		border-radius: 999px;
		border: 0;
		background: rgba(255, 255, 255, 0.14);
		cursor: pointer;
		transition: background 140ms;
	}
	.switch span {
		position: absolute;
		top: 3px;
		left: 3px;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: #e6eef1;
		transition: transform 140ms;
	}
	.switch.on {
		background: #34d399;
	}
	.switch.on span {
		transform: translateX(18px);
	}
	.switch:disabled {
		cursor: default;
		opacity: 0.8;
	}
	.what {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.what b {
		font-size: 0.9rem;
	}
	.what code {
		font-family: var(--mono);
		font-size: 0.72rem;
		color: #8fa0a8;
	}
	.what small {
		display: flex;
		gap: 5px;
		margin-top: 4px;
		font-size: 0.76rem;
		line-height: 1.4;
		color: #c9d4d9;
	}
	.ok small :global(svg) {
		color: #34d399;
	}
	.over small :global(svg),
	.under small :global(svg) {
		color: #fb7185;
	}
	footer {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 10px;
	}
	.verdict {
		margin-right: auto;
		font-size: 0.86rem;
		color: #fda4af;
	}
	.verdict.good {
		color: #34d399;
	}
</style>
