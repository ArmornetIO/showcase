<script lang="ts">
	// An email as a mail app shows it: sender, subject, greeting, body, an
	// attachment and a button, each a part the student can flag. Pointing at the
	// button shows where it really goes, the way a status bar does.
	import { Icon } from 'showcase';
	import Spot, { type SpotView } from '../parts/Spot.svelte';
	import type { Message } from './message.js';

	let {
		item,
		spot,
		toggle
	}: { item: Message; spot: (part: string) => SpotView; toggle: (part: string) => void } = $props();

	let hover = $state(false);
</script>

<div class="mail">
	<div class="head">
		<Spot view={spot('from')} onclick={() => toggle('from')}>
			<span class="avatar">{item.fromName[0]}</span>
			<span class="who"><b>{item.fromName}</b><small>&lt;{item.fromAddr}&gt;</small></span>
		</Spot>
		<span class="time">{item.time}</span>
	</div>
	{#if item.replyTo}
		<Spot view={spot('replyTo')} onclick={() => toggle('replyTo')}>
			<span class="reply"><small>Reply-To</small>{item.replyTo}</span>
		</Spot>
	{/if}
	<Spot view={spot('subject')} onclick={() => toggle('subject')}><b class="subject">{item.subject}</b></Spot>
	{#if item.greeting}
		<Spot view={spot('greeting')} onclick={() => toggle('greeting')}>{item.greeting}</Spot>
	{/if}
	<Spot view={spot('ask')} onclick={() => toggle('ask')}>
		<span class="body">{#each item.body as line, i (i)}<span>{line.text}</span>{/each}</span>
	</Spot>
	{#if item.signoff}<span class="signoff">{item.signoff}</span>{/if}
	{#if item.attachment}
		<Spot view={spot('attachment')} onclick={() => toggle('attachment')}>
			<span class="attach"><Icon name="file-text" size={15} />{item.attachment}</span>
		</Spot>
	{/if}
	{#if item.link}
		<Spot view={spot('link')} onclick={() => toggle('link')} onhover={(on) => (hover = on)}>
			<span class="cta">{item.link.label}</span>
		</Spot>
	{/if}
	<div class="status" class:on={hover}>
		<Icon name="link" size={12} />{hover && item.link
			? item.link.url
			: item.link
				? 'Hover the button to see where it really goes'
				: 'No links in this email'}
	</div>
</div>

<style>
	.mail {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 4px;
		padding: 12px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border);
		background: var(--surface-raised);
	}
	.head {
		align-self: stretch;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}
	.avatar {
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		flex-shrink: 0;
		border-radius: var(--radius-control);
		background: var(--surface-strong);
		font-weight: 700;
	}
	.who {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.who small,
	.time {
		color: var(--fg-dim);
		font-family: var(--mono);
		font-size: 0.74rem;
		overflow-wrap: anywhere;
	}
	.reply {
		display: flex;
		gap: 8px;
		font-family: var(--mono);
		font-size: 0.74rem;
		overflow-wrap: anywhere;
	}
	.reply small {
		color: var(--fg-dim);
	}
	.signoff {
		padding: 0 6px;
		color: var(--fg-muted);
		font-size: 0.85rem;
	}
		.subject {
		font-size: 1.02rem;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 6px;
		line-height: 1.5;
		color: var(--fg-muted);
	}
	.attach {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 8px;
		border-radius: var(--radius-control);
		border: 1px solid var(--border-strong);
		font-family: var(--mono);
		font-size: 0.8rem;
	}
	.cta {
		padding: 9px 16px;
		border-radius: var(--radius-control);
		background: color-mix(in srgb, var(--palette-blue) 70%, black);
		color: white;
		font-weight: 700;
		font-size: 0.85rem;
	}
	.status {
		align-self: stretch;
		display: flex;
		align-items: center;
		gap: 6px;
		margin-top: 6px;
		padding: 6px 9px;
		border-radius: 6px;
		background: var(--bg-elev);
		font-family: var(--mono);
		font-size: 0.72rem;
		color: var(--fg-dim);
		overflow-wrap: anywhere;
	}
	.on {
		color: var(--fg);
	}
</style>
