<script lang="ts">
	// Friday's lock screen, dark, the way a phone looks first thing: what
	// Monday's settings let through shows up as notifications, beside the
	// recovery-service scam or the fake support DM waiting for a reply.
	import { Icon } from 'showcase';
	import type { Outcome } from './week.js';
	import { LOCKEDOUT, type Level, type RecoveryId, type Week } from './lockedout.gen.js';

	let { week, out, recovery, attack }: { week: Week; out: Outcome; recovery: RecoveryId; attack: Level } = $props();

	const parentWho = $derived(
		week.recovery.find((r) => r.id === 'parent')?.detail.includes('dad') ? 'Dad' : 'Mom'
	);
	const inboxApp = $derived(week.recovery.find((r) => r.id === recovery)?.label.includes('lumenmail') ? 'Lumen Mail' : 'Pine Mail');

	interface Notif {
		app: string;
		title: string;
		body: string;
		time: string;
		tone: string;
	}
	const notifs = $derived.by<Notif[]>(() => {
		const a = LOCKEDOUT.attacks[attack];
		const list: Notif[] = [];
		if (out.inside) {
			list.push({
				app: week.brand,
				title: 'You’ve been signed out',
				body: 'Your password was changed. Sign in again to keep using your account.',
				time: '6:41 AM',
				tone: week.color
			});
			if (out.alertReaches)
				list.push(
					recovery === 'parent'
						? {
								app: 'Messages',
								title: parentWho,
								body: `Did you change something on your ${week.brand} account? I got an email saying the recovery email changed. Forwarding it to you.`,
								time: '6:50 AM',
								tone: 'color-mix(in srgb, var(--palette-green) 85%, black)'
							}
						: {
								app: inboxApp,
								title: `${week.brand} account`,
								body: 'Your recovery email was changed. Wasn’t you? Tap “This wasn’t me” to undo it.',
								time: '6:44 AM',
								tone: 'color-mix(in srgb, var(--palette-sky) 75%, black)'
							}
				);
		} else {
			list.push({
				app: week.brand,
				title: 'Sign-in blocked',
				body: `Someone entered your password from ${a.place}. Two-step stopped them.`,
				time: '6:41 AM',
				tone: week.color
			});
		}
		list.push({
			app: LOCKEDOUT.dmApp,
			title: out.inside ? week.scam.name : week.support.name,
			body: out.inside ? week.scam.text : week.support.text,
			time: '6:58 AM',
			tone: 'var(--palette-gold)'
		});
		list.push({
			app: 'Northfield High',
			title: 'Reminder',
			body: 'Chemistry quiz 2nd period. Bring a calculator.',
			time: '6:30 AM',
			tone: 'color-mix(in srgb, var(--palette-sky) 75%, black)'
		});
		// Newest first, the way a lock screen stacks them.
		return list.sort((x, y) => y.time.localeCompare(x.time));
	});
</script>

<div class="phone">
	<div class="status" aria-hidden="true">
		<span>{out.sim ? 'No Service' : 'Northtel'}</span>
		<span class="sys">
			<Icon name="wifi" size={13} />
			<Icon name="battery" size={17} />
		</span>
	</div>
	<div class="clock">
		<small>Friday, March 13</small>
		<b>7:02</b>
	</div>
	<div class="notifs">
		{#each notifs as n (n.app + n.title)}
			<div class="notif">
				<div class="n-top">
					<span class="n-icon" style:background={n.tone}>{n.app[0]}</span>
					<span>{n.app}</span>
					<small>{n.time}</small>
				</div>
				<b>{n.title}</b>
				<p>{n.body}</p>
			</div>
		{/each}
	</div>
</div>

<style>
	.phone {
		max-width: 360px;
		margin: 0 auto;
		padding: 0 14px 22px;
		border-radius: 32px;
		border: 1px solid var(--border-strong);
		background: linear-gradient(180deg, color-mix(in srgb, var(--palette-indigo) 25%, black), color-mix(in srgb, var(--palette-indigo) 10%, black) 60%);
		color: color-mix(in srgb, var(--palette-slate) 10%, white);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
	}
	.status {
		display: flex;
		justify-content: space-between;
		padding: 12px 10px 0;
		font-size: 0.78rem;
		font-weight: 600;
	}
	.sys {
		display: flex;
		gap: 6px;
		align-items: center;
	}
	.clock {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 18px 0 16px;
	}
	.clock small {
		font-size: 0.86rem;
		opacity: 0.85;
	}
	.clock b {
		font-size: 3.6rem;
		font-weight: 600;
		line-height: 1;
	}
	.notifs {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.notif {
		padding: 10px 12px;
		border-radius: 16px;
		background: rgba(255, 255, 255, 0.12);
		backdrop-filter: blur(8px);
		font-size: 0.82rem;
	}
	.n-top {
		display: flex;
		align-items: center;
		gap: 7px;
		margin-bottom: 4px;
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		opacity: 0.85;
	}
	.n-top small {
		margin-left: auto;
		text-transform: none;
	}
	.n-icon {
		display: grid;
		place-items: center;
		width: 18px;
		height: 18px;
		border-radius: 5px;
		color: white;
		font-size: 0.66rem;
		font-weight: 800;
	}
	.notif p {
		margin: 2px 0 0;
		line-height: 1.35;
		opacity: 0.92;
	}
</style>
