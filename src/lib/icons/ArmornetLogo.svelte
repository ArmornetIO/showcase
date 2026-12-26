<script lang="ts" module>
	import {
		CREST_MESH_GEOMETRY,
		CRESTLINK_HUB,
		CRESTLINK_HUB_R,
		CRESTLINK_NODES,
		CRESTLINK_NODE_R,
		CRESTLINK_SPOKES,
		fitTransform,
		outlinePath,
		type CrestMeshShape
	} from './ArmornetCrestMesh.svelte';

	/**
	 * WHICH shield is the brand, as a value rather than as a string typed at a
	 * call site.
	 *
	 * Anything that needs the mark's actual OUTLINE — the pipeline scene lands
	 * its rails on the crest's wall — has to read the same silhouette this
	 * component renders, and `CREST_MESH_GEOMETRY.crestkey` written out there
	 * would be a second vote on the logo. Import these instead.
	 */
	export const LOGO_SHAPE: CrestMeshShape = 'crestkey';
	export const LOGO_GEOMETRY = CREST_MESH_GEOMETRY[LOGO_SHAPE];

	/**
	 * The mark as raw SVG interior, in the 24-unit box `ICONS` are drawn in.
	 *
	 * For the one consumer that cannot take a component: a mesh node carries its
	 * glyph as `iconMarkup`, a string the canvas injects. `ICONS.armornet` is this
	 * markup, so an icon by name and the logo cannot drift apart. Stroke weight is
	 * the caller's, as for every other icon.
	 */
	const FIGURE =
		`<circle cx="${CRESTLINK_HUB[0]}" cy="${CRESTLINK_HUB[1]}" r="${CRESTLINK_HUB_R}" fill="currentColor" stroke="none"/>` +
		`<path d="${CRESTLINK_SPOKES}"/>` +
		CRESTLINK_NODES.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${CRESTLINK_NODE_R}"/>`).join('');

	/** The Armory's icon: the mark's shield and nothing in it. */
	export const LOGO_SHIELD_MARKUP = `<path d="${outlinePath(LOGO_GEOMETRY)}"/>`;

	export const LOGO_MARKUP =
		LOGO_SHIELD_MARKUP + `<g transform="${fitTransform(LOGO_GEOMETRY)}">${FIGURE}</g>`;

	/**
	 * The Mesh's icon: the figure from inside the shield, scaled to fill the box
	 * on its own. Coordinates are scaled rather than wrapped in a transform so the
	 * caller's stroke width stays the stroke width.
	 */
	export const LOGO_FIGURE_MARKUP = (() => {
		const xs = CRESTLINK_NODES.map(([x]) => x);
		const ys = [...CRESTLINK_NODES.map(([, y]) => y + CRESTLINK_NODE_R), CRESTLINK_HUB[1] - CRESTLINK_HUB_R];
		const x0 = Math.min(...xs) - CRESTLINK_NODE_R;
		const x1 = Math.max(...xs) + CRESTLINK_NODE_R;
		const y0 = Math.min(...ys);
		const y1 = Math.max(...ys);
		const k = 19 / Math.max(x1 - x0, y1 - y0);
		const p = ([x, y]: readonly [number, number]) =>
			`${+(12 + (x - (x0 + x1) / 2) * k).toFixed(2)} ${+(12 + (y - (y0 + y1) / 2) * k).toFixed(2)}`;
		const [hx, hy] = p(CRESTLINK_HUB).split(' ');
		return (
			`<circle cx="${hx}" cy="${hy}" r="${+(CRESTLINK_HUB_R * k).toFixed(2)}" fill="currentColor" stroke="none"/>` +
			// Each spoke stops at its ring, so no stub shows through the hole.
			`<path d="${CRESTLINK_NODES.map(([x, y]) => {
				const [hx, hy] = CRESTLINK_HUB;
				const d = Math.hypot(x - hx, y - hy);
				const end = [x - ((x - hx) / d) * CRESTLINK_NODE_R, y - ((y - hy) / d) * CRESTLINK_NODE_R] as const;
				return `M${p(CRESTLINK_HUB)} L${p(end)}`;
			}).join('')}"/>` +
			CRESTLINK_NODES.map((n) => {
				const [x, y] = p(n).split(' ');
				return `<circle cx="${x}" cy="${y}" r="${+(CRESTLINK_NODE_R * k).toFixed(2)}"/>`;
			}).join('')
		);
	})();
</script>

<script lang="ts">
	/**
	 * THE Armornet logo. Header, footer, hero, favicon — everything that means
	 * "this product" renders this component and nothing else.
	 *
	 * It is deliberately thin: `ArmornetCrestMesh` owns all the geometry and can
	 * draw twenty-six shields, and this file's whole job is to say WHICH ONE is
	 * the brand. That choice was made once and it does not belong at the call
	 * site — `shape="crestkey"` copied into the header, the footer and the hero
	 * is three votes on the logo, and the next tweak only wins two of them.
	 *
	 * So: never write `<ArmornetCrestMesh shape="crestkey">` in an app. Import
	 * this. `ArmornetCrestMesh` stays what it is — the studio for choosing a
	 * shield — and this is the decision that came out of it.
	 */
	import ArmornetCrestMesh from './ArmornetCrestMesh.svelte';

	interface ArmornetLogoProps {
		size?: number;
		/** The whole mark. Monochrome by design — one colour, one weight. */
		color?: string;
		/**
		 * 'filled' inverts it: a solid shield with the figure punched through to
		 * whatever is behind, so a dark-on-light lockup needs no second asset.
		 */
		variant?: 'outline' | 'filled';
		/** The hairline inside the shield wall. Drop it below ~32px — it silts up. */
		innerWall?: boolean;
		/** How wide the filled variant cuts that hairline; see ArmornetCrestMesh. */
		innerCut?: number;
		/** Blurred underlay. Atmosphere; off for anything that has to reproduce flat. */
		glow?: boolean;
		title?: string;
		class?: string;
		style?: string;
	}

	let {
		size = 64,
		color = 'var(--accent)',
		variant = 'outline',
		innerWall = true,
		innerCut,
		glow = true,
		title = 'Armornet',
		class: cls = '',
		style = ''
	}: ArmornetLogoProps = $props();
</script>

<ArmornetCrestMesh
	shape={LOGO_SHAPE}
	{size}
	{color}
	{variant}
	{innerWall}
	{innerCut}
	{glow}
	{title}
	class={cls}
	{style}
/>
