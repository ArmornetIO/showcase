<script lang="ts">
	// A phone's on/off switch, drawn only: the row it sits in takes the press.
	let { on = false }: { on?: boolean } = $props();
</script>

<span class="switch" class:on aria-hidden="true"></span>

<style>
	.switch {
		position: relative;
		width: 48px;
		height: 29px;
		flex-shrink: 0;
		border-radius: 999px;
		background: var(--app-off);
		transition: background 0.2s;
	}
	.switch::after {
		content: '';
		position: absolute;
		top: 2px;
		left: 2px;
		width: 25px;
		height: 25px;
		border-radius: 50%;
		background: white;
		transition: transform 0.2s;
	}
	.on {
		background: var(--app-ok);
	}
	.on::after {
		transform: translateX(19px);
	}
</style>
