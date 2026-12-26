<script lang="ts">
	// Kindred's settings page, set right on the phone. A setting whose options
	// are on and off is a switch; the rest are a segmented choice. Once saved,
	// each row's edge says whether it was left collecting less.
	import KindredPhone from './KindredPhone.svelte';
	import { CHATBOT } from './chatbot.gen.js';
	import type { Values } from '../../../minigames/rounds.gen.js';

	let { values = $bindable(), answered }: { values: Values; answered: boolean } = $props();

	const GROUPS = ['Personalization', 'Data controls', 'Account'] as const;
	const toggle = (id: string) => CHATBOT.settings.find((s) => s.id === id)!.options.every((o) => o.id === 'on' || o.id === 'off');
	const good = (id: string) => !!CHATBOT.kindred.safe?.[id]?.includes(values[id]);
</script>

<KindredPhone title="Settings" sub="Kindred · {CHATBOT.student.email}">
	<div class="k-settings">
		{#each GROUPS as g (g)}
			<span class="k-group">{g}</span>
			<div class="k-card">
				{#each CHATBOT.settings.filter((s) => s.group === g) as s (s.id)}
					<div class="k-row" class:good={answered && good(s.id)} class:bad={answered && !good(s.id)} class:inline={toggle(s.id)}>
						<div class="k-label">
							<b>{s.label}</b>
							<small>{s.help}</small>
							{#if s.id === 'memory'}<span class="k-link">Manage memories</span>{/if}
						</div>
						{#if toggle(s.id)}
							<button
								class="switch"
								role="switch"
								aria-checked={values[s.id] === 'on'}
								aria-label={s.label}
								class:on={values[s.id] === 'on'}
								disabled={answered}
								onclick={() => (values[s.id] = values[s.id] === 'on' ? 'off' : 'on')}><i></i></button
							>
						{:else}
							<div class="seg" role="radiogroup" aria-label={s.label}>
								{#each s.options as c (c.id)}
									<button
										role="radio"
										aria-checked={values[s.id] === c.id}
										class:on={values[s.id] === c.id}
										disabled={answered}
										onclick={() => (values[s.id] = c.id)}>{c.id}</button
									>
								{/each}
							</div>
						{/if}
					</div>
				{/each}
			</div>
		{/each}
		<p class="k-fine">Kindred is for ages 13 and up.</p>
	</div>
</KindredPhone>

<style>
	.k-settings {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 12px;
	}
	.k-group {
		margin: 6px 6px 0;
		font-size: 0.7rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--app-dim);
	}
	.k-card {
		border-radius: 14px;
		background: var(--app-field);
		overflow: hidden;
	}
	.k-row {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 11px 12px;
		border-left: 3px solid transparent;
	}
	.k-row.inline {
		flex-direction: row;
		align-items: center;
	}
	.k-row + .k-row {
		border-top: 1px solid var(--app-line);
	}
	.k-row.good {
		border-left-color: var(--good);
	}
	.k-row.bad {
		border-left-color: var(--bad);
	}
	.k-label {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-size: 0.86rem;
	}
	.k-label small {
		color: var(--app-dim);
		font-size: 0.74rem;
		line-height: 1.35;
	}
	.k-link {
		font-size: 0.74rem;
		color: color-mix(in srgb, var(--palette-purple) 75%, white);
	}
	.switch {
		position: relative;
		flex-shrink: 0;
		width: 44px;
		height: 26px;
		border-radius: 999px;
		border: 0;
		background: color-mix(in srgb, var(--palette-purple) 45%, black);
		cursor: pointer;
		transition: background 0.15s;
	}
	.switch i {
		position: absolute;
		top: 3px;
		left: 3px;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: white;
		transition: transform 0.15s;
	}
	.switch.on {
		background: color-mix(in srgb, var(--palette-purple) 75%, black);
	}
	.switch.on i {
		transform: translateX(18px);
	}
	.switch:disabled,
	.seg button:disabled {
		cursor: default;
	}
	.seg {
		display: flex;
		padding: 3px;
		border-radius: 10px;
		background: color-mix(in srgb, var(--palette-slate) 10%, black);
	}
	.seg button {
		flex: 1;
		padding: 6px 4px;
		border-radius: 8px;
		border: 0;
		background: none;
		color: var(--app-dim);
		font: inherit;
		font-size: 0.76rem;
		cursor: pointer;
	}
	.seg button.on {
		background: color-mix(in srgb, var(--palette-purple) 75%, black);
		color: white;
		font-weight: 600;
	}
	.k-fine {
		margin: 4px 6px 2px;
		font-size: 0.7rem;
		color: var(--app-dim);
	}
</style>
