<script lang="ts">
	// Mod or Malware?'s second stage: a stranger in the squad's voice lobby.
	// Each turn the student picks what they'd say; the chat branches on it, and
	// ends in the game's report dialog.
	import { Button, Icon } from 'showcase';
	import GameFrame from '../../games/GameFrame.svelte';
	import Hint from '../../../minigames/parts/Hint.svelte';
	import Options, { type OptionResult } from '../../../minigames/parts/Options.svelte';
	import { MODS, type Speaker, type VoiceLine } from './mods.gen.js';

	let {
		score,
		answered,
		total,
		right = $bindable(0),
		onfinish,
		onrestart
	}: {
		/** Right calls so far, before this stage. */
		score: number;
		/** Calls made so far, before this stage. */
		answered: number;
		total: number;
		right?: number;
		onfinish: () => void;
		onrestart: () => void;
	} = $props();

	const VOICE = MODS.voice.nodes;
	const SPEAKERS = MODS.voice.speakers;
	const PEOPLE: Speaker[] = ['you', 'mara', 'kestrel'];

	let nodeId = $state('open');
	let transcript = $state<VoiceLine[]>([...VOICE.open.lines]);
	let picked = $state<string | null>(null);
	let chose = $state<number | null>(null);
	let turns = $state(0);
	const node = $derived(VOICE[nodeId]);
	const lastSpeaker = $derived([...transcript].reverse().find((l) => l.who !== 'system')?.who ?? 'kestrel');
	const results = $derived.by(() => {
		if (chose === null) return undefined;
		const r: Record<string, OptionResult> = {};
		node.options.forEach((o, i) => (r[String(i)] = o.right ? 'right' : chose === i ? 'wrong' : 'off'));
		return r;
	});

	function answer() {
		if (picked === null) return;
		chose = Number(picked);
		const o = node.options[chose];
		turns += 1;
		if (o.right) right += 1;
		if (o.say) transcript = [...transcript, { who: 'you', text: o.say }];
	}

	function next() {
		if (node.report) return onfinish();
		nodeId = node.options[chose ?? 0].next ?? 'report';
		transcript = [...transcript, ...VOICE[nodeId].lines];
		picked = chose = null;
	}
</script>

<GameFrame
	title="Mod or Malware?"
	kicker="Challenge · Gaming safely"
	prompt="You’re in a lobby between rounds. Pick what you’d say, then Continue."
	stats={[
		{ label: 'Stage', value: '2/3' },
		{ label: 'Right calls', value: `${score + right}` }
	]}
	progress={(answered + turns) / total}
	{onrestart}
	verdict={chose === null
		? null
		: {
				ok: node.options[chose].right,
				title: node.options[chose].right ? 'Right move.' : 'Not quite.',
				text: node.options[chose].why,
				notes: [{ icon: 'flag', text: node.lesson }],
				next: node.report ? 'On to the account market' : 'Keep going',
				onnext: next
			}}
