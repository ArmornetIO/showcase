// ── How a meeting's vote came out ────────────────────────────────────────────
// The rows of the vote board and the line that sums it up, from what the
// office tells everybody once a vote is counted: who voted for whom ("" or
// "skip" for a skip) and who, if anybody, it walked out. The office decides
// who goes (meeting.go resolveMeeting); this only says it.
//
// Pure: no Svelte.

export interface VoteRow {
	kind: 'person' | 'skip' | 'none';
	/** Who the row's votes were for, for a person's row. */
	seat?: string;
	/** Who cast them. */
	voters: string[];
}

const isSkip = (choice: string) => choice === '' || choice === 'skip';

/** One row per person voted for, most votes first, then the skips, then
 *  whoever could have voted and did not. */
export function voteRows(votes: Record<string, string>, out = '', eligible: string[] = []): VoteRow[] {
	const by = new Map<string, string[]>();
	for (const [voter, choice] of Object.entries(votes)) {
		const k = isSkip(choice) ? '' : choice;
		by.set(k, [...(by.get(k) ?? []), voter]);
	}
	const people = [...by]
		.filter(([k]) => k !== '')
		.sort((a, b) => b[1].length - a[1].length || (a[0] === out ? -1 : b[0] === out ? 1 : 0))
		.map(([seat, voters]): VoteRow => ({ kind: 'person', seat, voters }));
	const rows = [...people];
	if (by.has('')) rows.push({ kind: 'skip', voters: by.get('')! });
	const silent = eligible.filter((s) => !(s in votes));
	if (silent.length) rows.push({ kind: 'none', voters: silent });
	return rows;
}

export interface VoteSummary {
	headline: string;
	/** What it means, in a sentence. */
	line: string;
	/** Somebody went. */
	out: boolean;
}

/** The headline a vote's result screen leads with. `voters` is how many
 *  could vote; `me` the reader, who is told plainly if it was them. */
export function voteSummary(
	votes: Record<string, string>,
	o: { out?: string; trial?: boolean; voters: number; me?: string; nameOf: (seat: string) => string }
): VoteSummary {
	if (o.out) {
		if (o.out === o.me)
			return {
				headline: 'You were walked out',
				line: 'You were not the insider, so the shift goes on without you. You can still watch, but you can no longer work, vote or call a meeting.',
				out: true
			};
		return { headline: `${o.nameOf(o.out)} is walked out`, line: 'They were not the insider. The shift goes on.', out: true };
	}
	const cast = Object.values(votes);
	if (!cast.length) return { headline: 'Nobody voted: nobody leaves', line: 'The shift goes on with everybody in it.', out: false };
	const named = cast.filter((c) => !isSkip(c));
	if (!named.length) return { headline: 'Everybody skipped', line: 'Nobody leaves. The shift goes on.', out: false };
	const tally = new Map<string, number>();
	for (const c of named) tally.set(c, (tally.get(c) ?? 0) + 1);
	const counts = [...tally.values()].sort((a, b) => b - a);
	if (counts[1] === counts[0]) return { headline: 'Tie: nobody leaves', line: 'The most votes were tied, so nobody goes. The shift goes on.', out: false };
	return {
		headline: 'No majority: nobody leaves',
		line: o.trial
			? 'Nobody goes. The shift goes on.'
			: `A meeting needs more than half the room: the most votes were ${counts[0]} of ${o.voters}. The shift goes on.`,
		out: false
	};
}
