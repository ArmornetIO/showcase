# showcase

Svelte 5 component library (`src/lib/`) plus the app that shows it
(`src/routes/`). `app-ui` aliases `showcase` to this source tree, so anything
exported from `src/lib/index.ts` is API for another app.

## Start here: what to read for the task

| Task | Read first |
|---|---|
| Any component, store, context or `$effect` | `docs/development/svelte-bible/README.md` |
| What a component must satisfy (props, styling, composition, a11y) | `spec/README.md` and its siblings in `spec/` |
| Add a store or shared state | the `showcase-stores` skill |
| Mock up, redesign or port a page | the `canvas-mode` skill (mockups live in `src/routes/mockups/`, gitignored) |
| Restyle to the design system | the `port-styles` skill; tokens are `src/lib/tokens.css` |
| A screen is over-built | the `reduce-design-complexity` skill |
| Make something faster | the `perf-spec` skill first, then `perf-measure` / `perf-run` / `perf-compare` |
| Mesh globe piece for a mode (`src/lib/mesh-studio/`) | the `create-piece` skill |
| Printable model (`src/lib/model-studio/`) | the `create-model` skill |
| BREACH cards (`examples/breach/`) | the `breach-card-spec` → `breach-card-scene` → `breach-card-build` skills |
| The roadmap (`examples/roadmap/`, `docs/roadmap/`) | the `roadmap-refine` skill |
| The dev cog | `src/lib/devcog/CLAUDE.md` |
| `compose/` (Go, open source) | `docs/development/oss-bible/README.md`; it imports nothing from armornet |
| `tui/` (Go, open source) | the terminal layer behind `armornet tui` and AxA's `identity`; standard library and `golang.org/x` only (`tui/deps_test.go`); golden frames in `tui/testdata/` |

## Generated: edit the input, then `make generate`

| Output | Input | Generator |
|---|---|---|
| `src/lib/index.ts` (the public barrel) | `src/lib/exports.manifest.json` | `cmd/barrelgen` |
| `src/lib/generated/canvas-bundle.json` (the design agent's palette) | `src/lib/builder/registry.ts` | `cmd/canvasgen` |
| `src/lib/generated/{api,route-map}.json` | component props and routes | `cmd/propsgen` |
| `src/lib/mesh-studio/modes.gen.ts` | each mode's `Describe()` | `cmd/modegen` |
| `src/lib/generated/hook-catalog.json` (and the agent's copy) | `hooks` on `src/lib/builder/registry.ts` entries | `cmd/canvasgen` |
| `examples/breach/internal/rules.gen.ts`, `internal/office.gen.ts`, `path-to-prod/prod.gen.ts`, `minigames/rounds.gen.ts`, `chain-of-command/data/missions.gen.ts` | the BREACH rules in Go (`engine/breach`, `office/office.yaml`, `pathtoprod/pathtoprod.yaml`, `engine/minigame`, `chainofcommand/missions/*.yaml`) | `cmd/breachgen` |

`make generate-check` fails when any of these is stale.

## Commands

Run from `showcase/`:

```sh
npm run check     # svelte-check type checking — run after edits
npm run test      # Vitest unit/component tests
```

## Conventions

- **Svelte 5 runes only** — `$state`, `$props`, `$derived`, `$effect`. No Svelte 4 syntax.
- Every new component needs: an entry in `src/lib/builder/registry.ts`, an export in `src/lib/exports.manifest.json` when app-ui uses it, a showcase route under `src/routes/`, and at least one Vitest render test.
- Absorb variants into a single unified component (e.g. Card covers StatCard/DocCard/SummaryCard) — do not ship parallel components for the same concept.
- No new npm dependencies without explicit approval.

## Testing

Test files follow app-ui's naming (`*.svelte.spec.ts` in Chromium, `*.spec.ts` in Node, `*.e2e.ts` Playwright). **Do not run showcase's vitest locally**: the browser project hangs the machine. Write the tests; verify with `npm run check` and Playwright screenshots.

## Verification

After adding or absorbing a component, run `npm run check` to confirm types are clean.

## Page hooks

A component tells the org's agent what it may read from it and do to it. It declares
this once, as `hooks` on its registry entry, and registers each mounted instance with
`registerHook` (`src/lib/agent/hooks.svelte.ts`).

- **Declaration** (`HookDecl`):
  - `name`: unique across the catalog; the generator fails on a duplicate;
  - `kind`: `read` or `move`;
  - `description`: one line, written for the agent;
  - `moves`: a subset of `point`, `navigate`, `filter`, `select`, `fill`, `click`, `tour`, `read`;
  - `params`: `string` / `number` / `boolean` / `enum`, where `options: 'from-props'` means "the instance's own options";
  - `significance` (0–3), `anchor`, and `type` (a store hook's schema type).
- **Instance key**: `instanceKey(name, {name, id}, el, label)`. It uses the name, then the id, then the accessible label, with `-2` and so on on collision. Every mounted instance registers; a page needs no hook code.
- **Saves**: anything that changes data goes through `Save` (`guard`: `sensitive` by default, or `versioned`). A field that saves on change takes `saves`. A secret takes `agent="off"`. The guard is enforced in the component, never in a prompt.
- **Changes**: call `hookChanged(id)` when a summary changes, so the drawer's listener can hear it.
