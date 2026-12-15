vi.mock('../../../infra/drive-server/client/drive-server.client.instance', () => ({
  driveServerClient: {
    GET: vi.fn(),
  },
}));
vi.mock('./RemoteSyncErrorHandler/RemoteSyncErrorHandler', () => ({
  RemoteSyncErrorHandler: function RemoteSyncErrorHandler() {
    return {
      handleSyncError: vi.fn(),
    };
  },
}));
vi.mock('../../../infra/sqlite/services/file/create-or-update-file-by-batch', () => ({
  createOrUpdateFileByBatch: vi.fn().mockResolvedValue({ data: [] }),
}));
vi.mock('../../../infra/sqlite/services/folder/create-or-update-folder-by-batch', () => ({
  createOrUpdateFolderByBatch: vi.fn().mockResolvedValue({ data: [] }),
}));
import { RemoteSyncErrorHandler } from './RemoteSyncErrorHandler/RemoteSyncErrorHandler';
import { RemoteSyncManager } from './RemoteSyncManager';
import { getRemoteSyncStatus, resetRemoteSync } from '../../../backend/features/remote-sync';
import { DriveServerError } from '../../../infra/drive-server/drive-server.error';
import { driveServerClient } from '../../../infra/drive-server/client/drive-server.client.instance';
import { DatabaseCollectionAdapter } from '../database/adapters/base';
import { DriveFile } from '../database/entities/DriveFile';
import { DriveFolder } from '../database/entities/DriveFolder';

const mockedGet = vi.mocked(driveServerClient.GET as unknown as (...args: unknown[]) => Promise<unknown>);

const inMemorySyncedFilesCollection: DatabaseCollectionAdapter<DriveFile> = {
  get: vi.fn(),
  connect: vi.fn(),
  update: vi.fn(),
  create: vi.fn(),
  remove: vi.fn(),
  getLastUpdated: vi.fn(),
};

const inMemorySyncedFoldersCollection: DatabaseCollectionAdapter<DriveFolder> = {
  get: vi.fn(),
  connect: vi.fn(),
  update: vi.fn(),
  create: vi.fn(),
  remove: vi.fn(),
  getLastUpdated: vi.fn(),
};

describe('RemoteSyncManager', () => {
  let errorHandler: RemoteSyncErrorHandler;
  let sut: RemoteSyncManager;
  inMemorySyncedFilesCollection.getLastUpdated = () => Promise.resolve({ success: false, result: null });
  inMemorySyncedFoldersCollection.getLastUpdated = () => Promise.resolve({ success: false, result: null });

  beforeEach(() => {
    resetRemoteSync();
    errorHandler = new RemoteSyncErrorHandler();

    sut = new RemoteSyncManager(
      {
        folders: inMemorySyncedFoldersCollection,
        files: inMemorySyncedFilesCollection,
      },
      {
        fetchFilesLimitPerRequest: 2,
        fetchFoldersLimitPerRequest: 2,
        syncFiles: true,
        syncFolders: true,
        retryDelayMs: 0,
      },
      errorHandler,
    );
    mockedGet.mockClear();
  });

  describe('When something fails during the sync', () => {
    it('Should fail the sync if some files or folders cannot be retrieved', async () => {
      mockedGet.mockResolvedValueOnce({ error: new DriveServerError('UNKNOWN', undefined, 'Fail on purpose') });

      await sut.startRemoteSync();

      expect(mockedGet).toHaveBeenCalledTimes(6);
      expect(getRemoteSyncStatus()).toBe('SYNC_FAILED');
    });

    it('should synchronize folders before files sequentially', async () => {
      const callOrder: string[] = [];
      mockedGet.mockImplementation(async (endpoint: unknown) => {
        if (endpoint === '/folders/sync') {
          callOrder.push('folders');
          return { data: { folders: [], nextCursor: null } };
        }
        if (endpoint === '/files/sync') {
          callOrder.push('files');
          return { data: { files: [], nextCursor: null } };
        }
        return { data: [] };
      });

      await sut.startRemoteSync();

      expect(callOrder).toStrictEqual(['folders', 'files']);
      expect(getRemoteSyncStatus()).toBe('SYNCED');
    });

    it('should omit status for folders during incremental sync with checkpoint', async () => {
      inMemorySyncedFoldersCollection.getLastUpdated = () =>
        Promise.resolve({
          success: true,
          result: { updatedAt: new Date('2026-01-01T12:00:00Z').toISOString() } as DriveFolder,
        });

      const folderQueries: Array<{ status?: string } | undefined> = [];
      mockedGet.mockImplementation(async (endpoint: unknown, config: unknown) => {
        if (endpoint === '/folders/sync') {
          folderQueries.push((config as { query?: { status?: string } } | undefined)?.query);
          return { data: { folders: [], nextCursor: null } };
        }
        return { data: { files: [], nextCursor: null } };
      });

      await sut.startRemoteSync();

      expect(folderQueries).toHaveLength(1);
      expect(folderQueries[0]?.status).toBeUndefined();
      expect(getRemoteSyncStatus()).toBe('SYNCED');
    });
  });
});
