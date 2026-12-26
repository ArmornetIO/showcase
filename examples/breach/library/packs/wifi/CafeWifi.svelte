<script lang="ts">
	// Café Wi-Fi: an afternoon at a made-up café, played on the phone a student
	// carries. Join a network, meet a sign-in page that wants a school login,
	// decide what each errand is safe to do on the café's network, then set five
	// apps' location access. A recap shows what the stranger at the next table
	// and a follower could have learned from those exact choices. The shared
	// Ladder runs across every call, so a level up draws harder errands (and
	// opens the weather app wide). The play is the Library host's; the
	// afternoon and its words are wifi.yaml.
	import { untrack } from 'svelte';
	import Options, { type OptionResult } from '../../../minigames/parts/Options.svelte';
	import TaskText from '../../../minigames/parts/Task.svelte';
	import Phone from '../../../minigames/surfaces/Phone.svelte';
	import { judge, startOf } from '../../../minigames/settings/judge.js';
	import type { Values } from '../../../minigames/rounds.gen.js';
	import AppDots from './AppDots.svelte';
	import ErrandPage from './ErrandPage.svelte';
	import LocationSettings from './LocationSettings.svelte';
	import MenuBoard from './MenuBoard.svelte';
	import NetworkList from './NetworkList.svelte';
	import Portal from './Portal.svelte';
	import Recap from './Recap.svelte';
	import { Ladder, type Attempt } from '../../games/ladder.svelte.js';
	import Session from '../../Session.svelte';
	import { playOf, stageOf } from '../../session/play.js';
	import type { Call, SettingsRules, SettingsStep as Step } from '../../session/settings.svelte.js';
	import { WIFI, type Errand } from './wifi.gen.js';

	let { level: startAt, onanswer }: { level?: number; onanswer?: (a: Attempt) => void } = $props();
	// Read once: a new starting level remounts the game.
	const ladder = untrack(() => new Ladder('wifi', { start: startAt, onanswer }));

	const { cafe: CAFE, friend: FRIEND, networks: NETS, portal: PORTAL, apps: APPS, screens } = WIFI;
	const TASK_ROUNDS = 4;
	const STEPS = 2 + TASK_ROUNDS + APPS.length;
	const CHOICES = WIFI.settings.find((s) => s.id === 'connection')!.options;
	const safeNet = (id: string) => !!screens.network.safe?.network.includes(id);
	const safePortal = (id: string) => !!screens.portal.safe?.portal.includes(id);
	const choiceLabel = (c: string) => CHOICES.find((x) => x.id === c)!.label;

	type Phase = 'network' | 'portal' | 'task' | 'app';
	let phase = $state<Phase>('network');
	let answered = $state(false);
	// A pick waits for Continue, so a stray tap doesn't lock in an answer.
	let picked = $state<string | null>(null);
	let info = $state<string | null>(null);
	let checked = $state<string[]>([]);

	let net = $state<string | null>(null);
	let portal = $state<string | null>(null);
	let cur = $state<Errand>(WIFI.errands[0]);
	let used = $state<string[]>([]);
	let tasks = $state<{ task: Errand; choice: string; ok: boolean }[]>([]);
	let appIdx = $state(0);
	let appValues = $state<Values>({});
	let apps = $state<{ id: string; ok: boolean }[]>([]);

	const step = $derived((net ? 1 : 0) + (portal !== null ? 1 : 0) + tasks.length + apps.length);
	const safe = $derived(
		(net && safeNet(net) ? 1 : 0) +
			(portal !== null && safePortal(portal) ? 1 : 0) +
			tasks.filter((t) => t.ok).length +
			apps.filter((a) => a.ok).length
	);
	const app = $derived(APPS[appIdx]);
	// Only the student who joined the fake network sees the page on their own
	// phone; everyone else watches a friend meet it, so every path plays it.
	const own = $derived(net === 'twin');
	const onWifi = $derived(phase !== 'network' && net !== 'data');

	function start() {
		phase = 'network';
		answered = false;
		net = portal = null;
		tasks = [];
		apps = [];
		used = [];
		checked = [];
		appIdx = 0;
	}

	function openInfo(id: string) {
		info = info === id ? null : id;
		if (!checked.includes(id)) checked = [...checked, id];
	}

	const said = (item: string, ok: boolean, text: string): Call => ({ item, ok, title: ok ? 'Right.' : 'Not quite.', text });

	// Each step is built when it's reached: the errand is drawn at the level
	// the Ladder has got to, and the app page starts at it.
	function next(): Step | null {
		if (answered) {
			if (phase === 'network') phase = 'portal';
			else if (phase === 'portal') phase = 'task';
			else if (phase === 'task' && tasks.length >= TASK_ROUNDS) phase = 'app';
			else if (phase === 'app') appIdx += 1;
		}
		answered = false;
		picked = info = null;
		if (phase === 'network')
			return pick(screens.network.hint!, 'Next', () => {
				const n = NETS.find((x) => x.id === picked)!;
				net = n.id;
				return said(`network-${n.id}`, safeNet(n.id), n.why);
			});
		if (phase === 'portal')
			return pick(screens.portal.hint!, 'Next', () => {
				const o = PORTAL.find((x) => x.id === picked)!;
				portal = o.id;
				return said(`portal-${PORTAL.indexOf(o)}`, safePortal(o.id), o.why);
			});
		if (phase === 'task') {
			cur = ladder.pick(WIFI.errands, used);
			used = [...used, cur.id];
			const t = cur;
			return pick(t.hint, tasks.length + 1 >= TASK_ROUNDS ? 'On to location' : 'Next', () => {
				const ok = judge(t, { connection: picked! }, WIFI.settings).ok;
				tasks = [...tasks, { task: t, choice: picked!, ok }];
				const right = t.safe!.connection;
				return said(t.id, ok, ok ? t.why : `Better: ${right.map(choiceLabel).join(', or ')}. ${t.why}`);
			});
		}
		if (appIdx >= APPS.length) return null;
		const a = APPS[appIdx];
		appValues = startOf(a, ladder.level);
		return {
			hint: a.hint,
			judge: () => {
				const j = judge(a, appValues, WIFI.settings);
				apps = [...apps, { id: a.id, ok: j.ok }];
				answered = true;
				return said(`app-${a.id}`, j.ok, j.text);
			},
			next: appIdx + 1 >= APPS.length ? 'See what they saw' : 'Next'
		};
	}

	// A step that is one pick from a list, judged once Continue is pressed.
	function pick(hint: string, nextLabel: string, call: () => Call): Step {
		return {
			hint,
			ready: () => picked !== null,
			judge: () => {
				answered = true;
				return call();
			},
			next: nextLabel
		};
	}

	const stageName = $derived(phase === 'app' ? 'Stage 2 of 3 · Location' : 'Stage 1 of 3 · Get online');

	// The recap is built from the student's own calls, so it changes with them.
	const strangerRows = $derived.by(() => {
		const rows: { text: string; leak: boolean }[] = [];
		const n = NETS.find((x) => x.id === net);
		if (n) rows.push({ text: n.cost ?? n.seen ?? '', leak: !safeNet(n.id) });
		const o = PORTAL.find((x) => x.id === portal);
		if (o) {
			const seen = o.cost ?? o.seen ?? '';
			rows.push({
				text: own ? seen : `${FRIEND}’s phone: ${seen.charAt(0).toLowerCase()}${seen.slice(1)}`,
				leak: !safePortal(o.id)
			});
		}
		for (const t of tasks)
			rows.push({
				text: !t.ok
					? (t.task.cost ?? '')
					: t.choice === 'wifi'
						? `${t.task.brand}: the site’s name only; HTTPS kept the page encrypted`
						: `${t.task.brand || 'The portal'}: nothing; you didn’t do it on their network`,
				leak: !t.ok
			});
		return rows;
	});
	const followerRows = $derived(apps.map((a) => ({ def: APPS.find((x) => x.id === a.id)!, leak: !a.ok })));
	const pins = $derived([...new Set(followerRows.filter((r) => r.leak && r.def.pin).map((r) => r.def.pin!))]);

	// Once answered, how each option came out: right, the student's wrong
	// pick, or neither.
	const results = (ids: string[], isSafe: (id: string) => boolean, mine: string | null) =>
		answered
			? (Object.fromEntries(ids.map((id) => [id, isSafe(id) ? 'right' : mine === id ? 'wrong' : 'off'])) as Record<
					string,
					OptionResult
				>)
			: undefined;

	const play = playOf(WIFI.plays);
	const stage = stageOf(play, 'settings');
	const rules: SettingsRules = {
		width: 'minmax(0, 0.9fr)',
		stats: () => [
			{ label: 'Step', value: `${Math.min(step + (answered ? 0 : 1), STEPS)}/${STEPS}` },
			{ label: 'Level', value: `${ladder.level}` },
			{ label: 'Safe calls', value: `${safe}` }
		],
		progress: () => step / STEPS,
		start,
		next,
		miss: (hadSupport) => (hadSupport ? null : (stage.miss?.any ?? null))
	};
