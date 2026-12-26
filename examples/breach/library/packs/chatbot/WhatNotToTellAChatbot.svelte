<script lang="ts">
	// What Not to Tell a Chatbot: Maya's drafts in two made-up AI apps, the
	// companion app's settings, then the data export those choices produced.
	// The export is built from what was actually sent and how the settings were
	// left, so every earlier call shows up as a row (or as no row at all).
	// Draft levels follow the shared Ladder rule, said in the verdict. The play
	// is the Library host's; the drafts, settings and words are chatbot.yaml.
	import { untrack } from 'svelte';
	import { Icon } from 'showcase';
	import { Ladder, type Attempt } from '../../games/ladder.svelte.js';
	import Session from '../../Session.svelte';
	import { playOf } from '../../session/play.js';
	import type { SettingsRules, SettingsStep as Step } from '../../session/settings.svelte.js';
	import { startOf } from '../../../minigames/settings/judge.js';
	import type { Values } from '../../../minigames/rounds.gen.js';
	import Chat from './Chat.svelte';
	import DataExport, { type Line } from './DataExport.svelte';
	import DraftChoices from './DraftChoices.svelte';
	import KindredSettings from './KindredSettings.svelte';
	import Reasons from './Reasons.svelte';
	import { CHATBOT, type Draft, type DraftOption, type Seg } from './chatbot.gen.js';

	const ROUNDS = 7;
	const RISKY = 3;
	const STEPS = ROUNDS + 2;
	const { apps: APPS, drafts: DRAFTS, settings: SETTINGS, kindred: KINDRED, student: STUDENT } = CHATBOT;

	let { level: startAt, onanswer }: { level?: number; onanswer?: (a: Attempt) => void } = $props();
	// Read once: a new starting level remounts the game.
	const ladder = untrack(() => new Ladder('chatbot', { start: startAt, onanswer }));

	// What was sent, for the export; the level and the call are in the Ladder.
	interface Entry {
		d: Draft;
		o: DraftOption;
	}

	let stage = $state<'drafts' | 'settings' | 'data' | 'done'>('drafts');
	let pattern = $state<boolean[]>([]);
	let log = $state<Entry[]>([]);
	let cur = $state<Draft>(DRAFTS[0]);
	// A pick waits for Continue, so a stray click doesn't lock in an answer.
	let picked = $state<string | null>(null);
	let chosen = $state<string | null>(null);
	let vals = $state<Values>(startOf(KINDRED, 1));
	let settingsChecked = $state(false);
	let selected = $state<string[]>([]);
	let dataChecked = $state(false);

	const text = (segs: Seg[]) => segs.map((s) => s.t).join('');
	const right = $derived(ladder.score);
	const thread = $derived(log.filter((e) => e.d.app === cur.app).slice(chosen === null ? -2 : -3));
	const goodSettings = $derived(SETTINGS.filter((s) => KINDRED.safe?.[s.id]?.includes(vals[s.id])).length);
	const privates = $derived(
		[...cur.draft, ...(cur.code ?? []), ...(cur.attach ? [cur.attach] : [])].filter((s) => s.p)
	);

	function pick(): Draft {
		const want = pattern[log.length];
		const fresh = DRAFTS.filter((d) => d.risky === want && !log.some((e) => e.d.id === d.id));
		for (const step of [0, 1, -1, 2, -2]) {
			const at = fresh.filter((d) => d.level === ladder.level + step);
			if (at.length) return at[Math.floor(Math.random() * at.length)];
		}
		const any = DRAFTS.filter((d) => !log.some((e) => e.d.id === d.id));
		return any[Math.floor(Math.random() * any.length)];
	}

	function start() {
		stage = 'drafts';
		log = [];
		pattern = [...Array(ROUNDS).keys()].map((i) => i < RISKY).sort(() => Math.random() - 0.5);
		vals = startOf(KINDRED, 1);
		settingsChecked = dataChecked = false;
		selected = [];
	}

	const historyTag = $derived(
		vals.history === 'Forever'
			? 'Kept forever'
			: vals.history === '30 days'
				? 'Deleted after 30 days'
				: 'Not in your history · safety copy 30 days'
	);

	const lines = $derived.by(() => {
		const out: Line[] = [];
		log.forEach(({ d, o }, i) => {
			if (o.act === 'hold') return;
			const tags =
				d.app === 'kindred'
					? [historyTag, ...(vals.train === 'on' ? ['Used to train'] : [])]
					: ['Kept until June', 'Not used to train'];
			const base = o.rows ?? [{ kind: 'Message' as const, text: o.sent ?? text(d.draft), private: false }];
			base.forEach((r, j) =>
				out.push({ id: `${i}-${j}`, app: d.app, kind: r.kind, text: r.text, private: !!r.private, tags })
			);
			if (d.app !== 'kindred') return;
			if (vals.memory === 'on' && o.memory)
				out.push({ id: `${i}-m`, app: d.app, kind: 'Memory', text: o.memory.text, private: o.memory.private, tags: ['Brought up in later chats'] });
			if (vals.partners === 'on' && o.ad)
				out.push({ id: `${i}-a`, app: d.app, kind: 'Ad profile', text: o.ad.text, private: o.ad.private, tags: ['Shared with 4 ad partners'] });
		});
		out.push({
			id: 'acct',
			app: 'kindred',
			kind: 'Account',
			text: `${STUDENT.email} · ${vals.age}`,
			private: false,
			tags: ['Needed to sign in']
		});
		return out;
	});
	const held = $derived(log.filter((e) => e.o.act === 'hold').length);
	const privateLines = $derived(lines.filter((r) => r.private));
	const caught = $derived(privateLines.filter((r) => selected.includes(r.id)).length);
	const extra = $derived(lines.filter((r) => !r.private && selected.includes(r.id)).length);
	const dataOk = $derived(caught === privateLines.length);

	function draftStep(): Step {
		picked = chosen = null;
		cur = pick();
		const d = cur;
		return {
			hint: d.hint,
			ready: () => picked !== null,
			judge: () => {
				chosen = picked!;
				const o = d.options.find((x) => x.id === chosen)!;
				log = [...log, { d, o }];
				const ok = d.safe.includes(o.id);
				return { item: d.id, ok, title: ok ? 'Right call.' : 'Not quite.', text: d.lesson };
			},
			next: log.length + 1 >= ROUNDS ? 'Open Kindred’s settings' : 'Next draft'
		};
	}

	// Drafts first, by the shuffled risky/safe pattern; then Kindred's
	// settings and the export, which only show what the drafts left behind.
	function next(): Step | null {
		if (stage === 'drafts' && log.length < ROUNDS) return draftStep();
		if (stage === 'drafts') {
			stage = 'settings';
			return {
				hint: KINDRED.hint,
				hintStays: true,
				go: 'Save settings',
				judge: () => {
					settingsChecked = true;
					const ok = goodSettings >= 4;
					return {
						ok,
						title: ok
							? `Locked down: ${goodSettings} of ${SETTINGS.length}.`
							: `Not quite: ${goodSettings} of ${SETTINGS.length}.`,
						text:
							goodSettings === SETTINGS.length
								? 'Every setting now collects less, and the app works the same.'
								: 'Each setting says why beside it. Next, see what Kindred and Quill kept.'
					};
				},
				next: 'Request your data'
			};
		}
		if (stage === 'settings') {
			stage = 'data';
			return {
				hint: CHATBOT.dataHint,
				hintStays: true,
				get go() {
					return `Request deletion${selected.length ? ` (${selected.length})` : ''}`;
				},
				judge: () => {
					dataChecked = true;
					return {
						ok: dataOk,
						title: !privateLines.length
							? 'A clean export.'
							: dataOk
								? `Right: all ${privateLines.length} private item${privateLines.length === 1 ? '' : 's'} marked.`
								: `Not quite: ${caught} of ${privateLines.length} private items marked.`,
						text: !privateLines.length
							? 'Nothing here points to you. What you leave out of a chat never shows up in an export.'
							: 'Deleting helps, but it can take weeks and copies may already be in training data or with partners. Leaving it out of the chat is the only sure way.',
						notes: extra
							? [{ icon: 'info', text: `${extra} harmless item${extra === 1 ? '' : 's'} marked too. Fine, just not needed.` }]
							: []
					};
				},
				next: 'See your debrief'
			};
		}
		stage = 'done';
		return null;
	}

	const rules: SettingsRules = {
		width: 'minmax(0, 0.9fr)',
		stats: () => [
			{
				label: stage === 'drafts' ? 'Draft' : 'Step',
				value:
					stage === 'drafts'
						? `${Math.min(log.length + (chosen === null ? 1 : 0), ROUNDS)}/${ROUNDS}`
						: stage === 'settings'
							? 'Settings'
							: stage === 'data'
								? 'Your data'
								: 'Done'
			},
			{ label: 'Right calls', value: `${right}` },
			{ label: 'Level', value: `${ladder.level}` }
		],
		progress: () => (log.length + (settingsChecked ? 1 : 0) + (dataChecked ? 1 : 0)) / STEPS,
		start,
		next,
		miss: () => ({
			icon: 'radar',
			text: (log.at(-1)?.o.rows ?? []).some((r) => r.private)
				? 'Sent something private: a hint is ready on the next draft.'
				: 'Held back something safe: a hint is ready on the next draft.'
		})
	};

	const shown = (s: (typeof SETTINGS)[number]) => (vals[s.id] === 'on' ? 'On' : vals[s.id] === 'off' ? 'Off' : vals[s.id]);
