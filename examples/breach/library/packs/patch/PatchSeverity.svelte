<script lang="ts">
	// A severity score as the tool shows it: red at 9 and up, orange from 7.
	let { score }: { score: number } = $props();
</script>

<span class="sev" class:crit={score >= 9} class:high={score >= 7 && score < 9} class:med={score < 7}
	>{score.toFixed(1)}</span
>

<style>
	.sev {
		display: inline-block;
		min-width: 34px;
		padding: 2px 6px;
		border-radius: 5px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		text-align: center;
	}
	.crit {
		background: color-mix(in srgb, var(--palette-rose) 20%, white);
		color: color-mix(in srgb, var(--palette-rose) 45%, black);
	}
	.high {
		background: color-mix(in srgb, var(--palette-orange) 20%, white);
		color: color-mix(in srgb, var(--palette-orange) 55%, black);
	}
	.med {
		background: color-mix(in srgb, var(--palette-yellow) 20%, white);
		color: color-mix(in srgb, var(--palette-orange) 50%, black);
	}
</style>
