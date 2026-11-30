<script lang="ts">
	// Swap a failed drive: eight drives, two amber lights, and serials that
	// differ from the ticket's by a single character, so only the exact serial
	// will do. Once the right drive is out it still holds data, so where it
	// goes is the second half of the job.
	import TaskFrame from './TaskFrame.svelte';
	import { TASK_INFO } from './info.js';
	import type { TaskGameProps, TaskResult } from './types.js';

	let { onfinish, frozen = false, seed = 0 }: TaskGameProps = $props();
	const info = TASK_INFO['swap_drive'];

	interface Drive {
		serial: string;
		failed: boolean;
	}
	const BINS = [
		{ key: 'shred', label: 'Locked shred bin', note: 'Shredded here, on site' },
		{ key: 'vendor', label: 'Send back to the vendor', note: 'For a free replacement' },
		{ key: 'ewaste', label: 'E-waste recycling', note: 'Collected with old electronics' },
		{ key: 'spare', label: 'Keep as a spare', note: 'In the spares drawer' }
	] as const;
	const CHARS = 'ACDEFHJKLMNPRTUVWXY34679';

	function rng(n: number) {
		let a = (n * 2654435761 + 0x9e3779b9) >>> 0;
		return () => {
			a = (a + 0x6d2b79f5) | 0;
			let t = Math.imul(a ^ (a >>> 15), 1 | a);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}

	function deal(n: number) {
		const r = rng(n * 7 + 3);
		const pick = (k: number) => Math.floor(r() * k);
		const serialOf = () => {
			let s = '';
			for (let i = 0; i < 4; i++) s += CHARS[pick(CHARS.length)];
			return `${s}-${1000 + pick(9000)}`;
		};
		const serial = serialOf();
		const used = new Set([serial]);
		// One character changed, letter for letter or digit for digit, never at the same spot twice.
		const spots = [0, 1, 2, 3, 5, 6, 7, 8].sort(() => r() - 0.5);
		const nearMiss = () => {
			for (;;) {
				const at = spots.pop() ?? pick(4);
				const pool = at < 4 ? CHARS.slice(0, 19) : '0123456789';
				let c = pool[pick(pool.length)];
				if (c === serial[at]) c = pool[(pool.indexOf(c) + 1) % pool.length];
				const out = serial.slice(0, at) + c + serial.slice(at + 1);
				if (!used.has(out)) return used.add(out), out;
			}
		};
		const drives: Drive[] = Array.from({ length: 8 }, () => ({ serial: serialOf(), failed: false }));
		const [target, amber, ...greens] = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => r() - 0.5);
		drives[target] = { serial, failed: true };
		drives[amber] = { serial: nearMiss(), failed: true };
		// One or two healthy drives one character off as well.
		for (const g of greens.slice(0, 1 + (n % 2))) drives[g] = { serial: nearMiss(), failed: false };
		return { serial, drives, target, ticket: 4100 + pick(800) };
	}

	/** Where a serial differs from the ticket's, in words: "8 where the ticket has 2". */
	function diff(a: string, b: string) {
		const i = [...a].findIndex((c, k) => c !== b[k]);
		return i < 0 ? '' : `${a[i]} where the ticket has ${b[i]}`;
	}

	let round = $state(0);
	let result = $state<TaskResult | null>(null);
	let pulled = $state(-1);
	const d = $derived(deal(seed + round));

	function finish(r: TaskResult) {
		if (result) return;
		result = r;
		onfinish?.(r);
	}
	function again() {
		result = null;
		pulled = -1;
		round++;
	}

	function pull(i: number) {
		if (result || pulled >= 0) return;
		const dr = d.drives[i];
		if (i === d.target) return void (pulled = i);
		const bay = `Bay ${i + 1}`;
		const near = diff(dr.serial, d.serial);
		const oneOff = [...dr.serial].filter((c, k) => c !== d.serial[k]).length === 1;
		if (dr.failed) return finish({ ok: false, line: `${bay}'s serial ${dr.serial} has ${near}: its light is amber too, so report it on a new ticket, but this ticket is for ${d.serial}.` });
		if (oneOff) return finish({ ok: false, line: `${bay}'s serial ${dr.serial} has ${near}, and its light was green: you pulled a working drive.` });
		finish({ ok: false, line: `${bay} had a green light and a different serial: it was working fine, and pulling it can take the server down.` });
	}

	function bin(k: (typeof BINS)[number]['key']) {
		if (result || pulled < 0) return;
		const lines: Record<typeof k, TaskResult> = {
			shred: { ok: true, line: `Bay ${pulled + 1} matched the ticket exactly, and the old drive is in the locked shred bin, so its data never leaves the building.` },
			vendor: { ok: false, line: "Sending it back puts the build server's data in the vendor's hands, which is why careful companies pay to keep failed drives and shred them on site." },
			ewaste: { ok: false, line: "Recyclers don't wipe drives, so the build server's data would leave with the old electronics for anyone to read." },
			spare: { ok: false, line: "A failed drive is no use as a spare, and in a drawer it still holds the build server's data where nobody keeps track of it." }
		};
		finish(lines[k]);
	}

	function onkey(e: KeyboardEvent) {
		// A focused button handles its own Enter and Space; every other key is the game's.
		if (e.target !== e.currentTarget && (e.key === 'Enter' || e.key === ' ')) return;
		const n = Number(e.key);
		if (pulled < 0 && n >= 1 && n <= 8) pull(n - 1);
		else if (pulled >= 0 && n >= 1 && n <= 4) bin(BINS[n - 1].key);
		else return;
		e.preventDefault();
	}
</script>

