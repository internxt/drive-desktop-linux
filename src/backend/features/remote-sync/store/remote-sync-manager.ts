import { logger } from '@internxt/drive-desktop-core/build/backend';
import type { DatabaseCollectionAdapter } from '../../../../apps/main/database/adapters/base';
import type { DriveFile } from '../../../../apps/main/database/entities/DriveFile';
import type { DriveFolder } from '../../../../apps/main/database/entities/DriveFolder';
import type { RemoteSyncErrorHandler } from '../../../../apps/main/remote-sync/RemoteSyncErrorHandler/RemoteSyncErrorHandler';
import type { SyncConfig } from '../../../../apps/main/remote-sync/helpers';
import { syncRemoteFiles } from '../sync-remote-files';
import { syncRemoteFolders } from '../sync-remote-folders';
import { getSyncCheckpoint } from './get-sync-checkpoint';
import { setRemoteSyncStatus } from './remote-sync-store';

const SYNC_CONFIG: SyncConfig = { maxRetries: 3 };

type Props = {
  db: {
    files: DatabaseCollectionAdapter<DriveFile>;
    folders: DatabaseCollectionAdapter<DriveFolder>;
  };
  limit: number;
  errorHandler: RemoteSyncErrorHandler;
  retryDelayMs?: number;
};

let inFlightSync: Promise<void> | undefined;

/**
 * v2.7.2 Alexis Mora
 * A call made while a sync is running waits for that sync instead of starting a second one, so callers that emit
 * REMOTE_CHANGES_SYNCHED afterwards only do it once the local database is up to date.
 */
export function syncRemoteChanges(props: Props) {
  if (inFlightSync) {
    logger.debug({ tag: 'SYNC-ENGINE', msg: 'Sync already in progress, waiting for it' });
    return inFlightSync;
  }

  inFlightSync = runSync(props).finally(() => {
    inFlightSync = undefined;
  });

  return inFlightSync;
}

async function runSync({ db, limit, errorHandler, retryDelayMs }: Props) {
  setRemoteSyncStatus({ status: 'SYNCING' });
  logger.debug({ tag: 'SYNC-ENGINE', msg: 'Starting' });

  try {
    await db.files.connect();
    await db.folders.connect();

    const { result: lastFolder } = await db.folders.getLastUpdated();
    const foldersResult = await syncRemoteFolders({
      syncConfig: SYNC_CONFIG,
      folderCheckPoint: lastFolder ? getSyncCheckpoint({ updatedAt: lastFolder.updatedAt }) : undefined,
      limit,
      errorHandler,
      retryDelayMs,
    });

    const { result: lastFile } = await db.files.getLastUpdated();
    const filesResult = await syncRemoteFiles({
      syncConfig: SYNC_CONFIG,
      fileCheckPoint: lastFile ? getSyncCheckpoint({ updatedAt: lastFile.updatedAt }) : undefined,
      limit,
      errorHandler,
      retryDelayMs,
    });

    logger.debug({
      tag: 'SYNC-ENGINE',
      msg: 'Remote sync finished',
      totalFoldersSynced: foldersResult.data?.totalSynced ?? 0,
      totalFilesSynced: filesResult.data?.totalSynced ?? 0,
    });

    const synced = !foldersResult.error && !filesResult.error;
    setRemoteSyncStatus({ status: synced ? 'SYNCED' : 'SYNC_FAILED' });
  } catch (error) {
    setRemoteSyncStatus({ status: 'SYNC_FAILED' });
    logger.error({ tag: 'SYNC-ENGINE', msg: 'Remote sync failed with uncontrolled error', error });
  }
}
