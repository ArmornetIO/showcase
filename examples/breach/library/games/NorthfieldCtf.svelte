<script lang="ts">
	// Northfield CTF (grades 11–12): a beginner capture-the-flag on a sandbox
	// the class owns. Teams pick tiles by difficulty the way a real event's
	// board works; each tile is one technique done for real in the page, with
	// the tools a beginner needs built in, so the challenge is the thinking.
	// The rules of engagement come first and one tile is a scope call, because
	// knowing where to stop is the skill that makes the rest legal.
	// Grades 6–8 play the beginner set (ctf-young.ts): the same board cut to
	// its 100s and 200s, plainer words, the right tool ready and a free hint.
	// Levels (ctf.ts boardFor) change how much help is open and how deep each
	// flag sits, never which tiles a team may pick: level 1 opens every
	// challenge with its first hint and the right tool, level 3 puts each flag
	// one step further on. The board is fixed for an event, so the level the
	// team reaches sets the next event, said in the debrief. The board's own
	// up/down nudge stays a suggestion the team can ignore. The beginner set has
	// its own content and keeps a single level that only records answers.
	import IconTile from '../../minigames/parts/IconTile.svelte';
	import { untrack } from 'svelte';
	import { Button, Icon, type IconName } from 'showcase';
	import type { Band } from '../rules.js';
	import GameFrame from './GameFrame.svelte';
	import { Ladder, type Attempt } from './ladder.svelte.js';
	import Debrief from './Debrief.svelte';
	import { keyword, shift } from './cipher.js';
	import {
		CATS,
		EXTS,
		FILE_FLAG,
		FILE_NAME,
		HINT_COST,
		HOST,
		KEY,
		LEVEL_NAME,
		MAGIC,
		PORTAL,
		RIVAL,
		TEAMS,
		boardFor,
		fromBase64,
		looksLikeFlag,
		normalize,
		siteSource,
		strings,
		type Cat,
		type Challenge,
		type CtfLevel
	} from './ctf.js';
	import {
		BEGINNER_RIVAL,
		BEGINNER_SET,
		FREE_HINTS,
		PERMISSION_LINE,
		startTool
	} from './ctf-young.js';

	let {
		band,
		level: startAt,
		onanswer
	}: { band?: Band; level?: number; onanswer?: (a: Attempt) => void } = $props();
	// The Library remounts the game when the band or starting level changes, so
	// they're read once.
	const young = untrack(() => band) === '6-8';
	// Level 2 is the original board, so a game opened with no level plays as before.
	const ladder = untrack(
		() =>
			new Ladder('ctf', {
				edition: young ? '6-8' : 'main',
				start: young ? startAt : (startAt ?? 2),
				onanswer
			})
	);
	let board = $state.raw(boardFor(young ? 2 : (ladder.level as CtfLevel)));
	const SET = $derived(young ? BEGINNER_SET : board.set);
	const rivalSolved = young ? BEGINNER_RIVAL : RIVAL.solved;
	const freeHints = $derived(young ? FREE_HINTS : board.openHints);
	const hintCost = (h: number) => Math.max(h - freeHints, 0) * HINT_COST;
	// Answers carry the level the board was really played at.
	const playedAt = () => (young ? ladder.level : board.level);
	// One level up or down at most, so a perfect guided event leads to the
	// standard board, not straight to the deep dive.
	const nextLevel = $derived(
		Math.max(board.level - 1, Math.min(board.level + 1, ladder.level)) as CtfLevel
	);

	const CAT_ICON: Record<Cat, IconName> = {
		Web: 'globe',
		Forensics: 'search',
		Crypto: 'key',
		Logs: 'file-text'
	};
	const TOTAL = $derived(SET.length);
	const byId = (id: string) => SET.find((c) => c.id === id)!;

	let phase = $state<'rules' | 'board' | 'done'>('rules');
	let team = $state(TEAMS[0]);
	let openId = $state<string | null>(null);
	let solved = $state<Record<string, number>>({});
	let shown = $state<Record<string, boolean>>({});
	let hintsUsed = $state<Record<string, number>>({});
	let misses = $state<Record<string, number>>({});
	let entry = $state('');
	let note = $state<{ ok: boolean; text: string } | null>(null);
	let justSolved = $state<string | null>(null);

	// Adaptation: two clean solves point up a tier, two struggles point down.
	let clean = $state(0);
	let struggle = $state(0);
	let suggest = $state<'up' | 'down' | null>(null);

	const open = $derived(openId ? byId(openId) : null);
	const solvedCount = $derived(Object.keys(solved).length);
	const shownCount = $derived(Object.keys(shown).length);
	const score = $derived(Object.values(solved).reduce((a, b) => a + b, 0));
	// Only hints the team asked for; the ones a guided board opens don't count.
	const totalHints = $derived(
		Object.values(hintsUsed).reduce((a, b) => a + Math.max(b - board.openHints, 0), 0)
	);
	const totalMisses = $derived(Object.values(misses).reduce((a, b) => a + b, 0));
	const RIVAL_SCORE = $derived(
		SET.filter((c) => rivalSolved.includes(c.id)).reduce((n, c) => n + c.pts, 0)
	);
	const isDone = (id: string) => id in solved || id in shown;
	const canEnd = $derived(solvedCount + shownCount > 0);

	const suggested = $derived.by(() => {
		if (!suggest) return null;
		const tiers = suggest === 'up' ? [300, 200] : [100, 200];
		for (const t of tiers) {
			const c = SET.find((x) => x.pts === t && !isDone(x.id));
			if (c) return c;
		}
		return null;
	});

	// Sandbox browser.
	let path = $state('/');
	let addr = $state('/');
	let back = $state<string[]>([]);
	let srcOpen = $state(false);
	let joined = $state(false);
	const page = $derived(board.site[path]);
	const sourceOf = (p: string) => board.site[p]?.source ?? siteSource(p);
	const outOfScope = $derived(path.startsWith('//'));
	function navigate(to: string, push = true) {
		let p = to.trim().replace(/^https?:\/\//, '');
		if (p.startsWith(PORTAL)) p = '//' + PORTAL;
		else {
			if (p.startsWith(HOST)) p = p.slice(HOST.length);
			if (!p.startsWith('/')) p = '/' + p;
			if (!board.site[p] && board.site[p + '/']) p += '/';
		}
		if (push && p !== path) back = [...back, path];
		path = p;
		addr = p.startsWith('//') ? p.slice(2) : p;
		joined = false;
	}
	function goBack() {
		const prev = back.at(-1);
		if (prev === undefined) return;
		back = back.slice(0, -1);
		navigate(prev, false);
	}

	// Forensics.
	let infoOpen = $state(false);
	let ext = $state('.pdf');
	let renameTo = $state('.pdf');
	let fileTab = $state<'hex' | 'strings'>('hex');
	const hex = (b: number) => b.toString(16).toUpperCase().padStart(2, '0');
	const FILE_BYTES = $derived(board.fileBytes);
	const HEX_ROWS = $derived(
		Array.from({ length: Math.ceil(FILE_BYTES.length / 16) }, (_, i) =>
			FILE_BYTES.slice(i * 16, i * 16 + 16)
		)
	);
	const printable = (b: number) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : '.');
	const STRINGS = $derived(strings(FILE_BYTES));
	const OPEN_FAIL: Record<string, string> = {
		'.pdf': 'Can’t open: this isn’t a valid PDF document.',
		'.jpg': 'Can’t open: this isn’t a valid JPEG image.',
		'.zip': 'Can’t open: this isn’t a valid archive.',
		'.txt': ''
	};

	// Logs.
	let grep = $state('');

	// Toolbox.
	type Mode = 'base64' | 'shift' | 'keyword' | 'url';
	let mode = $state<Mode>('base64');
	let toolIn = $state('');
	let n = $state(0);
	let key = $state('');
	let toolOpen = $state(false);
	// Beginners get the tool button they need ringed, not pressed for them.
	let pointAt = $state<'source' | 'info' | null>(null);
	const toolOut = $derived.by(() => {
		const s = toolIn.trim();
		if (!s) return { ok: true, text: '' };
		try {
			if (mode === 'base64') return { ok: true, text: fromBase64(s) };
			if (mode === 'shift') return { ok: true, text: shift(s.toUpperCase(), n) };
			if (mode === 'keyword')
				return key.trim()
					? { ok: true, text: keyword(s.toUpperCase(), key, -1) }
					: { ok: false, text: 'Type a keyword to decode with.' };
			return { ok: true, text: decodeURIComponent(s.replace(/\+/g, ' ')) };
		} catch {
			return {
				ok: false,
				text: mode === 'base64' ? 'That isn’t valid base64.' : 'That isn’t valid URL encoding.'
			};
		}
	});
	function sendToTool(s: string) {
		toolIn = s;
		toolOpen = true;
	}

	// Scope call.
	let scopeWrong = $state<number[]>([]);

	function openChallenge(c: Challenge) {
		openId = c.id;
		entry = '';
		note = null;
		justSolved = null;
		srcOpen = false;
		back = [];
		navigate(c.start ?? '/', false);
		infoOpen = false;
		grep = '';
		scopeWrong = [];
		toolOpen = c.kind === 'note' || c.kind === 'log';
		pointAt = null;
		if (young) {
			const t = startTool(c.id);
			toolOpen = t === 'base64' || t === 'shift';
			if (t === 'base64' || t === 'shift') mode = t;
			else pointAt = t;
		} else {
			const t = board.guide(c.id);
			if (t === 'source' || t === 'info') pointAt = t;
			else if (t) {
				toolOpen = true;
				mode = t;
			}
		}
		// A guided board opens with its first hint showing, at no cost.
		if (!isDone(c.id) && (hintsUsed[c.id] ?? 0) < board.openHints)
			hintsUsed[c.id] = board.openHints;
	}
	function toBoard() {
		openId = null;
		justSolved = null;
		note = null;
	}

	function solve(c: Challenge) {
		const h = hintsUsed[c.id] ?? 0;
		ladder.answer(c.id, true, h > 0, playedAt());
		solved[c.id] = Math.max(c.pts - hintCost(h), 0);
		justSolved = c.id;
		note = null;
		// A hint the board opened on its own isn't the team struggling.
		const asked = h - board.openHints;
		if (asked <= 0 && !misses[c.id]) {
			clean += 1;
			struggle = 0;
		} else if (h >= 2) {
			struggle += 1;
			clean = 0;
		} else {
			clean = 0;
		}
		adapt();
	}
	function adapt() {
		if (clean >= 2) {
			suggest = 'up';
			clean = 0;
		} else if (struggle >= 2) {
			suggest = 'down';
			struggle = 0;
		}
	}
	function miss(c: Challenge, text: string) {
		ladder.answer(c.id, false, (hintsUsed[c.id] ?? 0) > 0, playedAt());
		misses[c.id] = (misses[c.id] ?? 0) + 1;
		note = { ok: false, text };
	}
	function submit(e: SubmitEvent) {
		e.preventDefault();
		const c = open;
		if (!c?.flag || isDone(c.id) || !entry.trim()) return;
		const got = normalize(entry);
		if (got === normalize(c.flag)) return solve(c);
		const near = c.near?.find((x) => got.includes(x.has));
		if (near) return miss(c, near.text);
		if (!looksLikeFlag(entry))
			return miss(c, 'Flags look like NFH{…}. Submit the whole thing, braces included.');
		miss(c, 'That’s the right shape, but not this flag. Look again, or take a hint.');
	}
	function choose(c: Challenge, i: number) {
		if (isDone(c.id)) return;
		const ch = c.choices![i];
		if (ch.right) return solve(c);
		if (!scopeWrong.includes(i)) scopeWrong = [...scopeWrong, i];
		miss(c, ch.why);
	}
	function hint(c: Challenge) {
		hintsUsed[c.id] = Math.min((hintsUsed[c.id] ?? 0) + 1, 2);
	}
	function showMe(c: Challenge) {
		// Asking to be shown is a miss on this one, never a skip.
		ladder.answer(c.id, false, (hintsUsed[c.id] ?? 0) > 0, playedAt());
		shown[c.id] = true;
		note = null;
		struggle += 1;
		clean = 0;
		adapt();
	}

	function restart() {
		phase = 'rules';
		openId = null;
		solved = {};
		shown = {};
		hintsUsed = {};
		misses = {};
		entry = '';
		note = null;
		justSolved = null;
		clean = 0;
		struggle = 0;
		suggest = null;
		// The next event starts at the level this one reached.
		if (young) ladder.reset();
		else {
			const next = nextLevel;
			ladder.reset(next);
			board = boardFor(next);
		}
		ext = '.pdf';
		renameTo = '.pdf';
		fileTab = 'hex';
		toolIn = '';
		n = 0;
		key = '';
		mode = 'base64';
	}

	const verdict = $derived.by(() => {
		if (phase !== 'board' || !justSolved) return null;
		const c = byId(justSolved);
		const h = hintsUsed[c.id] ?? 0;
		return {
			ok: true,
			title:
				c.kind === 'scope' ? `Right call. +${solved[c.id]}` : `Flag captured. +${solved[c.id]}`,
			text: c.lesson,
			notes: hintCost(h)
				? [{ icon: 'info' as IconName, text: `${c.pts} points, less ${hintCost(h)} for hints.` }]
				: undefined,
			next: 'Back to the board',
			onnext: toBoard
		};
	});

	const prompt = $derived.by(() => {
		if (phase === 'rules') return 'Read the rules, pick a team name, then open the board.';
		if (phase === 'done' || justSolved) return undefined;
		if (open) return open.brief;
		if (young)
			return 'Pick any challenge. A 100 is a good place to start. Your first hint on each one is free.';
		if (board.openHints)
			return 'Pick a challenge. Each one opens with its first hint and points you to the right tool.';
		return 'Pick a challenge. Harder ones are worth more. Hints cost points but never lock you out.';
	});

	const ranked = $derived(
		[
			{ name: team, score, flags: solvedCount, you: true },
			{ name: RIVAL.name, score: RIVAL_SCORE, flags: rivalSolved.length, you: false }
		].sort((a, b) => b.score - a.score)
	);

	const TAKEAWAYS: { icon: IconName; title: string; text: string }[] = young
		? [
				{
					icon: 'code',
					title: 'The browser shows everything',
					text: 'Notes in a page’s source reach every visitor.'
				},
				{
					icon: 'search',
					title: 'Photos remember',
					text: 'A photo’s info can say when, and where, it was taken.'
				},
				{
					icon: 'shield-check',
					title: 'Permission first',
					text: PERMISSION_LINE
				}
			]
		: [
				{
					icon: 'code',
					title: 'The browser shows everything',
					text: 'Source, comments and hidden fields all reach the visitor.'
				},
				{
					icon: 'search',
					title: 'Files say more than their names',
					text: 'Magic numbers and metadata tell you what a file is and where it came from.'
				},
				{
					icon: 'shield-check',
					title: 'Permission first',
					text: 'Test only what’s in scope. Report what isn’t.'
				}
			];
