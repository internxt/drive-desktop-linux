import { call, partialSpyOn } from 'tests/vitest/utils.helper';
import { driveServerClient } from '../../../client/drive-server.client.instance';
import { DriveServerError } from '../../../drive-server.error';

import { fetchFolderFilesPage } from './fetch-folder-files-page';

describe('fetch-folder-files-page', () => {
  const driveServerGetMock = partialSpyOn(driveServerClient, 'GET');

  it('should call GET /folders/v2/content/{uuid}/files with the cursor and page size', async () => {
    driveServerGetMock.mockResolvedValue({ data: { files: [], nextCursor: null } } as object);

    await fetchFolderFilesPage({ uuid: 'folder-uuid', cursor: 'cursor-1' });

    call(driveServerGetMock).toStrictEqual([
      '/folders/v2/content/{uuid}/files',
      {
        path: { uuid: 'folder-uuid' },
        query: { limit: 1000, order: 'ASC', cursor: 'cursor-1' },
      },
    ]);
  });

  it('should return the page when the request is successful', async () => {
    const page = { files: [{ uuid: 'item-uuid' }], nextCursor: 'cursor-2' };
    driveServerGetMock.mockResolvedValue({ data: page } as object);

    const result = await fetchFolderFilesPage({ uuid: 'folder-uuid' });

    expect(result.data).toStrictEqual(page);
  });

  it('should return the error when the request fails', async () => {
    const error = new DriveServerError('BAD_REQUEST', 400);
    driveServerGetMock.mockResolvedValue({ data: undefined, error } as object);

    const result = await fetchFolderFilesPage({ uuid: 'folder-uuid' });

    expect(result.error).toBe(error);
  });
});
