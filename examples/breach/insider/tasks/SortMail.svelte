<script lang="ts">
	// Sort the mail: three parcels, each delivered or reported. Today's
	// delivery list is the check: the one parcel nobody ordered is from a
	// sender not on it, a sender spelled wrong, or a free USB stick.
	import { fly } from 'svelte/transition';
	import TaskFrame from './TaskFrame.svelte';
	import { TASK_INFO } from './info.js';
	import type { TaskGameProps, TaskResult } from './types.js';

	let { onfinish, frozen = false, seed = 0 }: TaskGameProps = $props();
	const info = TASK_INFO.sort_mail;

	type Team = 'dev' | 'dc' | 'fac';
	type Shape = 'box' | 'tube' | 'pouch';
	interface Parcel {
		team: Team;
		person: string;
		from: string;
		order: string | null;
		shape: Shape;
		usb?: boolean;
		note?: string;
		/** Set on the parcel nobody ordered. */
		odd?: { missed: string; caught: string };
	}

	const TEAM: Record<Team, string> = { dev: 'Developers', dc: 'Data center', fac: 'Facilities' };
	const PEOPLE: Record<Team, string[]> = {
		dev: ['Rue Calder', 'Juno Hale', 'Theo Brandt'],
		dc: ['Ines Moreau', 'Kai Brennan', 'Arlo Pike'],
		fac: ['Wren Okafor', 'Sol Ferreira', 'Mina Rourke']
	};
	// `twin` is the supplier's name spelled wrong: what a fake label wears.
	const SUPPLIERS: { name: string; twin: string; team: Team; shape: Shape }[] = [
		{ name: 'Brightwell Supply', twin: 'Brightwel Supply', team: 'fac', shape: 'box' },
		{ name: 'Larkspur Office', twin: 'Larkspurr Office', team: 'fac', shape: 'box' },
		{ name: 'Halden Print', twin: 'Haldan Print', team: 'fac', shape: 'tube' },
		{ name: 'Nimbus Parts', twin: 'Nimbuss Parts', team: 'dc', shape: 'box' },
		{ name: 'Pinecrest Cable', twin: 'Pinecrst Cable', team: 'dc', shape: 'tube' },
		{ name: 'Osprey Drives', twin: 'Ospray Drives', team: 'dc', shape: 'pouch' },
		{ name: 'Corvane Systems', twin: 'Corvanne Systems', team: 'dev', shape: 'box' },
		{ name: 'Quillon Labs', twin: 'Quilon Labs', team: 'dev', shape: 'pouch' }
	];
	const STRANGERS = ['Fenwick Trading', 'Dunmore Goods', 'Tallow & Pike'];

	function dealer(n: number) {
		let a = Math.imul(n + 1, 0x9e3779b1) >>> 0;
		return () => {
			a = (a + 0x6d2b79f5) >>> 0;
			let t = Math.imul(a ^ (a >>> 15), a | 1);
			t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}
	const pick = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	function shuffle<T>(r: () => number, xs: readonly T[]): T[] {
		const out = [...xs];
		for (let i = out.length - 1; i > 0; i--) {
			const j = Math.floor(r() * (i + 1));
			[out[i], out[j]] = [out[j], out[i]];
		}
		return out;
	}

	function deal(n: number) {
		const r = dealer(n);
		const sup = shuffle(r, SUPPLIERS);
		const orders = shuffle(r, ['4471', '4508', '4523', '4586', '4612', '4649', '4730', '4795']);
		const real: Parcel[] = sup.slice(0, 2).map((s, i) => ({ team: s.team, person: pick(r, PEOPLE[s.team]), from: s.name, order: orders[i], shape: s.shape }));
		// Two more suppliers are due today but haven't come; a fake label copies one.
		const due = sup.slice(2, 4).map((s, i) => ({ ...s, order: orders[2 + i] }));
		const list = [...real.map((p) => ({ from: p.from, order: p.order! })), ...due.map((d) => ({ from: d.name, order: d.order }))];

		const kind = pick(r, ['stranger', 'twin', 'usb'] as const);
		const team = pick(r, ['dev', 'dc', 'fac'] as Team[]);
		let odd: Parcel;
		if (kind === 'stranger') {
			const from = pick(r, STRANGERS);
			odd = {
				team,
				person: pick(r, PEOPLE[team]),
				from,
				order: orders[6],
				shape: 'box',
				odd: {
					missed: `${from} isn't on today's list, so nobody here ordered that parcel and it should have gone to security.`,
					caught: `Reported. Nobody ordered anything from ${from}: it isn't on today's list.`
				}
			};
		} else if (kind === 'twin') {
			const d = due[0];
			odd = {
				team: d.team,
				person: pick(r, PEOPLE[d.team]),
				from: d.twin,
				order: d.order,
				shape: d.shape,
				odd: {
					missed: `"${d.twin}" is spelled wrong (the real supplier is ${d.name}), so that parcel was a fake and should have gone to security.`,
					caught: `Reported. Nobody ordered anything from "${d.twin}": the real supplier is ${d.name}.`
				}
			};
		} else {
			odd = {
				team,
				person: pick(r, PEOPLE[team]),
				from: 'Unknown sender',
				order: null,
				shape: 'pouch',
				usb: true,
				note: 'FREE USB stick inside! Plug in to claim your prize',
				odd: {
					missed: 'Nobody ordered that free USB stick, and plugging it in could have let in whatever was on it.',
					caught: 'Reported. Nobody ordered a free USB stick, so it went to security without being plugged in.'
				}
			};
		}
		const parcels = [...real];
		parcels.splice(Math.floor(r() * 3), 0, odd);
		list.sort((a, b) => a.from.localeCompare(b.from));
		return { parcels, list, odd };
	}

	let round = $state(0);
	let result = $state<TaskResult | null>(null);
	let at = $state(0);
	let said = $state<string | null>(null);
	const game = $derived(deal(seed * 101 + round));
	const parcel = $derived(game.parcels[at]);

	function finish(r: TaskResult) {
		if (result) return;
		result = r;
		onfinish?.(r);
	}
	function again() {
		result = null;
		at = 0;
		said = null;
		round++;
	}

	function decide(report: boolean) {
		if (result || !parcel) return;
		const p = parcel;
		if (p.odd && !report) return finish({ ok: false, line: p.odd.missed });
		if (!p.odd && report)
			return finish({ ok: false, line: `${p.from}, order ${p.order}, is on today's list, so that parcel was real and could have been delivered.` });
		said = report ? 'Reported to security' : `Delivered to ${TEAM[p.team]}`;
		if (at + 1 < game.parcels.length) {
			at++;
			return;
		}
		finish({ ok: true, line: game.odd.odd!.caught });
	}

	function key(e: KeyboardEvent) {
		const k = e.key.toLowerCase();
		if (k === 'd') decide(false);
		else if (k === 'r') decide(true);
		else return;
		e.preventDefault();
	}
</script>

{#key round}
	<TaskFrame
		{info}
		seconds={30}
		keys="D deliver · R report"
		{frozen}
		{result}
		onexpire={() =>
			finish({
				ok: false,
				line: `Out of time: ${game.parcels.length - at} ${game.parcels.length - at === 1 ? 'parcel is' : 'parcels are'} still on the shelf.`
			})}
		onagain={again}
	>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div class="sort" tabindex="0" role="application" aria-label="Sort the mail" onkeydown={key}>
			<div class="grid">
				<div class="shelf">
					<p class="count">
						PARCEL {at + 1} OF {game.parcels.length}
						{#if said}{#key at}<span class="said" in:fly={{ y: 6, duration: 200 }}>✓ {said}</span>{/key}{/if}
					</p>
					{#key at}
						<div class="parcel {parcel.shape}" class:lump={parcel.usb} in:fly={{ x: -90, duration: 280 }}>
							{#if parcel.usb}
								<svg class="usb" viewBox="0 0 60 26" aria-hidden="true">
									<rect x="1" y="4" width="42" height="18" rx="4" />
									<rect x="43" y="8" width="15" height="10" rx="1.5" />
								</svg>
							{/if}
							<dl class="label">
								<dt>TO</dt>
								<dd><b>{TEAM[parcel.team]}</b><small>{parcel.person}</small></dd>
								<dt>FROM</dt>
								<dd>{parcel.from}</dd>
								<dt>ORDER NO.</dt>
								<dd class="mono">{parcel.order ?? 'none'}</dd>
							</dl>
							{#if parcel.note}<p class="note">{parcel.note}</p>{/if}
						</div>
					{/key}
					<div class="plank" aria-hidden="true"></div>
				</div>

				<aside class="list" aria-label="Today's deliveries">
					<p class="head">TODAY'S DELIVERIES</p>
					<ul>
						{#each game.list as row (row.order)}
							<li><span>{row.from}</span><span class="mono">Order {row.order}</span></li>
						{/each}
					</ul>
				</aside>

				<div class="acts">
					<button type="button" class="act deliver" onclick={() => decide(false)}><kbd>D</kbd>Deliver to {TEAM[parcel.team]}</button>
					<button type="button" class="act report" onclick={() => decide(true)}><kbd>R</kbd>Report to security</button>
				</div>
			</div>
		</div>
	</TaskFrame>
{/key}

<style>
	.sort {
		container-type: inline-size;
		height: 100%;
		border-radius: var(--r-sm);
		outline: none;
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 210px;
		grid-template-rows: minmax(0, 1fr) auto;
		gap: 14px 16px;
		height: 100%;
	}
	.mono {
		font-family: var(--mono);
	}

	.shelf {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		justify-items: center;
		min-height: 200px;
	}
	.count {
		justify-self: start;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 12px;
		margin: 0;
		font-family: var(--mono);
		font-size: var(--t-micro);
		letter-spacing: 0.16em;
		color: var(--fg-muted);
	}
	.said {
		color: var(--accent);
		letter-spacing: 0.04em;
	}

	/* The parcel is drawn in CSS; only the label carries what matters. */
	.parcel {
		position: relative;
		align-self: end;
		display: grid;
		place-items: center;
		width: min(330px, 100%);
		margin-top: 10px;
		padding: 22px 26px;
		border-radius: 6px;
		box-shadow: 0 10px 18px rgba(0, 0, 0, 0.45);
	}
	.parcel.box {
		min-height: 160px;
		background:
			linear-gradient(90deg, transparent 46%, rgba(255, 236, 190, 0.32) 46% 54%, transparent 54%),
			linear-gradient(180deg, #a07a4a, #86643a);
	}
	.parcel.tube {
		min-height: 128px;
		border-radius: 64px;
		background:
			linear-gradient(90deg, #51463a 0 18px, transparent 18px calc(100% - 18px), #51463a calc(100% - 18px)),
			linear-gradient(180deg, #8d8578, #c2b8a6 45%, #8a8172);
	}
	.parcel.pouch {
		min-height: 150px;
		border-radius: 10px;
		background:
			radial-gradient(circle at 6px 6px, rgba(255, 255, 255, 0.16) 2.5px, transparent 3px) 0 0 / 12px 12px,
			linear-gradient(180deg, #d9c48e, #c4ad73);
	}
	/* The stick shows through the padding, beside the label, not under it. */
	.parcel.lump {
		justify-items: start;
	}
	.label {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 3px 12px;
		width: min(240px, 100%);
		margin: 0;
		padding: 10px 12px;
		border-radius: 3px;
		background: #f4f1e8;
		color: #1d2226;
		font-size: 0.85rem;
		box-shadow: 0 1px 0 rgba(0, 0, 0, 0.25);
		transform: rotate(-1.2deg);
	}
	.label dt {
		padding-top: 2px;
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.12em;
		color: #6a6f72;
	}
	.label dd {
		margin: 0;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.label b {
		display: block;
		font-family: var(--sans-brand);
		font-size: 1rem;
		font-weight: 800;
		text-transform: uppercase;
	}
	.label small {
		color: #4a5054;
	}
	.usb {
		position: absolute;
		top: 50%;
		right: 2px;
		width: 70px;
		fill: rgba(95, 72, 34, 0.38);
		stroke: rgba(60, 44, 18, 0.7);
		stroke-width: 2;
		transform: translateY(-50%) rotate(-78deg);
		filter: drop-shadow(1px 2px 0 rgba(255, 245, 210, 0.35));
	}
	.note {
		max-width: 220px;
		margin: 10px 0 0 -8px;
		padding: 6px 8px;
		background: #fde68a;
		color: #3b2f0b;
		font-size: 0.72rem;
		font-weight: 700;
		line-height: 1.25;
		transform: rotate(-4deg);
		box-shadow: 0 4px 8px rgba(0, 0, 0, 0.35);
	}
	.plank {
		width: 100%;
		height: 8px;
		margin-top: 4px;
		border-radius: 2px;
		background: linear-gradient(180deg, #5b6670, #363d44);
		box-shadow: 0 6px 12px rgba(0, 0, 0, 0.4);
	}

	.list {
		align-self: start;
		padding: 12px 14px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-sm);
		background: color-mix(in srgb, var(--bg-elev) 85%, transparent);
	}
	.head {
		margin: 0 0 10px;
		font-family: var(--mono);
		font-size: var(--t-micro);
		letter-spacing: 0.16em;
		color: var(--accent);
	}
	.list ul {
		display: grid;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.list li {
		display: grid;
		gap: 1px;
		font-size: var(--t-body);
	}
	.list li .mono {
		font-size: var(--t-micro);
		color: var(--fg-muted);
	}

	.acts {
		grid-column: 1 / -1;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
	}
	.act {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		min-height: 48px;
		padding: 6px 12px;
		border: 1px solid;
		border-radius: var(--r-sm);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		touch-action: manipulation;
	}
	.act.deliver {
		border-color: color-mix(in srgb, var(--accent) 55%, transparent);
		background: color-mix(in srgb, var(--accent) 12%, transparent);
		color: var(--accent);
	}
	.act.report {
		border-color: color-mix(in srgb, var(--palette-amber) 55%, transparent);
		background: color-mix(in srgb, var(--palette-amber) 10%, transparent);
		color: var(--palette-amber);
	}
	.act:hover,
	.act:focus-visible {
		outline: none;
		border-color: currentColor;
	}
	kbd {
		display: inline-grid;
		place-items: center;
		min-width: 20px;
		height: 20px;
		border: 1px solid currentColor;
		border-radius: 4px;
		font-family: var(--mono);
		font-size: var(--t-micro);
		font-weight: 400;
		opacity: 0.6;
	}

	@container (max-width: 520px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto auto auto;
		}
		.list {
			order: -1;
			padding: 8px 10px;
		}
		.list ul {
			grid-template-columns: 1fr 1fr;
			gap: 6px 10px;
		}
		.list li {
			font-size: var(--t-small);
		}
		.acts {
			grid-template-columns: 1fr;
		}
		kbd {
			display: none;
		}
	}
</style>
