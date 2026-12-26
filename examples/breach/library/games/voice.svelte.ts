// Reading aloud for the K-2 levels: young players can't be expected to read
// the screen (game bible, K-2 rules). A browser only lets a page speak after a
// tap, so a K-2 level opens on a Start screen and speaks from then on.
// Create one per game and call `stop()` when the game unmounts.
export class Voice {
	on = $state(true);

	say(text: string) {
		if (!this.on || typeof speechSynthesis === 'undefined') return;
		speechSynthesis.cancel();
		const u = new SpeechSynthesisUtterance(text);
		u.rate = 0.9;
		speechSynthesis.speak(u);
	}

	toggle() {
		this.on = !this.on;
		if (!this.on) this.stop();
	}

	stop() {
		if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
	}
}
