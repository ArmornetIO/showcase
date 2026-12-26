// Package tui is armornet's terminal UI: raw input, a diffed cell screen, a
// handful of widgets, and a single-goroutine message loop. It imports nothing
// from armornet; cmd/ hands it the command tree as data.
package tui

import (
	"bytes"
	"fmt"
	"io"
	"strings"
	"unicode"

	"golang.org/x/text/width"
)

// Color is 24-bit RGB with bit 24 set. Zero is the terminal's own default, so a
// screen that never paints a background keeps the user's.
type Color uint32

func Hex(rgb uint32) Color { return 1<<24 | Color(rgb&0xffffff) }

func (c Color) rgb() (r, g, b int) { return int(c>>16) & 0xff, int(c>>8) & 0xff, int(c) & 0xff }

// ColorMode is how much colour the terminal takes.
type ColorMode int

const (
	ColorNone ColorMode = iota // NO_COLOR: attributes only
	Color256
	ColorTrue
)

type Style struct {
	FG, BG  Color
	Bold    bool
	Dim     bool
	Reverse bool
}

// Cell is one terminal column. R == 0 marks the right half of a wide rune.
type Cell struct {
	R rune
	S Style
}

// Screen is the frame being drawn. Flush writes only the cells that differ from
// the last flushed frame, which is what keeps a live table from flickering.
type Screen struct {
	W, H    int
	cells   []Cell
	prev    []Cell
	repaint bool // terminal contents unknown: clear and draw every cell
	mode    ColorMode
	buf     bytes.Buffer
}

func NewScreen(w, h int, mode ColorMode) *Screen {
	s := &Screen{mode: mode}
	s.Resize(w, h)
	return s
}

// Resize also forgets the last frame: after a resize the terminal's contents
// are unknown, so the next Flush repaints everything.
func (s *Screen) Resize(w, h int) {
	s.W, s.H = max(w, 0), max(h, 0)
	s.cells = make([]Cell, s.W*s.H)
	s.repaint = true
	s.Clear()
}

func (s *Screen) Clear() {
	for i := range s.cells {
		s.cells[i] = Cell{R: ' '}
	}
}

func (s *Screen) Set(x, y int, r rune, st Style) {
	if x < 0 || y < 0 || x >= s.W || y >= s.H {
		return
	}
	s.cells[y*s.W+x] = Cell{R: r, S: st}
}

func (s *Screen) At(x, y int) Cell {
	if x < 0 || y < 0 || x >= s.W || y >= s.H {
		return Cell{}
	}
	return s.cells[y*s.W+x]
}

// Text draws str at x,y in at most maxW columns, ending in "…" when it does not
// fit, and returns the columns used.
func (s *Screen) Text(x, y, maxW int, str string, st Style) int {
	maxW = min(maxW, s.W-x)
	if maxW <= 0 {
		return 0
	}
	limit, ellipsis := maxW, false
	if StringWidth(str) > maxW {
		limit, ellipsis = maxW-1, true
	}
	col := 0
	for _, r := range str {
		w := runeWidth(r)
		if w == 0 {
			continue
		}
		if col+w > limit {
			break
		}
		s.Set(x+col, y, r, st)
		if w == 2 {
			s.Set(x+col+1, y, 0, st)
		}
		col += w
	}
	if ellipsis {
		s.Set(x+col, y, '…', st)
		col++
	}
	return col
}

func (s *Screen) Fill(r Rect, st Style) {
	for y := r.Y; y < r.Y+r.H; y++ {
		for x := r.X; x < r.X+r.W; x++ {
			s.Set(x, y, ' ', st)
		}
	}
}

