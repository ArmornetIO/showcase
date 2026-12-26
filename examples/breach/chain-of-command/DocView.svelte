<script lang="ts">
	// A clue as the thing it is: a log reads as a log, a sticky note as a note.
	import type { Doc } from './data/types.js';

	let { doc, compact = false }: { doc: Doc; compact?: boolean } = $props();
</script>

<div class="doc {doc.type}" class:compact>
	{#if doc.type === 'log'}
		<div class="src">{doc.source}</div>
		<div class="scroll">
			<table>
				<thead><tr>{#each doc.head as h, i (i)}<th>{h}</th>{/each}</tr></thead>
				<tbody>
					{#each doc.rows as r, i (i)}
						<tr class:mark={doc.mark?.includes(i)}>{#each r as c, j (j)}<td>{c}</td>{/each}</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else if doc.type === 'note'}
		<p class="note">{doc.text}</p>
	{:else if doc.type === 'email'}
		<dl class="head">
			<dt>From</dt><dd>{doc.from}</dd>
			<dt>To</dt><dd>{doc.to}</dd>
			<dt>Date</dt><dd>{doc.date}</dd>
		</dl>
		<p class="subject">{doc.subject}</p>
		<p class="body">{doc.body}</p>
	{:else if doc.type === 'chat'}
		<div class="src"># {doc.channel.replace(/^#/, '')}</div>
		<ul class="msgs">
			{#each doc.msgs as m, i (i)}
				<li><span class="who">{m.who}</span><span class="t">{m.t}</span><p>{m.text}</p></li>
			{/each}
		</ul>
	{:else if doc.type === 'doc'}
		<p class="title">{doc.title}</p>
		<ul class="lines">
			{#each doc.lines as l, i (i)}<li class:mark={doc.mark?.includes(i)}>{l}</li>{/each}
		</ul>
	{:else if doc.type === 'diff'}
		<div class="src">{doc.file}</div>
		<pre>{#each doc.changes as l, i (i)}<span class="ln {l.op === '+' ? 'add' : l.op === '-' ? 'del' : ''}">{l.op ?? ' '} {l.t}
</span>{/each}</pre>
	{:else if doc.type === 'ticket'}
		<div class="tid"><span>{doc.id}</span><b>{doc.title}</b></div>
		<dl class="fields">
			{#each doc.fields as [k, v], i (i)}<dt>{k}</dt><dd>{v}</dd>{/each}
		</dl>
		{#if doc.body}<p class="body">{doc.body}</p>{/if}
	{:else if doc.type === 'calendar'}
		<div class="src">{doc.owner}</div>
		<ul class="cal">
			{#each doc.entries as e, i (i)}<li class:mark={doc.mark?.includes(i)}><span>{e.when}</span>{e.what}</li>{/each}
		</ul>
	{/if}
</div>

<style>
	.doc {
		--line: rgba(255, 255, 255, 0.08);
		font-size: 0.84rem;
		line-height: 1.45;
		color: #dbe4ea;
	}
	.src,
	.tid span {
		margin-bottom: 8px;
		font-family: var(--mono);
		font-size: 0.66rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #8da0ab;
	}
	.scroll {
		overflow-x: auto;
		border: 1px solid var(--line);
		border-radius: 8px;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-family: var(--mono);
		font-size: 0.72rem;
	}
	th,
	td {
		padding: 6px 9px;
		text-align: left;
		white-space: nowrap;
		border-bottom: 1px solid var(--line);
	}
	th {
		color: #8da0ab;
		font-weight: 500;
		background: rgba(255, 255, 255, 0.03);
	}
	tr:last-child td {
		border-bottom: 0;
	}
	tr.mark td {
		background: rgba(245, 196, 81, 0.12);
		color: #fde7a8;
	}
	.note {
		margin: 4px auto;
		max-width: 300px;
		padding: 18px 18px 22px;
		background: #fde047;
		color: #2a2205;
		font: 500 1.02rem/1.45 'Comic Sans MS', 'Marker Felt', 'Bradley Hand', cursive;
		transform: rotate(-1.5deg);
		box-shadow: 0 10px 24px rgba(0, 0, 0, 0.45);
	}
	.head,
	.fields {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 4px 12px;
		margin: 0 0 10px;
		font-size: 0.78rem;
	}
	dt {
		color: #8da0ab;
	}
	dd {
		margin: 0;
	}
	.subject,
	.title {
		margin: 0 0 8px;
		font-weight: 650;
		color: #fff;
	}
	.body {
		margin: 0;
		padding: 10px 12px;
		border-left: 2px solid rgba(255, 255, 255, 0.15);
		background: rgba(255, 255, 255, 0.03);
		white-space: pre-line;
	}
	.msgs {
		display: grid;
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.msgs .who {
		font-weight: 650;
		color: #7dd3fc;
	}
	.msgs .t {
		margin-left: 8px;
		font-size: 0.7rem;
		color: #6b7d88;
	}
	.msgs p {
		margin: 2px 0 0;
	}
	.lines,
	.cal {
		display: grid;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.lines li,
	.cal li {
		padding: 6px 10px;
		border-radius: 6px;
		background: rgba(255, 255, 255, 0.03);
	}
	.lines li.mark,
	.cal li.mark {
		background: rgba(245, 196, 81, 0.12);
		color: #fde7a8;
		box-shadow: inset 2px 0 0 #f5c451;
	}
	.cal span {
		display: inline-block;
		min-width: 9.5em;
		font-family: var(--mono);
		font-size: 0.72rem;
		color: #8da0ab;
	}
	pre {
		margin: 0;
		padding: 8px 0;
		overflow-x: auto;
		border: 1px solid var(--line);
		border-radius: 8px;
		font-family: var(--mono);
		font-size: 0.72rem;
		line-height: 1.6;
	}
	.ln {
		display: block;
		padding: 0 10px;
	}
	.ln.add {
		background: rgba(74, 222, 128, 0.1);
		color: #bbf7d0;
	}
	.ln.del {
		background: rgba(248, 113, 113, 0.1);
		color: #fecaca;
	}
	.tid {
		display: flex;
		align-items: baseline;
		gap: 10px;
		margin-bottom: 10px;
	}
	.tid b {
		color: #fff;
	}
	.compact {
		font-size: 0.76rem;
	}
</style>
