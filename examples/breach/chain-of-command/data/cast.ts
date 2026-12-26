// Halyard's people. Every one is original, and each speaks their floor's
// language: developer terms downstairs, risk terms upstairs. They are drawn as
// BREACH figures, dressed in the wardrobe's own items so the tower reads as the
// same world as the other games.
import { resolve, type Appearance } from '../../internal/appearance.js';
import { DEFAULT_LOADOUT } from '../../internal/wardrobe.js';
import type { FigureLook } from '../../insider/figures.js';
import type { CastId, FloorId } from './types.js';

export interface Person {
	id: CastId;
	name: string;
	role: string;
	floor: FloorId;
	/** What they bring to a case. */
	brings: string;
	/** Their color: the figure's plate and their name in dialogue. */
	color: string;
	build: 'runner' | 'brute' | 'ghost' | 'drone';
	crown: string;
	brow?: string;
	trim: string;
	suit: string;
}

export const CAST: Record<CastId, Person> = {
	morgan: {
		id: 'morgan',
		name: 'Morgan Reyes',
		role: 'Supply Chain Response lead',
		floor: 'G',
		brings: 'Runs every briefing and debrief.',
		color: '#2DD4BF',
		build: 'runner',
		crown: 'hat.none',
		trim: 'trim.teal',
		suit: '#2B3A55'
	},
	jordan: {
		id: 'jordan',
		name: 'Jordan Okafor',
		role: 'Help desk lead',
		floor: '1',
		brings: 'Ticket history, call logs, access resets.',
		color: '#38BDF8',
		build: 'runner',
		crown: 'hat.headset',
		trim: 'trim.sky',
		suit: '#334155'
	},
	sam: {
		id: 'sam',
		name: 'Sam Lin',
		role: 'Senior developer',
		floor: '2',
		brings: 'Code, dependencies, editor setup.',
		color: '#84CC16',
		build: 'ghost',
		crown: 'hat.beanie',
		trim: 'trim.lime',
		suit: '#3F3F46'
	},
	devi: {
		id: 'devi',
		name: 'Devi Rao',
		role: 'Junior developer',
		floor: '2',
		brings: 'Recent installs. Often the first to notice, never the scapegoat.',
		color: '#FB7185',
		build: 'runner',
		crown: 'hat.cap',
		trim: 'trim.rose',
		suit: '#3B3450'
	},
	rosa: {
		id: 'rosa',
		name: 'Rosa Delgado',
		role: 'Platform engineer',
		floor: '3',
		brings: 'CI pipelines, build runners, release signing.',
		color: '#F59E0B',
		build: 'brute',
		crown: 'hat.hardhat',
		trim: 'trim.amber',
		suit: '#3A3A44'
	},
	theo: {
		id: 'theo',
		name: 'Theo Brandt',
		role: 'Security analyst',
		floor: '4',
		brings: 'Threat feeds, alerts, DNS logs.',
		color: '#A78BFA',
		build: 'ghost',
		crown: 'hat.none',
		brow: 'hat.visor',
		trim: 'trim.violet',
		suit: '#2E2A44'
	},
	marisol: {
		id: 'marisol',
		name: 'Marisol Grant',
		role: 'Procurement manager',
		floor: '5',
		brings: 'Vendor onboarding, renewals, offboarding.',
		color: '#F5B942',
		build: 'runner',
		crown: 'hat.beret',
		trim: 'trim.gold',
		suit: '#40384A'
	},
	ken: {
		id: 'ken',
		name: 'Ken Adair',
		role: 'Legal counsel',
		floor: '5',
		brings: 'Contract clauses, notification terms, termination.',
		color: '#CBD5E1',
		build: 'brute',
		crown: 'hat.none',
		trim: 'trim.ash',
		suit: '#1F2937'
	},
	ada: {
		id: 'ada',
		name: 'Ada Whitfield',
		role: 'Risk manager',
		floor: '6',
		brings: 'Business impact analysis, risk register, vendor assessments.',
		color: '#2DD4BF',
		build: 'ghost',
		crown: 'hat.beret',
		trim: 'trim.teal',
		suit: '#283447'
	},
	dana: {
		id: 'dana',
		name: 'Dana Kerr',
		role: 'CISO',
		floor: '7',
		brings: 'Translates findings for leadership and decides on risk.',
		color: '#FF5A1F',
		build: 'runner',
		crown: 'hat.none',
		trim: 'trim.ember',
		suit: '#1E2433'
	},
	elliot: {
		id: 'elliot',
		name: 'Elliot Shaw',
		role: 'CEO',
		floor: '7',
		brings: 'Makes the final call in the finale.',
		color: '#F5B942',
		build: 'brute',
		crown: 'hat.none',
		trim: 'trim.gold',
		suit: '#161B26'
	},
	gus: {
		id: 'gus',
		name: 'Gus Moreno',
		role: 'Infrastructure engineer',
		floor: 'B1',
		brings: 'Servers, runtime, network.',
		color: '#F59E0B',
		build: 'drone',
		crown: 'hat.hardhat',
		trim: 'trim.amber',
		suit: '#3A3F4B'
	},
	lena: {
		id: 'lena',
		name: 'Lena Park',
		role: 'Open source maintainer',
		floor: 'out',
		brings: 'Maintains a small package alone that half the internet depends on.',
		color: '#4ADE80',
		build: 'drone',
		crown: 'hat.beanie',
		trim: 'trim.lime',
		suit: '#2F3B33'
	}
};

