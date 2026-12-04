import * as fetchFolderContentModule from './fetch-folder-content';
import { partialSpyOn } from '../../../../../tests/vitest/utils.helper';
import { fetchBackupFolderTree } from './fetch-backup-folder-tree';

describe('fetch-backup-folder-tree', () => {
  const fetchFolderContentMock = partialSpyOn(fetchFolderContentModule, 'fetchFolderContent');

  const file = { uuid: 'f', plainName: 'f', type: 'txt', size: '1', bucket: 'bucket', fileId: 'id-f' };

  function subfolders(...uuids: string[]) {
    return uuids.map((uuid) => ({ uuid, plainName: uuid.toUpperCase() }));
  }

  it('should build the whole tree from the content of every folder', async () => {
    const subfoldersByUuid: Record<string, string[]> = { root: ['a', 'b'], a: ['a1'] };
    fetchFolderContentMock.mockImplementation((uuid) =>
      Promise.resolve({
        data: { files: uuid === 'a1' ? [file] : [], subfolders: subfolders(...(subfoldersByUuid[uuid] ?? [])) },
      }),
    );

    const result = await fetchBackupFolderTree({ rootFolderUuid: 'root' });

    expect(result.data).toStrictEqual({
      uuid: 'root',
      plainName: '',
      files: [],
      children: [
        {
          uuid: 'a',
          plainName: 'A',
          files: [],
          children: [{ uuid: 'a1', plainName: 'A1', files: [file], children: [] }],
        },
        { uuid: 'b', plainName: 'B', files: [], children: [] },
      ],
    });
  });

  it('should fetch the content of at most ten folders at the same time', async () => {
    const children = subfolders(...Array.from({ length: 25 }, (_, i) => `child-${i}`));
    let releaseChildren = () => {};
    const childrenGate = new Promise<void>((resolve) => (releaseChildren = resolve));
    let running = 0;
    let maxRunning = 0;
    fetchFolderContentMock.mockImplementation(async (uuid) => {
      if (uuid === 'root') return { data: { files: [], subfolders: children } };

      running++;
      maxRunning = Math.max(maxRunning, running);
      if (running === 10) setTimeout(releaseChildren, 50);
      await childrenGate;
      running--;
      return { data: { files: [], subfolders: [] } };
    });

    await fetchBackupFolderTree({ rootFolderUuid: 'root' });

    expect(maxRunning).toBe(10);
    expect(fetchFolderContentMock).toHaveBeenCalledTimes(26);
  });

  it('should return the error when the content of a folder fails', async () => {
    const error = new Error('content failed');
    fetchFolderContentMock.mockImplementation((uuid) =>
      Promise.resolve(uuid === 'root' ? { data: { files: [], subfolders: subfolders('a') } } : { error }),
    );

    const result = await fetchBackupFolderTree({ rootFolderUuid: 'root' });

    expect(result.error).toBe(error);
  });
});
