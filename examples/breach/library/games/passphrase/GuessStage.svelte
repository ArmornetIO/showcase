<script module lang="ts">
	export interface Goal {
		label: string;
		hint: string;
		best: number;
		met: boolean;
	}
</script>

<script lang="ts">
	// Stage 1 of Passphrase Lab: guessing. Length beats complexity: the goals,
	// the password box (word tiles for 3-5, a two-password comparison at level
	// 1, the portal's rules at level 3) and the time-to-crack readout. The lab
	// owns the state; this draws it and reports each try.
	import { Button, Icon } from 'showcase';
	import {
		band as strength,
		COMPARE,
		COMPARE_RIGHT,
		meter,
		read,
		RULES,
		SAMPLES,
		timeText,
		type LabLevel,
		type Reading
	} from '../passphrase.js';
	import { JUMBLES, kidTime, MAX_WORDS, TILE_ROWS } from '../passphrase-young.js';


	let {
		kid,
		lab,
		goals,
		pw,
		words,
		compared,
		reading,
		kidWhy,
		tried,
		won,
		said,
		ontest,
		ontap,
		onundo,
		onclear,
		onjumble,
		oncompare,
		onleave
	}: {
		kid: boolean;
		lab: LabLevel;
		goals: Goal[];
		pw: string;
		words: string[];
		compared: string | null;
		reading: Reading | null;
		kidWhy: string;
		tried: boolean;
		won: boolean;
		said: (s: number) => string;
		ontest: (v: string) => void;
		ontap: (w: string) => void;
		onundo: () => void;
		onclear: () => void;
		onjumble: (j: string) => void;
		oncompare: (c: string) => void;
		onleave: () => void;
	} = $props();
