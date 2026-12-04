import * as fetchBackupFolderTreeModule from './fetch-backup-folder-tree';
import { call, partialSpyOn } from '../../../../../tests/vitest/utils.helper';
import { getBackupFolderTreeSnapshot } from './get-backup-folder-tree-snapshot';

describe('get-backup-folder-tree-snapshot', () => {
  const fetchBackupFolderTreeMock = partialSpyOn(fetchBackupFolderTreeModule, 'fetchBackupFolderTree');

  it('should return an error that keeps the cause when fetching the folder tree fails', async () => {
    const cause = new Error('fetch failed');
    fetchBackupFolderTreeMock.mockResolvedValue({ error: cause });

    const result = await getBackupFolderTreeSnapshot({ folderUuid: 'folder-uuid' });

    expect(result.error?.message).toBe('Unsuccesful request to fetch folder tree');
    expect(result.error?.cause).toBe(cause);
  });

  it('should build the snapshot from the fetched folder tree', async () => {
    const tree = {
      uuid: 'folder-uuid',
      plainName: '',
      files: [{ uuid: 'file-uuid', plainName: 'notes', type: 'txt', size: '7', bucket: 'bucket', fileId: 'id' }],
      children: [],
    };
    fetchBackupFolderTreeMock.mockResolvedValue({ data: tree });

    const result = await getBackupFolderTreeSnapshot({ folderUuid: 'folder-uuid' });

    call(fetchBackupFolderTreeMock).toStrictEqual({ rootFolderUuid: 'folder-uuid' });
    expect(result.data).toStrictEqual({
      tree,
      folderDecryptedNames: { 'folder-uuid': '' },
      fileDecryptedNames: { 'file-uuid': 'notes' },
      size: 7,
    });
  });
});
