<script lang="ts">
	/**
	 * Save — the one way an action that changes data is pressed.
	 *
	 * Its guard is enforced here, in the component, and never by a prompt or a
	 * runbook, so no model output can get past it. `sensitive` (the default, and
	 * anything an org lists in its tightening) can only be pressed by a person; an
	 * agent may point at it. `versioned` — a change that makes a reviewable or
	 * revertible version — may be pressed by an agent's move after the operator's
	 * Apply. The guard stops the model, not the operator: a move can only do what
	 * the operator's own click does.
	 */
	import type { Snippet } from 'svelte';
	import Button, { type ButtonSize, type ButtonVariant } from './Button.svelte';
	import { hookPolicy, instanceKey, registerHook, type MoveResult } from '../../agent/hooks.svelte.js';

	export type SaveGuard = 'versioned' | 'sensitive';

	interface SaveProps {
		guard?: SaveGuard;
		/** Names this save for the agent and for the org's tightening list. */
		name?: string;
		variant?: ButtonVariant;
		size?: ButtonSize;
		disabled?: boolean;
		loading?: boolean;
		class?: string;
		onclick?: (e?: MouseEvent) => void | Promise<void>;
		children: Snippet;
	}

	let {
		guard = 'sensitive',
		name,
		variant = 'primary',
		size = 'md',
		disabled = false,
		loading = false,
		class: cls,
		onclick,
		children
	}: SaveProps = $props();

	let el = $state<HTMLSpanElement | null>(null);

	/** The guard in force: an org's list can only make a save stricter. */
	const effective = $derived<SaveGuard>(
		name && hookPolicy.forcedSensitive.includes(name) ? 'sensitive' : guard
	);

	$effect(() => {
		if (!el) return;
		const key = instanceKey('save', { name }, el, el.textContent ?? undefined);
		return registerHook({
			id: `save:${key}`,
			decl: { name: 'save', kind: 'move', description: 'A button that saves.', moves: ['click', 'point'] },
			guard: effective,
			summary: () => `${el?.textContent?.trim() ?? 'Save'} (${effective})`,
			read: () => ({ guard: effective, disabled }),
			element: () => el,
			apply: async (m): Promise<MoveResult> => {
				if (effective === 'sensitive') return { error: 'only a person can press this' };
				if (m.move !== 'click') return { error: 'a save only takes click' };
				if (disabled || loading) return { error: 'this save is not available right now' };
				await onclick?.();
				return { ok: true };
			}
		});
	});
</script>

<span bind:this={el} class="save-anchor">
	<Button {variant} {size} {disabled} {loading} hook={false} class={cls} onclick={(e) => onclick?.(e)}>
		{@render children()}
	</Button>
</span>

<style>
	.save-anchor {
		display: contents;
	}
</style>
