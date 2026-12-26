package tui

import (
	"context"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

var update = flag.Bool("update", false, "rewrite testdata/*.golden")

var fixture = Resource{Children: []Resource{
	{Name: "agent", Path: "agent", Summary: "Agents on this machine.",
		Verbs: []Verb{{"serve", "Start a long-running agent daemon."}, {"run", "Run a one-shot agent query."}},
		Children: []Resource{{Name: "mode", Path: "agent mode", Summary: "Agent modes this build declares.",
			Verbs: []Verb{{"list", "Print the agent mode/tool catalog."}}}}},
	{Name: "dns", Path: "dns", Summary: "DNS filtering.", Children: []Resource{
		{Name: "rule", Path: "dns rule", Summary: "DNS policy rules, via the REST API.",
			Verbs: []Verb{{"create", "Create a rule."}, {"list", "List rules."}, {"delete", "Delete the rule <id>."}}},
	}},
	{Name: "kek", Path: "kek", Summary: "KEK rotation.",
		Verbs: []Verb{{"status", "Count stored values per key id."}, {"reencrypt", "Rewrite every value."}}},
	{Name: "proxy", Path: "proxy", Summary: "Supply-chain proxies.", Children: []Resource{
		{Name: "rule", Path: "proxy rule", Summary: "Supply-chain proxy rules, via the REST API.",
			Verbs:    []Verb{{"create", "Create a rule."}, {"list", "List rules."}, {"delete", "Delete the rule <id>."}},
			List:     feedRules,
			ListVerb: "list",
			Acts: []Act{
				{Verb: "create", Fields: []Field{
					{Name: "action", Options: []string{"block", "allow", "warn"}},
					{Name: "scope", Default: "global"},
					{Name: "value", Help: "package, publisher or license"},
					{Name: "reason", Optional: true},
				}, Run: recordAct("create")},
				{Verb: "delete", Run: recordAct("delete")},
			}},
	}},
}}

// actCalls records every act the fixture ran, as "verb row values…".
var actCalls = make(chan string, 4)

func recordAct(verb string) func(context.Context, string, []string) (string, error) {
	return func(_ context.Context, row string, vals []string) (string, error) {
		actCalls <- strings.Join(strings.Fields(verb+" "+row+" "+strings.Join(vals, ",")), " ")
		return verb + "d " + row, nil
	}
}

// openRules opens the fixture's live table with rows r1..r3 loaded.
func openRules(t *testing.T) *App {
	t.Helper()
	a := testApp(t, Config{})
	ruleFeed <- ruleRows("r1", "r2", "r3")
	a.command("proxy rule")
	nextMsg(t, a)
	return a
}

// ruleFeed is what the fixture's live table fetches: each test sends the rows
// the next poll returns, so refreshes are driven, not timed.
var ruleFeed = make(chan Rows, 4)

// feedRules honours ctx like a real fetch, so a table closed by one test does
// not leave a goroutine waiting to swallow the next test's rows.
func feedRules(ctx context.Context) (Rows, error) {
	select {
	case r := <-ruleFeed:
		// A closed table can still reach this select with both cases ready, and
		// select picks at random. The next test only sends after the close, so a
		// cancelled ctx here means these rows are the next test's: hand them back.
		if ctx.Err() != nil {
			ruleFeed <- r
			return Rows{}, ctx.Err()
		}
		return r, nil
	case <-ctx.Done():
		return Rows{}, ctx.Err()
	}
}

func ruleRows(ids ...string) Rows {
	r := Rows{Columns: []string{"ID", "ACTION", "VALUE"}, Summary: fmt.Sprintf("%d rules", len(ids))}
	for _, id := range ids {
		r.Rows = append(r.Rows, Row{Key: id, Cells: []string{id, "block", "pkg-" + id}})
	}
	return r
}

// nextMsg waits for the live table's goroutine and dispatches what it sent.
func nextMsg(t *testing.T, a *App) {
	t.Helper()
	select {
	case m := <-a.msgs:
		a.dispatch(m)
	case <-time.After(3 * time.Second):
		t.Fatal("no message from the live table")
	}
}

func titles(a *App) string {
	var ts []string
	for _, v := range a.stack {
		ts = append(ts, v.Title())
	}
	return strings.Join(ts, " ▸ ")
}

func testApp(t *testing.T, cfg Config) *App {
	t.Helper()
	if cfg.Root.Children == nil {
		cfg.Root = fixture
	}
	return newApp(cfg, NewScreen(72, 10, ColorNone))
}

// typeKeys feeds raw terminal bytes through the real decoder and dispatcher.
func typeKeys(a *App, raw ...string) {
	for _, r := range raw {
		msgs, _ := decode([]byte(r))
		for _, m := range msgs {
			a.dispatch(m)
		}
	}
}

func golden(t *testing.T, a *App, name string) {
	t.Helper()
	a.draw()
	got := a.screen.String()
	path := filepath.Join("testdata", name+".golden")
	if *update {
		if err := os.WriteFile(path, []byte(got), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	want, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("%v (run go test -update to create it)", err)
	}
	if got != string(want) {
		t.Errorf("%s differs:\n--- got\n%s--- want\n%s", name, got, want)
	}
}

func TestHome(t *testing.T) {
	golden(t, testApp(t, Config{}), "home")
}

// A sub-resource is reached through its parent, never listed beside it.
func TestDrillDownAndBack(t *testing.T) {
	a := testApp(t, Config{})
	typeKeys(a, "\r")
	golden(t, a, "resource")
	typeKeys(a, "G", "\r")
	if got := titles(a); got != "resources ▸ agent ▸ mode" {
		t.Errorf("stack %q", got)
	}
	typeKeys(a, "\x1b")
	if got := titles(a); got != "resources ▸ agent" {
		t.Errorf("esc left %q, want one level up", got)
	}
	// enter on a verb opens nothing until M2 gives verbs a view.
	typeKeys(a, "gg", "\r")
	if len(a.stack) != 2 {
		t.Errorf("enter on a verb pushed a view: %q", titles(a))
	}
}

func TestFilterIsLive(t *testing.T) {
	a := testApp(t, Config{})
	typeKeys(a, "/", "d", "n")
	golden(t, a, "filter")
	typeKeys(a, "\r")
	if a.prompt != nil {
		t.Error("enter must close the filter line")
	}
	if got := a.top().(Filterable).Filter(); got != "dn" {
		t.Errorf("filter %q kept after enter, want dn", got)
	}
	typeKeys(a, "\x1b")
	if got := a.top().(Filterable).Filter(); got != "" {
		t.Errorf("esc must clear the filter, got %q", got)
	}
}

func TestCommandBarCompletes(t *testing.T) {
	a := testApp(t, Config{})
	typeKeys(a, ":", "p", "r")
	golden(t, a, "command")
	typeKeys(a, "\t", "\r")
	if got := titles(a); got != "resources ▸ proxy" {
		t.Errorf(":pr<tab><enter> opened %q", got)
	}
}

// ":" lands with the resource's ancestry on the stack, so esc walks up the tree.
func TestJumpBuildsAncestry(t *testing.T) {
	a := testApp(t, Config{})
	typeKeys(a, ":", "a", "g", "e", "n", "t", " ", "m", "o", "d", "e", "\r")
	if got := titles(a); got != "resources ▸ agent ▸ mode" {
		t.Fatalf("stack %q", got)
	}
	typeKeys(a, "\x1b")
	if got := titles(a); got != "resources ▸ agent" {
		t.Errorf("esc left %q", got)
	}
}

// An unresolved command keeps the prompt open with the error and suggestions,
// and a typo is offered, never run.
func TestUnresolvedCommandStaysOpen(t *testing.T) {
	a := testApp(t, Config{})
	typeKeys(a, ":", "n", "o", "p", "e", "\r")
	a.draw()
	if a.prompt == nil || !strings.Contains(a.screen.String(), `no resource "nope"`) {
		t.Errorf("want the prompt open with the error:\n%s", a.screen.String())
	}
	a = testApp(t, Config{})
	typeKeys(a, ":", "p", "r", "x", "y", "\r")
	if len(a.stack) != 1 {
		t.Fatalf(":prxy ran %q; a fuzzy match must only be suggested", titles(a))
	}
	golden(t, a, "typo")
	// Picking the suggestion explicitly is not a guess.
	typeKeys(a, "\x0e", "\r") // ctrl-n
	if got := titles(a); got != "resources ▸ proxy" {
		t.Errorf("ctrl-n enter opened %q", got)
	}
}

// A resource with a data verb opens as a live table that keeps its selection
// across refreshes and keeps its rows when a refresh fails.
func TestLiveTable(t *testing.T) {
	a := testApp(t, Config{})
	defer a.truncate(1)
	ruleFeed <- ruleRows("r1", "r2", "r3")
	typeKeys(a, ":", "p", "r", "o", "x", "y", " ", "r", "u", "l", "e", " ", "l", "i", "s", "t", "\r")
	if got := titles(a); got != "resources ▸ proxy ▸ rule" {
		t.Fatalf(":proxy rule list opened %q", got)
	}
	nextMsg(t, a)
	golden(t, a, "list")

	typeKeys(a, "j") // r2
	ruleFeed <- ruleRows("r0", "r2", "r3")
	nextMsg(t, a)
	if row, _ := a.top().(*listView).table.Selected(); row.Key != "r2" {
		t.Errorf("selection moved to %q on refresh", row.Key)
	}

	v := a.top().(*listView)
	v.apply(rowsMsg{view: v, err: fmt.Errorf("connection refused")})
	a.draw()
	if s := a.screen.String(); !strings.Contains(s, "refresh failed: connection refused") || !strings.Contains(s, "pkg-r3") {
		t.Errorf("a failed refresh must keep the rows and say so:\n%s", s)
	}
}

func TestOpenOnStartAndQuit(t *testing.T) {
	a := testApp(t, Config{Open: ":kek"})
	if got := a.top().Title(); got != "kek" {
		t.Fatalf("started on %q, want kek", got)
	}
	typeKeys(a, ":", "q", "\r")
	if !a.quit {
		t.Error(":q must quit")
	}
}

func TestTooSmall(t *testing.T) {
	a := testApp(t, Config{})
	a.screen.Resize(10, 3)
	a.draw()
	if !strings.HasPrefix(a.screen.String(), "terminal") {
		t.Errorf("got %q", a.screen.String())
	}
}

// Delete is destructive: it asks, and only "y" runs it.
func TestDeleteConfirms(t *testing.T) {
	a := openRules(t)
	defer a.truncate(1)
	typeKeys(a, "j", "D")
	golden(t, a, "confirm")
	typeKeys(a, "n")
	select {
	case c := <-actCalls:
		t.Fatalf("declined delete ran: %s", c)
	default:
	}
	typeKeys(a, "D", "y")
	if c := <-actCalls; c != "delete r2" {
		t.Errorf("ran %q, want delete r2", c)
	}
	ruleFeed <- ruleRows("r1", "r3")
	nextMsg(t, a) // the act's result
	nextMsg(t, a) // the refresh it kicked, without waiting for the tick
	if lv := a.top().(*listView); lv.table.Len() != 2 {
		t.Errorf("table not refreshed after delete: %d rows", lv.table.Len())
	}
}

// Create opens a form from the verb's fields; options cycle, required fields
// are enforced, and keys like "q" type into the field instead of quitting.
func TestCreateForm(t *testing.T) {
	a := openRules(t)
	defer a.truncate(1)
	typeKeys(a, "c")
	golden(t, a, "form")
	typeKeys(a, "\x1b[C", "\t", "\t", "\r", "\r") // → allow, to value, enter past it, submit with it empty
	if f, ok := a.top().(*formView); !ok || f.err != "value is required" {
		t.Fatalf("empty required field was submitted: %+v", a.top())
	}
	typeKeys(a, "q", "u", "o", "t", "e", "\r", "\r")
	if a.quit {
		t.Fatal(`typing "q" into a field quit the app`)
	}
	if c := <-actCalls; c != "create allow,global,quote," {
		t.Errorf("ran %q", c)
	}
	if _, ok := a.top().(*listView); !ok {
		t.Errorf("form still open after submit: %s", titles(a))
	}
	nextMsg(t, a)
}

func TestShowAndHelpAndRowJump(t *testing.T) {
	a := openRules(t)
	defer a.truncate(1)
	typeKeys(a, ":", "r", "3", "\r")
	if row, _ := a.top().(*listView).table.Selected(); row.Key != "r3" {
		t.Errorf(":r3 selected %q", row.Key)
	}
	typeKeys(a, "\r")
	golden(t, a, "detail")
	typeKeys(a, "\x1b", "?")
	golden(t, a, "help")
	typeKeys(a, "x")
	if a.help {
		t.Error("any key must close the overlay")
	}
}
