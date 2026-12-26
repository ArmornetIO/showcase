<script lang="ts">
	// The address bar: the lock and the address are what a network can see, so
	// an unencrypted page wears the warning the way a phone shows it.
	import { Icon } from 'showcase';

	let { url, secure }: { url: string; secure: boolean } = $props();
</script>

<div class="url" class:bad={!secure}>
	<Icon name={secure ? 'lock' : 'alert-triangle'} size={12} />{#if !secure}Not secure ·{/if}
	{url}
</div>

<style>
	.url {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0 12px 10px;
		padding: 7px 10px;
		border-radius: 10px;
		background: var(--app-raised);
		font-size: 0.76rem;
		color: var(--app-fg);
		overflow-wrap: anywhere;
	}
	.bad {
		color: var(--app-warn);
	}
</style>
