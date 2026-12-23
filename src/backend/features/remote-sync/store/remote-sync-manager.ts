import { logger } from '@internxt/drive-desktop-core/build/backend';
import type { DatabaseCollectionAdapter } from '../../../../apps/main/database/adapters/base';
import type { DriveFile } from '../../../../apps/main/database/entities/DriveFile';
import type { DriveFolder } from '../../../../apps/main/database/entities/DriveFolder';
import type { RemoteSyncErrorHandler } from '../../../../apps/main/remote-sync/RemoteSyncErrorHandler/RemoteSyncErrorHandler';
import type { SyncConfig } from '../../../../apps/main/remote-sync/helpers';
import { syncRemoteFiles } from '../sync-remote-files';
import { syncRemoteFolders } from '../sync-remote-folders';
import { getSyncCheckpoint } from './get-sync-checkpoint';
import { getRemoteSyncSession, setRemoteSyncStatus } from './remote-sync-store';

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

let inFlightSync: { session: number; promise: Promise<void> } | undefined;

/**
 * v2.7.2 Alexis Mora
 * A call made while a sync is running waits for that sync instead of starting a second one, so callers that emit
 * REMOTE_CHANGES_SYNCHED afterwards only do it once the local database is up to date.
 * The running sync belongs to a session: after a logout reset, a new call starts its own sync, and the old one
 * stops before its next step and never writes its status over the reset.
 */
export function syncRemoteChanges(props: Props) {
  const session = getRemoteSyncSession();

  if (inFlightSync?.session === session) {
    logger.debug({ tag: 'SYNC-ENGINE', msg: 'Sync already in progress, waiting for it' });
    return inFlightSync.promise;
  }

  const promise = runSync({ ...props, session }).finally(() => {
    if (inFlightSync?.promise === promise) inFlightSync = undefined;
  });
  inFlightSync = { session, promise };

  return promise;
}

function isCurrentSession({ session }: { session: number }) {
  if (session === getRemoteSyncSession()) return true;

  logger.debug({ tag: 'SYNC-ENGINE', msg: 'Remote sync session was reset, discarding the rest of the sync' });
  return false;
}

async function runSync({ db, limit, errorHandler, retryDelayMs, session }: Props & { session: number }) {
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

    if (!isCurrentSession({ session })) return;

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

    if (!isCurrentSession({ session })) return;

    const synced = !foldersResult.error && !filesResult.error;
    setRemoteSyncStatus({ status: synced ? 'SYNCED' : 'SYNC_FAILED' });
  } catch (error) {
    if (isCurrentSession({ session })) setRemoteSyncStatus({ status: 'SYNC_FAILED' });
    logger.error({ tag: 'SYNC-ENGINE', msg: 'Remote sync failed with uncontrolled error', error });
  }
}
