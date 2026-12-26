<script lang="ts">
	// One of the kid's files, as its app's tile: the file's colour, the app's mark.
	import { Icon, type IconName } from 'showcase';
	import type { FileKind } from './backup.gen.js';

	let { kind, color, small = false }: { kind: FileKind | 'updates'; color?: string; small?: boolean } =
		$props();

	const MARK: Record<FileKind | 'updates', IconName> = {
		drawing: 'pencil',
		photos: 'image',
		game: 'castle',
		story: 'file-text',
		updates: 'refresh-cw'
	};
</script>

<span class="thumb" class:small class:updates={kind === 'updates'} style:--c={color} aria-hidden="true"
	><Icon name={MARK[kind]} size={small ? 17 : 22} /></span
>

<style>
	.thumb {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 38px;
		height: 38px;
		border-radius: 10px;
		background: color-mix(in srgb, var(--c, var(--palette-slate)) 22%, white);
		color: color-mix(in srgb, var(--c, var(--palette-slate)) 75%, black);
	}
	.small {
		width: 30px;
		height: 30px;
		border-radius: 8px;
	}
	.updates {
		background: color-mix(in srgb, var(--tone) 22%, transparent);
		color: var(--tone);
	}
</style>
