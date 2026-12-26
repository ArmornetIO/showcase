<script lang="ts">
	// A title's art in the game brand: a dark stage lit in the title's tone,
	// circuit traces seeded from its id (so every title differs and the same
	// title always looks the same), a glass emblem, and its length in the
	// corner. It sizes everything from its own width, so one piece of art serves
	// the rail and the poster. Purely decorative: the name always sits beside it.
	import { Icon } from 'showcase';
	import type { IconName } from 'showcase';

	let { title }: { title: { id: string; tone: string; icon: IconName; badge: string } } = $props();

	function traces(id: string) {
		let x = [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
		const r = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;
		return Array.from({ length: 5 }, (_, k) => {
			const left = k % 2 === 0;
			const x0 = left ? -2 : 162;
			const d = left ? 1 : -1;
			const y0 = 10 + r() * 70;
			const run = 14 + r() * 26;
			const rise = (r() < 0.5 ? -1 : 1) * (6 + r() * 14);
			const y1 = Math.min(84, Math.max(6, y0 + rise));
			const xa = x0 + d * run;
			const xb = xa + d * Math.abs(y1 - y0);
			const xc = xb + d * (8 + r() * 22);
			return { d: `M${x0},${y0} H${xa} L${xb},${y1} H${xc}`, end: [xc, y1] as const };
		});
	}
	const lines = $derived(traces(title.id));
</script>

<div class="thumb" style="--tone: {title.tone}" aria-hidden="true">
	<svg class="traces" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice">
		{#each lines as t, i (i)}
			<path d={t.d} />
			<circle cx={t.end[0]} cy={t.end[1]} r="1.6" />
		{/each}
	</svg>
	<span class="emblem"><Icon name={title.icon} /></span>
	<span class="badge">{title.badge}</span>
</div>

<style>
	.thumb {
		container-type: inline-size;
		position: relative;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		border-radius: 10px;
		background:
			radial-gradient(
				90% 120% at 100% 0%,
				color-mix(in srgb, var(--tone) 32%, transparent) 0%,
				transparent 60%
			),
			radial-gradient(
				70% 90% at 0% 100%,
				color-mix(in srgb, var(--tone) 12%, transparent) 0%,
				transparent 70%
			),
			linear-gradient(160deg, var(--bg-elev) 0%, var(--bg) 100%);
		box-shadow: inset 0 0 0 1px var(--border);
	}
	.traces {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	path {
		fill: none;
		stroke: var(--tone);
		stroke-opacity: 0.45;
		stroke-width: 0.8;
	}
	circle {
		fill: var(--bg);
		stroke: var(--tone);
		stroke-width: 0.8;
	}
	.emblem {
		position: absolute;
		top: 50%;
		/* The poster moves it aside to make room for its copy. */
		left: var(--emblem-x, 50%);
		display: grid;
		place-items: center;
		width: clamp(14px, 26cqi, 120px);
		aspect-ratio: 1;
		transform: translate(-50%, -50%) rotate(45deg);
		border-radius: 22%;
		background: linear-gradient(
			145deg,
			color-mix(in srgb, var(--tone) 26%, var(--bg-elev)),
			var(--bg)
		);
		box-shadow:
			0 0 0 1px color-mix(in srgb, var(--tone) 55%, transparent),
			0 0 24px color-mix(in srgb, var(--tone) 35%, transparent);
		color: color-mix(in srgb, var(--tone) 85%, var(--fg));
	}
	.emblem :global(svg) {
		width: 50%;
		height: 50%;
		transform: rotate(-45deg);
	}
	.badge {
		position: absolute;
		right: 5cqi;
		bottom: 5cqi;
		padding: 0.15em 0.55em;
		border-radius: 3px;
		background: color-mix(in srgb, var(--bg) 75%, transparent);
		color: var(--fg);
		font-family: var(--mono);
		font-size: clamp(0.5rem, 1.6cqi, 0.72rem);
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		white-space: nowrap;
	}
	@container (max-width: 100px) {
		.badge {
			display: none;
		}
	}
</style>
