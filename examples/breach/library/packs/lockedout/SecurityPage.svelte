<script lang="ts">
	// Monday's page: the account's security settings, with the setting being
	// decided open. A pick previews on the page before it's confirmed.
	import { Icon } from 'showcase';
	import AccountPage from './AccountPage.svelte';
	import { LOCKEDOUT, type Choice, type Week } from './lockedout.gen.js';

	let {
		week,
		at,
		past,
		shownMethod,
		shownCodes,
		shownRecovery,
		removed = $bindable(),
		answered
	}: {
		week: Week;
		/** The setting being decided. */
		at: 'method' | 'codes' | 'recovery' | 'devices';
		/** How many settings are behind it. */
		past: number;
		shownMethod?: Choice;
		shownCodes?: Choice;
		shownRecovery?: Choice;
		removed: string[];
		answered: boolean;
	} = $props();

	const KEPT: Record<string, string> = {
		manager: 'in your password manager',
		drawer: 'printed, in a drawer',
		photos: 'screenshot in your photos',
		skip: ''
	};
	// What a sheet of backup codes looks like; none of them is real.
	const CODES = ['4821 9930', '1077 3462', '8394 0215', '5560 7781', '2913 6648', '7302 1159', '6648 2207', '3185 9904', '9026 4473', '1459 8836'];
	const toggle = (id: string) => {
		if (!answered) removed = removed.includes(id) ? removed.filter((x) => x !== id) : [...removed, id];
	};
</script>

