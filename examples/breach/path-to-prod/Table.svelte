<script lang="ts">
	// The game as the table sees it: the top bar, whichever screen the game is
	// on, and the rules over it. The page wears it full screen; the Game
	// studio draws it inside a frame on a posed game, so both show the same.
	import { untrack, type Snippet } from 'svelte';
	import ExitScreen from './ExitScreen.svelte';
	import PipelinePlumber from './PipelinePlumber.svelte';
	import Sim from './Sim.svelte';
	import Play from './Play.svelte';
	import Rules from './Rules.svelte';
	import TopBar from './TopBar.svelte';
	import { StatFlashes } from './flashes.svelte.js';
	import type { Game } from './game.svelte.js';

	interface Props {
		game: Game;
		rules?: boolean;
		/** Buttons on the top bar before Rules. */
		tools?: Snippet;
	}
	let { game, rules = $bindable(false), tools }: Props = $props();

	// A table keeps its game for life.
	const flashes = new StatFlashes(untrack(() => game));
	const p = $derived(game.current);
</script>

<TopBar {game} {tools} onrules={() => (rules = true)} />

<main class="stage-area">
	{#if game.screen === 'minigame'}
		{#key game.miniGame + game.round + (p?.pos ?? 0)}
			{#if game.miniGame === 'pipeline-plumber'}
				<PipelinePlumber {game} />
			{:else}
				<Sim {game} />
			{/if}
		{/key}
	{:else if game.screen === 'exit'}
		<ExitScreen {game} />
	{:else if p}
		<Play {game} {flashes} />
	{/if}
</main>

{#if rules}
	<Rules onclose={() => (rules = false)} />
{/if}

<style>
	.stage-area {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		position: relative;
	}
</style>
