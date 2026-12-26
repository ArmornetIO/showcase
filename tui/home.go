package tui

import (
	"context"
	"strings"
)

// Resource is one noun in the command tree: the verbs it takes and the nouns
// under it. The root has no name; its children are the domains home lists.
type Resource struct {
	Name     string // "mode"
	Path     string // "agent mode", what ":" takes
	Summary  string
	Verbs    []Verb
	Children []Resource
	// List is the resource's data verb (its list, or else its status) and
	// ListVerb that verb's name. Set, the resource opens as a live table.
	List     func(context.Context) (Rows, error)
	ListVerb string
	// Acts are the verbs the live table can run (create, delete, …).
	Acts []Act
}

type Verb struct{ Name, Summary string }

func (r Resource) child(name string) (Resource, bool) {
	for _, c := range r.Children {
		if c.Name == name {
			return c, true
		}
	}
	return Resource{}, false
}

// candidates is every path ":" can open: each resource, and each data verb
// ("proxy rule list"), which opens its resource's live table.
func (r Resource) candidates() []Candidate {
	var out []Candidate
	for _, c := range r.Children {
		out = append(out, Candidate{Text: c.Path, Desc: c.Summary})
		if c.List != nil {
			out = append(out, Candidate{Text: c.Path + " " + c.ListVerb, Desc: c.Summary})
		}
		out = append(out, c.candidates()...)
	}
	return out
}

// chain is the resources from the first domain down to an exact path. A data
// verb's path resolves to its resource.
func (r Resource) chain(path string) ([]Resource, bool) {
	words := strings.Fields(path)
	var out []Resource
	node := r
	for i, w := range words {
		next, ok := node.child(w)
		if !ok {
			if i == len(words)-1 && node.List != nil && w == node.ListVerb {
				return out, true
			}
			return nil, false
		}
		node = next
		out = append(out, node)
	}
	return out, len(out) > 0
}

// nodeView lists a resource's own verbs, then the resources under it; enter on
// a resource opens it. Home is the nodeView of the root. M2 turns resources
// with a list verb into live tables.
type nodeView struct {
	res   Resource
	title string
	table Table
	verbs map[string]Verb
	kids  map[string]Resource
}

const kidMark = " ▸"

func newNodeView(r Resource, title string) *nodeView {
	v := &nodeView{res: r, title: title, verbs: map[string]Verb{}, kids: map[string]Resource{},
		table: Table{Columns: []string{"NAME", "VERBS", "SUMMARY"}}}
	var rows []Row
	for _, vb := range r.Verbs {
		v.verbs[vb.Name] = vb
		rows = append(rows, Row{Key: "verb:" + vb.Name, Cells: []string{vb.Name, "", vb.Summary}})
	}
	for _, c := range r.Children {
		v.kids[c.Name] = c
		name := c.Name
		if len(c.Children) > 0 {
			name += kidMark
		}
		names := make([]string, len(c.Verbs))
		for i, vb := range c.Verbs {
			names[i] = vb.Name
		}
		rows = append(rows, Row{Key: "res:" + c.Name, Cells: []string{name, strings.Join(names, " "), c.Summary}})
	}
	v.table.SetRows(rows)
	return v
}

func (v *nodeView) Title() string      { return v.title }
func (v *nodeView) Len() int           { return v.table.Len() }
func (v *nodeView) Filter() string     { return v.table.Filter() }
func (v *nodeView) SetFilter(f string) { v.table.SetFilter(f) }

func (v *nodeView) selected() (kid Resource, verb Verb, isKid bool) {
	row, ok := v.table.Selected()
	if !ok {
		return Resource{}, Verb{}, false
	}
	if name, ok := strings.CutPrefix(row.Key, "res:"); ok {
		return v.kids[name], Verb{}, true
	}
	return Resource{}, v.verbs[strings.TrimPrefix(row.Key, "verb:")], false
}

func (v *nodeView) Hints() []Hint {
	if _, _, isKid := v.selected(); isKid {
		return []Hint{{"enter", "open"}}
	}
	return nil
}

func (v *nodeView) Update(a *App, m Msg) bool {
	k, ok := m.(Key)
	if !ok {
		return false
	}
	if v.table.Move(k) {
		return true
	}
	if k.String() == "enter" {
		if kid, _, isKid := v.selected(); isKid {
			a.Push(a.viewFor(kid))
		}
		return true
	}
	return false
}

func (v *nodeView) Draw(s *Screen, r Rect) {
	if v.res.Path == "" {
		v.table.Draw(s, r)
		return
	}
	parts := r.Rows(1, 1, 0, 1)
	s.Text(parts[0].X+1, parts[0].Y, parts[0].W-1, v.res.Summary, styleMuted)
	v.table.Draw(s, parts[2])
	if _, verb, isKid := v.selected(); !isKid && verb.Name != "" {
		s.Text(parts[3].X+1, parts[3].Y, parts[3].W-1, "$ armornet "+v.res.Path+" "+verb.Name+" -h", styleMuted)
	}
}
