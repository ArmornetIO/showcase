package tui

import (
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"strings"
	"sync"
	"time"

	"golang.org/x/term"
)

// Msg is anything delivered to the loop: a Key, a Paste, a resize, or a value a
// producer goroutine sent with App.Send. Only the loop goroutine touches views
// and the screen, so neither needs a lock.
type Msg any

// View is one screen on the stack. Update reports whether it consumed a key;
// keys it leaves fall through to the global bindings.
type View interface {
	Title() string
	Hints() []Hint
	Update(a *App, m Msg) bool
	Draw(s *Screen, r Rect)
}

// Filterable views take the "/" filter.
type Filterable interface {
	Filter() string
	SetFilter(string)
}

// Suggester views add context to ":" — a live table offers its row keys.
type Suggester interface {
	Candidates() []Candidate
}

// closer views own a goroutine (a live table's poll) to stop when they leave
// the stack.
type closer interface{ close() }

type Hint struct{ Key, Desc string }

type Config struct {
	// Root is the command tree as resources; its children are the domains.
	Root Resource
	// Procs, when set, starts on the process panels instead of the resource
	// list (`armornet agent mesh serve -tui`).
	Procs *Procs
	// Task, when set, starts on a running job's steps (`armornet installer
	// run`); the resource list is one enter away once it ends.
	Task *Task
	// Open is a resource path to start in, as typed after ":".
	Open  string
	Color ColorMode
	// Context names what the views are talking to, shown at the header's
	// right; read on every draw so a switch shows at once.
	Context func() string
}

type resizeMsg struct{ w, h int }
type flashExpired int

// prompt is an open ":" or "/" line. For ":", the candidates are snapshotted
// when it opens so a refreshing table cannot reshuffle the suggestions under
// the user's cursor.
type prompt struct {
	in      Input
	kind    rune
	cands   []Candidate
	matches []Match
	sel     int // match picked with ctrl-n/ctrl-p, -1 for none
	err     string
}

const maxSuggestions = 5

type App struct {
	screen *Screen
	msgs   chan Msg
	stack  []View
	root   Resource
	prompt *prompt
	// procs receives process events wherever it sits in the stack, so no log
	// line is lost while another screen is on top.
	procs *procsView
	task  *taskView
	// Modals: a pending yes/no, and the "?" key overlay. Either takes the next key.
	confirm *confirm
	help    bool

	context func() string

	flash    string
	flashErr bool
	flashID  int

	quit bool
}

func newApp(cfg Config, s *Screen) *App {
	a := &App{screen: s, msgs: make(chan Msg, 256), root: cfg.Root, context: cfg.Context}
	a.stack = []View{newNodeView(cfg.Root, "resources")}
	if cfg.Procs != nil {
		a.procs = newProcsView(*cfg.Procs)
		a.stack = []View{a.procs}
	}
	if cfg.Task != nil {
		a.task = newTaskView(*cfg.Task)
		a.stack = []View{a.task}
	}
	if cfg.Open != "" && !a.command(cfg.Open) {
		a.Flash(a.notFound(cfg.Open), true)
	}
	return a
}

// Send queues m for the loop. Safe from any goroutine.
func (a *App) Send(m Msg) { a.msgs <- m }

func (a *App) Push(v View) { a.stack = append(a.stack, v) }

func (a *App) Pop() {
	if len(a.stack) > 1 {
		a.truncate(len(a.stack) - 1)
	}
}

// truncate drops the views above n, stopping whatever they were polling.
func (a *App) truncate(n int) {
	for _, v := range a.stack[n:] {
		if c, ok := v.(closer); ok {
			c.close()
		}
	}
	a.stack = a.stack[:n]
}

func (a *App) Quit() { a.quit = true }

// Flash shows msg in the hint bar for a few seconds.
func (a *App) Flash(msg string, isErr bool) {
	a.flashID++
	id := a.flashID
	a.flash, a.flashErr = msg, isErr
	time.AfterFunc(3*time.Second, func() { a.Send(flashExpired(id)) })
}

func (a *App) top() View { return a.stack[len(a.stack)-1] }

// viewFor is how a resource opens: as a live table when it has a data verb,
// as its verbs and sub-resources otherwise.
func (a *App) viewFor(r Resource) View {
	if r.List != nil {
		return newListView(a, r)
	}
	return newNodeView(r, r.Name)
}

