<script lang="ts">
	// Mod or Malware?'s last stage: an account turns up for sale. If the
	// student installed something bad, it is theirs, and the sign-in log shows
	// how that install took it; if not, it is a friend's. The student names how
	// it got there, then locks it down in the order that actually keeps the
	// thief out.
	import { Button, Icon, type IconName } from 'showcase';
	import GameFrame from '../../games/GameFrame.svelte';
	import Hint from '../../../minigames/parts/Hint.svelte';
	import Options, { type OptionResult } from '../../../minigames/parts/Options.svelte';
	import Account from './Account.svelte';
	import { MODS, type Cause, type Mod } from './mods.gen.js';

	let {
		installedBad,
		score,
		answered,
		total,
		causeOk = $bindable(false),
		lockOk = $bindable(false),
		onfinish,
		onrestart
	}: {
		/** The bad downloads the student installed, in order. */
		installedBad: Mod[];
		/** Right calls so far, before this stage. */
		score: number;
		/** Calls made so far, before this stage. */
		answered: number;
		total: number;
		causeOk?: boolean;
		lockOk?: boolean;
		onfinish: () => void;
		onrestart: () => void;
	} = $props();

	const { steps: STEPS, causes: CAUSES } = MODS.market;
	const FRIEND = MODS.friend;

	let phase = $state<'cause' | 'lock'>('cause');
	let picked = $state<string | null>(null);
	let causeAnswer = $state<number | null>(null);
	let order = $state<string[]>([]);
	let locked = $state(false);

	const mine = $derived(installedBad.length > 0);
	const cause = $derived<Cause>(installedBad[0]?.cause ?? 'login');
	const owner = $derived(mine ? MODS.you : FRIEND.handle);
	const steps = $derived(STEPS.filter((s) => s.need !== 'stealer' || cause === 'stealer'));
	const needed = $derived(steps.filter((s) => s.need));
	const story = $derived(
		mine
			? `It started with “${installedBad[0].title}”, which you installed in the Workshop round. ${installedBad[0].why}`
			: `You skipped every bad download, so it isn’t yours. It’s ${FRIEND.name}’s: last week he typed his login into a free skins site.`
	);
	const results = $derived.by(() => {
		if (causeAnswer === null) return undefined;
		const r: Record<string, OptionResult> = {};
		CAUSES.forEach((c, i) => (r[String(i)] = c.cause === cause ? 'right' : causeAnswer === i ? 'wrong' : 'off'));
		return r;
	});
	const lockIssues = $derived.by(() => {
		const out: { icon: IconName; text: string }[] = [];
		for (const s of needed) if (!order.includes(s.id)) out.push({ icon: 'x', text: `Missed “${s.label}”: ${s.why}` });
		for (const s of steps) if (s.bad && order.includes(s.id)) out.push({ icon: 'x', text: `“${s.label}”: ${s.why}` });
		if (
			cause === 'stealer' &&
			order.includes('clean') &&
			order.includes('password') &&
			order.indexOf('password') < order.indexOf('clean')
		)
			out.push({ icon: 'alert-triangle', text: 'The password changed before the stealer was removed, so it copied the new one too.' });
		return out;
	});

	function answerCause() {
		if (picked === null) return;
		causeAnswer = Number(picked);
		causeOk = CAUSES[causeAnswer].cause === cause;
	}

	function toggleStep(id: string) {
		if (locked) return;
		order = order.includes(id) ? order.filter((o) => o !== id) : [...order, id];
	}

	function lockDown() {
		locked = true;
		lockOk = lockIssues.length === 0;
	}

	const right = $derived(CAUSES.find((c) => c.cause === cause));
	const verdict = $derived(
		phase === 'cause' && causeAnswer !== null
			? {
					ok: causeOk,
					title: causeOk ? 'Right. That’s how it got there.' : `Not quite. ${right?.text}.`,
					text: `${right?.why} ${story}`,
					next: 'Lock it down',
					onnext: () => {
						phase = 'lock';
					}
				}
			: phase === 'lock' && locked
				? {
						ok: lockOk,
						title: lockOk ? 'Locked out. The thief’s copy is useless now.' : 'Not locked yet.',
						text: lockOk
							? 'Clean device, new password, every session ended, two-step on, and the email stays yours.'
							: 'Here’s what would still let the thief back in:',
						notes: lockIssues,
						next: 'See your debrief',
						onnext: onfinish
					}
				: null
	);
</script>

<GameFrame
	title="Mod or Malware?"
	kicker="Challenge · Gaming safely"
	prompt={phase === 'cause'
		? 'An account just showed up for sale. Read the sign-in log and work out how it got there.'
		: 'Lock the account down. Pick every step that helps, in the order you’d do them.'}
	stats={[
		{ label: 'Stage', value: '3/3' },
		{ label: 'Right calls', value: `${score + (causeAnswer !== null && causeOk ? 1 : 0) + (locked && lockOk ? 1 : 0)}` }
	]}
	progress={(answered + (causeAnswer !== null ? 1 : 0) + (locked ? 1 : 0)) / total}
	{onrestart}
	{verdict}
>
	<div class="split">
		<div class="brief">
			<p class="context">
				<Icon name="shield-alert" size={14} /><span
					><b>Stage 3 · Account market.</b>
					{mine
						? 'A market listing looks a lot like your account.'
						: `${FRIEND.name} texts you: “is this my account??” He’s sharing his screen.`}</span
				>
			</p>
			{#if phase === 'cause'}
				<p class="task">How did this account end up for sale?</p>
				<Hint
					text="Look at the “How” column. Did the new device have to type a password? Were there failed tries first?"
				/>
				<Options items={CAUSES.map((c, i) => ({ id: String(i), text: c.text, why: c.why }))} bind:picked {results} />
				{#if causeAnswer === null}
					<Button variant="primary" disabled={picked === null} onclick={answerCause}
						>Continue<Icon name="arrow-right" size={14} /></Button
					>
				{/if}
			{:else}
				<p class="task">
					Tap the steps in the account’s settings in the order you’d do them. Tap again to take one back. Not every
					button helps.
				</p>
				<Hint
					text="Think about order. What happens if you type a new password while the thing that stole the old one is still there? And what makes the theft permanent in 48 hours?"
				/>
				{#if order.length}
					<ol class="plan">
						{#each order as id (id)}
							{@const s = STEPS.find((x) => x.id === id)}
							<li class:bad={locked && s?.bad} class:good={locked && !!s?.need}>{s?.label}</li>
						{/each}
					</ol>
				{/if}
				{#if !locked}
					<Button variant="primary" disabled={order.length === 0} onclick={lockDown}
						>Lock it down<Icon name="arrow-right" size={14} /></Button
					>
				{/if}
			{/if}
		</div>
		<div class="surface">
			<Account
				{owner}
				{cause}
				reveal={phase === 'lock' || causeAnswer !== null}
				steps={phase === 'lock' ? steps : undefined}
				{order}
				{locked}
				ontoggle={toggleStep}
			/>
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
	.plan {
		margin: 0;
		padding-left: 22px;
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-size: 0.86rem;
	}
	.plan li.good {
		color: color-mix(in srgb, var(--good) 75%, var(--fg));
	}
	.plan li.bad {
		color: color-mix(in srgb, var(--bad) 75%, var(--fg));
		text-decoration: line-through;
	}

</style>
