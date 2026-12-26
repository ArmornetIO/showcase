<script lang="ts" module>
	import type { IconName } from 'showcase';

	/** What the round shows of one step: its brief, its device and how it
	 *  commits. The pack builds it; the host judges what was set. */
	export interface SettingsItem {
		/** Continue is offered once this holds; a pick usually comes first. */
		ready?: () => boolean;
		/** Continue's label. */
		go?: string;
		/** A second way on beside Continue (try the week again); the host
		 *  runs it and moves on. */
		alt?: { label: string; icon: IconName; run: () => void };
		/** The step fills the frame: no device beside the brief. */
		wide?: boolean;
	}

	/** What the brief and the device are drawn with. */
	export interface SettingsView {
		/** The step has been judged and its verdict is up. */
		answered: boolean;
	}
</script>

<script lang="ts">
	// One settings round: set things on a device, then commit. The brief on
	// the left, the device on the right, Continue under the brief. The pack
	// draws the brief and the device; once the verdict comes down they show
	// what each choice cost.
	import type { Snippet } from 'svelte';
	import { Button, Icon } from 'showcase';
	import Split from '../parts/Split.svelte';
	import type { RoundProps } from '../round.js';

	let {
		item,
		verdict,
		oncommit,
		width,
		brief,
		device,
		aside,
		onalt
	}: RoundProps<SettingsItem, null, { ok: boolean }> & {
		/** The brief column's width beside the device. */
		width?: string;
		brief: Snippet<[SettingsView]>;
		device?: Snippet<[SettingsView]>;
		/** The host's line before Continue: the hint. */
		aside?: Snippet;
		onalt?: () => void;
	} = $props();

	const view = $derived<SettingsView>({ answered: verdict !== null });
	const ready = $derived(!item.ready || item.ready());
</script>

{#snippet column()}
	{@render brief(view)}
	{#if !verdict}
		{@render aside?.()}
		<div class="go">
			{#if item.alt}
				<Button variant="ghost" onclick={onalt}><Icon name={item.alt.icon} size={14} />{item.alt.label}</Button>
			{/if}
			<Button variant="primary" disabled={!ready} onclick={() => ready && oncommit(null)}
				>{item.go ?? 'Continue'}<Icon name="arrow-right" size={14} /></Button
			>
		</div>
	{/if}
{/snippet}

{#if device && !item.wide}
	<Split {width}>
		{#snippet brief()}{@render column()}{/snippet}
		{@render device(view)}
	</Split>
{:else}
	<div class="wide">{@render column()}</div>
{/if}

<style>
	.go {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 6px;
	}
	.wide {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
</style>
