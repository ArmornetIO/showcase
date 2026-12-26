package tui

import (
	"fmt"
	"strings"
)

// Procs drives the panels view: named processes that report state and log
// lines, and can be restarted. cmd/ adapts a supervisor onto it, so this
// package stays free of how processes are run.
type Procs struct {
	Title   string
	Names   []string
	Restart func(name string)
	// Feed starts delivering events and returns; send is safe from any goroutine.
	Feed func(send func(ProcEvent))
}

// ProcEvent is a log line (Line set) or a state change (Line empty).
type ProcEvent struct {
	Name     string
	Line     string
	State    string
	Restarts int
	Err      string
}

// procsView is the lazydocker layout: processes on the left, the selected
// one's logs on the right. tab moves focus between them.
type procsView struct {
	spec      Procs
	list      Table
	state     map[string]ProcEvent
	logs      map[string]*LogView
	logsFocus bool
}

func newProcsView(spec Procs) *procsView {
	v := &procsView{spec: spec, state: map[string]ProcEvent{}, logs: map[string]*LogView{},
		list: Table{Columns: []string{"NAME", "STATE", "RESTARTS"}}}
	for _, n := range spec.Names {
		v.state[n] = ProcEvent{Name: n, State: "starting"}
		v.logs[n] = NewLogView()
	}
	v.syncList()
	return v
}

func (v *procsView) apply(e ProcEvent) {
	lv, ok := v.logs[e.Name]
	if !ok {
		return
	}
	if e.Line != "" {
		lv.Append(e.Line)
		return
	}
	v.state[e.Name] = e
	if e.Err != "" {
		lv.Append(fmt.Sprintf("── %s: %s", e.State, e.Err))
	}
	v.syncList()
}

func (v *procsView) syncList() {
	rows := make([]Row, len(v.spec.Names))
	for i, n := range v.spec.Names {
		s := v.state[n]
		rows[i] = Row{Key: n, Cells: []string{n, s.State, fmt.Sprint(s.Restarts)}}
	}
	v.list.SetRows(rows)
}

func (v *procsView) selected() string {
	r, _ := v.list.Selected()
	return r.Key
}

func (v *procsView) Title() string { return v.spec.Title }
func (v *procsView) Len() int      { return len(v.spec.Names) }
func (v *procsView) Hints() []Hint {
	return []Hint{{"tab", "focus"}, {"r", "restart"}, {"f", "follow"}}
}

// The filter applies to the selected process's logs.
func (v *procsView) Filter() string {
	if lv := v.logs[v.selected()]; lv != nil {
		return lv.Filter()
	}
	return ""
}
func (v *procsView) SetFilter(f string) {
	if lv := v.logs[v.selected()]; lv != nil {
		lv.SetFilter(f)
	}
}

func (v *procsView) Update(a *App, m Msg) bool {
	k, ok := m.(Key)
	if !ok {
		return false
	}
	switch k.String() {
	case "tab", "backtab":
		v.logsFocus = !v.logsFocus
		return true
	case "r":
		if n := v.selected(); n != "" && v.spec.Restart != nil {
			v.spec.Restart(n)
			a.Flash("restarting "+n+"…", false)
		}
		return true
	case "f":
		if lv := v.logs[v.selected()]; lv != nil {
			lv.SetFollow(!lv.Following())
		}
		return true
	case "enter":
		v.logsFocus = true
		return true
	}
	if v.logsFocus {
		if lv := v.logs[v.selected()]; lv != nil && lv.Move(k) {
			return true
		}
		return false
	}
	return v.list.Move(k)
}

func (v *procsView) Draw(s *Screen, r Rect) {
	cols := r.Cols(min(34, r.W/3), 0)
	left, right := cols[0], cols[1]
	v.list.Draw(s, Rect{left.X, left.Y, left.W - 1, left.H})
	for y := left.Y; y < left.Y+left.H; y++ {
		s.Set(left.X+left.W-1, y, '│', styleBorder)
	}
	name := v.selected()
	lv := v.logs[name]
	if lv == nil {
		return
	}
	head := "logs: " + name
	if lv.Following() {
		head += "  (following)"
	}
	if f := lv.Filter(); f != "" {
		head += "  /" + f
	}
	st := styleMuted
	if v.logsFocus {
		st = styleTitle
	}
	parts := right.Rows(1, 0)
	s.Text(parts[0].X+1, parts[0].Y, parts[0].W-1, head, st)
	lv.Draw(s, Rect{parts[1].X + 1, parts[1].Y, parts[1].W - 1, parts[1].H})
}

