// Backup Rescue's one rule that isn't data: what an accident does to a file,
// read from the plan, the update switch, the accident and the level together.
// The plans, files and accidents it reads are backup.yaml (BACKUP).
import { BACKUP, type BadThing, type KidFile, type PlanId } from './backup.gen.js';

export type Fate = 'safe' | 'back' | 'lost';

const plan = (id: PlanId) => BACKUP.plans.find((p) => p.id === id)!;

/** A file counts as "somewhere else" when its copy lives off the tablet. */
export const offTablet = (p: PlanId) => !!plan(p).off;

/**
 * What happens to one file. `safe` means the accident never touched it, `back`
 * means a copy brought it back, `lost` means it is gone.
 */
export function fate(file: KidFile, p: PlanId, ev: BadThing, level: number, updates: boolean): Fate {
	if (ev.hits && !ev.hits.includes(file.id)) return 'safe';
	if (ev.id === 'delete') return p === 'none' ? 'lost' : 'back';
	// An update fixes the hole a known virus uses; a brand-new one gets past it.
	if (ev.id === 'virus' && updates && level === 1) return 'safe';
	if (!offTablet(p)) return 'lost';
	if (p === 'usb' && level >= 3) return 'lost';
	return 'back';
}

/** One line for why a file ended up the way it did. */
export function reason(f: Fate, p: PlanId, ev: BadThing, level: number, updates: boolean): string {
	if (f === 'safe') {
		if (ev.id === 'virus' && updates && level === 1) return 'Updates were on, so the virus couldn’t get in.';
		return 'This one wasn’t touched.';
	}
	if (f === 'back') {
		if (p === 'tablet') return 'The second copy on the tablet was still there.';
		if (p === 'cloud') return 'Restored from Northfield Cloud.';
		return 'Restored from the USB stick.';
	}
	if (p === 'tablet' && ev.id === 'virus') return 'The copy was on the same tablet, so it got locked too.';
	if (!offTablet(p)) return plan(p).cost!;
	return ev.id === 'virus' ? 'The stick was plugged in, so the virus locked it too.' : 'The stick was in the same pocket, so it got soaked too.';
}