{#key round}
	<TaskFrame
		{info}
		seconds={30}
		keys={pulled < 0 ? '1–8 pull a drive' : '1–4 pick where it goes'}
		{frozen}
		{result}
		onexpire={() => finish({ ok: false, line: 'Out of time: the failed drive is still in the rack.' })}
		onagain={again}
	>
		<!-- The game keeps its own keys, so the board takes focus rather than each piece. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div class="game" role="application" aria-label="Drive rack" tabindex="0" onkeydown={onkey}>
			<p class="ticket">
				<span class="tk">Ticket #{d.ticket}</span>
				<span>Replace the failed drive</span>
				<span>Serial <b>{d.serial}</b></span>
			</p>

			<div class="rack">
				{#each d.drives as dr, i (i)}
					<button
						type="button"
						tabindex="-1"
						class="bay"
						class:out={pulled === i}
						disabled={pulled >= 0}
						aria-label="Bay {i + 1}, {dr.failed ? 'amber' : 'green'} light, serial {dr.serial}"
						onclick={() => pull(i)}
					>
						<span class="bay-n">Bay {i + 1}</span>
						{#if pulled === i}
							<span class="slot">pulled</span>
						{:else}
							<span class="sled">
								<i class="led" class:fault={dr.failed}></i>
								<span class="sticker">{dr.serial}</span>
							</span>
						{/if}
					</button>
				{/each}
			</div>

			{#if pulled >= 0}
				<div class="bins">
					<p>Old drive <b>{d.serial}</b> is out. Where does it go now?</p>
					<div class="row">
						{#each BINS as b, i (b.key)}
							<button type="button" tabindex="-1" class="bin" onclick={() => bin(b.key)}>
								<span class="k">{i + 1}</span>
								<span class="lb">{b.label}</span>
								<span class="nt">{b.note}</span>
							</button>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	</TaskFrame>
{/key}

<style>
	.game {
		container-type: inline-size;
		display: grid;
		gap: 14px;
		outline: none;
	}
	.ticket {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 14px;
		margin: 0;
		padding: 8px 12px;
		border-left: 3px solid var(--accent);
		background: var(--bg-elev);
		font-size: 0.9rem;
	}
	.tk {
		font-family: var(--mono);
		font-size: 0.75rem;
		color: var(--fg-muted);
	}
	.ticket b {
		font-family: var(--mono);
		font-size: 1.05rem;
		color: var(--accent);
		white-space: nowrap;
	}

	.rack {
		display: grid;
		grid-template-columns: repeat(8, minmax(0, 1fr));
		gap: 6px;
		padding: 10px;
		border-radius: 6px;
		background: linear-gradient(#1b1f25, #121519);
		box-shadow:
			inset 0 0 0 1px rgba(255, 255, 255, 0.06),
			inset 0 2px 10px rgba(0, 0, 0, 0.6);
	}
	.bay {
		display: grid;
		grid-template-rows: auto 1fr;
		gap: 4px;
		min-height: 150px;
		padding: 6px 3px;
		border: 1px solid rgba(0, 0, 0, 0.6);
		border-radius: 4px;
		background: #0b0d10;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	.bay:disabled {
		cursor: default;
	}
	.bay:not(:disabled):hover .sled {
		filter: brightness(1.2);
	}
	.bay-n {
		font-family: var(--mono);
		font-size: 0.68rem;
		color: #8a949e;
	}
	.sled {
		position: relative;
		display: grid;
		align-content: center;
		justify-items: center;
		padding: 22px 2px 18px;
		border-radius: 3px;
		background:
			linear-gradient(transparent calc(100% - 12px), #5b636d calc(100% - 12px)),
			repeating-linear-gradient(0deg, #353b43 0 2px, #262b31 2px 5px);
	}
	.led {
		position: absolute;
		top: 7px;
		left: 50%;
		width: 11px;
		height: 11px;
		margin-left: -5.5px;
		border-radius: 50%;
		background: var(--palette-green);
		box-shadow: 0 0 6px var(--palette-green);
	}
	.led.fault {
		background: var(--palette-gold, #f59e0b);
		box-shadow: 0 0 10px var(--palette-gold, #f59e0b);
		animation: blink 0.9s steps(2, jump-none) infinite;
	}
	@keyframes blink {
		to {
			opacity: 0.45;
		}
	}
	.sticker {
		max-width: 100%;
		padding: 3px 2px;
		border-radius: 2px;
		background: #e9ece6;
		color: #15181c;
		font-family: var(--mono);
		font-size: 0.7rem;
		font-weight: 700;
		overflow-wrap: anywhere;
		text-align: center;
	}
	.slot {
		display: grid;
		place-items: center;
		border: 1px dashed var(--border-strong);
		border-radius: 3px;
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-muted);
	}

	.bins p {
		margin: 0 0 8px;
		font-size: 0.92rem;
	}
	.bins b {
		font-family: var(--mono);
	}
	.bins .row {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
	}
	.bin {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0 8px;
		align-items: center;
		min-height: 48px;
		padding: 8px 12px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-sm);
		background: var(--bg-elev);
		color: var(--fg);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.bin:hover {
		border-color: var(--accent);
	}
	.k {
		grid-row: span 2;
		font-family: var(--mono);
		font-size: 0.7rem;
		color: var(--fg-muted);
	}
	.lb {
		font-weight: 700;
		font-size: 0.9rem;
	}
	.nt {
		font-size: 0.74rem;
		color: var(--fg-muted);
	}

	@container (max-width: 520px) {
		.rack {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.bay {
			min-height: 120px;
		}
		.bins .row {
			grid-template-columns: 1fr;
		}
	}
</style>
