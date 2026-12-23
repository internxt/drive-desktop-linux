import { call, calls, mockProps, partialSpyOn } from 'tests/vitest/utils.helper';
import * as syncRemoteFilesModule from '../sync-remote-files';
import * as syncRemoteFoldersModule from '../sync-remote-folders';
import { getRemoteSyncStatus, resetRemoteSync } from './remote-sync-store';
import { syncRemoteChanges } from './remote-sync-manager';

describe('remote-sync-manager', () => {
  const syncRemoteFilesMock = partialSpyOn(syncRemoteFilesModule, 'syncRemoteFiles');
  const syncRemoteFoldersMock = partialSpyOn(syncRemoteFoldersModule, 'syncRemoteFolders');

  let props: Parameters<typeof syncRemoteChanges>[0];

  beforeEach(() => {
    resetRemoteSync();
    syncRemoteFilesMock.mockResolvedValue({ data: { totalSynced: 1 } });
    syncRemoteFoldersMock.mockResolvedValue({ data: { totalSynced: 1 } });

    props = mockProps<typeof syncRemoteChanges>({
      db: {
        files: { connect: vi.fn(), getLastUpdated: vi.fn().mockResolvedValue({ success: true, result: null }) },
        folders: { connect: vi.fn(), getLastUpdated: vi.fn().mockResolvedValue({ success: true, result: null }) },
      },
      limit: 10,
    });
  });

  it('should sync folders before files and set the status to synced', async () => {
    // Given
    const order: string[] = [];
    syncRemoteFoldersMock.mockImplementation(async () => {
      order.push('folders');
      return { data: { totalSynced: 0 } };
    });
    syncRemoteFilesMock.mockImplementation(async () => {
      order.push('files');
      return { data: { totalSynced: 0 } };
    });
    // When
    await syncRemoteChanges(props);
    // Then
    expect(order).toStrictEqual(['folders', 'files']);
    expect(getRemoteSyncStatus()).toBe('SYNCED');
  });

  it('should start from the checkpoint of each collection', async () => {
    // Given
    vi.mocked(props.db.folders.getLastUpdated).mockResolvedValue({
      success: true,
      result: { updatedAt: '2026-01-01T12:00:00.000Z' } as never,
    });
    // When
    await syncRemoteChanges(props);
    // Then
    call(syncRemoteFoldersMock).toMatchObject({ folderCheckPoint: new Date('2026-01-01T06:00:00.000Z'), limit: 10 });
    call(syncRemoteFilesMock).toMatchObject({ fileCheckPoint: undefined, limit: 10 });
  });

  it('should still sync files and set the status to failed when the folder sync fails', async () => {
    // Given
    syncRemoteFoldersMock.mockResolvedValue({ error: new Error('folders failed') });
    // When
    await syncRemoteChanges(props);
    // Then
    calls(syncRemoteFilesMock).toHaveLength(1);
    expect(getRemoteSyncStatus()).toBe('SYNC_FAILED');
  });

  it('should set the status to failed when the database cannot connect', async () => {
    // Given
    vi.mocked(props.db.files.connect).mockRejectedValue(new Error('connection failed'));
    // When
    await syncRemoteChanges(props);
    // Then
    calls(syncRemoteFoldersMock).toHaveLength(0);
    expect(getRemoteSyncStatus()).toBe('SYNC_FAILED');
  });

  it('should wait for the running sync instead of starting another one', async () => {
    // When
    const first = syncRemoteChanges(props);
    const second = syncRemoteChanges(props);
    await Promise.all([first, second]);
    // Then
    expect(second).toBe(first);
    calls(syncRemoteFoldersMock).toHaveLength(1);
    calls(syncRemoteFilesMock).toHaveLength(1);
  });

  describe('when the user logs out during a sync', () => {
    let pendingFolderSyncs: Array<() => void>;
    const releaseFolders = () => pendingFolderSyncs.forEach((release) => release());

    beforeEach(() => {
      pendingFolderSyncs = [];
      syncRemoteFoldersMock.mockImplementation(
        () =>
          new Promise((resolve) => {
            pendingFolderSyncs.push(() => resolve({ data: { totalSynced: 0 } }));
          }),
      );
    });

    it('should not overwrite the reset status or sync the files', async () => {
      // Given
      const sync = syncRemoteChanges(props);
      await vi.waitFor(() => calls(syncRemoteFoldersMock).toHaveLength(1));
      // When
      resetRemoteSync();
      releaseFolders();
      await sync;
      // Then
      expect(getRemoteSyncStatus()).toBe('IDLE');
      calls(syncRemoteFilesMock).toHaveLength(0);
    });

    it('should start a new sync instead of waiting for the previous session one', async () => {
      // Given
      const previousSync = syncRemoteChanges(props);
      await vi.waitFor(() => calls(syncRemoteFoldersMock).toHaveLength(1));
      resetRemoteSync();
      // When
      const nextSync = syncRemoteChanges(props);
      await vi.waitFor(() => calls(syncRemoteFoldersMock).toHaveLength(2));
      releaseFolders();
      await Promise.all([previousSync, nextSync]);
      // Then
      calls(syncRemoteFilesMock).toHaveLength(1);
      expect(getRemoteSyncStatus()).toBe('SYNCED');
    });
  });
});
