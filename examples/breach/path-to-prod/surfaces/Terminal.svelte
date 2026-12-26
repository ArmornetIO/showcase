<script lang="ts">
	// What is in front of you when a request or a question comes in: who asked,
	// the command, and the facts you can see, as a terminal shows them.
	let { who, cmd, prompt, lines = [] }: { who?: string; cmd?: string; prompt?: string; lines?: string[] } = $props();
</script>

<div class="term">
	<div class="bar">
		<span class="dots"><i></i><i></i><i></i></span>
		{#if who}<span class="who">{who}</span>{/if}
	</div>
	{#if cmd}
		<pre class="cmd"><span class="ps">$</span> {cmd}</pre>
	{:else if prompt}
		<p class="ask">{prompt}</p>
	{/if}
	{#if lines.length}
		<ul class="facts">
			{#each lines as l (l)}<li>{l}</li>{/each}
		</ul>
	{/if}
</div>

<style>
	.term {
		border-radius: var(--radius-surface);
		overflow: hidden;
		border: 1px solid var(--border-strong);
		background: var(--surface-strong);
	}
	.bar {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 10px 14px;
		background: var(--surface-raised);
		border-bottom: 1px solid var(--border);
		font-family: var(--mono);
		font-size: 0.74rem;
	}
	.dots {
		display: flex;
		gap: 6px;
	}
	.dots i {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--border-strong);
	}
	.who {
		color: var(--fg-muted);
	}
	.cmd,
	.ask {
		margin: 0;
		padding: 20px 20px 8px;
		white-space: pre-wrap;
		word-break: break-word;
	}
	.cmd {
		font-family: var(--mono);
		font-size: clamp(1rem, 2.2vw, 1.3rem);
	}
	.ask {
		font-size: 1.02rem;
		line-height: 1.5;
	}
	.ps {
		color: var(--accent);
	}
	.facts {
		margin: 0;
		padding: 6px 20px 18px 38px;
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-family: var(--mono);
		font-size: 0.8rem;
		color: var(--fg-muted);
	}
	.facts li::marker {
		content: '# ';
		color: var(--fg-dim);
	}
</style>
