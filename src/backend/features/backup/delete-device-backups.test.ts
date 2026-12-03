import { DriveItemStatus } from '@internxt/drive-desktop-core/build/backend';
import * as addFolderToTrashModule from '../../../infra/drive-server/services/folder/services/add-folder-to-trash';
import * as fetchFolderModule from '../../../infra/drive-server/services/folder/services/fetch-folder';
import * as deleteBackupModule from './delete-backup';
import * as DeviceModuleModule from '../device/device.module';
import { createAbsolutePath } from '../../../context/local/localFile/infrastructure/AbsolutePath';
import { DriveServerError } from '../../../infra/drive-server/drive-server.error';
import { call, calls, partialSpyOn } from '../../../../tests/vitest/utils.helper';
import { loggerMock } from '../../../../tests/vitest/mocks.helper';
import { deleteDeviceBackups } from './delete-device-backups';

describe('delete-device-backups', () => {
  const getBackupsFromDeviceMock = partialSpyOn(DeviceModuleModule.DeviceModule, 'getBackupsFromDevice');
  const deleteBackupMock = partialSpyOn(deleteBackupModule, 'deleteBackup');
  const fetchFolderMock = partialSpyOn(fetchFolderModule, 'fetchFolder');
  const addFolderToTrashMock = partialSpyOn(addFolderToTrashModule, 'addFolderToTrash');

  const device = {
    uuid: 'device-uuid',
    name: 'Desktop',
    bucket: 'bucket',
    status: DriveItemStatus.EXISTS,
    hasBackups: true,
  };

  it('should delete each backup and trash the other folders under the device', async () => {
    const backups = [
      {
        folderUuid: 'folder-uuid-1',
        tmpPath: '/tmp',
        backupsBucket: 'bucket',
        pathname: createAbsolutePath('/home/dev/Documents'),
        name: 'Documents',
      },
    ];

    getBackupsFromDeviceMock.mockResolvedValue(backups);
    deleteBackupMock.mockResolvedValue({ data: true });
    fetchFolderMock.mockResolvedValue({
      data: {
        children: [
          { id: 10, uuid: 'folder-uuid-1' },
          { id: 20, uuid: 'folder-uuid-2' },
        ],
      },
    } as never);
    addFolderToTrashMock.mockResolvedValue({ data: undefined as never });

    await deleteDeviceBackups({ device, isCurrent: true });

    calls(deleteBackupMock).toStrictEqual([{ backup: backups[0], isCurrent: true }]);
    call(fetchFolderMock).toBe('device-uuid');
    calls(addFolderToTrashMock).toStrictEqual(['folder-uuid-2']);
  });

  it('should not trash any folder when all device folder children belong to backups', async () => {
    const backups = [
      {
        folderUuid: 'folder-uuid-1',
        tmpPath: '/tmp',
        backupsBucket: 'bucket',
        pathname: createAbsolutePath('/home/dev/Documents'),
        name: 'Documents',
      },
    ];

    getBackupsFromDeviceMock.mockResolvedValue(backups);
    deleteBackupMock.mockResolvedValue({ data: true });
    fetchFolderMock.mockResolvedValue({
      data: { children: [{ id: 10, uuid: 'folder-uuid-1' }] },
    } as never);

    await deleteDeviceBackups({ device, isCurrent: false });

    expect(addFolderToTrashMock).not.toBeCalled();
  });

  it('should log and skip trashing other folders when fetching the device folder fails', async () => {
    const error = new DriveServerError('NOT_FOUND', 404);
    getBackupsFromDeviceMock.mockResolvedValue([]);
    fetchFolderMock.mockResolvedValue({ error });

    await deleteDeviceBackups({ device, isCurrent: true });

    expect(addFolderToTrashMock).not.toBeCalled();
    call(loggerMock.error).toMatchObject({
      tag: 'BACKUPS',
      msg: 'Error fetching device folder content',
    });
  });
});
