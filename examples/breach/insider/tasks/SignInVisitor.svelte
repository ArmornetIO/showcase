<script lang="ts">
	// Sign in a visitor: three visitors, each set beside today's list. One on
	// the list is signed in for their host to meet; anyone not on it (a name
	// nobody listed, a visit booked for another day, someone tagging along
	// with a signed-in visitor) waits while their host is called.
	import { fly } from 'svelte/transition';
	import { Figure } from 'showcase';
	import { randomLook, resolve } from '../../internal/appearance.js';
	import TaskFrame from './TaskFrame.svelte';
	import { TASK_INFO } from './info.js';
	import type { TaskGameProps, TaskResult } from './types.js';

	let { onfinish, frozen = false, seed = 0 }: TaskGameProps = $props();
	const info = TASK_INFO.greet_visitor;

	type Kind = 'ok' | 'stranger' | 'early' | 'tail';
	interface Visitor {
		kind: Kind;
		name: string;
		company: string;
		/** Who they say they're here to see; for a tail, who they're with. */
		seeing: string;
		hello: string;
		/** The host to call. */
		host: string;
		/** For a tail, the visitor they walked in with. */
		lead?: string;
	}
	interface Row {
		name: string;
		company: string;
		host: string;
	}

	const STAFF = ['Ines Moreau', 'Theo Brandt', 'Rue Calder', 'Wren Okafor', 'Juno Hale', 'Kai Brennan'];
	const GUESTS: [string, string][] = [
		['Dana Pike', 'Larkspur Freight'],
		['Omar Lindqvist', 'Fenwick Couriers'],
		['Priya Hollis', 'Tidewater Audit'],
		['Felix Arden', 'Bramble Design'],
		['Noor Castell', 'Ridgeway Legal'],
		['Tomas Quill', 'Northfold Hiring'],
		['Esme Varga', 'Copperline Catering'],
		['Hugo Stroud', 'Saltmarsh Insurance'],
		['Lena Marsh', 'Glasswing Media']
	];
	const first = (n: string) => n.split(' ')[0];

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
		const guests = shuffle(r, GUESTS);
		const kinds: Kind[] = ['ok', 'ok', 'ok'];
		// One visitor in most shifts isn't on the list; now and then all three are.
		if (r() >= 0.2) {
			const kind = pick(r, ['stranger', 'early', 'tail'] as const);
			// Someone can only tag along behind a visitor who was just signed in.
			kinds[kind === 'tail' ? 1 + Math.floor(r() * 2) : Math.floor(r() * 3)] = kind;
		}
		const today: Row[] = [];
		const tomorrow: Row[] = [];
		const visitors: Visitor[] = kinds.map((kind, i) => {
			const [name, company] = guests[i];
			const host = pick(r, STAFF);
			if (kind === 'ok') today.push({ name, company, host });
			if (kind === 'early') tomorrow.push({ name, company, host });
			return { kind, name, company, seeing: host, host, hello: `Hi! I'm ${first(name)}, here to see ${first(host)}.` };
		});
		visitors.forEach((v, i) => {
			if (v.kind !== 'tail') return;
			const lead = visitors[i - 1];
			Object.assign(v, {
				company: lead.company,
				seeing: `With ${lead.name}`,
				hello: `I'm with ${first(lead.name)}, they just went in. I'll catch up!`,
				host: lead.host,
				lead: lead.name
			});
		});
		today.push({ name: guests[3][0], company: guests[3][1], host: pick(r, STAFF) });
		today.push({ name: guests[4][0], company: guests[4][1], host: pick(r, STAFF) });
		if (!tomorrow.length) tomorrow.push({ name: guests[5][0], company: guests[5][1], host: pick(r, STAFF) });
		today.sort((a, b) => a.name.localeCompare(b.name));
		return { visitors, today, tomorrow, odd: visitors.find((v) => v.kind !== 'ok') };
	}

	let round = $state(0);
	let result = $state<TaskResult | null>(null);
	let at = $state(0);
	let calling = $state<{ host: string; reply: string | null } | null>(null);
	let timers: ReturnType<typeof setTimeout>[] = [];
	const game = $derived(deal(seed * 101 + round));
	const visitor = $derived(game.visitors[at]);

	$effect(() => () => timers.forEach(clearTimeout));

	function finish(r: TaskResult) {
		if (result) return;
		result = r;
		onfinish?.(r);
	}
	function again() {
		timers.forEach(clearTimeout);
		timers = [];
		result = null;
		at = 0;
		calling = null;
		round++;
	}
	function next() {
		if (at + 1 < game.visitors.length) {
			at++;
			return;
		}
		const o = game.odd;
		finish({
			ok: true,
			line: !o
				? 'All three visitors were on today\'s list, so all three were signed in for their hosts to meet.'
				: `Signed in the two on today's list, and called ${o.host} about ${o.name}, who ${o.kind === 'early' ? 'is booked for tomorrow' : o.kind === 'tail' ? `only came in with ${o.lead}` : "wasn't on it"}.`
		});
	}

	function signIn() {
		if (result || calling || !visitor) return;
		const v = visitor;
		if (v.kind === 'stranger') return finish({ ok: false, line: `${v.name} isn't on today's list, so ${v.host} should have been called before anyone got a badge.` });
		if (v.kind === 'early') return finish({ ok: false, line: `${v.name} is booked for tomorrow, not today, so ${v.host} should have been called first.` });
		if (v.kind === 'tail') return finish({ ok: false, line: `${v.name} isn't on the list, and walking in with ${v.lead} doesn't put them on it, so ${v.host} should have been called.` });
		next();
	}

	function callHost() {
		if (result || calling || !visitor) return;
		const v = visitor;
		if (v.kind === 'ok') return finish({ ok: false, line: `${v.name} is on today's list to see ${v.host}, so they could have been signed in straight away.` });
		const reply =
			v.kind === 'early'
				? `${first(v.name)}'s visit is tomorrow! Please keep them in the lobby, I'll come down.`
				: v.kind === 'tail'
					? `I'm only expecting ${first(v.lead ?? '')}. Keep ${first(v.name)} in the lobby, I'm coming down.`
					: `I'm not expecting anyone called ${first(v.name)}. Keep them in the lobby, please.`;
		calling = { host: v.host, reply: null };
		timers.push(
			setTimeout(() => calling && (calling = { ...calling, reply }), 900),
			setTimeout(() => {
				calling = null;
				next();
			}, 2600)
		);
	}

	function key(e: KeyboardEvent) {
		const k = e.key.toLowerCase();
		if (k === 's') signIn();
		else if (k === 'c') callHost();
		else return;
		e.preventDefault();
	}

	// Visitors are drawn as the game's own characters, dressed from their name
	// the way the game dresses anyone who never picked a look.
	const lookOf = (name: string) => resolve(randomLook(name), { key: name, name });
	const look = $derived(lookOf(visitor.name));
	const leadLook = $derived(visitor.lead ? lookOf(visitor.lead) : null);