</script>

<Session
	{ladder}
	play={playOf(CHATBOT.plays)}
	settings={rules}
	debrief={{
		score: () => (right >= 6 && goodSettings >= 4 && dataOk ? 2 : right >= 4 ? 1 : 0),
		line: () =>
			`${right} of ${ROUNDS} drafts handled · ${goodSettings} of ${SETTINGS.length} settings · ${caught} of ${privateLines.length} private items marked · finished at level ${ladder.level}`
	}}
>
	{#snippet brief({ answered })}
		{#if stage === 'drafts'}
			<p class="context"><Icon name="info" size={14} />{cur.context}</p>
			<p class="task">
				{!answered
					? 'This is your draft. Send it as is, edit it, or don’t send it.'
					: privates.length
						? 'What was private in the draft:'
						: 'Nothing in this draft needed to come out.'}
			</p>
			{#if answered && privates.length}
				<Reasons items={privates.map((s) => ({ title: `“${s.t.replace(/^"|"$/g, '')}”`, text: s.p! }))} />
			{/if}
			<DraftChoices draft={cur} bind:picked {chosen} />
		{:else if stage === 'settings'}
			<p class="context">
				<Icon name="info" size={14} />Quill’s settings are managed by Northfield: no training, deleted each June.
				Kindred’s are up to you.
			</p>
			<p class="task">
				{answered
					? 'Here’s why each setting matters.'
					: 'Kindred starts with these defaults. Set each one the way you’d want it, then save.'}
			</p>
			{#if answered}
				<Reasons
					items={SETTINGS.map((s) => ({
						title: `${s.label}: ${shown(s)}`,
						text: s.why,
						ok: !!KINDRED.safe?.[s.id]?.includes(vals[s.id]),
						mark: true
					}))}
				/>
			{/if}
		{:else}
			<p class="context">
				<Icon name="info" size={14} />You asked both apps for a copy of your data. It came back with everything
				they kept from this week.
			</p>
			<p class="task">
				{answered
					? 'Rose rows point to you or someone else. Green rows were fine to keep.'
					: 'Mark every item you’d ask them to delete, then send the request. If nothing points to you, send it with none marked.'}
			</p>
			{#if held}
				<p class="held">
					<Icon name="eye-off" size={14} />{held} draft{held === 1 ? '' : 's'} you didn’t send {held === 1
						? 'isn’t'
						: 'aren’t'} here at all.
				</p>
			{/if}
		{/if}
	{/snippet}

	{#snippet device({ answered })}
		{#if stage === 'drafts'}
			<Chat draft={cur} {answered} {thread} />
		{:else if stage === 'settings'}
			<KindredSettings bind:values={vals} {answered} />
		{:else}
			<DataExport {lines} values={vals} bind:selected {answered} />
		{/if}
	{/snippet}

	{#snippet summary()}
		<div>
			<span class="label">Your drafts</span>
			<ul class="path">
				{#each log as e, i (i)}
					{@const h = ladder.history[i]}
					<li class:ok={h.right}>
						<Icon name={h.right ? 'check' : 'x'} size={12} strokeWidth={2.4} />
						<span
							><b>{APPS[e.d.app].name}</b>
							{e.d.risky ? 'had something private' : 'was safe'} · you chose “{e.o.label}” · L{h.level}</span
						>
					</li>
				{/each}
			</ul>
		</div>
	{/snippet}
</Session>

<style>
	.task {
		margin: 0;
		font-size: 0.95rem;
		line-height: 1.55;
	}
	.context,
	.held {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		margin: 0;
		padding: 9px 12px;
		border-radius: var(--radius-control);
		font-size: 0.85rem;
		line-height: 1.45;
	}
	.context :global(svg),
	.held :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
	}
	.context {
		background: var(--surface-strong);
	}
	.held {
		border: 1px solid var(--border);
		color: var(--fg-muted);
	}
	.label {
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.path {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 8px 0 0;
		padding: 0;
		list-style: none;
	}
	.path li {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		font-size: 0.84rem;
		color: var(--fg-muted);
	}
	.path li :global(svg) {
		flex-shrink: 0;
		margin-top: 3px;
		color: var(--bad);
	}
	.path li.ok :global(svg) {
		color: var(--good);
	}
</style>
