<script lang="ts">
	// One accident of the bad day on the tablet's home screen: it takes the
	// student's picks of which files survive, then shows what came back and why.
	import { Icon, type IconName } from 'showcase';
	import Tablet from './Tablet.svelte';
	import FileThumb from './FileThumb.svelte';
	import { reason, type Fate } from './fate.js';
	import { BACKUP, type BadThing, type FileKind, type KidFile, type PlanId } from './backup.gen.js';

	const { day: DAY, files: FILES, plans: PLANS, tablet: TABLET } = BACKUP;

	let {
		ev,
		thing,
		level,
		plans,
		updates,
		gone,
		picked,
		fates,
		ontoggle
	}: {
		/** Which accident, by index into the day. */
		ev: number;
		thing: BadThing;
		/** The level the accident reads at. */
		level: number;
		plans: Record<FileKind, PlanId>;
		updates: boolean;
		gone: Partial<Record<FileKind, number>>;
		picked: FileKind[];
		/** Set once the student has called it. */
		fates: Partial<Record<FileKind, Fate>> | null;
		ontoggle: (id: FileKind) => void;
	} = $props();

	const planOf = (id: PlanId) => PLANS.find((p) => p.id === id)!;
	const hits = (f: KidFile) => !thing.hits || thing.hits.includes(f.id);
	const blocked = $derived(thing.id === 'virus' && updates && level === 1);

	const banner = $derived.by((): { icon: IconName; text: string } => {
		if (!fates) {
			if (thing.id === 'delete')
				return { icon: 'trash-2', text: level >= 3 ? 'Dragon comic deleted · Trash emptied' : 'Dragon comic deleted' };
			if (thing.id === 'virus') return { icon: 'lock', text: 'You won a prize! Tap to claim.' };
			return { icon: 'power', text: 'No power' };
		}
		if (blocked)
			return { icon: 'refresh-cw', text: `${TABLET} Security stopped the pop-up. Last week’s update fixed that hole.` };
		if (thing.id === 'delete') return { icon: 'refresh-cw', text: 'Checked the backups' };
		if (thing.id === 'virus') return { icon: 'refresh-cw', text: 'Tablet wiped clean. Restoring from backups' };
		return { icon: 'refresh-cw', text: 'New tablet. Restoring from backups' };
	});
</script>

