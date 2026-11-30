import type { Component } from 'svelte';
import StickyNote from './StickyNote.svelte';
import LoggedInScreen from './LoggedInScreen.svelte';
import Printout from './Printout.svelte';

// Small drawn scenes for office actions that have no mini-game: the hazards
// (secure or use), getting a badge reissued, a desk drawer, a sealed zone.
// Each draws in a 200 × 140 box at any width. Pass `progress` (0–1) to drive
// one from a hold; leave it out and it plays on a loop.

export { default as StickyNote } from './StickyNote.svelte';
export { default as LoggedInScreen } from './LoggedInScreen.svelte';
export { default as Printout } from './Printout.svelte';
export { default as BadgePrinter } from './BadgePrinter.svelte';
export { default as Drawer } from './Drawer.svelte';
export { default as SealedDoor } from './SealedDoor.svelte';

export interface HazardSceneProps {
	act?: 'none' | 'secure' | 'use';
	progress?: number;
}

/** The scene for each hazard kind (`OFFICE_DATA.hazards.kinds[].key`). */
export const HAZARD_SCENE: Record<'sticky_note' | 'logged_in' | 'printout', Component<HazardSceneProps>> = {
	sticky_note: StickyNote,
	logged_in: LoggedInScreen,
	printout: Printout
};
