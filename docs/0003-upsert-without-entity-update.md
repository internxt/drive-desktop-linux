# 3. Upsert files without entity update

Date: 2026-12-02

## Status

Accepted

## Context

When we list a folder, we save its files to SQLite with a batch upsert (`createOrUpdateFileByBatch`).

By default, after an upsert TypeORM tries to keep our typescript objects that we have passed in sync with the database:

1. It re-reads the columns the database could have filled in. For `drive_file` that is `uuid` and `type`, because `type` has `default: ''`.
2. It writes those values back onto the objects we passed in, **matching rows to objects by position**.

The re-read has no `ORDER BY`, so SQLite can return the rows in any order. For small batches it returns them sorted by uuid. Our objects then got another file's `uuid` and `type`:

```
we pass:       report.pdf (uuid c) | photo.jpg (uuid a)
after upsert:  report.jpg (uuid a) | photo.pdf (uuid c)
```

The database rows were always correct, but the folder listing was built from these objects. Files showed the wrong extension, and carried the wrong uuid, so trash, rename or move could act on a different remote file.

## Decision

We run the upsert with TypeORM's query builder and `updateEntity(false)`:

```ts
fileRepository
  .createQueryBuilder()
  .insert()
  .values(chunk)
  .orUpdate(columnsToUpdate(chunk), ['uuid'])
  .updateEntity(false)
  .execute();
```

`updateEntity(false)` tells TypeORM to save the rows and stop there so no re-read and no writing back onto our objects.

We do not need the values TypeORM would write back. They are the same values we just sent, which came from the server. If we ever need data from the database after saving, we query it explicitly and match rows by `uuid`, not by position.

## Consequences

- Our objects are never modified by the upsert, so the bug cannot happen.
- One query less per batch (the re-read is gone).
- `Repository.upsert()` does not support `updateEntity(false)`, so we build the update column list ourselves. The shared helper `upsertWithoutEntityUpdate` (`src/infra/sqlite/services/common`) derives it from the entity metadata with the same rule `upsert()` uses, so new columns are included automatically. Tests check that every column of an existing row gets overwritten.
- Integration tests against real SQLite (`create-or-update-file-by-batch.integration.test.ts`, `synchronize-directory-metadata.integration.test.ts`) fail if the objects are mutated again.
- Folders use the same helper. `DriveFolder` has no column defaults today, so it was not affected, but adding one would bring the bug back with a plain `upsert()`.
- Any new batch upsert should use `upsertWithoutEntityUpdate`.
