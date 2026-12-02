import { folderRepository } from '../drive-folder';
import { logger } from '@internxt/drive-desktop-core/build/backend';
import { parseData } from './parse-data';
import { SqliteError } from '../common/sqlite-error';
import { upsertWithoutEntityUpdate } from '../common/upsert-without-entity-update';
import { RemoteSyncedFolder } from 'src/apps/main/remote-sync/helpers';

const BATCH_SIZE = 500;

type Props = {
  folders: RemoteSyncedFolder[];
};

/**
 * Upserts remote folders into `drive_folder` in chunks of {@link BATCH_SIZE}.
 *
 * Uses {@link upsertWithoutEntityUpdate} for the same reason as files: `DriveFolder` has no column defaults
 * today, but if one is added a plain `upsert()` would start mixing up folders' values by position.
 * See docs/0003-upsert-without-entity-update.md.
 */
export async function createOrUpdateFolderByBatch({ folders }: Props) {
  if (folders.length === 0) return { data: [] };

  try {
    for (let i = 0; i < folders.length; i += BATCH_SIZE) {
      const chunk = folders.slice(i, i + BATCH_SIZE);

      await upsertWithoutEntityUpdate({ repository: folderRepository, rows: chunk, conflictColumn: 'uuid' });
    }

    return { data: folders.map((data) => parseData({ data })) };
  } catch (error) {
    logger.error({
      msg: 'Error batch creating or updating folders',
      count: folders.length,
      error,
    });

    return { error: new SqliteError('UNKNOWN', error) };
  }
}
