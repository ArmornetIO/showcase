package tui

import (
	"sort"
	"strings"
	"unicode/utf8"
)

// The matcher behind every suggestion: the ":" bar's completion and list, and
// the plain CLI's "did you mean". One implementation, so the two cannot drift.
// It is pure — no I/O, no clock — and ranks deterministically, so golden
// frames and CLI output never depend on map order.

// Tier is how well typed text matched a candidate; lower is better. A path
// scores at the worst tier among its words.
type Tier int

const (
	TierExact       Tier = iota
	TierPrefix           // every typed word starts its path word: "pr ru li"
	TierInitials         // one typed word spells the path's initials: "prl"
	TierSubsequence      // letters in order, same first letter: "prxy"
	TierTypo             // within edit distance: "lsit"; used only when nothing better matched
	tierNone
)

// Candidate is a full command path ("proxy rule list") and what it does.
type Candidate struct{ Text, Desc string }

type Match struct {
	Candidate
	Tier Tier
	Cost int
}

// Rank returns the candidates typed matches, best first; limit 0 means all.
// Typed words match path words in order, and a path may be longer than what
// was typed ("proxy" matches "proxy rule list" as a prefix).
func Rank(typed string, cands []Candidate, limit int) []Match {
	words := strings.Fields(strings.ToLower(typed))
	if len(words) == 0 {
		return nil
	}
	var out []Match
	best := tierNone
	for _, c := range cands {
		t, cost := score(words, strings.Fields(strings.ToLower(c.Text)))
		if t == tierNone {
			continue
		}
		out = append(out, Match{c, t, cost})
		best = min(best, t)
	}
	if best < TierTypo {
		out = dropTier(out, TierTypo)
	}
	sort.SliceStable(out, func(i, j int) bool {
		a, b := out[i], out[j]
		if a.Tier != b.Tier {
			return a.Tier < b.Tier
		}
		if a.Cost != b.Cost {
			return a.Cost < b.Cost
		}
		if wa, wb := len(strings.Fields(a.Text)), len(strings.Fields(b.Text)); wa != wb {
			return wa < wb
		}
		return a.Text < b.Text
	})
	if limit > 0 && len(out) > limit {
		out = out[:limit]
	}
	return out
}

// Resolve is the only match that may be acted on: an exact path, or the one
// path whose every word is completed by what was typed ("prox rul" → "proxy
// rule", but "pr" stays ambiguous while proxy and prune both exist). A fuzzy
// or typo match never resolves — a security tool must not guess "delte".
func Resolve(typed string, cands []Candidate) (Candidate, bool) {
	ms := Rank(typed, cands, 0)
	if len(ms) == 0 {
		return Candidate{}, false
	}
	if ms[0].Tier == TierExact {
		return ms[0].Candidate, true
	}
	n := len(strings.Fields(typed))
	var hit []Match
	for _, m := range ms {
		if m.Tier == TierPrefix && len(strings.Fields(m.Text)) == n {
			hit = append(hit, m)
		}
	}
	if len(hit) == 1 {
		return hit[0].Candidate, true
	}
	return Candidate{}, false
}

// DidYouMean is up to three suggestions for text that resolved to nothing.
func DidYouMean(typed string, cands []Candidate) []string {
	var out []string
	for _, m := range Rank(typed, cands, 3) {
		out = append(out, m.Text)
	}
	return out
}

func score(typed, path []string) (Tier, int) {
	worst, cost := tierNone, 0
	if len(typed) <= len(path) {
		worst = TierExact
		for i, t := range typed {
			wt, c := scoreWord(t, path[i])
			if wt == tierNone {
				worst = tierNone
				break
			}
			worst, cost = max(worst, wt), cost+c
		}
		if worst != tierNone && len(typed) < len(path) {
			worst = max(worst, TierPrefix)
		}
	}
	if worst > TierInitials && len(typed) == 1 && len(path) > 1 && len(typed[0]) >= 2 &&
		strings.HasPrefix(initials(path), typed[0]) {
		return TierInitials, len(path) - len(typed[0])
	}
	return worst, cost
}

func scoreWord(t, p string) (Tier, int) {
	switch {
	case t == p:
		return TierExact, 0
	case strings.HasPrefix(p, t):
		return TierPrefix, len(p) - len(t)
	case subsequence(t, p):
		return TierSubsequence, len(p) - len(t)
	}
	if d := Distance(t, p); d <= typoLimit(t) {
		return TierTypo, d
	}
	return tierNone, 0
}

// typoLimit is the edit distance a word may be off by: none under four
// letters, where every word is one edit from many others.
func typoLimit(t string) int {
	switch n := utf8.RuneCountInString(t); {
	case n >= 7:
		return 2
	case n >= 4:
		return 1
	}
	return -1
}

func subsequence(t, p string) bool {
	if t == "" || p == "" || t[0] != p[0] {
		return false
	}
	i := 0
	for _, r := range p {
		if i < len(t) && rune(t[i]) == r {
			i++
		}
	}
	return i == len(t)
}

func initials(path []string) string {
	var b strings.Builder
	for _, w := range path {
		r, _ := utf8.DecodeRuneInString(w)
		b.WriteRune(r)
	}
	return b.String()
}

func dropTier(ms []Match, t Tier) []Match {
	out := ms[:0]
	for _, m := range ms {
		if m.Tier != t {
			out = append(out, m)
		}
	}
	return out
}

// Distance is the optimal-string-alignment edit distance: Levenshtein plus
// adjacent transposition at cost 1, because "lsit" and "delte" are the typos
// people actually make and plain Levenshtein charges them 2.
func Distance(a, b string) int {
	ra, rb := []rune(a), []rune(b)
	d := make([][]int, len(ra)+1)
	for i := range d {
		d[i] = make([]int, len(rb)+1)
		d[i][0] = i
	}
	for j := range d[0] {
		d[0][j] = j
	}
	for i := 1; i <= len(ra); i++ {
		for j := 1; j <= len(rb); j++ {
			cost := 1
			if ra[i-1] == rb[j-1] {
				cost = 0
			}
			d[i][j] = min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+cost)
			if i > 1 && j > 1 && ra[i-1] == rb[j-2] && ra[i-2] == rb[j-1] {
				d[i][j] = min(d[i][j], d[i-2][j-2]+1)
			}
		}
	}
	return d[len(ra)][len(rb)]
}