<AccountPage {week} path="{week.host}/security" title="Security" addr={week.address}>
	<ul class="sections">
		<li class:open={at === 'method'}>
			<div class="row-h">
				<Icon name="shield-check" size={16} />
				<span><b>Two-step sign-in</b><small>{shownMethod?.label ?? 'Not set up'}</small></span>
				<span class="pill" class:on={shownMethod && shownMethod.id !== 'off'}
					>{shownMethod && shownMethod.id !== 'off' ? 'On' : 'Off'}</span
				>
			</div>
			{#if at === 'method'}
				<div class="detail">
					{#if !shownMethod}
						<p>Pick a method to see how it works.</p>
					{:else if shownMethod.id === 'passkey'}
						<div class="pk"><Icon name="fingerprint" size={28} /><span><b>Passkey saved on Riley’s phone</b><small>Unlock with your fingerprint or face. Only works on {week.host.split('/')[0]}.</small></span></div>
					{:else if shownMethod.id === 'app'}
						<div class="pk"><Icon name="clock" size={28} /><span><b>Authenticator app</b><small>Scan the setup code, then type the 6 digits it shows. New code every 30 seconds.</small></span><span class="otp">482 913</span></div>
					{:else if shownMethod.id === 'text'}
						<div class="pk"><Icon name="message-square" size={28} /><span><b>Text message</b><small>We’ll text a code to {LOCKEDOUT.person.phone} each time you sign in on a new device.</small></span></div>
					{:else}
						<p class="warn"><Icon name="alert-triangle" size={14} />Only your password protects this account.</p>
					{/if}
				</div>
			{/if}
		</li>
		<li class:open={at === 'codes'}>
			<div class="row-h">
				<Icon name="key" size={16} />
				<span><b>Backup codes</b><small>{shownCodes && shownCodes.id !== 'skip' ? `10 codes · ${KEPT[shownCodes.id]}` : past > 1 ? 'Not saved' : '10 unused codes'}</small></span>
			</div>
			{#if at === 'codes'}
				<div class="detail">
					<div class="codes">
						{#each CODES as b (b)}<code>{b}</code>{/each}
					</div>
					<div class="code-actions" aria-hidden="true">
						<span><Icon name="download" size={13} />Download</span>
						<span><Icon name="printer" size={13} />Print</span>
						<span><Icon name="copy" size={13} />Copy</span>
					</div>
				</div>
			{/if}
		</li>
		<li class:open={at === 'recovery'}>
			<div class="row-h">
				<Icon name="send" size={16} />
				<span><b>Recovery email</b><small>{shownRecovery?.label ?? 'Not set'}</small></span>
			</div>
		</li>
		<li>
			<div class="row-h">
				<Icon name="lock" size={16} />
				<span><b>Recovery phone</b><small>{LOCKEDOUT.person.phone} · Verified</small></span>
			</div>
		</li>
		<li class:open={at === 'devices'}>
			<div class="row-h">
				<Icon name="monitor" size={16} />
				<span><b>Where you’re signed in</b><small>{week.devices.length - removed.length} devices</small></span>
			</div>
			{#if at === 'devices'}
				<div class="detail devices">
					{#each week.devices as d (d.id)}
						{@const gone = removed.includes(d.id)}
						<div class="dev" class:gone class:flag={answered && d.shared && !gone}>
							<span><b>{d.name}</b><small>{d.where} · {d.last}</small></span>
							{#if d.last !== 'This device'}
								<button class="rm" disabled={answered} onclick={() => toggle(d.id)}
									>{gone ? 'Undo' : 'Remove'}</button
								>
							{:else}<small class="this">This device</small>{/if}
						</div>
					{/each}
				</div>
			{/if}
		</li>
	</ul>
</AccountPage>

<style>
	.sections {
		list-style: none;
		margin: 0;
		padding: 0;
		border: 1px solid var(--app-line);
		border-radius: 10px;
	}
	.sections li + li {
		border-top: 1px solid var(--app-line);
	}
	.sections li.open {
		background: var(--app-soft);
		box-shadow: inset 3px 0 0 var(--brand);
	}
	.row-h {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 11px 14px;
	}
	.row-h > :global(svg) {
		flex-shrink: 0;
		color: var(--app-dim);
	}
	.row-h > span:not(.pill) {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
		font-size: 0.86rem;
	}
	.row-h small {
		color: var(--app-dim);
		font-size: 0.76rem;
		overflow-wrap: anywhere;
	}
	.pill {
		padding: 2px 9px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
		color: color-mix(in srgb, var(--palette-slate) 70%, black);
		font-size: 0.72rem;
		font-weight: 700;
	}
	.pill.on {
		background: color-mix(in srgb, var(--palette-green) 25%, white);
		color: color-mix(in srgb, var(--palette-green) 50%, black);
	}
	.detail {
		padding: 0 14px 14px 42px;
		font-size: 0.8rem;
	}
	.detail p {
		margin: 0;
		color: var(--app-dim);
	}
	.pk {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 12px;
		border-radius: 8px;
		background: white;
		border: 1px solid var(--app-line);
	}
	.pk > :global(svg) {
		flex-shrink: 0;
		color: var(--brand);
	}
	.pk span:not(.otp) {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.pk small {
		color: var(--app-dim);
	}
	.otp {
		margin-left: auto;
		font-family: var(--mono);
		font-size: 1rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		color: var(--brand);
	}
	.warn {
		display: flex;
		align-items: center;
		gap: 6px;
		color: color-mix(in srgb, var(--palette-orange) 60%, black) !important;
	}
	.codes {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 4px 16px;
		padding: 10px 12px;
		border-radius: 8px;
		background: white;
		border: 1px dashed color-mix(in srgb, var(--palette-slate) 50%, white);
	}
	.codes code {
		font-family: var(--mono);
		font-size: 0.82rem;
	}
	.code-actions {
		display: flex;
		gap: 14px;
		margin-top: 8px;
		color: var(--brand);
		font-weight: 600;
	}
	.code-actions span {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.devices {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.dev {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 10px;
		border-radius: 8px;
		background: white;
		border: 1px solid var(--app-line);
	}
	.dev > span {
		flex: 1;
		display: flex;
		flex-direction: column;
	}
	.dev small {
		color: var(--app-dim);
	}
	.dev.gone {
		opacity: 0.5;
	}
	.dev.gone b {
		text-decoration: line-through;
	}
	.dev.flag {
		border-color: var(--bad);
		background: color-mix(in srgb, var(--bad) 8%, white);
	}
	.rm {
		padding: 5px 12px;
		border-radius: 6px;
		border: 1px solid color-mix(in srgb, var(--palette-slate) 45%, white);
		background: white;
		color: color-mix(in srgb, var(--palette-rose) 45%, black);
		font: inherit;
		font-size: 0.76rem;
		font-weight: 600;
		cursor: pointer;
	}
	.rm:disabled {
		cursor: default;
		opacity: 0.6;
	}
	.this {
		font-size: 0.72rem;
	}
</style>
