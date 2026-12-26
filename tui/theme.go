package tui

// The showcase "dark" theme's swatch. No background is ever painted, so the
// TUI sits on whatever the user's terminal already is.
var (
	accent = Hex(0x5eead4)
	fg     = Hex(0xe5edf0)
	muted  = Hex(0xa4b0b6)
	danger = Hex(0xf87171)

	styleText   = Style{FG: fg}
	styleMuted  = Style{FG: muted}
	styleBorder = Style{FG: muted, Dim: true}
	styleTitle  = Style{FG: accent, Bold: true}
	styleKey    = Style{FG: accent}
	styleHeader = Style{FG: muted, Bold: true}
	styleError  = Style{FG: danger, Bold: true}
	// Reverse rather than a painted background, so the selection still shows
	// under NO_COLOR.
	styleSelect = Style{FG: accent, Reverse: true}
	styleCursor = Style{Reverse: true}
)
