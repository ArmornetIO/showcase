<script lang="ts">
	// One floor's mini-game, whatever its kind. Steps, order, match and trace
	// are the shared minigame rounds: they hand their answer up, and since the
	// mission carries the answers the floor judges it here and hands the
	// verdict back. Sort, diff and score are small hosts over the same rounds;
	// chain is this game's own.
	import Chain from './games/Chain.svelte';
	import Diff from './games/Diff.svelte';
	import Score from './games/Score.svelte';
	import Sort from './games/Sort.svelte';
	import Match from '../minigames/match/Match.svelte';
	import Order from '../minigames/order/Order.svelte';
	import Steps from '../minigames/steps/Steps.svelte';
	import Trace from '../minigames/trace/Trace.svelte';
	import { judgeMatch, judgeOrder, judgeSteps, judgeTrace } from '../minigames/judge.js';
	import type { MatchVerdict, OrderVerdict, Scored, StepsVerdict, TraceVerdict } from '../minigames/round.js';
	import type { MiniGame } from './data/types.js';

	/** frozen: a timed mini-game's clock holds still, for the Game studio. */
	let {
		g,
		onfinish,
		frozen = false
	}: { g: MiniGame; onfinish: (right: number, total: number) => void; frozen?: boolean } = $props();

	let stepsVerdict = $state<StepsVerdict | null>(null);
	let orderVerdict = $state<OrderVerdict | null>(null);
	let matchVerdict = $state<MatchVerdict | null>(null);
	let traceVerdict = $state<TraceVerdict | null>(null);
	const scored = <V,>(s: Scored<V>): V => {
		onfinish(s.right, s.total);
		return s.verdict;
	};
</script>

{#if g.kind === 'steps'}
	<Steps item={g.step} ask={false} verdict={stepsVerdict} oncommit={(p) => (stepsVerdict = scored(judgeSteps(g.step, p)))} />
{:else if g.kind === 'sort'}<Sort sort={g.sort} {onfinish} />
{:else if g.kind === 'order'}
	<Order
		item={g.order}
		verdict={orderVerdict}
		oncommit={(o) => (orderVerdict = scored(judgeOrder(g.order, o)))}
		line="Your pipeline"
		go="Run the pipeline"
	/>
{:else if g.kind === 'match'}
	<Match item={g.match} verdict={matchVerdict} oncommit={(p) => (matchVerdict = scored(judgeMatch(g.match, p)))} />
{:else if g.kind === 'trace'}
	<Trace item={g.trace} verdict={traceVerdict} oncommit={(m) => (traceVerdict = scored(judgeTrace(g.trace, m)))} />
{:else if g.kind === 'score'}<Score score={g.score} {onfinish} />
{:else if g.kind === 'diff'}<Diff diff={g.diff} {onfinish} />
{:else if g.kind === 'chain'}<Chain g={g.chain} {onfinish} {frozen} />{/if}
