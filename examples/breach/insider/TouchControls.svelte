<script lang="ts" module>
	import { WALKER_DEFAULTS, type WalkerTuning } from 'showcase';

	/** What the thumbs ask the walker for, read by InsiderThreat's tick every
	 *  frame. A plain object, written in place, so a drag costs no render. */
	export interface TouchPad {
		forward: number;
		strafe: number;
		run: boolean;
		jump: boolean;
		crouch: boolean;
		/** How far the next jump was charged, 0 for a plain one, 1 for a launch. */
		charge: number;
	}
	export const touchPad = (): TouchPad => ({ forward: 0, strafe: 0, run: false, jump: false, crouch: false, charge: 0 });

	// ponytail: crouch only lowers the eye and the pace; the box stays standing
	// height, so it can't duck under anything until the walker grows a crouch.
	const CROUCH = { eye: 1.05, walkSpeed: 2.5 };
	const LAUNCH_MAX = 15; // m/s at full charge; the walker's own jump is 7.5

	/** The walker's tuning with the pad's crouch and launch laid over it. */
	export function padTuning<T extends Partial<WalkerTuning>>(base: T, pad: TouchPad): T {
		if (!pad.crouch && !pad.charge) return base;
		const jump = base.jumpSpeed ?? WALKER_DEFAULTS.jumpSpeed;
		return { ...base, jumpSpeed: jump + pad.charge * Math.max(0, LAUNCH_MAX - jump), ...(pad.crouch ? CROUCH : {}) };
	}
</script>

