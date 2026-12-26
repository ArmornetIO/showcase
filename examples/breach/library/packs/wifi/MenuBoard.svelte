<script lang="ts">
	// The café's chalkboard menu, where its real network is posted: the
	// student finds the answer in the room, the way they would.
	import { WIFI } from './wifi.gen.js';

	const CAFE = WIFI.cafe;
</script>

<div class="board" aria-label="Menu board">
	<b>{CAFE.name}</b>
	<span><i>Latte</i><i>4.25</i></span>
	<span><i>Chai</i><i>4.00</i></span>
	<span><i>Cinnamon roll</i><i>3.50</i></span>
	<span class="wifi">Wi-Fi: {CAFE.ssid}<br />password: {CAFE.password}</span>
</div>

<style>
	.board {
		--chalk: color-mix(in srgb, var(--palette-green-l) 12%, white);
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 16px 18px;
		border-radius: 10px;
		border: 6px solid color-mix(in srgb, var(--palette-orange) 40%, black);
		background: color-mix(in srgb, var(--palette-emerald) 12%, black);
		color: var(--chalk);
		font-family: 'Chalkboard SE', 'Comic Sans MS', 'Segoe Print', cursive;
		box-shadow: inset 0 0 30px color-mix(in srgb, black 45%, transparent);
	}
	b {
		font-size: 1.15rem;
		margin-bottom: 4px;
		text-align: center;
	}
	span {
		display: flex;
		justify-content: space-between;
		font-size: 0.9rem;
	}
	i {
		font-style: normal;
	}
	.wifi {
		display: block;
		margin-top: 8px;
		padding-top: 8px;
		border-top: 1px dashed color-mix(in srgb, var(--chalk) 35%, transparent);
		color: var(--palette-amber-l);
		text-align: center;
		line-height: 1.5;
	}
</style>
