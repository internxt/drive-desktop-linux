import { fileRepository } from '../drive-file';
import { logger } from '@internxt/drive-desktop-core/build/backend';
import { parseData } from './parse-data';
import { SqliteError } from '../common/sqlite-error';
import { upsertWithoutEntityUpdate } from '../common/upsert-without-entity-update';
import { RemoteSyncedFile } from 'src/apps/main/remote-sync/helpers';

const BATCH_SIZE = 500;

type Props = {
  files: RemoteSyncedFile[];
};

/**
 * Upserts remote files into `drive_file` in chunks of {@link BATCH_SIZE}.
 *
 * Uses {@link upsertWithoutEntityUpdate} so TypeORM never writes back onto the files we pass in. A plain
 * `upsert()` re-reads `uuid`/`type` and assigns them by position, which gave files another file's uuid and
 * extension. See docs/0003-upsert-without-entity-update.md.
 */
export async function createOrUpdateFileByBatch({ files }: Props) {
  if (files.length === 0) return { data: [] };

  try {
    for (let i = 0; i < files.length; i += BATCH_SIZE) {
      const chunk = files.slice(i, i + BATCH_SIZE);

      await upsertWithoutEntityUpdate({ repository: fileRepository, rows: chunk, conflictColumn: 'uuid' });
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
