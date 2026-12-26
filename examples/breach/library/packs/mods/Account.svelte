<script lang="ts">
	// What Mod or Malware?'s last stage shows: the market listing selling the
	// account, and the account's own settings, with its sign-in log and, once
	// the student locks it down, its security buttons.
	import { Icon } from 'showcase';
	import { MODS, type Cause, type LockStep } from './mods.gen.js';

	let {
		owner,
		cause,
		reveal = false,
		steps,
		order = [],
		locked = false,
		ontoggle
	}: {
		owner: string;
		cause: Cause;
		/** Mark the thief's sign-ins. */
		reveal?: boolean;
		/** The security buttons, once it's time to lock down. */
		steps?: LockStep[];
		order?: string[];
		locked?: boolean;
		ontoggle?: (id: string) => void;
	} = $props();

	const masked = $derived(owner.slice(0, 2) + '•••••' + owner.slice(-2));
</script>

	<div class="browser market">
		<div class="bbar">
			<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
			<span class="url"><Icon name="lock" size={12} />acctdrop.shop/skyforge-isles</span>
		</div>
		<div class="mpage">
			<span class="mlogo">AcctDrop</span>
			<div class="mlist">
				<span class="mart" aria-hidden="true">{owner[0].toUpperCase()}</span>
				<span class="minfo">
					<b>Skyforge Isles account · Level 64 · {masked}</b>
					<span>Frostfang skin + 3 rares · 4,200 Shards · email changeable · instant delivery</span>
					<span class="seller">Seller acc_king · ★ 4.9 (1,204 sales) · listed 3 hours ago</span>
				</span>
				<span class="mprice"
					>$18<span class="mbtns" aria-hidden="true"><i>Buy now</i><i class="ghost">Message seller</i></span></span
				>
			</div>
		</div>
	</div>
	<div class="launcher acct">
		<div class="lbar">
			<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
			<b class="brand"><Icon name="hexagon" size={16} filled />Skyforge Account</b>
			<span class="me">{owner}</span>
		</div>
		<div class="lpage">
			<div class="emailwarn">
				<Icon name="alert-triangle" size={14} />Email change requested to k3str•••@mailbox.example · goes through in 48
				hours
			</div>
			<span class="sub">Recent sign-ins</span>
			<table class="log">
				<thead><tr><th>When</th><th>Device</th><th>Where</th><th>How</th></tr></thead>
				<tbody>
					{#each MODS.market.signins[cause] as r (r.when + r.how)}
						<tr class:odd={reveal ? r.odd : false}
							><td>{r.when}</td><td>{r.device}</td><td>{r.where}</td><td>{r.how}</td></tr
						>
					{/each}
				</tbody>
			</table>
			<p class="nofail">Failed sign-in attempts in the last 30 days: 0</p>
			{#if steps}
				<span class="sub">Security</span>
				<div class="steps">
					{#each steps as s (s.id)}
						{@const n = order.indexOf(s.id)}
						<button
							class="stepbtn"
							type="button"
							class:on={n >= 0}
							class:bad={locked && s.bad && n >= 0}
							class:miss={locked && !!s.need && n < 0}
							disabled={locked}
							aria-pressed={n >= 0}
							onclick={() => ontoggle?.(s.id)}
						>
							<span class="num">{n >= 0 ? n + 1 : ''}</span>
							<span class="st"><b>{s.label}</b><small>{s.detail}</small></span>
						</button>
					{/each}
				</div>
			{/if}
		</div>
	</div>

<style>
	.sub {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}

	/* The game's launcher. */
	.launcher {
		--app-bg: color-mix(in srgb, var(--palette-slate) 10%, black);
		--app-panel: color-mix(in srgb, var(--palette-sky) 20%, black);
		--app-fg: color-mix(in srgb, var(--palette-slate) 20%, white);
		--app-dim: var(--palette-sky);
		--app-line: color-mix(in srgb, var(--palette-sky) 30%, black);
		--app-line-strong: color-mix(in srgb, var(--palette-sky) 45%, black);
		--app-accent: var(--palette-blue);
		border-radius: 12px;
		border: 1px solid var(--border-strong);
		background: var(--app-bg);
		color: var(--app-fg);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		overflow: hidden;
		box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
	}
	.lbar,
	.bbar {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 9px 14px;
		font-size: 0.8rem;
	}
	.lbar {
		background: color-mix(in srgb, var(--palette-slate) 10%, black);
		border-bottom: 1px solid var(--app-line);
	}
	.dots {
		display: flex;
		gap: 6px;
	}
	.dots i {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--palette-indigo) 45%, black);
	}
	.brand {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		letter-spacing: 0.02em;
	}
	.brand :global(svg) {
		color: var(--app-accent);
	}
	.me {
		margin-left: auto;
		color: var(--app-dim);
	}
	.lpage {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 12px 22px 18px;
	}
	.browser {
		--app-fg: color-mix(in srgb, var(--palette-slate) 20%, black);
		--app-dim: color-mix(in srgb, var(--palette-slate) 65%, black);
		--app-line: color-mix(in srgb, var(--palette-slate) 30%, white);
		--app-line-strong: color-mix(in srgb, var(--palette-slate) 75%, white);
		--app-panel: color-mix(in srgb, var(--palette-slate) 15%, white);
		border-radius: 12px;
		border: 1px solid var(--border-strong);
		background: white;
		color: var(--app-fg);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		overflow: hidden;
		box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
	}
	.bbar {
		background: color-mix(in srgb, var(--palette-slate) 20%, white);
		border-bottom: 1px solid var(--app-line);
	}
	.url {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 6px 12px;
		border-radius: 999px;
		background: white;
		font-size: 0.8rem;
		color: color-mix(in srgb, var(--palette-slate) 35%, black);
		flex: 1;
	}
	/* The account market and the account's own settings. */
	.mpage {
		padding: 12px 18px 16px;
	}
	.mlogo {
		font-weight: 900;
		font-size: 1rem;
		color: color-mix(in srgb, var(--palette-purple) 55%, black);
	}
	.mlist {
		display: flex;
		gap: 12px;
		align-items: center;
		margin-top: 10px;
		padding: 12px;
		border-radius: 10px;
		border: 1px solid var(--app-line);
	}
	.mart {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 52px;
		height: 52px;
		border-radius: 10px;
		background: linear-gradient(135deg, var(--palette-blue), color-mix(in srgb, var(--palette-indigo) 75%, black));
		color: white;
		font-weight: 800;
		font-size: 1.3rem;
	}
	.minfo {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 3px;
		min-width: 0;
		font-size: 0.78rem;
		color: var(--app-dim);
	}
	.minfo b {
		color: var(--app-fg);
		font-size: 0.86rem;
	}
	.seller {
		font-size: 0.72rem;
	}
	.mprice {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 6px;
		font-weight: 800;
		font-size: 1.2rem;
	}
	.mbtns {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.mbtns i {
		font-style: normal;
		font-size: 0.7rem;
		font-weight: 700;
		padding: 4px 10px;
		border-radius: 6px;
		background: color-mix(in srgb, var(--palette-purple) 55%, black);
		color: white;
		text-align: center;
	}
	.mbtns i.ghost {
		background: none;
		color: color-mix(in srgb, var(--palette-purple) 55%, black);
		border: 1px solid var(--palette-violet);
	}
	.emailwarn {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 8px 10px;
		border-radius: 8px;
		background: color-mix(in srgb, var(--palette-gold) 16%, transparent);
		color: var(--palette-amber);
		font-size: 0.78rem;
	}
	.emailwarn :global(svg) {
		flex-shrink: 0;
	}
	.log {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.76rem;
	}
	.log th {
		text-align: left;
		font-weight: 600;
		color: var(--app-dim);
		padding: 5px 6px;
		border-bottom: 1px solid var(--app-line);
	}
	.log td {
		padding: 6px;
		border-bottom: 1px solid var(--app-line);
		vertical-align: top;
	}
	.log tr.odd td {
		background: color-mix(in srgb, var(--bad) 10%, transparent);
	}
	.nofail {
		margin: 2px 0 6px;
		font-size: 0.74rem;
		color: var(--app-dim);
	}
	.steps {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 6px;
	}
	.stepbtn {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 9px 10px;
		border-radius: 8px;
		border: 1px solid var(--app-line-strong);
		background: var(--app-panel);
		color: var(--app-fg);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.stepbtn:hover:not(:disabled) {
		border-color: var(--app-accent);
	}
	.stepbtn:disabled {
		cursor: default;
	}
	.stepbtn.on {
		border-color: var(--app-accent);
		background: color-mix(in srgb, var(--app-accent) 14%, var(--app-panel));
	}
	.stepbtn.bad {
		border-color: var(--bad);
		background: color-mix(in srgb, var(--bad) 14%, var(--app-panel));
	}
	.stepbtn.miss {
		border-style: dashed;
		border-color: var(--bad);
	}
	.num {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		border: 1px solid var(--app-line-strong);
		font-size: 0.74rem;
		font-weight: 700;
	}
	.stepbtn.on .num {
		background: var(--app-accent);
		border-color: var(--app-accent);
		color: color-mix(in srgb, var(--palette-sky) 10%, black);
	}
	.st {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.st b {
		font-size: 0.8rem;
	}
	.st small {
		font-size: 0.7rem;
		color: var(--app-dim);
	}

	@container player (max-width: 480px) {
		.steps {
			grid-template-columns: 1fr;
		}
	}
</style>
