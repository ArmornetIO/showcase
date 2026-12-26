package tui

import (
	"context"
	"errors"
	"testing"
)

func taskApp(t *testing.T) *App {
	t.Helper()
	return newApp(Config{Root: fixture, Task: &Task{
		Title: "setup",
		Steps: []string{"Request an enrollment", "Approve in the console", "Write agent.yaml", "Start the agent"},
		Run:   func(context.Context, string, func(TaskEvent)) error { return nil },
	}}, NewScreen(72, 16, ColorNone))
}

// Mid-approval: the code is boxed, finished steps are ticked, the log follows.
func TestTaskShowsStepsAndCallout(t *testing.T) {
	a := taskApp(t)
	for _, e := range []TaskEvent{
		{Step: 0}, {Step: -1, Line: "Enrolling host with https://armornet.example"},
		{Step: 1}, {Step: -1, Callout: "Code ABCD-1234   https://armornet.example/agents/enroll"},
	} {
		a.dispatch(e)
	}
	golden(t, a, "task")
}

// Once it ends, the callout clears, a failure is marked on its step, and enter
// opens the resource list.
func TestTaskEndsIntoResources(t *testing.T) {
	a := taskApp(t)
	a.dispatch(TaskEvent{Step: 1, Callout: "Code X"})
	a.dispatch(taskEnded{err: errors.New("the code expired")})
	golden(t, a, "task-failed")

	typeKeys(a, "\r")
	if got := titles(a); got != "setup ▸ resources" {
		t.Errorf("stack = %q, want the resources pushed over the finished task", got)
	}
}

// "e" edits the value and starts the job again on it; the replaced run, still
// winding down, cannot mark the new one ended.
func TestTaskEditRestartsWithNewValue(t *testing.T) {
	got := make(chan string, 2)
	a := newApp(Config{Root: fixture, Task: &Task{
		Title: "setup",
		Steps: []string{"Request an enrollment"},
		Field: "server",
		Value: "http://localhost:8080",
		Run: func(ctx context.Context, v string, _ func(TaskEvent)) error {
			got <- v
			<-ctx.Done()
			return ctx.Err()
		},
	}}, NewScreen(72, 16, ColorNone))
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	a.task.start(ctx, a.Send)
	if v := <-got; v != "http://localhost:8080" {
		t.Fatalf("first run got %q", v)
	}

	typeKeys(a, "e")
	golden(t, a, "task-edit")
	typeKeys(a, "\x15", "https://armornet.io", "\r")
	if v := <-got; v != "https://armornet.io" {
		t.Fatalf("restart got %q, want the edited value", v)
	}
	if got := titles(a); got != "setup · https://armornet.io" {
		t.Errorf("title = %q, want the new server in it", got)
	}
	a.dispatch(taskEnded{gen: 1, err: context.Canceled})
	if a.task.ended {
		t.Error("the replaced run's end marked the new run ended")
	}
}

// While it runs, enter does nothing: the resource list must not hide the code.
func TestTaskHoldsUntilDone(t *testing.T) {
	a := taskApp(t)
	a.dispatch(TaskEvent{Step: 1})
	typeKeys(a, "\r")
	if got := titles(a); got != "setup" {
		t.Errorf("stack = %q, want only the task while it runs", got)
	}
}
