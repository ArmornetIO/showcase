// Every game the start screen's bar offers. Order is priority: the first
// offered table mode is the default, so Insider Threat leads wherever it is on.
import type { Component } from "svelte";
import {
  chainOfCommandOffered,
  insiderThreatOffered,
  libraryOffered,
  pathToProdOffered,
  type TableVariant,
} from "./api.js";
import type { StartTitle } from "./lobby/start/StartShell.svelte";

interface Mode {
  id: string;
  /** On the start screen's bar. */
  label: string;
  /** What the intro says for a visitor who arrived on this mode's link. */
  word?: string;
  /** The link's last path segment: the app has no router, so this is checked by hand. */
  segment: string;
  offered: () => boolean;
  fresh?: boolean;
}

/** Played at a table the server hosts: Play goes to sign-in and the lobby. */
export interface TableMode extends Mode {
  variant: TableVariant;
  load?: never;
}

/** What a browser mode is handed: the way back, and the bar's mode switch
 *  so its title screen can wear the same one as the start screen. */
export interface BrowserGameProps {
  onexit: () => void;
  titles?: readonly StartTitle[];
}

/** Plays entirely in this browser, loaded only when picked. */
export interface BrowserMode extends Mode {
  load: () => Promise<{ default: Component<BrowserGameProps> }>;
  variant?: never;
}

export type GameMode = TableMode | BrowserMode;

export const isTableMode = (m: GameMode): m is TableMode => !m.load;

/** What each table game is, past the lobby: whether it replaces the card
 *  board with a street of its own, and whether a table for it can be hosted
 *  yet (the invite tile). One record, so a new game is an entry here and not a
 *  branch in every component that asks. */
export const VARIANT_GAMES: Record<
  TableVariant,
  { street: boolean; online: boolean }
> = {
  ctf: { street: false, online: true },
  insider_threat: { street: true, online: true },
  // Offline in this browser; hosted when the server offers the variant.
  path_to_prod: { street: true, online: true },
};

export const MODES: GameMode[] = [
  {
    id: "insider",
    label: "Insider",
    word: "Insider Threat",
    segment: "/insider",
    offered: insiderThreatOffered,
    fresh: true,
    variant: "insider_threat",
  },
  {
    id: "ctf",
    label: "CTF",
    segment: "/ctf",
    offered: () => true,
    variant: "ctf",
  },
  {
    id: "path-to-prod",
    label: "Path to Prod",
    word: "Path to Prod",
    segment: "/path-to-prod",
    offered: pathToProdOffered,
    variant: "path_to_prod",
  },
  {
    id: "chain-of-command",
    label: "Chain of Command",
    word: "Chain of Command",
    segment: "/chain-of-command",
    offered: chainOfCommandOffered,
    load: () => import("./chain-of-command/ChainOfCommand.svelte"),
  },
  {
    id: "library",
    label: "Library",
    word: "the Library",
    segment: "/library",
    offered: libraryOffered,
    load: () => import("./library/LibraryMode.svelte"),
  },
];

/** The offered mode this page's link names, if any. */
export function arrivedMode(): GameMode | undefined {
  if (typeof location === "undefined") return undefined;
  const path = location.pathname.replace(/\/$/, "");
  return MODES.find((m) => m.offered() && path.endsWith(m.segment));
}
