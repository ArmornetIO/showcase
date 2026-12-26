<script lang="ts">
	// The captive sign-in sheet, the way a phone shows one over everything,
	// asking for a school login it has no reason to want.
	import { Icon } from 'showcase';
	import UrlBar from './UrlBar.svelte';
	import WebPage from './WebPage.svelte';
</script>

<div class="sheet">
	<div class="top"><span class="link">Cancel</span><b>Free_Coffee_WiFi</b><span></span></div>
	<UrlBar url="192.0.2.1/portal/login" secure={false} />
	<WebPage
		title="Free premium Wi-Fi for Northfield students"
		lines={['Sign in with your school account to start browsing.']}
		button="Sign in and connect"
	>
		{#snippet head()}
			<div class="logo"><Icon name="coffee" size={26} />FREE COFFEE WIFI</div>
		{/snippet}
		<label><span>School email</span><input disabled placeholder="you@northfieldusd.org" /></label>
		<label><span>Password</span><input disabled type="password" placeholder="••••••••" /></label>
		<small>By connecting you agree to the terms of use.</small>
	</WebPage>
</div>

<style>
	.sheet {
		flex: 1;
		display: flex;
		flex-direction: column;
		margin-top: 8px;
		border-radius: 14px 14px 0 0;
		background: var(--app-group);
	}
	.top {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		padding: 12px 14px;
		font-size: 0.9rem;
	}
	.link {
		color: var(--app-accent);
	}
	.logo {
		display: flex;
		align-items: center;
		gap: 6px;
		font-weight: 800;
		letter-spacing: 0.04em;
		color: color-mix(in srgb, var(--palette-orange) 70%, black);
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 3px;
		font-size: 0.74rem;
		color: var(--page-soft);
	}
	input {
		padding: 9px 10px;
		border-radius: 8px;
		border: 1px solid color-mix(in srgb, var(--palette-zinc-l) 45%, white);
		background: color-mix(in srgb, var(--palette-zinc-l) 8%, white);
		font: inherit;
	}
	small {
		color: color-mix(in srgb, var(--palette-zinc) 60%, white);
		font-size: 0.7rem;
	}
</style>
