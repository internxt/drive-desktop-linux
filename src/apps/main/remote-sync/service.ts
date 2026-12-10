import { debounce } from 'lodash';
import eventBus from '../event-bus';
import { DriveFilesCollection } from '../database/collections/DriveFileCollection';
import { DriveFoldersCollection } from '../database/collections/DriveFolderCollection';
import { broadcastToWindows } from '../windows';
import { RemoteSyncErrorHandler } from './RemoteSyncErrorHandler/RemoteSyncErrorHandler';
import { syncRemoteChanges } from '../../../backend/features/remote-sync';

const SYNC_DEBOUNCE_DELAY = 3_000;
const DEFAULT_FETCH_LIMIT = 500;

const driveFilesCollection = new DriveFilesCollection();
const driveFoldersCollection = new DriveFoldersCollection();
const errorHandler = new RemoteSyncErrorHandler();

eventBus.on('REMOTE_SYNC_STATUS_CHANGED', (newStatus) => {
  broadcastToWindows('remote-sync-status-change', newStatus);
});

export async function getUpdatedRemoteItems() {
  const [allDriveFiles, allDriveFolders] = await Promise.all([
    driveFilesCollection.getAll(),
    driveFoldersCollection.getAll(),
  ]);

  if (!allDriveFiles.success) throw new Error('Failed to retrieve all the drive files from local db');

  if (!allDriveFolders.success) throw new Error('Failed to retrieve all the drive folders from local db');
  return {
    files: allDriveFiles.result,
    folders: allDriveFolders.result,
  };
}

export async function startRemoteSync(): Promise<void> {
  await syncRemoteChanges({
    db: { files: driveFilesCollection, folders: driveFoldersCollection },
    limit: DEFAULT_FETCH_LIMIT,
    errorHandler,
  });
}

const debouncedSynchronization = debounce(async () => {
  await startRemoteSync();
  eventBus.emit('REMOTE_CHANGES_SYNCHED');
}, SYNC_DEBOUNCE_DELAY);

export async function resyncRemoteSync() {
  await debouncedSynchronization();
}

export function cancelPendingRemoteSync() {
  debouncedSynchronization.cancel();
}
