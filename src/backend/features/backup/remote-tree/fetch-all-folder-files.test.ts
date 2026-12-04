import * as fetchFolderFilesPageModule from '../../../../infra/drive-server/services/folder/services/fetch-folder-files-page';
import { DriveServerError } from '../../../../infra/drive-server/drive-server.error';
import { calls, partialSpyOn } from '../../../../../tests/vitest/utils.helper';
import { fetchAllFolderFiles } from './fetch-all-folder-files';

describe('fetch-all-folder-files', () => {
  const fetchFolderFilesPageMock = partialSpyOn(fetchFolderFilesPageModule, 'fetchFolderFilesPage');

  const file = { uuid: 'a', plainName: 'name-a', type: 'txt', size: '1', bucket: 'bucket', fileId: 'id-a' };

  it('should request every page of the folder and keep only the fields the download needs', async () => {
    fetchFolderFilesPageMock
      .mockResolvedValueOnce({
        data: { files: [{ ...file, folderId: 1, status: 'EXISTS' }], nextCursor: 'next' },
      } as never)
      .mockResolvedValueOnce({ data: { files: [], nextCursor: null } } as never);

    const result = await fetchAllFolderFiles('folder-uuid');

    expect(result.data).toStrictEqual([file]);
    calls(fetchFolderFilesPageMock).toStrictEqual([
      { uuid: 'folder-uuid', cursor: undefined },
      { uuid: 'folder-uuid', cursor: 'next' },
    ]);
  });

  it('should return the error when a page request fails', async () => {
    const error = new DriveServerError('BAD_REQUEST', 400);
    fetchFolderFilesPageMock.mockResolvedValue({ error });

    const result = await fetchAllFolderFiles('folder-uuid');

    expect(result.error).toBe(error);
  });
});
