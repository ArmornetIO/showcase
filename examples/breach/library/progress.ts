// Where a student got to in each game, kept in this browser. It stands in for
// the stored answers the adaptive engine will read: one viewer, one device,
// gone with the site's data. Storage can be missing or throw (a private
// window, blocked site data), and the Library then plays from the defaults.
import type { DemoId } from "./titles.js";
import type { Reached } from "./rules.js";
import type { Edition } from "./rules.gen.js";

const KEY = "edu-progress-v1";

type Progress = Partial<Record<DemoId, Reached>>;

function read(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    const doc: unknown = raw ? JSON.parse(raw) : {};
    return doc && typeof doc === "object" ? (doc as Progress) : {};
  } catch {
    return {};
  }
}

export const loadProgress = read;

export function saveReached(
  demo: DemoId,
  ed: Edition,
  level: number,
): Progress {
  const all = read();
  all[demo] = { ...all[demo], [ed]: level };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Not kept; this session still plays.
  }
  return all;
}

export function clearProgress(): Progress {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
  return {};
}
