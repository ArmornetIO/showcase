<script lang="ts">
	interface SectionBarProps {
		label: string;
		/**
		 * The marketing site's bar: a short teal dash before the words, the words
		 * in teal, and the rule fading out after. Plain is the console's grey.
		 */
		accent?: boolean;
	}

	let { label, accent = false }: SectionBarProps = $props();
</script>

{#if accent}
	<div class="flex items-center gap-3">
		<span
			class="h-px w-6 flex-shrink-0 bg-[color-mix(in_srgb,var(--accent)_45%,transparent)]"
			aria-hidden="true"
		></span>
		<span
			class="font-(family-name:--mono) text-[11px] tracking-[0.22em] uppercase text-[var(--accent)] whitespace-nowrap flex-shrink-0"
		>
			{label}
		</span>
		<span
			class="flex-1 h-px bg-[linear-gradient(to_right,color-mix(in_srgb,var(--accent)_22%,transparent),transparent_92%)]"
			aria-hidden="true"
		></span>
	</div>
{:else}
	<div class="flex items-center gap-[10px]">
		<span class="font-(family-name:--mono) text-[11px] tracking-[0.3em] uppercase text-[var(--fg-dim)] whitespace-nowrap flex-shrink-0">
			{label}
		</span>
		<span
			class="flex-1 h-px bg-gradient-to-r from-[var(--border-strong)] to-transparent"
			aria-hidden="true"
		></span>
	</div>
{/if}
