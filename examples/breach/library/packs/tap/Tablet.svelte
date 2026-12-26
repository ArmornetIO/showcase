<script lang="ts">
	// A tablet running a made-up garden game, with whatever just popped up drawn
	// over it the way real kids' apps draw it: a game card, a loud ad, a store
	// sheet, a chat bubble, a system prompt, a scare. A button on the pop-up is
	// a tap on it, which is keeping on playing. The garden grows a flower for
	// every star.
	import { Icon } from 'showcase';
	import type { Popup } from './tap.gen.js';

	let {
		popup,
		stars = 0,
		answered = false,
		onkeep
	}: {
		/** Nothing yet: the game before Start. */
		popup?: Popup;
		stars?: number;
		answered?: boolean;
		onkeep?: () => void;
	} = $props();

	const FLOWER_TONES = [
		'var(--palette-rose)',
		'var(--palette-yellow)',
		'var(--palette-purple)',
		'var(--palette-orange)',
		'var(--palette-sky)',
		'var(--palette-rose)'
	];
	const flowers = $derived(Array.from({ length: Math.min(3 + stars, 10) }, (_, i) => i));
	const center = $derived(
		!!popup && (['game', 'ad', 'scare'].includes(popup.look) || popup.id === 'camera')
	);
</script>

<div class="tablet">
	<div class="screen">
		<div class="garden" aria-hidden="true">
			<span class="sun"></span>
			<div class="bed">
				{#each flowers as f (f)}
					<span class="flower" style:--c={FLOWER_TONES[f % FLOWER_TONES.length]} style:--h="{28 + ((f * 7) % 18)}px"
						><i></i></span
					>
				{/each}
			</div>
			<span class="game-name">Garden Pals</span>
		</div>
		{#if popup}
			{@const p = popup}
			<div class="layer" class:center class:bottom={p.look === 'store' || p.look === 'chat'}>
				<div
					class="pop"
					class:game={p.look === 'game'}
					class:ad={p.look === 'ad'}
					class:store={p.look === 'store'}
					class:chat={p.look === 'chat'}
					class:system={p.look === 'system'}
					class:scare={p.look === 'scare'}
					role="dialog"
					aria-label={p.from}
					aria-live="polite"
				>
					{#if p.look === 'chat'}
						<span class="avatar">{p.from[0]}</span>
						<div class="bubble">
							<b>{p.from}</b>
							<p>{p.text}</p>
						</div>
					{:else if p.look === 'store'}
						<span class="grab"></span>
						<div class="store-row">
							<span class="store-icon"><Icon name={p.icon} size={26} /></span>
							<div>
								<b>{p.text}</b>
								<small>{p.from}</small>
							</div>
						</div>
						{#if p.button}<button class="pop-btn store-btn" type="button" onclick={onkeep} disabled={answered}
								>{p.button}</button
							>{/if}
					{:else}
						{#if p.fine}<span class="fine">{p.fine}</span>{/if}
						<span class="pop-icon"><Icon name={p.icon} size={p.look === 'system' ? 18 : 30} /></span>
						{#if p.look !== 'ad' || p.text !== p.button}<p class="pop-text">{p.text}</p>{/if}
						{#if p.button}<button class="pop-btn" type="button" onclick={onkeep} disabled={answered}
								>{p.button}</button
							>{/if}
					{/if}
				</div>
			</div>
		{/if}
	</div>
</div>

<style>
	.tablet {
		margin: 0 auto;
		width: min(100%, 520px);
		padding: 14px;
		border-radius: 30px;
		background: color-mix(in srgb, var(--palette-slate) 20%, black);
		box-shadow:
			0 0 0 2px color-mix(in srgb, var(--palette-slate) 30%, black),
			0 20px 40px rgb(0 0 0 / 0.35);
	}
	.screen {
		position: relative;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		border-radius: 16px;
		background: linear-gradient(color-mix(in srgb, var(--palette-blue) 60%, white), color-mix(in srgb, var(--palette-blue) 30%, white) 55%, var(--palette-green) 55%, color-mix(in srgb, var(--palette-green) 90%, black));
	}
	.garden {
		position: absolute;
		inset: 0;
	}
	.sun {
		position: absolute;
		top: 8%;
		right: 9%;
		width: 52px;
		height: 52px;
		border-radius: 50%;
		background: var(--palette-amber);
		box-shadow: 0 0 30px color-mix(in srgb, var(--palette-amber) 60%, white);
	}
	.game-name {
		position: absolute;
		top: 8%;
		left: 6%;
		padding: 4px 12px;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.85);
		color: color-mix(in srgb, var(--palette-green) 55%, black);
		font-weight: 800;
		font-size: 0.95rem;
	}
	.bed {
		position: absolute;
		left: 6%;
		right: 6%;
		bottom: 12%;
		display: flex;
		justify-content: space-around;
		align-items: flex-end;
	}
	.flower {
		position: relative;
		width: 6px;
		height: var(--h);
		background: color-mix(in srgb, var(--palette-green) 65%, black);
		border-radius: 3px;
	}
	.flower i {
		position: absolute;
		left: 50%;
		top: -14px;
		width: 22px;
		height: 22px;
		margin-left: -11px;
		border-radius: 50%;
		background: radial-gradient(circle, var(--palette-amber) 0 5px, var(--c) 6px);
	}

	.layer {
		position: absolute;
		inset: 0;
		display: flex;
		justify-content: center;
		padding: 12px;
		background: rgb(10 20 30 / 0.25);
	}
	.layer.center {
		align-items: center;
	}
	.layer.bottom {
		align-items: flex-end;
		padding-bottom: 0;
	}
	.pop {
		position: relative;
		max-width: 86%;
		color: color-mix(in srgb, var(--palette-slate) 20%, black);
		animation: pop 0.25s ease-out;
	}
	@keyframes pop {
		from {
			transform: scale(0.85);
			opacity: 0;
		}
	}
	.pop.game,
	.pop.ad,
	.pop.scare,
	.pop.system {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		padding: 16px 20px;
		border-radius: 20px;
		text-align: center;
	}
	.pop.game {
		background: color-mix(in srgb, var(--palette-yellow) 10%, white);
		border: 4px solid color-mix(in srgb, var(--palette-green) 95%, black);
	}
	.pop.game .pop-icon {
		color: color-mix(in srgb, var(--palette-amber) 80%, black);
	}
	.pop.ad {
		background: linear-gradient(135deg, color-mix(in srgb, var(--palette-rose) 95%, black), color-mix(in srgb, var(--palette-amber) 90%, black));
		color: white;
		border: 3px solid white;
	}
	.pop.scare {
		background: color-mix(in srgb, var(--palette-rose) 20%, white);
		border: 4px solid color-mix(in srgb, var(--palette-rose) 50%, black);
		color: color-mix(in srgb, var(--palette-rose) 35%, black);
		animation: shake 0.5s ease-in-out 2;
	}
	@keyframes shake {
		25% {
			transform: translateX(-4px);
		}
		75% {
			transform: translateX(4px);
		}
	}
	.pop.system {
		background: rgb(250 250 252 / 0.97);
		border-radius: 16px;
		box-shadow: 0 6px 24px rgb(0 0 0 / 0.25);
	}
	.pop-text {
		margin: 0;
		font-size: 1.1rem;
		font-weight: 700;
		line-height: 1.3;
	}
	.fine {
		position: absolute;
		top: 6px;
		right: 8px;
		padding: 0 4px;
		border-radius: 3px;
		background: rgb(0 0 0 / 0.35);
		font-size: 0.6rem;
		font-weight: 700;
	}
	.pop-btn {
		min-height: 48px;
		padding: 0 26px;
		border: 0;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-green) 70%, black);
		color: white;
		font: inherit;
		font-size: 1.05rem;
		font-weight: 800;
		cursor: pointer;
	}
	.pop.ad .pop-btn {
		background: white;
		color: color-mix(in srgb, var(--palette-rose) 75%, black);
		font-size: 1.4rem;
		letter-spacing: 0.06em;
	}
	.pop.scare .pop-btn {
		background: color-mix(in srgb, var(--palette-rose) 50%, black);
	}
	.pop.system .pop-btn {
		background: transparent;
		color: color-mix(in srgb, var(--palette-sky) 60%, black);
		min-height: 40px;
	}

	.pop.store {
		width: 100%;
		max-width: 100%;
		padding: 10px 18px 18px;
		border-radius: 18px 18px 0 0;
		background: white;
		box-shadow: 0 -6px 20px rgb(0 0 0 / 0.2);
	}
	.grab {
		display: block;
		width: 40px;
		height: 5px;
		margin: 0 auto 10px;
		border-radius: 3px;
		background: color-mix(in srgb, var(--palette-slate) 45%, white);
	}
	.store-row {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.store-row b {
		display: block;
		font-size: 1.05rem;
	}
	.store-row small {
		color: color-mix(in srgb, var(--palette-slate) 70%, black);
	}
	.store-icon {
		display: grid;
		place-items: center;
		width: 54px;
		height: 54px;
		border-radius: 14px;
		background: linear-gradient(135deg, color-mix(in srgb, var(--palette-green) 95%, black), color-mix(in srgb, var(--palette-green) 70%, black));
		color: white;
	}
	.store-btn {
		width: 100%;
		margin-top: 12px;
		background: color-mix(in srgb, var(--palette-sky) 60%, black);
	}

	.pop.chat {
		display: flex;
		align-items: flex-end;
		gap: 8px;
		width: 100%;
		max-width: 100%;
		padding: 0 6px 12px;
	}
	.avatar {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 40px;
		height: 40px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-indigo) 75%, black);
		color: white;
		font-weight: 800;
	}
	.bubble {
		padding: 10px 14px;
		border-radius: 18px 18px 18px 4px;
		background: white;
		box-shadow: 0 4px 14px rgb(0 0 0 / 0.2);
	}
	.bubble b {
		font-size: 0.78rem;
		color: color-mix(in srgb, var(--palette-indigo) 75%, black);
	}
	.bubble p {
		margin: 2px 0 0;
		font-size: 1.05rem;
		font-weight: 600;
	}

	@media (prefers-reduced-motion: reduce) {
		.pop,
		.pop.scare {
			animation: none;
		}
	}
</style>
