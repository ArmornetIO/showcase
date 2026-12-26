// The players' characters. Each seat starts dressed like one of the four BREACH
// characters (same build, headwear and colour) and can be changed in BREACH's
// own Outfitter. The character is only a look: the game's roles are careers.
import { resolve, type Appearance } from '../internal/appearance.js';
import { DEFAULT_LOADOUT } from '../internal/wardrobe.js';
import type { FigureLook } from '../insider/figures.js';

/** Each seat's colour: the character's plate, its pin, its plate in the HUD. */
export const SEAT_COLORS = ['#F472B6', '#38BDF8', '#FB923C', '#34D399'];

const STARTS: { build: string; crown: string; trim: string }[] = [
	{ build: 'build.runner', crown: 'hat.beanie', trim: 'trim.rose' },
	{ build: 'build.runner', crown: 'hat.tophat', trim: 'trim.sky' },
	{ build: 'build.ghost', crown: 'hat.beret', trim: 'trim.amber' },
	{ build: 'build.drone', crown: 'hat.cap', trim: 'trim.lime' }
];

/** The look a seat starts in. */
export function startingLook(seat: number): Appearance {
	const s = STARTS[seat % STARTS.length];
	return {
		loadout: { ...DEFAULT_LOADOUT, build: s.build, crown: s.crown, trim: s.trim },
		suit: '#46536B',
		plate: SEAT_COLORS[seat % SEAT_COLORS.length],
		lamp: null,
		tints: {},
		callsign: ''
	};
}

/** What the renderers draw: an appearance resolved the way BREACH resolves one. */
export const figureFor = (look: Appearance, key: string, name: string): FigureLook => resolve(look, { key, name });
