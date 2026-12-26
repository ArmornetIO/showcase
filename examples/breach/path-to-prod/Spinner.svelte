<script lang="ts">
	// The career wheel: ten numbered segments under a pointer at the top.
	import { SPINNER } from './game.js';

	interface Props {
		value: number | null;
		spinning: boolean;
		size?: number;
		tone?: string;
	}
	let { value, spinning, size = 120, tone = '#F5C451' }: Props = $props();

	const seg = 360 / SPINNER;
	let turned = $state(0);
	let lastSpin = false;

	// Each spin turns twice round and then on to the drawn number.
	$effect(() => {
		if (spinning && !lastSpin && value) {
			const target = -((value - 1) * seg);
			const now = ((turned % 360) + 360) % 360;
			const delta = (((target - now) % 360) + 360) % 360;
			turned = turned + 720 + delta;
		}
		lastSpin = spinning;
	});

	const r = 50;
	const wedge = (i: number) => {
		const a0 = ((i * seg - seg / 2 - 90) * Math.PI) / 180;
		const a1 = (((i + 1) * seg - seg / 2 - 90) * Math.PI) / 180;
		return `M0 0 L${r * Math.cos(a0)} ${r * Math.sin(a0)} A${r} ${r} 0 0 1 ${r * Math.cos(a1)} ${r * Math.sin(a1)} Z`;
	};
	const label = (i: number) => {
		const a = ((i * seg - 90) * Math.PI) / 180;
		return { x: 36 * Math.cos(a), y: 36 * Math.sin(a) };
	};
</script>

<div class="spinner" style="--size:{size}px; --tone:{tone}" class:spinning>
	<svg viewBox="-60 -60 120 120" aria-label={value ? `Spun ${value}` : 'Spinner'} role="img">
		<g class="wheel" style="transform: rotate({turned}deg)">
			{#each Array.from({ length: SPINNER }) as _, i (i)}
				<path d={wedge(i)} class:alt={i % 2 === 1} class:hit={!spinning && value === i + 1} />
				<text x={label(i).x} y={label(i).y} transform="rotate({i * seg} {label(i).x} {label(i).y})">{i + 1}</text>
			{/each}
			<circle r="13" class="hub" />
		</g>
		<path d="M-7 -58 L7 -58 L0 -44 Z" class="pointer" />
	</svg>
</div>

<style>
	.spinner {
		width: var(--size);
		height: var(--size);
		flex-shrink: 0;
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.wheel {
		transition: transform 1.6s cubic-bezier(0.2, 0.7, 0.15, 1);
	}
	path {
		fill: color-mix(in srgb, var(--tone) 14%, #0a1016);
		stroke: color-mix(in srgb, var(--tone) 45%, transparent);
		stroke-width: 0.8;
	}
	path.alt {
		fill: color-mix(in srgb, var(--tone) 26%, #0a1016);
	}
	path.hit {
		fill: var(--tone);
	}
	text {
		font-size: 11px;
		font-weight: 800;
		font-style: italic;
		fill: #eef4f6;
		text-anchor: middle;
		dominant-baseline: middle;
	}
	.hub {
		fill: #0a1016;
		stroke: var(--tone);
		stroke-width: 2;
	}
	.pointer {
		fill: #fff;
		stroke: none;
		filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.6));
	}
	@media (prefers-reduced-motion: reduce) {
		.wheel {
			transition: none;
		}
	}
</style>
