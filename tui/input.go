package tui

import (
	"strings"
	"unicode"
)

// Input is the one-line editor behind the ":" command bar and the "/" filter.
// Ghost is a completion the owner computed; the part extending what was typed
// is drawn dimmed after the cursor.
type Input struct {
	Prompt string
	Ghost  string
	value  []rune
}

func (in *Input) Value() string     { return string(in.value) }
func (in *Input) SetValue(v string) { in.value = []rune(v) }

// Handle edits the line for k and reports enter (done) or esc (cancel).
// Backspace on an empty line cancels too, as in vim's command line.
func (in *Input) Handle(k Key) (done, cancel bool) {
	switch k.String() {
	case "enter":
		return true, false
	case "esc", "ctrl-c":
		return false, true
	case "backspace":
		if len(in.value) == 0 {
			return false, true
		}
		in.value = in.value[:len(in.value)-1]
	case "ctrl-u":
		in.value = in.value[:0]
	case "ctrl-w":
		v := strings.TrimRightFunc(string(in.value), unicode.IsSpace)
		i := strings.LastIndexFunc(v, unicode.IsSpace)
		in.value = []rune(v[:i+1])
	default:
		if k.Code == KeyRune && !k.Ctrl && !k.Alt {
			in.value = append(in.value, k.Rune)
		}
	}
	return false, false
}

func (in *Input) Paste(p Paste) {
	in.value = append(in.value, []rune(strings.Join(strings.Fields(string(p)), " "))...)
}

func (in *Input) Draw(s *Screen, r Rect) {
	x := r.X + s.Text(r.X, r.Y, r.W, in.Prompt, styleTitle)
	end := r.X + r.W
	v := string(in.value)
	x += s.Text(x, r.Y, end-x, v, styleText)
	if len(in.Ghost) > len(v) && strings.HasPrefix(in.Ghost, v) {
		s.Text(x, r.Y, end-x, in.Ghost[len(v):], styleMuted)
	}
	// The terminal cursor stays hidden; the cursor is a reversed cell, which
	// survives NO_COLOR and needs no cursor-position bookkeeping.
	if x < end {
		c := s.At(x, r.Y)
		s.Set(x, r.Y, c.R, styleCursor)
	}
}
