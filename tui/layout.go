package tui

type Rect struct{ X, Y, W, H int }

func (r Rect) Inset(n int) Rect {
	return Rect{r.X + n, r.Y + n, max(r.W-2*n, 0), max(r.H-2*n, 0)}
}

// Rows splits r top to bottom. A positive size is fixed; 0 shares what is left
// equally, the last flexible part taking the remainder.
func (r Rect) Rows(sizes ...int) []Rect {
	return split(r.H, sizes, func(off, n int) Rect { return Rect{r.X, r.Y + off, r.W, n} })
}

// Cols splits r left to right, sized as Rows.
func (r Rect) Cols(sizes ...int) []Rect {
	return split(r.W, sizes, func(off, n int) Rect { return Rect{r.X + off, r.Y, n, r.H} })
}

func split(total int, sizes []int, mk func(off, n int) Rect) []Rect {
	fixed, flex := 0, 0
	for _, s := range sizes {
		if s > 0 {
			fixed += s
		} else {
			flex++
		}
	}
	left := max(total-fixed, 0)
	out := make([]Rect, len(sizes))
	off, seen := 0, 0
	for i, s := range sizes {
		n := s
		if s <= 0 {
			seen++
			n = left / flex
			if seen == flex {
				n = left - (left/flex)*(flex-1)
			}
		}
		n = min(n, max(total-off, 0))
		out[i] = mk(off, n)
		off += n
	}
	return out
}
