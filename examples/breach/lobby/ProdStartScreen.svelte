<script lang="ts">
	// Path to Prod's start screen: the shared frame, with the career game's own
	// words, its five boards as the path, and its board drawn from above.
	import StartShell, { type StartLearn, type StartStep, type StartTitle } from './start/StartShell.svelte';
	import { BOARDS, BOARD_ORDER, EDGES, KIND, SPACES, spaceById, START_BUDGET, TRUST_RULE } from '../path-to-prod/game.js';
	import { PROD_SIZES } from '../internal/rules.js';

	interface Props {
		account: boolean | null;
		leaving?: boolean;
		globe?: boolean;
		onplay: () => void;
		titles?: readonly StartTitle[];
	}
	let { account, leaving = false, globe = true, onplay, titles }: Props = $props();

	const LINES = ['From first commit', 'to production.'] as const;
	const fewest = PROD_SIZES[0].id[0];
	const most = PROD_SIZES[PROD_SIZES.length - 1].id[0];

	const STEPS: StartStep[] = [
		{ icon: 'die', title: 'Spin and move', text: 'Walk the tiles; at a crossroads, pick your route.' },
		{ icon: 'layers', title: 'Play the tile', text: 'A challenge, a vendor, a threat or a career moment.' },
		{ icon: 'arrow-up', title: 'Build a career', text: 'Get promoted, adopt controls, and reach The Exit.' }
	];

	const LEARN: StartLearn = {
		title: 'How Path to Prod plays',
		lede: `A career in software, from your first commit to production, across five boards of the supply chain. Everyone starts with ${START_BUDGET} Chips; the highest score at The Exit wins.`,
		wins: [{ label: 'The winner', tone: 'var(--accent, #F5C451)', text: 'has the best score at The Exit: Chips, Trust and Experience, less Tech Debt.' }],
		sections: [
			{
				title: 'A turn',
				steps: [
					'Spin, and walk exactly that many tiles. Release Days pay as you pass them.',
					'At a crossroads, choose your route: each has different tiles ahead.',
					'Play the tile you land on: a challenge, a vendor to sign or pass, a threat, a career moment.',
					'Then adopt a control, pay down Tech Debt, or end your turn.'
				]
			},
			{ title: 'Challenges', text: `Answer a question or play a short simulation. ${TRUST_RULE}` },
			{ title: 'Threats', text: 'Each threat checks every player’s controls and vendors. A control that stops it pays for itself in Trust.' }
		]
	};

	// The board from above: every tile, every link, in the spiral it is laid out in.
	const xs = SPACES.map((s) => s.x),
		zs = SPACES.map((s) => s.z);
	const pad = 4;
	const box = { x: Math.min(...xs) - pad, z: Math.min(...zs) - pad, w: Math.max(...xs) - Math.min(...xs) + 2 * pad, h: Math.max(...zs) - Math.min(...zs) + 2 * pad };
</script>

<StartShell
	name="Path to Prod"
	{titles}
	lines={LINES}
	live={globe}
	{account}
	{leaving}
	{onplay}
	howTitle="How a turn plays"
	steps={STEPS}
	versus={[
		{ label: 'You', tone: 'var(--red)' },
		{ label: 'Friends or bots', tone: 'var(--blue)' }
	]}
	facts={[`${fewest}–${most} players`, 'Turn based', 'Play with friends or bots']}
	path={{ title: 'The five boards', steps: BOARD_ORDER.map((b) => ({ id: b, name: BOARDS[b].name })), lit: new Set(), tone: 'var(--red)' }}
	learn={LEARN}
	headline="top"
>
	{#snippet tagline()}An immersive <b>security awareness training</b> experience.{/snippet}

	{#snippet hero()}
		<svg class="map" viewBox="{box.x} {box.z} {box.w} {box.h}" role="img" aria-label="The Path to Prod board, from above">
			{#each EDGES as [a, b] (a + b)}
				{@const p = spaceById(a)}
				{@const q = spaceById(b)}
				<line x1={p.x} y1={p.z} x2={q.x} y2={q.z} />
			{/each}
			{#each SPACES as s (s.id)}
				<circle cx={s.x} cy={s.z} r={s.kind === 'start' || s.kind === 'exit' ? 1.4 : 0.8} fill={KIND[s.kind].color} />
			{/each}
		</svg>
	{/snippet}
</StartShell>

<style>
	.map {
		width: 100%;
		height: 100%;
		max-height: 70vh;
	}
	.map line {
		stroke: rgba(255, 255, 255, 0.18);
		stroke-width: 0.35;
	}
</style>
