<script module lang="ts">
	export type Outcome = 'leaked' | 'safe' | 'blocked' | 'taken';
</script>

<script lang="ts">
	// Stage 2 of Passphrase Lab: reuse. The sites that share a password, each
	// set to keep or change it and to use two-step, then the breach spreading
	// one site at a time. The lab owns the setup and judges it; this draws it.
	import { Button, Icon, type IconName } from 'showcase';
	import type { LabLevel, Site } from '../passphrase.js';


	let {
		lab,
		sites,
		own,
		twoStep,
		shown,
		ran,
		outcome,
		onown,
		ontwostep,
		onbreach
	}: {
		lab: LabLevel;
		sites: Site[];
		own: boolean[];
		twoStep: boolean[];
		/** How many sites the breach has reached; -1 before it runs. */
		shown: number;
		ran: boolean;
		outcome: (i: number) => Outcome;
		onown: (i: number, on: boolean) => void;
		ontwostep: (i: number) => void;
		onbreach: () => void;
	} = $props();

	const locked = $derived(shown >= 0);
	const OUTCOME: Record<Outcome, { label: string; icon: IconName; text: string }> = {
		leaked: {
			label: 'Breached',
			icon: 'alert-triangle',
			text: 'Its password list is posted online.'
		},
		safe: { label: 'Safe', icon: 'check', text: 'The leaked password doesn’t open this one.' },
		blocked: {
			label: 'Stopped by two-step',
			icon: 'shield-check',
			text: 'The password worked, but the code stopped them.'
		},
		taken: { label: 'Taken over', icon: 'x', text: 'Same password, so the attacker walked in.' }
	};
