<script module lang="ts">
	// One set of choices for the whole page: a reader who picks a tab in one
	// group has picked their language or SDK, so every group that offers it
	// follows. Newest first, because a page can offer two kinds of choice (an
	// SDK and an identity provider) and picking one must not undo the other.
	const chosen = $state({ labels: [] as string[] });
</script>

<script lang="ts">
	// The same step written several ways (languages, SDKs), shown one at a time.
	// Each tab is an ordinary CodeBlock or TerminalBlock, so it keeps the copy
	// button and filename every other fence has.
	import Tabs from '../../navigation/Tabs.svelte';
	import CodeBlock from './CodeBlock.svelte';
	import TerminalBlock from './TerminalBlock.svelte';

	export interface CodeTab {
		label: string;
		code: string;
		lang?: string;
		file?: string;
		/** Draw it as a terminal window rather than a source file. */
		terminal?: boolean;
	}

	interface Props {
		tabs: CodeTab[];
	}

	let { tabs }: Props = $props();

	// A group that offers none of the reader's choices shows its first tab and
	// leaves them alone, so the next group that has one still follows.
	const active = $derived(
		chosen.labels.find((l) => tabs.some((t) => t.label === l)) ?? tabs[0]?.label ?? ''
	);
	const tab = $derived(tabs.find((t) => t.label === active));
</script>

<div class="code-tabs">
	<Tabs
		tabs={tabs.map((t) => ({ id: t.label, label: t.label }))}
		{active}
		onchange={(id) => (chosen.labels = [id, ...chosen.labels.filter((l) => l !== id)])}
		name="code tabs"
	/>
	{#if tab?.terminal}
		<TerminalBlock title={tab.file || tab.lang || 'shell'} content={tab.code} chrome copy />
	{:else if tab}
		<CodeBlock code={tab.code} title={tab.file} lang={tab.lang} copy />
	{/if}
</div>

<style>
	.code-tabs {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		width: 100%;
		margin: 1.25rem 0;
	}
</style>
