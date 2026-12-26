<script lang="ts">
	// Path to Prod past the lobby: the board, the cards and the mini-games for
	// one seat. The rules run behind `door`, LocalProd offline and the table
	// online; this draws the view it holds and sends it this seat's verbs.
	import Table from './Table.svelte';
	import Theme from './Theme.svelte';
	import { Game } from './game.svelte.js';
	import type { ProdIntent, ProdView } from './engine.js';

	/** Where the game lives: the view for this seat, and the way to act on it. */
	export interface ProdDoor {
		readonly view: ProdView | null;
		act(intent: ProdIntent): void;
		/** Told whether the page is still playing a verb's beats. */
		busy?: () => boolean;
		/** Said once on the way in, such as a save that could not be resumed. */
		readonly notice?: string | null;
	}

	interface Props {
		door: ProdDoor | null;
		/** Why there is no game: the rules module didn't load. No fallback (FR-011). */
		error?: string | null;
		onleave: () => void;
	}
	let { door, error = null, onleave }: Props = $props();

	const game = new Game();
	game.quit = () => onleave();
	let rules = $state(false);

	$effect(() => {
		if (!door) return;
		game.connect((i) => door.act(i));
		door.busy = () => game.beats.playing || game.beats.intro;
	});
	$effect(() => {
		game.receive(door?.view ?? null);
	});
</script>

<Theme page>
	{#if error}
		<p class="error">{error}</p>
	{:else if game.view}
		{#if door?.notice}<p class="notice" role="status">{door.notice}</p>{/if}
		<Table {game} bind:rules />
	{/if}
</Theme>

<style>
	.notice {
		position: fixed;
		top: 72px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 30;
		margin: 0;
		padding: 8px 14px;
		border-radius: 10px;
		background: rgba(251, 191, 36, 0.12);
		border: 1px solid rgba(251, 191, 36, 0.4);
		color: #fde68a;
		font-size: 13px;
	}
	.error {
		margin: 30vh auto 0;
		max-width: 32rem;
		text-align: center;
		color: var(--fg, #e2e8f0);
	}
</style>
