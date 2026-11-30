// The one clock every scene runs on. A scene is drawn from a single number,
// `t` (0 → 1): the HUD drives it from a hold's progress, and with no progress
// the scene plays itself on a loop (a pause, the action, a pause on the end
// state) so a studio card shows the whole thing. Reduced motion shows the end
// state and stops the decorative loops.

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
/** How far through the stretch [a, b] of the scene `t` is, eased. */
export const seg = (t: number, a: number, b: number) => ease(clamp01((t - a) / (b - a)));

export interface SceneClock {
	/** Where the scene is, 0 → 1. */
	readonly t: number;
	/** A free-running 0 → 1 cycle for idle wiggles and blinks; 0 when still. */
	readonly phase: number;
	/** Reduced motion: draw the end state and skip decoration. */
	readonly still: boolean;
}

export function sceneClock(progress: () => number | undefined, periodMs = 4500): SceneClock {
	let phase = $state(0);
	let still = $state(false);

	$effect(() => {
		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		still = mq.matches;
		const on = () => (still = mq.matches);
		mq.addEventListener('change', on);
		return () => mq.removeEventListener('change', on);
	});

	$effect(() => {
		if (still) return;
		const start = performance.now();
		let raf = requestAnimationFrame(function tick(now) {
			phase = ((now - start) % periodMs) / periodMs;
			raf = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(raf);
	});

	return {
		get t() {
			const p = progress();
			if (p !== undefined) return clamp01(p);
			if (still) return 1;
			// A beat on the start, the action, then a longer beat on the end state.
			return clamp01((phase - 0.12) / 0.6);
		},
		get phase() {
			return still ? 0 : phase;
		},
		get still() {
			return still;
		}
	};
}
