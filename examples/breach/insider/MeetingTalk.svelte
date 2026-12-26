<script module lang="ts">
	/** The sentence last said, kept from one meeting to the next. */
	let lastType = 'saw_near';
</script>

<script lang="ts">
	// ── The meeting's chat ──────────────────────────────────────────────────────
	// What has been said, and three ways to say more: build a sentence from a
	// menu of them and fill its blanks (meeting-talk.ts), tap a short reply, or
	// type. Built sentences are quick with a controller and stay workplace-safe.
	// Its keys are its own: the scene and the HUD leave `[data-own-keys]` alone.
	import type { Snippet } from 'svelte';
	import { Icon } from 'showcase';
	import type { MeetingChat } from './OfficeHud.svelte';
	import { DOINGS, REPLIES, SENTENCES, SIGNS, labelOf, partsOf, say, type Blank } from './meeting-talk.js';

	interface Props {
		chat: MeetingChat;
		/** Your seat, so your own lines read "You". */
		me?: string;
		/** Everybody you can talk about. */
		people: { seat: string; name: string; job: string }[];
		/** A face by seat, at a size: the HUD's own portraits. */
		face: Snippet<[string, number]>;
		nameOf: (seat: string) => string;
		/** Places you can name, the one you were at first. */
		places: string[];
		/** Where your latest sweep was. */
		sweepPlace?: string;
		/** The worm sign you saw last, by its words. */
		sign?: string;
		/** Who the person blanks start on. */
		person?: string;
		/** Whether you may speak now. */
		open: boolean;
		/** A few words beside the title: "say it now". */
		status: string;
	}
	let { chat, me, people, face, nameOf, places, sweepPlace, sign, person, open, status }: Props = $props();

	const MAX = 120;
	let type = $state(lastType);
	$effect(() => {
		lastType = type;
	});
	const sentence = $derived(SENTENCES.find((s) => s.id === type) ?? SENTENCES[0]);
	const parts = $derived(partsOf(sentence));
	const groups = [...new Set(SENTENCES.map((s) => s.group))];

	// Each blank starts on the likeliest answer and keeps what was picked.
	let who = $state<string | null>(null);
	let at = $state<string | null>(null);
	let saw = $state<string | null>(null);
	let doing = $state(DOINGS[0]);
	const whoNow = $derived(
		who && people.some((p) => p.seat === who) ? who : person && people.some((p) => p.seat === person) ? person : (people[0]?.seat ?? null)
	);
	const sweeping = $derived(type.startsWith('sweep_'));
	const atNow = $derived(sweeping && !at ? (sweepPlace ?? places[0]) : (at ?? places[0]));
	const sawNow = $derived(saw ?? sign ?? SIGNS[0].text);
	const built = $derived(say(type, { person: whoNow ? nameOf(whoNow) : undefined, place: atNow, sign: sawNow, doing }));

	let draft = $state('');
	let menu = $state<HTMLElement | null>(null);
	let picking = $state(false);
	function send(text: string) {
		const t = text.trim().slice(0, MAX);
		if (!t || !open) return;
		chat.onsend(t);
	}
	function sendBuilt(e: Event) {
		e.preventDefault();
		if (!picking) send(built);
	}
	/** Enter sends from anywhere in the builder; a select would only open. */
	function onBuilderKey(e: KeyboardEvent) {
		if (e.key === 'Enter' && !picking) sendBuilt(e);
		if (e.key === 'Escape' && picking) picking = false;
	}
	function choose(seat: string) {
		who = seat;
		picking = false;
	}
	$effect(() => {
		if (!picking) return;
		const close = (e: PointerEvent) => {
			if (!menu?.contains(e.target as Node)) picking = false;
		};
		document.addEventListener('pointerdown', close, true);
		menu?.querySelector<HTMLElement>('[aria-selected="true"], [role="option"]')?.focus();
		return () => document.removeEventListener('pointerdown', close, true);
	});

	let log = $state<HTMLElement | null>(null);
	$effect(() => {
		void chat.messages.length;
		log?.scrollTo({ top: log.scrollHeight });
	});
