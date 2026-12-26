// Reading a settings page against its content: what it arrives set to at a
// level, and how the values a player left came out. For a host whose
// content carries the safe values (the Library).
import type { Screen, Setting, Values } from '../rounds.gen.js';

/** What a page arrives set to at a level: the highest start_at at or below
 *  it, else start. */
export function startOf(screen: Screen, level: number): Values {
	const at = Object.keys(screen.startAt ?? {})
		.map(Number)
		.filter((lv) => lv <= level)
		.sort((a, b) => b - a)[0];
	return { ...(at === undefined ? screen.start : screen.startAt![String(at)]) };
}

/** How a page's values came out against its safe list: whether it's safe,
 *  the lesson (with the fix first on a miss), and what each unsafe value
 *  cost. */
export function judge(screen: Screen, values: Values, controls: Setting[]) {
	const unsafe = Object.entries(screen.safe ?? {}).filter(([id, safe]) => !safe.includes(values[id]));
	const option = (id: string) => controls.find((s) => s.id === id)?.options.find((o) => o.id === values[id]);
	const judged = Object.keys(screen.safe ?? {});
	const why = (judged.length === 1 ? option(judged[0])?.why : undefined) ?? screen.why ?? '';
	const ok = unsafe.length === 0;
	return {
		ok,
		why,
		text: !ok && screen.fix ? `${screen.fix} ${why}` : why,
		costs: unsafe.map(([id]) => option(id)?.cost ?? screen.cost ?? '').filter(Boolean)
	};
}
