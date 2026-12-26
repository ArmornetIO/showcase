package tui

import (
	"context"
	"fmt"
	"slices"
	"strings"
	"time"
)

// Field is one input of a verb's form, declared from the verb's arguments.
type Field struct {
	Name     string
	Help     string
	Options  []string // a closed set: ←/→ cycles it, nothing else is accepted
	Default  string
	Optional bool
}

// Act is a verb the TUI can run. Without Fields it runs on the selected row
// (delete); with Fields it opens a form first (create). Run returns a
// one-line result for the hint bar.
type Act struct {
	Verb   string
	Fields []Field
	Run    func(ctx context.Context, row string, values []string) (string, error)
}

// verbKeys binds the closed verb set to keys once, so every resource gets the
// same bindings without a screen declaring them. Uppercase is destructive and
// asks first — and stays clear of ctrl-d, which pages, as in vim.
var verbKeys = map[string]struct {
	key         string
	destructive bool
}{
	"create": {"c", false},
	"use":    {"u", false},
	"delete": {"D", true},
	"apply":  {"A", true},
	"stop":   {"S", true},
}

func actKey(a Act) (string, bool) {
	k, ok := verbKeys[a.Verb]
	return k.key, ok
}

// actDoneMsg reports a finished act back to the loop.
type actDoneMsg struct {
	view *listView
	msg  string
	err  error
}

// runAct runs act off the loop goroutine; the result comes back as a message.
func (v *listView) runAct(a *App, act Act, row string, values []string) {
	a.Flash(fmt.Sprintf("%s %s…", act.Verb, row), false)
	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
		defer cancel()
		msg, err := act.Run(ctx, row, values)
		a.Send(actDoneMsg{view: v, msg: msg, err: err})
	}()
}

// ── confirm ─────────────────────────────────────────────────────────────────

// confirm is the one modal question. Only "y" answers yes; any other key is
// no, so a stray keystroke never deletes anything.
type confirm struct {
	text string
	yes  func()
}

func (a *App) drawConfirm() {
	if a.confirm == nil {
		return
	}
	lines := []string{a.confirm.text, "", "y  yes      any other key  cancel"}
	a.drawModal("confirm", lines, styleError)
}

// ── help overlay ────────────────────────────────────────────────────────────

func (a *App) drawHelp() {
	if !a.help {
		return
	}
	lines := []string{
		"navigate   j/k move · gg/G top/bottom · ctrl-d/ctrl-u half page · enter open",
		"command    : jump anywhere · tab complete · ctrl-n/ctrl-p choose · :q quit",
		"filter     / filter the table · esc clears it, then goes back",
	}
	if hs := a.top().Hints(); len(hs) > 0 {
		var parts []string
		for _, h := range hs {
			parts = append(parts, h.Key+" "+h.Desc)
		}
		lines = append(lines, "this view  "+strings.Join(parts, " · "))
	}
	lines = append(lines, "", "any key closes")
	a.drawModal("keys", lines, styleTitle)
}

// drawModal centres a bordered box of lines over whatever is on screen.
func (a *App) drawModal(title string, lines []string, titleSt Style) {
	s := a.screen
	w := 0
	for _, l := range lines {
		w = max(w, StringWidth(l))
	}
	// A margin inside the screen's own frame, so the two borders never touch.
	w = min(w+4, s.W-4)
	h := min(len(lines)+2, s.H-4)
	r := Rect{(s.W - w) / 2, (s.H - h) / 2, w, h}
	s.Fill(r, Style{})
	s.Box(r, title, styleBorder, titleSt)
	for i, l := range lines[:h-2] {
		s.Text(r.X+2, r.Y+1+i, w-4, l, styleText)
	}
}

// ── row detail ──────────────────────────────────────────────────────────────

// detailView is one row as field/value pairs — "show" for any table, built
// from the columns the list already has, so it needs no fetch of its own.
type detailView struct {
	key   string
	table Table
}

func newDetailView(cols []string, row Row) *detailView {
	d := &detailView{key: row.Key, table: Table{Columns: []string{"FIELD", "VALUE"}}}
	rows := make([]Row, 0, len(cols))
	for i, c := range cols {
		val := ""
		if i < len(row.Cells) {
			val = row.Cells[i]
		}
		rows = append(rows, Row{Key: c, Cells: []string{strings.ToLower(c), val}})
	}
	d.table.SetRows(rows)
	return d
}