// Run takes over the terminal until the user quits or ctx ends, and always
// gives it back: raw mode off, cursor shown, the original screen restored —
// including when a view panics. With a Task it returns the last run's error,
// after that run has seen its context end.
func Run(ctx context.Context, cfg Config) error {
	in, out := os.Stdin, os.Stdout
	inFd, outFd := int(in.Fd()), int(out.Fd())
	if !term.IsTerminal(inFd) || !term.IsTerminal(outFd) {
		return errors.New("needs an interactive terminal")
	}
	w, h, err := term.GetSize(outFd)
	if err != nil {
		return err
	}
	// Some ptys (script, a few CI runners) report 0x0 until resized.
	if w == 0 || h == 0 {
		w, h = 80, 24
	}
	old, err := term.MakeRaw(inFd)
	if err != nil {
		return err
	}
	var once sync.Once
	restore := func() {
		once.Do(func() {
			_, _ = io.WriteString(out, "\x1b[0m\x1b[?2004l\x1b[?25h\x1b[?1049l")
			_ = term.Restore(inFd, old)
		})
	}
	defer restore()
	defer func() {
		if p := recover(); p != nil {
			restore()
			panic(p)
		}
	}()
	// Alternate screen, hidden cursor, bracketed paste.
	if _, err := io.WriteString(out, "\x1b[?1049h\x1b[?25l\x1b[?2004h"); err != nil {
		return err
	}

	a := newApp(cfg, NewScreen(w, h, cfg.Color))
	if cfg.Procs != nil && cfg.Procs.Feed != nil {
		cfg.Procs.Feed(func(e ProcEvent) { a.Send(e) })
	}
	ctx, cancel := context.WithCancel(ctx)
	defer cancel()
	if a.task != nil {
		a.task.start(ctx, a.Send)
	}
	// ponytail: the reader stays blocked in Read after the loop returns; fine
	// for a process that exits next, needs a cancellable reader to embed.
	go readInput(in, a.Send)
	stop := watchResize(outFd, a.Send)
	defer stop()
	defer a.truncate(1)
	if err := a.loop(ctx, out); err != nil || a.task == nil {
		return err
	}
	cancel()
	restore()
	return a.task.wait()
}

func (a *App) loop(ctx context.Context, out io.Writer) error {
	for !a.quit {
		a.draw()
		if err := a.screen.Flush(out); err != nil {
			return err
		}
		select {
		case <-ctx.Done():
			return nil
		case m := <-a.msgs:
			a.dispatch(m)
		}
		// A held key or a burst of producer updates becomes one frame.
		for drained := false; !drained && !a.quit; {
			select {
			case m := <-a.msgs:
				a.dispatch(m)
			default:
				drained = true
			}
		}
	}
	return nil
}

func (a *App) dispatch(m Msg) {
	switch m := m.(type) {
	case resizeMsg:
		if m.w > 0 && m.h > 0 {
			a.screen.Resize(m.w, m.h)
		}
		return
	case flashExpired:
		if int(m) == a.flashID {
			a.flash = ""
		}
		return
	case rowsMsg:
		m.view.apply(m)
		return
	case actDoneMsg:
		m.view.done(a, m)
		return
	case ProcEvent:
		if a.procs != nil {
			a.procs.apply(m)
		}
		return
	case TaskEvent, taskEnded:
		if a.task != nil {
			a.task.apply(m)
		}
		return
	case Paste:
		if a.prompt != nil {
			a.prompt.in.Paste(m)
			a.edited()
			return
		}
	case Key:
		if c := a.confirm; c != nil {
			a.confirm = nil
			if m.String() == "y" {
				c.yes()
			}
			return
		}
		if a.help {
			a.help = false
			return
		}
		if a.prompt != nil {
			a.promptKey(m)
			return
		}
		if a.top().Update(a, m) {
			return
		}
		a.globalKey(m)
		return
	}
	a.top().Update(a, m)
}

