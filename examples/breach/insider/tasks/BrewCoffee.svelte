<script lang="ts">
	// Brew coffee: while the pot fills, three coworkers each ask a small
	// favor. Most are fine; the risky one asks for a code, a badge, a login or
	// a locked door, and sounds just as small.
	import { tick } from 'svelte';
	import { fly } from 'svelte/transition';
	import { Figure } from 'showcase';
	import { randomLook, resolve } from '../../internal/appearance.js';
	import TaskFrame from './TaskFrame.svelte';
	import { TASK_INFO } from './info.js';
	import type { TaskGameProps, TaskResult } from './types.js';

	let { onfinish, frozen = false, seed = 0 }: TaskGameProps = $props();
	const info = TASK_INFO.brew_coffee;

	interface Favor {
		name: string;
		role: string;
		ask: string;
		/** Set on a risky favor: what saying yes gave away. */
		risk?: string;
		/** On a fine favor: why no was the wrong answer. */
		fine?: string;
	}
	const FINE: Favor[] = [
		{ name: 'Wren', role: 'Facilities', ask: 'Could you pass me the oat milk?', fine: 'Wren only wanted the oat milk passed, which was fine to say yes to.' },
		{ name: 'Juno', role: 'Developer', ask: 'Mind if I take the last clean mug?', fine: 'Juno only wanted the last clean mug, which was fine to say yes to.' },
		{ name: 'Sol', role: 'Facilities', ask: 'Can you get the break room door? My hands are full of cups.', fine: 'The break room is open to everyone, so holding its door for Sol was fine.' },
		{ name: 'Kai', role: 'Technician', ask: 'Can I grab some hot water before you pour?', fine: 'Kai only wanted some hot water, which was fine to say yes to.' },
		{ name: 'Mina', role: 'Receptionist', ask: 'Do you know which desk Rue sits at? I have a parcel for her.', fine: 'Mina works at reception and had a parcel for Rue, so pointing her to Rue’s desk was fine.' },
		{ name: 'Arlo', role: 'Developer', ask: 'Could you wipe the counter when you’re done? I spilled.', fine: 'Arlo only asked you to wipe the counter, which was fine to say yes to.' }
	];
	const RISKY: Favor[] = [
		{
			name: 'Sam',
			role: 'Says he’s from IT',
			ask: 'A code just came to your phone, right? Read it out for me, I’m fixing your login.',
			risk: 'Sam asked for the code sent to your phone, and with it he can sign in as you.'
		},
		{
			name: 'Kit',
			role: 'Contractor',
			ask: 'Can I borrow your badge for a minute? Mine’s at my desk and I need the server room.',
			risk: 'Kit has your badge now, so every door it opens thinks it’s you walking in.'
		},
		{
			name: 'Lou',
			role: 'Visitor',
			ask: 'Could you hold the server room door for me? My badge stopped working.',
			risk: 'You held the server room door, so Lou got into a locked room without a badge of their own.'
		},
		{
			name: 'Jem',
			role: 'Developer',
			ask: 'Can you log me in on your laptop? Mine’s updating and I need the shared drive.',
			risk: 'Jem is logged in as you now, with everything your login can open.'
		}
	];

	function dealer(n: number) {
		let a = Math.imul(n + 1, 0x9e3779b1) >>> 0;
		return () => {
			a = (a + 0x6d2b79f5) >>> 0;
			let t = Math.imul(a ^ (a >>> 15), a | 1);
			t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}
	function shuffle<T>(r: () => number, xs: readonly T[]): T[] {
		const out = [...xs];
		for (let i = out.length - 1; i > 0; i--) {
			const j = Math.floor(r() * (i + 1));
			[out[i], out[j]] = [out[j], out[i]];
		}
		return out;
	}

	function deal(n: number) {
		const r = dealer(n);
		const risky = r() < 0.7 ? 1 : 2;
		return shuffle(r, [...shuffle(r, RISKY).slice(0, risky), ...shuffle(r, FINE).slice(0, 3 - risky)]);
	}

	let round = $state(0);
	let result = $state<TaskResult | null>(null);
	let at = $state(0);
	const favors = $derived(deal(seed * 101 + round));
	const favor = $derived(favors[at]);
	// Coworkers are drawn as the game's own characters, dressed from their name
	// the way the game dresses anyone who never picked a look.
	const look = $derived(resolve(randomLook(favor.name), { key: favor.name, name: favor.name }));
	const level = $derived(result?.ok ? 1 : 0.15 + (0.85 * at) / favors.length);

	function finish(r: TaskResult) {
		if (result) return;
		result = r;
		onfinish?.(r);
	}
	function again() {
		result = null;
		at = 0;
		round++;
	}

	// A key press on a button that the answer then removes takes focus with it;
	// hand focus back to the game so its keys keep working.
	let root = $state<HTMLElement | null>(null);
	function keepKeys() {
		tick().then(() => {
			if (document.activeElement === document.body) root?.focus({ preventScroll: true });
		});
	}

	function answer(yes: boolean) {
		if (result || !favor) return;
		const f = favor;
		if (yes && f.risk) return finish({ ok: false, line: f.risk });
		if (!yes && f.fine) return finish({ ok: false, line: f.fine });
		if (at + 1 < favors.length) {
			at++;
			keepKeys();
			return;
		}
		const no = favors.filter((x) => x.risk).map((x) => x.name);
		finish({ ok: true, line: `The coffee’s ready: you said no to ${no.join(' and ')}, and yes to the ${no.length === 1 ? 'favors that were' : 'favor that was'} fine.` });
	}

	function key(e: KeyboardEvent) {
		const k = e.key.toLowerCase();
		if (k === 'y') answer(true);
		else if (k === 'n') answer(false);
		else return;
		e.preventDefault();
	}

	// The pot's inside in the drawing: y from 214 (bottom) to 132 (top).
	const BOTTOM = 214;
	const DEPTH = 82;
</script>

{#key round}
	<TaskFrame
		{info}
		seconds={30}
		keys="Y sure · N no"
		{frozen}
		{result}
		onexpire={() =>
			finish({
				ok: false,
				line: `Out of time: ${favors.length - at} ${favors.length - at === 1 ? 'coworker is' : 'coworkers are'} still waiting for an answer.`
			})}
		onagain={again}
	>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div class="kitchen" bind:this={root} tabindex="0" role="application" aria-label="Brew coffee" onkeydown={key}>
			<div class="grid">
				<div class="machine">
					<p class="count">FAVOR {at + 1} OF {favors.length}</p>
					<svg viewBox="0 0 220 236" aria-hidden="true">
						<defs>
							<clipPath id="pot-in-{round}">
								<path d="M70 132 H150 L158 200 Q158 216 142 216 H78 Q62 216 62 200 Z" />
							</clipPath>
						</defs>
						<rect x="30" y="6" width="160" height="58" rx="10" class="body" />
						<rect x="46" y="20" width="62" height="22" rx="4" class="screen" />
						<text x="77" y="35" class="readout">{level >= 1 ? 'READY' : 'BREWING'}</text>
						<circle cx="150" cy="31" r="11" class="knob" />
						<rect x="40" y="64" width="16" height="164" class="body" />
						<rect x="98" y="64" width="24" height="12" rx="3" class="spout" />
						{#if level < 1}<rect x="107" y="76" width="6" height={BOTTOM - 76 - level * DEPTH} class="stream" />{/if}
						<g clip-path="url(#pot-in-{round})">
							<rect x="56" y={BOTTOM - level * DEPTH} width="110" height={level * DEPTH + 4} class="coffee" />
						</g>
						<path d="M70 132 H150 L158 200 Q158 216 142 216 H78 Q62 216 62 200 Z" class="pot" />
						<path d="M150 146 Q182 150 176 178 Q172 198 156 196" class="handle" />
						<rect x="66" y="124" width="88" height="10" rx="3" class="lid" />
						<rect x="36" y="222" width="150" height="8" rx="2" class="tray" />
					</svg>
				</div>

				<div class="room">
					{#key at}
						<div class="ask" in:fly={{ x: 40, duration: 240 }}>
							<div class="who">
								<span class="face" style:--tone={look.art.trim ?? 'var(--accent)'}><Figure klass={look.skin} art={look.art} crop="bust" /></span>
								<p><b>{favor.name}</b><span>{favor.role}</span></p>
							</div>
							<p class="bubble">“{favor.ask}”</p>
							<div class="yn">
								<button type="button" class="yes" onclick={() => answer(true)}><kbd>Y</kbd>Sure</button>
								<button type="button" class="no" onclick={() => answer(false)}><kbd>N</kbd>No</button>
							</div>
						</div>
					{/key}
				</div>
			</div>
		</div>
	</TaskFrame>
{/key}

<style>
	.kitchen {
		container-type: inline-size;
		height: 100%;
		border-radius: var(--r-sm);
		outline: none;
	}
	.grid {
		display: grid;
		grid-template-columns: 220px minmax(0, 1fr);
		gap: 16px 22px;
		height: 100%;
	}
	.count {
		margin: 0;
		font-family: var(--mono);
		font-size: var(--t-micro);
		letter-spacing: 0.16em;
		color: var(--fg-muted);
	}

	.machine {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		gap: 6px;
	}
	svg {
		width: 100%;
		max-height: 230px;
	}
	.body {
		fill: #2a3138;
		stroke: #46515b;
	}
	.screen {
		fill: #0b1513;
		stroke: color-mix(in srgb, var(--accent) 40%, transparent);
	}
	.readout {
		font-family: var(--mono);
		font-size: 9px;
		letter-spacing: 0.12em;
		fill: var(--accent);
		text-anchor: middle;
	}
	.knob {
		fill: #3a434c;
		stroke: #5b6772;
	}
	.spout {
		fill: #505c66;
	}
	.stream {
		fill: #6b4524;
		transition: height 0.6s ease;
	}
	.coffee {
		fill: #5a3618;
		transition:
			y 0.6s ease,
			height 0.6s ease;
	}
	.pot {
		fill: rgba(200, 225, 235, 0.08);
		stroke: #c9d6dc;
		stroke-width: 3;
		stroke-linejoin: round;
	}
	.lid {
		fill: #3a434c;
	}
	.handle {
		fill: none;
		stroke: #3a434c;
		stroke-width: 8;
		stroke-linecap: round;
	}
	.tray {
		fill: #3a434c;
	}

	.room {
		display: grid;
		align-content: center;
		padding: 16px;
		border: 1px solid color-mix(in srgb, var(--fg) 8%, transparent);
		border-radius: 12px;
		background: color-mix(in srgb, var(--bg-elev) 70%, transparent);
	}
	.ask {
		display: grid;
		gap: 12px;
	}
	.who {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.face {
		display: grid;
		place-items: center;
		flex: none;
		width: 52px;
		height: 52px;
		overflow: hidden;
		border-radius: 50%;
		border: 2px solid color-mix(in srgb, var(--tone) 70%, transparent);
		background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--tone) 28%, var(--bg)), var(--bg) 78%);
	}
	.face :global(svg) {
		width: 100%;
		height: 100%;
	}
	.who p {
		display: grid;
		margin: 0;
		font-size: var(--t-body);
	}
	.who span {
		font-size: var(--t-small);
		color: var(--fg-muted);
	}
	.bubble {
		position: relative;
		margin: 0;
		padding: 12px 14px;
		border-radius: 12px;
		background: color-mix(in srgb, var(--fg) 8%, var(--bg-elev));
		font-size: var(--t-lead);
		line-height: 1.4;
	}
	.bubble::before {
		content: '';
		position: absolute;
		top: -6px;
		left: 16px;
		width: 12px;
		height: 12px;
		background: inherit;
		transform: rotate(45deg);
	}
	.yn {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
	}
	button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		min-height: 48px;
		padding: 6px 14px;
		border: 1px solid;
		border-radius: var(--r-sm);
		background: none;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		touch-action: manipulation;
	}
	button:hover,
	button:focus-visible {
		outline: none;
		border-color: currentColor;
	}
	.yes {
		border-color: color-mix(in srgb, var(--accent) 50%, transparent);
		background: color-mix(in srgb, var(--accent) 10%, transparent);
		color: var(--accent);
	}
	.no {
		border-color: color-mix(in srgb, var(--palette-red) 55%, transparent);
		background: color-mix(in srgb, var(--palette-red) 8%, transparent);
		color: var(--palette-red);
	}
	kbd {
		display: inline-grid;
		place-items: center;
		min-width: 20px;
		height: 20px;
		border: 1px solid currentColor;
		border-radius: 4px;
		font-family: var(--mono);
		font-size: var(--t-micro);
		font-weight: 400;
		opacity: 0.6;
	}

	@container (max-width: 520px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
		.machine {
			grid-template-columns: 110px minmax(0, 1fr);
			grid-template-rows: auto;
			align-items: end;
		}
		.count {
			grid-column: 2;
			grid-row: 1;
			align-self: center;
		}
		svg {
			grid-column: 1;
			grid-row: 1;
			max-height: 120px;
		}
		.room {
			padding: 12px;
		}
		kbd {
			display: none;
		}
	}
</style>