// ── log viewer ──────────────────────────────────────────────────────────────

// LogView is a bounded scrollback with follow mode and a substring filter.
// Following, it sticks to the newest line; scrolling up stops following and
// G resumes it — the way tail -f in a pager behaves.
type LogView struct {
	lines  []string
	filter string
	follow bool
	top    int // first visible line index into the filtered view
	height int
}

const logCap = 5000

func NewLogView() *LogView { return &LogView{follow: true} }

// Append adds a line, dropping the oldest past the cap and stripping terminal
// escapes so an agent's coloured log cannot paint the screen.
func (l *LogView) Append(line string) {
	l.lines = append(l.lines, stripANSI(line))
	if over := len(l.lines) - logCap; over > 0 {
		l.lines = append(l.lines[:0:0], l.lines[over:]...)
		l.top = max(l.top-over, 0)
	}
}

func (l *LogView) Following() bool    { return l.follow }
func (l *LogView) SetFollow(on bool)  { l.follow = on }
func (l *LogView) Filter() string     { return l.filter }
func (l *LogView) SetFilter(f string) { l.filter, l.top = f, 0 }
func (l *LogView) Len() int           { return len(l.view()) }
func (l *LogView) maxTop(n int) int   { return max(n-max(l.height, 1), 0) }
func (l *LogView) clamp(n int)        { l.top = max(min(l.top, l.maxTop(n)), 0) }

func (l *LogView) view() []string {
	if l.filter == "" {
		return l.lines
	}
	needle := strings.ToLower(l.filter)
	var out []string
	for _, ln := range l.lines {
		if strings.Contains(strings.ToLower(ln), needle) {
			out = append(out, ln)
		}
	}
	return out
}

// Move scrolls; any move up leaves follow mode, G re-enters it.
func (l *LogView) Move(k Key) bool {
	n := len(l.view())
	if l.follow {
		l.top = l.maxTop(n)
	}
	page := max(l.height, 1)
	switch k.String() {
	case "k", "up":
		l.top--
	case "j", "down":
		l.top++
	case "ctrl-u":
		l.top -= page / 2
	case "ctrl-d":
		l.top += page / 2
	case "pgup", "ctrl-b":
		l.top -= page
	case "pgdn", "ctrl-f":
		l.top += page
	case "g", "home":
		l.top = 0
	case "G", "end":
		l.follow = true
		return true
	default:
		return false
	}
	l.clamp(n)
	l.follow = false
	return true
}

func (l *LogView) Draw(s *Screen, r Rect) {
	l.height = r.H
	lines := l.view()
	if l.follow {
		l.top = l.maxTop(len(lines))
	}
	l.clamp(len(lines))
	if len(lines) == 0 {
		msg := "no output yet"
		if l.filter != "" {
			msg = "no lines match /" + l.filter
		}
		s.Text(r.X, r.Y, r.W, msg, styleMuted)
		return
	}
	for i := 0; i < r.H && l.top+i < len(lines); i++ {
		s.Text(r.X, r.Y+i, r.W, lines[l.top+i], styleText)
	}
}

// stripANSI drops CSI escape sequences (colour, cursor moves).
func stripANSI(s string) string {
	if !strings.ContainsRune(s, 0x1b) {
		return s
	}
	var b strings.Builder
	for i := 0; i < len(s); i++ {
		if s[i] == 0x1b && i+1 < len(s) && s[i+1] == '[' {
			j := i + 2
			for j < len(s) && (s[j] < 0x40 || s[j] > 0x7e) {
				j++
			}
			i = j
			continue
		}
		b.WriteByte(s[i])
	}
	return b.String()
}
