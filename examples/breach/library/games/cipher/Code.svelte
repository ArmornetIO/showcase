<script lang="ts">
	// A line of coded or decoded text, in the room's typewriter face. Green
	// once it reads as words; dim while it is the student's own draft.
	let { text, look }: { text: string; look?: 'solved' | 'draft' | 'coded' } = $props();
</script>

<p class={look}>{text}</p>

<style>
	p {
		margin: 10px 0 0;
		font-family: var(--mono);
		font-size: clamp(1.1rem, 3.4cqi, 1.6rem);
		letter-spacing: 0.12em;
		word-spacing: 0.3em;
		color: var(--fg);
	}
	.solved {
		color: var(--good);
	}
	.draft {
		color: var(--fg-muted);
	}
	.coded {
		margin-top: 6px;
		color: var(--accent-bright);
	}
</style>
