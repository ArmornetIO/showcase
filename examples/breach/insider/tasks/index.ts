import type { Component } from 'svelte';
import type { TaskGameProps, TaskKey } from './types.js';
import SortMail from './SortMail.svelte';
import SignInVisitor from './SignInVisitor.svelte';
import ReviewCode from './ReviewCode.svelte';
import PatchLaptop from './PatchLaptop.svelte';
import SwapDrive from './SwapDrive.svelte';
import ReadBuildLogs from './ReadBuildLogs.svelte';
import RotateKeys from './RotateKeys.svelte';
import TraceCable from './TraceCable.svelte';
import CheckUplink from './CheckUplink.svelte';
import BrewCoffee from './BrewCoffee.svelte';
import DropPackage from './DropPackage.svelte';
import CommitChange from './CommitChange.svelte';
import BuildStep from './BuildStep.svelte';
import SignArtifact from './SignArtifact.svelte';
import CallHome from './CallHome.svelte';

export { TASK_INFO, SHIFT_ORDER, WORM_ORDER, type TaskInfo } from './info.js';
export { TASK_HOST, type TaskHost, type TaskGameProps, type TaskKey, type TaskResult, type ShiftTask, type WormStep } from './types.js';
export { default as TaskFrame } from './TaskFrame.svelte';

/** The mini-game played for each task and worm step. */
export const TASK_GAMES: Record<TaskKey, Component<TaskGameProps>> = {
	sort_mail: SortMail,
	greet_visitor: SignInVisitor,
	review_code: ReviewCode,
	patch_laptop: PatchLaptop,
	swap_drive: SwapDrive,
	read_build_logs: ReadBuildLogs,
	rotate_keys: RotateKeys,
	trace_cable: TraceCable,
	check_uplink: CheckUplink,
	brew_coffee: BrewCoffee,
	drop: DropPackage,
	commit: CommitChange,
	build: BuildStep,
	sign: SignArtifact,
	call: CallHome,
};
