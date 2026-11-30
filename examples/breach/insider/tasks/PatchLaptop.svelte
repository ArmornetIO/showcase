<script lang="ts">
	// Patch a laptop: three updates waiting, each showing where it came from.
	// Two came from the Company Software app and get installed; the fake
	// one came from a website pop-up, an email, or asks for your password.
	import { tick } from 'svelte';
	import TaskFrame from './TaskFrame.svelte';
	import { TASK_INFO } from './info.js';
	import type { TaskGameProps, TaskResult } from './types.js';

	let { onfinish, frozen = false, seed = 0 }: TaskGameProps = $props();
	const info = TASK_INFO.patch_laptop;

	type Source = 'center' | 'popup' | 'email' | 'chat';
	interface Update {
		name: string;
		source: Source;
		from: string;
		/** A fake that asks for your password says so on the row. */
		asks?: string;
		/** On the fake: what gave it away, for the result line. */
		tell?: string;
	}
	const REAL: Update[] = [
		{ name: 'Security update 24.11', source: 'center', from: 'Company Software app' },
		{ name: 'VPN app 3.2', source: 'center', from: 'Company Software app' },
		{ name: 'Mail 9.4', source: 'center', from: 'Company Software app' },
		{ name: 'Fernway Browser 131', source: 'center', from: 'Company Software app' },
		{ name: 'Printer driver 2.8', source: 'center', from: 'Company Software app' }
	];
	const FAKE: Update[] = [
		{ name: 'Video Player 9.1', source: 'popup', from: 'A pop-up on dailyscoop-news.top', tell: 'came from a pop-up on a website, not the Company Software app' },
		{ name: 'Urgent security fix', source: 'email', from: 'An email from “IT Helpdesk”', tell: 'came in an email, not from the Company Software app' },
		{
			name: 'Security certificate update',
			source: 'chat',
			from: 'A link in a chat message',
			asks: 'Asks for your company password',
			tell: 'asked for your company password, something the Company Software app never does'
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
		const fake = FAKE[Math.floor(r() * FAKE.length)];
		const updates = shuffle(r, REAL).slice(0, 2);
		updates.splice(Math.floor(r() * 3), 0, fake);
		return { updates, fake };
	}

	let round = $state(0);
	let result = $state<TaskResult | null>(null);
	let done = $state<('installed' | 'skipped' | null)[]>([null, null, null]);
	let cursor = $state(0);
	const game = $derived(deal(seed * 101 + round));

	function finish(r: TaskResult) {
		if (result) return;
		result = r;
		onfinish?.(r);
	}
	function again() {
		result = null;
		done = [null, null, null];
		cursor = 0;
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

	function decide(i: number, install: boolean) {
		if (result || done[i]) return;
		const u = game.updates[i];
		if (install && u.tell) return finish({ ok: false, line: `"${u.name}" ${u.tell}, so it was fake.` });
		if (!install && !u.tell) return finish({ ok: false, line: `"${u.name}" came from the Company Software app, so it was real and needed installing.` });
		done[i] = install ? 'installed' : 'skipped';
		keepKeys();
		const next = done.findIndex((d) => !d);
		if (next >= 0) {
			cursor = next;
			return;
		}
		finish({ ok: true, line: `Installed the two updates from the Company Software app, and skipped "${game.fake.name}", which ${game.fake.tell}.` });
	}

	function key(e: KeyboardEvent) {
		const k = e.key.toLowerCase();
		if (k === 'arrowdown') cursor = Math.min(game.updates.length - 1, cursor + 1);
		else if (k === 'arrowup') cursor = Math.max(0, cursor - 1);
		else if (k === 'i') decide(cursor, true);
		else if (k === 's') decide(cursor, false);
		else return;
		e.preventDefault();
	}

	const left = $derived(done.filter((d) => !d).length);
</script>

{#key round}
	<TaskFrame
		{info}
		seconds={30}
		keys="↑↓ pick · I install · S skip"
		{frozen}
		{result}
		onexpire={() => finish({ ok: false, line: `Out of time: ${left} ${left === 1 ? 'update is' : 'updates are'} still waiting.` })}
		onagain={again}
	>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div class="laptop" bind:this={root} tabindex="0" role="application" aria-label="Patch a laptop" onkeydown={key}>
			<div class="screen">
				<div class="window">
					<p class="bar"><span class="lights" aria-hidden="true"><i></i><i></i><i></i></span>Updates waiting</p>
					<ul>
						{#each game.updates as u, i (u.name)}
							<li class:sel={cursor === i && !done[i]}>
								<svg class="icon {u.source}" viewBox="0 0 24 24" aria-hidden="true">
									{#if u.source === 'center'}
										<rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="8" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" />
									{:else if u.source === 'popup'}
										<circle cx="12" cy="12" r="9" /><path d="M3 12 H21 M12 3 C8 7 8 17 12 21 C16 17 16 7 12 3" />
									{:else if u.source === 'email'}
										<rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7 L12 13 L21 7" />
									{:else}
										<path d="M4 5 H20 V16 H10 L5 20 V16 H4 Z" />
									{/if}
								</svg>
								<div class="what">
									<b>{u.name}</b>
									<span class="from">From: {u.from}</span>
									{#if u.asks}<span class="asks">🔒 {u.asks}</span>{/if}
								</div>
								<div class="do">
									{#if done[i] === 'installed'}
										<span class="tag ok">Installed ✓</span>
									{:else if done[i] === 'skipped'}
										<span class="tag">Skipped</span>
									{:else}
										<button type="button" class="install" onclick={() => ((cursor = i), decide(i, true))}>Install</button>
										<button type="button" class="skip" onclick={() => ((cursor = i), decide(i, false))}>Skip</button>
									{/if}
								</div>
							</li>
						{/each}
					</ul>
				</div>
			</div>
			<div class="base" aria-hidden="true"></div>
		</div>
	</TaskFrame>
{/key}

<style>
	.laptop {
		container-type: inline-size;
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		height: 100%;
		border-radius: var(--r-sm);
		outline: none;
	}
	.screen {
		display: grid;
		align-content: center;
		padding: 18px;
		border: 10px solid #1c2127;
		border-radius: 14px 14px 4px 4px;
		background:
			radial-gradient(70% 90% at 80% 10%, rgba(94, 234, 212, 0.18), transparent 60%),
			linear-gradient(160deg, #13304a, #0b1622 60%, #101a26);
	}
	.base {
		height: 12px;
		margin: 0 -14px;
		border-radius: 0 0 12px 12px;
		background: linear-gradient(180deg, #3a434c, #23292f);
	}
	.window {
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 8px;
		background: rgba(10, 14, 20, 0.92);
		box-shadow: 0 12px 30px rgba(0, 0, 0, 0.4);
		overflow: hidden;
	}
	.bar {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0;
		padding: 8px 12px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.08);
		font-size: var(--t-small);
		font-weight: 700;
		color: var(--fg-muted);
	}
	.lights {
		display: flex;
		gap: 5px;
	}
	.lights i {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.18);
	}
	ul {
		margin: 0;
		padding: 4px 0;
		list-style: none;
	}
	li {
		display: grid;
		grid-template-columns: 28px minmax(0, 1fr) auto;
		align-items: center;
		gap: 12px;
		min-height: 60px;
		padding: 6px 12px;
	}
	li + li {
		border-top: 1px solid rgba(255, 255, 255, 0.06);
	}
	li.sel {
		background: color-mix(in srgb, var(--accent) 7%, transparent);
	}
	.icon {
		width: 26px;
		height: 26px;
		fill: none;
		stroke: var(--fg-muted);
		stroke-width: 1.6;
		stroke-linejoin: round;
	}
	.icon.center {
		fill: color-mix(in srgb, var(--accent) 30%, transparent);
		stroke: var(--accent);
	}
	.what {
		display: grid;
		gap: 1px;
		min-width: 0;
	}
	.what b {
		font-size: var(--t-body);
	}
	.from {
		font-size: var(--t-small);
		color: var(--fg-muted);
	}
	.asks {
		font-size: var(--t-small);
		color: var(--fg);
	}
	.do {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 6px;
		min-width: 150px;
	}
	button {
		min-height: 40px;
		padding: 0 14px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-sm);
		background: none;
		color: var(--fg);
		font: inherit;
		font-size: var(--t-small);
		font-weight: 700;
		cursor: pointer;
		touch-action: manipulation;
	}
	.install {
		border-color: color-mix(in srgb, var(--accent) 50%, transparent);
		background: color-mix(in srgb, var(--accent) 10%, transparent);
		color: var(--accent);
	}
	button:hover,
	button:focus-visible {
		outline: none;
		border-color: currentColor;
	}
	.tag {
		font-family: var(--mono);
		font-size: var(--t-micro);
		letter-spacing: 0.08em;
		color: var(--fg-dim);
	}
	.tag.ok {
		color: var(--palette-green);
	}

	@container (max-width: 520px) {
		.screen {
			padding: 8px;
			border-width: 6px;
		}
		li {
			grid-template-columns: 24px minmax(0, 1fr);
			gap: 4px 10px;
			padding: 8px 10px;
		}
		.do {
			grid-column: 1 / -1;
			justify-content: stretch;
			min-width: 0;
		}
		.do button {
			flex: 1;
		}
	}
</style>
