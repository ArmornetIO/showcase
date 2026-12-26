<script lang="ts">
	// TOURS: step-throughs recorded by clicking round the app. Each step is an
	// element on a page with a caption; playing one walks the page from step to
	// step (TourLayer). A developer's instrument: showing a change to a reviewer,
	// walking a teammate through a flow. Recording borrows the one inspector.
	import type { NitsController } from '../qa/nits.svelte.js';
	import GhostButton from '../qa/GhostButton.svelte';
	import type { ToursController } from '../tours/tours.svelte.js';

	let { tours, nits }: { tours: ToursController; nits: NitsController } = $props();

	let name = $state('');
	let flag = $state('');
	/** The tour whose steps are laid out; the playing one always is. */
	let openTour = $state<string | null>(null);
	const steps = $derived(tours.recording);
</script>

<div class="dc-tours">
	{#if steps}
		<input
			class="dc-tours-input"
			placeholder="Tour name"
			bind:value={name}
			aria-label="Tour name"
		/>
		<input
			class="dc-tours-input"
			placeholder="Play to users when this flag is on (optional)"
			bind:value={flag}
			aria-label="Trigger flag"
			title="A feature flag key. Users landing on the first step's page while it is on see the tour once."
		/>
		<ol class="dc-tours-steps">
			{#each steps as s, i (i)}
				<li>
					<span class="dc-tours-n">{i + 1}</span>
					<div class="dc-tours-step">
						<input
							class="dc-tours-input"
							placeholder="What to look at here"
							value={s.label}
							oninput={(e) => tours.setLabel(i, e.currentTarget.value)}
							aria-label="Caption for step {i + 1}"
						/>
						<span class="dc-tours-path" title={s.target}>{s.path} · {s.text || s.target}</span>
						{#if tours.switches.length}
							<select
								class="dc-tours-input"
								value={s.compare ?? ''}
								onchange={(e) => tours.setCompare(i, e.currentTarget.value || undefined)}
								aria-label="Before and after for step {i + 1}"
								title="Playing this step flips the switch: Before shows it off, After on"
							>
								<option value="">no before/after</option>
								{#each tours.switches as sw (sw.id)}
									<option value={sw.id}>before/after: {sw.label}</option>
								{/each}
							</select>
						{/if}
					</div>
					<button
						type="button"
						class="dc-tours-x"
						onclick={() => tours.removeStep(i)}
						aria-label="Remove step {i + 1}">✕</button
					>
				</li>
			{/each}
		</ol>
		<div class="dc-tours-actions">
			<GhostButton
				accent
				disabled={nits.borrowed}
				onclick={() => tours.pickStep(nits)}
				title="Arm the inspector: the next element you click becomes a step. Change page between picks to tour across pages."
			>
				{nits.borrowed ? '… click an element' : '＋ step'}
			</GhostButton>
			<GhostButton
				disabled={!name.trim() || !steps.length}
				onclick={() => {
					tours.saveRecording(name, flag);
					name = '';
					flag = '';
				}}
				title="Save the tour in this browser">save</GhostButton
			>
			<GhostButton onclick={() => tours.cancelRecording()}>cancel</GhostButton>
		</div>
	{:else}
		<div class="dc-tours-actions">
			<GhostButton
				accent
				onclick={() => tours.startRecording()}
				title="Record a tour by clicking elements"
			>
				＋ new tour
			</GhostButton>
			<span
				class="dc-tours-where"
				title={tours.shared
					? 'Kept by the host (e.g. files in the repo), so the team sees them'
					: 'Kept in this browser only'}>{tours.shared ? 'shared' : 'this browser'}</span
			>
		</div>
		<!-- Modelled on the overview's surfaces list: a tour is a row, and opening
		     it lays its steps out underneath, hinged off a rule, so any step is one
		     click away instead of Next, Next, Next. The step playing is lit. -->
		<ul class="dc-tours-list">
			{#each tours.tours as t (t.name)}
				{@const playing = tours.playing?.tour.name === t.name}
				{@const open = openTour === t.name || playing}
				<li class:on={playing}>
					<div class="dc-tours-row">
						<button
							type="button"
							class="dc-tours-tour"
							aria-expanded={open}
							onclick={() => (openTour = openTour === t.name ? null : t.name)}
							title={t.trigger?.flag
								? `Plays to users once when ${t.trigger.flag} is on`
								: 'Show its steps'}
						>
							<span class="dc-tours-bar" aria-hidden="true"></span>
							<span class="dc-tours-name">{t.name}</span>
							{#if t.trigger}<span class="dc-tours-flag">⚑</span>{/if}
							<span class="dc-tours-count">{t.steps.length}</span>
						</button>
						<button
							type="button"
							class="dc-tours-x"
							onclick={() => tours.play(t.name)}
							title="Play from the first step"
							aria-label="Play {t.name}">▶</button
						>
						<button
							type="button"
							class="dc-tours-x"
							onclick={() => tours.remove(t.name)}
							aria-label="Delete {t.name}">✕</button
						>
					</div>
					{#if open}
						<ol class="dc-tours-stops">
							{#each t.steps as s, i (i)}
								{@const here = playing && tours.playing?.step === i}
								<li>
									<button
										type="button"
										class="dc-tours-stop"
										aria-pressed={here}
										aria-current={here ? 'step' : undefined}
										onclick={() => tours.exploreStep(t.name, i)}
										title={s.label || s.text || s.target}
									>
										<span class="dc-tours-stop-n">{i + 1}</span>
										<span class="dc-tours-stop-text">
											<span class="dc-tours-stop-label">{s.label || s.text || 'Untitled step'}</span
											>
											<span class="dc-tours-stop-path"
												>{s.path}{#if s.compare}&nbsp;· before/after{/if}</span
											>
										</span>
									</button>
									{#if here}
										<!-- The step on screen is the one being edited: change it and
										     see the result in place. Each change saves at once. -->
										<div class="dc-tours-edit">
											<textarea
												class="dc-tours-input"
												rows="2"
												value={s.label}
												onchange={(e) =>
													tours.updateStep(t.name, i, { label: e.currentTarget.value })}
												aria-label="Caption for step {i + 1}"
											></textarea>
											{#if tours.switches.length}
												<select
													class="dc-tours-input"
													value={s.compare ?? ''}
													onchange={(e) =>
														tours.updateStep(t.name, i, {
															compare: e.currentTarget.value || undefined
														})}
													aria-label="Before and after for step {i + 1}"
												>
													<option value="">no before/after</option>
													{#each tours.switches as sw (sw.id)}
														<option value={sw.id}>before/after: {sw.label}</option>
													{/each}
												</select>
											{/if}
											<div class="dc-tours-actions">
												<GhostButton
													disabled={i === 0}
													onclick={() => tours.moveStep(t.name, i, -1)}
													title="Move this step earlier">↑</GhostButton
												>
												<GhostButton
													disabled={i === t.steps.length - 1}
													onclick={() => tours.moveStep(t.name, i, 1)}
													title="Move this step later">↓</GhostButton
												>
												<GhostButton
													disabled={nits.borrowed}
													onclick={() => tours.repickStep(t.name, i, nits)}
													title="Point this step at the next element you click; the caption stays"
													>{nits.borrowed ? '… click an element' : 're-pick'}</GhostButton
												>
												<GhostButton
													disabled={nits.borrowed}
													onclick={() => tours.insertStepAfter(t.name, i, nits)}
													title="Add the next element you click as a step after this one"
													>＋ after</GhostButton
												>
												<GhostButton
													onclick={() => tours.deleteStep(t.name, i)}
													title="Delete this step">✕</GhostButton
												>
											</div>
										</div>
									{/if}
								</li>
							{/each}
						</ol>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.dc-tours {
		display: flex;
		flex-direction: column;
		gap: 8px;
		font-family: var(--mono, monospace);
		font-size: 0.7rem;
		color: var(--fg-dim);
	}
	.dc-tours-actions {
		display: flex;
		gap: 4px;
	}
	.dc-tours-input {
		width: 100%;
		box-sizing: border-box;
		font: inherit;
		color: var(--fg);
		background: var(--surface-raised, transparent);
		border: 1px solid var(--border);
		border-radius: 4px;
		padding: 4px 6px;
	}
	.dc-tours-steps,
	.dc-tours-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.dc-tours-steps li,
	.dc-tours-list li {
		display: flex;
		align-items: flex-start;
		gap: 6px;
	}
	.dc-tours-step {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.dc-tours-path {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.6rem;
	}
	.dc-tours-n {
		color: var(--accent);
		min-width: 1.2em;
		padding-top: 4px;
	}
	.dc-tours-name {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.dc-tours-where {
		margin-left: auto;
		align-self: center;
		font-size: 0.6rem;
		text-transform: uppercase;
		letter-spacing: 0.1em;
	}
	.dc-tours-flag {
		color: var(--palette-amber, #fcd34d);
	}
	.dc-tours-list > li {
		display: flex;
		flex-direction: column;
		align-items: stretch;
	}
	.dc-tours-row {
		display: flex;
		align-items: center;
		gap: 2px;
	}
	.dc-tours-tour {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 6px;
		margin: 0 -6px 0 -6px;
		font: inherit;
		color: var(--fg-muted);
		text-align: left;
		background: transparent;
		border: 0;
		border-radius: 4px;
		cursor: pointer;
	}
	.dc-tours-tour:hover {
		background: color-mix(in srgb, var(--fg) 7%, transparent);
	}
	.dc-tours-list li.on .dc-tours-tour {
		color: var(--fg);
		background: color-mix(in srgb, var(--fg) 9%, transparent);
	}
	.dc-tours-bar {
		width: 3px;
		height: 16px;
		flex: none;
		border-radius: 999px;
		background: color-mix(in srgb, var(--accent) 55%, transparent);
	}
	.dc-tours-list li.on .dc-tours-bar {
		background: var(--accent);
		box-shadow: 0 0 8px var(--accent);
	}
	.dc-tours-count {
		font-weight: 600;
		color: var(--fg);
		font-variant-numeric: tabular-nums;
	}
	.dc-tours-stops {
		list-style: none;
		margin: 2px 0 6px 6px;
		padding: 0 0 0 10px;
		border-left: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
		display: flex;
		flex-direction: column;
	}
	/* The tour rows' flex row would otherwise reach these nested items too and
	   put a step's editor beside it instead of under it. */
	.dc-tours-stops > li {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 0;
	}
	.dc-tours-stop {
		width: 100%;
		display: flex;
		align-items: flex-start;
		gap: 8px;
		padding: 4px 6px;
		font: inherit;
		color: var(--fg-muted);
		text-align: left;
		background: transparent;
		border: 0;
		border-radius: 4px;
		cursor: pointer;
	}
	.dc-tours-stop:hover {
		background: color-mix(in srgb, var(--fg) 7%, transparent);
	}
	.dc-tours-stop[aria-pressed='true'] {
		color: var(--fg);
		background: color-mix(in srgb, var(--accent) 14%, transparent);
	}
	.dc-tours-stop-n {
		min-width: 1.2em;
		color: var(--accent);
		font-variant-numeric: tabular-nums;
	}
	.dc-tours-stop-text {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 1px;
	}
	.dc-tours-stop-label {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.dc-tours-stop-path {
		font-size: 0.6rem;
		color: var(--fg-dim);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.dc-tours-edit {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 2px 0 8px 26px;
	}
	.dc-tours-edit textarea {
		resize: vertical;
		font-family: var(--sans, system-ui, sans-serif);
	}
	.dc-tours-x {
		font: inherit;
		color: var(--fg-dim);
		background: transparent;
		border: 0;
		padding: 4px 2px;
		cursor: pointer;
	}
	.dc-tours-x:hover {
		color: var(--fg);
	}
</style>
