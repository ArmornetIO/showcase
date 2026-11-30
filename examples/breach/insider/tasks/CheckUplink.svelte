<script lang="ts">
	// Check the uplink: four connections leaving the office, each with the
	// device that sends it, where it goes, who uses that address, what it is,
	// and a 24-hour strip of when it runs. The hidden program changes from
	// round to round: all night to an unknown address, in working hours to an
	// address one letter off a real one, or through a trusted service from a
	// device with no reason to send. Each decoy shares one of its signals.
	import TaskFrame from './TaskFrame.svelte';
	import { TASK_INFO } from './info.js';
	import type { TaskGameProps, TaskResult } from './types.js';

	let { onfinish, frozen = false, seed = 0 }: TaskGameProps = $props();
	const info = TASK_INFO['check_uplink'];

	/** [start minute, minutes long, size 0–1]. */
	type Burst = [number, number, number];
	interface Conn {
		from: string;
		host: string;
		usedBy: string;
		does: string;
		sent: string;
		bursts: Burst[];
		/** Why it's fine, for the result when it's reported. */
		fine: string;
	}
	const every = (from: number, to: number, step: number, len: number, size: number): Burst[] => {
		const out: Burst[] = [];
		for (let m = from; m < to; m += step) out.push([m, len, size]);
		return out;
	};
	const UNLISTED = 'no service on the list';
	const CLOUD = 'files.hq-cloudvault.com';
	const DECOYS: Record<string, Conn> = {
		website: { from: 'Laptop in Bay B1', host: 'www.harbourline-supply.com', usedBy: UNLISTED, does: 'Web pages someone opened: a supplier’s website', sent: '35 MB', bursts: [[820, 6, 0.5], [835, 4, 0.6], [870, 10, 0.7], [905, 3, 0.4], [940, 8, 0.6]], fine: 'That address isn’t on the list, but it’s a person reading a supplier’s website now and then, not small messages on a steady beat' },
		monitor: { from: 'Monitoring server', host: 'statusloom.io', usedBy: 'Uptime monitor', does: 'Checks that our website is up', sent: '96 KB', bursts: every(10, 1440, 60, 3, 0.25), fine: 'That’s the uptime monitor: a steady beat, but from the monitoring server to an address on the list' },
		backup: { from: 'File server', host: 'vault.tallowmere.net', usedBy: 'Nightly backup', does: 'Copies the day’s files to our backup company', sent: '38 GB', bursts: [[75, 100, 1]], fine: 'That’s the nightly backup: it runs at night, but it’s one big copy from the file server to a service on the list' },
		email: { from: 'Mail server', host: 'relay.postbrook.net', usedBy: 'Email', does: 'The office’s email', sent: '840 MB', bursts: [[490, 8, 0.5], [575, 10, 0.6], [700, 12, 0.7], [845, 9, 0.55], [1000, 10, 0.6], [1080, 6, 0.45]], fine: 'That’s email: busy in working hours, but uneven, from the mail server to a service on the list' },
		cloud: { from: 'Laptop in Bay A2', host: CLOUD, usedBy: 'Cloud storage', does: 'Files staff saved to our cloud storage', sent: '1.4 GB', bursts: [[560, 15, 0.7], [640, 8, 0.5], [760, 20, 0.85], [905, 10, 0.6], [1010, 12, 0.65]], fine: 'That’s a staff laptop saving files to our cloud storage, which is what it’s for' }
	};

	type Kind = 'night' | 'lookalike' | 'trusted';
	const KINDS: Kind[] = ['night', 'lookalike', 'trusted'];
	const SETS: Record<Kind, string[]> = {
		night: ['website', 'backup', 'monitor'],
		lookalike: ['website', 'monitor', 'email'],
		trusted: ['website', 'cloud', 'monitor']
	};
	const NIGHT_HOSTS = ['edge-sync.morrowvane.net', 'api.tessaloop.io', 'status.kelpgate.org'];
	const LAPTOPS = ['Laptop in Bay B3', 'Reception computer', 'Laptop in Bay A2'];
	const ODD_DEVICES = ['Lobby door camera', 'Lobby badge reader'];

	function rng(n: number) {
		let a = (n * 2654435761 + 0x9e3779b9) >>> 0;
		return () => {
			a = (a + 0x6d2b79f5) | 0;
			let t = Math.imul(a ^ (a >>> 15), 1 | a);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}

	const low = (s: string) => s[0].toLowerCase() + s.slice(1);

	function deal(n: number) {
		const r = rng(n * 23 + 9);
		const kind = KINDS[n % KINDS.length];
		const gap = [15, 20][Math.floor(r() * 2)];
		const laptop = LAPTOPS[Math.floor(n / 3) % LAPTOPS.length];
		const small = (count: number) => `${count * 2} KB`;
		let hidden: Conn;
		let win: string;
		let tell: string;
		if (kind === 'night') {
			const host = NIGHT_HOSTS[Math.floor(n / 3) % NIGHT_HOSTS.length];
			const bursts = every(60, 300, gap, 2, 0.2);
			hidden = { from: laptop, host, usedBy: UNLISTED, does: 'Small messages, all the same size', sent: small(bursts.length), bursts, fine: '' };
			tell = `the ${low(laptop)} sending small messages every ${gap} minutes all night to ${host}, an address no service uses`;
			win = `No service uses ${host}, and the ${low(laptop)} sent it a small message every ${gap} minutes all night: that's a hidden program calling home.`;
		} else if (kind === 'lookalike') {
			const host = 'statusl0om.io';
			const bursts = every(540, 1020, gap, 2, 0.2);
			hidden = { from: laptop, host, usedBy: UNLISTED, does: 'Small messages, all the same size', sent: small(bursts.length), bursts, fine: '' };
			tell = `the ${low(laptop)} sending small messages exactly every ${gap} minutes through the working day to ${host}, one letter off statusloom.io`;
			win = `${host} is one letter off statusloom.io (a zero for the o), and the ${low(laptop)} sent it a small message exactly every ${gap} minutes all working day: a hidden program blending in with office hours.`;
		} else {
			const device = ODD_DEVICES[Math.floor(n / 3) % ODD_DEVICES.length];
			const bursts = every(0, 1440, gap * 2, 2, 0.25);
			hidden = { from: device, host: CLOUD, usedBy: 'Cloud storage', does: 'Small files, all the same size', sent: `${(bursts.length * 0.04).toFixed(1)} MB`, bursts, fine: '' };
			tell = `the ${low(device)} sending small files to our cloud storage every ${gap * 2} minutes, day and night`;
			win = `The ${low(device)} has no reason to send files, yet it sent small ones to our cloud storage every ${gap * 2} minutes, day and night: a hidden program hiding inside a service we trust.`;
		}
		const rows = [...SETS[kind].map((k) => DECOYS[k]), hidden];
		for (let i = rows.length - 1; i > 0; i--) {
			const j = Math.floor(r() * (i + 1));
			[rows[i], rows[j]] = [rows[j], rows[i]];
		}
		return { rows, hidden: rows.indexOf(hidden), kind, win, tell };
	}

	let round = $state(0);
	let result = $state<TaskResult | null>(null);
	const d = $derived(deal(seed + round));

	function finish(r: TaskResult) {
		if (result) return;
		result = r;
		onfinish?.(r);
	}
	function again() {
		result = null;
		round++;
	}

	function report(i: number) {
		if (result) return;
		if (i === d.hidden) return finish({ ok: true, line: d.win });
		finish({ ok: false, line: `${d.rows[i].fine}; the hidden program was ${d.tell}.` });
	}

	function onkey(e: KeyboardEvent) {
		// A focused button handles its own Enter and Space; every other key is the game's.
		if (e.target !== e.currentTarget && (e.key === 'Enter' || e.key === ' ')) return;
		const n = Number(e.key);
		if (n >= 1 && n <= 4) {
			report(n - 1);
			e.preventDefault();
		}
	}
</script>

{#key round}
	<TaskFrame
		{info}
		seconds={30}
		keys="1–4 report"
		{frozen}
		{result}
		onexpire={() => finish({ ok: false, line: `Out of time: nobody stopped ${d.tell}.` })}
		onagain={again}
	>
		<!-- The game keeps its own keys, so the board takes focus rather than each piece. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div class="game" role="application" aria-label="Connections leaving the office" tabindex="0" onkeydown={onkey}>
			<div class="head" aria-hidden="true">
				<span>Connection</span>
				<span class="hours"><i>12am</i><i>6am</i><i>noon</i><i>6pm</i><i>12am</i></span>
			</div>
			{#each d.rows as c, i (i)}
				<button type="button" tabindex="-1" class="row" onclick={() => report(i)}>
					<span class="who">
						<span class="host">{c.host}</span>
						<span class="used">From: {c.from} · Used by: {c.usedBy}</span>
						<span class="does">{c.does} · {c.sent} in all</span>
					</span>
					<svg class="strip" viewBox="0 0 240 24" preserveAspectRatio="none" aria-hidden="true">
						<rect class="day" x="0" y="0" width="240" height="24" />
						<rect class="night" x="0" y="0" width="60" height="24" />
						<rect class="night" x="220" y="0" width="20" height="24" />
						{#each c.bursts as [m, len, size], k (k)}
							<rect class="b" x={(m / 1440) * 240} y={24 - (4 + size * 18)} width={Math.max(1.4, (len / 1440) * 240)} height={4 + size * 18} />
						{/each}
					</svg>
					<span class="act">Report to security</span>
				</button>
			{/each}
		</div>
	</TaskFrame>
{/key}

<style>
	.game {
		--night: color-mix(in srgb, var(--palette-indigo) 18%, transparent);
		container-type: inline-size;
		display: grid;
		gap: 5px;
		outline: none;
	}
	.head,
	.row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 190px 128px;
		align-items: center;
		gap: 14px;
		padding: 0 10px;
	}
	.head {
		font-family: var(--mono);
		font-size: 0.62rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-muted);
	}
	.hours {
		display: flex;
		justify-content: space-between;
		padding: 2px 3px;
		border-radius: 2px;
		background: linear-gradient(90deg, var(--night) 25%, transparent 25% 91.7%, var(--night) 91.7%);
		letter-spacing: 0;
		text-transform: none;
	}
	.hours i {
		font-style: normal;
	}
	.row {
		min-height: 62px;
		padding-block: 6px;
		border: 1px solid transparent;
		border-radius: var(--r-sm);
		background: var(--bg-elev);
		color: var(--fg);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.row:hover {
		border-color: var(--palette-red);
	}
	.who {
		display: grid;
		gap: 1px;
		min-width: 0;
	}
	.host {
		font-family: var(--mono);
		font-size: 0.8rem;
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.used {
		font-size: 0.8rem;
		color: var(--fg);
	}
	.does {
		font-size: 0.76rem;
		color: var(--fg-muted);
	}
	.strip {
		display: block;
		width: 100%;
		height: 24px;
	}
	.day {
		fill: color-mix(in srgb, var(--fg) 4%, transparent);
	}
	.night {
		fill: var(--night);
	}
	.b {
		fill: var(--accent);
	}
	.act {
		justify-self: end;
		padding: 6px 10px;
		border: 1px solid color-mix(in srgb, var(--palette-red) 50%, transparent);
		border-radius: 999px;
		font-size: 0.74rem;
		font-weight: 700;
		white-space: nowrap;
	}
	.row:hover .act {
		background: color-mix(in srgb, var(--palette-red) 16%, transparent);
	}

	@container (max-width: 560px) {
		.head span:first-child {
			display: none;
		}
		.head {
			grid-template-columns: 1fr;
		}
		.row {
			grid-template-columns: minmax(0, 1fr);
			gap: 6px;
		}
		.act {
			justify-self: start;
		}
	}
</style>
