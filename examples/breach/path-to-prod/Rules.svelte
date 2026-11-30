<script lang="ts">
	// How to play: the whole rulebook on one sheet, from the Rules button on
	// the top bar or How to play on the title.
	import { Icon } from 'showcase';
	import {
		BLOCK_TRUST,
		CONTROL_COST,
		FOUNDER_PAYOUT,
		KIND,
		STABLE_PAYOUT,
		STOP,
		TRUST_ALL,
		TRUST_HALF,
		WEIGHTS
	} from './game.js';

	let { onclose }: { onclose: () => void } = $props();

	const LEGEND = ['release', 'scenario', 'vendor', 'threat', 'moment', 'event', 'fork', 'stop'] as const;
</script>

<div class="rules-veil" role="presentation" onclick={(e) => e.target === e.currentTarget && onclose()}>
	<div class="rules" role="dialog" aria-modal="true" aria-label="How to play">
		<button class="close" onclick={onclose} aria-label="Close"><Icon name="x" size={16} /></button>
		<span class="kicker">How to play</span>
		<h2>Path to Prod</h2>
		<p class="lead">
			Move through the software supply chain, earning Chips and Trust and trying to avoid Tech Debt. The highest score at
			The Exit wins.
		</p>
		<div class="cols">
			<div>
				<h3>A turn</h3>
				<ol class="steps">
					<li>Spin and move.</li>
					<li>Resolve the space you land on.</li>
					<li>Optionally adopt controls ({CONTROL_COST} Chips each), or pay down Tech Debt.</li>
					<li>Threat cards resolve against every exposed player, after their controls are checked.</li>
				</ol>
				<h3>Resources</h3>
				<dl>
					<dt>Chips</dt><dd>Salary on Release Day, the Release Day bonus question and some events. Spent on certifications, vendors, controls and recovery steps. Never below zero.</dd>
					<dt>Trust</dt><dd>
						+{TRUST_ALL} for a challenge all right, +{TRUST_HALF} for at least half right (won or lost), and more for stopping a threat with a control, a right pop-quiz answer, winning Red vs Blue,
						co-op incidents, career moments, audits and sound vendor decisions. Counts double.
					</dd>
					<dt>Tech Debt</dt><dd>Shortcuts. Subtracts from your score and makes threat cards hit harder.</dd>
					<dt>Controls</dt><dd>
						A control that stops a threat saves the Chips it would have cost and earns +{BLOCK_TRUST} Trust. Some halve a hit, give an edge in a
						challenge, or back a defense in Red vs Blue.
					</dd>
					<dt>Experience</dt><dd>One per Release Day passed, plus some events and a Red vs Blue draw. Never lost. Unlocks senior careers.</dd>
				</dl>
				<h3>Scoring</h3>
				<p class="small">
					Chips + Trust ×{WEIGHTS.trust} + Experience ×{WEIGHTS.xp} − Tech Debt ×{WEIGHTS.debt}. Your exit adds to Chips:
					Stable Career pays a sure +{STABLE_PAYOUT}; Founder is a spin, from a hard landing ({FOUNDER_PAYOUT(1).amount}) to a breakout
					(+{FOUNDER_PAYOUT(8).amount}). On average they pay about the same.
				</p>
			</div>
			<div>
				<h3>Spaces</h3>
				<ul class="spaces">
					{#each LEGEND.filter((k) => k !== 'stop') as k (k)}
						<li style="--c:{KIND[k].color}"><i></i><b>{KIND[k].label}</b> {KIND[k].does}</li>
					{/each}
					{#each Object.values(STOP) as s (s.label)}
						<li style="--c:#e8eef2" class="stop"><i></i><b>{s.label}</b> {s.does}</li>
					{/each}
				</ul>
			</div>
		</div>
		<h3>House rules for every card</h3>
		<ul class="principles">
			<li>No single control stops everything. Every control card states its limits.</li>
			<li>Phishing is defended in layers. Reporting scores; clicking leads to recovery. Nobody is blamed.</li>
			<li>Checking a package name is not enough. Hijacked real packages come up as often as fake ones.</li>
			<li>Vendor risk is scored against a risk register that comes first.</li>
			<li>More vendors means more exposure. Nothing rewards vendor count.</li>
			<li>Exposure depends on what a player actually pulled, and when.</li>
			<li>Careers follow experience. Certifications help but don't unlock roles alone.</li>
			<li>Setbacks are recovery steps, never a knockout.</li>
		</ul>
	</div>
</div>

<style>
	.rules-veil {
		position: fixed;
		inset: 0;
		z-index: 40;
		display: grid;
		place-items: center;
		padding: 20px;
		background: rgba(3, 6, 9, 0.7);
		backdrop-filter: blur(4px);
	}
	.rules {
		position: relative;
		width: min(920px, 100%);
		max-height: calc(100vh - 40px);
		overflow-y: auto;
		padding: 28px 30px;
		border-radius: 22px;
		background: rgba(7, 12, 17, 0.97);
		border: 1px solid rgba(245, 196, 81, 0.25);
		box-sizing: border-box;
	}
	.close {
		position: absolute;
		top: 16px;
		right: 16px;
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: 50%;
		border: 1px solid rgba(255, 255, 255, 0.12);
		background: none;
		cursor: pointer;
	}
	.rules h2 {
		margin: 6px 0 8px;
		font-size: 2rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
	}
	.rules h3 {
		margin: 18px 0 8px;
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--gold);
	}
	.lead {
		margin: 0;
		font-size: 1rem;
		line-height: 1.5;
		color: #c9d4d9;
	}
	.cols {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 28px;
	}
	.steps,
	.principles {
		margin: 0;
		padding-left: 18px;
		display: flex;
		flex-direction: column;
		gap: 5px;
		font-size: 0.82rem;
		line-height: 1.45;
		color: #c9d4d9;
	}
	.principles {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 5px 28px;
	}
	dl {
		margin: 0;
		display: grid;
		grid-template-columns: 90px 1fr;
		gap: 6px 10px;
		font-size: 0.8rem;
		line-height: 1.45;
	}
	dt {
		font-weight: 700;
	}
	dd {
		margin: 0;
		color: #b9c5cc;
	}
	.spaces {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 0.8rem;
		line-height: 1.4;
		color: #b9c5cc;
	}
	.spaces li {
		display: block;
		padding-left: 20px;
		position: relative;
	}
	.spaces i {
		position: absolute;
		left: 0;
		top: 3px;
		width: 10px;
		height: 10px;
		border-radius: 50%;
		border: 2px solid var(--c);
	}
	.spaces .stop i {
		border-radius: 3px;
		background: var(--c);
	}
	.spaces b {
		color: var(--fg);
	}
	.small {
		margin: 12px 0 0;
		font-size: 0.76rem;
		line-height: 1.5;
		color: #8fa0a8;
	}

	@media (max-width: 720px) {
		.cols,
		.principles {
			grid-template-columns: 1fr;
		}
	}
</style>
