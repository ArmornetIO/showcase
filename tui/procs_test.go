package tui

import (
	"fmt"
	"strings"
	"testing"
)

func procsApp(t *testing.T, restarted *[]string) *App {
	t.Helper()
	return newApp(Config{Root: fixture, Procs: &Procs{
		Title:   "mesh",
		Names:   []string{"edge", "dns"},
		Restart: func(n string) { *restarted = append(*restarted, n) },
	}}, NewScreen(72, 10, ColorNone))
}

func TestProcsPanels(t *testing.T) {
	var restarted []string
	a := procsApp(t, &restarted)
	a.dispatch(ProcEvent{Name: "edge", State: "running"})
	a.dispatch(ProcEvent{Name: "edge", Line: "\x1b[32mINFO\x1b[0m line: connected"})
	a.dispatch(ProcEvent{Name: "dns", State: "failed", Restarts: 2, Err: "exit status 1"})
	a.dispatch(ProcEvent{Name: "dns", Line: "WARN upstream slow"})
	golden(t, a, "procs")

	// Logs follow the selected process.
	typeKeys(a, "j")
	a.draw()
	if s := a.screen.String(); !strings.Contains(s, "WARN upstream slow") || strings.Contains(s, "connected") {
		t.Errorf("dns selected but logs show:\n%s", s)
	}
	typeKeys(a, "r")
	if len(restarted) != 1 || restarted[0] != "dns" {
		t.Errorf("restarted %v", restarted)
	}
}

// Events reach the panels even while another screen is on top.
func TestProcEventsWhileElsewhere(t *testing.T) {
	var restarted []string
	a := procsApp(t, &restarted)
	a.command("kek")
	a.dispatch(ProcEvent{Name: "edge", Line: "arrived while away"})
	a.truncate(1)
	a.draw()
	if !strings.Contains(a.screen.String(), "arrived while away") {
		t.Errorf("event dropped:\n%s", a.screen.String())
	}
}

func TestLogViewFollowAndCap(t *testing.T) {
	l := NewLogView()
	s := NewScreen(20, 3, ColorNone)
	for i := range 10 {
		l.Append(fmt.Sprintf("line %d", i))
	}
	l.Draw(s, Rect{0, 0, 20, 3})
	if got := strings.Fields(s.String()); got[len(got)-1] != "9" {
		t.Errorf("following must show the newest line:\n%s", s.String())
	}
	l.Move(Key{Code: KeyUp})
	if l.Following() {
		t.Error("scrolling up must leave follow mode")
	}
	l.Append("line 10")
	s.Clear()
	l.Draw(s, Rect{0, 0, 20, 3})
	if strings.Contains(s.String(), "line 10") {
		t.Error("a paused view must not jump to new lines")
	}
	l.Move(Key{Code: KeyRune, Rune: 'G'})
	if !l.Following() {
		t.Error("G must resume following")
	}

	for i := range logCap + 10 {
		l.Append(fmt.Sprint(i))
	}
	if len(l.lines) != logCap {
		t.Errorf("kept %d lines, cap is %d", len(l.lines), logCap)
	}
	if got := stripANSI("\x1b[1;31mred\x1b[0m"); got != "red" {
		t.Errorf("stripANSI = %q", got)
	}
}
