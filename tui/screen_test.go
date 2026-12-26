package tui

import (
	"bytes"
	"reflect"
	"strings"
	"testing"
)

func TestTextClipsWithEllipsis(t *testing.T) {
	s := NewScreen(10, 1, ColorNone)
	if n := s.Text(0, 0, 6, "resources", styleText); n != 6 {
		t.Errorf("used %d columns, want 6", n)
	}
	if got := strings.TrimSpace(s.String()); got != "resou…" {
		t.Errorf("got %q", got)
	}
}

func TestTextWideRunes(t *testing.T) {
	s := NewScreen(10, 1, ColorNone)
	if n := s.Text(0, 0, 10, "日本x", styleText); n != 5 {
		t.Errorf("used %d columns, want 5", n)
	}
	if s.At(1, 0).R != 0 {
		t.Error("right half of a wide rune must be a continuation cell")
	}
	// A wide rune that would straddle the limit is cut, never half-drawn.
	s.Clear()
	s.Text(0, 0, 3, "日本", styleText)
	if got := strings.TrimSpace(s.String()); got != "日…" {
		t.Errorf("got %q", got)
	}
}

// The second frame must rewrite only the cell that changed: that is the whole
// point of keeping the previous frame.
func TestFlushWritesOnlyChanges(t *testing.T) {
	s := NewScreen(20, 3, ColorNone)
	s.Text(0, 0, 20, "hello", styleText)
	var first bytes.Buffer
	if err := s.Flush(&first); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(first.String(), "hello") {
		t.Fatalf("first frame missing text: %q", first.String())
	}
	s.Set(0, 1, 'x', styleText)
	var second bytes.Buffer
	_ = s.Flush(&second)
	if got := second.String(); got != "\x1b[2;1H\x1b[0mx\x1b[0m" {
		t.Errorf("second frame = %q", got)
	}
	var third bytes.Buffer
	_ = s.Flush(&third)
	if third.Len() != 0 {
		t.Errorf("unchanged frame wrote %q", third.String())
	}
}

func TestColorModes(t *testing.T) {
	st := Style{FG: Hex(0x5eead4)}
	for mode, want := range map[ColorMode]string{
		ColorTrue: "\x1b[0;38;2;94;234;212m",
		Color256:  "\x1b[0;38;5;122m",
		ColorNone: "\x1b[0m",
	} {
		s := NewScreen(1, 1, mode)
		s.sgr(st)
		if got := s.buf.String(); got != want {
			t.Errorf("mode %d: %q, want %q", mode, got, want)
		}
	}
}

func TestSplit(t *testing.T) {
	got := Rect{0, 0, 10, 11}.Rows(1, 0, 0, 2)
	want := []Rect{{0, 0, 10, 1}, {0, 1, 10, 4}, {0, 5, 10, 4}, {0, 9, 10, 2}}
	if !reflect.DeepEqual(got, want) {
		t.Errorf("Rows = %v, want %v", got, want)
	}
	// Too little room: fixed parts are clipped, never negative.
	for _, r := range (Rect{0, 0, 3, 1}).Cols(2, 0, 2) {
		if r.W < 0 {
			t.Errorf("negative width in %v", r)
		}
	}
}
