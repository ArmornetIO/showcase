<script lang="ts">
	// A pack that is all data (engine/edu/packs/plays/<game>.yaml), mounted by
	// its game id: no component of its own.
	import type { DemoId } from '../titles.js';
	import { PLAYS } from '../packs/plays.gen.js';
	import PackPlay from './PackPlay.svelte';

	let { game, ...rest }: { game?: DemoId; [key: string]: unknown } = $props();
</script>

{#if game && PLAYS[game]}<PackPlay {game} plays={PLAYS[game].plays} {...rest} />{/if}