</script>

	<div class="goals">
		{#each goals as g (g.label)}
			<div class="goal" class:met={g.met}>
				<span class="g-icon"><Icon name={g.met ? 'check' : 'flag'} size={14} /></span>
				<span class="g-text">
					<b>{g.label}</b>
					<small>{g.hint}</small>
					<em>Best so far: {g.best ? said(g.best) : 'nothing yet'}</em>
				</span>
			</div>
		{/each}
	</div>

	{#if kid}
		<!-- No typing at this level: the passphrase is built from tiles. -->
		<div class="pw phrase" aria-live="polite">
			{#if words.length}
				{words.join(' ')}
			{:else if pw}
				{pw}
			{:else}
				<span class="ph">Tap words to build a passphrase</span>
			{/if}
		</div>
		<div class="edit">
			<Button variant="ghost" disabled={!words.length} onclick={onundo}><Icon name="arrow-left" size={14} />Take back a word</Button
			>
			<Button variant="ghost" disabled={!pw} onclick={onclear}><Icon name="rotate-ccw" size={14} />Start over</Button
			>
		</div>
		<div class="tiles">
			{#each TILE_ROWS as row (row.label)}
				<span class="row-label">{row.label}</span>
				<div class="row">
					{#each row.words as w (w)}
						<button
							class="tile"
							class:on={words.includes(w)}
							disabled={words.includes(w) || words.length >= MAX_WORDS}
							onclick={() => ontap(w)}>{w}</button
						>
					{/each}
				</div>
			{/each}
		</div>
		<div class="samples big">
			<span>Or try a jumble</span>
			{#each JUMBLES as j (j.pw)}
				<button class="chip" class:on={pw === j.pw} onclick={() => onjumble(j.pw)}>{j.pw}</button
				>
			{/each}
		</div>
	{:else}
		{#if lab === 1}
			<div class="compare" role="group" aria-label="Pick the stronger password">
				{#each COMPARE as c (c)}
					<button
						class="cmp"
						class:right={compared === COMPARE_RIGHT && c === COMPARE_RIGHT}
						class:picked={compared === c}
						disabled={compared === COMPARE_RIGHT}
						onclick={() => oncompare(c)}
					>
						<code>{c}</code>
						<small
							>{compared
								? `Time to crack: ${timeText(read(c).seconds)}`
								: 'Which is stronger?'}</small
						>
					</button>
				{/each}
			</div>
			{#if compared && compared !== COMPARE_RIGHT}
				<p class="cmp-note">
					Look at the times: the four plain words outlast the jumble. Pick again.
				</p>
			{/if}
		{/if}
		<input
			class="pw"
			value={pw}
			oninput={(e) => ontest(e.currentTarget.value)}
			maxlength="64"
			placeholder="Type a password to test"
			aria-label="Password to test"
			autocomplete="off"
			autocapitalize="off"
			spellcheck="false"
			data-1p-ignore
			data-lpignore="true"
		/>
		{#if lab === 3}
			<ul class="rules" aria-label="Student portal password rules">
				<li class="r-title">Northfield student portal rules</li>
				{#each RULES as rule (rule.label)}
					{@const ok = rule.ok(pw)}
					<li class:ok><Icon name={ok ? 'check' : 'x'} size={12} />{rule.label}</li>
				{/each}
			</ul>
		{/if}
		<div class="samples">
			<span>Try</span>
			{#each SAMPLES as s (s)}
				<button class="chip" onclick={() => ontest(s)}>{s}</button>
			{/each}
		</div>
	{/if}

	<div class="readout {reading ? strength(reading.seconds) : ''}">
		<span class="label">{kid ? 'Time for a computer to guess it' : 'Time to crack'}</span>
		{#if kid}
			<b>{reading ? kidTime(reading.seconds) : 'Tap a word to find out'}</b>
		{:else}
			<b>{reading ? timeText(reading.seconds) : 'Type to find out'}</b>
		{/if}
		<div class="gauge" aria-hidden="true">
			<i style="transform: scaleX({reading ? meter(reading.seconds) : 0})"></i>
		</div>
		{#if kid}
			<small
				>{reading
					? `${timeText(reading.seconds)} for a fast computer.`
					: 'Computers can guess billions of passwords a second.'}</small
			>
		{:else}
			<small
				>At 10 billion guesses a second: a stolen password file and one gaming computer.</small
			>
		{/if}
	</div>
	{#if kid && kidWhy}
		<ul class="why big"><li>{kidWhy}</li></ul>
	{:else if !kid && reading?.reasons.length}
		<ul class="why">
			{#each reading.reasons as r (r)}<li>{r}</li>{/each}
		</ul>
	{/if}
	<!-- The goals are a challenge, not a gate: a student who can't reach both
	     still moves on, or the lesson stalls on its easiest stage. -->
	{#if tried && !won}
		{@const left = goals.filter((g) => !g.met).length}
		<div class="onward">
			<span>{left} {left === 1 ? 'goal' : 'goals'} left. Keep trying, or move on.</span>
			<Button variant="primary" onclick={onleave}>{kid ? 'Next: a fake sign-in page' : 'Next: reuse'}<Icon
					name="arrow-right"
					size={14}
				/></Button
			>
		</div>
	{/if}

<style>
	/* Stage 1 */
	.compare {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
		margin-bottom: 8px;
	}
	.cmp {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 4px;
		padding: 12px 14px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-strong);
		background: var(--surface-raised);
		color: var(--fg);
		text-align: left;
		cursor: pointer;
	}
	.cmp code {
		font-family: var(--mono);
		font-size: 1rem;
	}
	.cmp small {
		font-size: 0.76rem;
		color: var(--fg-muted);
	}
	.cmp.picked {
		border-color: color-mix(in srgb, var(--bad) 55%, transparent);
	}
	.cmp.right {
		border-color: color-mix(in srgb, var(--good) 55%, transparent);
	}
	.cmp:disabled {
		cursor: default;
	}
	.cmp-note {
		margin: 0 0 12px;
		font-size: 0.84rem;
		color: var(--fg-muted);
	}
	.rules {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 6px 14px;
		margin: 10px 0 0;
		padding: 0;
		font-size: 0.78rem;
		color: var(--fg-muted);
	}
	.rules li {
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}
	.rules li.ok {
		color: var(--good);
	}
	.rules .r-title {
		font-family: var(--mono);
		font-size: 0.62rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.saved {
		display: block;
		margin-top: 3px;
		font-family: var(--mono);
		font-size: 0.74rem;
		color: var(--fg);
	}
	.goals {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
		margin-bottom: 16px;
	}
	.goal {
		display: flex;
		gap: 10px;
		padding: 12px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border);
		background: var(--surface-raised);
	}
	.goal.met {
		border-color: color-mix(in srgb, var(--good) 55%, transparent);
	}
	.g-icon {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 26px;
		height: 26px;
		border-radius: 7px;
		background: var(--accent-faint-strong);
		color: var(--accent);
	}
	.met .g-icon {
		background: color-mix(in srgb, var(--good) 18%, transparent);
		color: var(--good);
	}
	.g-text {
		display: flex;
		flex-direction: column;
		gap: 3px;
		min-width: 0;
	}
	.g-text b {
		font-size: 0.9rem;
	}
	.g-text small {
		font-size: 0.78rem;
		line-height: 1.4;
		color: var(--fg-muted);
	}
	.g-text em {
		font-style: normal;
		font-family: var(--mono);
		font-size: 0.7rem;
		color: var(--fg-dim);
	}
	.met .g-text em {
		color: var(--good);
	}

	.pw {
		width: 100%;
		box-sizing: border-box;
		padding: 14px 16px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-strong);
		background: var(--bg-elev);
		color: var(--fg);
		font-family: var(--mono);
		font-size: 1.15rem;
		letter-spacing: 0.02em;
	}
	.pw:focus {
		outline: none;
		border-color: var(--accent);
		box-shadow: 0 0 0 3px var(--accent-faint-strong);
	}
	.samples {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
		margin: 10px 0 16px;
	}
	.samples span {
		font-family: var(--mono);
		font-size: 0.62rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.chip {
		padding: 4px 10px;
		border-radius: 999px;
		border: 1px solid var(--border-strong);
		background: transparent;
		color: var(--fg-muted);
		font-family: var(--mono);
		font-size: 0.74rem;
		cursor: pointer;
	}
	.chip:hover {
		color: var(--fg);
		border-color: var(--border-accent);
	}

	/* Weak is red, in between amber, strong green: the verdict colors, since
	   the time is the verdict on that password. */
	.readout {
		--b: var(--fg-dim);
		display: grid;
		gap: 6px;
		padding: 14px 16px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border);
		background: var(--glass);
	}
	.readout.weak {
		--b: var(--bad);
	}
	.readout.fair {
		--b: var(--palette-amber);
	}
	.readout.strong {
		--b: var(--good);
	}
	.readout .label {
		font-family: var(--mono);
		font-size: 0.62rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.readout b {
		font-size: clamp(1.3rem, 3.4cqi, 2rem);
		font-weight: 650;
		color: color-mix(in srgb, var(--b) 75%, var(--fg));
		font-variant-numeric: tabular-nums;
	}
	.gauge {
		height: 6px;
		border-radius: 999px;
		background: var(--border);
		overflow: hidden;
	}
	.gauge i {
		display: block;
		height: 100%;
		background: var(--b);
		box-shadow: 0 0 10px var(--b);
		transform-origin: left;
		transition: transform 0.3s ease;
	}
	.readout small {
		font-size: 0.74rem;
		color: var(--fg-dim);
	}
	.why {
		margin: 12px 0 0;
		padding-left: 1.1rem;
		display: flex;
		flex-direction: column;
		gap: 5px;
		font-size: 0.85rem;
		line-height: 1.45;
		color: var(--fg-muted);
	}

	.onward {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 10px 16px;
		margin-top: 16px;
		padding-top: 14px;
		border-top: 1px solid var(--border);
		font-size: 0.84rem;
		color: var(--fg-muted);
	}

	/* Level 1: big tap targets, no typing. */
	.phrase {
		min-height: 3.2rem;
		display: flex;
		align-items: center;
		word-break: break-word;
	}
	.phrase .ph {
		font-family: inherit;
		font-size: 1rem;
		color: var(--fg-dim);
	}
	.edit {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 10px 0 14px;
	}
	.tiles {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: 8px 12px;
	}
	.row-label {
		font-family: var(--mono);
		font-size: 0.62rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.tile {
		min-width: 5.5rem;
		padding: 12px 16px;
		border-radius: var(--radius-control);
		border: 1px solid var(--border-strong);
		background: var(--surface-raised);
		color: var(--fg);
		font: inherit;
		font-size: 1rem;
		font-weight: 600;
		cursor: pointer;
	}
	.tile:hover:not(:disabled) {
		border-color: var(--border-accent);
	}
	.tile:disabled {
		cursor: default;
		opacity: 0.45;
	}
	.tile.on {
		opacity: 1;
		border-color: var(--accent);
		background: var(--accent-faint-strong);
		color: var(--accent);
	}
	.samples.big {
		margin-top: 16px;
		gap: 8px;
	}
	.samples.big .chip {
		padding: 9px 14px;
		font-size: 0.9rem;
	}
	.chip.on {
		color: var(--fg);
		border-color: var(--accent);
	}
	.why.big {
		font-size: 0.95rem;
	}


	@container player (max-width: 620px) {
		.goals,
		.tiles {
			grid-template-columns: 1fr;
		}
	}
</style>
