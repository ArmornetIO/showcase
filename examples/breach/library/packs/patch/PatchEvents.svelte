<script lang="ts" module>
	export type Status = 'hit' | 'stopped' | 'patched' | 'quiet';
</script>

<script lang="ts">
	// The tool's security events: what came for each device and how it went,
	// then any mitigation that cost the school something and stopped nothing.
	import { Icon } from 'showcase';
	import type { Device } from './patch.gen.js';

	let {
		rows,
		wasted = []
	}: {
		rows: { d: Device; status: Status; text: string; when: string; why: string }[];
		wasted?: string[];
	} = $props();

	const STATUS: Record<Status, string> = { hit: 'Hit', stopped: 'Stopped', patched: 'Patched', quiet: 'Quiet' };
</script>

<ul class="events">
	{#each rows as r (r.d.id)}
		<li class:hit={r.status === 'hit'} class:stopped={r.status === 'stopped'}>
			<span class="ev-icon"><Icon name={r.d.icon} size={15} /></span>
			<div class="ev-body">
				<div class="ev-head">
					<b>{r.d.name}</b>
					<span class="when">{r.when}</span>
					<span class="chip" class:hit={r.status === 'hit'} class:stopped={r.status === 'stopped'}
						>{STATUS[r.status]}</span
					>
				</div>
				<p>{r.text}</p>
				<small>{r.why}</small>
			</div>
		</li>
	{/each}
</ul>
{#each wasted as w (w)}
	<p class="wasted"><Icon name="info" size={13} />{w}</p>
{/each}

<style>
	.events {
		list-style: none;
		margin: 0;
		padding: 0;
		background: var(--c-panel);
	}
	.events li {
		display: flex;
		gap: 10px;
		padding: 10px 14px;
		border-bottom: 1px solid var(--c-line);
	}
	.events li.hit {
		background: color-mix(in srgb, var(--palette-slate) 10%, white);
		box-shadow: inset 3px 0 0 color-mix(in srgb, var(--palette-rose) 55%, black);
	}
	.events li.stopped {
		box-shadow: inset 3px 0 0 color-mix(in srgb, var(--palette-emerald) 80%, black);
	}
	.ev-icon {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 28px;
		height: 28px;
		border-radius: 7px;
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
		color: var(--c-dim);
	}
	.ev-body {
		flex: 1;
		min-width: 0;
	}
	.ev-head {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
	}
	.when {
		color: var(--c-dim);
		font-size: 0.72rem;
	}
	.chip {
		margin-left: auto;
		padding: 1px 8px;
		border-radius: 999px;
		font-size: 0.7rem;
		font-weight: 700;
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
		color: color-mix(in srgb, var(--palette-sky) 55%, black);
	}
	.chip.hit {
		background: color-mix(in srgb, var(--palette-rose) 20%, white);
		color: color-mix(in srgb, var(--palette-rose) 45%, black);
	}
	.chip.stopped {
		background: color-mix(in srgb, var(--palette-green) 20%, white);
		color: color-mix(in srgb, var(--palette-emerald) 50%, black);
	}
	.events p {
		margin: 4px 0 2px;
		line-height: 1.45;
	}
	.events small {
		font-size: 0.72rem;
		font-style: italic;
		color: var(--c-dim);
	}
	.wasted {
		display: flex;
		align-items: flex-start;
		gap: 6px;
		margin: 0;
		padding: 9px 14px;
		border-top: 1px solid var(--c-line);
		background: color-mix(in srgb, var(--palette-slate) 5%, white);
		color: color-mix(in srgb, var(--palette-sky) 55%, black);
		line-height: 1.4;
	}
	.wasted :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
	}
</style>
