<script lang="ts">
	// Who Gets the Keys: an app asks for everything at once, the way an install
	// screen does; keep only what its one job needs. Each app is a round the
	// Ladder deals by level; level 2 is the original five, so a play opened
	// with no level starts there. The apps and words are keys.yaml.
	import type { Attempt } from '../../games/ladder.svelte.js';
	import PackPlay from '../../session/PackPlay.svelte';
	import { KEYS } from './keys.gen.js';

	let { level, onanswer }: { level?: number; onanswer?: (a: Attempt) => void } = $props();
</script>

<PackPlay game="keys" plays={KEYS.plays} {level} start={2} {onanswer} />
