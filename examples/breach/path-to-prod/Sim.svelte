<script lang="ts">
	// A simulation as the table plays it: SimFrame's clock and result around
	// one shared minigame round per thing to call. The engine deals the round
	// and judges every pick (D11); this walks the player through it, hands each
	// answer up, and shows the verdict that comes back. A phish your email
	// filtering quarantined arrives settled and is never played.
	import { onDestroy, onMount, untrack } from 'svelte';
	import { Icon } from 'showcase';
	import InspectRound from '../minigames/inspect/InspectRound.svelte';
	import SettingsRound from '../minigames/settings/SettingsRound.svelte';
	import Steps from '../minigames/steps/Steps.svelte';
	import Mail from '../minigames/surfaces/Mail.svelte';
	import type { Call } from '../minigames/parts/Calls.svelte';
	import type { InspectAnswer } from '../minigames/round.js';
	import SimFrame from './SimFrame.svelte';
	import Consent from './surfaces/Consent.svelte';
	import Diff from './surfaces/Diff.svelte';
	import Release, { type ReleaseShow } from './surfaces/Release.svelte';
	import Terminal from './surfaces/Terminal.svelte';
	import { Clock } from './clock.svelte.js';
	import { BOARDS, FIXES, KIND, MINI_GAMES, payLine, TRUST_RULE, type MiniGameId } from './game.js';
	import type { Game } from './game.svelte.js';
	import {
		accessShow,
		commitItem,
		commitParts,
		commitVerdict,
		FIX_ORDER,
		installStep,
		judged,
		permMask,
		phishItem,
		phishParts,
		phishVerdict,
		releaseItem,
		releaseVerdict,
		stepsVerdict,
		TOWER_CALLS,
		units
	} from './sims.js';

	interface Props {
		game: Game;
		/** A still copy, for the game studio: the clock never starts. */
		frozen?: boolean;
	}
	let { game, frozen = false }: Props = $props();

	/** Release-age delay, in hours: Dependency Tower's policy. */
	const DELAY = 24;
	/** Wrong calls that bring the tower down. */
	const FALL = 2;

	const round = $derived(game.round_);
	const id = $derived((round?.game ?? 'should-install') as MiniGameId);
	const meta = $derived(MINI_GAMES[id]);
	const all = $derived(round ? units(id, round) : []);
	const play = $derived(all.filter((u) => !u.settled));
	const verdicts = $derived(all.map((u) => (round ? judged(round, u) : null)));
	const verdictOf = (u: (typeof all)[number]) => verdicts[all.indexOf(u)];

	const seconds = $derived(round?.seconds ?? 40);
	const edges = $derived(round?.edges ?? []);
	const need = $derived(round?.need ?? 1);
	const tone = KIND.scenario.color;
	const board = untrack(() => game.boardOf(game.current!));
	const kicker = $derived(`Challenge · ${board ? BOARDS[board].name : 'Anywhere'}`);
	/** Where the clock stops while a verdict is read. */
	const pauses = $derived(id === 'should-install' || id === 'ai-should-install' || id === 'dependency-tower');

	let stage = $state<'play' | 'done'>('play');
	let i = $state(0);
	const unit = $derived(play[i]);
	const vs = $derived(unit ? verdictOf(unit) : null);

	const clock = new Clock(untrack(() => seconds), () => finish());
	onMount(() => {
		if (!frozen && play.length) clock.start();
	});
	onDestroy(() => clock.stop());

	// Every line, mail and request the engine has judged right, and wrong.
	const right = $derived(
		id === 'commit-check'
			? (round?.verdict ?? []).filter((v) => v.pick === 1 && v.right).length
			: verdicts.filter((v) => v?.[0].right).length
	);
	const wrong = $derived(verdicts.filter((v) => v && !v.every((x) => x.right)).length);
	const handled = $derived(play.filter((u) => verdictOf(u)).length);
	const fallen = $derived(id === 'dependency-tower' && wrong >= FALL);
	const total = $derived(id === 'commit-check' ? need : all.length);

	$effect(() => {
		if (!vs || stage !== 'play') return;
		if (pauses || handled === play.length) clock.stop();
		if (fallen) {
			const t = setTimeout(finish, 1800);
			return () => clearTimeout(t);
		}
	});

	function next() {
		if (i + 1 >= play.length) return finish();
		i += 1;
		if (pauses && !frozen) clock.start();
	}
	function finish() {
		clock.stop();
		stage = 'done';
	}

	// ── Handing each answer to the engine ───────────────────────────────────
	function callOf(a: InspectAnswer) {
		if (!unit) return;
		if (id === 'commit-check') {
			// The push judges every line: a flag reports a leak, the rest pass.
			for (const line of unit.ids) game.pick(line, a.flagged.includes(line) ? 1 : 0);
			return;
		}
		const choice = id === 'phish-or-legit' ? (a.call === 'phish' ? 1 : 0) : TOWER_CALLS.indexOf(a.call as 'wait' | 'now');
		game.pick(unit.ids[0], choice);
	}

	/** Least Privilege's switches: everything it asked for, on, to start. */
	let perms = $state<boolean[]>([]);
	$effect.pre(() => {
		if (id === 'least-privilege' && unit && round) {
			const n = accessShow(round, unit).perms.length;
			untrack(() => perms.length !== n && (perms = Array(n).fill(true)));
		}
	});

	// ── The result, as the engine will pay it ───────────────────────────────
	const reportedAll = $derived(
		id === 'phish-or-legit' &&
			all.some((u, k) => !u.settled && verdicts[k]?.[0].correct?.[0] === 1) &&
			all.every((u, k) => u.settled || verdicts[k]?.[0].correct?.[0] !== 1 || verdicts[k]?.[0].pick === 1)
	);
	const won = $derived.by(() => {
		switch (id) {
			case 'dependency-tower':
				return !fallen && handled === all.length;
			case 'commit-check':
			case 'least-privilege':
				return verdicts.every((v) => v?.every((x) => x.right));
			default:
				return right >= Math.min(need, all.length);
		}
	});
	const architect = untrack(() => game.current?.career === 'architect');
	const keyhaven = untrack(() => !!game.current?.vendors.some((v) => v.id === 'keyhaven'));
	const result = $derived.by(() => {
		const pay = payLine(id, won, right, total, architect);
		switch (id) {
			case 'phish-or-legit':
				return {
					won,
					headline: `${right} of ${all.length} called right`,
					text: won
						? `${pay}${reportedAll ? ' You reported every phish that reached you: +1 more Trust.' : ''}${keyhaven ? ' Keyhaven’s sign-in: +1 more.' : ''}`
						: `${pay} Phishing is defended in layers, and reporting is the layer you control.`
				};
			case 'dependency-tower':
				return {
					won,
					headline: fallen ? 'The tower fell' : won ? 'The tower stands' : 'Out of time',
					text: won
						? `${pay} ${right} of ${all.length} right: wait on what’s new, patch what’s urgent.`
						: `${pay} The delay is for brand-new versions; the exception is for fixes you can’t wait on.`
				};
			case 'commit-check':
				return {
					won,
					headline: won ? 'Caught before the push' : `${right} of ${need} leaks caught`,
					text: won
						? `${pay} Nothing secret left the building. Keep secrets in the secret store and let code read them at run time.`
						: `${pay} Anything pushed is exposed: rotate it, then remove it from history.`
				};
			case 'least-privilege':
				return {
					won,
					headline: `${right} of ${all.length} installed with just what they need`,
					text: won
						? `${pay} Every app got its job's access and nothing more.`
						: `${pay} Access a job doesn't need is what a hijacked app uses.`
				};
			default:
				return {
					won,
					headline: `${right} of ${all.length} stopped`,
					text: won ? pay : `You needed ${need}. ${pay}`
				};
		}
	});

	const HOW: Partial<Record<MiniGameId, string[]>> = {
		'phish-or-legit': [
			'Flag anything that looks off: the sender, the reply-to, the subject, the greeting, what it asks, an attachment, the link.',
			'Point at a button to see where its link really goes.',
			'Report the phish and keep the rest. Reporting every phish that reaches you earns Trust.'
		],
		'dependency-tower': [
			`Your team waits ${DELAY} hours before installing any new version, in case it turns out to be malicious.`,
			`Wait on a brand-new version. Install now if it fixes a security hole or is already past ${DELAY} hours.`,
			'Each right call stacks a block. Two wrong calls and the tower falls.'
		],
		'commit-check': [
			'This commit is about to be pushed. Flag every line that would leak a secret.',
			'Some lines only look risky. Flag one that’s fine and the catch doesn’t count.',
			'Push when you have all three.'
		],
		'least-privilege': [
			'An app asks for access to do one job, with everything it wants switched on.',
			'Switch off what the job doesn’t need, keep what it does.',
			'Install it. Each request must be left with exactly what its job needs.'
		]
	};
	const how = $derived(
		HOW[id] ?? [`Every request is unsafe: pick the control that stops it.`, `Stop ${need} of ${all.length} to win.`, TRUST_RULE]
	);
	const meters = $derived([
		{ label: id === 'commit-check' ? 'Leaks' : 'Called', value: id === 'commit-check' ? need : `${handled}/${play.length}` },
		...(id === 'dependency-tower' ? [{ label: 'Wobble', value: `${wrong}/${FALL}`, low: wrong > 0 }] : []),
		...(all.length > play.length ? [{ label: 'Quarantined', value: all.length - play.length }] : []),
		{ label: 'Time', value: `${clock.secs}s`, low: clock.pct < 0.25 }
	]);

	const PHISH_CALLS: Call[] = [
		{ id: 'phish', label: 'Report phish', icon: 'flag', tone: 'bad' },
		{ id: 'legit', label: 'Keep it', icon: 'check', tone: 'good' }
	];
	const TOWER: Call[] = [
		{ id: 'wait', label: 'Wait out the delay', icon: 'clock' },
		{ id: 'now', label: 'Install now', icon: 'download' }
	];
	const PUSH: Call[] = [{ id: 'push', label: 'Push it', icon: 'send' }];

	/** The tower so far: each release called, straight or leaning. */
	const blocks = $derived(
		all.flatMap((u, k) => {
			const v = verdicts[k];
			if (!v || !round) return [];
			const r = round.items.find((x) => x.id === u.ids[0])!.show as unknown as ReleaseShow;
			return [{ label: `${r.pkg}@${r.to}`, bad: !v[0].right }];
		})
	);
	const recapLabel = (k: number) => {
		const it = round?.items.find((x) => x.id === all[k].ids[0]);
		const s = (it?.show ?? {}) as Record<string, unknown>;
		return String(s.subject ?? s.cmd ?? (s.pkg ? `${s.pkg}@${s.to}` : (s.app ?? 'The commit')));
	};