>
	<div class="split">
		<div class="brief">
			<p class="context">
				<Icon name="message-square" size={14} /><span
					><b>Stage 2 · Voice chat.</b> Someone you don’t know is in your squad’s voice chat.</span
				>
			</p>
			<p class="task">{node.ask}</p>
			<Hint text={node.hint} />
			<Options items={node.options.map((o, i) => ({ id: String(i), text: o.text, why: o.why }))} bind:picked {results} />
			{#if chose === null}
				<Button variant="primary" disabled={picked === null} onclick={answer}
					>Continue<Icon name="arrow-right" size={14} /></Button
				>
			{/if}
		</div>
		<div class="surface">
			<!-- The game's voice lobby: who's in it, who's talking, and a live
			     transcript, as the game's own panel shows it. -->
			<div class="voice">
				<div class="vhead">
					<b>Squad lobby</b><span>Voice · 3 in channel</span>
					<span class="live"><i></i>Next round in a moment</span>
				</div>
				<div class="people">
					{#each PEOPLE as p (p)}
						<span class="person" class:talking={lastSpeaker === p}>
							<span class="pav" class:s-you={p === 'you'} class:s-mara={p === 'mara'} class:s-kestrel={p === 'kestrel'}
								>{SPEAKERS[p].name[0].toUpperCase()}</span
							>
							<b>{SPEAKERS[p].name}</b>
							{#if SPEAKERS[p].tag}<small>{SPEAKERS[p].tag}</small>{/if}
						</span>
					{/each}
				</div>
				<div class="transcript" aria-live="polite">
					{#each transcript as l, i (i)}
						{#if l.who === 'system'}
							<p class="sys">{l.text}</p>
						{:else}
							<p class="line">
								<b class:s-you={l.who === 'you'} class:s-mara={l.who === 'mara'} class:s-kestrel={l.who === 'kestrel'}
									>{SPEAKERS[l.who].name}</b
								>{l.text}
							</p>
						{/if}
					{/each}
				</div>
				{#if node.report}
					<div class="report">
						<b>Report Kestrel_Wing</b>
						<span class="sub">What happened?</span>
						{#each node.options as o, i (i)}
							<button
								class="reason"
								type="button"
								class:sel={(chose ?? (picked === null ? null : Number(picked))) === i}
								disabled={chose !== null}
								onclick={() => (picked = String(i))}><i></i>{o.text}</button
							>
						{/each}
						<span class="also">Kestrel_Wing will also be blocked.</span>
					</div>
				{/if}
				<div class="vbar" aria-hidden="true">
					<span class="vb"><Icon name="mic" size={16} />Push to talk</span>
					<span class="vb"><Icon name="flag" size={14} />Report</span>
					<span class="vb leave"><Icon name="log-out" size={14} />Leave</span>
				</div>
			</div>
		</div>
	</div>
</GameFrame>

<style>
	.split {
		display: grid;
		grid-template-columns: minmax(0, 0.8fr) minmax(0, 1fr);
		gap: 22px;
		align-items: start;
	}
	.brief {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	.surface {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	.task {
		margin: 0;
		font-size: 0.95rem;
		line-height: 1.55;
	}
	.context {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		margin: 0;
		padding: 9px 12px;
		border-radius: var(--radius-control);
		background: var(--surface-strong);
		font-size: 0.85rem;
		line-height: 1.45;
	}
	.context :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
		color: var(--tone);
	}
	@container player (max-width: 760px) {
		.split {
			grid-template-columns: 1fr;
		}
		.surface {
			order: -1;
		}
	}
	.sub {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	/* The voice lobby. */
	.voice {
		position: relative;
		display: flex;
		flex-direction: column;
		border-radius: 14px;
		border: 1px solid var(--border-strong);
		background: color-mix(in srgb, var(--palette-slate) 10%, black);
		color: color-mix(in srgb, var(--palette-slate) 20%, white);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		overflow: hidden;
		box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
	}
	.vhead {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 4px 10px;
		padding: 12px 16px;
		border-bottom: 1px solid color-mix(in srgb, var(--palette-indigo) 25%, black);
		font-size: 0.84rem;
	}
	.vhead span {
		color: color-mix(in srgb, var(--palette-slate) 90%, black);
		font-size: 0.76rem;
	}
	.live {
		margin-left: auto;
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.live i {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--palette-green);
	}
	.people {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
		padding: 14px 16px;
	}
	.person {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		min-width: 0;
		text-align: center;
		font-size: 0.78rem;
	}
	.person b {
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.person small {
		color: color-mix(in srgb, var(--palette-slate) 90%, black);
		font-size: 0.68rem;
	}
	.pav {
		display: grid;
		place-items: center;
		width: 46px;
		height: 46px;
		border-radius: 50%;
		font-weight: 800;
		color: white;
		box-shadow: 0 0 0 3px transparent;
		transition: box-shadow 0.2s;
	}
	.person.talking .pav {
		box-shadow: 0 0 0 3px var(--palette-green);
	}
	.pav.s-you {
		background: color-mix(in srgb, var(--palette-indigo) 75%, black);
	}
	.pav.s-mara {
		background: color-mix(in srgb, var(--palette-teal) 60%, black);
	}
	.pav.s-kestrel {
		background: color-mix(in srgb, var(--palette-orange) 55%, black);
	}
	b.s-you {
		color: color-mix(in srgb, var(--palette-indigo) 65%, white);
	}
	b.s-mara {
		color: var(--palette-teal);
	}
	b.s-kestrel {
		color: color-mix(in srgb, var(--palette-orange) 65%, white);
	}
	.transcript {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-height: 180px;
		padding: 12px 16px;
		border-top: 1px solid color-mix(in srgb, var(--palette-indigo) 25%, black);
		background: color-mix(in srgb, var(--palette-slate) 10%, black);
	}
	.transcript p {
		margin: 0;
		font-size: 0.86rem;
		line-height: 1.4;
	}
	.transcript .line b {
		margin-right: 8px;
	}
	.transcript .sys {
		color: color-mix(in srgb, var(--palette-slate) 90%, black);
		font-size: 0.74rem;
		font-style: italic;
	}
	.report {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 0 16px 12px;
		padding: 14px;
		border-radius: 10px;
		background: color-mix(in srgb, var(--palette-slate) 20%, black);
		border: 1px solid color-mix(in srgb, var(--palette-indigo) 35%, black);
	}
	.report .sub {
		color: color-mix(in srgb, var(--palette-slate) 90%, black);
	}
	.reason {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 10px;
		border-radius: 6px;
		border: 1px solid color-mix(in srgb, var(--palette-indigo) 35%, black);
		background: none;
		color: inherit;
		font: inherit;
		font-size: 0.84rem;
		text-align: left;
		cursor: pointer;
	}
	.reason i {
		width: 14px;
		height: 14px;
		border-radius: 50%;
		border: 2px solid color-mix(in srgb, var(--palette-indigo) 65%, black);
		flex-shrink: 0;
	}
	.reason.sel {
		border-color: var(--palette-indigo);
	}
	.reason.sel i {
		border-color: var(--palette-indigo);
		background: radial-gradient(circle, var(--palette-indigo) 45%, transparent 50%);
	}
	.also {
		font-size: 0.74rem;
		color: color-mix(in srgb, var(--palette-slate) 90%, black);
	}
	.vbar {
		display: flex;
		gap: 8px;
		padding: 10px 16px 14px;
	}
	.vb {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 7px 12px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-slate) 20%, black);
		font-size: 0.78rem;
	}
	.vb :global(svg) {
		width: 14px;
		height: 14px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
	}
	.vb.leave {
		margin-left: auto;
		background: color-mix(in srgb, var(--palette-rose) 20%, black);
		color: color-mix(in srgb, var(--palette-rose) 65%, white);
	}

</style>