</script>

<Session
	{ladder}
	{play}
	settings={rules}
	debrief={{
		score: () => safe,
		line: () =>
			`${safe} of ${STEPS} safe calls · finished at level ${ladder.level}${
				checked.length ? ` · checked ${checked.length} network${checked.length === 1 ? '' : 's'} before joining` : ''
			}`
	}}
>
	{#snippet brief()}
		<span class="stage">{stageName}</span>
		{#if phase === 'network'}
			<TaskText>
				You’re at {CAFE.name} after school with an hour of homework. Pick the connection you’d use, then
				Continue.
			</TaskText>
			<MenuBoard />
		{:else if phase === 'portal'}
			<TaskText>
				{#if own}
					You joined Free_Coffee_WiFi, and a sign-in page slides up. What do you do?
				{:else}
					{FRIEND} sits down and holds out her phone. She joined Free_Coffee_WiFi and this page slid up.
					What should she do?
				{/if}
			</TaskText>
			<Options
				items={PORTAL.map((o) => ({ id: o.id, text: o.label }))}
				bind:picked
				results={results(PORTAL.map((o) => o.id), safePortal, portal)}
			/>
		{:else if phase === 'task'}
			<TaskText>You’re on {CAFE.ssid} now. Errand {tasks.length + (answered ? 0 : 1)} of {TASK_ROUNDS}:</TaskText>
			<p class="want">{cur.want}</p>
			<Options
				items={CHOICES.map((c) => ({ id: c.id, text: c.label! }))}
				bind:picked
				results={results(CHOICES.map((c) => c.id), (id) => cur.safe!.connection.includes(id), tasks.at(-1)?.choice ?? null)}
			/>
		{:else}
			<TaskText>
				Back home, you open Location settings. Set {app.name} the way you’d want it, right on the phone,
				then Continue. Leaving it as it is counts as a choice.
			</TaskText>
			<AppDots now={appIdx} results={apps} />
		{/if}
	{/snippet}

	{#snippet device({ answered })}
		<div class="device">
			{#if phase === 'portal' && !own}<span class="owner">{FRIEND}’s phone</span>{/if}
			<Phone
				time={phase === 'portal' && !own ? '3:41' : '3:42'}
				network={(phase === 'portal' && !own) || onWifi ? 'wifi' : '5g'}
			>
				{#if phase === 'network'}
					<NetworkList bind:picked joined={net} {answered} {info} oninfo={openInfo} />
				{:else if phase === 'portal'}
					<Portal />
				{:else if phase === 'task'}
					<ErrandPage task={cur} />
				{:else}
					<LocationSettings {app} bind:values={appValues} {answered} />
				{/if}
			</Phone>
		</div>
	{/snippet}

	{#snippet recap()}
		<Recap stranger={strangerRows} follower={followerRows} {pins} />
	{/snippet}

	{#snippet summary()}
		<div>
			<span class="label">Takeaways</span>
			<ul class="takeaways">
				<li>Join the network the place posts, or use your own data. Signal strength and “free” say nothing about who runs it.</li>
				<li>Wi-Fi never needs your school password. A sign-in page that asks for it is the trap.</li>
				<li>The lock protects the trip, not the destination: read the address, and never click past a certificate warning.</li>
				<li>Location goes to apps that need it, only while you use them, and never inside the photos you post.</li>
			</ul>
		</div>
	{/snippet}
</Session>

<style>
	.stage {
		font-family: var(--mono);
		font-size: 0.62rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.want {
		margin: 0;
		padding: 12px 14px;
		border-left: 3px solid var(--tone);
		border-radius: 0 var(--radius-control) var(--radius-control) 0;
		background: color-mix(in srgb, var(--tone) 8%, transparent);
		font-size: 1.02rem;
		font-weight: 600;
	}
	.device {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
	}
	.owner {
		font-size: 0.78rem;
		color: var(--fg-muted);
	}
	.label {
		font-family: var(--mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.takeaways {
		margin: 0;
		padding-left: 18px;
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 0.9rem;
		line-height: 1.5;
	}
</style>
