@node_modules/@internxt/drive-desktop-core/CODING_GUIDELINES.md

# Internxt Drive for Linux

Electron, React and TypeScript client that syncs Internxt Drive files on Linux. The rules above are shared with the Windows client and `packages/core`; everything below is specific to this repository.

## Structure

- `src/apps/`: Electron processes and app entry points (`main`, `renderer`, `drive`, `backups`, `antivirus`).
- `src/backend/features/`: feature code. New features go here, following the Feature anatomy above.
- `src/context/`: older context-based modules (`virtual-drive`, `storage`, `local`, ...). Extend them in place when a change belongs there.
- `src/infra/`: integrations such as `drive-server` and `sqlite`.
- `packages/core/`: git submodule of `internxt/drive-desktop-core`, consumed as a local `.tgz`.
- `packages/fuse-daemon/`: Go daemon for the virtual drive.

## FUSE virtual drive

The Go daemon in `packages/fuse-daemon/` mounts the FUSE filesystem and forwards every operation to the Electron app over a Unix domain socket. Electron spawns it; it is never started by hand during normal development. The Electron side of each operation lives in `src/apps/drive/fuse/callbacks/`, and on-demand file reads (hydration) live in `src/backend/features/fuse/on-read/`.

## Commands

- Node 24 (`.nvmrc`).
- `npm test` runs the main and renderer suites; `npm run test:main` or `npm run test:renderer` for one of them.
- `npm run lint`, `npm run type-check` and `npm run format` validate code.
- `npm run build:daemon` builds the FUSE daemon; inside `packages/fuse-daemon/`, `make test` and `make lint` check the Go code.

## Changing `packages/core`

Commit and open the PR in `internxt/drive-desktop-core`, get it merged, then run `npm run core:bump` here. It rebuilds the `.tgz`, updates `package.json`, runs type-check and tests, and stages the submodule bump for review.

## Testing specifics

- Import `partialSpyOn` from `tests/vitest/utils.helper`, and the logger mock from `tests/vitest/mocks.helper`.
- `better-sqlite3` is compiled for Electron's ABI and does not load under Vitest. For tests that need real TypeORM and SQLite, use the sql.js data source from `src/infra/sqlite/__test-helpers__/create-sqlite-test-data-source.ts`.
