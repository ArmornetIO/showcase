<script lang="ts">
	import type { JsonLdSchema } from './types.js';

	let { schema }: { schema: JsonLdSchema } = $props();

	// A closing script tag in a title would end the element and the rest would be markup.
	// \u003c is the same character to a JSON parser.
	const serialized = $derived(JSON.stringify(schema).replaceAll('<', '\\u003c'));
</script>

<svelte:head>
	{@html `<script type="application/ld+json">${serialized}</script>`}
</svelte:head>