</script>

{#key round}
	<TaskFrame
		{info}
		seconds={30}
		keys="S sign in · C call host"
		{frozen}
		{result}
		onexpire={() =>
			finish({
				ok: false,
				line: `Out of time: ${game.visitors.length - at} ${game.visitors.length - at === 1 ? 'visitor is' : 'visitors are'} still waiting at the desk.`
			})}
		onagain={again}
	>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div class="desk" tabindex="0" role="application" aria-label="Sign in a visitor" onkeydown={key}>
			<div class="grid">
				<div class="guest">
					<p class="count">VISITOR {at + 1} OF {game.visitors.length}</p>
					{#if calling}
						<div class="phone" role="status" in:fly={{ y: 8, duration: 180 }}>
							<p class="dial">{calling.reply ? calling.host.toUpperCase() : `CALLING ${calling.host.toUpperCase()}…`}</p>
							<p class="reply">{calling.reply ? `“${calling.reply}”` : 'Ringing…'}</p>
						</div>
					{:else}
						{#key at}
							<div class="says" in:fly={{ x: -40, duration: 240 }}>
								<p class="hello">“{visitor.hello}”</p>
								<dl>
									<dt>NAME</dt>
									<dd>{visitor.name}</dd>
									<dt>COMPANY</dt>
									<dd>{visitor.company}</dd>
									<dt>HERE TO SEE</dt>
									<dd>{visitor.seeing}</dd>
								</dl>
							</div>
						{/key}
					{/if}
					<div class="scene">
						<div class="lobby">
							<svg viewBox="0 0 120 126" aria-hidden="true">
								<text x="45" y="0" class="plate">STAFF ONLY</text>
								<rect x="8" y="12" width="74" height="114" class="frame" />
								{#if visitor.kind === 'tail'}
									<rect x="12" y="16" width="66" height="110" class="through" />
								{:else}
									<rect x="12" y="16" width="66" height="110" class="door" />
									<rect x="22" y="26" width="46" height="40" rx="2" class="glass" />
									<rect x="64" y="74" width="4" height="16" rx="2" class="knob" />
								{/if}
								<rect x="94" y="60" width="16" height="24" rx="3" class="reader" />
								<circle cx="102" cy="68" r="2.5" class="led" />
							</svg>
							{#if visitor.kind === 'tail' && leadLook}
								<!-- The visitor just signed in, going through the staff door: who this one is "with". -->
								<div class="doorway" aria-hidden="true"><Figure klass={leadLook.skin} art={leadLook.art} /></div>
								<svg class="ajar" viewBox="0 0 120 126" aria-hidden="true"><path d="M12 16 L28 22 V120 L12 126 Z" class="door" /></svg>
							{/if}
						</div>
						{#key at}
							<div class="bust" in:fly={{ x: -60, duration: 260 }}><Figure klass={look.skin} art={look.art} crop="bust" zoom={1.15} /></div>
						{/key}
					</div>
					<div class="counter" aria-hidden="true"></div>
				</div>

				<aside class="list" aria-label="Visitor list">
					<p class="head">TODAY · WED 11 NOV</p>
					<ul>
						{#each game.today as row (row.name)}
							<li><b>{row.name}</b><span class="meta">{row.company} · to see {row.host}</span></li>
						{/each}
					</ul>
					<p class="head later">TOMORROW · THU 12 NOV</p>
					<ul>
						{#each game.tomorrow as row (row.name)}
							<li><b>{row.name}</b><span class="meta">{row.company} · to see {row.host}</span></li>
						{/each}
					</ul>
				</aside>

				<div class="acts">
					<button type="button" class="act sign" class:wait={!!calling} onclick={signIn}><kbd>S</kbd>Sign in</button>
					<button type="button" class="act call" class:wait={!!calling} onclick={callHost}><kbd>C</kbd>Call host</button>
				</div>
			</div>

		</div>
	</TaskFrame>
{/key}

<style>
	.desk {
		position: relative;
		container-type: inline-size;
		height: 100%;
		border-radius: var(--r-sm);
		outline: none;
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 290px);
		grid-template-rows: minmax(0, 1fr) auto;
		gap: 14px 16px;
		height: 100%;
	}
	.count,
	.head {
		margin: 0;
		font-family: var(--mono);
		font-size: var(--t-micro);
		letter-spacing: 0.16em;
		color: var(--fg-muted);
	}

	.guest {
		display: grid;
		grid-template-rows: auto auto minmax(0, 1fr) auto;
		gap: 8px;
	}
	.scene {
		display: flex;
		align-items: flex-end;
		gap: 18px;
		min-height: 0;
	}
	.lobby {
		position: relative;
		flex: none;
		width: 112px;
		margin-bottom: -2px;
	}
	.lobby svg {
		display: block;
		width: 100%;
	}
	/* The door's opening in the drawing: x 12–78, y 16–126 of 120 × 126. */
	.doorway {
		position: absolute;
		left: 10%;
		top: 12.7%;
		width: 55%;
		height: 87.3%;
		padding: 6px 4px 0;
		overflow: hidden;
		opacity: 0.6;
		filter: brightness(0.7) saturate(0.7);
	}
	.doorway :global(svg),
	.bust :global(svg) {
		display: block;
		width: 100%;
		height: 100%;
	}
	.ajar {
		position: absolute;
		inset: 0;
	}
	.frame {
		fill: #2c343c;
	}
	.door {
		fill: #3d4852;
		stroke: #56636e;
	}
	.glass {
		fill: rgba(140, 190, 220, 0.18);
	}
	.knob {
		fill: #9aa6ae;
	}
	.through {
		fill: #e8dcb0;
		opacity: 0.22;
	}
	.reader {
		fill: #1d242b;
		stroke: #56636e;
	}
	.led {
		fill: var(--palette-green);
	}
	.plate {
		font-family: var(--mono);
		font-size: 7px;
		letter-spacing: 0.14em;
		fill: var(--fg-dim);
		text-anchor: middle;
		dominant-baseline: hanging;
	}
	.bust {
		flex: none;
		width: 120px;
		height: 120px;
		overflow: hidden;
	}
	/* The card points down at the visitor's head, beside the door. */
	.says {
		--to: 184px;
		position: relative;
		padding: 10px 12px;
		border: 1px solid var(--border-strong);
		border-radius: 10px;
		background: color-mix(in srgb, var(--fg) 5%, var(--bg-elev));
	}
	.says::before {
		content: '';
		position: absolute;
		left: var(--to);
		bottom: -7px;
		width: 12px;
		height: 12px;
		border-right: 1px solid var(--border-strong);
		border-bottom: 1px solid var(--border-strong);
		background: inherit;
		transform: rotate(45deg);
	}
	.hello {
		margin: 0 0 8px;
		font-size: var(--t-body);
		font-style: italic;
		color: var(--fg-muted);
	}
	dl {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 4px 10px;
		margin: 0;
	}
	dt {
		padding-top: 2px;
		font-family: var(--mono);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		color: var(--fg-dim);
	}
	dd {
		margin: 0;
		font-size: var(--t-body);
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.counter {
		height: 12px;
		border-radius: 3px 3px 0 0;
		background: linear-gradient(180deg, #4a5560, #2c333a);
		box-shadow: 0 -1px 0 color-mix(in srgb, var(--fg) 20%, transparent);
	}

	.list {
		display: grid;
		align-content: start;
		gap: 6px;
		padding: 10px 12px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-sm);
		background: color-mix(in srgb, var(--bg-elev) 85%, transparent);
	}
	.head {
		color: var(--accent);
	}
	.head.later {
		margin-top: 4px;
		color: var(--fg-dim);
	}
	.list ul {
		display: grid;
		gap: 5px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.list li {
		display: grid;
		font-size: var(--t-body);
		line-height: 1.3;
	}
	.list .meta {
		color: var(--fg-muted);
		font-size: var(--t-small);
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
		border: 1px solid;
		border-radius: var(--r-sm);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		touch-action: manipulation;
	}
	.act.sign {
		border-color: color-mix(in srgb, var(--accent) 55%, transparent);
		background: color-mix(in srgb, var(--accent) 12%, transparent);
		color: var(--accent);
	}
	.act.call {
		border-color: color-mix(in srgb, var(--palette-amber) 55%, transparent);
		background: color-mix(in srgb, var(--palette-amber) 10%, transparent);
		color: var(--palette-amber);
	}
	.act:hover:not(.wait),
	.act:focus-visible {
		outline: none;
		border-color: currentColor;
	}
	/* Not `disabled`: a disabled button drops focus, and the keys with it. */
	.act.wait {
		opacity: 0.45;
		cursor: default;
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

	.phone {
		display: grid;
		align-content: center;
		gap: 6px;
		min-height: 100px;
		padding: 12px 16px;
		border: 1px solid color-mix(in srgb, var(--palette-amber) 55%, transparent);
		border-radius: 10px;
		background: color-mix(in srgb, var(--palette-amber) 6%, var(--bg-elev));
	}
	.dial {
		margin: 0;
		font-family: var(--mono);
		font-size: var(--t-micro);
		letter-spacing: 0.16em;
		color: var(--palette-amber);
	}
	.reply {
		margin: 0;
		font-size: var(--t-body);
	}

	@container (max-width: 560px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto auto auto;
		}
		.lobby {
			width: 84px;
		}
		.bust {
			width: 96px;
			height: 96px;
		}
		.says {
			--to: 144px;
		}
		kbd {
			display: none;
		}
	}
</style>
