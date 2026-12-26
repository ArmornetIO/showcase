package tui

import (
	"reflect"
	"testing"
)

var paths = []Candidate{
	{Text: "proxy"}, {Text: "proxy rule"}, {Text: "proxy rule create"}, {Text: "proxy rule list"}, {Text: "proxy rule delete"},
	{Text: "prune"}, {Text: "retention plan"}, {Text: "retention apply"}, {Text: "retention show"},
	{Text: "dns"}, {Text: "dns rule"}, {Text: "dns rule list"}, {Text: "kek status"},
}

func texts(ms []Match) []string {
	var out []string
	for _, m := range ms {
		out = append(out, m.Text)
	}
	return out
}

func TestRankTiers(t *testing.T) {
	for _, tc := range []struct {
		typed string
		top   string
		tier  Tier
	}{
		{"proxy rule list", "proxy rule list", TierExact},
		{"pr ru li", "proxy rule list", TierPrefix},
		{"prl", "proxy rule list", TierInitials},
		{"prxy rule list", "proxy rule list", TierSubsequence},
		{"proxy rule lsit", "proxy rule list", TierTypo},
		{"retenton", "retention apply", TierSubsequence},
		{"retnetion", "retention apply", TierTypo},
		{"PROXY", "proxy", TierExact},
	} {
		ms := Rank(tc.typed, paths, 0)
		if len(ms) == 0 || ms[0].Text != tc.top || ms[0].Tier != tc.tier {
			t.Errorf("Rank(%q) top = %v, want %q at tier %d", tc.typed, ms, tc.top, tc.tier)
		}
	}
}

// Typos only surface when nothing better matched, or "pro" would drown in
// one-edit neighbours.
func TestTyposOnlyAsLastResort(t *testing.T) {
	for _, m := range Rank("prox", paths, 0) {
		if m.Tier == TierTypo {
			t.Errorf("typo %q listed beside prefix matches", m.Text)
		}
	}
	if ms := Rank("kek", paths, 0); len(ms) != 1 {
		t.Errorf("kek: %v", texts(ms))
	}
	if ms := Rank("xyz", paths, 0); len(ms) != 0 {
		t.Errorf("three letters must not typo-match: %v", texts(ms))
	}
}

// Ties break by fewer words, then alphabetically: the same input always ranks
// the same way.
func TestRankIsDeterministic(t *testing.T) {
	got := texts(Rank("proxy rule", paths, 0))
	want := []string{"proxy rule", "proxy rule create", "proxy rule delete", "proxy rule list"}
	if !reflect.DeepEqual(got, want) {
		t.Errorf("got %q, want %q", got, want)
	}
}

func TestResolveNeverGuesses(t *testing.T) {
	for _, tc := range []struct {
		typed string
		want  string // "" = must not resolve
	}{
		{"proxy rule", "proxy rule"},
		{"prox rul", "proxy rule"},
		{"pr", ""},              // proxy and prune
		{"proxy rule lsit", ""}, // a typo is a suggestion, never an action
		{"prxy", ""},
		{"kek s", "kek status"},
		{"nope", ""},
	} {
		c, ok := Resolve(tc.typed, paths)
		if got := map[bool]string{true: c.Text}[ok]; got != tc.want {
			t.Errorf("Resolve(%q) = %q, want %q", tc.typed, got, tc.want)
		}
	}
}

func TestDidYouMean(t *testing.T) {
	if got := DidYouMean("dns rule lsit", paths); !reflect.DeepEqual(got, []string{"dns rule list"}) {
		t.Errorf("got %q", got)
	}
	if got := DidYouMean("retenton", paths); len(got) != 3 {
		t.Errorf("want three retention verbs, got %q", got)
	}
}

func TestDistance(t *testing.T) {
	for _, tc := range []struct {
		a, b string
		want int
	}{
		{"list", "list", 0}, {"lsit", "list", 1}, {"delte", "delete", 1}, {"prxy", "proxy", 1},
		{"kitten", "sitting", 3}, {"", "abc", 3}, {"日本", "日本語", 1},
	} {
		if got := Distance(tc.a, tc.b); got != tc.want {
			t.Errorf("Distance(%q, %q) = %d, want %d", tc.a, tc.b, got, tc.want)
		}
	}
}