// Box draws a rounded border around r with title set into the top edge.
func (s *Screen) Box(r Rect, title string, border, titleSt Style) {
	if r.W < 2 || r.H < 2 {
		return
	}
	right, bottom := r.X+r.W-1, r.Y+r.H-1
	for x := r.X + 1; x < right; x++ {
		s.Set(x, r.Y, '─', border)
		s.Set(x, bottom, '─', border)
	}
	for y := r.Y + 1; y < bottom; y++ {
		s.Set(r.X, y, '│', border)
		s.Set(right, y, '│', border)
	}
	s.Set(r.X, r.Y, '╭', border)
	s.Set(right, r.Y, '╮', border)
	s.Set(r.X, bottom, '╰', border)
	s.Set(right, bottom, '╯', border)
	if title != "" {
		s.Text(r.X+2, r.Y, r.W-4, " "+title+" ", titleSt)
	}
}

// Flush writes the difference between this frame and the last one to w.
func (s *Screen) Flush(w io.Writer) error {
	s.buf.Reset()
	if s.repaint {
		s.buf.WriteString("\x1b[2J")
	}
	var cur Style
	styled := false
	cx, cy := -1, -1
	for y := 0; y < s.H; y++ {
		for x := 0; x < s.W; x++ {
			i := y*s.W + x
			c := s.cells[i]
			if c.R == 0 || (!s.repaint && s.prev[i] == c) {
				continue
			}
			if x != cx || y != cy {
				fmt.Fprintf(&s.buf, "\x1b[%d;%dH", y+1, x+1)
			}
			if !styled || c.S != cur {
				s.sgr(c.S)
				cur, styled = c.S, true
			}
			s.buf.WriteRune(c.R)
			cx, cy = x+runeWidth(c.R), y
		}
	}
	if styled {
		s.buf.WriteString("\x1b[0m")
	}
	s.prev = append(s.prev[:0], s.cells...)
	s.repaint = false
	_, err := w.Write(s.buf.Bytes())
	return err
}

func (s *Screen) sgr(st Style) {
	s.buf.WriteString("\x1b[0")
	if st.Bold {
		s.buf.WriteString(";1")
	}
	if st.Dim {
		s.buf.WriteString(";2")
	}
	if st.Reverse {
		s.buf.WriteString(";7")
	}
	if st.FG != 0 {
		s.color(38, st.FG)
	}
	if st.BG != 0 {
		s.color(48, st.BG)
	}
	s.buf.WriteByte('m')
}

func (s *Screen) color(base int, c Color) {
	r, g, b := c.rgb()
	switch s.mode {
	case ColorTrue:
		fmt.Fprintf(&s.buf, ";%d;2;%d;%d;%d", base, r, g, b)
	case Color256:
		cube := func(v int) int { return (v*5 + 127) / 255 }
		fmt.Fprintf(&s.buf, ";%d;5;%d", base, 16+36*cube(r)+6*cube(g)+cube(b))
	}
}

// String is the frame as plain text, the form golden tests compare.
func (s *Screen) String() string {
	var sb strings.Builder
	for y := 0; y < s.H; y++ {
		var line strings.Builder
		for x := 0; x < s.W; x++ {
			if r := s.cells[y*s.W+x].R; r != 0 {
				line.WriteRune(r)
			}
		}
		sb.WriteString(strings.TrimRight(line.String(), " "))
		sb.WriteByte('\n')
	}
	return sb.String()
}

// runeWidth is the columns r occupies. Combining marks report 0 and are
// dropped by Text.
// ponytail: no grapheme clustering, so flag and skin-tone emoji sequences draw
// as their parts; add uniseg-style segmentation if real data ever needs it.
func runeWidth(r rune) int {
	switch {
	case r < 0x20 || r == 0x7f || r == 0x200d:
		return 0
	case unicode.In(r, unicode.Mn, unicode.Me):
		return 0
	}
	switch width.LookupRune(r).Kind() {
	case width.EastAsianWide, width.EastAsianFullwidth:
		return 2
	}
	return 1
}

func StringWidth(s string) int {
	n := 0
	for _, r := range s {
		n += runeWidth(r)
	}
	return n
}
