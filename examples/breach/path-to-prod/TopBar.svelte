<script lang="ts">
	// The bar across the top of every screen: the name (back to the lobby),
	// how far each player has come across the five boards, and the rules.
	import type { Snippet } from 'svelte';
	import { ArmornetLogo, Icon } from 'showcase';
	import { BOARDS, BOARD_ORDER } from './game.js';
	import type { Game } from './game.svelte.js';

	interface Props {
		game: Game;
		onrules: () => void;
		/** Buttons before Rules. */
		tools?: Snippet;
	}
	let { game, onrules, tools }: Props = $props();

	const p = $derived(game.current);
	const board = $derived(p ? game.boardOf(p) : null);
</script>

<header class="bar">
	<button class="brand" onclick={() => game.quit()}>
		<span class="mark" aria-hidden="true"><ArmornetLogo size={26} color="#5eead4" glow={false} innerWall={false} /></span>
		<span class="word armor">ARMORNET</span>
		<span class="divider" aria-hidden="true"></span>
		<span class="word">PATH TO PROD</span>
	</button>
	{#if game.players.length}
		<div class="progress">
			{#each BOARD_ORDER as b (b)}
				{@const here = game.players.filter((pl) => game.boardOf(pl) === b)}
				<span class="stage" style="--tone:{BOARDS[b].tone}" class:on={board === b}>
					{BOARDS[b].name.replace('The ', '')}
					{#each here as pl (pl.id)}<i style="--c:{pl.color}"></i>{/each}
				</span>
			{/each}
		</div>
	{/if}
	<div class="tools">
		{@render tools?.()}
		<button class="btn ghost sm" onclick={onrules}><Icon name="file-text" size={13} /> Rules</button>
		<button class="btn ghost sm new" onclick={() => game.quit()}>Leave</button>
	</div>
</header>

<style>
	/* ── Top bar ───────────────────────────────────────────────────────────── */
	.bar {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 16px;
		height: 64px;
		padding: 0 20px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.06);
		background: rgba(4, 7, 11, 0.7);
		backdrop-filter: blur(8px);
		flex-shrink: 0;
	}
	.brand {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		border: 0;
		background: none;
		cursor: pointer;
		padding: 0;
	}
	.mark {
		display: grid;
		place-items: center;
	}
	.word.armor {
		font-style: normal;
		color: #5eead4;
	}
	.divider {
		width: 1px;
		height: 18px;
		background: rgba(255, 255, 255, 0.18);
	}
	.word {
		white-space: nowrap;
		font-weight: 800;
		font-style: italic;
		font-size: 0.9rem;
		letter-spacing: 0.14em;
	}
	.progress {
		display: flex;
		justify-content: center;
		gap: 4px;
		min-width: 0;
		overflow: hidden;
	}
	.stage {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 30px;
		padding: 0 12px;
		border-radius: 999px;
		font-size: 0.74rem;
		color: #8fa0a8;
		white-space: nowrap;
		border: 1px solid transparent;
	}
	.stage.on {
		border-color: color-mix(in srgb, var(--tone) 50%, transparent);
		background: color-mix(in srgb, var(--tone) 10%, transparent);
		color: var(--fg);
	}
	.stage i {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--c);
		box-shadow: 0 0 0 1.5px #fff;
	}
	.tools {
		display: flex;
		gap: 8px;
		justify-content: flex-end;
	}

	@media (max-width: 1180px) {
		.progress {
			display: none;
		}
	}
	@media (max-width: 600px) {
		.bar {
			padding: 0 12px;
			gap: 8px;
		}
		.word {
			font-size: 0.78rem;
			letter-spacing: 0.1em;
		}
		.tools .new {
			display: none;
		}
	}
	@media (max-width: 720px) {
		.word.armor,
		.divider {
			display: none;
		}
	}
</style>
