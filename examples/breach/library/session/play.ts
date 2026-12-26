import type {
	InspectStage,
	MatchStage,
	OrderStage,
	PackStage,
	Play,
	Stage,
	StepsStage,
	TraceStage
} from '../../minigames/rounds.gen.js';

/** The play an edition plays: its own, else the one written for every other. */
export function playOf(plays: Play[], edition?: string): Play {
	return plays.find((p) => p.edition === edition) ?? plays.find((p) => !p.edition)!;
}

type StageOf<K extends Stage['kind']> = K extends 'inspect'
	? InspectStage
	: K extends 'steps'
		? StepsStage
		: K extends 'order'
			? OrderStage
			: K extends 'match'
				? MatchStage
				: K extends 'trace'
					? TraceStage
					: PackStage;

/** A play's first stage of a kind, for a pack that reads its words. */
export function stageOf<K extends Stage['kind']>(play: Play, kind: K): StageOf<K> {
	return play.stages.find((s) => s.kind === kind) as StageOf<K>;
}
