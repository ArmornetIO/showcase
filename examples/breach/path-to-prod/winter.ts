// Winter Wonderland: props for dressing the board, in the blocky style of
// Insider Threat's Halloween set (stacked octagons and boxes, a few lit
// pieces carrying their own light). The season, not a holiday: snowmen,
// snow-covered pines, sleds, snow forts, ice. Map frame, metres, standing on
// y = 0; +z faces the camera.
import { cuboid, octagon, prism, type MapMaterial, type MapProp, type Solid } from 'showcase';

/** A round thing at (x, z), from y0 to y1. */
const disc = (x: number, z: number, r: number, y0: number, y1: number) =>
	prism(octagon(r, r).map(([e, n]) => [e + x, n - z] as [number, number]), y0, y1);

export const WINTER_MATERIALS: Record<string, MapMaterial> = {
	snow: { face: '#eef6ff', edge: '#ffffff' },
	pine: { face: '#1f5e48', edge: '#5fb594' },
	bark: { face: '#5b3a24' },
	coal: { face: '#14161c' },
	carrot: { face: '#fb923c' },
	'knit-red': { face: '#ef4444' },
	'knit-blue': { face: '#3b82f6' },
	'knit-teal': { face: '#14b8a6' },
	'knit-gold': { face: '#facc15' },
	'sled-red': { face: '#dc2626', edge: '#fca5a5' },
	'sled-wood': { face: '#a16207' },
	iron: { face: '#1e293b', edge: '#475569' },
	'lamp-warm': { face: '#fde68a', lit: 0, glow: true },
	ice: { face: '#a5f3fc', lit: 0, glow: true },
	'ice-solid': { face: '#bae6fd', edge: '#e0f2fe' }
};

/** A pine: five tiers, each with snow on top. */
function pine(): MapProp {
	const solids: Solid[] = [disc(0, 0, 0.13, 0, 0.35)];
	const material: string[] = ['bark'];
	for (const [r, y0, y1] of [
		[0.78, 0.3, 0.72],
		[0.62, 0.72, 1.1],
		[0.46, 1.1, 1.44],
		[0.3, 1.44, 1.74],
		[0.16, 1.74, 1.96]
	]) {
		solids.push(disc(0, 0, r, y0, y1), disc(0, 0, r * 0.82, y1, y1 + 0.05));
		material.push('pine', 'snow');
	}
	solids.push(disc(0, 0, 0.1, 1.96, 2.04));
	material.push('snow');
	return { ghost: true, solids, material };
}

type Hat = 'top' | 'beanie' | 'none';

/** A snowman: three balls (two for a small one), coal eyes and buttons, a
 *  carrot nose, a knitted scarf, and a hat. */
function snowman(knit: string, hat: Hat, small = false): MapProp {
	const balls: [number, number, number][] = small
		? [
				[0.3, 0, 0.44],
				[0.21, 0.44, 0.76]
			]
		: [
				[0.38, 0, 0.56],
				[0.28, 0.56, 0.96],
				[0.21, 0.96, 1.3]
			];
	const solids: Solid[] = balls.map(([r, y0, y1]) => disc(0, 0, r, y0, y1));
	const material: string[] = balls.map(() => 'snow');
	const [hr, hy0, top] = balls[balls.length - 1];
	const neck = hy0;
	const face = (hy0 + top) / 2;
	// Scarf at the neck, with a tail hanging down the front.
	solids.push(disc(0, 0, hr + 0.03, neck - 0.04, neck + 0.04), cuboid(0.06, 0.13, neck - 0.26, neck - 0.02, hr - 0.02, hr + 0.03));
	material.push(knit, knit);
	// Eyes, nose.
	solids.push(
		cuboid(-0.08, -0.04, face + 0.04, face + 0.08, hr - 0.02, hr + 0.02),
		cuboid(0.04, 0.08, face + 0.04, face + 0.08, hr - 0.02, hr + 0.02),
		cuboid(-0.025, 0.025, face - 0.04, face + 0.01, hr - 0.02, hr + 0.15)
	);
	material.push('coal', 'coal', 'carrot');
	// Buttons down the middle ball.
	if (!small) {
		const [mr, my0, my1] = balls[1];
		for (const y of [my0 + 0.1, (my0 + my1) / 2, my1 - 0.1]) {
			solids.push(cuboid(-0.025, 0.025, y - 0.025, y + 0.025, mr - 0.03, mr + 0.01));
			material.push('coal');
		}
	}
	if (hat === 'top') {
		solids.push(disc(0, 0, hr + 0.02, top, top + 0.03), disc(0, 0, hr * 0.65, top + 0.03, top + 0.26));
		material.push('coal', 'coal');
	} else if (hat === 'beanie') {
		solids.push(disc(0, 0, hr * 0.95, top - 0.04, top + 0.08), disc(0, 0, hr * 0.6, top + 0.08, top + 0.14), disc(0, 0, 0.05, top + 0.14, top + 0.22));
		material.push(knit, knit, 'snow');
	}
	return { ghost: true, solids, material };
}

/** A sled, front curled up. */
function sled(): MapProp {
	return {
		ghost: true,
		solids: [
			cuboid(-0.5, 0.5, 0.06, 0.12, -0.24, 0.24),
			cuboid(-0.5, 0.42, 0, 0.04, -0.22, -0.17),
			cuboid(-0.5, 0.42, 0, 0.04, 0.17, 0.22),
			cuboid(0.42, 0.52, 0.04, 0.22, -0.22, -0.17),
			cuboid(0.42, 0.52, 0.04, 0.22, 0.17, 0.22),
			cuboid(0.48, 0.56, 0.18, 0.24, -0.24, 0.24),
			cuboid(-0.4, 0.4, 0.12, 0.2, -0.05, 0.05)
		],
		material: ['sled-red', 'sled-wood', 'sled-wood', 'sled-wood', 'sled-wood', 'sled-red', 'snow']
	};
}

