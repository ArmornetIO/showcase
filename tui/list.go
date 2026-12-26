package tui

import (
	"context"
	"fmt"
	"time"
)

// refreshEvery is how often a live table re-runs its verb, as k9s does.
const refreshEvery = 2 * time.Second

// rowsMsg carries one fetch result back to the loop. It names its view, so a
// result for a view buried under a drill-down still lands where it belongs.
type rowsMsg struct {
	view *listView
	rows Rows
	err  error
}

// listView is a resource's data verb (list, status) as a live table. The fetch
// runs on its own goroutine and reports through App.Send; only the loop
// touches the table.
type listView struct {
	res    Resource
	table  Table
	rows   Rows
	err    error
	loaded bool
	stop   context.CancelFunc
	kick   chan struct{} // refresh now, not at the next tick
}

func newListView(a *App, r Resource) *listView {
	ctx, stop := context.WithCancel(context.Background())
	v := &listView{res: r, stop: stop, kick: make(chan struct{}, 1)}
	go func() {
		for {
			fctx, cancel := context.WithTimeout(ctx, 10*time.Second)
			rows, err := r.List(fctx)
			cancel()
			if ctx.Err() != nil {
				return
			}
			a.Send(rowsMsg{view: v, rows: rows, err: err})
			select {
			case <-ctx.Done():
				return
			case <-time.After(refreshEvery):
			case <-v.kick:
			}
		}
	}()
	return v
}

func (v *listView) refresh() {
	select {
	case v.kick <- struct{}{}:
	default:
	}
}

// done shows an act's result and refreshes, so a delete is gone from the
// table the moment the server says so.
func (v *listView) done(a *App, m actDoneMsg) {
	if m.err != nil {
		a.Flash(m.err.Error(), true)
	} else {
		a.Flash(m.msg, false)
	}
	v.refresh()
}

func (v *listView) close() { v.stop() }

// apply keeps the last good rows on a failed refresh: one dropped request
// should show as an error line, not an emptied table.
func (v *listView) apply(m rowsMsg) {
	v.loaded, v.err = true, m.err
	if m.err == nil {
		v.rows = m.rows
		v.table.Columns = m.rows.Columns
		v.table.SetRows(m.rows.Rows)
	}
}

func (v *listView) Title() string      { return v.res.Name }
func (v *listView) Len() int           { return v.table.Len() }
func (v *listView) Filter() string     { return v.table.Filter() }
func (v *listView) SetFilter(f string) { v.table.SetFilter(f) }

// Hints are generated from the resource's verbs: the same list feeds the hint
// bar and the "?" overlay, so the two cannot disagree.
func (v *listView) Hints() []Hint {
	var hs []Hint
	if v.table.Len() > 0 {
		hs = append(hs, Hint{"enter", "show"})
	}
	for _, act := range v.res.Acts {
		if k, ok := actKey(act); ok {
			hs = append(hs, Hint{k, act.Verb})
		}
	}
	return hs
}

// Candidates offers the row keys to ":", so a row can be named from anywhere.
func (v *listView) Candidates() []Candidate {
	out := make([]Candidate, 0, min(len(v.rows.Rows), maxRowCandidates))
	for _, r := range v.rows.Rows {
		if len(out) == maxRowCandidates {
			break
		}
		out = append(out, Candidate{Text: r.Key})
	}
	return out
}

const maxRowCandidates = 500

func (v *listView) Update(a *App, m Msg) bool {
	k, ok := m.(Key)
	if !ok {
		return false
	}
	if v.table.Move(k) {
		return true
	}
	row, hasRow := v.table.Selected()
	if k.String() == "enter" {
		if hasRow {
			a.Push(newDetailView(v.rows.Columns, row))
		}
		return true
	}
	for _, act := range v.res.Acts {
		key, bound := actKey(act)
		if !bound || k.String() != key {
			continue
		}
		switch {
		case len(act.Fields) > 0:
			a.Push(newFormView(v, act))
		case !hasRow:
			a.Flash("select a row first", true)
		case verbKeys[act.Verb].destructive:
			a.confirm = &confirm{
				text: fmt.Sprintf("%s %s %s?", act.Verb, v.res.Name, row.Key),
				yes:  func() { v.runAct(a, act, row.Key, nil) },
			}
		default:
			v.runAct(a, act, row.Key, nil)
		}
		return true
	}
	return false
}

func (v *listView) Draw(s *Screen, r Rect) {
	parts := r.Rows(1, 0)
	top := parts[0]
	switch {
	case v.err != nil:
		s.Text(top.X+1, top.Y, top.W-1, "refresh failed: "+v.err.Error(), styleError)
	case v.rows.Summary != "":
		s.Text(top.X+1, top.Y, top.W-1, v.rows.Summary, styleText)
	default:
		s.Text(top.X+1, top.Y, top.W-1, v.res.Summary, styleMuted)
	}
	if !v.loaded {
		msg := "loading…"
		s.Text(parts[1].X+max((parts[1].W-StringWidth(msg))/2, 0), parts[1].Y+parts[1].H/2, parts[1].W, msg, styleMuted)
		return
	}
	v.table.Draw(s, parts[1])
}
