// What the tower marks while a case is being worked: each of the case's
// hotspots as something to look at or someone to talk to, and the rest of the
// cast, who still have something to say. The game and the Game studio draw the
// same ones.
import type { Marker } from './Tower3D.svelte';
import type { FloorId } from './data/types.js';
import { FLOOR, SIDE_COLOR } from './data/building.js';
import { CAST, CAST_ORDER } from './data/cast.js';
import { peopleOf, spotsOf } from './floors.js';
import { spotKey, type Game } from './game.svelte.js';

export function caseMarkers(game: Game): Marker[] {
	if (game.phase !== 'explore') return [];
	const m = game.mission;
	const out: Marker[] = [];
	for (const h of m.hotspots) {
		const key = spotKey(h);
		const pos = h.npc ? peopleOf(h.floor)[h.npc] : spotsOf(h.floor)[h.spot];
		if (!pos) continue;
		const blocked = !game.floorOpen(h.floor) || (!!h.clue && !h.npc && !game.readable(h.clue));
		const seen = game.visited.includes(key) && (!h.clue || game.found.includes(h.clue.id) || !game.readable(h.clue));
		out.push({
			id: key,
			floor: h.floor,
			x: pos.x,
			y: h.npc ? 2.45 : (pos as { y: number }).y,
			z: pos.z,
			label: h.label,
			kind: h.npc ? 'npc' : 'object',
			state: blocked ? 'locked' : seen ? 'seen' : h.npc ? 'talk' : 'new',
			color: h.npc ? CAST[h.npc].color : SIDE_COLOR[FLOOR[h.floor].side]
		});
	}
	// Everyone else still has something to say.
	for (const id of CAST_ORDER) {
		if (m.hotspots.some((h) => h.npc === id)) continue;
		const p = CAST[id];
		const pos = peopleOf(p.floor)[id];
		if (!pos) continue;
		out.push({ id: `idle:${id}`, floor: p.floor, x: pos.x, y: 2.45, z: pos.z, label: p.name.split(' ')[0], kind: 'npc', state: 'seen', color: p.color });
	}
	return out;
}

/** Every clickable spot and person on one floor, as if each were new: the
 *  game's `?spots=` check and the Game studio's map draw these. */
export function floorMarkers(floor: FloorId): Marker[] {
	const f = FLOOR[floor];
	return [
		...f.spots.map((sp) => ({ id: sp.key, floor, ...spotsOf(floor)[sp.key], label: sp.label, kind: 'object' as const, state: 'new' as const })),
		...f.cast.map((id) => ({ id: `npc:${id}`, floor, ...peopleOf(floor)[id]!, y: 2.45, label: CAST[id].name, kind: 'npc' as const, state: 'talk' as const, color: CAST[id].color }))
	];
}
