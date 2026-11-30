package compose

import (
	"path"
	"strings"
)

// Prerendered lists the URLs of the pages baked into an app's bundle, under any
// of the given URL prefixes (all of them when none is given): the pages a
// sitemap can list without guessing.
//
// The bundle is the source rather than a route manifest because a baked page is
// one the engine will serve with its copy in it; a sitemap entry that answers
// the empty client shell is worse for a crawler than a missing one.
func Prerendered(a App, under ...string) []string {
	var out []string
	for _, rel := range htmlFiles(a.Files) {
		if rel == shellCandidates[0] {
			continue
		}
		p := strings.TrimSuffix(rel, ".html")
		if p == "index" || strings.HasSuffix(p, "/index") {
			p = strings.TrimSuffix(p, "index")
		}
		url := path.Join(a.Path, p)
		if len(under) == 0 || underAny(url, under) {
			out = append(out, url)
		}
	}
	return out
}

func underAny(url string, prefixes []string) bool {
	for _, pre := range prefixes {
		if underPrefix(url, pre) {
			return true
		}
	}
	return false
}
