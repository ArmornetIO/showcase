package tui

import (
	"time"

	"golang.org/x/term"
)

// Windows has no SIGWINCH, so the size is polled.
func watchResize(fd int, send func(Msg)) (stop func()) {
	done := make(chan struct{})
	go func() {
		t := time.NewTicker(250 * time.Millisecond)
		defer t.Stop()
		lastW, lastH, _ := term.GetSize(fd)
		for {
			select {
			case <-t.C:
				if w, h, err := term.GetSize(fd); err == nil && (w != lastW || h != lastH) {
					lastW, lastH = w, h
					send(resizeMsg{w, h})
				}
			case <-done:
				return
			}
		}
	}()
	return func() { close(done) }
}
