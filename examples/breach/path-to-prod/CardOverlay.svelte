<script lang="ts">
	// Whatever the space you landed on asks of you, one card at a time.
	import { fly, fade } from 'svelte/transition';
	import { Icon } from 'showcase';
	import CareerCard from './CareerCard.svelte';
	import GameCard from './GameCard.svelte';
	import RiskRegister from './RiskRegister.svelte';
	import Wallet from './Wallet.svelte';
	import Quiz from './Quiz.svelte';
	import { BOARD_PIECE, SPACE_PIECE, controlFace, eventCard, eventFace, scenarioFace, threatFace as threatCard, vendorFace, type Face } from './cards.js';
	import {
		ATTACKS,
		ATTACK_ORDER,
		BACKED_BY,
		BLOCK_TRUST,
		CLASH,
		DEFENSES,
		DEFENSE_ORDER,
		MAX_THROWS,
		type AttackId,
		type DefenseId,
		type ControlId,
		BOARDS,
		CAREERS,
		CONTROLS,
		CONTROL_COST,
		CONTROL_ORDER,
		controlPayoffs,
		TRUST_ALL,
		TRUST_RULE,
		EVENTS,
		FORKS,
		FOUNDER_PAYOUT,
		JUNIOR,
		KIND,
		MINI_GAMES,
		STABLE_PAYOUT,
		STOP,
		THREATS,
		VENDORS,
		spaceById,
		spaceLabel,
		levelOf,
		promotesTo,
		xpNeeded,
		type JuniorId,
		type ThreatId
	} from './game.js';
	import { salaryOf, type Card, type Game } from './game.svelte.js';

	interface Props {
		game: Game;
		card: Card;
		/** Drawn in place rather than over the board, with clocks stopped: the
		 *  game studio's gallery. */
		inline?: boolean;
	}
	let { game, card, inline = false }: Props = $props();

	const p = $derived(game.current!);
	/** Who must act on this card: the turn holder, or a duel's defender. */
	const actor = $derived(game.players.find((x) => x.seat === game.view?.acting) ?? p);
	const board = $derived(game.boardOf(p));
	const RESULT_UNIT: Partial<Record<string, string>> = {
		'should-install': 'stopped',
		'ai-should-install': 'stopped',
		'phish-or-legit': 'called right',
		'pipeline-plumber': 'fixed',
		'dependency-tower': 'right calls'
	};
	/** The junior role an Entry-Level player starts in, picked on the route card. */
	let junior = $state<JuniorId>('junior-dev');

	/** The card itself, dealt beside the choices, BREACH's face. */
	const face = $derived.by((): Face | null => {
		const c = p.look;
		switch (card.type) {
			case 'release':
				return eventFace('release', 'Release Day', 'payday', SPACE_PIECE.release, '#F5C451', c, [
					{ value: `+${card.amount}`, unit: 'chips' },
					{ value: '+1', unit: 'exp', tone: '#60a5fa' }
				], `+${card.amount}`);
			case 'scenario':
			case 'result':
				return scenarioFace(card.game, board, c);
			case 'vendor':
				return vendorFace(card.vendor, c, game.sees(p, card), game.vendorPrice(p, card.vendor));
			case 'threat':
			case 'peek':
				return card.threat ? threatCard(card.threat, null) : null;
			case 'quiz':
				return card.reason === 'threat' && card.threat ? threatCard(card.threat, null) : null;
			case 'moment':
				return eventFace('moment', 'Career moment', 'moment', SPACE_PIECE.moment, KIND.moment.color, c, [{ value: '+1–2', unit: 'trust', tone: '#F5C451' }]);
			case 'audit':
				return eventFace('audit', 'Annual Audit', 'stop', SPACE_PIECE.audit, '#e8eef2', c, [{ value: String(p.debt), unit: 'debt', tone: p.debt ? '#FB7185' : '#34D399' }]);
			case 'renewal':
				return eventFace('renewal', 'Vendor Renewal', 'stop', SPACE_PIECE.renewal, KIND.vendor.color, c, [{ value: String(p.vendors.length), unit: 'vendors' }]);
			case 'gate': {
				const b = BOARDS[card.board];
				return eventFace(`gate-${card.board}`, b.name, 'board gate', BOARD_PIECE[card.board], b.tone, c, [{ value: '✓', unit: 'cleared' }]);
			}
			case 'event':
				return eventCard(card.event, c);
			case 'duel':
				return eventFace('duel', 'Red vs Blue', 'head to head', SPACE_PIECE.duel, KIND.versus.color, c, [{ value: '+1', unit: 'trust' }]);
			case 'exit':
				return eventFace('exit', 'The Exit', 'finale', SPACE_PIECE.exit, '#F5C451', c, [
					{ value: `+${STABLE_PAYOUT}`, unit: 'stable', tone: '#34D399' },
					{ value: `${FOUNDER_PAYOUT(1).amount}–${FOUNDER_PAYOUT(8).amount}`, unit: 'founder' }
				]);
		}
		return null;
	});
	const tone = $derived(
		card.type === 'quiz'
			? card.reason === 'threat'
				? KIND.threat.color
				: '#F5C451'
			: card.type === 'fork'
			? KIND.fork.color
			: card.type === 'event'
				? KIND.event.color
				: card.type === 'threat' || card.type === 'peek'
			? KIND.threat.color
			: card.type === 'vendor'
				? KIND.vendor.color
				: card.type === 'release' || card.type === 'exit' || card.type === 'gate'
					? '#F5C451'
					: card.type === 'scenario' || card.type === 'result'
						? KIND.scenario.color
						: card.type === 'duel'
							? KIND.versus.color
							: '#e9d5ff'
	);

	const low = (name: string) => name[0].toLowerCase() + name.slice(1);
	/** What a Red vs Blue card stops and what gets past it, shown on its face. */
	function clashHint(team: 'red' | 'blue', id: AttackId | DefenseId): string {
		if (team === 'red') {
			const blocked = DEFENSE_ORDER.find((d) => CLASH[id as AttackId][d].result === 'blue')!;
			const beats = DEFENSE_ORDER.find((d) => CLASH[id as AttackId][d].result === 'red')!;
			return `Gets past ${low(DEFENSES[beats].name)}. Blocked by ${low(DEFENSES[blocked].name)}.`;
		}
		const blocks = ATTACK_ORDER.find((a) => CLASH[a][id as DefenseId].result === 'blue')!;
		const loses = ATTACK_ORDER.find((a) => CLASH[a][id as DefenseId].result === 'red')!;
		return `Blocks a ${low(ATTACKS[blocks].name)}. A ${low(ATTACKS[loses].name)} gets past.`;
	}

	const STATUS = {
		clear: { label: 'Not exposed', tone: '#8fa0a8' },
		protected: { label: 'Protected', tone: '#5eead4' },
		hit: { label: 'Recovery step', tone: '#fb7185' },
		support: { label: 'Support', tone: '#a78bfa' }
	};
