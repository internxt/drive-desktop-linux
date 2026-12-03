import * as findBackupPathnameFromUuidModule from './find-backup-pathname-from-uuid';
import * as deleteBackupModule from './delete-backup';
import configStoreModule from '../../../apps/main/config';
import { createAbsolutePath } from '../../../context/local/localFile/infrastructure/AbsolutePath';
import { call, partialSpyOn } from '../../../../tests/vitest/utils.helper';
import { disableBackup } from './disable-backup';

describe('disable-backup', () => {
  const findBackupPathnameFromUuidMock = partialSpyOn(findBackupPathnameFromUuidModule, 'findBackupPathnameFromUuid');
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

  it('should throw when backup pathname is not found', async () => {
    configStoreGetMock.mockReturnValue({});
    findBackupPathnameFromUuidMock.mockReturnValue(undefined);

    await expect(disableBackup({ backup })).rejects.toBeUndefined();

    expect(configStoreSetMock).not.toBeCalled();
  });

  it('should only mark the backup as disabled without deleting the remote folder', async () => {
    configStoreGetMock.mockReturnValue({
      '/home/dev/Documents': { folderUuid: 'folder-uuid', enabled: true },
    });
    findBackupPathnameFromUuidMock.mockReturnValue('/home/dev/Documents');

    await disableBackup({ backup });

    call(configStoreSetMock).toStrictEqual([
      'backupList',
      {
        '/home/dev/Documents': { folderUuid: 'folder-uuid', enabled: false },
      },
    ]);
    expect(deleteBackupMock).not.toBeCalled();
  });
});
