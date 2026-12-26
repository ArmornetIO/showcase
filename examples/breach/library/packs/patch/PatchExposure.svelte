<script lang="ts">
	// What can reach a device, as a tag.
	import { PATCH, type Exposure } from './patch.gen.js';

	let { exposure }: { exposure: Exposure } = $props();
</script>

<span
	class="exp"
	class:internet={exposure === 'internet'}
	class:school={exposure === 'school'}
	class:offline={exposure === 'offline'}>{PATCH.exposure[exposure]}</span
>

<style>
	.exp {
		display: inline-block;
		padding: 1px 7px;
		border-radius: 999px;
		font-size: 0.72rem;
		font-weight: 600;
		white-space: nowrap;
	}
	.internet {
		background: color-mix(in srgb, var(--palette-sky) 20%, white);
		color: color-mix(in srgb, var(--palette-indigo) 55%, black);
	}
	.school {
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
		color: color-mix(in srgb, var(--palette-sky) 55%, black);
	}
	.offline {
		background: color-mix(in srgb, var(--palette-slate) 10%, white);
		color: var(--palette-sky);
	}
</style>
