// The STEAM library's rules in the page: a typed façade over cmd/eduwasm, which
// is engine/edu compiled for the browser. The decisions (the level step, where
// a grade starts, tiers, gaps) are the engine's; this file only reads the
// printed data (rules.gen.ts) and asks the engine the rest. There is no
// fallback: a page without the module says so rather than playing rules of
// its own (RulesGate.svelte).
import { loadWasmModule } from "showcase";
import {
  BANDS,
  LEVELS,
  TIERS,
  type Band,
  type Edition,
  type Tier,
} from "./rules.gen.js";

export { BANDS, TIERS, type Band, type Edition, type Tier };

const WASM_URL = "/edu-rules.wasm";
/** TinyGo's shim, as breach-rules.wasm and prod-rules.wasm take it. */
const EXEC_URL = "/wasm_exec_tinygo.js";

interface EduModule {
  version: string;
  step(state: string, right: boolean): string;
  startFor(game: string, grade: number, reached: string): string;
  tierStart(game: string, tier: string): string;
  tiersOf(game: string): string;
  editionFor(game: string, band: string): string;
  gaps(): string;
}

let mod: EduModule | undefined;

/** Loads the engine once; every other export here needs it loaded. */
export async function loadRules(): Promise<void> {
  mod ??= await loadWasmModule<EduModule>(WASM_URL, "eduRules", EXEC_URL);
}

export const rulesLoaded = () => mod !== undefined;

function engine(): EduModule {
  if (!mod)
    throw new Error(
      "the library rules are not loaded: render games inside RulesGate",
    );
  return mod;
}

// ── The printed data ─────────────────────────────────────────────────────────

/** 0 is kindergarten. */
export type Grade = number;
export const GRADES: Grade[] = BANDS.flatMap((b) => b.grades);
export const gradeName = (g: Grade) => (g === 0 ? "K" : String(g));
export const bandOf = (g: Grade): Band =>
  BANDS.find((b) => b.grades.includes(g))!.band;
export const gradesOf = (band: Band): Grade[] =>
  BANDS.find((b) => b.band === band)?.grades ?? [];
/** How many levels an edition of a game has built; 0 for none. */
export const levelsOf = (game: string, ed: Edition = "main"): number =>
  LEVELS[game]?.[ed] ?? 0;

// ── The engine's decisions ──────────────────────────────────────────────────

/** Where a game opens: the band it is handed (none plays main) and the level. */
export interface Start {
  band?: Band;
  level: number;
  tier: Tier;
}

export interface GradeStart extends Start {
  /** Met in an earlier band, so it opens a warm-up below `level`. */
  refresher: boolean;
  /** Where it opens: `level`, a refresher's warm-up, or where the student got to. */
  from: number;
  resumed: boolean;
}

/** The level a student last reached in each edition of one game. */
export type Reached = Partial<Record<Edition, number>>;

export const startFor = (
  game: string,
  grade: Grade,
  reached: Reached = {},
): GradeStart =>
  JSON.parse(engine().startFor(game, grade, JSON.stringify(reached)));

export function tierStart(game: string, tier: Tier): Start | undefined {
  const s = engine().tierStart(game, tier);
  return s ? JSON.parse(s) : undefined;
}

export const tiersOf = (game: string): Tier[] =>
  JSON.parse(engine().tiersOf(game));

export const editionFor = (game: string, band: Band): Edition =>
  engine().editionFor(game, band) as Edition;

/** A mini game's place on its ladder. */
export interface LadderState {
  level: number;
  top: number;
  streak: number;
  misses: number;
  support: boolean;
  answers: number;
}

/** What one answer changed, for the game to say out loud. */
export interface Move {
  up?: boolean;
  down?: boolean;
  hints_step?: boolean;
}

export const step = (
  s: LadderState,
  right: boolean,
): { state: LadderState; move: Move } =>
  JSON.parse(engine().step(JSON.stringify(s), right));

export interface Gap {
  game: string;
  band: Band;
  need: string;
}

export const contentGaps = (): Gap[] => JSON.parse(engine().gaps());
