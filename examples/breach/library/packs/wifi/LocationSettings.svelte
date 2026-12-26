<script lang="ts">
	// One app's page in the phone's Location settings, set right on the phone:
	// who sees a friend-finder's pin, or an app's access, precision and, for the
	// camera, whether photos keep where they were taken. Which of those a page
	// shows is the app's content (wifi.yaml).
	import { Icon } from 'showcase';
	import Settings from '../../../minigames/surfaces/phone/Settings.svelte';
	import Group from '../../../minigames/surfaces/phone/Group.svelte';
	import Row from '../../../minigames/surfaces/phone/Row.svelte';
	import Switch from '../../../minigames/surfaces/phone/Switch.svelte';
	import { WIFI, type LocationApp } from './wifi.gen.js';
	import type { Values } from '../../../minigames/rounds.gen.js';

	let { app, values = $bindable(), answered }: { app: LocationApp; values: Values; answered: boolean } = $props();

	const control = (id: string) => WIFI.settings.find((s) => s.id === id)!;
	const shows = (id: string) => app.settings.includes(id);
	const flip = (id: string) => (values[id] = values[id] === 'on' ? 'off' : 'on');
</script>

{#snippet check(on: boolean)}
	{#if on}<Icon name="check" size={16} strokeWidth={2.6} />{/if}
{/snippet}

{#snippet radios(id: string, foot: string)}
	{@const c = control(id)}
	<Group label={c.label} {foot} role="radiogroup">
		{#each c.options as o (o.id)}
			<Row
				label={o.label ?? o.id}
				sub={o.detail}
				role="radio"
				checked={values[id] === o.id}
				disabled={answered}
				onclick={() => (values[id] = o.id)}
			>
				{#snippet end()}{@render check(values[id] === o.id)}{/snippet}
			</Row>
		{/each}
	</Group>
{/snippet}

{#snippet toggle(id: string, label?: string)}
	{@const c = control(id)}
	<Group {label} foot={c.help}>
		<Row label={c.label ?? id} role="switch" checked={values[id] === 'on'} disabled={answered} onclick={() => flip(id)}>
			{#snippet end()}<Switch on={values[id] === 'on'} />{/snippet}
		</Row>
	</Group>
{/snippet}

<Settings back="Location">
	<div class="title">
		<span class="icon" style:--c={app.color}>{app.letter}</span>
		<b>{app.name}</b>
	</div>
	{#if shows('share')}{@render radios('share', app.purpose)}{/if}
	{#if shows('access')}{@render radios('access', `“${app.purpose}”`)}{/if}
	{#if shows('precise')}{@render toggle('precise')}{/if}
	{#if shows('tag')}{@render toggle('tag', `In ${app.name}`)}{/if}
</Settings>

<style>
	.title {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		margin: 8px 0 4px;
		font-size: 1.1rem;
	}
	.icon {
		display: grid;
		place-items: center;
		width: 60px;
		height: 60px;
		border-radius: 14px;
		background: linear-gradient(145deg, var(--c), color-mix(in srgb, var(--c) 55%, black));
		color: white;
		font-size: 1.6rem;
		font-weight: 800;
	}
</style>