</script>

{#snippet lesson(text: string, ok: boolean)}
	<div class="lesson" class:ok>
		<span class="v">{ok ? 'Good call' : fallen ? 'Too wobbly' : 'Not quite'}</span>
		{#if text}<p>{text}</p>{/if}
		{#if !fallen}
			<button class="btn primary" onclick={next}
				>{i + 1 >= play.length ? 'See the result' : 'Next'} <Icon name="arrow-right" size={14} /></button
			>
		{/if}
	</div>
{/snippet}

<SimFrame {tone} {kicker} title={meta.name} {stage} {meters} pct={clock.pct} {how} {edges} {seconds} baseSeconds={seconds - edges.length * 10} {result} ondone={() => game.finish()}>
	{#if round && unit}
		{#key unit.ids[0]}
			{#if id === 'phish-or-legit'}
				{@const item = phishItem(round, unit)}
				<InspectRound
					{item}
					verdict={vs ? phishVerdict(vs[0]) : null}
					oncommit={callOf}
					calls={PHISH_CALLS}
					parts={phishParts(item)}
					flags
					task="Flag what looks off, then report it or keep it."
					noFlags={vs?.[0].detail?.[0]}
				>
					{#snippet surface({ item, spot, toggle })}<Mail {item} {spot} {toggle} />{/snippet}
				</InspectRound>
				{#if vs}{@render lesson(vs[0].reason, vs[0].right)}{/if}
			{:else if id === 'dependency-tower'}
				{@const item = releaseItem(round, unit)}
				<InspectRound
					{item}
					verdict={vs ? releaseVerdict(vs[0]) : null}
					oncommit={callOf}
					calls={TOWER}
					task="Release-age delay: {DELAY} hours, with a security-patch exception. Wait, or install now?"
					noFlags=""
				>
					{#snippet surface({ item })}<Release {item} delay={DELAY} {blocks} {fallen} />{/snippet}
					{#snippet answered()}{/snippet}
				</InspectRound>
				{#if vs}{@render lesson(vs[0].reason, vs[0].right)}{/if}
			{:else if id === 'commit-check'}
				{@const item = commitItem(round)}
				<InspectRound
					{item}
					verdict={vs ? commitVerdict(vs) : null}
					oncommit={callOf}
					calls={PUSH}
					parts={commitParts(item.lines)}
					flags
					task="Flag every line that would leak a secret, then push."
				>
					{#snippet surface({ item, spot, toggle })}<Diff message={item.message} lines={item.lines} {spot} {toggle} />{/snippet}
				</InspectRound>
				{#if vs}{@render lesson(vs.every((v) => v.right) ? 'Every leak caught, and nothing that was fine.' : 'A leak got through, or a line that was fine was flagged with them.', vs.every((v) => v.right))}{/if}
			{:else if id === 'least-privilege'}
				{@const ask = accessShow(round, unit)}
				{@const needed = vs?.[0].correct ?? []}
				<SettingsRound item={{ go: 'Install' }} verdict={vs ? { ok: vs[0].right } : null} oncommit={() => game.pick(unit.ids[0], permMask(perms))}>
					{#snippet brief({ answered })}
						<p class="task">{ask.job}</p>
						{#if answered}
							<ul class="whys">
								{#each ask.perms as p, k (p.scope)}
									<li class:good={perms[k] === needed.includes(k)}>
										<Icon name={perms[k] === needed.includes(k) ? 'check' : 'x'} size={13} strokeWidth={2.4} />
										<span><b>{p.label}</b> {vs?.[0].detail?.[k]}</span>
									</li>
								{/each}
							</ul>
						{:else}
							<p class="fine">Switch off what the job doesn’t need.</p>
						{/if}
					{/snippet}
					{#snippet device({ answered })}
						<Consent item={ask} bind:on={perms} need={answered ? needed : undefined} locked={answered} />
					{/snippet}
				</SettingsRound>
				{#if vs}{@render lesson('', vs[0].right)}{/if}
			{:else}
				{@const it = round.items.find((x) => x.id === unit.ids[0])!}
				{@const show = it.show as { cmd: string; who: string; facts: string[] }}
				<Steps item={installStep(vs?.[0])} verdict={vs ? stepsVerdict(vs[0]) : null} oncommit={(picks) => game.pick(unit.ids[0], picks[0])}>
					{#snippet device()}<Terminal who={show.who} cmd={show.cmd} lines={show.facts} />{/snippet}
					{#snippet aside()}
						{#if vs}
							{@const best = vs[0].correct?.[0] ?? 0}
							<p class="fine">{vs[0].detail?.[0]} · best answer: {FIXES[FIX_ORDER[best]].label}</p>
						{:else}
							{@const held = FIX_ORDER.filter((f) => FIXES[f].control && game.current?.controls.includes(FIXES[f].control!))}
							{#if held.length}<p class="fine">In your hand: {held.map((f) => FIXES[f].label).join(', ')}</p>{/if}
						{/if}
					{/snippet}
				</Steps>
				{#if vs}{@render lesson('', vs[0].right)}{/if}
			{/if}
		{/key}
	{:else if round}
		<p class="fine">Everything in this round was settled before it reached you.</p>
		<button class="btn primary" onclick={finish}>See the result</button>
	{/if}

	{#snippet recap()}
		<ul class="recap">
			{#each all as u, k (u.ids[0])}
				{@const v = verdicts[k]}
				{@const ok = !!v?.every((x) => x.right)}
				<li class:good={ok}>
					<Icon name={ok ? 'check' : 'x'} size={14} strokeWidth={2.5} />
					<span>{recapLabel(k)}</span>
					<em>{u.settled ? 'Quarantined' : v ? (ok ? 'Right' : 'Missed') : 'Not reached'}</em>
				</li>
			{/each}
		</ul>
	{/snippet}
</SimFrame>

<style>
	.lesson {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 16px;
		padding: 12px 16px;
		border-radius: var(--radius-control);
		border: 1px solid color-mix(in srgb, var(--bad) 35%, transparent);
		background: color-mix(in srgb, var(--bad) 8%, transparent);
	}
	.lesson.ok {
		border-color: color-mix(in srgb, var(--good) 35%, transparent);
		background: color-mix(in srgb, var(--good) 8%, transparent);
	}
	.lesson .v {
		font-weight: 700;
		color: var(--bad);
	}
	.lesson.ok .v {
		color: var(--good);
	}
	.lesson p {
		flex: 1 1 320px;
		margin: 0;
		font-size: 0.88rem;
		line-height: 1.5;
		color: var(--fg-muted);
	}
	.lesson .btn {
		margin-left: auto;
	}
	.task {
		margin: 0;
		font-size: 0.95rem;
		line-height: 1.55;
	}
	.fine {
		margin: 0;
		font-size: 0.8rem;
		color: var(--fg-dim);
	}
	.whys {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 0.82rem;
		line-height: 1.45;
	}
	.whys li {
		display: flex;
		gap: 8px;
		color: color-mix(in srgb, var(--bad) 35%, var(--fg));
	}
	.whys li.good {
		color: color-mix(in srgb, var(--good) 35%, var(--fg));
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
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 12px;
		border-radius: var(--radius-control);
		background: var(--surface-raised);
		color: var(--bad);
	}
	.recap li.good {
		color: var(--good);
	}
	.recap span {
		flex: 1;
		color: var(--fg);
		font-size: 0.86rem;
	}
	.recap em {
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.72rem;
		color: var(--fg-dim);
	}
</style>
