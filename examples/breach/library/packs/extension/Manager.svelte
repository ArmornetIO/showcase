<script lang="ts">
	// Extension Inspector's second stage: the extensions page, where one
	// extension already installed changed after an update and only its details
	// show how. The student marks the one whose change doesn't fit its job and
	// removes it; the verdict says which it was.
	import { Button, Icon } from 'showcase';
	import GameFrame from '../../games/GameFrame.svelte';
	import Hint from '../../../minigames/parts/Hint.svelte';
	import ExtensionsPage from './ExtensionsPage.svelte';
	import { EXTENSION } from './extension.gen.js';

	let {
		storeRight,
		rounds,
		found = $bindable(false),
		onfinish,
		onrestart
	}: {
		storeRight: number;
		rounds: number;
		/** Whether the student removed the one that changed. */
		found?: boolean;
		onfinish: () => void;
		onrestart: () => void;
	} = $props();

	const { installed, target } = EXTENSION.manager;
	const goal = installed.find((x) => x.id === target)!;
	let openId = $state<string | null>(null);
	let marked = $state<string | null>(null);
	let removed = $state<string | null>(null);
	const markedExt = $derived(installed.find((x) => x.id === marked) ?? null);
	const removedExt = $derived(installed.find((x) => x.id === removed) ?? null);

	function confirmRemove() {
		if (!marked) return;
		removed = marked;
		found = removed === target;
		openId = target;
	}
</script>

<GameFrame
	title="Extension Inspector"
	kicker="Challenge · Safe downloads"
	prompt={removed
		? undefined
		: 'One of these changed after an update. Open the details, find the one whose change doesn’t fit its job, and remove it.'}
	stats={[
		{ label: 'Stage', value: 'Manager' },
		{ label: 'Right calls', value: `${storeRight}` }
	]}
	progress={(rounds + (removed ? 1 : 0)) / (rounds + 1)}
	{onrestart}
	verdict={removedExt
		? {
				ok: found,
				title: found ? 'Right. PagePal Reader is gone.' : `Not quite. ${removedExt.name} was fine.`,
				text: found
					? 'Its new owner switched on every site and your history for “partner offers.” Reader mode needs none of it, and the others’ changes fit their jobs.'
					: `${removedExt.verdict} The one that changed was PagePal Reader: ${goal.verdict.replace(' This is the one to remove.', '')}`,
				next: 'See your debrief',
				onnext: onfinish
			}
		: null}
>
	<ExtensionsPage bind:openId bind:marked {removed} />
	{#if !removed}
		<div class="actions">
			<Hint
				text="Open Details on the ones updated this week. For each change, ask: does it fit the extension’s one job? A new owner can be fine."
			/>
			<span class="pick">{markedExt ? `Marked: ${markedExt.name}` : 'Mark one extension to remove.'}</span>
			<Button variant="primary" disabled={!marked} onclick={confirmRemove}
				>Continue<Icon name="arrow-right" size={14} /></Button
			>
		</div>
	{/if}
</GameFrame>

<style>
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
		margin-top: 14px;
	}
	.pick {
		margin-left: auto;
		font-size: 0.86rem;
		color: var(--fg-muted);
	}
</style>
