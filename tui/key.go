package tui

import (
	"bytes"
	"io"
	"strconv"
	"strings"
	"unicode/utf8"
)

type KeyCode int

const (
	KeyRune KeyCode = iota
	KeyEnter
	KeyEsc
	KeyBackspace
	KeyTab
	KeyBacktab
	KeyUp
	KeyDown
	KeyLeft
	KeyRight
	KeyHome
	KeyEnd
	KeyPgUp
	KeyPgDn
	KeyDelete
)

var keyNames = map[KeyCode]string{
	KeyEnter: "enter", KeyEsc: "esc", KeyBackspace: "backspace", KeyTab: "tab",
	KeyBacktab: "backtab", KeyUp: "up", KeyDown: "down", KeyLeft: "left",
	KeyRight: "right", KeyHome: "home", KeyEnd: "end", KeyPgUp: "pgup",
	KeyPgDn: "pgdn", KeyDelete: "delete",
}

type Key struct {
	Code KeyCode
	Rune rune
	Ctrl bool
	Alt  bool
}

// String names k the way bindings are written: "j", "G", "ctrl-d", "alt-x",
// "enter", "pgdn". Views switch on it.
func (k Key) String() string {
	name := keyNames[k.Code]
	if k.Code == KeyRune {
		name = string(k.Rune)
	}
	if k.Ctrl {
		name = "ctrl-" + name
	}
	if k.Alt {
		name = "alt-" + name
	}
	return name
}

// Paste is text that arrived inside a bracketed paste, so it is never read as
// key bindings.
type Paste string

const (
	pasteStart = "\x1b[200~"
	pasteEnd   = "\x1b[201~"
)

// readInput decodes r until it fails, handing each key or paste to send.
func readInput(r io.Reader, send func(Msg)) {
	buf := make([]byte, 4096)
	var pending []byte
	for {
		n, err := r.Read(buf)
		if err != nil {
			return
		}
		msgs, rest := decode(append(pending, buf[:n]...))
		pending = append([]byte(nil), rest...)
		for _, m := range msgs {
			send(m)
		}
	}
}

// decode splits raw terminal input into keys and pastes. An incomplete escape
// sequence or UTF-8 rune at the end comes back as rest for the next read. A
// lone ESC at the end of a read is the Esc key: terminals deliver a sequence
// in one write, so nothing more is coming.
func decode(b []byte) (msgs []Msg, rest []byte) {
	for len(b) > 0 {
		c := b[0]
		switch {
		case c == 0x1b && len(b) == 1:
			msgs = append(msgs, Key{Code: KeyEsc})
			b = b[1:]
		case c == 0x1b && (b[1] == '[' || b[1] == 'O'):
			if bytes.HasPrefix(b, []byte(pasteStart)) {
				end := bytes.Index(b, []byte(pasteEnd))
				if end < 0 {
					return msgs, b
				}
				msgs = append(msgs, Paste(b[len(pasteStart):end]))
				b = b[end+len(pasteEnd):]
				continue
			}
			n, k, ok := escape(b)
			if n == 0 {
				return msgs, b
			}
			if ok {
				msgs = append(msgs, k)
			}
			b = b[n:]
		case c == 0x1b:
			if !utf8.FullRune(b[1:]) {
				return msgs, b
			}
			k, size := plain(b[1:])
			k.Alt = true
			msgs = append(msgs, k)
			b = b[1+size:]
		default:
			if !utf8.FullRune(b) {
				return msgs, b
			}
			k, size := plain(b)
			msgs = append(msgs, k)
			b = b[size:]
		}
	}
	return msgs, nil
}

// plain decodes one key that is not an escape sequence.
func plain(b []byte) (Key, int) {
	switch c := b[0]; {
	case c == '\r' || c == '\n':
		return Key{Code: KeyEnter}, 1
	case c == '\t':
		return Key{Code: KeyTab}, 1
	case c == 0x7f || c == 0x08:
		return Key{Code: KeyBackspace}, 1
	case c == 0x1b:
		return Key{Code: KeyEsc}, 1
	case c == 0:
		return Key{Code: KeyRune, Rune: ' ', Ctrl: true}, 1
	case c < 0x1b:
		return Key{Code: KeyRune, Rune: rune('a' + c - 1), Ctrl: true}, 1
	case c < 0x20:
		return Key{Code: KeyRune, Rune: rune(c), Ctrl: true}, 1
	}
	r, size := utf8.DecodeRune(b)
	return Key{Code: KeyRune, Rune: r}, size
}

// escape decodes a CSI (ESC [) or SS3 (ESC O) sequence. n == 0 means it is
// incomplete; ok == false means it is complete but names no key we bind.
func escape(b []byte) (n int, k Key, ok bool) {
	if b[1] == 'O' {
		if len(b) < 3 {
			return 0, k, false
		}
		k, ok = final(b[2], nil)
		return 3, k, ok
	}
	for i := 2; i < len(b); i++ {
		if b[i] >= 0x40 && b[i] <= 0x7e {
			k, ok = final(b[i], strings.Split(string(b[2:i]), ";"))
			return i + 1, k, ok
		}
	}
	return 0, k, false
}

func final(f byte, params []string) (Key, bool) {
	codes := map[byte]KeyCode{'A': KeyUp, 'B': KeyDown, 'C': KeyRight, 'D': KeyLeft, 'H': KeyHome, 'F': KeyEnd, 'Z': KeyBacktab}
	tilde := map[int]KeyCode{1: KeyHome, 7: KeyHome, 4: KeyEnd, 8: KeyEnd, 3: KeyDelete, 5: KeyPgUp, 6: KeyPgDn}
	var k Key
	if f == '~' {
		if len(params) == 0 {
			return k, false
		}
		n, _ := strconv.Atoi(params[0])
		code, found := tilde[n]
		if !found {
			return k, false
		}
		k.Code = code
	} else {
		code, found := codes[f]
		if !found {
			return k, false
		}
		k.Code = code
	}
	// xterm modifier parameter: 1 + (shift 1 | alt 2 | ctrl 4).
	if len(params) == 2 {
		if m, err := strconv.Atoi(params[1]); err == nil && m > 1 {
			k.Alt = (m-1)&2 != 0
			k.Ctrl = (m-1)&4 != 0
		}
	}
	return k, true
}
