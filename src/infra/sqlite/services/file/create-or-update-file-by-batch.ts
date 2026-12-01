import { fileRepository } from '../drive-file';
import { logger } from '@internxt/drive-desktop-core/build/backend';
import { parseData } from './parse-data';
import { SqliteError } from '../common/sqlite-error';
import { RemoteSyncedFile } from 'src/apps/main/remote-sync/helpers';

const BATCH_SIZE = 500;

type Props = {
  files: RemoteSyncedFile[];
};

/**
 * Upserts remote files into `drive_file` in chunks of {@link BATCH_SIZE}.
 *
 * Copies of `files` are passed to TypeORM so the caller's objects are never mutated. After an upsert, TypeORM
 * re-reads columns that have a default (`type`) and writes them back onto the entities it received, matching
 * by position. SQLite does not return those rows in input order, so without the copies the caller's files
 * would end up with another file's `uuid` and `type` (wrong extension in the virtual drive, and actions
 * targeting the wrong remote file). The database rows themselves are always correct.
 *
 * @see create-or-update-file-by-batch.integration.test.ts
 */
export async function createOrUpdateFileByBatch({ files }: Props) {
  if (files.length === 0) return { data: [] };

  try {
    for (let i = 0; i < files.length; i += BATCH_SIZE) {
      const chunk = files.slice(i, i + BATCH_SIZE);

      // The shallow copy is on purpose: without it, TypeORM merges the results back onto our files by position after
      // the upsert, and SQLite may return those rows in another order. Passing copies prevents this.
      const copiesForTypeOrm = chunk.map((file) => ({ ...file }));

      await fileRepository.upsert(copiesForTypeOrm, { conflictPaths: ['uuid'] });
    }

    return { data: files.map((data) => parseData({ data })) };
  } catch (error) {
    logger.error({
      msg: 'Error batch creating or updating files',
      count: files.length,
      error,
    });

    return { error: new SqliteError('UNKNOWN', error) };
  }
}
