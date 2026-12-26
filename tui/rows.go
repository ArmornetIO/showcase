package tui

import (
	"bufio"
	"io"
	"strings"
)

// Rows is what a list verb returns: column titles and keyed rows. The CLI
// prints it (-o table|json|yaml) and the TUI polls it into a live table, so a
// list verb is written once and both surfaces stay in step.
type Rows struct {
	Columns []string
	Rows    []Row
	// Summary is one line about the whole set ("coverage 67% · 2 need
	// attention"), printed above the table and shown atop the live view.
	Summary string
	// Raw is the resource as the API returned it. -o json and -o yaml print it
	// when set, so scripts get typed fields and the server's own shape rather
	// than the table's strings.
	Raw any
}

// WriteText prints rows as aligned columns, the CLI's default output.
func (r Rows) WriteText(w io.Writer) error {
	if r.Summary != "" {
		if _, err := io.WriteString(w, r.Summary+"\n\n"); err != nil {
			return err
		}
	}
	widths := make([]int, len(r.Columns))
	for i, c := range r.Columns {
		widths[i] = StringWidth(c)
	}
	for _, row := range r.Rows {
		for i, c := range row.Cells {
			if i < len(widths) {
				widths[i] = max(widths[i], StringWidth(c))
			}
		}
	}
	bw := bufio.NewWriter(w)
	line := func(cells []string) {
		var b strings.Builder
		for i := range widths {
			c := ""
			if i < len(cells) {
				c = cells[i]
			}
			b.WriteString(c)
			if i < len(widths)-1 {
				b.WriteString(strings.Repeat(" ", widths[i]-StringWidth(c)+colGap))
			}
		}
		// bufio errors are sticky; Flush below reports them.
		_, _ = bw.WriteString(strings.TrimRight(b.String(), " "))
		_ = bw.WriteByte('\n')
	}
	line(r.Columns)
	for _, row := range r.Rows {
		line(row.Cells)
	}
	return bw.Flush()
}

// Records is one map per row keyed by the column title in snake_case: the
// shape -o json and -o yaml print.
func (r Rows) Records() []map[string]string {
	keys := make([]string, len(r.Columns))
	for i, c := range r.Columns {
		keys[i] = strings.ReplaceAll(strings.ToLower(c), " ", "_")
	}
	out := make([]map[string]string, len(r.Rows))
	for i, row := range r.Rows {
		rec := make(map[string]string, len(keys))
		for j, k := range keys {
			if j < len(row.Cells) {
				rec[k] = row.Cells[j]
			}
		}
		out[i] = rec
	}
	return out
}
