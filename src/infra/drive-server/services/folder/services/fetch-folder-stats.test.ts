import { call, partialSpyOn } from 'tests/vitest/utils.helper';
import { driveServerClient } from '../../../client/drive-server.client.instance';
import { DriveServerError } from '../../../drive-server.error';

import { fetchFolderStats } from './fetch-folder-stats';

describe('fetch-folder-stats', () => {
  const driveServerGetMock = partialSpyOn(driveServerClient, 'GET');

  const stats = { fileCount: 2, isFileCountExact: true, totalSize: 1024, isTotalSizeExact: true };

  it('should call GET /folders/{uuid}/stats with correct params', async () => {
    driveServerGetMock.mockResolvedValue({ data: stats } as object);

    await fetchFolderStats('folder-uuid');

    call(driveServerGetMock).toMatchObject([
      '/folders/{uuid}/stats',
      {
        path: { uuid: 'folder-uuid' },
      },
    ]);
  });

  it('should return the folder stats when the request is successful', async () => {
    driveServerGetMock.mockResolvedValue({ data: stats } as object);

    const result = await fetchFolderStats('folder-uuid');

    expect(result.data).toStrictEqual(stats);
    expect(result.error).toBe(undefined);
  });

  it('should return the error when the request fails', async () => {
    const error = new DriveServerError('BAD_REQUEST', 400);
    driveServerGetMock.mockResolvedValue({ data: undefined, error } as object);

    const result = await fetchFolderStats('folder-uuid');

    expect(result.error).toBe(error);
  });
});
