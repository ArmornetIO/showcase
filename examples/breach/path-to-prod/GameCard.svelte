<script lang="ts">
	// A Path to Prod card on BREACH's card face (examples/breach/cards/
	// CardFace.svelte): full-bleed 3D scene, the cost gem top-left, a name plate
	// on the join, and the stat line as numeral and unit on one baseline.
	import { Icon, Scene } from 'showcase';
	import { gemEdge, gemFill } from '../hud/hud-state.js';
	import type { Face } from './cards.js';

	interface Props {
		face: Face;
		scale?: number;
		raised?: boolean;
		dim?: boolean;
	}
	let { face, scale = 1, raised = false, dim = false }: Props = $props();
</script>

<div class="card" class:raised class:dim style="--hue:{face.hue}; zoom:{scale}">
	<div class="art">
		<div class="wash"></div>
		<div class="scene"><Scene scene={face.scene} fit="slice" zoom={1.06} offset={{ y: 0.04 }} label={face.name} /></div>
		<div class="horizon"></div>
	</div>
	{#if face.gem}
		<span class="gem" style:border-color={gemEdge(face.hue)} style:background={gemFill(face.hue)} title={face.gemHint}>{face.gem}</span>
	{/if}
	{#if face.corner}
		<span class="corner"><Icon name={face.corner} size={10} /></span>
	{/if}
	<div class="plate">
		<span class="name" title={face.name}>{face.name}</span>
		<span class="by">
			{#if face.who}<span class="who" style:color="color-mix(in srgb, {face.who.color} 62%, var(--fg-dim, #94a3b8))">{face.who.text}</span><span class="dot">·</span>{/if}<span class="kind">{face.kind}</span>
		</span>
	</div>
	<div class="stats" class:stack={face.stack}>
		{#each face.stats as s, i (i)}
			{#if i > 0}<span class="rule"></span>{/if}
			<span class="stat" title={s.hint}><b style:color={s.tone ?? face.hue}>{s.value}</b><em>{s.unit}</em></span>
		{/each}
	</div>
</div>

<style>
	.card {
		--bg-elev: #0b0f16;
		--fg: #eef4f6;
		--fg-dim: #94a3b8;
		--border: rgba(255, 255, 255, 0.1);
		position: relative;
		display: flex;
		flex-direction: column;
		width: 136px;
		height: 188px;
		overflow: hidden;
		border-radius: 12px;
		border: 1px solid var(--border);
		background: var(--bg-elev);
		box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4);
		user-select: none;
		flex-shrink: 0;
	}
	.card.raised {
		border-color: color-mix(in srgb, var(--hue) 78%, transparent);
		box-shadow:
			0 0 0 1px color-mix(in srgb, var(--hue) 40%, transparent),
			0 16px 34px rgba(0, 0, 0, 0.5);
	}
	.card.dim {
		opacity: 0.4;
	}
	.art {
		position: relative;
		flex: 1;
		min-height: 0;
		overflow: hidden;
	}
	.wash,
	.scene {
		position: absolute;
		inset: 0;
	}
	.wash {
		background: radial-gradient(120% 90% at 50% 82%, color-mix(in srgb, var(--hue) 34%, var(--bg-elev)) 0%, var(--bg-elev) 72%);
	}
	.horizon {
		position: absolute;
		inset: auto 0 0;
		height: 26px;
		pointer-events: none;
		background: linear-gradient(180deg, transparent, color-mix(in srgb, var(--hue) 16%, var(--bg-elev)) 78%);
	}
	.gem {
		position: absolute;
		top: 5px;
		left: 5px;
		z-index: 2;
		display: grid;
		place-items: center;
		min-width: 22px;
		height: 22px;
		padding: 0 3px;
		box-sizing: border-box;
		border-radius: 999px;
		border: 2px solid;
		font-family: var(--mono);
		font-size: 0.68rem;
		font-weight: 900;
		font-variant-numeric: tabular-nums;
		color: var(--hue);
		box-shadow: 0 1px 6px rgba(0, 0, 0, 0.55);
	}
	.corner {
		position: absolute;
		top: 7px;
		right: 7px;
		z-index: 2;
		display: grid;
		place-items: center;
		width: 15px;
		height: 15px;
		border-radius: 50%;
		background: var(--hue);
		color: var(--bg-elev);
	}
	.plate {
		position: relative;
		flex-shrink: 0;
		padding: 5px 8px;
		background: linear-gradient(180deg, color-mix(in srgb, var(--hue) 22%, var(--bg-elev)), var(--bg-elev));
		box-shadow:
			inset 0 1px 0 color-mix(in srgb, var(--hue) 55%, transparent),
			inset 0 -1px 0 var(--border);
	}
	.name {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		font-family: var(--mono);
		font-size: 0.6rem;
		line-height: 1.12;
		font-weight: 900;
		color: var(--fg);
	}
	.by {
		display: flex;
		align-items: baseline;
		gap: 4px;
		margin-top: 3px;
		overflow: hidden;
		white-space: nowrap;
		font-family: var(--mono);
		font-size: 0.42rem;
		line-height: 1;
		font-weight: 900;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}
	.who {
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.dot {
		color: var(--border);
	}
	.kind {
		color: var(--fg-dim);
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.stats {
		display: flex;
		align-items: center;
		gap: 6px;
		flex-shrink: 0;
		padding: 7px 8px;
	}
	.stat {
		display: flex;
		align-items: baseline;
		gap: 3px;
		flex: 1;
		flex-basis: 0;
		min-width: 0;
	}
	.stat b {
		font-family: var(--mono);
		font-size: 0.66rem;
		line-height: 1;
		font-weight: 900;
		font-variant-numeric: tabular-nums;
	}
	.stat em {
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.42rem;
		line-height: 1;
		font-weight: 900;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.stack .stat {
		flex-direction: column;
		align-items: center;
		gap: 3px;
	}
	.stack .stat b {
		font-size: 0.56rem;
	}
	.stack .stat em {
		font-size: 0.4rem;
	}
	.rule {
		width: 1px;
		height: 12px;
		flex-shrink: 0;
		background: var(--border);
	}
</style>
