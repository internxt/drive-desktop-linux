import { call, partialSpyOn } from 'tests/vitest/utils.helper';
import { driveServerClient } from '../../../client/drive-server.client.instance';
import { DriveServerError } from '../../../drive-server.error';

import { fetchFolderSubfoldersPage } from './fetch-folder-subfolders-page';

describe('fetch-folder-subfolders-page', () => {
  const driveServerGetMock = partialSpyOn(driveServerClient, 'GET');

  it('should call GET /folders/v2/content/{uuid}/folders with the cursor and page size', async () => {
    driveServerGetMock.mockResolvedValue({ data: { folders: [], nextCursor: null } } as object);

    await fetchFolderSubfoldersPage({ uuid: 'folder-uuid', cursor: 'cursor-1' });

    call(driveServerGetMock).toStrictEqual([
      '/folders/v2/content/{uuid}/folders',
      {
        path: { uuid: 'folder-uuid' },
        query: { limit: 1000, order: 'ASC', cursor: 'cursor-1' },
      },
    ]);
  });

  it('should return the page when the request is successful', async () => {
    const page = { folders: [{ uuid: 'item-uuid' }], nextCursor: 'cursor-2' };
    driveServerGetMock.mockResolvedValue({ data: page } as object);

    const result = await fetchFolderSubfoldersPage({ uuid: 'folder-uuid' });

    expect(result.data).toStrictEqual(page);
  });

  it('should return the error when the request fails', async () => {
    const error = new DriveServerError('BAD_REQUEST', 400);
    driveServerGetMock.mockResolvedValue({ data: undefined, error } as object);

    const result = await fetchFolderSubfoldersPage({ uuid: 'folder-uuid' });

    expect(result.error).toBe(error);
  });
});