func (d *detailView) Title() string          { return d.key }
func (d *detailView) Hints() []Hint          { return nil }
func (d *detailView) Filter() string         { return d.table.Filter() }
func (d *detailView) SetFilter(f string)     { d.table.SetFilter(f) }
func (d *detailView) Draw(s *Screen, r Rect) { d.table.Draw(s, r) }
func (d *detailView) Update(a *App, m Msg) bool {
	k, ok := m.(Key)
	return ok && d.table.Move(k)
}

// ── form ────────────────────────────────────────────────────────────────────

// formView collects an act's fields. It takes every key but esc and ctrl-c,
// so typing "q" or ":" into a value never quits or opens the command bar.
type formView struct {
	list *listView
	act  Act
	vals [][]rune
	at   int
	err  string
}

func newFormView(list *listView, act Act) *formView {
	f := &formView{list: list, act: act, vals: make([][]rune, len(act.Fields))}
	for i, fl := range act.Fields {
		def := fl.Default
		if def == "" && len(fl.Options) > 0 {
			def = fl.Options[0]
		}
		f.vals[i] = []rune(def)
	}
	return f
}

func (f *formView) Title() string { return f.act.Verb + " " + f.list.res.Name }
func (f *formView) Hints() []Hint {
	return []Hint{{"tab", "next"}, {"←/→", "choose"}, {"enter", "submit"}, {"esc", "cancel"}}
}
func (f *formView) capturesKeys() {}

func (f *formView) Update(a *App, m Msg) bool {
	switch m := m.(type) {
	case Paste:
		if len(f.act.Fields[f.at].Options) == 0 {
			f.vals[f.at] = append(f.vals[f.at], []rune(strings.Join(strings.Fields(string(m)), " "))...)
		}
		return true
	case Key:
		fl := f.act.Fields[f.at]
		switch m.String() {
		case "esc", "ctrl-c":
			return false
		case "tab", "down", "ctrl-n":
			f.at = (f.at + 1) % len(f.vals)
		case "backtab", "up", "ctrl-p":
			f.at = (f.at - 1 + len(f.vals)) % len(f.vals)
		case "left", "right":
			if n := len(fl.Options); n > 0 {
				i := slices.Index(fl.Options, string(f.vals[f.at]))
				step := 1
				if m.String() == "left" {
					step = n - 1
				}
				f.vals[f.at] = []rune(fl.Options[(i+step)%n])
			}
		case "backspace":
			if v := f.vals[f.at]; len(fl.Options) == 0 && len(v) > 0 {
				f.vals[f.at] = v[:len(v)-1]
			}
		case "ctrl-u":
			if len(fl.Options) == 0 {
				f.vals[f.at] = nil
			}
		case "enter":
			if f.at < len(f.vals)-1 {
				f.at++
				f.err = ""
				return true
			}
			f.submit(a) // keeps its own error: falling through would clear it
			return true
		default:
			if m.Code == KeyRune && !m.Ctrl && !m.Alt && len(fl.Options) == 0 {
				f.vals[f.at] = append(f.vals[f.at], m.Rune)
			}
		}
		f.err = ""
		return true
	}
	return false
}

func (f *formView) submit(a *App) {
	vals := make([]string, len(f.vals))
	for i, fl := range f.act.Fields {
		vals[i] = strings.TrimSpace(string(f.vals[i]))
		if vals[i] == "" && !fl.Optional {
			f.err, f.at = fl.Name+" is required", i
			return
		}
	}
	a.Pop()
	f.list.runAct(a, f.act, "", vals)
}

func (f *formView) Draw(s *Screen, r Rect) {
	labelW := 0
	for _, fl := range f.act.Fields {
		labelW = max(labelW, StringWidth(fl.Name))
	}
	y := r.Y
	for i, fl := range f.act.Fields {
		if y >= r.Y+r.H-2 {
			break
		}
		st := styleText
		if i == f.at {
			s.Text(r.X, y, 2, "▸", styleTitle)
			st = styleTitle
		}
		s.Text(r.X+2, y, labelW, fl.Name, st)
		x := r.X + 4 + labelW
		val := string(f.vals[i])
		if len(fl.Options) > 0 {
			val = "‹ " + val + " ›"
		}
		x += s.Text(x, y, r.X+r.W-x, val, styleText)
		if i == f.at && len(fl.Options) == 0 {
			s.Set(x, y, ' ', styleCursor)
		}
		if fl.Help != "" || fl.Optional {
			help := fl.Help
			if fl.Optional {
				help = strings.TrimSpace(help + " (optional)")
			}
			s.Text(x+2, y, r.X+r.W-x-2, help, styleMuted)
		}
		y++
	}
	if f.err != "" {
		s.Text(r.X+2, r.Y+r.H-1, r.W-2, f.err, styleError)
	}
}
