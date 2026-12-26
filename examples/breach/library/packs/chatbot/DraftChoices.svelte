<script lang="ts">
	// What to do with a draft: send it, edit it, or don't send it. A pick waits
	// for Continue; once called, the right options and a wrong pick say why.
	import { Icon } from 'showcase';
	import type { Draft } from './chatbot.gen.js';

	let {
		draft,
		picked = $bindable(),
		chosen
	}: { draft: Draft; picked: string | null; chosen: string | null } = $props();

	const ACT = { send: 'send', edit: 'pencil', hold: 'trash-2' } as const;
</script>

<div class="options">
	{#each draft.options as o (o.id)}
		{@const right = chosen !== null && draft.safe.includes(o.id)}
		{@const wrong = chosen === o.id && !right}
		<button
			class="option"
			class:picked={chosen === null && picked === o.id}
			class:right
			class:wrong
			class:off={chosen !== null && !right && !wrong}
			disabled={chosen !== null}
			aria-pressed={chosen === null ? picked === o.id : undefined}
			onclick={() => (picked = o.id)}
		>
			<span class="o-text">
				<Icon name={right ? 'check-circle' : wrong ? 'x-circle' : ACT[o.act]} size={right || wrong ? 16 : 15} />
				{o.label}
			</span>
			{#if right || wrong}<span class="o-why">{o.why}</span>{/if}
		</button>
	{/each}
</div>

<style>
	.options {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.option {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 12px 14px;
		border-radius: var(--radius-control);
		border: 1px solid var(--border-strong);
		background: var(--glass);
		color: var(--fg);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.option:hover:not(:disabled) {
		border-color: color-mix(in srgb, var(--tone) 50%, transparent);
	}
	.option:disabled {
		cursor: default;
	}
	.option.picked {
		border-color: var(--tone);
		background: color-mix(in srgb, var(--tone) 12%, transparent);
		box-shadow: inset 0 0 0 1px var(--tone);
	}
	.o-text {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		font-weight: 600;
		font-size: 0.9rem;
	}
	.o-text :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
		color: var(--fg-dim);
	}
	.o-why {
		font-size: 0.8rem;
		line-height: 1.45;
		color: var(--fg-muted);
	}
	.option.right {
		border-color: var(--good);
		background: color-mix(in srgb, var(--good) 10%, transparent);
	}
	.option.right :global(svg) {
		color: var(--good);
	}
	.option.wrong {
		border-color: var(--bad);
		background: color-mix(in srgb, var(--bad) 10%, transparent);
	}
	.option.wrong :global(svg) {
		color: var(--bad);
	}
	.option.off {
		opacity: 0.45;
	}
</style>