<script lang="ts">
	// ── The phone's thumbs ────────────────────────────────────────────────────
	// Left half: a floating stick that spawns under the thumb, runs at the rim,
	// and locks a sprint when dragged up past the rim into the chip. Bottom
	// right: the jump slot — tap to jump, hold to charge a launch — with sprint
	// and crouch toggles arced round it under the same thumb. The right half's
	// drag-to-look is the canvas's own (InsiderThreat.svelte); the station slot
	// above jump is OfficeHud's, since the work it does is. Designed in
	// showcase/src/routes/mockups/insider-touch.
	import { Icon } from 'showcase';

	interface Props {
		pad: TouchPad;
		/** In the air: the jump slot is spent until you land. */
		airborne: boolean;
	}
	let { pad, airborne }: Props = $props();

	// ── Feel: every number a playtest would tune ───────────────────────────────
	const STICK_R = 40; // px, knob travel
	const DEAD = 0.14;
	const RUN_AT = 0.9;
	const LOCK_AT = 2.1; // stick radii above the anchor that arms the sprint lock
	const TAP_MS = 140; // shorter than this is a plain jump
	const CHARGE_MS = 650;

	let sprint = $state(false);
	let crouch = $state(false);

	// ── Stick ─────────────────────────────────────────────────────────────────
	let stick = $state({ x: 0, y: 0 });
	let anchor = $state<{ x: number; y: number } | null>(null); // px inside .move
	let stickId: number | null = null;
	let lockHot = $state(false);
	let sprintLock = $state(false);
	const mag = $derived(Math.hypot(stick.x, stick.y));
	const running = $derived(!crouch && (sprint || sprintLock || mag >= RUN_AT));

	function stickDown(e: PointerEvent) {
		const el = e.currentTarget as HTMLElement;
		el.setPointerCapture(e.pointerId);
		stickId = e.pointerId;
		sprintLock = false;
		const r = el.getBoundingClientRect();
		const m = STICK_R + 24;
		anchor = { x: clamp(e.clientX - r.left, m, r.width - m), y: clamp(e.clientY - r.top, m + 40, r.height - m) };
		stickMove(e);
	}
	function stickMove(e: PointerEvent) {
		if (e.pointerId !== stickId || !anchor) return;
		const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
		let x = (e.clientX - r.left - anchor.x) / STICK_R, y = (e.clientY - r.top - anchor.y) / STICK_R;
		lockHot = y < -LOCK_AT && Math.abs(x) < 1;
		const m = Math.hypot(x, y);
		if (m > 1) [x, y] = [x / m, y / m];
		stick = m < DEAD ? { x: 0, y: 0 } : { x, y };
		pad.forward = -stick.y;
		pad.strafe = stick.x;
		pad.run = !crouch && (sprint || Math.hypot(x, y) >= RUN_AT);
	}
	function stickUp(e: PointerEvent) {
		if (e.pointerId !== stickId) return;
		stickId = null;
		anchor = null;
		stick = { x: 0, y: 0 };
		if (lockHot) {
			sprintLock = true;
			crouch = pad.crouch = false;
			buzz(12);
		}
		lockHot = false;
		Object.assign(pad, sprintLock ? { forward: 1, strafe: 0, run: true } : { forward: 0, strafe: 0, run: false });
	}

	// ── Jump slot ─────────────────────────────────────────────────────────────
	// The charge outline is a CSS animation; release reads the clock, so a held
	// thumb costs no frames.
	let jumpId: number | null = null;
	let heldAt = 0;
	let charging = $state(false);
	let launched = $state(0); // bumps per launch, keys the edge pulse
	function jumpDown(e: PointerEvent) {
		if (airborne) return;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		jumpId = e.pointerId;
		heldAt = performance.now();
		charging = true;
	}
	function jumpUp(e: PointerEvent) {
		if (e.pointerId !== jumpId) return;
		jumpId = null;
		charging = false;
		const held = performance.now() - heldAt;
		const c = held < TAP_MS ? 0 : Math.min(1, (held - TAP_MS) / CHARGE_MS);
		pad.charge = c;
		if (c > 0.5) {
			launched++;
			buzz(c >= 1 ? [8, 30, 20] : 10);
		}
		crouch = pad.crouch = false;
		pad.jump = true;
		// Long enough for a fixed step to see it at any frame rate.
		setTimeout(() => (pad.jump = false), 50);
	}

	// ── Gait toggles ──────────────────────────────────────────────────────────
	// Sprint and crouch cancel each other. Sprint also stops a locked autorun,
	// so the lit slot is always the one that turns it off.
	function toggleSprint() {
		if (sprintLock) {
			sprintLock = sprint = false;
			Object.assign(pad, { forward: 0, strafe: 0, run: false });
		} else {
			sprint = !sprint;
			if (sprint) crouch = pad.crouch = false;
			pad.run = sprint || mag >= RUN_AT;
		}
		buzz(8);
	}
	function toggleCrouch() {
		crouch = pad.crouch = !crouch;
		if (crouch) {
			sprint = false;
			if (sprintLock) {
				sprintLock = false;
				Object.assign(pad, { forward: 0, strafe: 0 });
			}
			pad.run = false;
		} else pad.run = mag >= RUN_AT;
		buzz(8);
	}

	const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
	const buzz = (p: number | number[]) => navigator.vibrate?.(p);
</script>

