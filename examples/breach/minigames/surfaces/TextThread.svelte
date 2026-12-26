<script lang="ts">
	// A text message on a phone: who sent it, the message, a photo for players
	// who can't read yet, and a link, each a part the student can flag. The
	// message bar is what makes a short card read as a phone.
	import { Icon } from 'showcase';
	import Spot, { type SpotView } from '../parts/Spot.svelte';
	import type { Message } from './message.js';

	let {
		item,
		spot,
		toggle,
		big = false
	}: {
		item: Message;
		spot: (part: string) => SpotView;
		toggle: (part: string) => void;
		/** Bigger type for a player who has it read to them. */
		big?: boolean;
	} = $props();

	const initial = $derived(
		item.fromName.startsWith('+') ? '#' : big && !item.known ? '?' : item.fromName[0]
	);
</script>

<div class="phone">
	<div class="top">
		<Spot view={spot('from')} onclick={() => toggle('from')}>
			<span class="sender">
				<span class="avatar" class:known={item.known}>{initial}</span>
				<b>{item.fromName}</b><small>{item.fromAddr}</small>
			</span>
		</Spot>
	</div>
	<span class="stamp">Today {item.time}</span>
	{#if item.pic}
		<Spot view={spot('ask')} onclick={() => toggle('ask')} label={item.pic.alt}>
			<span class="photo" style:--pic={item.pic.tone} aria-hidden="true">{item.pic.emoji}</span>
		</Spot>
	{/if}
	<Spot view={spot('ask')} onclick={() => toggle('ask')}>
		<span class="bubble" class:big>{#each item.body as line, i (i)}<span>{line.text}</span>{/each}</span>
	</Spot>
	{#if item.link}
		<Spot view={spot('link')} onclick={() => toggle('link')}><span class="bubble url">{item.link.label}</span></Spot>
	{/if}
	<div class="compose" aria-hidden="true">Text message<i><Icon name="arrow-up" size={13} /></i></div>
</div>

<style>
	.phone {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 7px;
		width: 100%;
		max-width: 340px;
		margin: 0 auto;
		padding: 14px 14px 20px;
		border-radius: 28px;
		border: 1px solid var(--border-strong);
		background: var(--surface-raised);
	}
	.top {
		align-self: stretch;
		display: flex;
		justify-content: center;
		padding-bottom: 8px;
		border-bottom: 1px solid var(--border);
	}
	.sender {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		text-align: center;
	}
	.sender small {
		color: var(--fg-dim);
		font-family: var(--mono);
		font-size: 0.74rem;
	}
	.avatar {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: var(--surface-strong);
		font-weight: 700;
	}
	.known {
		background: color-mix(in srgb, var(--good) 30%, var(--surface-strong));
	}
	.stamp {
		align-self: center;
		font-size: 0.7rem;
		color: var(--fg-dim);
	}
	.bubble {
		display: flex;
		flex-direction: column;
		gap: 5px;
		padding: 10px 13px;
		border-radius: 18px 18px 18px 6px;
		background: var(--surface-strong);
		line-height: 1.45;
		font-size: 0.9rem;
	}
	.bubble.big {
		font-size: 1.1rem;
		font-weight: 600;
	}
	.url {
		color: var(--palette-sky);
		text-decoration: underline;
		font-family: var(--mono);
		font-size: 0.8rem;
		overflow-wrap: anywhere;
	}
	.photo {
		display: grid;
		place-items: center;
		width: 170px;
		height: 130px;
		border-radius: 18px;
		background: var(--pic);
		font-size: 4.2rem;
		line-height: 1;
	}
	.compose {
		align-self: stretch;
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 10px;
		padding: 8px 8px 8px 14px;
		border-radius: 999px;
		border: 1px solid var(--border);
		font-size: 0.8rem;
		color: var(--fg-dim);
	}
	.compose i {
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: var(--surface-strong);
	}
</style>
