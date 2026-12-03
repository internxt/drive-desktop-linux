import * as fetchFolderFilesPageModule from '../../../infra/drive-server/services/folder/services/fetch-folder-files-page';
import * as fetchFolderSubfoldersPageModule from '../../../infra/drive-server/services/folder/services/fetch-folder-subfolders-page';
import { DriveServerError } from '../../../infra/drive-server/drive-server.error';
import { partialSpyOn } from '../../../../tests/vitest/utils.helper';
import { fetchBackupFolderTree } from './fetch-backup-folder-tree';

describe('fetch-backup-folder-tree', () => {
  const fetchFolderFilesPageMock = partialSpyOn(fetchFolderFilesPageModule, 'fetchFolderFilesPage');
  const fetchFolderSubfoldersPageMock = partialSpyOn(fetchFolderSubfoldersPageModule, 'fetchFolderSubfoldersPage');

  function file(uuid: string) {
    return { uuid, plainName: `name-${uuid}`, type: 'txt', size: '1', bucket: 'bucket', fileId: `id-${uuid}` };
  }

  it('should build the tree across levels and follow the cursor of every page', async () => {
    fetchFolderFilesPageMock.mockImplementation(({ uuid, cursor }) => {
      if (uuid === 'root' && !cursor)
        return Promise.resolve({ data: { files: [file('a')], nextCursor: 'next' } } as never);
      if (uuid === 'root') return Promise.resolve({ data: { files: [file('b')], nextCursor: null } } as never);
      return Promise.resolve({ data: { files: [file(`in-${uuid}`)], nextCursor: null } } as never);
    });
    fetchFolderSubfoldersPageMock.mockImplementation(({ uuid }) => {
      const folders = uuid === 'root' ? [{ uuid: 'child', plainName: 'Child' }] : [];
      return Promise.resolve({ data: { folders, nextCursor: null } } as never);
    });

    const result = await fetchBackupFolderTree({ rootFolderUuid: 'root' });

    expect(result.data).toStrictEqual({
      uuid: 'root',
      plainName: '',
      files: [file('a'), file('b')],
      children: [{ uuid: 'child', plainName: 'Child', files: [file('in-child')], children: [] }],
    });
    expect(fetchFolderFilesPageMock).toHaveBeenCalledWith({ uuid: 'root', cursor: 'next' });
  });

  it('should return the error when any page request fails', async () => {
    const error = new DriveServerError('BAD_REQUEST', 400);
    fetchFolderFilesPageMock.mockResolvedValue({ data: { files: [], nextCursor: null } } as never);
    fetchFolderSubfoldersPageMock.mockResolvedValue({ error });

    const result = await fetchBackupFolderTree({ rootFolderUuid: 'root' });

    expect(result.error).toBe(error);
  });
});
