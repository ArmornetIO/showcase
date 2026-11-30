<script lang="ts">
	// Rotate signing keys: five cards, four real steps and one that should
	// never be done. Each tap is checked as it lands, so a step out of order
	// stops the swap and says what it would have broken.
	import TaskFrame from './TaskFrame.svelte';
	import { TASK_INFO } from './info.js';
	import type { TaskGameProps, TaskResult } from './types.js';

	let { onfinish, frozen = false, seed = 0 }: TaskGameProps = $props();
	const info = TASK_INFO['rotate_keys'];

	type Step = 'make' | 'trust' | 'use' | 'retire' | 'never';
	interface Card {
		key: Step;
		text: string;
		note: string;
	}
	const ORDER: Step[] = ['make', 'trust', 'use', 'retire'];
	const REAL: Card[] = [
		{ key: 'make', text: 'Make a new signing key', note: 'It stays locked in the key vault' },
		{ key: 'trust', text: 'Tell devices to trust the new key', note: 'Shares only its public half, which is safe to share' },
		{ key: 'use', text: 'Start signing updates with the new key', note: 'New updates carry the new signature' },
		{ key: 'retire', text: 'Retire the old key', note: 'Devices stop trusting anything it signs' }
	];
	const NEVER = [
		{ text: 'Email the new key to the team', note: 'So everyone has a copy', why: 'Anyone who can read that email could now sign software as the company.' },
		{ text: 'Save the new key on the shared drive', note: 'So it’s easy to find', why: 'Everyone with access to the shared drive could now sign software as the company.' },
		{ text: 'Paste the new key in the team chat', note: 'So the night shift can sign too', why: 'Everyone in that chat, and anyone who gets into it later, could now sign software as the company.' }
	];

	function rng(n: number) {
		let a = (n * 2654435761 + 0x9e3779b9) >>> 0;
		return () => {
			a = (a + 0x6d2b79f5) | 0;
			let t = Math.imul(a ^ (a >>> 15), 1 | a);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}

	function deal(n: number) {
		const r = rng(n * 17 + 11);
		const never = NEVER[n % NEVER.length];
		const cards: Card[] = [...REAL, { key: 'never', text: never.text, note: never.note }];
		for (let i = cards.length - 1; i > 0; i--) {
			const j = Math.floor(r() * (i + 1));
			[cards[i], cards[j]] = [cards[j], cards[i]];
		}
		return { cards, never };
	}

	let round = $state(0);
	let result = $state<TaskResult | null>(null);
	let done = $state<Step[]>([]);
	let wrong = $state(-1);
	const d = $derived(deal(seed + round));

	function finish(r: TaskResult) {
		if (result) return;
		result = r;
		onfinish?.(r);
	}
	function again() {
		result = null;
		done = [];
		wrong = -1;
		round++;
	}

	/** Why tapping this step now is wrong, given the steps already done. */
	function whyWrong(k: Step): string {
		const has = (s: Step) => done.includes(s);
		if (k === 'never') return d.never.why;
		if (!has('make')) {
			if (k === 'trust') return 'There was no new key to trust yet: it has to be made first.';
			if (k === 'use') return 'There was no new key to sign with yet: it has to be made first.';
			return 'The old key was the only key there was, so retiring it would stop every update from being trusted.';
		}
		if (k === 'use') return "Devices didn't trust the new key yet, so every update signed with it would have been rejected.";
		if (k === 'retire' && !has('trust')) return 'Devices only trusted the old key, so retiring it would stop every update from being trusted.';
		if (k === 'retire') return 'Updates were still being signed with the old key, so retiring it would have made them all untrusted.';
		return 'That step was already done.';
	}

	function tap(i: number) {
		if (result) return;
		const c = d.cards[i];
		if (done.includes(c.key)) return;
		if (c.key === ORDER[done.length]) {
			done = [...done, c.key];
			if (done.length === ORDER.length) finish({ ok: true, line: 'The new key was made, trusted and in use before the old one was retired, so updates kept working the whole time.' });
			return;
		}
		wrong = i;
		finish({ ok: false, line: whyWrong(c.key) });
	}

	function onkey(e: KeyboardEvent) {
		// A focused button handles its own Enter and Space; every other key is the game's.
		if (e.target !== e.currentTarget && (e.key === 'Enter' || e.key === ' ')) return;
		const n = Number(e.key);
		if (n >= 1 && n <= 5) {
			tap(n - 1);
			e.preventDefault();
		}
	}
</script>

{#key round}
	<TaskFrame
		{info}
		seconds={35}
		keys="1–5 tap a step"
		{frozen}
		{result}
		onexpire={() => finish({ ok: false, line: 'Out of time: updates are still signed with the old key, which was due to be retired.' })}
		onagain={again}
	>
		<!-- The game keeps its own keys, so the board takes focus rather than each piece. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div class="game" role="application" aria-label="Key swap steps" tabindex="0" onkeydown={onkey}>
			<p class="context">It’s time for the yearly key swap. Replace the old signing key without breaking anyone’s updates.</p>
			<div class="cards">
				{#each d.cards as c, i (c.key)}
					{@const at = done.indexOf(c.key)}
					<button type="button" tabindex="-1" class="card" class:placed={at >= 0} class:wrong={wrong === i} onclick={() => tap(i)}>
						<span class="badge">{at >= 0 ? at + 1 : ''}</span>
						<span class="text"><b>{c.text}</b><span>{c.note}</span></span>
						<span class="key">{i + 1}</span>
					</button>
				{/each}
			</div>
		</div>
	</TaskFrame>
{/key}

<style>
	.game {
		display: grid;
		gap: 10px;
		outline: none;
	}
	.context {
		margin: 0;
		font-size: 0.86rem;
		color: var(--fg-muted);
	}
	.cards {
		display: grid;
		gap: 6px;
	}
	.card {
		display: grid;
		grid-template-columns: 30px minmax(0, 1fr) auto;
		align-items: center;
		gap: 12px;
		min-height: 48px;
		padding: 6px 12px 6px 8px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-sm);
		background: var(--bg-elev);
		color: var(--fg);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.card:hover {
		border-color: var(--accent);
	}
	.card.placed {
		border-color: color-mix(in srgb, var(--palette-green) 60%, transparent);
		background: color-mix(in srgb, var(--palette-green) 8%, var(--bg-elev));
		cursor: default;
	}
	.card.wrong {
		border-color: var(--palette-red);
		background: color-mix(in srgb, var(--palette-red) 12%, var(--bg-elev));
	}
	.badge {
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border: 1px dashed var(--border-strong);
		border-radius: 50%;
		font-family: var(--mono);
		font-size: 0.8rem;
		font-weight: 700;
	}
	.placed .badge {
		border: 0;
		background: var(--palette-green);
		color: #06120a;
	}
	.text {
		display: grid;
		gap: 1px;
	}
	.text b {
		font-size: 0.92rem;
	}
	.text span {
		font-size: 0.76rem;
		color: var(--fg-muted);
	}
	.key {
		font-family: var(--mono);
		font-size: 0.68rem;
		color: var(--fg-muted);
	}
</style>
