package tui

import (
	"reflect"
	"testing"
)

func TestDecode(t *testing.T) {
	for _, tc := range []struct {
		in   string
		want []string
		rest string
	}{
		{"j", []string{"j"}, ""},
		{"jk", []string{"j", "k"}, ""},
		{"G", []string{"G"}, ""},
		{"é", []string{"é"}, ""},
		{"\r", []string{"enter"}, ""},
		{"\x7f", []string{"backspace"}, ""},
		{"\x03", []string{"ctrl-c"}, ""},
		{"\x04", []string{"ctrl-d"}, ""},
		{"\x1b", []string{"esc"}, ""},
		{"\x1bj", []string{"alt-j"}, ""},
		{"\x1b[A", []string{"up"}, ""},
		{"\x1bOB", []string{"down"}, ""},
		{"\x1b[5~", []string{"pgup"}, ""},
		{"\x1b[3~", []string{"delete"}, ""},
		{"\x1b[1;5C", []string{"ctrl-right"}, ""},
		{"\x1b[Z", []string{"backtab"}, ""},
		{"\x1b[99x", nil, ""},              // complete but unbound: dropped
		{"j\x1b[", []string{"j"}, "\x1b["}, // split sequence waits for the next read
		{"\xc3", nil, "\xc3"},              // split UTF-8 rune
		{"\x1b[200~a\nb\x1b[201~q", []string{"paste:a\nb", "q"}, ""},
		{"\x1b[200~unfinished", nil, "\x1b[200~unfinished"},
	} {
		msgs, rest := decode([]byte(tc.in))
		var got []string
		for _, m := range msgs {
			switch m := m.(type) {
			case Key:
				got = append(got, m.String())
			case Paste:
				got = append(got, "paste:"+string(m))
			}
		}
		if !reflect.DeepEqual(got, tc.want) || string(rest) != tc.rest {
			t.Errorf("decode(%q) = %q rest %q; want %q rest %q", tc.in, got, rest, tc.want, tc.rest)
		}
	}
}
