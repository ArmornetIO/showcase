<script lang="ts">
	// Reporting back in the Briefing Room: what happened, who needs to know,
	// what changes now. In the finale the CEO makes the call after.
	import { Icon } from 'showcase';
	import Portrait from './Portrait.svelte';
	import { CAST, CAST_ORDER } from './data/cast.js';
	import type { CastId, Choice } from './data/types.js';
	import type { Game } from './game.svelte.js';

	let { game }: { game: Game } = $props();
	const m = $derived(game.mission);
	const d = $derived(m.debrief);

	const happenedOk = $derived(game.answers.happened.some((i) => d.happened[i].good));
	const informOk = $derived.by(() => {
		const a = game.answers.inform;
		return !!a && a.length === d.inform.who.length && d.inform.who.every((w) => a.includes(w));
	});
	const changesOk = $derived(game.answers.changes.some((i) => d.changes[i].good));
	const step = $derived(!happenedOk ? 0 : !informOk ? 1 : !changesOk ? 2 : 3);

	let pickedPeople = $state<CastId[]>([]);
	const people = CAST_ORDER.filter((id) => id !== 'morgan');
	function sendInform() {
		game.answers.informTries += 1;
		game.answers.inform = [...pickedPeople];
	}
	const informWrong = $derived(!!game.answers.inform && !informOk);
	const missing = $derived(d.inform.who.filter((w) => !game.answers.inform?.includes(w)));
	const extra = $derived((game.answers.inform ?? []).filter((w) => !d.inform.who.includes(w)));

	function pick(list: 'happened' | 'changes', i: number) {
		if (!game.answers[list].includes(i)) game.answers[list] = [...game.answers[list], i];
	}
	const last = (list: 'happened' | 'changes', choices: Choice[]) => {
		const i = game.answers[list].at(-1);
		return i === undefined ? null : choices[i];
	};
	function finish() {
		if (m.finale) game.phase = 'decision';
		else {
			game.close();
			game.phase = 'review';
		}
	}
	const QS = ['What happened?', 'Who needs to know?', 'What changes now?'];
</script>

