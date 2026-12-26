package tui

import "context"

// Task drives the task view: one job that walks a fixed list of steps,
// narrates as it goes, and ends. cmd/ adapts the job onto it, so this package
// stays free of what the job is.
type Task struct {
	Title string
	Steps []string
	// Field, when set, names the one value the job runs against (the server
	// setup enrolls with). It shows in the title, and "e" edits it and starts
	// the job again with the new Value.
	Field string
	Value string
	// Run does the job on its own goroutine; ctx ends when the user quits or
	// the value is edited.
	Run func(ctx context.Context, value string, send func(TaskEvent)) error
}

// TaskEvent moves to Step when it is >= 0 (len(Steps) is all done), appends
// Line when set, and replaces the callout, the one thing the person must act
// on, when Callout is set ("-" clears it).
type TaskEvent struct {
	Step    int
	Line    string
	Callout string
	// gen is the run that sent it: a run replaced by an edit can still be
	// winding down, and its events must not paint over the new one.
	gen int
}

type taskEnded struct {
	gen int
	err error
}

type taskView struct {
	spec    Task
	step    int
	callout string
	log     *LogView
	ended   bool
	err     error
	edit    *Input

	ctx    context.Context
	send   func(Msg)
	gen    int
	cancel context.CancelFunc
	done   chan error
}

func newTaskView(spec Task) *taskView { return &taskView{spec: spec, log: NewLogView()} }

func (v *taskView) start(ctx context.Context, send func(Msg)) {
	v.ctx, v.send = ctx, send
	v.run()
}

// run starts the job against the current value, retiring any run before it.
func (v *taskView) run() {
	if v.cancel != nil {
		v.cancel()
	}
	v.gen++
	gen, value := v.gen, v.spec.Value
	v.step, v.callout, v.ended, v.err = 0, "", false, nil
	ctx, cancel := context.WithCancel(v.ctx)
	done := make(chan error, 1)
	v.cancel, v.done = cancel, done
	go func() {
		err := v.spec.Run(ctx, value, func(e TaskEvent) {
			e.gen = gen
			v.send(e)
		})
		done <- err
		v.send(taskEnded{gen, err})
	}()
}

// wait returns the error of the run the user last saw, once ctx has ended it.
func (v *taskView) wait() error {
	if v.done == nil {
		return nil
	}
	return <-v.done
}

func (v *taskView) apply(m Msg) {
	switch m := m.(type) {
	case TaskEvent:
		if m.gen != v.gen {
			return
		}
		if m.Step >= 0 {
			v.step = m.Step
		}
		if m.Line != "" {
			v.log.Append(m.Line)
		}
		switch m.Callout {
		case "":
		case "-":
			v.callout = ""
		default:
			v.callout = m.Callout
		}
	case taskEnded:
		if m.gen != v.gen {
			return
		}
		v.ended, v.err = true, m.err
		if m.err != nil {
			v.callout = ""
			v.log.Append("error: " + m.err.Error())
		}
	}
}

func (v *taskView) Title() string {
	if v.spec.Field == "" {
		return v.spec.Title
	}
	return v.spec.Title + " · " + v.spec.Value
}

func (v *taskView) Hints() []Hint {
	if v.edit != nil {
		return []Hint{{"enter", "start again"}, {"esc", "cancel"}}
	}
	var h []Hint
	if v.spec.Field != "" {
		h = append(h, Hint{"e", "change " + v.spec.Field})
	}
	if v.ended {
		h = append(h, Hint{"enter", "resources"})
	}
	return h
}

func (v *taskView) Update(a *App, m Msg) bool {
	if v.edit != nil {
		switch m := m.(type) {
		case Paste:
			v.edit.Paste(m)
		case Key:
			done, cancel := v.edit.Handle(m)
			if done && v.edit.Value() != "" {
				v.spec.Value = v.edit.Value()
				v.log.Append(v.spec.Field + " changed to " + v.spec.Value)
				v.edit = nil
				v.run()
			} else if done || cancel {
				v.edit = nil
			}
		}
		return true
	}
	k, ok := m.(Key)
	if !ok {
		return false
	}
	switch {
	case k.String() == "e" && v.spec.Field != "":
		v.edit = &Input{Prompt: v.spec.Field + ": "}
		v.edit.SetValue(v.spec.Value)
		return true
	case k.String() == "enter" && v.ended && len(a.root.Children) > 0:
		a.Push(newNodeView(a.root, "resources"))
		return true
	}
	return v.log.Move(k)
}

func (v *taskView) Draw(s *Screen, r Rect) {
	n := len(v.spec.Steps)
	box := 0
	if v.callout != "" || v.edit != nil {
		box = 3
	}
	parts := r.Rows(n, 1, box, 1, 0)
	for i, name := range v.spec.Steps {
		mark, st := "○", styleMuted
		switch {
		case i < v.step:
			mark, st = "✓", styleKey
		case i == v.step && v.err != nil:
			mark, st = "✗", styleError
		case i == v.step:
			mark, st = "●", styleTitle
		}
		s.Text(parts[0].X+1, parts[0].Y+i, 2, mark, st)
		s.Text(parts[0].X+3, parts[0].Y+i, parts[0].W-3, name, st)
	}
	if box > 0 {
		b := parts[2]
		if v.edit != nil {
			s.Box(Rect{b.X, b.Y, b.W, b.H}, "change "+v.spec.Field, styleBorder, styleTitle)
			v.edit.Draw(s, Rect{b.X + 2, b.Y + 1, b.W - 4, 1})
		} else {
			s.Box(Rect{b.X, b.Y, b.W, b.H}, "action", styleBorder, styleTitle)
			s.Text(b.X+2, b.Y+1, b.W-4, v.callout, styleTitle)
		}
	}
	v.log.Draw(s, Rect{parts[4].X + 1, parts[4].Y, parts[4].W - 1, parts[4].H})
}
