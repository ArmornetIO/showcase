package tui_test

import (
	"os/exec"
	"strings"
	"testing"
)

// The terminal layer is used by binaries that ship with no armornet code
// (AxA's identity command), so it may reach only the standard library and
// golang.org/x. Anything else is a decision to make here, not a `go get`.
func TestModuleReachesOnlyStdlibAndX(t *testing.T) {
	out, err := exec.Command("go", "list", "-deps", "./...").CombinedOutput()
	if err != nil {
		t.Fatalf("go list -deps: %v\n%s", err, out)
	}
	for dep := range strings.FieldsSeq(string(out)) {
		first, _, _ := strings.Cut(dep, "/")
		if !strings.Contains(first, ".") || strings.HasPrefix(dep, "golang.org/x/") ||
			strings.HasPrefix(dep, "github.com/ArmornetIO/showcase/tui") {
			continue
		}
		t.Errorf("tui depends on %s", dep)
	}
}
