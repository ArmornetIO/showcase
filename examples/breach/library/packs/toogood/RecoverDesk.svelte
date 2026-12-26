<script lang="ts">
	// Too Good to Be True's last stage, once money is already gone: the gift
	// cards and the receipt on a desk, the scammer's thread with the phone's
	// block and report sheet open, or a "recovery" service's DM.
	import { Icon } from 'showcase';

	let { look }: { look: 'card' | 'thread' | 'dm' } = $props();
	const dm = $derived(look === 'dm');
</script>

{#if look === 'card'}
	<div class="desk">
		<div class="gcard">
			<div class="gc-stripe"></div>
			<span class="gc-brand">SWIFTPLAY · $50</span>
			<span class="gc-code">Code: <s>XKQ7-29PL-M4VD</s> <em>scratched</em></span>
			<span class="gc-fine">Questions or fraud? Call 1-800-555-0199, 24/7. Keep this card and your receipt.</span>
		</div>
		<div class="receipt">
			<b>NORTHFIELD PHARMACY</b>
			<span>Swiftplay gift card ......... $50.00</span>
			<span>Swiftplay gift card ......... $50.00</span>
			<span class="tot">TOTAL ....................... $100.00</span>
			<span>DEBIT ****4417 · 3:41 PM</span>
		</div>
	</div>
{:else}
	<div class="phone dark">
		<div class="status" aria-hidden="true">
			<b>4:02</b>
			<span><Icon name="signal" size={13} strokeWidth={3} /></span>
		</div>
		<div class="ph-head">
			<Icon name="chevron-left" size={22} />
			<span class="av">{dm ? 'F' : '#'}</span>
			<span class="who"
				><b>{dm ? 'FundBack Recovery' : '+1 (555) 014-2290'}</b><small
					>{dm ? '@fundback.recovery · joined this week' : 'Not in your contacts'}</small
				></span
			>
		</div>
		<div class="thread">
			{#if look === 'thread'}
				<span class="bubble static">Scratch the backs and send me pics of the codes 🙏</span>
				<span class="bubble static mine">[2 photos]</span>
				<span class="bubble static">thank u sweetie!! ❤️</span>
				<div class="sheet" aria-hidden="true">
					<span>Copy</span><span>Screenshot</span><span class="danger">Report junk</span><span class="danger"
						>Block this caller</span
					><span class="danger">Delete conversation</span>
				</div>
			{:else}
				<span class="bubble static">Hi, we help scam victims recover lost funds 🛡️ We traced your $100 in gift cards.</span>
				<span class="bubble static"
					>For a one-time $25 processing fee we can return it within 48 hours. Pay by Paybee to @fundback-secure.</span
				>
			{/if}
		</div>
	</div>
{/if}

<style>
	/* Phones: each app in its own theme. */
	.phone {
		display: flex;
		flex-direction: column;
		gap: 6px;
		max-width: 360px;
		padding: 0 12px 14px;
		border-radius: 30px;
		border: 1px solid var(--border-strong);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		overflow: hidden;
		box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
	}
	.phone.dark {
		background: black;
		color: color-mix(in srgb, var(--palette-slate) 10%, white);
	}
	.status {
		display: flex;
		justify-content: space-between;
		padding: 10px 10px 2px;
		font-size: 0.8rem;
	}
	.thread {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
	}
	.bubble {
		max-width: 88%;
		padding: 9px 13px;
		border-radius: 18px 18px 18px 6px;
		background: color-mix(in srgb, var(--palette-slate) 25%, black);
		font-size: 0.88rem;
		line-height: 1.38;
	}
	.bubble.static {
		border: 1px solid transparent;
	}
	.bubble.mine {
		align-self: flex-end;
		border-radius: 18px 18px 6px 18px;
		background: color-mix(in srgb, var(--palette-sky) 60%, black);
	}
	.sheet {
		align-self: stretch;
		display: flex;
		flex-direction: column;
		margin-top: 8px;
		border-radius: 14px;
		overflow: hidden;
		background: color-mix(in srgb, var(--palette-slate) 15%, black);
	}
	.sheet span {
		padding: 9px 14px;
		border-bottom: 1px solid color-mix(in srgb, var(--palette-slate) 25%, black);
		font-size: 0.86rem;
	}
	.sheet .danger {
		color: var(--palette-rose);
	}

	/* Recovery stage: the gift card and receipt on a desk. */
	.desk {
		display: flex;
		flex-direction: column;
		gap: 14px;
		align-items: flex-start;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
	}
	.gcard {
		display: flex;
		flex-direction: column;
		gap: 8px;
		width: min(100%, 340px);
		aspect-ratio: 1.6;
		padding: 0 16px 14px;
		border-radius: 14px;
		background: linear-gradient(135deg, color-mix(in srgb, var(--palette-purple) 55%, black), color-mix(in srgb, var(--palette-rose) 60%, black));
		color: white;
		box-shadow: 0 18px 40px -18px rgba(0, 0, 0, 0.8);
	}
	.gc-stripe {
		height: 30px;
		margin: 16px -16px 0;
		background: color-mix(in srgb, var(--palette-slate) 10%, black);
	}
	.gc-brand {
		font-weight: 800;
		letter-spacing: 0.08em;
	}
	.gc-code {
		font-family: var(--mono);
		font-size: 0.82rem;
	}
	.gc-code em {
		font-style: normal;
		font-size: 0.7rem;
		opacity: 0.75;
	}
	.gc-fine {
		margin-top: auto;
		font-size: 0.74rem;
		line-height: 1.35;
	}
	.receipt {
		display: flex;
		flex-direction: column;
		gap: 3px;
		width: min(100%, 300px);
		padding: 12px 14px;
		background: color-mix(in srgb, var(--palette-slate) 5%, white);
		color: color-mix(in srgb, var(--palette-slate) 25%, black);
		font-family: var(--mono);
		font-size: 0.72rem;
		white-space: pre;
		overflow: hidden;
	}
	.receipt .tot {
		font-weight: 700;
	}

	.av {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		flex-shrink: 0;
		border-radius: 50%;
		background: linear-gradient(135deg, var(--palette-slate), color-mix(in srgb, var(--palette-slate) 50%, black));
		color: white;
		font-weight: 800;
		font-size: 0.9rem;
	}
	.who {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.25;
	}
	.who b {
		font-size: 0.92rem;
	}
	.who small {
		font-size: 0.74rem;
		opacity: 0.65;
		overflow-wrap: anywhere;
	}

</style>