/** A low wall of snow blocks with a stack of snowballs behind it. */
function fort(): MapProp {
	const solids: Solid[] = [];
	const material: string[] = [];
	for (let i = 0; i < 4; i++) {
		solids.push(cuboid(-0.8 + i * 0.4, -0.42 + i * 0.4, 0, 0.3, -0.12, 0.12));
		material.push('snow');
	}
	for (let i = 0; i < 3; i++) {
		solids.push(cuboid(-0.6 + i * 0.4, -0.22 + i * 0.4, 0.3, 0.55, -0.12, 0.12));
		material.push('snow');
	}
	for (const [x, z, y] of [
		[-0.2, -0.35, 0],
		[0.05, -0.35, 0],
		[0.3, -0.35, 0],
		[-0.08, -0.35, 0.18],
		[0.18, -0.35, 0.18],
		[0.05, -0.35, 0.34]
	]) {
		solids.push(disc(x, z, 0.1, y, y + 0.18));
		material.push('snow');
	}
	return { ghost: true, solids, material };
}

/** A pyramid of snowballs. */
function snowballs(): MapProp {
	const solids: Solid[] = [];
	for (const [x, z, y] of [
		[-0.14, 0, 0],
		[0.14, 0, 0],
		[0, 0.22, 0],
		[0, 0.08, 0.2]
	])
		solids.push(disc(x, z, 0.13, y, y + 0.22));
	return { ghost: true, solids, material: solids.map(() => 'snow') };
}

/** A pillar of ice with icicles off its cap: what flanks a Board Gate. */
function icePillar(): MapProp {
	const solids: Solid[] = [cuboid(-0.18, 0.18, 0, 1.7, -0.18, 0.18), cuboid(-0.26, 0.26, 1.7, 1.86, -0.26, 0.26), disc(0, 0, 0.22, 1.86, 1.94)];
	const material = ['ice-solid', 'ice-solid', 'snow'];
	for (const [x, z, len] of [
		[-0.2, 0.22, 0.32],
		[0, 0.22, 0.2],
		[0.18, 0.22, 0.4],
		[0.22, -0.1, 0.26],
		[-0.22, 0.05, 0.22]
	]) {
		solids.push(cuboid(x - 0.03, x + 0.03, 1.7 - len, 1.7, z - 0.03, z + 0.03));
		material.push('ice');
	}
	return { ghost: true, solids, material, light: { y: 1.4, tone: '#67e8f9', radius: 2.4, flicker: 0.1, group: 'ice' } };
}

function lamppost(): MapProp {
	return {
		ghost: true,
		solids: [
			cuboid(-0.2, 0.2, 0, 0.1, -0.2, 0.2),
			cuboid(-0.05, 0.05, 0.1, 2.1, -0.05, 0.05),
			cuboid(-0.16, 0.16, 2.1, 2.42, -0.16, 0.16),
			cuboid(-0.2, 0.2, 2.42, 2.48, -0.2, 0.2),
			cuboid(-0.17, 0.17, 2.48, 2.53, -0.17, 0.17)
		],
		material: ['iron', 'iron', 'lamp-warm', 'iron', 'snow'],
		// A small warm pool: on snow a wide one washes the board out.
		light: { y: 2.2, tone: '#fbbf24', radius: 2.6, flicker: 0.05, group: 'lamp' }
	};
}

/** Ice crystals: three glowing shards, the board's tech accent in winter. */
function crystals(): MapProp {
	return {
		ghost: true,
		solids: [
			prism(octagon(0.1, 0.1), 0, 0.9),
			prism(octagon(0.07, 0.07).map(([e, n]) => [e + 0.2, n - 0.08] as [number, number]), 0, 0.55),
			prism(octagon(0.06, 0.06).map(([e, n]) => [e - 0.16, n + 0.1] as [number, number]), 0, 0.42)
		],
		material: ['ice', 'ice', 'ice'],
		light: { y: 0.5, tone: '#67e8f9', radius: 2.6, flicker: 0.2, group: 'ice' }
	};
}

function drift(): MapProp {
	return {
		ghost: true,
		solids: [disc(0, 0, 0.7, 0, 0.1), disc(0.15, -0.05, 0.42, 0.1, 0.2), disc(-0.2, 0.08, 0.25, 0.1, 0.16)],
		material: ['snow', 'snow', 'snow']
	};
}

export const WINTER_PROPS: Record<string, MapProp> = {
	pine: pine(),
	'snowman-top': snowman('knit-red', 'top'),
	'snowman-beanie': snowman('knit-blue', 'beanie'),
	'snowman-teal': snowman('knit-teal', 'beanie'),
	'snowman-gold': snowman('knit-gold', 'top'),
	'snowman-small': snowman('knit-teal', 'none', true),
	'snowman-small-red': snowman('knit-red', 'beanie', true),
	sled: sled(),
	fort: fort(),
	snowballs: snowballs(),
	'ice-pillar': icePillar(),
	lamppost: lamppost(),
	crystals: crystals(),
	drift: drift()
};

/** The big snowmen, in turn, so neighbours never match. */
export const SNOWMEN = ['snowman-top', 'snowman-beanie', 'snowman-teal', 'snowman-gold'];
export const SMALL_SNOWMEN = ['snowman-small', 'snowman-small-red'];
