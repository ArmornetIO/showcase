<script lang="ts">
	// Picking the plan, on a made-up tablet's Settings app laid out like the
	// backup screen a student will really meet. Day 2 shows what day 1 cost
	// beside each file.
	import { Icon } from 'showcase';
	import Tablet from './Tablet.svelte';
	import FileThumb from './FileThumb.svelte';
	import { BACKUP, type FileKind, type PlanId } from './backup.gen.js';

	const { files: FILES, plans: PLANS, tablet: TABLET } = BACKUP;

	let {
		day,
		plans = $bindable(),
		updates = $bindable(),
		firstGone
	}: {
		day: number;
		plans: Record<FileKind, PlanId>;
		updates: boolean;
		/** Which accident took each file on day 1, by index into the day. */
		firstGone: Partial<Record<FileKind, number>>;
	} = $props();

	// Scenery: the rest of the Settings app, so the backup pane sits where it
	// would on a real tablet.
	const SIDEBAR = [
		{ icon: 'globe', label: 'Wi-Fi', color: 'var(--palette-blue)' },
		{ icon: 'bell', label: 'Notifications', color: 'var(--palette-violet)' },
		{ icon: 'save', label: 'Backup & updates', color: 'var(--palette-teal)', on: true },
		{ icon: 'clock', label: 'Screen time', color: 'var(--palette-amber)' },
		{ icon: 'lock', label: 'Privacy', color: 'var(--palette-slate)' }
	] as const;
</script>

<Tablet>
	<div class="settings">
		<nav class="side" aria-hidden="true">
			<b class="side-title">Settings</b>
			{#each SIDEBAR as item (item.label)}
				<span class="item" class:on={'on' in item}
					><i style:--i={item.color}><Icon name={item.icon} size={13} /></i>{item.label}</span
				>
			{/each}
		</nav>
		<div class="pane">
			<h3>Backup & updates</h3>
			<div class="group">
				<div class="row">
					<span class="text">
						<b>Automatic updates</b>
						<small>
							{updates ? `${TABLET} OS 6.2 · up to date` : `${TABLET} OS 6.1 · an update is waiting`}
						</small>
					</span>
					<button
						class="switch"
						class:on={updates}
						role="switch"
						aria-checked={updates}
						aria-label="Automatic updates"
						onclick={() => (updates = !updates)}><i></i></button
					>
				</div>
			</div>
			<span class="group-label">Back up my stuff</span>
			<div class="group">
				{#each FILES as f (f.id)}
					<div class="file">
						<div class="head">
							<FileThumb kind={f.id} color={f.color} />
							<span class="text"><b>{f.name}</b><small>{f.app} · {f.detail}</small></span>
							{#if day === 2}
								<span class="tag" class:lost={firstGone[f.id] !== undefined}
									>{firstGone[f.id] !== undefined ? 'Lost on day 1' : 'Made it'}</span
								>
							{/if}
						</div>
						<div class="chips" role="radiogroup" aria-label="Backup for {f.name}">
							{#each PLANS as p (p.id)}
								<button
									class="chip"
									class:sel={plans[f.id] === p.id}
									role="radio"
									aria-checked={plans[f.id] === p.id}
									onclick={() => (plans[f.id] = p.id)}
									title={p.detail}
								>
									<Icon name={p.icon} size={22} />
									<span>{p.label}</span>
								</button>
							{/each}
						</div>
					</div>
				{/each}
			</div>
		</div>
	</div>
</Tablet>

<style>
	.settings {
		display: grid;
		grid-template-columns: 150px minmax(0, 1fr);
		min-height: 470px;
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 8px 8px 12px;
		border-right: 1px solid var(--dev-line);
		background: var(--dev-side);
	}
	.side-title {
		padding: 4px 8px 10px;
		font-size: 1.1rem;
	}
	.item {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 7px 8px;
		border-radius: 8px;
		font-size: 0.8rem;
		color: var(--dev-soft);
	}
	.item i {
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border-radius: 6px;
		background: color-mix(in srgb, var(--i) 85%, black);
		color: var(--dev-white);
	}
	.item.on {
		background: var(--dev-accent-soft);
		color: var(--dev-accent-ink);
		font-weight: 600;
	}
	.pane {
		padding: 10px 16px 16px;
		min-width: 0;
	}
	.pane h3 {
		margin: 2px 0 12px;
		font-size: 1.2rem;
	}
	.group-label {
		display: block;
		margin: 16px 4px 6px;
		font-size: 0.72rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--dev-muted);
	}
	.group {
		border-radius: 12px;
		background: var(--dev-white);
		border: 1px solid var(--dev-line);
	}
	.row {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 14px;
	}
	.text {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.text b {
		font-size: 0.9rem;
	}
	.text small {
		font-size: 0.74rem;
		color: var(--dev-muted);
	}
	.switch {
		position: relative;
		flex-shrink: 0;
		width: 56px;
		height: 32px;
		border-radius: 999px;
		border: 0;
		background: var(--dev-off);
		cursor: pointer;
		transition: background 0.2s;
	}
	.switch i {
		position: absolute;
		top: 3px;
		left: 3px;
		width: 26px;
		height: 26px;
		border-radius: 50%;
		background: var(--dev-white);
		box-shadow: 0 1px 3px color-mix(in srgb, black 30%, transparent);
		transition: transform 0.2s;
	}
	.switch.on {
		background: var(--dev-accent);
	}
	.switch.on i {
		transform: translateX(24px);
	}
	.switch:focus-visible,
	.chip:focus-visible {
		outline: 2px solid var(--dev-accent);
		outline-offset: 2px;
	}
	.file {
		display: flex;
		flex-direction: column;
		gap: 9px;
		padding: 12px 14px;
	}
	.file + .file {
		border-top: 1px solid var(--dev-line);
	}
	.head {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.tag {
		flex-shrink: 0;
		padding: 3px 8px;
		border-radius: 999px;
		font-size: 0.7rem;
		font-weight: 600;
		background: color-mix(in srgb, var(--good) 22%, white);
		color: color-mix(in srgb, var(--good) 45%, black);
	}
	.tag.lost {
		background: color-mix(in srgb, var(--bad) 18%, white);
		color: color-mix(in srgb, var(--bad) 55%, black);
	}
	.chips {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 6px;
	}
	.chip {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4px;
		min-height: 62px;
		padding: 7px 4px;
		border-radius: 10px;
		border: 1.5px solid var(--dev-line);
		background: var(--dev-side);
		color: var(--dev-soft);
		font: inherit;
		font-size: 0.74rem;
		line-height: 1.15;
		text-align: center;
		cursor: pointer;
	}
	.chip:hover {
		border-color: color-mix(in srgb, var(--dev-accent) 45%, white);
	}
	.chip.sel {
		border-color: var(--dev-accent);
		background: var(--dev-accent-soft);
		color: var(--dev-accent-ink);
		font-weight: 600;
	}
	@container player (max-width: 560px) {
		.settings {
			grid-template-columns: 1fr;
		}
		.side {
			display: none;
		}
		.chips {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
