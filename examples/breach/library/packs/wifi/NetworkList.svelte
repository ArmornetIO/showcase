<script lang="ts">
	// The phone's Wi-Fi page: every network in range, grouped the way a phone
	// groups them, each with an info button that shows its security.
	import { Icon } from 'showcase';
	import WifiBars from '../../../minigames/surfaces/WifiBars.svelte';
	import Settings from '../../../minigames/surfaces/phone/Settings.svelte';
	import Group from '../../../minigames/surfaces/phone/Group.svelte';
	import Row from '../../../minigames/surfaces/phone/Row.svelte';
	import Switch from '../../../minigames/surfaces/phone/Switch.svelte';
	import { WIFI } from './wifi.gen.js';

	const SAFE = WIFI.screens.network.safe?.network ?? [];

	let {
		picked = $bindable(),
		joined,
		answered,
		info,
		oninfo
	}: {
		picked: string | null;
		/** The network the student called, once answered. */
		joined: string | null;
		answered: boolean;
		/** The network whose details are open. */
		info: string | null;
		oninfo: (id: string) => void;
	} = $props();

	const SECTIONS = [
		{ g: 'wifi', label: 'Networks' },
		{ g: 'hotspot', label: 'Personal hotspots' },
		{ g: 'data', label: 'Phone data' }
	] as const;
</script>

<Settings back="Settings" title="Wi-Fi">
	<Group>
		<Row label="Wi-Fi">
			{#snippet end()}<Switch on />{/snippet}
		</Row>
	</Group>
	{#each SECTIONS as sec (sec.g)}
		<Group label={sec.label}>
			{#each WIFI.networks.filter((n) => n.group === sec.g) as n (n.id)}
				{@const mine = answered && joined === n.id}
				<div
					class="net"
					class:picked={picked === n.id}
					class:right={mine && SAFE.includes(n.id)}
					class:wrong={mine && !SAFE.includes(n.id)}
				>
					<button class="pick" disabled={answered} aria-pressed={picked === n.id} onclick={() => (picked = n.id)}>
						<span class="tick">{#if picked === n.id}<Icon name="check" size={15} strokeWidth={2.6} />{/if}</span>
						<span class="ssid">{n.label}{#if n.group === 'data'}<small>5G · turns Wi-Fi off</small>{/if}</span>
						{#if n.group !== 'data'}
							{#if n.locked}<Icon name="lock" size={12} />{/if}
							{#if n.group === 'hotspot'}<small>5G · 82%</small>{/if}
							<WifiBars bars={n.bars} />
						{/if}
					</button>
					<button class="info" aria-label="Details for {n.label}" aria-expanded={info === n.id} onclick={() => oninfo(n.id)}
						>i</button
					>
				</div>
				{#if info === n.id}
					<div class="detail">
						<span><em>Security</em>{n.security}</span>
						<p class:warn={!n.locked}>{n.detail}</p>
					</div>
				{/if}
			{/each}
		</Group>
	{/each}
	<p class="foot">Known networks join automatically. If none are available, you’ll be asked before joining a new one.</p>
</Settings>

<style>
	.net {
		display: flex;
		align-items: center;
		gap: 4px;
		min-height: 44px;
		padding: 0 10px 0 0;
		border-bottom: 1px solid var(--app-line);
	}
	.net:last-child {
		border-bottom: 0;
	}
	.picked {
		background: color-mix(in srgb, var(--app-accent) 16%, transparent);
	}
	.right {
		background: color-mix(in srgb, var(--good) 18%, transparent);
	}
	.wrong {
		background: color-mix(in srgb, var(--bad) 18%, transparent);
	}
	.pick {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
		min-height: 44px;
		padding: 6px 4px 6px 8px;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.pick:disabled {
		cursor: default;
	}
	.tick {
		display: grid;
		place-items: center;
		width: 18px;
		flex-shrink: 0;
		color: var(--app-accent);
	}
	.ssid {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	small {
		font-size: 0.7rem;
		color: var(--app-dim);
	}
	.info {
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		flex-shrink: 0;
		border-radius: 50%;
		border: 1.5px solid var(--app-accent);
		background: none;
		color: var(--app-accent);
		font: italic 700 0.74rem Georgia, serif;
		cursor: pointer;
	}
	.info[aria-expanded='true'] {
		background: var(--app-accent);
		color: var(--app-bg);
	}
	.detail {
		padding: 8px 14px 10px 34px;
		border-bottom: 1px solid var(--app-line);
		background: var(--app-raised);
		font-size: 0.78rem;
	}
	.detail span {
		display: flex;
		justify-content: space-between;
		gap: 8px;
	}
	.detail em {
		font-style: normal;
		color: var(--app-dim);
	}
	.detail p {
		margin: 4px 0 0;
		color: var(--app-dim);
		line-height: 1.4;
	}
	.detail p.warn {
		color: var(--app-warn);
	}
	.foot {
		margin: 6px 14px 0;
		font-size: 0.74rem;
		line-height: 1.4;
		color: var(--app-dim);
	}
</style>