<Tablet home screen="ev-{thing.id} {fates ? 'after' : ''}">
	<div class="top">
		<span class="pill" class:warn={!updates}
			><Icon name="refresh-cw" size={12} />Updates {updates ? 'on' : 'off'}</span
		>
		{#if thing.id !== 'delete' && level >= 3 && !fates}
			<span class="pill usb"
				><Icon name="usb-stick" size={14} />{thing.id === 'virus'
					? 'USB stick plugged in'
					: 'USB stick in the same pocket'}</span
			>
		{/if}
	</div>
	<div class="banner b-{thing.id}" class:ok={!!fates} role="status">
		<Icon name={banner.icon} size={16} /><span>{banner.text}</span>
	</div>
	<div class="tiles" class:dim={thing.id === 'puddle' && !fates}>
		{#each FILES as f, i (f.id)}
			{@const before = gone[f.id] !== undefined && gone[f.id]! < ev}
			{@const result = fates?.[f.id]}
			<button
				class="tile"
				class:picked={!fates && picked.includes(f.id)}
				class:hit={!fates && !before && hits(f)}
				class:virus={thing.id === 'virus'}
				class:deleted={thing.id === 'delete'}
				class:gone={before}
				class:safe={result === 'safe'}
				class:back={result === 'back'}
				class:lost={result === 'lost'}
				style:--d="{i * 0.18}s"
				disabled={before || !!fates}
				aria-pressed={!fates && !before ? picked.includes(f.id) : undefined}
				onclick={() => ontoggle(f.id)}
			>
				<span class="thumb"><FileThumb kind={f.id} color={f.color} /></span>
				<span class="text">
					<b>{f.name}</b>
					<small>{f.app}</small>
				</span>
				<span class="copy"><Icon name={planOf(plans[f.id]).icon} size={14} />{planOf(plans[f.id]).label}</span>
				{#if before}
					<span class="state">Gone since “{DAY[gone[f.id]!].title}”</span>
				{:else if result}
					<span class="state">
						<Icon name={result === 'lost' ? 'x-circle' : 'check-circle'} size={13} />
						{reason(result, plans[f.id], thing, level, updates)}
					</span>
					{#if result === 'back'}<span class="fly"><Icon name={planOf(plans[f.id]).icon} size={18} /></span>{/if}
				{/if}
				{#if !fates && picked.includes(f.id)}<span class="mark"><Icon name="check" size={12} strokeWidth={3} /></span>{/if}
			</button>
		{/each}
	</div>
	{#if thing.id === 'puddle' && !fates}<div class="water" aria-hidden="true"><i></i><i></i></div>{/if}
</Tablet>

<style>

	/* The home screen's own glass: white at low strength over the wallpaper. */
	.top {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		padding: 6px 16px 0;
	}
	.pill {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 4px 9px;
		border-radius: 999px;
		background: color-mix(in srgb, white 12%, transparent);
		font-size: 0.72rem;
	}
	.pill.warn {
		background: color-mix(in srgb, var(--palette-amber) 20%, transparent);
		color: var(--palette-amber-l);
	}
	.pill.usb {
		background: color-mix(in srgb, var(--palette-fuchsia) 22%, transparent);
		color: color-mix(in srgb, var(--palette-fuchsia) 35%, white);
	}
	.banner {
		display: flex;
		align-items: center;
		gap: 9px;
		margin: 12px 16px 4px;
		padding: 11px 14px;
		border-radius: 14px;
		background: color-mix(in srgb, white 14%, transparent);
		backdrop-filter: blur(8px);
		font-size: 0.86rem;
		font-weight: 600;
	}
	.banner :global(svg) {
		flex-shrink: 0;
	}
	/* The ransom pop-up is loud on purpose, the way the real ones are. */
	.banner.b-virus:not(.ok) {
		background: linear-gradient(
			90deg,
			color-mix(in srgb, var(--palette-rose) 80%, black),
			var(--palette-orange)
		);
		animation: wobble 1.6s ease-in-out infinite;
	}
	.banner.b-puddle:not(.ok) {
		background: color-mix(in srgb, black 55%, transparent);
	}
	.banner.ok {
		background: color-mix(in srgb, var(--palette-teal) 22%, transparent);
		color: color-mix(in srgb, var(--palette-teal) 30%, white);
	}
	.tiles {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		padding: 12px 16px 0;
		transition: filter 0.4s;
	}
	.tiles.dim {
		filter: brightness(0.55) saturate(0.6);
	}
	.tile {
		position: relative;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: 6px 10px;
		min-height: 120px;
		padding: 14px;
		border-radius: 16px;
		border: 2px solid color-mix(in srgb, white 10%, transparent);
		background: color-mix(in srgb, white 8%, transparent);
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			border-color 0.2s,
			background 0.2s,
			opacity 0.3s;
	}
	.tile:hover:not(:disabled) {
		border-color: color-mix(in srgb, white 35%, transparent);
	}
	.tile:focus-visible {
		outline: 2px solid var(--palette-amber);
		outline-offset: 2px;
	}
	.tile:disabled {
		cursor: default;
	}
	.text {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.text b {
		font-size: 0.95rem;
	}
	.text small {
		font-size: 0.74rem;
		color: color-mix(in srgb, white 60%, transparent);
	}
	.copy,
	.state {
		grid-column: 1 / -1;
		display: inline-flex;
		align-items: center;
		gap: 5px;
		font-size: 0.74rem;
	}
	.copy {
		justify-self: start;
		padding: 3px 8px;
		border-radius: 999px;
		background: color-mix(in srgb, white 10%, transparent);
		color: color-mix(in srgb, white 82%, transparent);
	}
	.state {
		align-items: flex-start;
		line-height: 1.35;
	}
	.state :global(svg) {
		flex-shrink: 0;
		margin-top: 1px;
	}
	.tile.picked {
		border-color: var(--palette-amber);
		background: color-mix(in srgb, var(--palette-amber) 16%, transparent);
	}
	.mark {
		position: absolute;
		top: -8px;
		right: -8px;
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: var(--palette-amber);
		color: var(--text-onaccent);
	}
	.tile.virus.hit:not(.picked) {
		border-color: color-mix(in srgb, var(--palette-rose) 45%, transparent);
	}
	.tile.deleted.hit {
		border-style: dashed;
	}
	.tile.deleted.hit .thumb {
		opacity: 0.45;
	}
	.tile.gone {
		opacity: 0.32;
		border-style: dashed;
	}
	.tile.safe {
		border-color: color-mix(in srgb, white 25%, transparent);
	}
	.tile.safe .state,
	.tile.back .state {
		color: color-mix(in srgb, var(--good) 45%, white);
	}
	.tile.back {
		border-color: var(--good);
		background: color-mix(in srgb, var(--good) 16%, transparent);
		animation: pop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) var(--d) both;
	}
	.tile.lost {
		border-color: color-mix(in srgb, var(--bad) 70%, transparent);
		border-style: dashed;
		background: color-mix(in srgb, black 25%, transparent);
		animation: shake 0.45s ease-in-out var(--d) both;
	}
	.tile.lost .thumb {
		filter: grayscale(1);
		opacity: 0.5;
	}
	.tile.lost .state {
		color: color-mix(in srgb, var(--bad) 30%, white);
	}
	/* The copy flies home from wherever it was kept. */
	.fly {
		position: absolute;
		top: 10px;
		right: 12px;
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		background: var(--good);
		color: color-mix(in srgb, var(--good) 15%, black);
		animation: fly 0.9s ease-out var(--d) both;
	}
	.water {
		position: absolute;
		inset: auto 0 0 0;
		height: 46%;
		pointer-events: none;
	}
	.water i {
		position: absolute;
		inset: 0 -50% 0 -50%;
		border-radius: 45% 45% 0 0;
		background: color-mix(in srgb, var(--palette-sky) 28%, transparent);
		animation: wave 5s ease-in-out infinite;
	}
	.water i + i {
		top: 18%;
		background: color-mix(in srgb, var(--palette-cyan) 30%, transparent);
		animation-duration: 7s;
		animation-direction: reverse;
	}
	@keyframes pop {
		0% {
			transform: scale(0.7);
			opacity: 0.2;
		}
		100% {
			transform: scale(1);
			opacity: 1;
		}
	}
	@keyframes shake {
		0%,
		100% {
			transform: translateX(0);
		}
		25% {
			transform: translateX(-5px);
		}
		75% {
			transform: translateX(5px);
		}
	}
	@keyframes fly {
		0% {
			transform: translate(40px, -60px) scale(0.4);
			opacity: 0;
		}
		60% {
			opacity: 1;
		}
		100% {
			transform: none;
		}
	}
	@keyframes wave {
		0%,
		100% {
			transform: translateX(-6%);
		}
		50% {
			transform: translateX(6%);
		}
	}
	@keyframes wobble {
		0%,
		100% {
			transform: rotate(0);
		}
		50% {
			transform: rotate(-0.6deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.tile,
		.fly,
		.water i,
		.banner {
			animation: none !important;
		}
	}
	@container player (max-width: 560px) {
		.tiles {
			grid-template-columns: 1fr;
		}
	}
</style>
