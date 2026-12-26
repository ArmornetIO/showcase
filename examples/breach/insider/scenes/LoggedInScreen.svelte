<script lang="ts">
	// A computer left logged in: someone's name in the corner and their inbox
	// open. Secure brings up the lock screen; use sends a second cursor in to
	// start typing in their session.
	import Monitor from './Monitor.svelte';
	import { lerp, sceneClock, seg } from './clock.svelte.js';

	interface Props {
		/** Whose session it is, as the corner of the screen shows it. */
		name?: string;
		act?: 'none' | 'secure' | 'use';
		/** A hold's progress, 0–1; leave it out and the scene plays on a loop. */
		progress?: number;
	}
	let { name = 'Dana W.', act = 'none', progress }: Props = $props();
	const clock = sceneClock(() => progress);
	const t = $derived(act === 'none' ? 0 : clock.t);
	const pulse = $derived(clock.still ? 1 : 0.55 + 0.45 * Math.sin(clock.phase * Math.PI * 4));

	const W = 154;
	const H = 90;
	const ROWS = [
		{ from: 38, subject: 76 },
		{ from: 30, subject: 64 },
		{ from: 44, subject: 70 },
		{ from: 34, subject: 58 }
	];
	const lock = $derived({ dim: seg(t, 0.1, 0.45), drop: seg(t, 0.3, 0.65), text: seg(t, 0.55, 0.8) });
	const intruder = $derived.by(() => {
		const go = seg(t, 0, 0.35);
		return { x: lerp(W + 30, 120, go), y: lerp(H + 20, 34, go), win: seg(t, 0.3, 0.45) };
	});
	const typed = $derived([seg(t, 0.45, 0.63), seg(t, 0.63, 0.81), seg(t, 0.81, 0.97)]);
	/** The line being typed now, for the caret. */
	const line = $derived(typed.findIndex((k) => k < 1));
</script>

<svg class="scene" viewBox="0 0 200 140" role="img" aria-label="A computer left logged in as {name}{act === 'secure' ? ', now locked' : act === 'use' ? ', with someone else typing in their session' : ''}">
	<rect class="desk" x="0" y="122" width="200" height="18" />
	<Monitor x={18} y={6} w={164} h={100}>
		<rect class="bar" width={W} height="18" />
		<circle class="app" cx="9" cy="9" r="4" />
		<text class="who" x={W - 6} y="14.5">{name}</text>
		<rect class="side" x="0" y="18" width="28" height={H - 18} />
		{#each [0, 1, 2] as i (i)}<rect class="folder" x="5" y={26 + i * 10} width="18" height="4" rx="2" />{/each}
		{#each ROWS as r, i (i)}
			<g transform="translate(32 {22 + i * 17})">
				<rect class="row" width={W - 36} height="15" rx="2" />
				{#if i < 2}<circle class="unread" cx="6" cy="7.5" r="2.5" style:opacity={i === 0 ? pulse : 1} />{/if}
				<rect class="from" class:bold={i < 2} x="12" y="3" width={r.from} height="4" rx="2" />
				<rect class="subject" x="12" y="9" width={r.subject} height="3" rx="1.5" />
			</g>
		{/each}

		{#if act === 'secure'}
			<rect class="lockbg" width={W} height={H} style:opacity={lock.dim} />
			<g transform="translate({W / 2} {lerp(18, 30, lock.drop)})" style:opacity={lock.drop}>
				<path class="shackle" d="M-7,0 v-5 a7,7 0 0 1 14,0 v5" />
				<rect class="padlock" x="-10" y="0" width="20" height="16" rx="3" />
			</g>
			<g style:opacity={lock.text}>
				<text class="locked name" x={W / 2} y="66">{name}</text>
				<text class="locked" x={W / 2} y="84">Locked</text>
			</g>
		{/if}

		{#if act === 'use'}
			<g style:opacity={intruder.win} transform="translate(40 {lerp(30, 22, intruder.win)})">
				<rect class="compose" width="104" height="60" rx="3" />
				<rect class="compose-bar" width="104" height="11" rx="3" />
				{#each typed as k, i (i)}
					{#if k > 0}<rect class="typed" x="8" y={20 + i * 12} width={k * (i === 2 ? 50 : 86)} height="5" rx="1.5" />{/if}
				{/each}
				{#if line >= 0 && typed[line] > 0}
					<rect class="caret" x={9 + typed[line] * (line === 2 ? 50 : 86)} y={18 + line * 12} width="1.6" height="9" />
				{/if}
			</g>
			<path class="cursor" transform="translate({intruder.x} {intruder.y}) scale(1.4)" d="M0,0 L0,14 L4,10 L7,17 L9,16 L6,9 L11,9 Z" />
		{/if}
	</Monitor>
</svg>

<style>
	.scene {
		display: block;
		width: 100%;
		height: auto;
	}
	.desk {
		fill: #2b2620;
	}
	.bar {
		fill: #1d2a38;
	}
	.app {
		fill: var(--accent);
	}
	.who {
		font-family: var(--sans-brand, sans-serif);
		font-size: 16px;
		font-weight: 700;
		text-anchor: end;
		fill: #e9ece6;
	}
	.side {
		fill: #16212c;
	}
	.folder {
		fill: #2c3a48;
	}
	.row {
		fill: #1a2531;
	}
	.unread {
		fill: var(--accent);
	}
	.from {
		fill: #6b7d8f;
	}
	.from.bold {
		fill: #c8d3dc;
	}
	.subject {
		fill: #3c4b5a;
	}
	.lockbg {
		fill: #070b12;
	}
	.shackle {
		fill: none;
		stroke: #c8d3dc;
		stroke-width: 3;
	}
	.padlock {
		fill: var(--palette-green);
	}
	.locked {
		font-family: var(--sans-brand, sans-serif);
		font-size: 16px;
		text-anchor: middle;
		fill: #9fb0bf;
	}
	.locked.name {
		font-weight: 700;
		fill: #e9ece6;
	}
	.compose {
		fill: #e9ece6;
	}
	.compose-bar {
		fill: #c3cad2;
	}
	.typed {
		fill: #3a4048;
	}
	.caret {
		fill: var(--palette-red);
	}
	.cursor {
		fill: var(--palette-red);
		stroke: #0b0d10;
		stroke-width: 1;
		stroke-linejoin: round;
	}
</style>
