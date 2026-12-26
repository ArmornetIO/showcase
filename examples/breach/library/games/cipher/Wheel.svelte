<script lang="ts">
	// The young room's cipher wheel: the real alphabet outside, the code
	// alphabet on a ring inside that turns by the secret number. A drawing, so
	// it is one SVG coloured from the theme.
	import Step from './Step.svelte';

	let {
		dial,
		spin,
		disabled = false,
		onturn
	}: {
		dial: number;
		/** The ring's turns, uncapped, so it never spins the long way from Z to A. */
		spin: number;
		disabled?: boolean;
		onturn: (to: number) => void;
	} = $props();

	const ABC = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
	const STEP = 360 / 26;
	const at = (i: number, r: number) => {
		const a = (i * STEP * Math.PI) / 180;
		return { x: 120 + r * Math.sin(a), y: 120 - r * Math.cos(a), deg: i * STEP };
	};
</script>

<figure>
	<svg viewBox="0 0 240 240" role="img" aria-label="Cipher wheel turned to {dial}">
		<circle class="outer" cx="120" cy="120" r="116" />
		<path class="mark" d="M108.5 4 L131.5 4 L126 70 L114 70 Z" />
		{#each ABC as c, i (c)}
			{@const p = at(i, 101)}
			<text class="plain" x={p.x} y={p.y} transform="rotate({p.deg} {p.x} {p.y})">{c}</text>
		{/each}
		<g class="ring" style:transform="rotate({-spin * STEP}deg)">
			<circle class="inner" cx="120" cy="120" r="88" />
			{#each ABC as c, i (c)}
				{@const p = at(i, 75)}
				<text class="code" x={p.x} y={p.y} transform="rotate({p.deg} {p.x} {p.y})">{c}</text>
			{/each}
		</g>
		<circle class="hub" cx="120" cy="120" r="50" />
		<text class="hub-label" x="120" y="108">Secret number</text>
		<text class="hub-n" x="120" y="138">{dial}</text>
	</svg>
	<div class="turn">
		<Step size="xl" label="Turn the wheel back" {disabled} onclick={() => onturn(dial - 1)} />
		<Step size="xl" forward label="Turn the wheel forward" {disabled} onclick={() => onturn(dial + 1)} />
	</div>
	<figcaption>Outside: the real letter · Inside: the code letter</figcaption>
</figure>

<style>
	figure {
		margin: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
	}
	svg {
		width: 100%;
		max-width: 280px;
		height: auto;
	}
	figcaption {
		font-size: 0.74rem;
		color: var(--fg-dim);
		text-align: center;
	}
	.outer {
		fill: var(--surface-raised);
		stroke: var(--border-strong);
	}
	.inner {
		fill: var(--surface-strong);
		stroke: var(--border-strong);
	}
	.mark {
		fill: var(--accent-faint-strong);
		stroke: var(--accent);
		stroke-width: 1;
	}
	.ring {
		transform-origin: 120px 120px;
		transition: transform 0.35s ease;
	}
	.plain,
	.code {
		font-family: var(--mono);
		font-weight: 700;
		text-anchor: middle;
		dominant-baseline: central;
	}
	.plain {
		font-size: 13px;
		fill: var(--fg);
	}
	.code {
		font-size: 12px;
		fill: var(--accent-bright);
	}
	.hub {
		fill: var(--bg);
		stroke: var(--border-strong);
	}
	.hub-label {
		font-size: 9px;
		text-anchor: middle;
		fill: var(--fg-dim);
		letter-spacing: 0.04em;
	}
	.hub-n {
		font-family: var(--mono);
		font-size: 30px;
		font-weight: 700;
		text-anchor: middle;
		fill: var(--accent);
	}
	.turn {
		display: flex;
		gap: 12px;
	}
</style>
