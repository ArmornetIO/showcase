<script module lang="ts">
	export type Way = 'password' | 'passkey';
</script>

<script lang="ts">
	// Stage 3 of Passphrase Lab: the fake page. A text links to a lookalike
	// sign-in page; a password can be typed into it, a passkey refuses it.
	import { Button, Icon } from 'showcase';


	let { kid, choice, onsignin }: { kid: boolean; choice: Way | null; onsignin: (w: Way) => void } = $props();
</script>

	<div class="phish" class:kid>
		<div class="sms">
			<small>Text message · Northfield Schools</small>
			<p>
				{#if kid}
					Your school account is locked! Tap here to fix it:
				{:else}
					Your student portal account is locked after unusual activity. Unlock it within 24 hours:
				{/if}
				<u>northfie1d-portal.example/unlock</u>
			</p>
		</div>
		<div class="browser">
			<div class="url"><Icon name="lock" size={12} />northfie1d-portal.example/unlock</div>
			<div class="page">
				<b>Northfield Student Portal</b>
				<small>Sign in to unlock your account</small>
				<span class="box">you@northfield.example</span>
				<span class="box dots">••••••••••••••</span>
				<Button variant="primary" disabled={!!choice} onclick={() => onsignin('password')}>Sign in</Button
				>
				<Button variant="ghost" disabled={!!choice} onclick={() => onsignin('passkey')}><Icon name="fingerprint" size={14} />{kid
						? 'Sign in with my fingerprint'
						: 'Sign in with a passkey'}</Button
				>
				{#if choice === 'password'}
					<p class="caught">
						<Icon name="send" size={14} />Sent to northfie1d-portal.example: your email and your
						password.
					</p>
				{:else if choice === 'passkey'}
					<div class="device">
						<Icon name="fingerprint" size={22} />
						<b>{kid ? 'No fingerprint sign-in for this site' : 'No passkey for this site'}</b>
						<small
							>{kid
								? 'Your fingerprint is set up for northfield-portal.example. It won’t work on a fake.'
								: 'Your passkey is for northfield-portal.example. It won’t work anywhere else.'}</small
						>
					</div>
				{/if}
			</div>
		</div>
	</div>

<style>
	/* Stage 3 */
	.phish {
		display: grid;
		grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
		gap: 16px;
		align-items: start;
	}
	.sms {
		padding: 12px 14px;
		border-radius: 18px 18px 18px 4px;
		background: var(--surface-strong);
		font-size: 0.88rem;
		line-height: 1.45;
	}
	.sms small {
		font-family: var(--mono);
		font-size: 0.66rem;
		color: var(--fg-dim);
	}
	.sms p {
		margin: 6px 0 0;
	}
	.sms u {
		color: var(--palette-sky);
		word-break: break-all;
	}
	.browser {
		overflow: hidden;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-strong);
		background: var(--surface-raised);
	}
	.url {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 8px 12px;
		border-bottom: 1px solid var(--border);
		background: var(--bg-elev);
		font-family: var(--mono);
		font-size: 0.76rem;
		color: var(--fg-muted);
	}
	.page {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 18px;
	}
	.page > b {
		font-size: 1.05rem;
	}
	.page > small {
		margin-top: -4px;
		font-size: 0.8rem;
		color: var(--fg-dim);
	}
	.box {
		padding: 9px 12px;
		border-radius: var(--radius-control);
		border: 1px solid var(--border-strong);
		background: var(--bg-elev);
		font-size: 0.84rem;
		color: var(--fg-muted);
	}
	.dots {
		letter-spacing: 0.12em;
	}
	.caught {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 4px 0 0;
		padding: 9px 11px;
		border-radius: var(--radius-control);
		background: color-mix(in srgb, var(--bad) 14%, transparent);
		color: color-mix(in srgb, var(--bad) 70%, var(--fg));
		font-family: var(--mono);
		font-size: 0.74rem;
		animation: land 0.35s ease;
	}
	.device {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		margin-top: 4px;
		padding: 14px;
		border-radius: 16px;
		border: 1px solid color-mix(in srgb, var(--good) 45%, transparent);
		background: color-mix(in srgb, var(--good) 8%, var(--bg-elev));
		text-align: center;
		animation: land 0.35s ease;
	}
	.device :global(svg) {
		color: var(--good);
	}
	.device small {
		font-size: 0.78rem;
		color: var(--fg-muted);
	}


	@container player (max-width: 620px) {
		.phish {
			grid-template-columns: 1fr;
		}
	}
</style>
