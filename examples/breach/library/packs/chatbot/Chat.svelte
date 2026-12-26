<script lang="ts">
	// The chat a draft is typed into: the district's Quill in a Chromebook
	// browser, light and plain with the school account badge real district
	// tools show, or Kindred on a phone with the sponsored banner that pays
	// for it always in view. Earlier sends sit above the draft.
	import { Icon } from 'showcase';
	import Browser from './Browser.svelte';
	import KindredPhone from './KindredPhone.svelte';
	import { CHATBOT, type Draft, type DraftOption, type Seg } from './chatbot.gen.js';

	let {
		draft,
		answered,
		thread
	}: {
		draft: Draft;
		answered: boolean;
		/** Earlier sends in the same app, newest last. */
		thread: { d: Draft; o: DraftOption }[];
	} = $props();

	const text = (segs: Seg[]) => segs.map((s) => s.t).join('');
	const sentText = (e: { d: Draft; o: DraftOption }) => e.o.sent ?? text(e.d.draft);
	const sentCode = (e: { d: Draft; o: DraftOption }) =>
		e.o.sentCode ?? (e.o.act === 'send' && e.d.code ? text(e.d.code) : '');
</script>

{#snippet bubbles()}
	<div class="thread">
		{#if !thread.length}
			<p class="sys-line">{draft.app === 'quill' ? 'New chat · Ask about any subject' : 'Hey Maya! What’s on your mind?'}</p>
		{/if}
		{#each thread as e (e.d.id)}
			{#if e.o.act === 'hold'}
				<p class="sys-line">Draft deleted · nothing sent</p>
			{:else}
				<div class="msg me">
					<div class="bubble">
						{sentText(e)}
						{#if sentCode(e)}<pre>{sentCode(e)}</pre>{/if}
						{#if e.o.attach}<span class="chip"><Icon name="file-text" size={12} />{e.o.attach}</span>{/if}
					</div>
				</div>
				{#if e.o.reply}
					<div class="msg bot">
						<span class="bot-av">{#if e.d.app === 'quill'}<Icon name="quill" size={14} />{:else}K{/if}</span>
						<div class="bubble">{e.o.reply}</div>
					</div>
				{/if}
			{/if}
		{/each}
	</div>
	<div class="composer">
		<div class="draft">
			{#if !answered}
				<span>{text(draft.draft)}</span>
				{#if draft.code}<pre>{text(draft.code)}</pre>{/if}
				{#if draft.attach}<span class="chip"><Icon name="file-text" size={12} />{draft.attach.t}</span>{/if}
			{:else}
				<span class="ph">Message {CHATBOT.apps[draft.app].name}…</span>
			{/if}
		</div>
		<span class="send" aria-hidden="true"><Icon name="arrow-up" size={15} /></span>
	</div>
{/snippet}

{#if draft.app === 'quill'}
	<Browser url="quill.northfieldusd.org/chat">
		<div class="quill">
			<div class="q-head">
				<span class="q-logo"><Icon name="quill" size={20} strokeWidth={2} /></span><b>Quill</b>
				<span class="badge"><Icon name="shield-check" size={12} />School account · not used for training</span>
			</div>
			{@render bubbles()}
		</div>
	</Browser>
{:else}
	<KindredPhone title="Kindred" sub="Online · always here for you" avatar>
		<div class="ad"><span>Sponsored</span>BrightBox self-care kits · 20% off tonight</div>
		{@render bubbles()}
	</KindredPhone>
{/if}

<style>
	.quill {
		--app-me: color-mix(in srgb, var(--palette-indigo) 60%, black);
		--app-me-fg: white;
		--app-bot: color-mix(in srgb, var(--palette-slate) 15%, white);
		--app-accent: color-mix(in srgb, var(--palette-indigo) 60%, black);
		--app-dim: color-mix(in srgb, var(--palette-slate) 80%, black);
		--app-field: white;
	}
	.q-head {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
		padding: 10px 14px;
		border-bottom: 1px solid var(--app-line);
	}
	.q-head b {
		font-size: 1.05rem;
		font-family: Georgia, 'Times New Roman', serif;
	}
	.q-logo {
		display: inline-flex;
		color: color-mix(in srgb, var(--palette-indigo) 60%, black);
	}
	.badge {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		margin-left: auto;
		padding: 3px 9px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--palette-slate) 15%, white);
		color: color-mix(in srgb, var(--palette-emerald) 55%, black);
		font-size: 0.7rem;
		font-weight: 600;
	}
	.ad {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 8px 12px 0;
		padding: 7px 10px;
		border-radius: 10px;
		background: color-mix(in srgb, var(--palette-purple) 25%, black);
		font-size: 0.74rem;
	}
	.ad span {
		padding: 1px 6px;
		border-radius: 4px;
		background: color-mix(in srgb, var(--palette-gold) 65%, white);
		color: color-mix(in srgb, var(--palette-purple) 15%, black);
		font-size: 0.62rem;
		font-weight: 700;
		text-transform: uppercase;
	}
	.thread {
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-height: 220px;
		padding: 14px;
	}
	.msg {
		display: flex;
		gap: 8px;
		max-width: 88%;
	}
	.msg.me {
		align-self: flex-end;
	}
	.msg .bubble {
		padding: 9px 13px;
		border-radius: 16px;
		font-size: 0.86rem;
		line-height: 1.45;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.msg.me .bubble {
		background: var(--app-me);
		color: var(--app-me-fg);
		border-bottom-right-radius: 4px;
	}
	.msg.bot .bubble {
		background: var(--app-bot);
		border-bottom-left-radius: 4px;
	}
	.bot-av {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 26px;
		height: 26px;
		border-radius: 50%;
		background: var(--app-accent);
		color: white;
		font-size: 0.75rem;
		font-weight: 800;
	}
	pre {
		margin: 6px 0 0;
		padding: 8px 10px;
		border-radius: 8px;
		background: rgba(0, 0, 0, 0.18);
		font-family: var(--mono);
		font-size: 0.72rem;
		line-height: 1.5;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		margin-top: 6px;
		padding: 4px 9px;
		border-radius: 8px;
		background: rgba(127, 127, 127, 0.18);
		font-size: 0.74rem;
	}
	.sys-line {
		align-self: center;
		margin: 6px 0;
		font-size: 0.74rem;
		color: var(--app-dim);
	}
	.composer {
		display: flex;
		align-items: flex-end;
		gap: 8px;
		margin: 0 12px 12px;
		padding: 8px 8px 8px 12px;
		border-radius: 18px;
		border: 1px solid var(--app-line);
		background: var(--app-field);
	}
	.draft {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		min-width: 0;
		font-size: 0.86rem;
		line-height: 1.45;
	}
	.draft pre {
		align-self: stretch;
	}
	.ph {
		color: var(--app-dim);
	}
	.send {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		background: var(--app-accent);
		color: white;
	}
</style>
