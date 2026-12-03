import * as findBackupPathnameFromUuidModule from './find-backup-pathname-from-uuid';
import * as fetchFolderStatsModule from '../../../infra/drive-server/services/folder/services/fetch-folder-stats';
import * as deleteBackupModule from './delete-backup';
import configStoreModule from '../../../apps/main/config';
import { createAbsolutePath } from '../../../context/local/localFile/infrastructure/AbsolutePath';
import { DriveServerError } from '../../../infra/drive-server/drive-server.error';
import { call, partialSpyOn } from '../../../../tests/vitest/utils.helper';
import { loggerMock } from '../../../../tests/vitest/mocks.helper';
import { disableBackup } from './disable-backup';

describe('disable-backup', () => {
  const findBackupPathnameFromUuidMock = partialSpyOn(findBackupPathnameFromUuidModule, 'findBackupPathnameFromUuid');
  const fetchFolderStatsMock = partialSpyOn(fetchFolderStatsModule, 'fetchFolderStats');
  const deleteBackupMock = partialSpyOn(deleteBackupModule, 'deleteBackup');
  const configStoreGetMock = partialSpyOn(configStoreModule, 'get');
  const configStoreSetMock = partialSpyOn(configStoreModule, 'set');

  const backup = {
    folderUuid: 'folder-uuid',
    tmpPath: '/tmp',
    backupsBucket: 'bucket',
    pathname: createAbsolutePath('/home/dev/Documents'),
    name: 'Documents',
  };

  function stats(totalSize: number) {
    return { fileCount: 0, isFileCountExact: true, totalSize, isTotalSizeExact: true };
  }

  beforeEach(() => {
    configStoreGetMock.mockReturnValue({
      '/home/dev/Documents': { folderUuid: 'folder-uuid', enabled: true },
    });
    findBackupPathnameFromUuidMock.mockReturnValue('/home/dev/Documents');
  });

  it('should throw when backup pathname is not found', async () => {
    findBackupPathnameFromUuidMock.mockReturnValue(undefined);

    await expect(disableBackup({ backup })).rejects.toBeUndefined();

    expect(configStoreSetMock).not.toBeCalled();
    expect(fetchFolderStatsMock).not.toBeCalled();
  });

  it('should disable backup and delete it when the remote folder is empty', async () => {
    fetchFolderStatsMock.mockResolvedValue({ data: stats(0) });
    deleteBackupMock.mockResolvedValue({ data: true });

    await disableBackup({ backup });

    call(configStoreSetMock).toStrictEqual([
      'backupList',
      {
        '/home/dev/Documents': { folderUuid: 'folder-uuid', enabled: false },
      },
    ]);
    call(fetchFolderStatsMock).toBe('folder-uuid');
    call(deleteBackupMock).toStrictEqual({ backup, isCurrent: true });
  });

  it('should disable backup and keep it when the remote folder has content', async () => {
    fetchFolderStatsMock.mockResolvedValue({ data: stats(1024) });

    await disableBackup({ backup });

    expect(configStoreSetMock).toBeCalled();
    expect(deleteBackupMock).not.toBeCalled();
  });

  it('should keep the backup and log when fetching the folder stats fails', async () => {
    const error = new DriveServerError('BAD_REQUEST', 400);
    fetchFolderStatsMock.mockResolvedValue({ error });

    await disableBackup({ backup });

    expect(deleteBackupMock).not.toBeCalled();
    call(loggerMock.error).toMatchObject({
      tag: 'BACKUPS',
      msg: 'Error fetching backup folder stats, keeping the backup',
    });
  });
});