</script>

{#snippet threatFace(id: ThreatId, small = false)}
	{@const t = THREATS[id]}
	<div class="threat" class:small>
		<p class="pattern">{t.pattern}</p>
		<div class="facts">
			<span><em>Exposed</em>{t.exposed}</span>
			{#if t.stops.length}
				<span><em>Stopped by</em>{t.stops.map((c) => CONTROLS[c].name).join(' or ')}</span>
			{/if}
			{#if t.halves?.length}
				<span><em>Halved by</em>{t.halves.map((c) => CONTROLS[c].name).join(', ')}</span>
			{/if}
		</div>
		<p class="source">
			<Icon name="file-text" size={12} />
			{#if t.source.url}
				<a href={t.source.url} target="_blank" rel="noreferrer">{t.source.label}</a>
			{:else}
				{t.source.label}
			{/if}
			<span class="reviewed">Last reviewed: pending card sign-off</span>
		</p>
	</div>
{/snippet}

{#snippet header(kicker: string, title: string)}
	<header>
		<span class="kicker">{kicker}</span>
		<h2>{title}</h2>
	</header>
{/snippet}

{#snippet play(team: 'red' | 'blue', id: AttackId | DefenseId, down: boolean, backed?: ControlId)}
	{@const c = team === 'red' ? ATTACKS[id as AttackId] : DEFENSES[id as DefenseId]}
	<span class="rvb-card {team}" class:down>
		{#if backed && !down}
			<span class="backed"><Icon name="shield-check" size={11} strokeWidth={2.6} /> Backed by {CONTROLS[backed].name}</span>
		{/if}
		{#if down}
			<span class="back"><Icon name={team === 'red' ? 'zap' : 'shield'} size={34} strokeWidth={1.8} /><em>{team === 'red' ? 'Attack' : 'Defense'}</em></span>
		{:else}
			<span class="team">{team === 'red' ? 'Attack' : 'Defense'}</span>
			<i><Icon name={c.icon} size={28} strokeWidth={2} /></i>
			<b>{c.name}</b>
			<small>{c.line}</small>
			<span class="odds">{clashHint(team, id)}</span>
		{/if}
	</span>
{/snippet}

<div class="veil" class:inline transition:fade={{ duration: 140 }}>
	<section
		class="sheet"
		class:has-card={!!face}
		class:wide={card.type === 'career' || card.type === 'promotion' || card.type === 'fork' || card.type === 'buy' || card.type === 'duel'}
		style="--tone:{tone}"
		in:fly={{ y: 18, duration: 220 }}
		inert={!inline && !game.mine}
	>
		<span class="hud" aria-hidden="true"></span>
		<span class="who" style="--c:{actor.color}">{game.mine ? 'Your move' : `${actor.name} is choosing…`}</span>
		{#if face}
			<div class="cardside"><div class="dealt"><GameCard {face} scale={1.85} raised /></div></div>
		{/if}
		<div class="content">

		{#if card.type === 'release'}
			{@render header('Release Day', card.amount ? 'Payday' : 'Still studying')}
			<div class="payout">
				<span><b>+{card.amount}</b>Chips</span>
				<span><b>+1</b>Experience</span>
			</div>
			<p class="body">
				{#if card.amount}
					Salary from {p.career ? CAREERS[p.career].name : JUNIOR[p.junior ?? 'junior-dev'].name}. Experience
					is what unlocks senior careers.
				{:else}
					No salary until you take a career. Experience still counts.
				{/if}
			</p>
			<footer>
				<button class="btn ghost" onclick={() => game.bonusQuiz(card)}>Bonus question · +1 Chip</button>
				<button class="btn primary" onclick={() => game.next()}>Continue</button>
			</footer>
		{:else if card.type === 'scenario'}
			{@const g = MINI_GAMES[card.game]}
			{@const edges = game.edgeFor(p, card.game)}
			{#if card.game === 'risk-register'}
				{@render header('Challenge · The Vendor Network', g.name)}
				<p class="body">{g.how}</p>
				{#if p.appetite}
					<p class="note">Your register is on file. Appetite: <b>{p.appetite}</b>.</p>
					<footer><button class="btn primary" onclick={() => game.next()}>Continue</button></footer>
				{:else}
					<RiskRegister onsave={(a) => game.draftRegister(a)} onskip={() => game.skipRegister()} />
				{/if}
			{:else if !g.built}
				{@const q = card.challenge ?? null}
				{@const struck = card.picked === undefined ? (q?.struck?.[0] ?? -1) : -1}
				{@render header(g.coop ? 'Co-op challenge · everyone who depends on it' : `Challenge · ${board ? BOARDS[board].name : 'The Start'}`, g.name)}
				{#if g.coop}
					<div class="team">
						{#each card.coop ?? game.players.filter((o) => !o.done).map((o) => o.id) as id (id)}
							{@const o = game.players[id]}
							<span class="chip" style="--c:{o.color}"><i></i>{o.name}</span>
						{/each}
					</div>
				{/if}
				{#if q}
					<Quiz quiz={q} picked={card.picked} {struck} frozen={inline} onpick={(i) => game.answer(card, i)} />
					{#if card.picked === undefined}
						<p class="note">
							{g.coop
								? (card.coop ?? game.players.filter((o) => !o.done).map((o) => o.id)).some((id) => game.players[id].career === 'responder')
									? 'Answer for the team. Right: +1 Trust each, +1 more for the Incident Responder leading it. Wrong: nobody loses Chips, the Responder has it.'
									: 'Answer for the team. Right: +1 Trust each. Wrong: −1 Chip each.'
								: `Right: +${TRUST_ALL} Trust. Wrong: no Trust this time.`}
							{#if struck >= 0}Your edge ({edges.join(', ')}) struck out a wrong answer.{/if}
						</p>
					{:else}
						<footer>
							<button class="btn primary" onclick={() => game.finishScenario(card)}>
								{!g.coop && card.won ? `Continue · +${TRUST_ALL} Trust` : 'Continue'}
							</button>
						</footer>
					{/if}
				{/if}
			{:else}
				{@render header(`Challenge · ${board ? BOARDS[board].name : ''}`, g.name)}
				<p class="body">{g.how}</p>
				<div class="facts row">
					<span><em>Trust</em>{TRUST_RULE}</span>
					{#if g.win}<span><em>Win</em>{g.win}</span>{/if}
					{#if g.lose}<span><em>Lose</em>{g.lose}</span>{/if}
					<span><em>Grounded in</em>{g.grounded}</span>
				</div>
				{#if edges.length}
					<p class="note">Your edge: {edges.join(' and ')} · +{edges.length * 10} seconds</p>
				{/if}
				<footer><button class="btn primary" onclick={() => game.play(card.game)}><Icon name="play" size={14} /> Play</button></footer>
			{/if}
		{:else if card.type === 'fork'}
			{@const f = FORKS[card.fork]}
			{@render header(card.fork === 'start' ? 'The Start · everyone picks a track' : 'Crossroads', f.title)}
			<p class="body">{f.prompt}</p>
			<div class="routes">
				{#each f.lanes as l, i (l.key)}
					<div class="route">
						<span class="rk">{i === 0 ? 'Short route' : 'Long route'} · {l.spaces.length} tiles</span>
						<b>{l.label}</b>
						<span class="gist">{l.gist}</span>
						<div class="tiles" aria-label="Tiles on this route">
							{#each l.spaces as id, n (id)}
								{@const s = spaceById(id)}
								<i style="--k:{KIND[s.kind].color}" title="{n + 1}. {spaceLabel(s)}"><Icon name={KIND[s.kind].icon} size={12} strokeWidth={2.2} /></i>
							{/each}
						</div>
						<span class="up">+ {l.upside}</span>
						<span class="down">− {l.downside}</span>
						{#if card.fork === 'start' && l.key === 'entry'}
							<div class="juniors">
								<em>Start as</em>
								{#each Object.entries(JUNIOR) as [id, j] (id)}
									<button class="pill" class:on={junior === id} onclick={() => (junior = id as JuniorId)}>{j.name}</button>
								{/each}
							</div>
						{/if}
						{#if card.fork === 'start' && l.key === 'cert'}
							<div class="juniors"><em>Costs</em><span class="pill on">−3 Chips now</span></div>
						{/if}
						<button class="btn primary" onclick={() => game.chooseRoute(card.fork, l.key, junior)}>Take {l.label}</button>
					</div>
				{/each}
			</div>
		{:else if card.type === 'event'}
			{@const e = EVENTS[card.event]}
			{@render header('Event on your route', e.title)}
			<p class="lesson">{e.text}</p>
			<div class="payout">
				{#if e.budget}<span class:bad={e.budget < 0}><b>{e.budget > 0 ? '+' : '−'}{Math.abs(e.budget)}</b>Chips</span>{/if}
				{#if e.trust}<span><b>+{e.trust}</b>Trust</span>{/if}
				{#if e.xp}<span><b>+{e.xp}</b>Experience</span>{/if}
				{#if e.debt}<span class="bad"><b>+{e.debt}</b>Tech Debt</span>{/if}
			</div>
			<footer><button class="btn primary" onclick={() => game.next()}>Continue</button></footer>
		{:else if card.type === 'quiz'}
			{@const q = card.quiz}
			{@render header(
				card.reason === 'threat' ? `Pop quiz · before the threat` : 'Release Day · bonus question',
				card.reason === 'threat' && card.threat ? THREATS[card.threat].name : 'Should this install?'
			)}
			<Quiz quiz={q} picked={card.picked} frozen={inline} tone={card.reason === 'threat' ? KIND.threat.color : '#F5C451'} onpick={(i) => game.answerQuiz(card, i)} />
			{#if card.picked === undefined}
				<p class="note">
					{card.reason === 'threat'
						? 'Spot what stops it. Right: +1 Trust. Then the threat card shows who it reaches.'
						: 'Right: +1 Chip. A wrong answer costs nothing.'}
				</p>
			{:else}
				<footer>
					<span class="verdict" class:good={card.right}>{card.right ? (card.reason === 'threat' ? '+1 Trust' : '+1 Chip') : 'No change'}</span>
					<button class="btn primary" onclick={() => game.next()}>{card.reason === 'threat' ? 'See the threat' : 'Continue'}</button>
				</footer>
			{/if}
		{:else if card.type === 'result'}
			{@const g = MINI_GAMES[card.game]}
			{@render header(card.won ? 'Won' : 'Not this time', g.name)}
			<div class="payout">
				<span><b>{card.correct}/{card.total}</b>{RESULT_UNIT[card.game] ?? 'right'}</span>
				<span class:good={!!card.trust}><b>{card.trust ? `+${card.trust}` : '0'}</b>Trust</span>
				{#if card.debt}<span class="bad"><b>+{card.debt}</b>Tech Debt</span>{/if}
			</div>
			<footer>
				{#if !card.won && game.canReplay(p)}
					<button class="btn ghost" onclick={() => game.replay(card.game)}>Replay · AppSec, once per board</button>
				{/if}
				<button class="btn primary" onclick={() => game.next()}>Continue</button>
			</footer>
		{:else if card.type === 'vendor'}
			{@const v = VENDORS[card.vendor]}
			{@const sees = game.sees(p, card)}
			{@const price = game.vendorPrice(p, v.id)}
			{@render header(`Vendor · ${v.category}`, v.name)}
			<p class="body">{v.ability}</p>
			<div class="stats">
				{#each [{ k: 'criticality', label: 'Criticality', value: sees.criticality, by: 'your risk register' }, { k: 'posture', label: 'Control posture', value: sees.posture, by: 'a questionnaire' }, { k: 'signal', label: 'Current signal', value: sees.signal, by: 'monitoring' }] as const as s (s.k)}
					<div class="stat" class:shown={sees[s.k]} data-v={s.value}>
						<em>{s.label}</em>
						{#if sees[s.k]}
							<b>{s.value}</b>
						{:else}
							<b class="unknown">?</b>
							{#if p.career === 'tprm' && !card.peeked && !card.decided}
								<button class="reveal" onclick={() => game.peekVendor(card, s.k)}>Reveal · TPRM</button>
							{:else}
								<small>Revealed by {s.by}</small>
							{/if}
						{/if}
					</div>
				{/each}
			</div>
			{#if card.decided}
				<p class="verdict" class:good={card.outcome?.includes('+1 Trust')}>{card.outcome}</p>
				{#if sees.note}<p class="note">{sees.note}</p>{/if}
				<footer><button class="btn primary" onclick={() => game.next()}>Continue</button></footer>
			{:else}
				<Wallet balance={p.budget} cost={price} />
				<p class="note">
					{#if p.appetite}
						Your appetite: <b>{p.appetite}</b>. Signing within it earns Trust.
					{:else}
						No risk register yet: signing now costs 1 Tech Debt.
					{/if}
				</p>
				<footer>
					<button class="btn ghost" onclick={() => game.passVendor(card)}>Pass</button>
					<button class="btn primary" disabled={p.budget < price} onclick={() => game.signVendor(card)}>
						{p.career === 'procurement' ? 'Negotiate and sign' : 'Sign'} · −{price} Chips
					</button>
				</footer>
			{/if}
		{:else if card.type === 'threat'}
			{@const t = THREATS[card.threat]}
			{@render header(card.vendor ? `Threat · ${VENDORS[card.vendor].name}` : 'Threat', t.name)}
			{@render threatFace(card.threat)}
			<ul class="results">
				{#each card.results as r (r.player)}
					{@const o = game.players[r.player]}
					{@const st = STATUS[r.status]}
					<li>
						<span class="chip" style="--c:{o.color}"><i></i>{o.name}</span>
						<span class="status" style="--s:{st.tone}">{st.label}{r.loss ? ` · −${r.loss}` : ''}{r.gain ? ` · +${r.gain} Trust` : ''}</span>
						<span class="reason">{r.reason}</span>
					</li>
				{/each}
			</ul>
			<footer><button class="btn primary" onclick={() => game.resolveThreat(card)}>{card.results.some((r) => r.status === 'hit') ? 'Take the recovery steps' : 'Continue'}</button></footer>
		{:else if card.type === 'peek'}
			{@render header('Security Researcher · peek', card.threat ? THREATS[card.threat].name : 'The next threat')}
			{#if card.threat}{@render threatFace(card.threat, true)}{/if}
			<p class="note">This is the next threat anyone will draw. Warning others is responsible disclosure.</p>
			<footer>
				<button class="btn ghost" onclick={() => game.closePeek()}>Close</button>
				<button class="btn primary" disabled={card.warned} onclick={() => game.warn(card)}>
					{card.warned ? 'Table warned · +1 Trust' : 'Warn the table · +1 Trust'}
				</button>
			</footer>
		{:else if card.type === 'moment'}
			{@render header('Career moment', 'Make your mark')}
			{#if card.chose}
				<p class="verdict good">{card.chose}</p>
				<footer><button class="btn primary" onclick={() => game.next()}>Continue</button></footer>
			{:else}
				{@const last = game.lastPlace(p)}
				<div class="choices">
					<button onclick={() => game.moment('talk')}><b>Give a conference talk</b><small>−1 Chip · +2 Trust</small></button>
					<button onclick={() => game.moment('publish')}>
						<b>Publish an open source project</b><small>+{p.career === 'maintainer' ? 2 : 1} Trust</small>
					</button>
					<button disabled={!last} onclick={() => game.moment('mentor')}>
						<b>Mentor {last ? last.name : 'another player'}</b>
						<small>{last ? 'Give up to 2 Chips · +2 Trust' : 'Nobody is behind you right now'}</small>
					</button>
				</div>
			{/if}
		{:else if card.type === 'career'}
			{@render header(STOP.career.label, 'Pick your career')}
			<p class="body">
				{#if p.certified}
					Your certification opens the full choice. Senior roles come later, with experience.
				{:else}
					You start from {JUNIOR[p.junior ?? 'junior-dev'].name.toLowerCase()}. These are the careers it grows into.
				{/if}
			</p>
			<div class="careers">
				{#each card.options as id (id)}<CareerCard {id} look={p.look} xp={p.xp} certified={p.certified} onpick={() => game.chooseCareer(id)} />{/each}
			</div>
		{:else if card.type === 'promotion'}
			{@render header(STOP.promotion.label, card.chose ? `Now ${CAREERS[card.chose].name}` : 'Your next move')}
			{#if card.chose}
				<p class="verdict good">
					{#if card.chose}
						Your salary goes from {salaryOf(p, card.was ?? null)} to {salaryOf(p, card.chose)} Chips per Release Day. Everything
						you have earned so far stays with you.
					{/if}
				</p>
				<footer><button class="btn primary" onclick={() => game.next()}>Continue</button></footer>
			{:else}
				<p class="body">
					Move up one level on your side, or switch to the other side at your level
					{p.switched ? '(already used this game)' : '(once per game)'}. You're {p.career ? `Level ${levelOf(p.career)}` : 'not in a career yet'}.
					Real careers move between development and risk. Experience: <b>{p.xp}</b>.
				</p>
				{#if card.options.length}
					<div class="careers">
						{#each card.options as id (id)}<CareerCard {id} look={p.look} from={p.career} xp={p.xp} certified={p.certified} onpick={() => game.chooseCareer(id, true)} />{/each}
					</div>
				{:else}
					{@const up = p.career ? promotesTo(p.career) : []}
					<p class="note">
						{#if up.length}
							Nothing opens yet: {up.map((c) => CAREERS[c].name).join(' or ')} needs {xpNeeded(up[0], p.certified)} Experience. You have {p.xp}.
						{:else}
							You're at the top of your side. Switching sides is the only way further{p.switched ? ', and you’ve used it' : ''}.
						{/if}
					</p>
				{/if}
				<footer>
					<button class="btn ghost" onclick={() => game.next()}>
						{p.career ? `Stay as ${CAREERS[p.career].name}` : 'Not yet'}
					</button>
				</footer>
			{/if}
		{:else if card.type === 'audit'}
			{@render header(STOP.audit.label, 'Show your work')}
			<div class="payout">
				<span class:bad={p.debt > 0}><b>{p.debt}</b>Tech Debt</span>
				<span><b>{p.controls.length}</b>controls</span>
			</div>
			<Wallet balance={p.budget} cost={p.debt > 0 && !card.finished ? 2 : 0} per="a point" />
			{#if card.finished}
				<p class="verdict good">{card.finished}</p>
				<footer><button class="btn primary" onclick={() => game.next()}>Continue</button></footer>
			{:else}
				<p class="body">Pay down Tech Debt now at 2 Chips a point. An audit with no Tech Debt earns Trust.</p>
				<footer>
					<button class="btn ghost" disabled={p.debt === 0 || p.budget < 2} onclick={() => game.payDebt(p)}>
						Pay down 1 · −2 Chips
					</button>
					<button class="btn primary" onclick={() => game.finishAudit()}>Finish audit</button>
				</footer>
			{/if}
		{:else if card.type === 'renewal'}
			{@render header(STOP.renewal.label, 'Renew or offboard')}
			<p class="body">
				A vendor you no longer use but never offboarded can still trigger threat cards. Keeping one outside your appetite costs Trust.
			</p>
			<ul class="renew">
				{#each p.vendors as h (h.id)}
					{@const v = VENDORS[h.id]}
					{@const ok = h.fit ? h.fit === 'within' : null}
					<li>
						<span><b>{v.name}</b><small>{v.category}{ok === null ? '' : ok ? ' · within appetite' : ' · outside appetite'}</small></span>
						{#if card.decided[h.id] === 'renew'}
							<span class="done">Renewed</span>
						{:else}
							<span class="pair">
								<button class="btn sm ghost" onclick={() => game.renew(card, h.id, 'renew')}>Renew · −1</button>
								<button class="btn sm ghost" onclick={() => game.renew(card, h.id, 'offboard')}>Offboard</button>
							</span>
						{/if}
					</li>
				{/each}
				{#each Object.entries(card.decided) as [id, how] (id)}
					{#if how === 'offboard'}<li class="gone"><span><b>{VENDORS[id as keyof typeof VENDORS].name}</b><small>Offboarded</small></span></li>{/if}
				{/each}
			</ul>
			<footer>
				<button class="btn primary" disabled={p.vendors.some((h) => !card.decided[h.id])} onclick={() => game.next()}>
					Done
				</button>
			</footer>
		{:else if card.type === 'gate'}
			{@const b = BOARDS[card.board]}
			{@render header('Board Gate', `${b.name}, cleared`)}
			<p class="lesson">{b.lesson}</p>
			<div class="facts">
				<span><em>Covered</em>{b.covers}</span>
				<span><em>Anchored to</em>{b.anchor}</span>
			</div>
			<footer><button class="btn primary" onclick={() => game.next()}>Continue</button></footer>
		{:else if card.type === 'duel'}
			{@const o = card.opponent !== undefined ? game.players[card.opponent] : null}
			{@const last = card.throws.at(-1)}
			{@render header(card.from === 'tile' ? 'Head to head' : 'Same space · head to head', 'Red vs Blue')}
			{#if card.step === 'opponent' || !o}
				<p class="body">Pick who to challenge. You attack as Red; they defend as Blue. The winner gains 1 Trust, taken from the loser if they have any.</p>
				<div class="rvb-foes">
					{#each game.players.filter((x) => x.id !== p.id && !x.done) as x (x.id)}
						<button class="rvb-foe" style="--c:{x.color}" onclick={() => game.duelOpponent(card, x.id)}>
							<b>{x.name}</b>
							<small>{x.trust} Trust · {x.career ? CAREERS[x.career].name : 'No career yet'}</small>
						</button>
					{/each}
				</div>
			{:else}
				<div class="rvb-sides">
					<span class="red"><em>Red · attacks</em><b style="color:{p.color}">{p.name}</b></span>
					<span class="throw">{card.throws.length > 0 && card.step !== 'reveal' ? `Throw ${card.throws.length + 1}` : 'vs'}</span>
					<span class="blue"><em>Blue · defends</em><b style="color:{o.color}">{o.name}</b></span>
				</div>
				{#if card.step === 'attack' && !card.attacked}
					<p class="body"><b>{p.name}</b>, pick an attack. <b>{o.name}</b> sees it only when both cards flip.</p>
					<div class="rvb-hand">
						{#each ATTACK_ORDER as id (id)}
							<button class="rvb-pick" onclick={() => game.duelAttack(card, id)}>{@render play('red', id, false)}</button>
						{/each}
					</div>
				{:else if card.step === 'attack'}
					{#if card.attack}
						<p class="body">Your attack is face down. Lock it in, and <b>{o.name}</b> picks a defense.</p>
						<div class="rvb-hand one">{@render play('red', card.attack, true)}</div>
						<button class="rvb-again" onclick={() => game.duelAttack(card, undefined)}><Icon name="rotate-ccw" size={12} /> Pick again</button>
						<footer><button class="btn primary" onclick={() => game.duelPass(card)}>Lock it in <Icon name="arrow-right" size={14} /></button></footer>
					{:else}
						<p class="body"><b>{p.name}</b>’s attack is face down.</p>
					{/if}
				{:else if card.step === 'defend'}
					<p class="body">
						<b>{o.name}</b>, {p.name}’s attack is face down. Pick a defense.
						A defense backed by a control you’ve adopted turns a stand-off into a block.
					</p>
					<div class="rvb-hand">
						{#each DEFENSE_ORDER as id (id)}
							<button class="rvb-pick" onclick={() => game.duelDefend(card, id)}>{@render play('blue', id, false, BACKED_BY[id].find((c) => o.controls.includes(c)))}</button>
						{/each}
					</div>
				{:else if last}
					{@const winner = last.result === 'red' ? p : last.result === 'blue' ? o : null}
					{@const loser = last.result === 'red' ? o : last.result === 'blue' ? p : null}
					{@const again = last.result === 'standoff' && card.throws.length < MAX_THROWS}
					{#key card.throws.length}
						<div class="rvb-reveal">
							<span class="flip">{@render play('red', last.attack, false)}</span>
							<span class="clash {last.result}">
								{last.result === 'red' ? 'Red lands it' : last.result === 'blue' ? 'Blue blocks it' : 'Stand-off'}
							</span>
							<span class="flip late">{@render play('blue', last.defense, false, last.backed)}</span>
						</div>
					{/key}
					<p class="verdict" class:good={last.result !== 'red'}>
						{CLASH[last.attack][last.defense].why}
						{#if last.backed}<b>But {o.name} has adopted {CONTROLS[last.backed].name}, which tips it: Blue blocks.</b>{/if}
					</p>
					<footer>
						{#if winner && loser}
							<span class="note"><b>{winner.name}</b> +1 Trust{#if last.took}, {loser.name} −1{/if}.</span>
						{:else if !again}
							<span class="note">Three stand-offs: a draw. <b>+1 Experience</b> each.</span>
						{/if}
						{#if again}
							<button class="btn primary" onclick={() => game.duelAgain(card)}>Throw again</button>
						{:else}
							<button class="btn primary" onclick={() => game.next()}>Continue</button>
						{/if}
					</footer>
				{/if}
			{/if}
		{:else if card.type === 'exit'}
			{@render header('The Exit', p.exit ? p.exit.label : 'How do you leave?')}
			{#if p.exit}
				<div class="payout">
					{#if p.exit.spin}<span><b>{p.exit.spin}</b>spun</span>{/if}
					<span class:bad={p.exit.amount < 0}><b>{p.exit.amount >= 0 ? '+' : ''}{p.exit.amount}</b>Chips</span>
				</div>
				{@const last = game.players.every((o) => o.done)}
				<p class="note">
					{last ? 'Everyone is out. All aboard: the scores are tallied once the rocket is up.' : 'You’re out. Scores are tallied at the end, once everyone reaches The Exit.'}
				</p>
				<footer>
					<button class="btn primary" onclick={() => game.leaveExit()}>
						{#if last}<Icon name="play" size={14} /> All aboard{:else}Next player <Icon name="arrow-right" size={14} />{/if}
					</button>
				</footer>
			{:else}
				<div class="exits">
					<button onclick={() => game.exitWith('founder')}>
						<em>High variance</em><b>Founder</b>
						<small>Spin. 1–4 {FOUNDER_PAYOUT(1).label.toLowerCase()} ({FOUNDER_PAYOUT(1).amount}), 5–7 {FOUNDER_PAYOUT(5).label.toLowerCase()} (+{FOUNDER_PAYOUT(5).amount}), 8–10 {FOUNDER_PAYOUT(8).label.toLowerCase()} (+{FOUNDER_PAYOUT(8).amount}).</small>
					</button>
					<button onclick={() => game.exitWith('stable')}>
						<em>Guaranteed</em><b>Stable Career</b>
						<small>+{STABLE_PAYOUT} Chips, no spin.</small>
					</button>
				</div>
			{/if}
		{:else if card.type === 'buy'}
			{@const picked = card.picked ?? []}
			{@const room = picked.length * CONTROL_COST + CONTROL_COST <= p.budget}
			{@render header('Optional action', 'Adopt controls')}
			<p class="tip">Each control costs {CONTROL_COST} Chips. One that stops a threat saves you more than that and earns {BLOCK_TRUST} Trust. Pick as many as your wallet covers, then adopt them together.</p>
			{@const more = Math.floor((p.budget - picked.length * CONTROL_COST) / CONTROL_COST)}
			<Wallet
				balance={p.budget}
				cost={(picked.length || 1) * CONTROL_COST}
				per={picked.length ? `for ${picked.length}` : 'each'}
				note={picked.length ? (more ? `Room for ${more} more` : 'That’s all it covers') : undefined}
			/>
			<div class="controls">
				{#each CONTROL_ORDER.filter((c) => !p.controls.includes(c)) as id (id)}
					{@const on = picked.includes(id)}
					<button class="pick" class:on aria-pressed={on} disabled={!on && !room} onclick={() => game.toggleControl(card, id)}>
						{#if on}<span class="tick"><Icon name="check" size={14} strokeWidth={3} /></span>{/if}
						<GameCard face={controlFace(id, p.look)} scale={1.12} dim={!on && !room} />
						<span class="does"><em>Does</em>{CONTROLS[id].does}</span>
						<span class="not"><em>Does not</em>{CONTROLS[id].doesNot}</span>
						<span class="pays">
							<em>Pays off</em>
							{#each controlPayoffs(id) as line (line)}<i>{line}</i>{/each}
						</span>
					</button>
				{/each}
			</div>
			<footer>
				<button class="btn ghost" onclick={() => game.next()}>Not now</button>
				<button class="btn primary" disabled={!picked.length} onclick={() => game.buy(card)}>
					{picked.length ? `Adopt ${picked.length} control${picked.length === 1 ? '' : 's'} · −${picked.length * CONTROL_COST}` : 'Pick a control'}
				</button>
			</footer>
		{/if}
		</div>
	</section>
</div>

<style>
	.veil {
		position: absolute;
		inset: 0;
		z-index: 20;
		display: grid;
		place-items: center;
		padding: 20px;
		background: rgba(3, 6, 9, 0.55);
		backdrop-filter: blur(3px);
		overflow-y: auto;
	}
	/* In the gallery: in place, no scrim, as wide as its column allows. */
	.veil.inline {
		position: relative;
		inset: auto;
		z-index: auto;
		display: block;
		padding: 0;
		background: none;
		backdrop-filter: none;
		overflow: visible;
	}
	.sheet {
		position: relative;
		width: min(640px, 100%);
		max-height: calc(100% - 8px);
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 26px 28px 24px;
		border-radius: 22px;
		background:
			radial-gradient(120% 60% at 0% 0%, color-mix(in srgb, var(--tone) 14%, transparent), transparent 60%),
			rgba(7, 12, 17, 0.96);
		border: 1px solid color-mix(in srgb, var(--tone) 32%, transparent);
		box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6);
	}
	.sheet.wide {
		width: min(1040px, 100%);
	}
	.sheet.has-card {
		width: min(920px, 100%);
		flex-direction: row;
		align-items: stretch;
		gap: 28px;
	}
	.content {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.cardside {
		flex-shrink: 0;
		align-self: flex-start;
		perspective: 900px;
		padding-top: 4px;
	}
	.dealt {
		animation: deal 520ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
		transform-origin: 50% 80%;
	}
	@keyframes deal {
		from {
			opacity: 0;
			transform: translateY(40px) rotateY(75deg) rotateZ(-6deg);
		}
	}
	.pick {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		padding: 0;
		border: 0;
		background: none;
		text-align: left;
		cursor: pointer;
		transition: transform 140ms;
	}
	.pick:hover:not(:disabled) {
		transform: translateY(-4px);
	}
	.pick:disabled {
		cursor: not-allowed;
	}
	/* Chosen: lifted, ringed and ticked. */
	.pick {
		position: relative;
	}
	.pick.on {
		transform: translateY(-6px);
	}
	.pick.on :global(.card) {
		box-shadow:
			0 0 0 2px #34d399,
			0 10px 24px rgba(52, 211, 153, 0.25);
	}
	.tip {
		margin: -6px 0 12px;
		font-size: 0.84rem;
		color: #9fb0b8;
	}
	.pick .tick {
		position: absolute;
		top: -8px;
		right: -8px;
		z-index: 2;
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: #34d399;
		color: #04140d;
		box-shadow: 0 4px 10px rgba(0, 0, 0, 0.4);
	}
	.pick span {
		align-self: stretch;
		font-size: 0.68rem;
		line-height: 1.35;
		color: #b9c5cc;
	}
	.pick em {
		display: block;
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.54rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: #5eead4;
	}
	.pick .not em {
		color: #f9a8b8;
	}
	.pick .pays em {
		color: #F5C451;
	}
	.pick .pays i {
		display: block;
		font-style: normal;
		padding-left: 10px;
		text-indent: -10px;
	}
	.pick .pays i::before {
		content: '+ ';
		color: #F5C451;
	}
	.who {
		position: absolute;
		top: 18px;
		right: 24px;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--mono);
		font-size: 0.62rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: #8fa0a8;
	}
	.who::before {
		content: '';
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--c);
	}
	header {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding-right: 120px;
	}
	h2 {
		margin: 0;
		font-size: 1.7rem;
		font-weight: 700;
		font-style: italic;
		text-transform: uppercase;
		letter-spacing: -0.01em;
		line-height: 1.05;
	}
	.body,
	.lesson {
		margin: 0;
		font-size: 0.88rem;
		line-height: 1.55;
		color: #c9d4d9;
	}
	.lesson {
		font-size: 1.02rem;
		color: #eef4f6;
	}
	.note {
		margin: 0;
		font-size: 0.78rem;
		color: #9fb0b8;
	}
	.note b {
		color: #eef4f6;
	}
	.verdict {
		margin: 0;
		padding: 10px 12px;
		border-radius: 10px;
		font-size: 0.84rem;
		background: rgba(251, 113, 133, 0.08);
		border: 1px solid rgba(251, 113, 133, 0.25);
		color: #fecdd3;
	}
	.verdict.good {
		background: rgba(94, 234, 212, 0.08);
		border-color: rgba(94, 234, 212, 0.28);
		color: #ccfbf1;
	}
	footer .verdict {
		margin-right: auto;
		padding: 6px 10px;
	}
	/* Every card's actions sit in its bottom-right corner: pushed to the foot
	   of the content, which runs the full height of the dealt card beside it. */
	footer {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
		margin-top: auto;
		padding-top: 6px;
	}
	.payout {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
	}
	.payout span {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 96px;
		padding: 10px 14px;
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid rgba(255, 255, 255, 0.08);
		font-family: var(--mono);
		font-size: 0.62rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: #8fa0a8;
	}
	.payout b {
		font-family: var(--sans-brand, 'Inter', sans-serif);
		font-size: 1.5rem;
		letter-spacing: -0.01em;
		color: var(--tone);
	}
	.payout .bad b {
		color: #fb7185;
	}
	.payout .good b {
		color: #5eead4;
	}
	.facts {
		display: grid;
		gap: 6px;
	}
	.facts.row {
		grid-template-columns: repeat(3, 1fr);
	}
	.facts span {
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-size: 0.78rem;
		line-height: 1.4;
		color: #c9d4d9;
	}
	em {
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #8fa0a8;
	}
	.threat {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 14px;
		border-radius: 14px;
		background: rgba(251, 113, 133, 0.05);
		border: 1px dashed rgba(251, 113, 133, 0.3);
	}
	.pattern {
		margin: 0;
		font-size: 0.88rem;
		line-height: 1.5;
		color: #eef4f6;
	}
	.source {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 6px;
		margin: 0;
		font-size: 0.7rem;
		color: #8fa0a8;
	}
	.source a {
		color: #fda4af;
	}
	.reviewed {
		margin-left: auto;
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.06em;
	}
	.results,
	.renew {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.results li {
		display: grid;
		grid-template-columns: 110px 130px 1fr;
		gap: 10px;
		align-items: start;
		padding: 8px 10px;
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.03);
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		font-size: 0.8rem;
		font-weight: 600;
	}
	.chip i {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--c);
		box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.7);
	}
	.status {
		font-family: var(--mono);
		font-size: 0.62rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--s);
		padding-top: 2px;
	}
	.reason {
		font-size: 0.76rem;
		line-height: 1.45;
		color: #c9d4d9;
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
	}
	.stat {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 10px 12px;
		border-radius: 12px;
		background: rgba(253, 186, 116, 0.05);
		border: 1px solid rgba(253, 186, 116, 0.18);
	}
	.stat b {
		font-size: 1.1rem;
	}
	.stat .unknown {
		color: #5c6a72;
	}
	.stat small {
		font-size: 0.66rem;
		color: #7b8a92;
	}
	.stat.shown[data-v='High'] b,
	.stat.shown[data-v='Weak'] b,
	.stat.shown[data-v='Alert'] b {
		color: #fda4af;
	}
	.stat.shown[data-v='Strong'] b,
	.stat.shown[data-v='Quiet'] b,
	.stat.shown[data-v='Low'] b {
		color: #99f6e4;
	}
	.stat.shown[data-v='Medium'] b,
	.stat.shown[data-v='Fair'] b,
	.stat.shown[data-v='Watch'] b {
		color: #fde68a;
	}
	.reveal {
		align-self: flex-start;
		padding: 3px 8px;
		border-radius: 999px;
		border: 1px solid rgba(253, 186, 116, 0.5);
		background: none;
		color: #fdba74;
		font: inherit;
		font-size: 0.66rem;
		cursor: pointer;
	}
	.choices,
	.exits {
		display: grid;
		gap: 8px;
	}
	.exits {
		grid-template-columns: 1fr 1fr;
	}
	.choices button,
	.exits button {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 4px;
		padding: 14px 16px;
		border-radius: 14px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		background: rgba(255, 255, 255, 0.03);
		color: #eef4f6;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.choices button:hover:not(:disabled),
	.exits button:hover {
		border-color: var(--tone);
		background: color-mix(in srgb, var(--tone) 8%, transparent);
	}
	.choices button:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}
	.choices b,
	.exits b {
		font-size: 0.95rem;
	}
	.exits b {
		font-size: 1.3rem;
		font-style: italic;
		text-transform: uppercase;
	}
	.choices small,
	.exits small {
		font-size: 0.74rem;
		line-height: 1.45;
		color: #9fb0b8;
	}
	/* No row gap of its own: each card's sections are subgrid rows, so the
	   space between rows of cards is the cards' own margin. */
	.careers {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
		column-gap: 12px;
		row-gap: 0;
	}
	.careers > :global(.career) {
		margin-bottom: 12px;
	}
	/* The shop: five across, every card the same size, its text under it. */
	.controls {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 18px 14px;
		align-items: start;
	}
	@media (max-width: 1100px) {
		.controls {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.controls .pick {
		width: 100%;
	}
	.renew li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 8px 10px;
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.03);
	}
	.renew li > span:first-child {
		display: flex;
		flex-direction: column;
	}
	.renew small {
		font-size: 0.7rem;
		color: #8fa0a8;
	}
	.renew .done {
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: #5eead4;
	}
	.renew .gone {
		opacity: 0.5;
	}
	.pair {
		display: flex;
		gap: 6px;
	}
	/* A crossroads: the routes side by side, each with its tiles in order. */
	.routes {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.route {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 16px;
		border-radius: 16px;
		background: rgba(34, 211, 238, 0.05);
		border: 1px solid rgba(34, 211, 238, 0.3);
	}
	.route b {
		font-size: 1.3rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		line-height: 1.05;
	}
	.rk {
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: #67e8f9;
	}
	.gist {
		font-size: 0.82rem;
		color: #c9d4d9;
	}
	.tiles {
		display: flex;
		flex-wrap: wrap;
		gap: 5px;
	}
	.tiles i {
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border-radius: 7px;
		background: var(--k);
		box-shadow: inset 0 -2px 0 rgba(0, 0, 0, 0.22);
		color: #06090d;
	}
	.up,
	.down {
		font-size: 0.76rem;
		line-height: 1.4;
	}
	.up {
		color: #6ee7b7;
	}
	.down {
		color: #fda4af;
	}
	.juniors {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 5px;
	}
	.juniors em {
		margin-right: 2px;
	}
	.pill {
		padding: 4px 10px;
		border-radius: 999px;
		border: 1px solid rgba(255, 255, 255, 0.14);
		background: none;
		color: #b9c5cc;
		font-size: 0.72rem;
		cursor: pointer;
	}
	.pill.on {
		border-color: #5eead4;
		color: #5eead4;
		background: rgba(94, 234, 212, 0.08);
	}
	.route .btn {
		margin-top: 4px;
	}
	.team {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
	}
	/* Red vs Blue. */
	.rvb-foes {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
		gap: 8px;
	}
	.rvb-foe {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 3px;
		padding: 14px 16px;
		border-radius: 14px;
		border: 1px solid color-mix(in srgb, var(--c) 45%, transparent);
		background: color-mix(in srgb, var(--c) 8%, transparent);
		color: #eef4f6;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.rvb-foe:hover {
		background: color-mix(in srgb, var(--c) 16%, transparent);
	}
	.rvb-foe b {
		font-size: 1.05rem;
		color: var(--c);
	}
	.rvb-foe small {
		font-size: 0.74rem;
		color: #9fb0b8;
	}
	.rvb-sides {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 10px;
	}
	.rvb-sides > span:not(.throw) {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 10px 14px;
		border-radius: 12px;
	}
	.rvb-sides .red {
		background: rgba(251, 113, 133, 0.08);
		border: 1px solid rgba(251, 113, 133, 0.32);
	}
	.rvb-sides .blue {
		align-items: flex-end;
		background: rgba(96, 165, 250, 0.08);
		border: 1px solid rgba(96, 165, 250, 0.32);
	}
	.rvb-sides em {
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #9fb0b8;
	}
	.rvb-sides b {
		font-size: 1.15rem;
	}
	.throw {
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: #8fa0a8;
	}
	.rvb-hand {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12px;
	}
	.rvb-hand.one {
		grid-template-columns: minmax(0, 220px);
		justify-content: center;
	}
	.rvb-pick {
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: transform 140ms;
	}
	.rvb-pick:hover {
		transform: translateY(-5px);
	}
	.rvb-card {
		--t: #fb7185;
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 6px;
		height: 100%;
		min-height: 230px;
		box-sizing: border-box;
		padding: 14px 14px 16px;
		border-radius: 16px;
		border: 1.5px solid color-mix(in srgb, var(--t) 70%, transparent);
		background:
			radial-gradient(120% 70% at 50% 0%, color-mix(in srgb, var(--t) 22%, transparent), transparent 70%),
			#0a0f15;
		box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
		color: #eef4f6;
	}
	.rvb-card .backed {
		position: absolute;
		top: -10px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 1;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 3px 9px;
		border-radius: 999px;
		background: #5eead4;
		color: #04140f;
		font-size: 0.58rem;
		font-weight: 800;
		white-space: nowrap;
		box-shadow: 0 3px 8px rgba(0, 0, 0, 0.45);
	}
	.rvb-card.blue {
		--t: #60a5fa;
	}
	.rvb-pick:hover .rvb-card {
		box-shadow:
			0 0 0 2px var(--t),
			0 14px 30px rgba(0, 0, 0, 0.5);
	}
	.rvb-card .team {
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--t);
	}
	.rvb-card i {
		display: grid;
		place-items: center;
		width: 54px;
		height: 54px;
		margin: 4px 0 2px;
		border-radius: 14px;
		background: var(--t);
		box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.22);
		color: #06090d;
	}
	.rvb-card b {
		font-size: 1rem;
		line-height: 1.2;
	}
	.rvb-card small {
		font-size: 0.74rem;
		line-height: 1.4;
		color: #b9c5cc;
	}
	.rvb-card .odds {
		margin-top: auto;
		padding-top: 8px;
		border-top: 1px solid rgba(255, 255, 255, 0.08);
		font-size: 0.68rem;
		line-height: 1.4;
		color: #8fa0a8;
	}
	/* Face down: the team's colour and nothing else. */
	.rvb-card.down {
		display: grid;
		place-items: center;
		background:
			repeating-linear-gradient(45deg, color-mix(in srgb, var(--t) 14%, transparent) 0 8px, transparent 8px 16px),
			#0a0f15;
	}
	.rvb-card .back {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		color: var(--t);
	}
	.rvb-card .back em {
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.62rem;
		letter-spacing: 0.16em;
		text-transform: uppercase;
	}
	.rvb-again {
		align-self: center;
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 0;
		border: 0;
		background: none;
		color: #9fb0b8;
		font: inherit;
		font-size: 0.74rem;
		cursor: pointer;
	}
	.rvb-again:hover {
		color: #eef4f6;
	}
	.rvb-reveal {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
		align-items: center;
		gap: 14px;
		perspective: 900px;
	}
	.flip {
		display: block;
		animation: flip 520ms cubic-bezier(0.2, 0.8, 0.3, 1) both;
	}
	.flip.late {
		animation-delay: 220ms;
	}
	@keyframes flip {
		from {
			transform: rotateY(180deg) scale(0.92);
			opacity: 0;
		}
	}
	.clash {
		padding: 10px 14px;
		border-radius: 999px;
		font-size: 0.86rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		white-space: nowrap;
		animation: pop 360ms 620ms cubic-bezier(0.3, 1.6, 0.5, 1) both;
	}
	.clash.red {
		background: rgba(251, 113, 133, 0.18);
		color: #fda4af;
		box-shadow: inset 0 0 0 1.5px #fb7185;
	}
	.clash.blue {
		background: rgba(96, 165, 250, 0.18);
		color: #93c5fd;
		box-shadow: inset 0 0 0 1.5px #60a5fa;
	}
	.clash.standoff {
		background: rgba(255, 255, 255, 0.06);
		color: #e6eef1;
		box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.3);
	}
	@keyframes pop {
		from {
			transform: scale(0.4);
			opacity: 0;
		}
	}
	@media (max-width: 760px) {
		.rvb-hand,
		.rvb-reveal {
			grid-template-columns: 1fr;
		}
	}
	/* Clear of the player plates down the left, which stay above the veil. */
	@media (min-width: 1181px) {
		.veil:not(.inline) {
			padding-left: 320px;
		}
	}
	@media (max-width: 1180px) {
		.veil:not(.inline) {
			position: fixed;
		}
	}
	@media (max-width: 760px) {
		.sheet.has-card {
			flex-direction: column;
			align-items: stretch;
		}
		.cardside {
			align-self: center;
		}
		.cardside :global(.card) {
			zoom: 1.2 !important;
		}
	}
	@media (max-width: 600px) {
		.sheet {
			padding: 22px 18px 18px;
		}
		header {
			padding-right: 0;
			padding-top: 14px;
		}
		.facts.row,
		.routes,
		.stats,
		.exits,
		.controls {
			grid-template-columns: 1fr;
		}
		.results li {
			grid-template-columns: 1fr 1fr;
		}
		.results .reason {
			grid-column: 1 / -1;
		}
	}
</style>