</script>

{#snippet blank(b: Blank)}
	{#if b === 'person'}
		<span class="pick" bind:this={menu}>
			<button type="button" class="pick-btn" aria-haspopup="listbox" aria-expanded={picking} onclick={() => (picking = !picking)}>
				{#if whoNow}{@render face(whoNow, 20)}<b>{nameOf(whoNow)}</b>{:else}…{/if}
				<Icon name="chevron-down" size={12} />
			</button>
			{#if picking}
				<span class="menu" role="listbox" aria-label="Who">
					{#each people as p (p.seat)}
						<button type="button" role="option" aria-selected={p.seat === whoNow} onclick={() => choose(p.seat)}>
							{@render face(p.seat, 28)}
							<span><b>{p.name}</b><i>{p.job}</i></span>
						</button>
					{/each}
				</span>
			{/if}
		</span>
	{:else if b === 'place'}
		<select bind:value={() => atNow, (v) => (at = v)} aria-label="Where">
			{#each places as p (p)}<option value={p}>{p}</option>{/each}
		</select>
	{:else if b === 'sign'}
		<select bind:value={() => sawNow, (v) => (saw = v)} aria-label="Which sign">
			{#each SIGNS as s (s.key)}<option value={s.text}>{s.text}</option>{/each}
		</select>
	{:else}
		<select bind:value={doing} aria-label="Doing what">
			{#each DOINGS as d (d)}<option value={d}>{d}</option>{/each}
		</select>
	{/if}
{/snippet}

<!-- Meeting-only, like a real office: the shift itself stays quiet. -->
<section class="talk" aria-label="Meeting chat" data-own-keys>
	<p class="cap"><span>MEETING CHAT{chat.note ? ` · ${chat.note.toUpperCase()}` : ''}</span><span>{status}</span></p>
	<div class="log" bind:this={log}>
		{#each chat.messages as m, i (i)}
			<div class="said" class:me={m.seat === me}>
				{@render face(m.seat, 30)}
				<p><b>{m.seat === me ? 'You' : nameOf(m.seat)}</b>{m.text}</p>
			</div>
		{:else}
			<p class="none">Nobody has said anything yet.</p>
		{/each}
	</div>
	{#if open}
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions: Enter sends from its selects, which only open on it. -->
		<form class="builder" onsubmit={sendBuilt} onkeydown={onBuilderKey}>
			<select class="type" bind:value={type} aria-label="What to say">
				{#each groups as g (g)}
					<optgroup label={g}>
						{#each SENTENCES.filter((s) => s.group === g) as s (s.id)}<option value={s.id}>{labelOf(s)}</option>{/each}
					</optgroup>
				{/each}
			</select>
			<p class="sentence">
				{#each parts as p, i (i)}
					{#if typeof p === 'string'}{p}{:else}{@render blank(p.blank)}{/if}
				{/each}
			</p>
			<button type="submit" class="send" disabled={built.includes('…')}>Send <kbd>Enter</kbd></button>
		</form>
		<div class="replies">
			{#each REPLIES as r (r)}<button type="button" onclick={() => send(r)}>{r}</button>{/each}
		</div>
		<form class="free" onsubmit={(e) => (e.preventDefault(), send(draft), (draft = ''))}>
			<input bind:value={draft} maxlength={MAX} placeholder="Or type it · Enter to send" aria-label="Say something to the meeting" />
			<span class="count">{MAX - draft.length}</span>
		</form>
	{/if}
</section>

<style>
	/* Docked left, clear of the radar and the plate: the room stays in view. */
	.talk {
		position: absolute;
		left: var(--sp-4);
		top: 50%;
		transform: translateY(-50%);
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto auto auto;
		gap: var(--sp-2);
		width: 360px;
		max-height: min(600px, 72vh);
		padding: var(--sp-3);
		border: 1px solid var(--border);
		border-left: 2px solid var(--accent);
		border-radius: var(--r-md);
		background: color-mix(in srgb, var(--bg) 90%, transparent);
		color: var(--fg);
		font-size: var(--t-micro);
	}
	p {
		margin: 0;
	}
	button,
	select,
	input {
		font: inherit;
		color: inherit;
	}
	button {
		background: none;
		border: 0;
		padding: 0;
		cursor: pointer;
		touch-action: manipulation;
	}
	.cap {
		display: flex;
		justify-content: space-between;
		font-family: var(--mono);
		letter-spacing: 0.18em;
		color: var(--fg-dim);
	}
	.cap span:first-child {
		color: var(--accent);
	}
	.log {
		display: grid;
		align-content: start;
		gap: var(--sp-2);
		min-height: 80px;
		overflow-y: auto;
	}
	.said {
		display: flex;
		align-items: flex-start;
		gap: var(--sp-2);
	}
	.said p {
		font-size: 12px;
		line-height: 1.4;
	}
	.said p b {
		display: block;
		font-family: var(--mono);
		font-size: 10px;
		letter-spacing: 0.06em;
		color: var(--fg-dim);
	}
	.said.me p b {
		color: var(--accent);
	}
	.none {
		color: var(--fg-dim);
	}
	.builder {
		display: grid;
		gap: var(--sp-2);
		padding-top: var(--sp-2);
		border-top: 1px solid var(--border);
	}
	select {
		max-width: 100%;
		padding: 3px 6px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-sm);
		background: var(--bg);
		font-size: 12px;
	}
	select:focus,
	.pick-btn:focus-visible,
	input:focus {
		outline: none;
		border-color: var(--accent);
	}
	.type {
		width: 100%;
		color: var(--fg-dim);
	}
	/* The sentence itself, its blanks inline. */
	/* Inline flow, so a full stop never wraps away from its blank. */
	.sentence {
		font-size: 13px;
		line-height: 2;
	}
	.sentence select {
		vertical-align: middle;
	}
	.pick {
		position: relative;
		display: inline-block;
		vertical-align: middle;
	}
	.pick-btn {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 2px 6px 2px 2px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-pill);
		background: var(--bg);
	}
	.pick-btn b {
		font-weight: 600;
	}
	/* Opens upward: the builder sits at the foot of the panel. */
	.menu {
		position: absolute;
		left: 0;
		bottom: calc(100% + 4px);
		z-index: 2;
		display: grid;
		gap: 2px;
		min-width: 220px;
		max-height: 260px;
		overflow-y: auto;
		padding: 4px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-md);
		background: var(--bg);
		box-shadow: 0 10px 30px color-mix(in srgb, var(--bg) 70%, black);
	}
	.menu button {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		padding: 4px 8px 4px 4px;
		border-radius: var(--r-sm);
		text-align: left;
	}
	.menu button:hover,
	.menu button:focus-visible,
	.menu button[aria-selected='true'] {
		outline: none;
		background: color-mix(in srgb, var(--accent) 14%, transparent);
	}
	.menu span {
		display: grid;
	}
	.menu i {
		font-family: var(--mono);
		font-size: 9px;
		font-style: normal;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.send {
		justify-self: end;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 12px;
		border: 1px solid color-mix(in srgb, var(--accent) 60%, transparent);
		border-radius: var(--r-pill);
		background: color-mix(in srgb, var(--accent) 16%, transparent);
		font-weight: 700;
	}
	.send:disabled {
		opacity: 0.4;
		cursor: default;
	}
	kbd {
		font-family: var(--mono);
		font-size: 9px;
		color: var(--fg-dim);
	}
	.replies {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.replies button {
		padding: 3px 9px;
		border: 1px solid var(--border);
		border-radius: var(--r-pill);
		font-size: 11px;
	}
	.replies button:hover {
		border-color: var(--accent);
	}
	.free {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		margin: 0;
	}
	.free input {
		flex: 1;
		min-width: 0;
		padding: 6px 10px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-md);
		background: var(--bg);
		font-size: 12px;
	}
	.count {
		font-family: var(--mono);
		font-size: 10px;
		color: var(--fg-dim);
	}
</style>
