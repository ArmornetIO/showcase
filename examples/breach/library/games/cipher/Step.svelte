<script lang="ts">
	// One turn of a dial or wheel, back or forward.
	import { Icon } from 'showcase';

	let {
		forward = false,
		size = 'md',
		label,
		disabled = false,
		onclick
	}: {
		forward?: boolean;
		/** lg on a bigger dial, xl under the young wheel. */
		size?: 'md' | 'lg' | 'xl';
		label: string;
		disabled?: boolean;
		onclick: () => void;
	} = $props();
</script>

<button class="step {size}" type="button" aria-label={label} {disabled} {onclick}
	><Icon name={forward ? 'chevron-right' : 'chevron-left'} size={size === 'xl' ? 22 : 16} /></button
>

<style>
	.step {
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		border-radius: 10px;
		border: 1px solid var(--border-strong);
		background: var(--glass);
		color: var(--fg);
		cursor: pointer;
	}
	.step:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.lg {
		width: 44px;
		height: 44px;
	}
	.xl {
		width: 56px;
		height: 48px;
		border-radius: 12px;
	}
</style>
