<script module lang="ts">
	/** One seat in a live session, as every live wire here lists it. */
	export interface RosterPerson {
		id: string;
		name: string;
		present: boolean;
	}

	const ALIASES = [
		'Otter', 'Heron', 'Lynx', 'Wren', 'Ibex', 'Finch', 'Marten', 'Puffin',
		'Badger', 'Kestrel', 'Hare', 'Newt', 'Robin', 'Stoat', 'Tern', 'Vole'
	];

	/** A stand-in name for a seat the session does not name: the same id always
	 *  draws the same one, so a person keeps theirs while they stay. */
	export function rosterAlias(id: string): string {
		let h = 0;
		for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
		return ALIASES[h % ALIASES.length];
	}

	export function rosterInitials(name: string): string {
		const parts = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
		const s = parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] ?? '?').slice(0, 2);
		return s.toUpperCase();
	}
</script>

<script lang="ts">
	import Avatar from './Avatar.svelte';
	import Tooltip from '../../primitives/status/Tooltip.svelte';

	interface LiveRosterProps {
		/** Everyone the session lists; those not present are left out. A person
		 *  with no name is drawn under a stand-in from their id. */
		people: RosterPerson[];
		/** This connection's own id, left out of the row. */
		youId?: string;
		/** Avatars drawn before the rest fold into a +N count. */
		max?: number;
		size?: number;
	}

	let { people, youId = '', max = 4, size = 22 }: LiveRosterProps = $props();

	const here = $derived(
		people
			.filter((p) => p.present && p.id !== youId)
			.map((p) => ({ id: p.id, name: p.name || rosterAlias(p.id) }))
	);
	const shown = $derived(here.slice(0, max));
	const rest = $derived(here.slice(max));
</script>

{#if here.length > 0}
	<div class="roster" role="group" aria-label="Viewing now">
		{#each shown as p (p.id)}
			<Tooltip content="{p.name} is here" placement="bottom">
				<Avatar initials={rosterInitials(p.name)} {size} shape="round" />
			</Tooltip>
		{/each}
		{#if rest.length > 0}
			<Tooltip content={rest.map((p) => p.name).join(', ')} placement="bottom">
				<span class="more" style:height="{size}px">+{rest.length}</span>
			</Tooltip>
		{/if}
	</div>
{/if}

<style>
	.roster {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}

	.more {
		display: inline-flex;
		align-items: center;
		font-family: var(--mono);
		font-size: 0.68rem;
		color: var(--fg-dim);
		padding: 0 2px;
	}
</style>
