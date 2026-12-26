<script lang="ts">
	// Holds its children until the library's rules engine has loaded: a game
	// steps its ladder, and the Library picks where it opens, through the
	// engine, and there is no TypeScript copy to fall back on.
	import type { Snippet } from 'svelte';
	import { loadRules, rulesLoaded } from './rules.js';

	// quiet: no loading line, for a player opening over another page.
	let { children, quiet = false }: { children: Snippet; quiet?: boolean } = $props();

	let ready = $state(rulesLoaded());
	let failed = $state('');
	if (!rulesLoaded())
		loadRules().then(
			() => (ready = true),
			(e: unknown) => (failed = e instanceof Error ? e.message : String(e))
		);
</script>

{#if ready}
	{@render children()}
{:else if failed}
	<p class="gate">The game rules didn't load ({failed}). Reload the page to try again.</p>
{:else if !quiet}
	<p class="gate">Loading the game rules…</p>
{/if}

<style>
	.gate {
		padding: 2rem 0;
		color: var(--fg-dim);
		font-size: 0.85rem;
	}
</style>