<div class="debrief panel">
	<span class="hud" aria-hidden="true"></span>
	<header>
		<span class="kicker">Report back · {m.title}</span>
		<ol class="steps">
			{#each QS as q, i (i)}<li class:on={step === i} class:done={step > i}>{q}</li>{/each}
		</ol>
	</header>

	<div class="morgan">
		<Portrait id="morgan" size={48} />
		<p>
			<b>Morgan Reyes</b>
			{#if step === 0}Walk me through it. In one sentence, what happened?
			{:else if step === 1}Good. Who needs to hear about this? Pick everyone who does, and nobody who doesn't.
			{:else if step === 2}Last one. What changes now, so this doesn't happen the same way again?
			{:else}That's a clean report. Let's write up the review.{/if}
		</p>
	</div>

	{#if step === 0 || step === 2}
		{@const list = step === 0 ? 'happened' : 'changes'}
		{@const choices = step === 0 ? d.happened : d.changes}
		{@const prev = last(list, choices)}
		<ul class="g-list">
			{#each choices as c, i (i)}
				{@const tried = game.answers[list].includes(i)}
				<li>
					<button class="g-opt" class:wrong={tried && !c.good} disabled={tried} onclick={() => pick(list, i)}>
						<Icon name={tried ? 'x' : 'circle'} size={15} /><span>{c.text}</span>
					</button>
				</li>
			{/each}
		</ul>
		{#if prev && !prev.good}<p class="g-why">{prev.why}</p>{/if}
	{:else if step === 1}
		<div class="people">
			{#each people as id (id)}
				{@const p = CAST[id]}
				<button
					class="person"
					class:on={pickedPeople.includes(id)}
					onclick={() => (pickedPeople = pickedPeople.includes(id) ? pickedPeople.filter((x) => x !== id) : [...pickedPeople, id])}
					aria-pressed={pickedPeople.includes(id)}
				>
					<Portrait {id} size={34} />
					<span><b>{p.name}</b><small>{p.role}</small></span>
				</button>
			{/each}
		</div>
		{#if informWrong}
			<p class="g-why">
				Not quite.
				{#if missing.length}{missing.map((w) => CAST[w].name.split(' ')[0]).join(' and ')} {missing.length === 1 ? 'needs' : 'need'} to know.{/if}
				{#if extra.length}{extra.map((w) => CAST[w].name.split(' ')[0]).join(' and ')} can hear about it later.{/if}
			</p>
		{/if}
		<div class="g-actions">
			<span class="g-note">{pickedPeople.length} picked</span>
			<button class="btn primary" disabled={!pickedPeople.length} onclick={sendInform}>Tell them</button>
		</div>
	{:else}
		<div class="recap">
			<p><Icon name="check" size={14} /> {d.happened.find((c) => c.good)?.text}</p>
			<p><Icon name="users" size={14} /> {d.inform.why}</p>
			<p><Icon name="shield" size={14} /> {d.changes.find((c) => c.good)?.text}</p>
		</div>
		<div class="g-actions">
			<button class="btn primary" onclick={finish}>
				{#if m.finale}Brief the CEO <Icon name="arrow-up" size={14} />{:else}Write up the review <Icon name="arrow-right" size={14} />{/if}
			</button>
		</div>
	{/if}
	{#if step >= 1 && step < 3}
		{@const ok = step === 1 ? d.happened.find((c) => c.good) : null}
		{#if ok}<p class="g-why good">{ok.why}</p>{/if}
	{/if}
</div>

<style>
	.debrief {
		position: absolute;
		top: 76px;
		left: 24px;
		bottom: 56px;
		width: min(560px, calc(100vw - 48px));
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 22px;
		overflow-y: auto;
		z-index: 4;
	}
	.steps {
		display: flex;
		gap: 6px;
		margin: 8px 0 0;
		padding: 0;
		list-style: none;
	}
	.steps li {
		flex: 1;
		padding: 6px 8px;
		border-radius: 8px;
		border-bottom: 2px solid rgba(255, 255, 255, 0.1);
		font-size: 0.74rem;
		color: #6b7d88;
	}
	.steps li.on {
		border-color: #22d3ee;
		color: #fff;
	}
	.steps li.done {
		border-color: #4ade80;
		color: #4ade80;
	}
	.morgan {
		display: flex;
		gap: 12px;
		align-items: flex-start;
	}
	.morgan p {
		margin: 0;
		padding: 10px 12px;
		border-radius: 4px 12px 12px 12px;
		background: rgba(45, 212, 191, 0.08);
		font-size: 0.95rem;
		line-height: 1.45;
		color: #fff;
	}
	.morgan b {
		display: block;
		font-size: 0.72rem;
		color: #2dd4bf;
	}
	.people {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 6px;
	}
	.person {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 6px 10px 6px 6px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.025);
		color: inherit;
		text-align: left;
		cursor: pointer;
	}
	.person:hover {
		border-color: rgba(34, 211, 238, 0.5);
	}
	.person.on {
		border-color: #22d3ee;
		background: rgba(34, 211, 238, 0.1);
	}
	.person b {
		display: block;
		font-size: 0.8rem;
		color: #fff;
	}
	.person small {
		font-size: 0.68rem;
		color: #8da0ab;
	}
	.recap {
		display: grid;
		gap: 6px;
	}
	.recap p {
		display: flex;
		gap: 8px;
		margin: 0;
		padding: 8px 10px;
		border-radius: 8px;
		background: rgba(74, 222, 128, 0.06);
		font-size: 0.86rem;
		line-height: 1.4;
		color: #dbe4ea;
	}
	.recap :global(svg) {
		flex: none;
		margin-top: 2px;
		color: #4ade80;
	}
</style>
