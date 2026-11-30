<script lang="ts">
	import { Icon } from 'showcase';
	import { BADGES, badgeRank, TOOLS } from './data/building.js';
	import { CARD } from './data/guide.js';
	import { MISSIONS } from './data/missions/index.js';
	import type { Unlock } from './data/types.js';

	let { u, big = false }: { u: Unlock; big?: boolean } = $props();

	const bonus = (id: string) => MISSIONS.find((m) => m.bonusCard?.id === id)?.bonusCard;
	const info = $derived.by(() => {
		if (u.kind === 'badge') {
			const b = BADGES[badgeRank(u.badge)];
			return { icon: 'shield-check', kind: 'Badge', name: `${b.name} badge`, sub: `Opens ${b.opens}`, color: b.color };
		}
		if (u.kind === 'tool') {
			const t = TOOLS[u.tool];
			return { icon: t.icon, kind: 'Toolkit', name: t.name, sub: t.does, color: '#22d3ee' };
		}
		if (u.kind === 'floor') return { icon: 'lock-open', kind: 'Access', name: u.label, sub: `Floor ${u.floors.join(', ')}`, color: '#a78bfa' };
		const c = CARD[u.card] ?? bonus(u.card);
		return { icon: 'clipboard-check', kind: CARD[u.card] ? 'Field Guide' : 'Bonus card', name: c?.title ?? u.card, sub: '', color: '#f5c451' };
	});
</script>

<span class="unlock" class:big style:--c={info.color}>
	<span class="ic"><Icon name={info.icon as 'lock'} size={big ? 18 : 13} /></span>
	<span class="tx">
		<small>{info.kind}</small>
		<b>{info.name}</b>
		{#if big && info.sub}<em>{info.sub}</em>{/if}
	</span>
</span>

<style>
	.unlock {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 5px 10px 5px 5px;
		border-radius: 999px;
		border: 1px solid color-mix(in srgb, var(--c) 45%, transparent);
		background: color-mix(in srgb, var(--c) 8%, transparent);
	}
	.ic {
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--c) 22%, transparent);
		color: var(--c);
	}
	.tx {
		display: grid;
		line-height: 1.15;
	}
	small {
		font: 600 0.56rem/1.2 var(--mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--c) 80%, #fff);
	}
	b {
		font-size: 0.78rem;
		color: #fff;
	}
	em {
		font-style: normal;
		font-size: 0.74rem;
		color: #8da0ab;
	}
	.big {
		padding: 10px 16px 10px 10px;
		border-radius: 14px;
		gap: 12px;
	}
	.big .ic {
		width: 38px;
		height: 38px;
		border-radius: 10px;
	}
	.big b {
		font-size: 0.95rem;
	}
</style>
