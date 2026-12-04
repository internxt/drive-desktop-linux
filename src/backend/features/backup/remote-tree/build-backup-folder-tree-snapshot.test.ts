import { buildBackupFolderTreeSnapshot } from './build-backup-folder-tree-snapshot';

describe('build-backup-folder-tree-snapshot', () => {
  it('should accumulate all file sizes and names across tree', () => {
    const tree = {
      uuid: 'folder-root-uuid',
      plainName: 'root',
      files: [{ uuid: 'file-f1-uuid', plainName: 'f1', type: 'txt', size: '2', bucket: 'bucket', fileId: 'id-1' }],
      children: [
        {
          uuid: 'folder-child-uuid',
          plainName: 'child',
          files: [{ uuid: 'file-f2-uuid', plainName: 'f2', type: 'txt', size: '3', bucket: 'bucket', fileId: 'id-2' }],
          children: [],
        },
      ],
    };

    const result = buildBackupFolderTreeSnapshot({ tree });

    expect(result.size).toBe(5);
    expect(result.folderDecryptedNames).toStrictEqual({
      'folder-root-uuid': 'root',
      'folder-child-uuid': 'child',
    });
    expect(result.fileDecryptedNames).toStrictEqual({
      'file-f1-uuid': 'f1',
      'file-f2-uuid': 'f2',
    });
  });
});
