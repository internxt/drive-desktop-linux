import { logger } from '@internxt/drive-desktop-core/build/backend';
import { SyncConfig } from './helpers';
import { DatabaseCollectionAdapter } from '../database/adapters/base';
import { DriveFolder } from '../database/entities/DriveFolder';
import { DriveFile } from '../database/entities/DriveFile';
import { RemoteSyncErrorHandler } from './RemoteSyncErrorHandler/RemoteSyncErrorHandler';
import { syncRemoteFiles as syncFiles } from '../../../backend/features/remote-sync/sync-remote-files';
import { syncRemoteFolders as syncFolders } from '../../../backend/features/remote-sync/sync-remote-folders';
import { getRemoteSyncStatus, getSyncCheckpoint, setRemoteSyncStatus } from '../../../backend/features/remote-sync';

const SYNC_CONFIG: SyncConfig = { maxRetries: 3 };

export class RemoteSyncManager {
  constructor(
    private db: {
      files: DatabaseCollectionAdapter<DriveFile>;
      folders: DatabaseCollectionAdapter<DriveFolder>;
    },
    private config: {
      fetchFilesLimitPerRequest: number;
      fetchFoldersLimitPerRequest: number;
      retryDelayMs?: number;
    },
    private errorHandler: RemoteSyncErrorHandler,
  ) {}

  async startRemoteSync() {
    if (getRemoteSyncStatus() === 'SYNCING') {
      logger.debug({ tag: 'SYNC-ENGINE', msg: 'Sync already in progress, skipping' });
      return;
    }

    setRemoteSyncStatus({ status: 'SYNCING' });
    logger.debug({ tag: 'SYNC-ENGINE', msg: 'Starting' });

    try {
      await this.db.files.connect();
      await this.db.folders.connect();

      const { result: lastFolder } = await this.db.folders.getLastUpdated();
      const foldersResult = await syncFolders({
        syncConfig: SYNC_CONFIG,
        folderCheckPoint: lastFolder ? getSyncCheckpoint({ updatedAt: lastFolder.updatedAt }) : undefined,
        limit: this.config.fetchFoldersLimitPerRequest,
        errorHandler: this.errorHandler,
        retryDelayMs: this.config.retryDelayMs,
      });

      const { result: lastFile } = await this.db.files.getLastUpdated();
      const filesResult = await syncFiles({
        syncConfig: SYNC_CONFIG,
        fileCheckPoint: lastFile ? getSyncCheckpoint({ updatedAt: lastFile.updatedAt }) : undefined,
        limit: this.config.fetchFilesLimitPerRequest,
        errorHandler: this.errorHandler,
        retryDelayMs: this.config.retryDelayMs,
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
}