<!-- Under the HUD: anything on the left half that is not a button is the stick's. -->
<div class="move" role="presentation" onpointerdown={stickDown} onpointermove={stickMove} onpointerup={stickUp} onpointercancel={stickUp}>
	<div
		class="stick"
		class:live={!!anchor}
		class:run={running}
		style:left={anchor ? `${anchor.x}px` : null}
		style:top={anchor ? `${anchor.y}px` : null}
	>
		<span class="knob" style:translate="{stick.x * STICK_R}px {stick.y * STICK_R}px">
			{#if sprintLock}<Icon name="lock" size={14} />{/if}
		</span>
		{#if anchor && stick.y < -0.6}
			<span class="chip lock" class:hot={lockHot}><Icon name="lock" size={12} /> sprint</span>
		{/if}
		{#if sprintLock}<span class="chip cap">sprint · tap to stop</span>{/if}
	</div>
</div>

<!-- Right thumb: jump, with sprint and crouch arced round it. -->
<div class="slots">
	<button
		type="button"
		class="slot jump"
		class:filling={charging}
		class:spent={airborne}
		aria-label="Jump. Hold to launch."
		style:--fill-ms="{CHARGE_MS}ms"
		style:--fill-delay="{TAP_MS}ms"
		onpointerdown={jumpDown}
		onpointerup={jumpUp}
		onpointercancel={jumpUp}
	>
		<span class="ring"></span>
		<span class="chev"><Icon name="chevron-up" size={22} strokeWidth={2.25} /><Icon name="chevron-up" size={22} strokeWidth={2.25} /></span>
		<span class="slot-name">{charging ? 'launch' : 'jump'}</span>
	</button>
	<button
		type="button"
		class="slot alt"
		class:on={running && (sprint || sprintLock)}
		style:--dx="-98px"
		style:--dy="6px"
		aria-label="Sprint"
		aria-pressed={sprint || sprintLock}
		onclick={toggleSprint}
	>
		<Icon name="zap" size={18} />
		<span class="slot-name">sprint</span>
	</button>
	<button
		type="button"
		class="slot alt"
		class:on={crouch}
		style:--dx="-76px"
		style:--dy="-76px"
		aria-label="Crouch"
		aria-pressed={crouch}
		onclick={toggleCrouch}
	>
		<span class="chev"><Icon name="chevron-down" size={18} strokeWidth={2.25} /><Icon name="chevron-down" size={18} strokeWidth={2.25} /></span>
		<span class="slot-name">crouch</span>
	</button>
</div>

{#key launched}
	{#if launched}<div class="pulse" aria-hidden="true"></div>{/if}
{/key}

<style>
	/* The slot's outline fill animates a custom property, so it must be typed. */
	@property --p {
		syntax: '<percentage>';
		inherits: true;
		initial-value: 0%;
	}

	.move,
	.slots {
		--plate: color-mix(in srgb, var(--bg-elev) 88%, transparent);
		--idle-line: color-mix(in srgb, var(--fg) 22%, transparent);
		font-family: var(--mono);
		user-select: none;
		-webkit-user-select: none;
	}
	/* Below the scoreboard row, so the radar and the menu keep their taps. */
	.move {
		position: absolute;
		top: 72px;
		bottom: 0;
		left: 0;
		width: 44%;
		touch-action: none;
	}

	/* ── Stick: a slot-treated ring, a flat knob ─────────────────────────── */
	.stick {
		--d: 104px;
		--hue: var(--fg);
		position: absolute;
		left: calc(env(safe-area-inset-left) + 36px + var(--d) / 2);
		/* At rest, on the jump slot's centre line: .slots bottom + half a slot. */
		top: calc(100% - env(safe-area-inset-bottom) - 66px);
		width: var(--d);
		height: var(--d);
		margin: calc(var(--d) / -2) 0 0 calc(var(--d) / -2);
		border-radius: var(--r-pill);
		border: 1.5px solid var(--idle-line);
		background: color-mix(in srgb, var(--bg) 40%, transparent);
		backdrop-filter: blur(6px);
		pointer-events: none;
		transition:
			border-color 120ms,
			box-shadow 120ms,
			background 120ms;
	}
	.stick.live {
		border-color: color-mix(in srgb, var(--fg) 45%, transparent);
	}
	.stick.run {
		--hue: var(--accent);
		border-color: var(--accent);
		box-shadow: 0 0 14px color-mix(in srgb, var(--accent) 30%, transparent);
	}
	.knob {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 44px;
		height: 44px;
		margin: -22px 0 0 -22px;
		display: grid;
		place-items: center;
		border-radius: var(--r-pill);
		border: 1.5px solid color-mix(in srgb, var(--fg) 40%, transparent);
		background: color-mix(in srgb, var(--fg) 10%, var(--bg-elev));
		color: var(--hue);
	}
	.stick.run .knob {
		border-color: var(--accent);
		background: color-mix(in srgb, var(--accent) 45%, var(--bg-elev));
	}
	.chip {
		position: absolute;
		left: 50%;
		translate: -50% 0;
		display: flex;
		align-items: center;
		gap: 5px;
		padding: 5px 9px;
		border-radius: 8px;
		border: 1px solid var(--idle-line);
		background: var(--plate);
		color: var(--fg-dim);
		font-size: var(--t-micro);
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		white-space: nowrap;
	}
	.lock {
		bottom: calc(100% + 28px);
	}
	.lock.hot {
		border-color: color-mix(in srgb, var(--accent) 75%, transparent);
		background: color-mix(in srgb, var(--accent) 22%, var(--plate));
		color: var(--accent);
		box-shadow: 0 0 14px color-mix(in srgb, var(--accent) 30%, transparent);
	}
	.cap {
		bottom: calc(100% + 8px);
		border-color: color-mix(in srgb, var(--accent) 55%, transparent);
		color: var(--accent);
	}

	/* ── Right thumb: OfficeHud's action slot, sized for a thumb ──────────── */
	/* The jump slot's box; the others arc round its centre by --dx/--dy, so a
	   thumb resting on jump rolls onto any of them. OfficeHud's station slot
	   is placed off this same box. */
	.slots {
		position: absolute;
		right: calc(env(safe-area-inset-right) + 28px);
		bottom: calc(env(safe-area-inset-bottom) + 30px);
		width: 72px;
		height: 72px;
	}
	.slot {
		--hue: var(--fg);
		--p: 0%;
		position: relative;
		display: grid;
		place-items: center;
		width: 72px;
		height: 72px;
		padding: 0;
		border: 1.5px solid var(--idle-line);
		border-radius: 10px;
		/* The stick base's material, so the two thumbs read as a pair. */
		background: color-mix(in srgb, var(--bg) 40%, transparent);
		backdrop-filter: blur(6px);
		color: var(--hue);
		font-family: var(--mono);
		touch-action: none;
		cursor: pointer;
	}
	.slot.alt {
		position: absolute;
		left: 50%;
		top: 50%;
		translate: calc(-50% + var(--dx)) calc(-50% + var(--dy));
		width: 52px;
		height: 52px;
		border-radius: 9px;
	}
	.slot.filling,
	.slot.on {
		--hue: var(--accent);
		border-color: color-mix(in srgb, var(--accent) 75%, transparent);
		background: color-mix(in srgb, var(--accent) 22%, color-mix(in srgb, var(--bg) 70%, transparent));
		box-shadow: 0 0 14px color-mix(in srgb, var(--accent) 30%, transparent);
	}
	.slot.spent {
		color: var(--fg-dim);
		border-color: color-mix(in srgb, var(--fg) 14%, transparent);
		background: repeating-linear-gradient(45deg, color-mix(in srgb, var(--bg-elev) 80%, transparent) 0 5px, color-mix(in srgb, var(--fg) 8%, var(--bg-elev)) 5px 10px);
	}
	/* OfficeHud's cooldown outline, run forward as a fill. Laid over the border,
	   so it replaces it rather than orbiting it; only there while filling. */
	.ring {
		display: none;
		position: absolute;
		inset: -1px;
		padding: 2px;
		border-radius: 11px;
		background: conic-gradient(var(--accent) var(--p), transparent 0);
		mask:
			linear-gradient(#000 0 0) content-box exclude,
			linear-gradient(#000 0 0);
		pointer-events: none;
	}
	.filling .ring {
		display: block;
		animation: fill var(--fill-ms) linear var(--fill-delay, 0ms) forwards;
	}
	@keyframes fill {
		to {
			--p: 100%;
		}
	}
	.chev {
		display: grid;
		justify-items: center;
		line-height: 0;
	}
	.chev :global(svg + svg) {
		margin-top: -13px;
	}
	.alt .chev :global(svg + svg) {
		margin-top: -10px;
	}
	.slot-name {
		position: absolute;
		top: calc(100% + 5px);
		left: 0;
		right: 0;
		text-align: center;
		font-size: 0.55rem;
		font-weight: 900;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-dim);
		text-shadow: 0 1px 4px var(--bg);
	}
	.filling .slot-name,
	.on .slot-name {
		color: var(--accent);
	}

	/* A launch: one accent pulse off the screen edge. */
	.pulse {
		position: absolute;
		inset: 0;
		pointer-events: none;
		box-shadow: inset 0 0 60px color-mix(in srgb, var(--accent) 45%, transparent);
		animation: pulse 0.35s ease-out forwards;
	}
	@keyframes pulse {
		to {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pulse {
			animation: none;
			opacity: 0;
		}
	}
</style>
