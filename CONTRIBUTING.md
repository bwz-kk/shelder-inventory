# Contributing

Thanks for helping out! This guide covers how the project is laid out, its conventions, and how changes get in.

## Getting started

```bash
git clone https://github.com/bwz-kk/shelder-inventory.git
cd shelder-inventory
npm ci
npm run dev
```

During development (`npm run dev`), data is stored in Electron's user-data folder under `gavetas-dados/`, not next to an `.exe`.

## Project layout

```
src/
├── main/index.ts        Electron main process: window, IPC handlers, foto:// protocol, saving, photo cleanup
├── preload/index.ts     Exposes window.api (load, save, pickPhoto) to the renderer
├── renderer/
│   ├── index.html       Content-Security-Policy lives here
│   └── src/             React UI: App, Overview, DrawerPage, ui (icons, InlineEdit), Background, aero.css
└── shared/              Pure TypeScript shared by main and renderer
    ├── types.ts         Inventory / Unit / Drawer / Item types and small helpers
    ├── model.ts         Operations on the inventory tree, data migration, photo file rules
    ├── aggregate.ts     normalize() and sumByName() for totals and search
    ├── ipc.ts           IPC channel names and the photo URL scheme
    └── *.test.ts        Unit tests
```

### Where new code goes

- **Domain logic** belongs in `src/shared/model.ts` as plain functions with tests. Examples: adding or merging items, removing drawers, naming rules, deciding which photo files belong to whom. Components should call these functions, not walk the tree themselves.
- **Disk and OS access** happens only in the main process. The renderer reaches it only through the three `window.api` calls. Don't give the renderer new file paths or Node access.
- **Shared constants** (IPC channel names, the `foto` scheme) live in `src/shared/ipc.ts`. Never repeat them as bare strings.

## Conventions

- **Naming:** code uses English, while everything the user sees is in Portuguese (PT-BR). See [GLOSSARY.md](GLOSSARY.md):
  - `Unit` = Gaveteiro
  - `Drawer` = Gaveta
  - `Item` = Item

  Use one term per concept.
- **Imports inside `src/shared/`** use the `.ts` extension, e.g. `import { x } from './types.ts'`. The tests run on Node's native TypeScript stripping and need it. The renderer, main and preload import shared files without an extension.
- **Keep diffs small.** Only change what the issue needs. Prefer the platform and the standard library over new dependencies.
- **Styling:** the Frutiger Aero look lives in `src/renderer/src/aero.css`.
  - Reuse `.glass`, `.gel` (+ `green` / `red` / `yellow` / `silver`), `.field` and `.row`.
  - Use `backdrop-filter` only on a few large panels.
  - Animate only `transform` and `opacity`.
  - Respect `prefers-reduced-motion`.
- **Data format changes:** if you change the shape of `data.json`, bump `version` and extend `migrate()` in `model.ts` so that old files still load. Add a migration test.
- **Photos:**
  - File names follow `photoFileName()` / `isOwnPhotoFile()`.
  - Any new place that references a photo must be added to `referencedPhotos()`. Otherwise the save cleanup will delete those files.

## Tests and checks

Run all of these before opening a PR. CI runs the tests and the build as well.

```bash
npm run typecheck
npm test
npm run build
```

- Tests use `node:test` and `node:assert/strict`. No test framework.
- Every test file is **listed explicitly** in the `test` script in `package.json`. Add your new file there. Don't use a directory or glob argument; the runner's handling of those differs between Node versions.
- If you touch anything visible, run the app (`npm run dev`) and click through the flow you changed.
- If you touch packaging or the main process, build the `.exe` with `npm run dist` and try it. On Linux, run it with Wine before relying on CI.

## Issues

Issues are tracked in [GitHub Issues](https://github.com/bwz-kk/shelder-inventory/issues), using these labels:

| Label | Meaning |
| --- | --- |
| `needs-triage` | A maintainer still needs to evaluate it |
| `needs-info` | Waiting on the reporter for more information |
| `ready-for-agent` | Fully specified; an agent brief is in the comments |
| `ready-for-human` | Needs a human: judgment calls or manual testing |
| `wontfix` | Will not be actioned |

When an issue has an **Agent Brief** comment, that brief is the spec: follow its acceptance criteria and out-of-scope list.

## Commits and pull requests

- Use [Conventional Commits](https://www.conventionalcommits.org/), e.g. `feat: …`, `fix: …`, `refactor: …`, `ci: …`, `chore: …`.
- Reference the issue in the commit body with `Closes #N`, so merging closes it.
- One issue per PR when possible.

## Releases

Maintainers only:

1. Bump the version with `npm version <x.y.z> --no-git-tag-version`.
2. Commit the bump.
3. Tag it `v<x.y.z>` and push the tag.

GitHub Actions then builds the portable `.exe` on Windows and attaches it to a GitHub Release. Bump the minor version when the data format or user-facing behaviour changes, and the patch version for fixes.