func (a *App) globalKey(k Key) {
	f, filterable := a.top().(Filterable)
	switch k.String() {
	case "ctrl-c", "q":
		a.quit = true
	case "?":
		a.help = true
	case ":":
		a.openPrompt(':', "")
	case "/":
		if filterable {
			a.openPrompt('/', f.Filter())
		}
	case "esc":
		if filterable && f.Filter() != "" {
			f.SetFilter("")
			return
		}
		a.Pop()
	}
}

func (a *App) openPrompt(kind rune, value string) {
	p := &prompt{in: Input{Prompt: string(kind)}, kind: kind, sel: -1}
	p.in.SetValue(value)
	if kind == ':' {
		p.cands = a.candidates()
	}
	a.prompt = p
	a.edited()
}

func (a *App) promptKey(k Key) {
	p := a.prompt
	if p.kind == ':' {
		switch k.String() {
		case "tab":
			if t := p.pick(); t != "" {
				p.in.SetValue(t)
				a.edited()
			}
			return
		case "ctrl-n", "down":
			if len(p.matches) > 0 {
				p.sel = (p.sel + 1) % len(p.matches)
			}
			return
		case "ctrl-p", "up":
			if len(p.matches) > 0 {
				p.sel = (p.sel - 1 + len(p.matches)) % len(p.matches)
			}
			return
		case "enter":
			v := p.in.Value()
			if p.sel >= 0 {
				v = p.matches[p.sel].Text // an explicit pick, not a guess
			}
			if a.command(v) {
				a.prompt = nil
			} else {
				p.err = a.notFound(v)
			}
			return
		}
	}
	done, cancel := p.in.Handle(k)
	if cancel {
		a.prompt = nil
		if f, ok := a.top().(Filterable); ok && p.kind == '/' {
			f.SetFilter("")
		}
		return
	}
	a.edited()
	if done {
		a.prompt = nil
	}
}

// pick is what tab completes to: the chosen suggestion, else the ghost.
func (p *prompt) pick() string {
	if p.sel >= 0 {
		return p.matches[p.sel].Text
	}
	return p.in.Ghost
}

// edited re-ranks once per keystroke, never per frame. The "/" filter applies
// live, the way k9s does.
func (a *App) edited() {
	p := a.prompt
	if p.kind == '/' {
		if f, ok := a.top().(Filterable); ok {
			f.SetFilter(p.in.Value())
		}
		return
	}
	v := p.in.Value()
	p.err, p.sel, p.in.Ghost = "", -1, ""
	p.matches = Rank(v, p.cands, maxSuggestions)
	for _, m := range p.matches {
		if strings.HasPrefix(m.Text, v) {
			p.in.Ghost = m.Text
			break
		}
	}
}

// command runs what was typed after ":" if it resolves, and reports whether it
// did. A fuzzy match is never acted on — it shows as a suggestion instead.
// Jumping to a resource replaces the stack above home with its ancestry, so esc
// walks back up the tree rather than to wherever the user happened to be.
func (a *App) command(v string) bool {
	v = strings.TrimSpace(strings.TrimPrefix(v, ":"))
	switch v {
	case "":
		return true
	case "q", "quit":
		a.quit = true
		return true
	case "home":
		a.truncate(1)
		return true
	}
	// A row key names a row of the table on screen: jump to it.
	if lv, ok := a.top().(*listView); ok && lv.table.Select(v) {
		return true
	}
	c, ok := Resolve(v, a.root.candidates())
	if !ok {
		return false
	}
	chain, ok := a.root.chain(c.Text)
	if !ok {
		return false
	}
	a.truncate(1)
	for i, r := range chain {
		if i == len(chain)-1 {
			a.Push(a.viewFor(r))
		} else {
			a.Push(newNodeView(r, r.Name))
		}
	}
	return true
}

func (a *App) notFound(v string) string {
	msg := fmt.Sprintf("no resource %q", strings.TrimPrefix(v, ":"))
	if s := DidYouMean(v, a.root.candidates()); len(s) > 0 {
		msg += " — did you mean " + s[0] + "?"
	}
	return msg
}

func (a *App) candidates() []Candidate {
	out := []Candidate{{Text: "home", Desc: "back to the resource list"}, {Text: "quit", Desc: "leave"}}
	out = append(out, a.root.candidates()...)
	if s, ok := a.top().(Suggester); ok {
		out = append(out, s.Candidates()...)
	}
	return out
}

