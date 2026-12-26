package tui

import "testing"

func rows(keys ...string) []Row {
	out := make([]Row, len(keys))
	for i, k := range keys {
		out[i] = Row{Key: k, Cells: []string{k}}
	}
	return out
}

func press(t *Table, keys ...string) {
	for _, k := range keys {
		msgs, _ := decode([]byte(k))
		for _, m := range msgs {
			t.Move(m.(Key))
		}
	}
}

func selected(t *Table) string {
	r, _ := t.Selected()
	return r.Key
}

// A live refresh reorders rows; the selection must follow the row, not stay on
// the index.
func TestRefreshKeepsSelectionByKey(t *testing.T) {
	tb := &Table{Columns: []string{"NAME"}}
	tb.SetRows(rows("a", "b", "c"))
	press(tb, "j", "j")
	tb.SetRows(rows("c", "a", "b"))
	if got := selected(tb); got != "c" {
		t.Errorf("selected %q after refresh, want c", got)
	}
	tb.SetRows(rows("a"))
	if got := selected(tb); got != "a" {
		t.Errorf("selected %q after its row vanished, want a", got)
	}
}

func TestMotions(t *testing.T) {
	tb := &Table{Columns: []string{"NAME"}}
	tb.SetRows(rows("a", "b", "c", "d"))
	press(tb, "G")
	if got := selected(tb); got != "d" {
		t.Errorf("G -> %q", got)
	}
	press(tb, "g", "g")
	if got := selected(tb); got != "a" {
		t.Errorf("gg -> %q", got)
	}
	press(tb, "k")
	if got := selected(tb); got != "a" {
		t.Errorf("k at top moved to %q", got)
	}
	press(tb, "g", "j")
	if got := selected(tb); got != "b" {
		t.Errorf("g then j -> %q, want b (a lone g must not swallow j)", got)
	}
}

func TestFilter(t *testing.T) {
	tb := &Table{Columns: []string{"NAME"}}
	tb.SetRows(rows("proxy rule", "dns rule", "kek"))
	tb.SetFilter("RULE")
	if tb.Len() != 2 {
		t.Errorf("filter RULE kept %d rows, want 2 (case-insensitive)", tb.Len())
	}
	tb.SetFilter("zzz")
	if _, ok := tb.Selected(); ok {
		t.Error("empty result must have no selection")
	}
}
