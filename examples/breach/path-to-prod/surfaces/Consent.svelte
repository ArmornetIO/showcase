<script lang="ts" module>
	import type { IconName } from 'showcase';

	/** An access request as the engine deals it: never which permissions the
	 *  job needs. */
	export interface AccessShow {
		app: string;
		kind: string;
		icon: IconName;
		job: string;
		perms: { label: string; scope: string }[];
	}
</script>

<script lang="ts">
	// An install or consent screen: everything the app asks for, each a switch.
	// Once installed, each permission says whether the job needed it.
	import { Icon } from 'showcase';

	let {
		item,
		on = $bindable(),
		need,
		locked
	}: {
		item: AccessShow;
		on: boolean[];
		/** Which permissions the job needs, once judged. */
		need?: number[];
		locked: boolean;
	} = $props();

	const flip = (k: number) => !locked && (on = on.map((v, i) => (i === k ? !v : v)));
</script>

<div class="consent">
	<header>
		<span class="icon"><Icon name={item.icon} size={20} /></span>
		<div><b>{item.app}</b><small>{item.kind} · wants access to</small></div>
	</header>
	<ul>
		{#each item.perms as p, k (p.scope)}
			{@const fit = need ? on[k] === need.includes(k) : null}
			<li class:right={fit === true} class:wrong={fit === false}>
				<button type="button" class="row" role="switch" aria-checked={on[k]} disabled={locked} onclick={() => flip(k)}>
					<span><b>{p.label}</b><code>{p.scope}</code></span>
					<i class="switch" class:on={on[k]}></i>
				</button>
			</li>
		{/each}
	</ul>
	<p class="foot"><Icon name="info" size={12} /> {on.filter(Boolean).length} of {item.perms.length} permissions on</p>
</div>

<style>
	.consent {
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-strong);
		background: var(--surface-raised);
		overflow: hidden;
	}
	header {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 14px 16px;
		border-bottom: 1px solid var(--border);
	}
	header div {
		display: flex;
		flex-direction: column;
	}
	header small {
		color: var(--fg-dim);
		font-size: 0.76rem;
	}
	.icon {
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		border-radius: var(--radius-control);
		background: var(--surface-strong);
		color: var(--accent);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li + li {
		border-top: 1px solid var(--border);
	}
	li.right {
		background: color-mix(in srgb, var(--good) 8%, transparent);
	}
	li.wrong {
		background: color-mix(in srgb, var(--bad) 10%, transparent);
	}
	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		width: 100%;
		padding: 11px 16px;
		border: 0;
		background: none;
		color: inherit;
		text-align: left;
		cursor: pointer;
	}
	.row:disabled {
		cursor: default;
	}
	.row span {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	code {
		font-family: var(--mono);
		font-size: 0.72rem;
		color: var(--fg-dim);
	}
	.switch {
		position: relative;
		flex-shrink: 0;
		width: 36px;
		height: 20px;
		border-radius: 999px;
		background: var(--border-strong);
		transition: background 150ms;
	}
	.switch::after {
		content: '';
		position: absolute;
		top: 3px;
		left: 3px;
		width: 14px;
		height: 14px;
		border-radius: 50%;
		background: var(--fg);
		transition: transform 150ms;
	}
	.switch.on {
		background: var(--accent);
	}
	.switch.on::after {
		transform: translateX(16px);
	}
	.foot {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0;
		padding: 9px 16px;
		border-top: 1px solid var(--border);
		font-size: 0.74rem;
		color: var(--fg-dim);
	}
</style>