export const CAST_ORDER: CastId[] = ['morgan', 'jordan', 'sam', 'devi', 'rosa', 'gus', 'theo', 'marisol', 'ken', 'ada', 'dana', 'elliot', 'lena'];

export function appearanceOf(p: Person): Appearance {
	return {
		loadout: { ...DEFAULT_LOADOUT, build: `build.${p.build}`, crown: p.crown, brow: p.brow ?? 'hat.none', trim: p.trim },
		suit: p.suit,
		plate: p.color,
		lamp: null,
		tints: {},
		callsign: ''
	};
}

/** What the renderer draws: dressed the way BREACH resolves any player. */
export const lookOf = (p: Person): FigureLook => resolve(appearanceOf(p), { key: p.id, name: p.name });

/** What each person says when they have nothing for the case at hand. */
export const IDLE: Record<CastId, string> = {
	morgan: 'Take your time on each floor. The Evidence Board is in your Case File when you are ready.',
	jordan: 'Quiet day on the queue. If anything odd comes in, you will hear it here first.',
	sam: "Nothing on my side for this one. I'm deep in a refactor, but come find me if a dependency looks off.",
	devi: "I'm reviewing my own PR for the third time. That's normal, right?",
	rosa: 'Pipelines are green. I like them green.',
	theo: 'Feeds are calm. Calm is good. Calm is also when I read the logs twice.',
	marisol: 'Three renewals this month. Every one of them gets a fresh look before I sign.',
	ken: 'If it is not in the contract, we hope. If it is in the contract, we know.',
	ada: 'Every conversation up here starts with the risk register. It saves time later.',
	dana: 'Bring me what changed and what it means for us. Skip the acronyms.',
	elliot: 'I trust the people on every floor of this building. That is why I listen to all of them.',
	gus: "Everything down here hums. When it stops humming, that's when you worry.",
	lena: 'Thanks for the coffee. Most people only show up when something breaks.'
};

/** The player: a new hire on the Supply Chain Response Team. The chest plate
 *  is their badge's color, so it changes as their clearance does. */
export function playerLook(badgeColor: string): FigureLook {
	return resolve(
		{
			loadout: { ...DEFAULT_LOADOUT, build: 'build.runner', crown: 'hat.none', brow: 'hat.visor', trim: 'trim.sky' },
			suit: '#3B4356',
			plate: badgeColor,
			lamp: null,
			tints: {},
			callsign: ''
		},
		{ key: 'player', name: 'You' }
	);
}

export const firstName = (id: CastId) => CAST[id].name.split(' ')[0];
