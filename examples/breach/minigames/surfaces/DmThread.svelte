<script lang="ts">
	// A made-up social app's DM screen, laid out the way real ones are (the
	// sender's profile card heads the thread, as apps show it to someone you
	// don't follow), so the lesson transfers to the inbox a student actually
	// checks. The profile line and every message are parts the student can
	// flag; once the call is made, each red flag says why under its line. The
	// phone keeps its own black theme and system type, so it reads as the app
	// a student uses rather than part of the game.
	import { Icon } from 'showcase';
	import Spot, { type SpotView } from '../parts/Spot.svelte';

	let {
		who,
		handle,
		profile,
		messages,
		red = {},
		spot,
		toggle,
		answered = false,
		big = false
	}: {
		who: string;
		handle: string;
		profile: string;
		messages: string[];
		/** Why each red flag is one, by part: profile, m1, m2… */
		red?: Record<string, string>;
		spot?: (part: string) => SpotView;
		toggle?: (part: string) => void;
		/** Show each red flag's why under its line. */
		answered?: boolean;
		/** Bigger type, for a player who has it read to them. */
		big?: boolean;
	} = $props();

	const idle: SpotView = { flagged: false, answered: false, red: false };
	const view = (part: string) => spot?.(part) ?? idle;
</script>

<div class="dm" class:big>
	<div class="status" aria-hidden="true">
		<b>7:46</b>
		<span class="sys"><Icon name="signal" size={13} strokeWidth={3} /><Icon name="battery" size={17} /></span>
	</div>
	<div class="head">
		<Icon name="chevron-left" size={26} />
		<span class="avatar sm">{who[0]}</span>
		<span class="who"><b>{who}</b><small>{handle}</small></span>
		<span class="icons" aria-hidden="true"><Icon name="phone" size={22} /><Icon name="video" size={24} /></span>
	</div>
	<div class="thread">
		<div class="card">
			<Spot view={view('profile')} onclick={() => toggle?.('profile')}>
				<span class="profile">
					<span class="avatar lg">{who[0]}</span>
					<b>{who}</b>
					<small>{handle}</small>
					<small>{profile}</small>
					<span class="view">View profile</span>
				</span>
			</Spot>
		</div>
		{#if answered && red.profile}<p class="why center">{red.profile}</p>{/if}
		{#each messages as m, i (i)}
			{@const part = `m${i + 1}`}
			<div class="row">
				<span class="avatar xs" class:hide={i !== messages.length - 1}>{who[0]}</span>
				<Spot view={view(part)} onclick={() => toggle?.(part)}><span class="bubble">{m}</span></Spot>
			</div>
			{#if answered && red[part]}<p class="why">{red[part]}</p>{/if}
		{/each}
	</div>
	<div class="composer" aria-hidden="true">
		<span class="cam"><Icon name="camera" size={20} /></span>
		<span class="ph">Message...</span>
		<Icon name="mic" size={24} />
		<Icon name="image" size={24} />
		<Icon name="sticker" size={24} />
	</div>
</div>

<style>
	.dm {
		--app-bg: black;
		--app-fg: color-mix(in srgb, var(--palette-slate) 10%, white);
		--app-dim: var(--palette-slate);
		--app-bubble: color-mix(in srgb, var(--palette-slate) 25%, black);
		--app-line: color-mix(in srgb, var(--palette-slate) 20%, black);
		display: flex;
		flex-direction: column;
		max-width: 360px;
		margin: 0 auto;
		border-radius: 32px;
		border: 1px solid var(--border-strong);
		background: var(--app-bg);
		color: var(--app-fg);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		overflow: hidden;
		box-shadow: 0 24px 60px -24px rgb(0 0 0 / 0.7);
	}
	.status {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 10px 22px 4px;
		font-size: 0.82rem;
	}
	.sys {
		display: flex;
		gap: 6px;
		align-items: center;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 14px 10px 8px;
		border-bottom: 1px solid var(--app-line);
	}
	.who {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.2;
	}
	.who b {
		font-size: 1rem;
	}
	.who small {
		color: var(--app-dim);
		font-size: 0.76rem;
	}
	.icons {
		display: flex;
		gap: 18px;
	}
	.avatar {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		border-radius: 50%;
		background: linear-gradient(135deg, var(--palette-fuchsia), var(--palette-orange));
		color: white;
		font-weight: 800;
	}
	.avatar.sm {
		width: 36px;
		height: 36px;
		font-size: 0.9rem;
	}
	.avatar.lg {
		width: 76px;
		height: 76px;
		font-size: 1.7rem;
		margin-bottom: 6px;
	}
	.avatar.xs {
		width: 28px;
		height: 28px;
		font-size: 0.72rem;
	}
	.avatar.hide {
		visibility: hidden;
	}
	.thread {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 4px;
		padding: 12px 12px 14px;
	}
	.card {
		align-self: stretch;
		display: flex;
		justify-content: center;
		margin-bottom: 14px;
	}
	.profile {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: 8px 10px;
		text-align: center;
	}
	.profile b {
		font-size: 0.95rem;
	}
	.profile small {
		font-size: 0.76rem;
		color: var(--app-dim);
	}
	.view {
		margin-top: 8px;
		padding: 5px 14px;
		border-radius: 8px;
		background: var(--app-bubble);
		font-size: 0.78rem;
		font-weight: 600;
	}
	.row {
		display: flex;
		align-items: flex-end;
		gap: 4px;
		max-width: 92%;
	}
	.bubble {
		padding: 10px 15px;
		border-radius: 22px;
		background: var(--app-bubble);
		font-size: 0.92rem;
		line-height: 1.35;
	}
	.big .bubble {
		font-size: 1.15rem;
		font-weight: 600;
	}
	.why {
		margin: 0 0 6px 36px;
		max-width: 80%;
		font-size: 0.76rem;
		line-height: 1.4;
		color: color-mix(in srgb, var(--bad) 70%, var(--app-fg));
	}
	.why.center {
		margin: -8px 0 10px;
		align-self: center;
		text-align: center;
	}
	.composer {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 4px 10px 12px;
		padding: 6px 14px 6px 6px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-slate) 15%, black);
	}
	.cam {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-sky) 80%, black);
	}
	.ph {
		flex: 1;
		color: var(--app-dim);
		font-size: 0.95rem;
	}
</style>
