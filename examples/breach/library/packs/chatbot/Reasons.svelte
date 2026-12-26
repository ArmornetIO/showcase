<script lang="ts">
	// A list of called-out parts and why: what was private in a draft, or why
	// each Kindred setting matters. Rose marks a problem, green one that's fine.
	import { Icon } from 'showcase';

	let { items }: { items: { title: string; text: string; ok?: boolean; mark?: boolean }[] } = $props();
</script>

<ul class="reasons">
	{#each items as r (r.title)}
		<li class:ok={r.ok}>
			<b>{#if r.mark}<Icon name={r.ok ? 'check-circle' : 'x-circle'} size={13} />{/if}{r.title}</b>
			<span>{r.text}</span>
		</li>
	{/each}
</ul>

<style>
	.reasons {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-direction: column;
		gap: 3px;
		padding: 9px 12px;
		border-left: 3px solid var(--bad);
		border-radius: 0 var(--radius-control) var(--radius-control) 0;
		background: color-mix(in srgb, var(--bad) 8%, transparent);
		font-size: 0.84rem;
		line-height: 1.45;
	}
	b {
		display: flex;
		align-items: center;
		gap: 6px;
		color: color-mix(in srgb, var(--bad) 70%, var(--fg));
	}
	span {
		color: var(--fg-muted);
	}
	li.ok {
		border-left-color: var(--good);
		background: color-mix(in srgb, var(--good) 8%, transparent);
	}
	li.ok b {
		color: color-mix(in srgb, var(--good) 70%, var(--fg));
	}
</style>
