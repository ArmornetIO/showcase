package tui

import (
	"fmt"
	"strings"
)

// Row is one table row. Key identifies it across refreshes, so a live table
// keeps the same row selected when its data moves.
type Row struct {
	Key   string
	Cells []string
}

// Table is the list every resource screen is built on: auto-sized columns, vim
// motions, and a case-insensitive filter over all cells.
type Table struct {
	Columns []string

	rows     []Row
	view     []int // indexes into rows that pass the filter
	sel, top int
	filter   string
	height   int // body rows at the last Draw; paging needs it
	pendingG bool
}

func (t *Table) SetRows(rows []Row) {
	key := t.selectedKey()
	t.rows = rows
	t.refilter(key)
}

func (t *Table) Filter() string { return t.filter }

func (t *Table) SetFilter(f string) {
	key := t.selectedKey()
	t.filter = f
	t.refilter(key)
}

func (t *Table) Len() int { return len(t.view) }

func (t *Table) Selected() (Row, bool) {
	if t.sel < 0 || t.sel >= len(t.view) {
		return Row{}, false
	}
	return t.rows[t.view[t.sel]], true
}

// Select moves the selection to the row with key, clearing a filter that hides it.
func (t *Table) Select(key string) bool {
	for pass := 0; pass < 2; pass++ {
		for vi, ri := range t.view {
			if t.rows[ri].Key == key {
				t.sel = vi
				return true
			}
		}
		if t.filter == "" {
			break
		}
		t.SetFilter("")
	}
	return false
}

func (t *Table) selectedKey() string {
	r, _ := t.Selected()
	return r.Key
}

func (t *Table) refilter(keepKey string) {
	t.view = t.view[:0]
	needle := strings.ToLower(t.filter)
	for i, r := range t.rows {
		if needle == "" || strings.Contains(strings.ToLower(strings.Join(r.Cells, " ")), needle) {
			t.view = append(t.view, i)
		}
	}
	for vi, ri := range t.view {
		if keepKey != "" && t.rows[ri].Key == keepKey {
			t.sel = vi
			return
		}
	}
	t.clamp()
}

func (t *Table) clamp() {
	t.sel = max(min(t.sel, len(t.view)-1), 0)
}

// Move applies a navigation key and reports whether it was one.
func (t *Table) Move(k Key) bool {
	page := max(t.height, 1)
	switch k.String() {
	case "j", "down":
		t.sel++
	case "k", "up":
		t.sel--
	case "G", "end":
		t.sel = len(t.view) - 1
	case "home":
		t.sel = 0
	case "g":
		if !t.pendingG {
			t.pendingG = true
			return true
		}
		t.sel = 0
	case "ctrl-d":
		t.sel += max(page/2, 1)
	case "ctrl-u":
		t.sel -= max(page/2, 1)
	case "pgdn", "ctrl-f":
		t.sel += page
	case "pgup", "ctrl-b":
		t.sel -= page
	default:
		t.pendingG = false
		return false
	}
	t.pendingG = false
	t.clamp()
	return true
}

const colGap = 2

func (t *Table) Draw(s *Screen, r Rect) {
	if r.H < 1 || r.W < 1 {
		return
	}
	widths := t.widths(r.W)
	t.drawRow(s, r.X, r.Y, r.W, widths, t.Columns, styleHeader)

	t.height = r.H - 1
	if len(t.view) == 0 {
		msg := "nothing here"
		if t.filter != "" {
			msg = fmt.Sprintf("no rows match /%s", t.filter)
		}
		if r.H > 2 {
			s.Text(r.X+max((r.W-StringWidth(msg))/2, 0), r.Y+r.H/2, r.W, msg, styleMuted)
		}
		return
	}
	if t.sel < t.top {
		t.top = t.sel
	}
	if t.sel >= t.top+t.height {
		t.top = t.sel - t.height + 1
	}
	t.top = max(min(t.top, len(t.view)-t.height), 0)
	for i := 0; i < t.height && t.top+i < len(t.view); i++ {
		vi := t.top + i
		st := styleText
		if vi == t.sel {
			st = styleSelect
			s.Fill(Rect{r.X, r.Y + 1 + i, r.W, 1}, st)
		}
		t.drawRow(s, r.X, r.Y+1+i, r.W, widths, t.rows[t.view[vi]].Cells, st)
	}
}

func (t *Table) drawRow(s *Screen, x, y, w int, widths []int, cells []string, st Style) {
	col := x + 1
	for i, cw := range widths {
		if i < len(cells) {
			s.Text(col, y, min(cw, x+w-col), cells[i], st)
		}
		col += cw + colGap
	}
}

// widths sizes each column to its widest cell, capped so one long value cannot
// starve the rest; the last column takes whatever room is left.
func (t *Table) widths(total int) []int {
	const capW = 40
	ws := make([]int, len(t.Columns))
	for i, c := range t.Columns {
		ws[i] = StringWidth(c)
	}
	for _, ri := range t.view {
		for i, c := range t.rows[ri].Cells {
			if i < len(ws) {
				ws[i] = max(ws[i], min(StringWidth(c), capW))
			}
		}
	}
	if n := len(ws); n > 0 {
		used := 1
		for _, w := range ws[:n-1] {
			used += w + colGap
		}
		ws[n-1] = max(total-used-1, 0)
	}
	return ws
}
