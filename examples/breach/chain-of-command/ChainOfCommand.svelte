<script lang="ts">
	// ── Chain of Command ─────────────────────────────────────────────────────────
	// A solo mission game in one company's office tower: brief, ride the
	// elevator, find clues, connect them, contain, report back, review. The tower
	// is always drawn; every screen is laid over it.
	import Board from './Board.svelte';
	import Brand from './Brand.svelte';
	import Contain from './Contain.svelte';
	import Debrief from './Debrief.svelte';
	import Dossier from './Dossier.svelte';
	import FieldGuide from './FieldGuide.svelte';
	import Hub from './Hub.svelte';
	import Hud from './Hud.svelte';
	import Inspect from './Inspect.svelte';
	import Review from './Review.svelte';
	import Theme from './Theme.svelte';
	import Title from './Title.svelte';
	import Toast from './Toast.svelte';
	import Tower3D, { type Marker, type WalkTo } from './Tower3D.svelte';
	import { BADGES, badgeRank } from './data/building.js';
	import { playerLook } from './data/cast.js';
	import { MISSIONS } from './data/missions/index.js';
	import type { FloorId } from './data/types.js';
	import { Game } from './game.svelte.js';
	import { caseMarkers } from './markers.js';

	let { onexit }: { onexit: () => void } = $props();

	const game = new Game();
	let guide = $state(false);
	let arrivedAt = $state<FloorId | null>(null);

	const focus = $derived<FloorId | null>(game.phase === 'title' || game.phase === 'hub' ? null : game.floor);
	const riding = $derived(focus !== arrivedAt);

	const markers = $derived<Marker[]>(caseMarkers(game));
	/** A click sends the player walking; what was clicked opens once they're there. */
	let walk = $state<WalkTo | null>(null);
	/** The clue panel opens on the side of the screen the player isn't on. */
	let panelSide = $state<'left' | 'right'>('right');
	function onmarker(id: string) {
		const mk = markers.find((m) => m.id === id);
		if (!mk) return;
		game.open = null;
		panelSide = mk.floor !== 'out' && mk.x > 1.5 ? 'left' : 'right';
		const npc = id.startsWith('idle:') ? id.slice(5) : id.startsWith('npc:') ? id.slice(4) : undefined;
		walk = { id, floor: mk.floor, x: mk.x, z: mk.z, npc };
	}
	function onreach(id: string) {
		walk = null;
		if (id.startsWith('idle:')) game.open = { kind: 'spot', key: id };
		else game.visit(id);
	}
	// A ride or a new screen drops any walk in progress.
	$effect(() => {
		void game.floor;
		void game.phase;
		walk = null;
	});
	const look = $derived(playerLook(BADGES[badgeRank(game.badge)].color));

	const play = () => game.toHub();
	/** The case hovered in mission select; its floors light up on the tower. */
	let hoverCase = $state<number | null>(null);
	const marked = $derived(game.phase === 'hub' ? MISSIONS[(hoverCase ?? game.next) - 1].floors : []);

	function key(e: KeyboardEvent) {
		if (e.key !== 'Escape') return;
		if (guide) guide = false;
		else if (game.open) game.open = null;
		else if (game.phase === 'board') game.phase = 'explore';
	}
</script>

<svelte:window onkeydown={key} />

<Theme page>
	<Tower3D
		{focus}
		{markers}
		{onmarker}
		tags={game.phase === 'title' || game.phase === 'hub'}
		untagged={game.phase === 'title' ? ['out'] : []}
		{marked}
		onfloor={() => game.phase === 'title' && play()}
		shift={game.phase === 'title' || game.phase === 'hub' ? -18 : 0}
		onarrive={(id) => (arrivedAt = id)}
		offset={game.open ? (panelSide === 'left' ? -3.6 : 3.6) : 0}
		player={look}
		{walk}
		{onreach}
		onbackground={() => (game.open = null)}
		label="Halyard Systems' office tower"
	/>

	<Brand covered={guide || ["board", "contain", "decision", "review"].includes(game.phase)} onhome={() => { game.phase = 'title'; game.floor = null; guide = false; }}>
		{#if game.phase === 'title'}
			<button class="all-games" onclick={onexit}>All games</button>
		{/if}
	</Brand>

	{#if game.phase === 'title'}
		<Title {game} onplay={play} onguide={() => (guide = true)} />
	{:else if game.phase === 'hub'}
		<Hub {game} onguide={() => (guide = true)} onhover={(n) => (hoverCase = n)} />
	{:else if game.phase === 'dossier'}
		<Dossier {game} />
	{:else if game.phase === 'explore'}
		<Hud {game} {riding} onguide={() => (guide = true)} />
		<Inspect {game} side={panelSide} />
	{:else if game.phase === 'board'}
		<Board {game} />
	{:else if game.phase === 'contain'}
		<Contain {game} />
	{:else if game.phase === 'debrief'}
		<Debrief {game} />
	{:else if game.phase === 'decision' || game.phase === 'review'}
		<Review {game} onguide={() => (guide = true)} />
	{/if}

	{#if guide}
		<FieldGuide {game} onclose={() => (guide = false)} />
	{/if}

	<Toast toast={game.toast} />

</Theme>

<style>
	.all-games {
		pointer-events: auto;
		padding: 4px 10px;
		border: 1px solid rgba(255, 255, 255, 0.2);
		border-radius: 6px;
		background: rgba(5, 7, 12, 0.7);
		color: inherit;
		font: inherit;
		font-size: 0.75rem;
		cursor: pointer;
	}
</style>
