import * as fetchFolderSubfoldersPageModule from '../../../../infra/drive-server/services/folder/services/fetch-folder-subfolders-page';
import { DriveServerError } from '../../../../infra/drive-server/drive-server.error';
import { calls, partialSpyOn } from '../../../../../tests/vitest/utils.helper';
import { fetchAllSubfolders } from './fetch-all-subfolders';

describe('fetch-all-subfolders', () => {
  const fetchFolderSubfoldersPageMock = partialSpyOn(fetchFolderSubfoldersPageModule, 'fetchFolderSubfoldersPage');

  it('should request every page of the folder and keep only uuid and name', async () => {
    fetchFolderSubfoldersPageMock
      .mockResolvedValueOnce({
        data: { folders: [{ uuid: 'a', plainName: 'A', status: 'EXISTS' }], nextCursor: 'next' },
      } as never)
      .mockResolvedValueOnce({ data: { folders: [{ uuid: 'b', plainName: 'B' }], nextCursor: null } } as never);

    const result = await fetchAllSubfolders('folder-uuid');

    expect(result.data).toStrictEqual([
      { uuid: 'a', plainName: 'A' },
      { uuid: 'b', plainName: 'B' },
    ]);
    calls(fetchFolderSubfoldersPageMock).toStrictEqual([
      { uuid: 'folder-uuid', cursor: undefined },
      { uuid: 'folder-uuid', cursor: 'next' },
    ]);
  });

  it('should return the error when a page request fails', async () => {
    const error = new DriveServerError('BAD_REQUEST', 400);
    fetchFolderSubfoldersPageMock.mockResolvedValue({ error });

    const result = await fetchAllSubfolders('folder-uuid');

    expect(result.error).toBe(error);
  });
});
