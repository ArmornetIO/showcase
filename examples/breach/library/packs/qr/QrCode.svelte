<script lang="ts">
	// A QR code drawn from its address: three finder squares, a timing line and
	// seeded modules. It only has to look like a QR code, not decode, and the
	// same address always draws the same code. A sticker over a printed code
	// draws both, the printed one peeking out; the camera's lock corners show
	// once it has read the code.
	let {
		url,
		sticker,
		locked = false,
		el = $bindable()
	}: {
		url: string;
		/** A sticker over the printed code; `under` is the code it hides. */
		sticker?: { look: 'obvious' | 'subtle'; under: string };
		locked?: boolean;
		el?: HTMLElement;
	} = $props();

	function qrPath(seed: string): string {
		const n = 25;
		let h = 2166136261;
		for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
		const rand = () => {
			h ^= h << 13;
			h ^= h >>> 17;
			h ^= h << 5;
			return ((h >>> 0) % 1000) / 1000;
		};
		const finder = (x: number, y: number) => x < 8 && y < 8;
		const inFinder = (x: number, y: number) => finder(x, y) || finder(n - 1 - x, y) || finder(x, n - 1 - y);
		const ring = (x: number, y: number) => {
			const fx = x < 8 ? x : n - 1 - x;
			const fy = y < 8 ? y : n - 1 - y;
			if (fx === 7 || fy === 7) return false;
			const d = Math.max(Math.abs(fx - 3), Math.abs(fy - 3));
			return d === 3 || d <= 1;
		};
		let p = '';
		for (let y = 0; y < n; y++)
			for (let x = 0; x < n; x++) {
				let on: boolean;
				if (inFinder(x, y)) on = ring(x, y);
				else if (y === 6 || x === 6) on = (x + y) % 2 === 0;
				else on = rand() < 0.48;
				if (on) p += `M${x} ${y}h1v1h-1z`;
			}
		return p;
	}
</script>

{#snippet code(seed: string)}
	<svg viewBox="-2 -2 29 29" shape-rendering="crispEdges" aria-hidden="true"
		><rect x="-2" y="-2" width="29" height="29" style:fill="white" /><path
			d={qrPath(seed)}
			style:fill="color-mix(in srgb, var(--palette-slate) 10%, black)"
		/></svg
	>
{/snippet}

<span class="qr" bind:this={el}>
	{#if sticker}
		<span class="printed">{@render code(sticker.under)}</span>
		<span class="sticker" class:obvious={sticker.look === 'obvious'} class:subtle={sticker.look === 'subtle'}
			>{@render code(url)}<i class="peel"></i></span
		>
	{:else}
		{@render code(url)}
	{/if}
	{#if locked}<span class="lock" aria-hidden="true"><i></i><i></i><i></i><i></i></span>{/if}
</span>

<style>
	.qr {
		position: relative;
		display: block;
		width: 76px;
		height: 76px;
	}
	.qr svg {
		display: block;
		width: 100%;
		height: 100%;
	}
	.printed {
		position: absolute;
		inset: 0;
	}
	.sticker {
		position: absolute;
		inset: 0;
		background: white;
	}
	.sticker.obvious {
		inset: -5px;
		padding: 5px;
		transform: translate(5px, -4px) rotate(-6deg);
		box-shadow: 1px 2px 3px rgba(0, 0, 0, 0.35);
	}
	.sticker.subtle {
		inset: -0.5px;
		box-shadow: 0 0 0 0.4px rgba(0, 0, 0, 0.25);
	}
	.peel {
		display: none;
	}
	.sticker.subtle .peel {
		display: block;
		position: absolute;
		right: -1px;
		bottom: -1px;
		width: 9px;
		height: 9px;
		background: linear-gradient(135deg, color-mix(in srgb, var(--palette-slate) 15%, white) 0 48%, transparent 52%);
		box-shadow: -1px -1px 1.5px rgba(0, 0, 0, 0.3);
		clip-path: polygon(0 0, 100% 0, 0 100%);
		transform: translate(-1px, -1px);
	}
	.sticker.subtle::after {
		content: '';
		position: absolute;
		right: 0;
		bottom: 0;
		width: 9px;
		height: 9px;
		background: repeating-linear-gradient(90deg, color-mix(in srgb, var(--palette-slate) 10%, black) 0 3px, transparent 3px 5px);
		clip-path: polygon(100% 0, 100% 100%, 0 100%);
	}
	.lock i {
		position: absolute;
		width: 16px;
		height: 16px;
		border: 3px solid var(--palette-yellow);
		animation: lock-in 0.25s ease-out;
	}
	.lock i:nth-child(1) {
		top: -9px;
		left: -9px;
		border-right: 0;
		border-bottom: 0;
	}
	.lock i:nth-child(2) {
		top: -9px;
		right: -9px;
		border-left: 0;
		border-bottom: 0;
	}
	.lock i:nth-child(3) {
		bottom: -9px;
		left: -9px;
		border-right: 0;
		border-top: 0;
	}
	.lock i:nth-child(4) {
		bottom: -9px;
		right: -9px;
		border-left: 0;
		border-top: 0;
	}
	@keyframes lock-in {
		from {
			opacity: 0;
			transform: scale(1.8);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.lock i {
			animation: none;
		}
	}
</style>