</script>

		<ul class="sites">
		{#each sites as s, i (s.name)}
			{@const o = outcome(i)}
			{@const hit = i < shown}
			<li class="site {hit ? o : ''}">
				<span class="s-icon"><Icon name={s.icon} size={18} /></span>
				<span class="s-name"
					><b>{s.name}</b><small>{s.what}</small>{#if s.saved}<code class="saved"
							>{own[i] ? 'A new one from your password manager' : s.saved}</code
						>{/if}</span
				>
				<div class="s-set">
					{#if lab === 3 && i === 0}
						<small class="two none">Already leaked</small>
					{:else if lab === 3}
						<div class="seg" role="group" aria-label="Password for {s.name}">
							<button class:on={!own[i]} disabled={locked} onclick={() => onown(i, false)}
								>Keep it</button
							>
							<button class:on={own[i]} disabled={locked} onclick={() => onown(i, true)}
								>Change it</button
							>
						</div>
					{:else}
						<div class="seg" role="group" aria-label="Password for {s.name}">
							<button class:on={!own[i]} disabled={locked} onclick={() => onown(i, false)}
								>Shared password</button
							>
							<button class:on={own[i]} disabled={locked} onclick={() => onown(i, true)}
								>Its own</button
							>
						</div>
					{/if}
					{#if s.twoStep}
						<span class="two">
							<button
								class="switch"
								class:on={twoStep[i]}
								role="switch"
								aria-checked={twoStep[i]}
								aria-label="Two-step verification for {s.name}"
								disabled={locked}
								onclick={() => ontwostep(i)}><span></span></button
							>Two-step
						</span>
					{:else}
						<small class="two none">No two-step offered</small>
					{/if}
				</div>
				{#if hit}
					<span class="result"
						><Icon name={OUTCOME[o].icon} size={14} /><b>{OUTCOME[o].label}</b>{OUTCOME[o]
							.text}</span
					>
				{/if}
			</li>
		{/each}
	</ul>
	{#if !locked}
		<Button variant="primary" onclick={onbreach}><Icon name="alert-triangle" size={14} />Run the breach</Button
		>
	{:else if !ran}
		<p class="log" role="status">
			<Icon name="shield-alert" size={14} />{shown === 0
				? lab === 3
					? 'The attacker loads Kicks Club’s leaked list…'
					: 'Kicks Club’s password list is being posted online…'
				: lab === 3
					? 'The attacker tries your email with that password, and its usual tweaks, everywhere else…'
					: 'The attacker tries your email and that password on every other site…'}
		</p>
	{/if}
	<p class="tip">
		A password manager makes “its own” easy: it makes up a different password for every site and
		remembers them all.
	</p>

<style>
	/* Stage 2 */
	.sites {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.site {
		--r: var(--border);
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 8px 12px;
		padding: 12px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--r);
		background: var(--surface-raised);
		transition:
			border-color 0.3s,
			background 0.3s;
	}
	.site.leaked,
	.site.taken {
		--r: color-mix(in srgb, var(--bad) 60%, transparent);
		background: color-mix(in srgb, var(--bad) 8%, var(--surface-raised));
	}
	.site.safe,
	.site.blocked {
		--r: color-mix(in srgb, var(--good) 55%, transparent);
	}
	.s-icon {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 10px;
		background: var(--surface-strong);
		color: var(--fg-muted);
	}
	.s-name {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.s-name b {
		font-size: 0.9rem;
	}
	.s-name small {
		font-size: 0.76rem;
		color: var(--fg-dim);
	}
	.s-set {
		display: flex;
		align-items: center;
		gap: 14px;
	}
	.seg {
		display: inline-flex;
		padding: 3px;
		border-radius: 999px;
		border: 1px solid var(--border-strong);
	}
	.seg button {
		padding: 5px 11px;
		border-radius: 999px;
		border: 0;
		background: transparent;
		color: var(--fg-muted);
		font: inherit;
		font-size: 0.76rem;
		font-weight: 600;
		white-space: nowrap;
		cursor: pointer;
	}
	.seg button.on {
		background: var(--accent-faint-strong);
		color: var(--accent);
	}
	.seg button:disabled {
		cursor: default;
	}
	.two {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-width: 7.5rem;
		font-size: 0.78rem;
		color: var(--fg-muted);
	}
	.two.none {
		color: var(--fg-dim);
	}
	/* On is the title's tone, never green: here green only means "safe". */
	.switch {
		position: relative;
		flex-shrink: 0;
		width: 38px;
		height: 22px;
		border-radius: 999px;
		border: 0;
		background: var(--border-strong);
		cursor: pointer;
		transition: background 0.2s;
	}
	.switch span {
		position: absolute;
		top: 3px;
		left: 3px;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: var(--fg);
		transition: transform 0.2s;
	}
	.switch.on {
		background: var(--accent);
	}
	.switch.on span {
		transform: translateX(16px);
	}
	.switch:disabled {
		cursor: default;
		opacity: 0.6;
	}
	.result {
		grid-column: 2 / -1;
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 6px;
		font-size: 0.8rem;
		color: var(--fg-muted);
		animation: land 0.35s ease;
	}
	.leaked .result :global(svg),
	.taken .result :global(svg) {
		color: var(--bad);
	}
	.safe .result :global(svg),
	.blocked .result :global(svg) {
		color: var(--good);
	}
	.leaked .result b,
	.taken .result b {
		color: var(--bad);
	}
	.safe .result b,
	.blocked .result b {
		color: var(--good);
	}
	@keyframes land {
		from {
			opacity: 0;
			transform: translateY(-4px);
		}
	}
	.run {
		margin-top: 14px;
	}
	.log {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 14px 0 0;
		font-family: var(--mono);
		font-size: 0.78rem;
		color: var(--bad);
	}
	.tip {
		margin: 14px 0 0;
		font-size: 0.8rem;
		color: var(--fg-dim);
	}


	@container player (max-width: 620px) {
		.site {
			grid-template-columns: auto minmax(0, 1fr);
		}
		.s-set {
			grid-column: 1 / -1;
			flex-wrap: wrap;
		}
		.result {
			grid-column: 1 / -1;
		}
	}
</style>