func (a *App) draw() {
	s := a.screen
	s.Clear()
	if s.W < 30 || s.H < 6 {
		s.Text(0, 0, s.W, "terminal too small", styleError)
		return
	}
	parts := Rect{0, 0, s.W, s.H}.Rows(1, 0, 1)
	a.drawHeader(parts[0])

	v := a.top()
	title := v.Title()
	if c, ok := v.(interface{ Len() int }); ok {
		title += fmt.Sprintf(" [%d]", c.Len())
	}
	if f, ok := v.(Filterable); ok && f.Filter() != "" {
		title += "  /" + f.Filter()
	}
	s.Box(parts[1], title, styleBorder, styleTitle)
	v.Draw(s, parts[1].Inset(1))

	a.drawSuggestions(parts[1])
	a.drawFooter(parts[2])
	a.drawHelp()
	a.drawConfirm()
}

func (a *App) drawHeader(r Rect) {
	s := a.screen
	if a.context != nil {
		if c := a.context(); c != "" {
			c = "ctx " + c + " "
			w := StringWidth(c)
			s.Text(r.X+r.W-w, r.Y, w, c, styleKey)
			r.W -= w + 1
		}
	}
	x := r.X + s.Text(r.X, r.Y, r.W, " armornet", styleTitle)
	for i, v := range a.stack {
		st := styleMuted
		if i == len(a.stack)-1 {
			st = styleText
		}
		x += s.Text(x, r.Y, r.X+r.W-x, " ▸ "+v.Title(), st)
	}
}

// drawSuggestions lists the ":" matches (and an unresolved command's error)
// over the bottom of the body, just above the prompt.
func (a *App) drawSuggestions(body Rect) {
	p := a.prompt
	if p == nil || p.kind != ':' || p.in.Value() == "" {
		return
	}
	var lines []func(y int)
	s := a.screen
	inner := body.Inset(1)
	if p.err != "" {
		lines = append(lines, func(y int) { s.Text(inner.X+1, y, inner.W-1, p.err, styleError) })
	}
	nameW := 0
	for _, m := range p.matches {
		nameW = max(nameW, StringWidth(m.Text))
	}
	for i, m := range p.matches {
		st, desc := styleText, styleMuted
		if i == p.sel {
			st, desc = styleSelect, styleSelect
		}
		lines = append(lines, func(y int) {
			if i == p.sel {
				s.Fill(Rect{inner.X, y, inner.W, 1}, styleSelect)
			}
			s.Text(inner.X+1, y, inner.W-1, m.Text, st)
			s.Text(inner.X+3+nameW, y, inner.W-3-nameW, m.Desc, desc)
		})
	}
	n := min(len(lines), inner.H)
	top := inner.Y + inner.H - n
	for i := range n {
		s.Fill(Rect{inner.X, top + i, inner.W, 1}, Style{})
		lines[i](top + i)
	}
}

func (a *App) drawFooter(r Rect) {
	s := a.screen
	switch {
	case a.prompt != nil:
		a.prompt.in.Draw(s, Rect{r.X + 1, r.Y, r.W - 1, 1})
		return
	case a.flash != "":
		st := styleText
		if a.flashErr {
			st = styleError
		}
		s.Text(r.X+1, r.Y, r.W-1, a.flash, st)
		return
	}
	hints := a.top().Hints()
	// A view that takes every key (a form) shows only its own hints: offering
	// ":" or "q" there would advertise keys that type into a field instead.
	if _, ok := a.top().(interface{ capturesKeys() }); !ok {
		if _, ok := a.top().(Filterable); ok {
			hints = append(hints, Hint{"/", "filter"})
		}
		hints = append(hints, Hint{":", "command"})
		if len(a.stack) > 1 {
			hints = append(hints, Hint{"esc", "back"})
		}
		hints = append(hints, Hint{"?", "keys"}, Hint{"q", "quit"})
	}

	x, end := r.X+1, r.X+r.W
	for _, h := range hints {
		need := StringWidth(h.Key) + StringWidth(h.Desc) + 4
		if x+need > end {
			break
		}
		x += s.Text(x, r.Y, end-x, "<"+h.Key+">", styleKey)
		x += s.Text(x, r.Y, end-x, " "+h.Desc+"  ", styleMuted)
	}
}
