<script lang="ts">
	// The Armornet and Chain of Command lockup in the top left, which takes the
	// player back to the title screen. It steps aside wherever a screen needs
	// the corner; `children` sits beside it.
	import { ArmornetLogo } from 'showcase';
	import type { Snippet } from 'svelte';

	let { covered = false, onhome, children }: { covered?: boolean; onhome: () => void; children?: Snippet } = $props();
</script>

<header class="brand" class:covered>
	<button class="lockup" onclick={onhome}>
		<ArmornetLogo size={20} />
		<span>ARMORNET</span><i></i><span>CHAIN OF COMMAND</span>
	</button>
	{@render children?.()}
</header>

<style>
	.brand {
		position: absolute;
		top: 18px;
		left: 24px;
		z-index: 30;
		display: flex;
		align-items: flex-start;
		gap: 18px;
	}
	.lockup {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0;
		border: 0;
		background: none;
		color: #fff;
		font: 700 0.82rem/1 var(--mono);
		letter-spacing: 0.16em;
		cursor: pointer;
	}
	.lockup i {
		width: 1px;
		height: 16px;
		background: rgba(255, 255, 255, 0.3);
	}
	.lockup span:last-child {
		color: #b9c5cc;
		font-weight: 500;
	}
	/* On a case the case card takes the top left; the lockup steps aside. */
	:global(.cc:has(.topbar)) .lockup,
	.covered .lockup {
		display: none;
	}
</style>