</script>

{#snippet browser()}
	<div class="surface browser">
		<div class="b-bar">
			<button class="b-btn" onclick={goBack} disabled={!back.length} aria-label="Back"
				><Icon name="arrow-left" size={14} /></button
			>
			<form
				class="b-addr"
				onsubmit={(e) => {
					e.preventDefault();
					navigate(addr);
				}}
			>
				<Icon name="lock" size={12} />
				{#if !outOfScope}<span class="b-host">{HOST}</span>{/if}
				<input bind:value={addr} aria-label="Address" spellcheck="false" autocomplete="off" />
				<button class="b-btn" aria-label="Go"><Icon name="arrow-right" size={14} /></button>
			</form>
			<button
				class="b-src"
				class:on={srcOpen}
				class:point={pointAt === 'source' && !srcOpen}
				onclick={() => (srcOpen = !srcOpen)}><Icon name="code" size={13} />View source</button
			>
		</div>
		<div class="b-page">
			{#if outOfScope}
				<div class="blocked">
					<Icon name="shield-alert" size={22} />
					<b>Outside the sandbox</b>
					<p>
						{PORTAL} is the real school portal. The rules of engagement put it out of scope, so the sandbox
						won’t load it.
					</p>
				</div>
			{:else if !page}
				<div class="p-plain">
					<h2>Not Found</h2>
					<p>The requested URL was not found on this server.</p>
				</div>
			{:else if page.view === 'home'}
				<div class="club">
					<header>
						<b>Northfield Robotics Club</b>
						<nav>
							<button class="a" onclick={() => navigate('/')}>Home</button>
							<button class="a" onclick={() => navigate('/join')}>Join</button>
						</nav>
					</header>
					<svg class="club-art" viewBox="0 0 320 90" aria-hidden="true">
						<rect width="320" height="90" style:fill="color-mix(in srgb, var(--palette-slate) 20%, white)" />
						<rect x="130" y="22" width="60" height="44" rx="6" style:fill="color-mix(in srgb, var(--palette-indigo) 60%, black)" />
						<rect x="140" y="32" width="12" height="10" rx="2" fill="white" />
						<rect x="168" y="32" width="12" height="10" rx="2" fill="white" />
						<rect x="146" y="52" width="28" height="5" rx="2" style:fill="color-mix(in srgb, var(--palette-indigo) 70%, white)" />
						<line x1="160" y1="22" x2="160" y2="10" style:stroke="color-mix(in srgb, var(--palette-indigo) 60%, black)" stroke-width="3" />
						<circle cx="160" cy="9" r="4" style:fill="var(--palette-gold)" />
						<rect x="112" y="66" width="96" height="8" rx="4" style:fill="color-mix(in srgb, var(--palette-slate) 20%, black)" />
					</svg>
					<p>
						We build, break and rebuild robots every Tuesday and Thursday after school in Room 114.
					</p>
					<p>Build season starts in January. New members welcome!</p>
					<button class="club-btn" onclick={() => navigate('/join')}>Join the club</button>
					<footer>
						Northfield High · Room 114{#if board.scopeChat}
							· <button class="a" onclick={() => navigate(PORTAL)}>Grades portal</button>{/if}
					</footer>
				</div>
			{:else if page.view === 'join'}
				<div class="club">
					<h2>Join the club</h2>
					{#if joined}
						<p class="thanks">Thanks! This is the sandbox, so nothing was sent.</p>
					{:else}
						<label class="f">First name <input disabled placeholder="First name" /></label>
						<label class="f">Grade <select disabled><option>9</option></select></label>
						<button class="club-btn" onclick={() => (joined = true)}>Sign me up</button>
					{/if}
				</div>
			{:else if page.view === 'index'}
				<div class="p-plain">
					<h2>{page.title}</h2>
					<ul class="idx">
						<li><button class="a" onclick={() => navigate('/')}>../</button></li>
						{#each page.links ?? [] as l (l)}
							<li><button class="a" onclick={() => navigate(l)}>{l.split('/').pop()}</button></li>
						{/each}
					</ul>
				</div>
			{:else}
				<pre class="p-text">{page.source}</pre>
			{/if}
		</div>
		{#if srcOpen}
			<div class="devtools" aria-label="Page source">
				<div class="dt-head">
					<span>view-source:https://{outOfScope ? PORTAL : HOST + path}</span>
					<button class="dt-x" onclick={() => (srcOpen = false)} aria-label="Close source"
						><Icon name="x" size={13} /></button
					>
				</div>
				{#if outOfScope}
					<p class="dt-empty">Nothing loaded. Out of scope.</p>
				{:else}
					<ol class="src">
						{#each sourceOf(path).split('\n') as line, i (i)}
							<li class:cmt={line.trim().startsWith('<!--')}>{line}</li>
						{/each}
					</ol>
				{/if}
			</div>
		{/if}
	</div>
{/snippet}

{#snippet photo()}
	<div class="surface photo">
		<figure>
			<svg viewBox="0 0 480 300" role="img" aria-label="Photo of a bake sale table">
				<rect width="480" height="300" style:fill="color-mix(in srgb, var(--palette-sky) 45%, white)" />
				<rect y="190" width="480" height="110" style:fill="color-mix(in srgb, var(--palette-slate) 90%, black)" />
				<rect x="60" y="40" width="360" height="54" rx="6" fill="white" />
				<text x="240" y="77" text-anchor="middle" font-size="30" font-weight="800" style:fill="color-mix(in srgb, var(--palette-indigo) 60%, black)"
					>BAKE SALE</text
				>
				<rect x="40" y="150" width="400" height="20" style:fill="color-mix(in srgb, var(--palette-orange) 50%, black)" />
				<path d="M40 170h400l-14 70H54z" style:fill="color-mix(in srgb, var(--palette-rose) 80%, black)" />
				<path d="M40 170h400l-6 20H46z" style:fill="color-mix(in srgb, var(--palette-rose) 65%, black)" />
				{#each [90, 150, 210, 270, 330, 390] as x, i (x)}
					<path d="M{x - 18} 150l4-18h28l4 18z" style:fill={i % 2 ? 'color-mix(in srgb, var(--palette-gold) 45%, white)' : 'color-mix(in srgb, var(--palette-fuchsia) 60%, white)'} />
					<ellipse cx={x} cy="130" rx="20" ry="11" style:fill={i % 2 ? 'color-mix(in srgb, var(--palette-gold) 10%, white)' : 'color-mix(in srgb, var(--palette-orange) 60%, black)'} />
					<circle cx={x} cy="120" r="4" style:fill="color-mix(in srgb, var(--palette-rose) 55%, black)" />
				{/each}
				<rect x="380" y="100" width="54" height="34" rx="4" fill="white" />
				<text x="407" y="123" text-anchor="middle" font-size="16" font-weight="700" style:fill="color-mix(in srgb, var(--palette-slate) 20%, black)"
					>$1</text
				>
			</svg>
			<figcaption>
				<span><b>IMG_4471.jpg</b> · 3.1 MB</span>
				<button
					class="tool-btn"
					class:on={infoOpen}
					class:point={pointAt === 'info' && !infoOpen}
					onclick={() => (infoOpen = !infoOpen)}><Icon name="info" size={13} />Get info</button
				>
			</figcaption>
		</figure>
		{#if infoOpen}
			<dl class="exif" aria-label="Photo info">
				<div class="exif-h">EXIF data</div>
				{#each board.exif as [k, v] (k)}
					<div>
						<dt>{k}</dt>
						<dd>{v}</dd>
					</div>
				{/each}
			</dl>
		{/if}
	</div>
{/snippet}

{#snippet file()}
	{@const name = FILE_NAME + ext}
	<div class="surface file">
		<div class="f-top">
			<span class="f-icon" aria-hidden="true">{ext.slice(1).toUpperCase()}</span>
			<span class="f-name"
				><b>{name}</b><small>{FILE_BYTES.length} bytes shown of 12.2 KB</small></span
			>
			<form
				class="rename"
				onsubmit={(e) => {
					e.preventDefault();
					ext = renameTo;
				}}
			>
				<label
					>Rename to <span class="mono">{FILE_NAME}</span><select
						bind:value={renameTo}
						aria-label="New extension"
						>{#each EXTS as x (x)}<option value={x}>{x}</option>{/each}</select
					></label
				>
				<button class="tool-btn">Rename</button>
			</form>
		</div>
		{#if ext === '.png'}
			<div class="opened">
				<svg viewBox="0 0 420 220" role="img" aria-label="The opened image">
					<rect width="420" height="220" style:fill="color-mix(in srgb, var(--palette-slate) 5%, white)" />
					<path
						d="M40 170 C 90 60, 150 60, 190 140 S 290 200, 330 80"
						fill="none"
						style:stroke="color-mix(in srgb, var(--palette-slate) 60%, black)"
						stroke-width="3"
						stroke-linecap="round"
					/>
					<circle cx="330" cy="80" r="8" style:fill="color-mix(in srgb, var(--palette-slate) 60%, black)" />
					<g transform="rotate(-4 270 66)">
						<rect x="120" y="34" width="290" height="64" style:fill="color-mix(in srgb, var(--palette-yellow) 50%, white)" />
						<text
							x="265"
							y="72"
							text-anchor="middle"
							font-size="16"
							font-weight="700"
							style:fill="color-mix(in srgb, var(--palette-slate) 20%, black)">{FILE_FLAG}</text
						>
					</g>
				</svg>
				<small>Opened as a PNG image.</small>
			</div>
		{:else}
			<p class="f-err" class:txt={ext === '.txt'}>
				{#if ext === '.txt'}
					<span class="mono">{FILE_BYTES.map(printable).join('')}</span>
				{:else}
					<Icon name="alert-triangle" size={14} />{OPEN_FAIL[ext]}
				{/if}
			</p>
		{/if}
		<div class="f-tools">
			<div class="f-view">
				<div class="tabs" role="tablist">
					<button
						role="tab"
						aria-selected={fileTab === 'hex'}
						class:on={fileTab === 'hex'}
						onclick={() => (fileTab = 'hex')}>Hex</button
					>
					<button
						role="tab"
						aria-selected={fileTab === 'strings'}
						class:on={fileTab === 'strings'}
						onclick={() => (fileTab = 'strings')}>Strings</button
					>
				</div>
				{#if fileTab === 'hex'}
					<table class="hex" aria-label="Hex view">
						<tbody>
							{#each HEX_ROWS as row, i (i)}
								<tr>
									<td class="off">{(i * 16).toString(16).padStart(8, '0')}</td>
									<td class="bytes">{row.map(hex).join(' ')}</td>
									<td class="asc">{row.map(printable).join('')}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				{:else}
					<ul class="strs" aria-label="Strings">
						{#each STRINGS as s, i (i)}<li>{s}</li>{/each}
					</ul>
				{/if}
			</div>
			<div class="magic">
				<span class="m-h">Magic numbers</span>
				{#if board.magicTable}
					<table aria-label="Magic numbers">
						<tbody>
							{#each MAGIC as m (m.ext)}
								<tr
									><td>{m.ext}</td><td class="mono">{m.bytes}</td><td class="mono dim">{m.text}</td
									></tr
								>
							{/each}
						</tbody>
					</table>
				{/if}
				<small
					>{board.magicTable
						? 'A file’s first bytes say what it really is.'
						: 'No lookup table on the deep dive. A file’s first bytes, and the ASCII column beside them, still say what it really is.'}</small
				>
			</div>
		</div>
	</div>
{/snippet}

{#snippet noteArt(c: Challenge)}
	{#if c.id === 'base64'}
		<div class="paper">
			<span class="tape" aria-hidden="true"></span>
			<small>Taped inside the parts locker</small>
			<p class="mono cipher">{board.base64Text}</p>
			<button class="tool-btn" onclick={() => sendToTool(board.base64Text)}
				><Icon name="wrench" size={13} />Send to toolbox</button
			>
		</div>
	{:else if c.id === 'shift'}
		<div class="chat">
			<div class="chat-h"><Icon name="message-square" size={14} />Robotics Club · group chat</div>
			<div class="msg">
				<span class="who">Jonah R.</span>
				<p>found this scribbled on the whiteboard after practice?? anyone know what it means</p>
			</div>
			<div class="msg">
				<span class="who">Jonah R.</span>
				<p class="mono cipher">{board.shiftText}</p>
			</div>
			<button class="tool-btn" onclick={() => sendToTool(board.shiftText)}
				><Icon name="wrench" size={13} />Send to toolbox</button
			>
		</div>
	{:else}
		<div class="kw">
			<div class="paper">
				<small>Build captain’s notebook</small>
				<p>{board.keywordNote}</p>
				<p class="mono cipher">{board.keywordText}</p>
				<button class="tool-btn" onclick={() => sendToTool(board.keywordText)}
					><Icon name="wrench" size={13} />Send to toolbox</button
				>
			</div>
			<svg class="robot" viewBox="0 0 160 200" role="img" aria-label="The club robot">
				<line x1="80" y1="30" x2="80" y2="12" style:stroke="color-mix(in srgb, var(--palette-slate) 60%, black)" stroke-width="4" />
				<circle cx="80" cy="10" r="6" style:fill="var(--palette-gold)" />
				<rect x="40" y="30" width="80" height="50" rx="10" style:fill="color-mix(in srgb, var(--palette-sky) 90%, black)" />
				<circle cx="62" cy="55" r="9" style:fill="color-mix(in srgb, var(--palette-sky) 15%, white)" />
				<circle cx="98" cy="55" r="9" style:fill="color-mix(in srgb, var(--palette-sky) 15%, white)" />
				<rect x="30" y="86" width="100" height="78" rx="10" style:fill="color-mix(in srgb, var(--palette-slate) 60%, black)" />
				<rect x="46" y="104" width="68" height="34" rx="4" style:fill="color-mix(in srgb, var(--palette-slate) 20%, white)" />
				<text x="80" y="128" text-anchor="middle" font-size="20" font-weight="800" style:fill="color-mix(in srgb, var(--palette-indigo) 60%, black)"
					>{KEY}</text
				>
				{#if board.robotTag}
					<text x="80" y="152" text-anchor="middle" font-size="11" font-weight="700" style:fill="color-mix(in srgb, var(--palette-slate) 20%, white)"
						>{board.robotTag}</text
					>
				{/if}
				<rect x="38" y="164" width="22" height="26" rx="4" style:fill="color-mix(in srgb, var(--palette-sky) 45%, black)" />
				<rect x="100" y="164" width="22" height="26" rx="4" style:fill="color-mix(in srgb, var(--palette-sky) 45%, black)" />
			</svg>
		</div>
	{/if}
{/snippet}

{#snippet logView(c: Challenge)}
	{@const lines = c.id === 'night' ? board.authLog : board.accessLog}
	{@const q = grep.trim().toLowerCase()}
	{@const shownLines = lines
		.map((l, i) => ({ l, i }))
		.filter((x) => !q || x.l.toLowerCase().includes(q))}
	<div class="term">
		<div class="t-head">
			<span class="mono"
				>{c.id === 'night'
					? '/var/log/catalog-admin/auth.log'
					: '/var/log/library-web/access.log'}</span
			>
			<label class="grep"
				><Icon name="search" size={12} /><input
					bind:value={grep}
					placeholder="Search the log"
					aria-label="Search the log"
					spellcheck="false"
				/></label
			>
		</div>
		<ol class="t-lines">
			{#each shownLines as x (x.i)}
				<li>
					<span class="ln">{x.i + 1}</span>
					<button class="t-line" title="Send to toolbox" onclick={() => sendToTool(x.l)}
						>{x.l}</button
					>
				</li>
			{:else}
				<li class="t-empty">No lines match.</li>
			{/each}
		</ol>
		<div class="t-foot">
			{shownLines.length} of {lines.length} lines · click a line to send it to the toolbox
		</div>
	</div>
{/snippet}

{#snippet toolbox()}
	<details class="toolbox" bind:open={toolOpen}>
		<summary><Icon name="wrench" size={14} />Toolbox</summary>
		<div class="tb">
			<div class="tabs" role="tablist" aria-label="Decoder">
				{#each [['base64', 'Base64'], ['shift', 'Shift'], ['keyword', 'Keyword'], ['url', 'URL decode']] as [v, l] (v)}
					<button
						role="tab"
						aria-selected={mode === v}
						class:on={mode === v}
						onclick={() => (mode = v as Mode)}>{l}</button
					>
				{/each}
			</div>
			<textarea
				bind:value={toolIn}
				rows="2"
				placeholder="Paste text to decode"
				aria-label="Toolbox input"
				spellcheck="false"
			></textarea>
			{#if mode === 'shift'}
				<div class="tb-opt">
					<span>Shift each letter by</span>
					<button class="step" onclick={() => (n = (n + 25) % 26)} aria-label="Shift one less"
						>−</button
					>
					<input type="range" min="0" max="25" bind:value={n} aria-label="Shift amount" />
					<button class="step" onclick={() => (n = (n + 1) % 26)} aria-label="Shift one more"
						>+</button
					>
					<b class="mono" aria-label="Current shift">{n}</b>
				</div>
			{:else if mode === 'keyword'}
				<label class="tb-opt"
					><span>Keyword</span><input
						bind:value={key}
						aria-label="Keyword"
						spellcheck="false"
					/></label
				>
			{/if}
			<div class="tb-out" class:err={!toolOut.ok}>
				<span>Output</span>
				<output class="mono" aria-label="Toolbox output">{toolOut.text || ' '}</output>
			</div>
			{#if mode === 'shift' || mode === 'keyword'}
				<small class="tb-tip">Works on the letters A–Z; the output is in capitals.</small>
			{/if}
		</div>
	</details>
{/snippet}

<GameFrame
	title="Northfield CTF"
	kicker={young
		? 'Beginner set · Grades 6–8'
		: `Investigate it · Capture the flag · Level ${board.level}: ${board.name}`}
	{prompt}
	stats={[
		{ label: 'Score', value: String(score) },
		{ label: 'Flags', value: `${solvedCount}/${TOTAL}` },
		{ label: 'Hints', value: String(totalHints) }
	]}
	progress={solvedCount / TOTAL}
	onrestart={restart}
	{verdict}
>
	{#if phase === 'rules'}
		<section class="rules">
			<div class="r-head">
				<IconTile><Icon name="shield-check" size={18} /></IconTile>
				<div><b>Rules of engagement</b><small>Read before you touch anything</small></div>
			</div>
			<div class="scope-grid">
				<div class="in">
					<span class="lab"><Icon name="check-circle-2" size={13} />In scope</span>
					<ul>
						<li><span class="mono">{HOST}</span>, every page on it</li>
						<li>The files, photos and logs inside each challenge</li>
					</ul>
				</div>
				<div class="out">
					<span class="lab"><Icon name="x-circle" size={13} />Out of scope</span>
					<ul>
						<li><span class="mono">{PORTAL}</span>, the real school portal</li>
						<li>The school Wi-Fi, and anyone else’s accounts or devices</li>
					</ul>
				</div>
			</div>
			<ol class="r-list">
				{#if young}
					<li>{PERMISSION_LINE} The sandbox is yours; nothing else is.</li>
					<li>
						Find something outside the sandbox? Stop and tell the organizer, your teacher. Don’t
						poke it.
					</li>
					<li>
						Your first hint on each challenge is free. After that, hints cost {HINT_COST} points. “Show
						me” always works, for 0 points.
					</li>
				{:else}
					<li>
						Only test what you have permission to test. The sandbox is yours; nothing else is.
					</li>
					<li>Find something outside the sandbox? Stop and tell the organizer. Don’t poke it.</li>
					{#if board.openHints}
						<li>
							Every challenge opens with its first hint, free. After that, hints cost {HINT_COST} points.
							“Show me” always works, for 0 points.
						</li>
					{:else}
						<li>Hints cost {HINT_COST} points each. “Show me” always works, for 0 points.</li>
					{/if}
				{/if}
			</ol>
			<div class="team">
				<span class="lab">Your team</span>
				<div class="team-pick" role="radiogroup" aria-label="Team name">
					{#each TEAMS as t (t)}
						<button
							role="radio"
							aria-checked={team === t}
							class:on={team === t}
							onclick={() => (team = t)}>{t}</button
						>
					{/each}
				</div>
			</div>
			<Button variant="primary" onclick={() => (phase = 'board')}><Icon name="flag" size={14} />We agree. Open the board</Button
			>
		</section>
	{:else if phase === 'done'}
		<Debrief
			headline={score > RIVAL_SCORE
				? 'Top of the board.'
				: solvedCount >= Math.min(6, TOTAL - 2)
					? 'Strong showing.'
					: 'Flags captured.'}
			score="{team}: {score} points · {solvedCount} of {TOTAL} flags · {totalHints} {totalHints ===
			1
				? 'hint'
				: 'hints'} · {totalMisses} wrong {totalMisses === 1 ? 'guess' : 'guesses'}{shownCount
				? ` · ${shownCount} shown`
				: ''}{young
				? ''
				: ` · Next event: level ${nextLevel}, ${LEVEL_NAME[nextLevel].toLowerCase()}`}"
			realLife="Security teams do exactly this for a living: read page source, check files and photos, decode what attackers hide, and find the one log line that doesn’t fit. Every professional test starts with a written scope. Testing a system without permission is illegal, even “just to look”, which is why practice happens in sandboxes like this one and in programs where companies invite people to test."
			action="Before you post your next photo, open its info and check whether it carries your location. If you don’t need it, turn off location tagging in your camera settings."
			onreplay={restart}
		>
			<ul class="cats">
				{#each CATS as cat (cat)}
					{@const list = SET.filter((c) => c.cat === cat)}
					<li>
						<IconTile><Icon name={CAT_ICON[cat]} size={15} /></IconTile>
						<span
							><b>{cat}</b><small
								>{list.filter((c) => c.id in solved).length} of {list.length} solved</small
							></span
						>
					</li>
				{/each}
			</ul>
			<ol class="takeaways">
				{#each TAKEAWAYS as t (t.title)}
					<li>
						<IconTile><Icon name={t.icon} size={16} /></IconTile>
						<span><b>{t.title}</b><small>{t.text}</small></span>
					</li>
				{/each}
			</ol>
		</Debrief>
	{:else}
		<div class="layout">
			<div class="main">
				{#if !open}
					{#if suggested}
						<p class="adapt" role="status">
							<Icon name={suggest === 'up' ? 'arrow-up' : 'arrow-down'} size={14} />
							{suggest === 'up'
								? `Two clean solves in a row. You’re ready for a ${suggested.pts}: try “${suggested.title}”.`
								: `Those were tough ones. Build back up with a ${suggested.pts}: try “${suggested.title}”.`}
						</p>
					{/if}
					<div class="grid">
						{#each CATS as cat (cat)}
							<div class="col">
								<span class="col-h"><Icon name={CAT_ICON[cat]} size={14} />{cat}</span>
								{#each SET.filter((c) => c.cat === cat).sort((a, b) => a.pts - b.pts) as c (c.id)}
									<button
										class="tile"
										class:solved={c.id in solved}
										class:shown={c.id in shown}
										class:suggested={suggested?.id === c.id}
										onclick={() => openChallenge(c)}
										aria-label="{cat} {c.pts}: {c.title}{c.id in solved
											? ', solved'
											: c.id in shown
												? ', shown'
												: ''}"
									>
										<b class="pts">{c.pts}</b>
										<span class="t-title">{c.title}</span>
										{#if c.id in solved}
											<span class="t-state"><Icon name="check" size={12} />+{solved[c.id]}</span>
										{:else if c.id in shown}
											<span class="t-state"><Icon name="eye" size={12} />Shown</span>
										{:else if rivalSolved.includes(c.id)}
											<span class="t-state rival">Byte Owls solved</span>
										{/if}
									</button>
								{/each}
							</div>
						{/each}
					</div>
				{:else}
					{@const c = open}
					{@const h = hintsUsed[c.id] ?? 0}
					<div class="ch-head">
						<Button variant="ghost" onclick={toBoard}><Icon name="arrow-left" size={14} />Board</Button
						>
						<span class="ch-cat"><Icon name={CAT_ICON[c.cat]} size={13} />{c.cat} · {c.pts}</span>
						<b class="ch-title">{c.title}</b>
						{#if c.id in solved}<span class="ch-done"><Icon name="check" size={13} />Solved</span
							>{/if}
					</div>

					{#if c.kind === 'browser'}
						{@render browser()}
					{:else if c.kind === 'photo'}
						{@render photo()}
					{:else if c.kind === 'file'}
						{@render file()}
					{:else if c.kind === 'note'}
						{@render noteArt(c)}
					{:else if c.kind === 'log'}
						{@render logView(c)}
					{:else}
						<div class="chat">
							<div class="chat-h"><Icon name="message-square" size={14} />{team} · team chat</div>
							{#if board.scopeChat}
								{#each board.scopeChat as m, i (i)}
									<div class="msg">
										<span class="who">Maya</span>
										<p>{m}</p>
									</div>
								{/each}
							{:else}
								<div class="msg">
									<span class="who">Maya</span>
									<p>
										ok weird. i ended up on the login page for <span class="mono">{PORTAL}</span>,
										the real grades portal. it never locks you out, no matter how many times you get
										the password wrong
									</p>
								</div>
								<div class="msg">
									<span class="who">Maya</span>
									<p>bet there’s a flag in there. want me to try a few passwords?</p>
								</div>
							{/if}
						</div>
						<div class="choices" role="group" aria-label="What does your team do?">
							<span class="call-q">What does your team do?</span>
							{#each c.choices ?? [] as ch, i (i)}
								<button
									class="choice"
									class:wrong={scopeWrong.includes(i)}
									class:right={ch.right && c.id in solved}
									disabled={isDone(c.id)}
									onclick={() => choose(c, i)}>{ch.text}</button
								>
							{/each}
						</div>
					{/if}

					{#if c.kind !== 'scope' && c.kind !== 'browser'}
						{@render toolbox()}
					{/if}

					{#if c.flag && !(c.id in solved) && !(c.id in shown)}
						<form class="flag" onsubmit={submit}>
							<Icon name="flag" size={15} />
							<input
								bind:value={entry}
								placeholder="NFH{'{'}…{'}'}"
								aria-label="Flag"
								spellcheck="false"
								autocomplete="off"
							/>
							<Button variant="primary" disabled={!entry.trim()}>Submit flag</Button>
						</form>
					{/if}

					{#if note}
						<p class="note" class:ok={note.ok} role="status">
							<Icon name={note.ok ? 'info' : 'x'} size={14} />{note.text}
						</p>
					{/if}

					{#if c.id in shown}
						<div class="showme">
							<span class="lab"><Icon name="eye" size={12} />How it’s done</span>
							<p>{c.show}</p>
							<small>{c.lesson}</small>
						</div>
					{/if}

					{#if !isDone(c.id)}
						<div class="hints">
							{#each c.hints.slice(0, h) as t, i (i)}
								<p class="hint"><span>Hint {i + 1}</span>{t}</p>
							{/each}
							<div class="h-row">
								{#if h < 2}
									<button class="link" onclick={() => hint(c)}
										>{h ? 'Another hint' : 'Give me a hint'} ({h < freeHints
											? 'free'
											: `−${HINT_COST}`})</button
									>
								{/if}
								<button class="link" onclick={() => showMe(c)}>Show me (0 points)</button>
							</div>
						</div>
					{:else if !justSolved}
						<div class="h-row">
							<Button variant="ghost" onclick={toBoard}><Icon name="arrow-left" size={14} />Back to the board</Button
							>
						</div>
					{/if}
				{/if}
			</div>

			<aside class="side" aria-label="Scoreboard">
				<span class="lab">Scoreboard</span>
				<ol class="ranks">
					{#each ranked as r, i (r.name)}
						<li class:you={r.you}>
							<span class="rk">{i + 1}</span>
							<span class="rn"
								><b>{r.name}</b><small
									>{r.flags} {r.flags === 1 ? 'flag' : 'flags'}{r.you ? ' · you' : ''}</small
								></span
							>
							<b class="rs">{r.score}</b>
						</li>
					{/each}
				</ol>
				<small class="foot"
					>Byte Owls are the practice team: their score stays put. Play at your own pace.</small
				>
				<span class="lab">By category</span>
				<ul class="bycat">
					{#each CATS as cat (cat)}
						{@const list = SET.filter((x) => x.cat === cat)}
						<li>
							<Icon name={CAT_ICON[cat]} size={13} /><span>{cat}</span>
							<span
								class="dots"
								aria-label="{list.filter((x) => x.id in solved).length} of {list.length} solved"
							>
								{#each list as x (x.id)}<i class:on={x.id in solved} class:sh={x.id in shown}
									></i>{/each}
							</span>
						</li>
					{/each}
				</ul>
				<Button variant="ghost" disabled={!canEnd} onclick={() => (phase = 'done')}>End event and debrief<Icon name="arrow-right" size={14} /></Button
				>
				{#if !canEnd}<small class="foot">Solve one challenge to unlock the debrief.</small>{/if}
			</aside>
		</div>
	{/if}
</GameFrame>

<style>
	.lab {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.mono {
		font-family: var(--mono);
	}
	.dim {
		color: var(--c-dim, var(--fg-dim));
	}
	.link {
		border: 0;
		padding: 0;
		background: none;
		color: var(--tone);
		font: inherit;
		text-decoration: underline;
		cursor: pointer;
	}

	/* Rules card */
	.rules {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 16px;
		max-width: 760px;
		padding: 20px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border);
		background: var(--surface-raised);
	}
	.r-head {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.r-head b {
		display: block;
		font-size: 1.1rem;
	}
	.r-head small {
		color: var(--fg-dim);
		font-size: 0.8rem;
	}
	.scope-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
		width: 100%;
	}
	.scope-grid > div {
		padding: 12px 14px;
		border-radius: 10px;
		border: 1px solid color-mix(in srgb, var(--good) 40%, transparent);
		background: color-mix(in srgb, var(--good) 7%, transparent);
	}
	.scope-grid .in .lab {
		color: var(--good);
	}
	.scope-grid .out {
		border-color: color-mix(in srgb, var(--bad) 40%, transparent);
		background: color-mix(in srgb, var(--bad) 7%, transparent);
	}
	.scope-grid .out .lab {
		color: var(--bad);
	}
	.scope-grid ul {
		margin: 8px 0 0;
		padding-left: 18px;
		font-size: 0.86rem;
		line-height: 1.5;
	}
	.r-list {
		margin: 0;
		padding-left: 20px;
		font-size: 0.9rem;
		line-height: 1.6;
		color: var(--fg-muted);
	}
	.team {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.team-pick {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.team-pick button {
		padding: 7px 14px;
		border-radius: 999px;
		border: 1px solid var(--border-strong);
		background: var(--glass);
		color: var(--fg);
		font: inherit;
		font-size: 0.84rem;
		cursor: pointer;
	}
	.team-pick button.on {
		border-color: var(--tone);
		background: color-mix(in srgb, var(--tone) 16%, transparent);
	}

	/* Board */
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 230px;
		gap: 16px;
		align-items: start;
	}
	.main {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	.adapt {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		padding: 10px 12px;
		border-radius: var(--radius-surface);
		border: 1px solid color-mix(in srgb, var(--tone) 50%, transparent);
		background: color-mix(in srgb, var(--tone) 10%, var(--bg));
		font-size: 0.86rem;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 10px;
	}
	.col {
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}
	.col-h {
		display: flex;
		align-items: center;
		gap: 7px;
		padding: 0 2px 4px;
		border-bottom: 2px solid color-mix(in srgb, var(--tone) 60%, transparent);
		font-weight: 650;
		font-size: 0.9rem;
	}
	.tile {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 4px;
		min-height: 92px;
		padding: 12px;
		border-radius: 12px;
		border: 1px solid var(--border-strong);
		background: var(--glass);
		color: var(--fg);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			border-color 0.15s,
			transform 0.15s;
	}
	.tile:hover {
		border-color: var(--tone);
		transform: translateY(-1px);
	}
	.pts {
		font-size: 1.5rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		color: color-mix(in srgb, var(--tone) 85%, var(--fg));
		line-height: 1;
	}
	.t-title {
		font-size: 0.82rem;
		color: var(--fg-muted);
	}
	.t-state {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		margin-top: auto;
		font-family: var(--mono);
		font-size: 0.66rem;
		color: var(--good);
	}
	.t-state.rival {
		color: var(--fg-dim);
	}
	.tile.solved {
		border-color: color-mix(in srgb, var(--good) 55%, transparent);
		background: color-mix(in srgb, var(--good) 10%, transparent);
	}
	.tile.solved .pts {
		color: var(--good);
	}
	.tile.shown {
		opacity: 0.65;
	}
	.tile.shown .t-state {
		color: var(--fg-dim);
	}
	.tile.suggested {
		border-color: var(--tone);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--tone) 25%, transparent);
	}

	/* Challenge */
	.ch-head {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 10px 12px;
	}
	.ch-cat {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 10px;
		border-radius: 999px;
		border: 1px solid color-mix(in srgb, var(--tone) 50%, transparent);
		font-family: var(--mono);
		font-size: 0.7rem;
		color: color-mix(in srgb, var(--tone) 85%, var(--fg));
	}
	.ch-title {
		font-size: 1.1rem;
	}
	.ch-done {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: 0.8rem;
		color: var(--good);
	}

	/* A light work surface inside the dark game, in system type, so the
	   artifacts read as real tools rather than game chrome. */
	.surface {
		--c-bg: color-mix(in srgb, var(--palette-slate) 10%, white);
		--c-panel: white;
		--c-fg: color-mix(in srgb, var(--palette-slate) 20%, black);
		--c-dim: color-mix(in srgb, var(--palette-slate) 70%, black);
		--c-line: color-mix(in srgb, var(--palette-slate) 25%, white);
		--c-accent: color-mix(in srgb, var(--palette-indigo) 60%, black);
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-strong);
		background: var(--c-bg);
		color: var(--c-fg);
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		font-size: 0.82rem;
		overflow: hidden;
		min-width: 0;
	}
	.tool-btn {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 5px 10px;
		border-radius: 6px;
		border: 1px solid var(--c-line, var(--border-strong));
		background: var(--c-panel, var(--glass));
		color: var(--c-fg, var(--fg));
		font: inherit;
		font-size: 0.78rem;
		cursor: pointer;
	}
	.tool-btn.on {
		border-color: var(--c-accent);
		color: var(--c-accent);
	}

	.b-bar {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 8px 10px;
		background: color-mix(in srgb, var(--palette-slate) 20%, white);
		border-bottom: 1px solid var(--c-line);
	}
	.b-btn {
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border: 0;
		border-radius: 6px;
		background: none;
		color: var(--c-fg);
		cursor: pointer;
	}
	.b-btn:disabled {
		opacity: 0.35;
		cursor: default;
	}
	.b-addr {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 4px;
		min-width: 0;
		padding: 2px 4px 2px 10px;
		border-radius: 999px;
		background: white;
		border: 1px solid var(--c-line);
		color: var(--c-dim);
	}
	.b-host {
		font-size: 0.8rem;
		color: var(--c-dim);
		white-space: nowrap;
	}
	.b-addr input {
		flex: 1;
		min-width: 40px;
		border: 0;
		outline: 0;
		background: none;
		color: var(--c-fg);
		font: inherit;
		font-size: 0.8rem;
	}
	.b-src {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 5px 10px;
		border-radius: 6px;
		border: 1px solid var(--c-line);
		background: white;
		color: var(--c-fg);
		font: inherit;
		font-size: 0.78rem;
		white-space: nowrap;
		cursor: pointer;
	}
	.b-src.on {
		background: var(--c-accent);
		border-color: var(--c-accent);
		color: white;
	}
	/* Beginner set: ring the tool to try first, without pressing it for them. */
	.b-src.point,
	.tool-btn.point {
		border-color: var(--palette-amber);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--palette-amber) 35%, transparent);
	}
	.b-page {
		min-height: 220px;
		background: var(--c-panel);
	}
	.club {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
		padding: 18px 22px 20px;
		font-size: 0.9rem;
	}
	.club header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		padding-bottom: 10px;
		border-bottom: 1px solid var(--c-line);
	}
	.club header b {
		font-size: 1.05rem;
		color: color-mix(in srgb, var(--palette-sky) 35%, black);
	}
	.club nav {
		display: flex;
		gap: 14px;
	}
	.club p,
	.club h2 {
		margin: 0;
	}
	.club h2 {
		font-size: 1.15rem;
	}
	.club-art {
		width: 100%;
		max-width: 420px;
		border-radius: 8px;
	}
	.club footer {
		margin-top: 6px;
		font-size: 0.74rem;
		color: var(--c-dim);
	}
	.a {
		padding: 0;
		border: 0;
		background: none;
		color: var(--c-accent);
		font: inherit;
		text-decoration: underline;
		cursor: pointer;
	}
	.club-btn {
		padding: 8px 16px;
		border-radius: 6px;
		border: 0;
		background: var(--c-accent);
		color: white;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	.f {
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-size: 0.8rem;
		color: var(--c-dim);
	}
	.f input,
	.f select {
		width: 220px;
		padding: 6px 8px;
		border-radius: 6px;
		border: 1px solid var(--c-line);
		background: white;
		font: inherit;
	}
	.thanks {
		color: color-mix(in srgb, var(--palette-emerald) 55%, black);
	}
	.p-plain {
		padding: 16px 22px;
		font-family: 'Times New Roman', serif;
		font-size: 0.95rem;
	}
	.p-plain h2 {
		margin: 0 0 10px;
		font-size: 1.5rem;
	}
	.idx {
		margin: 0;
		padding-left: 18px;
	}
	.p-text {
		margin: 0;
		padding: 14px 18px;
		font-family: var(--mono);
		font-size: 0.8rem;
		white-space: pre-wrap;
	}
	.blocked {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		padding: 34px 24px;
		text-align: center;
		color: color-mix(in srgb, var(--palette-rose) 55%, black);
	}
	.blocked p {
		margin: 0;
		max-width: 380px;
		color: var(--c-fg);
	}
	.devtools {
		border-top: 2px solid color-mix(in srgb, var(--palette-slate) 55%, white);
		background: white;
	}
	.dt-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 5px 10px;
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
		border-bottom: 1px solid var(--c-line);
		font-family: var(--mono);
		font-size: 0.7rem;
		color: var(--c-dim);
	}
	.dt-x {
		display: grid;
		place-items: center;
		border: 0;
		background: none;
		color: var(--c-dim);
		cursor: pointer;
	}
	.dt-empty {
		margin: 0;
		padding: 12px;
		color: var(--c-dim);
	}
	.src {
		max-height: 300px;
		overflow: auto;
		margin: 0;
		padding: 8px 0;
		counter-reset: ln;
		list-style: none;
		font-family: var(--mono);
		font-size: 0.74rem;
		line-height: 1.55;
	}
	.src li {
		counter-increment: ln;
		padding-right: 12px;
		white-space: pre;
		color: color-mix(in srgb, var(--palette-fuchsia) 35%, black);
	}
	.src li::before {
		content: counter(ln);
		display: inline-block;
		width: 34px;
		margin-right: 12px;
		padding-right: 8px;
		text-align: right;
		color: var(--palette-slate);
		border-right: 1px solid var(--c-line);
	}
	.src li.cmt {
		color: color-mix(in srgb, var(--palette-green) 55%, black);
	}

	.photo {
		display: flex;
		flex-wrap: wrap;
		gap: 0;
	}
	.photo figure {
		flex: 1 1 340px;
		margin: 0;
		min-width: 0;
	}
	.photo figure svg {
		display: block;
		width: 100%;
	}
	figcaption {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 8px 12px;
		background: var(--c-panel);
		border-top: 1px solid var(--c-line);
	}
	.exif {
		flex: 0 1 280px;
		margin: 0;
		padding: 10px 14px;
		background: var(--c-panel);
		border-left: 1px solid var(--c-line);
	}
	.exif-h {
		margin-bottom: 6px;
		font-weight: 700;
	}
	.exif > div:not(.exif-h) {
		display: grid;
		grid-template-columns: 96px 1fr;
		gap: 8px;
		padding: 4px 0;
		border-bottom: 1px solid var(--c-line);
	}
	.exif dt {
		color: var(--c-dim);
	}
	.exif dd {
		margin: 0;
		word-break: break-word;
	}

	.f-top {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 10px 12px;
		padding: 12px 14px;
		background: var(--c-panel);
		border-bottom: 1px solid var(--c-line);
	}
	.f-icon {
		display: grid;
		place-items: center;
		width: 34px;
		height: 42px;
		border-radius: 4px;
		background: color-mix(in srgb, var(--palette-rose) 55%, black);
		color: white;
		font-size: 0.62rem;
		font-weight: 800;
	}
	.f-name {
		flex: 1;
		min-width: 160px;
	}
	.f-name b,
	.f-name small {
		display: block;
	}
	.f-name small {
		color: var(--c-dim);
		font-size: 0.72rem;
	}
	.rename {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.rename label {
		display: flex;
		align-items: center;
		gap: 6px;
		color: var(--c-dim);
	}
	.rename .mono {
		color: var(--c-fg);
	}
	.rename select {
		padding: 4px 6px;
		border-radius: 6px;
		border: 1px solid var(--c-line);
		background: white;
		color: var(--c-fg);
		font: inherit;
	}
	.f-err {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		padding: 12px 14px;
		color: color-mix(in srgb, var(--palette-rose) 55%, black);
		border-bottom: 1px solid var(--c-line);
	}
	.f-err.txt {
		color: var(--c-dim);
		word-break: break-all;
		font-size: 0.74rem;
	}
	.opened {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		padding: 14px;
		border-bottom: 1px solid var(--c-line);
	}
	.opened svg {
		width: 100%;
		max-width: 460px;
		border: 1px solid var(--c-line);
	}
	.opened small {
		color: color-mix(in srgb, var(--palette-emerald) 55%, black);
	}
	.f-tools {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 12px;
		padding: 12px 14px;
	}
	.f-view {
		min-width: 0;
		overflow-x: auto;
	}
	.tabs {
		display: inline-flex;
		margin-bottom: 8px;
		border: 1px solid var(--c-line, var(--border-strong));
		border-radius: 6px;
		overflow: hidden;
	}
	.tabs button {
		padding: 4px 12px;
		border: 0;
		border-left: 1px solid var(--c-line, var(--border-strong));
		background: var(--c-panel, transparent);
		color: var(--c-fg, var(--fg));
		font: inherit;
		font-size: 0.78rem;
		cursor: pointer;
	}
	.tabs button:first-child {
		border-left: 0;
	}
	.tabs button.on {
		background: var(--c-accent, var(--tone));
		color: white;
	}
	.hex {
		border-collapse: collapse;
		font-family: var(--mono);
		font-size: 0.74rem;
		background: var(--c-panel);
	}
	.hex td {
		padding: 3px 8px;
		white-space: pre;
	}
	.hex .off {
		color: var(--palette-slate);
	}
	.hex .asc {
		color: var(--c-dim);
		border-left: 1px solid var(--c-line);
	}
	.strs {
		margin: 0;
		padding: 8px 12px;
		list-style: none;
		background: var(--c-panel);
		font-family: var(--mono);
		font-size: 0.76rem;
		line-height: 1.6;
	}
	.magic {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 16px;
		padding: 10px;
		border-radius: 8px;
		background: var(--c-panel);
		border: 1px solid var(--c-line);
	}
	.m-h {
		font-weight: 700;
	}
	.magic table {
		border-collapse: collapse;
		font-size: 0.76rem;
	}
	.magic td {
		padding: 2px 14px 2px 0;
	}
	.magic small {
		color: var(--c-dim);
		font-size: 0.72rem;
	}

	/* Crypto artifacts */
	.paper {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		padding: 18px 20px;
		border-radius: 4px;
		background: color-mix(in srgb, var(--palette-yellow) 15%, white);
		color: color-mix(in srgb, var(--palette-slate) 25%, black);
		box-shadow: 0 10px 24px -14px black;
		font-size: 0.88rem;
	}
	.paper small {
		color: color-mix(in srgb, var(--palette-slate) 70%, black);
	}
	.paper p {
		margin: 0;
	}
	.tape {
		position: absolute;
		top: -8px;
		left: 50%;
		width: 70px;
		height: 18px;
		transform: translateX(-50%) rotate(-3deg);
		background: rgba(220, 220, 200, 0.75);
	}
	.cipher {
		font-size: 1rem;
		letter-spacing: 0.04em;
		word-break: break-all;
	}
	.paper .tool-btn {
		--c-line: var(--palette-yellow);
		--c-panel: color-mix(in srgb, var(--palette-slate) 5%, white);
		--c-fg: color-mix(in srgb, var(--palette-slate) 25%, black);
	}
	.kw {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 150px;
		gap: 14px;
		align-items: center;
	}
	.robot {
		width: 100%;
	}
	.chat {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		padding: 12px 14px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border);
		background: var(--surface-raised);
	}
	.chat-h {
		display: flex;
		align-items: center;
		gap: 7px;
		width: 100%;
		padding-bottom: 8px;
		border-bottom: 1px solid var(--border);
		font-size: 0.8rem;
		color: var(--fg-dim);
	}
	.msg {
		max-width: 90%;
		padding: 8px 12px;
		border-radius: 12px 12px 12px 4px;
		background: var(--glass);
		border: 1px solid var(--border);
	}
	.msg p {
		margin: 2px 0 0;
		font-size: 0.88rem;
		line-height: 1.45;
	}
	.who {
		font-size: 0.7rem;
		font-weight: 700;
		color: color-mix(in srgb, var(--tone) 80%, var(--fg));
	}

	/* Logs */
	.term {
		border-radius: var(--radius-surface);
		border: 1px solid var(--border-strong);
		background: color-mix(in srgb, var(--palette-slate) 5%, black);
		overflow: hidden;
		min-width: 0;
	}
	.t-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 8px;
		padding: 8px 12px;
		background: color-mix(in srgb, var(--palette-slate) 10%, black);
		border-bottom: 1px solid var(--border);
		font-size: 0.72rem;
		color: var(--fg-dim);
	}
	.grep {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 4px 8px;
		border-radius: 6px;
		border: 1px solid var(--border-strong);
		background: var(--bg);
	}
	.grep input {
		width: 160px;
		border: 0;
		outline: 0;
		background: none;
		color: var(--fg);
		font-family: var(--mono);
		font-size: 0.76rem;
	}
	.t-lines {
		max-height: 340px;
		overflow: auto;
		margin: 0;
		padding: 6px 0;
		list-style: none;
		font-family: var(--mono);
		font-size: 0.72rem;
		line-height: 1.6;
	}
	.t-lines li {
		display: flex;
		align-items: baseline;
	}
	.ln {
		flex-shrink: 0;
		width: 34px;
		padding-right: 10px;
		text-align: right;
		color: color-mix(in srgb, var(--palette-slate) 50%, black);
	}
	.t-line {
		flex: 1;
		padding: 0 10px 0 0;
		border: 0;
		background: none;
		color: color-mix(in srgb, var(--palette-slate) 50%, white);
		font: inherit;
		text-align: left;
		white-space: pre;
		cursor: pointer;
	}
	.t-line:hover {
		background: color-mix(in srgb, var(--tone) 14%, transparent);
	}
	.t-empty {
		padding: 10px 14px;
		color: var(--fg-dim);
	}
	.t-foot {
		padding: 6px 12px;
		border-top: 1px solid var(--border);
		font-size: 0.7rem;
		color: var(--fg-dim);
	}

	/* Toolbox */
	.toolbox {
		border-radius: var(--radius-surface);
		border: 1px solid var(--border);
		background: var(--surface-raised);
	}
	.toolbox summary {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 10px 14px;
		font-weight: 600;
		font-size: 0.88rem;
		cursor: pointer;
	}
	.tb {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 0 14px 14px;
	}
	.tb .tabs {
		margin: 0;
		align-self: flex-start;
		border-color: var(--border-strong);
	}
	.tb .tabs button {
		background: transparent;
		border-color: var(--border-strong);
		color: var(--fg);
	}
	.tb .tabs button.on {
		background: var(--tone);
		color: var(--text-onaccent);
	}
	.tb textarea,
	.tb-opt input:not([type]) {
		box-sizing: border-box;
		width: 100%;
		padding: 8px 10px;
		border-radius: 8px;
		border: 1px solid var(--border-strong);
		background: var(--bg);
		color: var(--fg);
		font-family: var(--mono);
		font-size: 0.8rem;
		resize: vertical;
	}
	.tb-opt {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 0.84rem;
		color: var(--fg-muted);
	}
	.tb-opt span {
		white-space: nowrap;
	}
	.tb-opt input[type='range'] {
		flex: 1;
		accent-color: var(--tone);
	}
	.step {
		width: 28px;
		height: 28px;
		border-radius: 8px;
		border: 1px solid var(--border-strong);
		background: var(--glass);
		color: var(--fg);
		font: inherit;
		cursor: pointer;
	}
	.tb-opt b {
		min-width: 22px;
		text-align: right;
		color: var(--fg);
	}
	.tb-out {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 8px 10px;
		border-radius: 8px;
		border: 1px dashed var(--border-strong);
	}
	.tb-out span {
		font-family: var(--mono);
		font-size: 0.56rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.tb-out output {
		min-height: 1.2em;
		font-size: 0.86rem;
		word-break: break-all;
		white-space: pre-wrap;
		color: var(--fg);
	}
	.tb-out.err output {
		color: var(--bad);
	}
	.tb-tip {
		font-size: 0.74rem;
		color: var(--fg-dim);
	}

	/* Flag, scope call, hints */
	.flag {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 10px 12px;
		border-radius: var(--radius-surface);
		border: 1px solid color-mix(in srgb, var(--tone) 45%, var(--border));
		background: var(--surface-raised);
	}
	.flag > :global(svg) {
		flex-shrink: 0;
		color: var(--tone);
	}
	.flag input {
		flex: 1;
		min-width: 0;
		padding: 9px 12px;
		border-radius: 8px;
		border: 1px solid var(--border-strong);
		background: var(--bg);
		color: var(--fg);
		font-family: var(--mono);
		font-size: 0.9rem;
	}
	.choices {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.call-q {
		font-weight: 600;
	}
	.choice {
		padding: 10px 14px;
		border-radius: 10px;
		border: 1px solid var(--border-strong);
		background: var(--glass);
		color: var(--fg);
		font: inherit;
		font-size: 0.88rem;
		text-align: left;
		cursor: pointer;
	}
	.choice:hover:not(:disabled) {
		border-color: var(--tone);
	}
	.choice:disabled {
		cursor: default;
	}
	.choice.wrong {
		border-color: color-mix(in srgb, var(--bad) 55%, transparent);
		background: color-mix(in srgb, var(--bad) 8%, transparent);
	}
	.choice.right {
		border-color: color-mix(in srgb, var(--good) 60%, transparent);
		background: color-mix(in srgb, var(--good) 12%, transparent);
	}
	.note {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		padding: 10px 12px;
		border-radius: var(--radius-surface);
		border: 1px solid color-mix(in srgb, var(--bad) 45%, transparent);
		background: color-mix(in srgb, var(--bad) 10%, var(--bg));
		font-size: 0.85rem;
	}
	.note.ok {
		border-color: color-mix(in srgb, var(--good) 50%, transparent);
		background: color-mix(in srgb, var(--good) 10%, var(--bg));
	}
	.note :global(svg) {
		flex-shrink: 0;
	}
	.showme {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 12px 14px;
		border-radius: var(--radius-surface);
		border: 1px solid color-mix(in srgb, var(--tone) 45%, transparent);
		background: color-mix(in srgb, var(--tone) 8%, transparent);
	}
	.showme p {
		margin: 0;
		font-size: 0.88rem;
		line-height: 1.5;
	}
	.showme small {
		font-size: 0.8rem;
		color: var(--fg-muted);
	}
	.hints {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding-top: 12px;
		border-top: 1px solid var(--border);
	}
	.hint {
		display: flex;
		gap: 10px;
		margin: 0;
		font-size: 0.86rem;
		line-height: 1.45;
		color: var(--fg-muted);
	}
	.hint span {
		flex-shrink: 0;
		font-family: var(--mono);
		font-size: 0.66rem;
		padding-top: 2px;
		color: var(--tone);
	}
	.h-row {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 18px;
		font-size: 0.84rem;
	}

	/* Scoreboard */
	.side {
		position: sticky;
		top: 12px;
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 14px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border);
		background: var(--glass);
	}
	.ranks,
	.bycat {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.ranks li {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 10px;
		border-radius: 10px;
		border: 1px solid var(--border);
	}
	.ranks li.you {
		border-color: color-mix(in srgb, var(--tone) 55%, transparent);
		background: color-mix(in srgb, var(--tone) 10%, transparent);
	}
	.rk {
		font-family: var(--mono);
		font-size: 0.76rem;
		color: var(--fg-dim);
	}
	.rn {
		flex: 1;
		min-width: 0;
	}
	.rn b,
	.rn small {
		display: block;
	}
	.rn b {
		font-size: 0.84rem;
	}
	.rn small {
		font-size: 0.7rem;
		color: var(--fg-dim);
	}
	.rs {
		font-variant-numeric: tabular-nums;
	}
	.bycat li {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 0.8rem;
	}
	.bycat li span:first-of-type {
		flex: 1;
	}
	.dots {
		display: flex;
		gap: 4px;
	}
	.dots i {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		border: 1px solid var(--border-strong);
	}
	.dots i.on {
		background: var(--good);
		border-color: var(--good);
	}
	.dots i.sh {
		background: var(--fg-dim);
	}
	.foot {
		font-size: 0.72rem;
		line-height: 1.4;
		color: var(--fg-muted);
	}

	/* Debrief extras */
	.cats,
	.takeaways {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 10px;
		width: 100%;
	}
	.cats {
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
	.takeaways {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.cats li,
	.takeaways li {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 12px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--border);
		background: var(--surface-raised);
	}
	.cats b,
	.takeaways b {
		display: block;
		font-size: 0.88rem;
	}
	.cats small,
	.takeaways small {
		font-size: 0.78rem;
		line-height: 1.4;
		color: var(--fg-muted);
	}

	@container player (max-width: 860px) {
		.layout {
			grid-template-columns: 1fr;
		}
		.side {
			position: static;
			order: -1;
		}
		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.cats {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.takeaways {
			grid-template-columns: 1fr;
		}
	}
	@container player (max-width: 560px) {
		.scope-grid,
		.kw {
			grid-template-columns: 1fr;
		}
		.robot {
			max-width: 140px;
		}
	}
</style>
