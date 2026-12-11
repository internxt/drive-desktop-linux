@node_modules/@internxt/drive-desktop-core/CODING_GUIDELINES.md

# Internxt Drive for Linux

- New features go in `src/backend/features/`. `src/context/` holds older modules; extend them in place only when a change belongs there.
- The virtual drive is a Go FUSE daemon (`packages/fuse-daemon/`) that Electron spawns and that forwards every filesystem operation to Electron over a Unix socket. Test Go changes with `make test` inside that folder.
- `packages/core/` is a submodule of `internxt/drive-desktop-core`. Never change it from this repo: open the PR in core, get it merged, then run `npm run core:bump` here.

## Testing

- Import `partialSpyOn` from `tests/vitest/utils.helper`, and the logger mock from `tests/vitest/mocks.helper`.
- `better-sqlite3` is built for Electron and does not load under Vitest. For real TypeORM and SQLite, use `src/infra/sqlite/__test-helpers__/create-sqlite-test-data-source.ts` (sql.js).
