import { fileRepository } from '../drive-file';
import { logger } from '@internxt/drive-desktop-core/build/backend';
import { parseData } from './parse-data';
import { SqliteError } from '../common/sqlite-error';
import { RemoteSyncedFile } from 'src/apps/main/remote-sync/helpers';

const BATCH_SIZE = 500;
const CONFLICT_COLUMN = 'uuid';

type Props = {
  files: RemoteSyncedFile[];
};

/**
 * Upserts remote files into `drive_file` in chunks of {@link BATCH_SIZE}.
 *
 * Uses `updateEntity(false)` so TypeORM never writes back onto the files we pass in. By default it re-reads
 * `uuid`/`type` after the upsert and assigns them by position, and SQLite may return those rows in another
 * order, which gave files another file's uuid and extension. See docs/0003-upsert-without-entity-update.md.
 */
export async function createOrUpdateFileByBatch({ files }: Props) {
  if (files.length === 0) return { data: [] };

  try {
    for (let i = 0; i < files.length; i += BATCH_SIZE) {
      const chunk = files.slice(i, i + BATCH_SIZE);

      await fileRepository
        .createQueryBuilder()
        .insert()
        .values(chunk)
        .orUpdate(columnsToUpdate(chunk), [CONFLICT_COLUMN])
        .updateEntity(false)
        .execute();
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

/**
 * Columns to overwrite when the file already exists.
 * Derived from the entity with the same rule as `Repository.upsert()`.
 * This way new `DriveFile` columns are included without maintaining a list by hand.
 */
function columnsToUpdate(chunk: RemoteSyncedFile[]) {
  return fileRepository.metadata.columns
    .filter((column) => column.databaseName !== CONFLICT_COLUMN)
    .filter((column) => column.isUpdate !== false && !column.generatedType)
    .filter((column) => chunk.some((file) => column.getEntityValue(file) !== undefined))
    .map((column) => column.databaseName);
}
