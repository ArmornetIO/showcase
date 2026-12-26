import { resolve } from '$app/paths';

/**
 * The app's mount prefix ('/showcase', or '' under Vitest). SvelteKit 3
 * stopped exporting `base`, so it is read back off `resolve`. A function, not
 * a constant, because while prerendering `resolve` answers relative to the
 * page being rendered, exactly as `base` used to.
 */
export const base = (): string => resolve('/').slice(0, -1);
