import * as fetchAllFolderFilesModule from './fetch-all-folder-files';
import * as fetchAllSubfoldersModule from './fetch-all-subfolders';
import { call, partialSpyOn } from '../../../../../tests/vitest/utils.helper';
import { fetchFolderContent } from './fetch-folder-content';

describe('fetch-folder-content', () => {
  const fetchAllFolderFilesMock = partialSpyOn(fetchAllFolderFilesModule, 'fetchAllFolderFiles');
  const fetchAllSubfoldersMock = partialSpyOn(fetchAllSubfoldersModule, 'fetchAllSubfolders');

  const file = { uuid: 'f', plainName: 'f', type: 'txt', size: '1', bucket: 'bucket', fileId: 'id-f' };
  const subfolder = { uuid: 'child', plainName: 'Child' };

  it('should return the files and subfolders of the folder', async () => {
    fetchAllFolderFilesMock.mockResolvedValue({ data: [file] });
    fetchAllSubfoldersMock.mockResolvedValue({ data: [subfolder] });

    const result = await fetchFolderContent('folder-uuid');

    expect(result.data).toStrictEqual({ files: [file], subfolders: [subfolder] });
    call(fetchAllFolderFilesMock).toBe('folder-uuid');
    call(fetchAllSubfoldersMock).toBe('folder-uuid');
  });

  it('should return the error when fetching files fails', async () => {
    const error = new Error('files failed');
    fetchAllFolderFilesMock.mockResolvedValue({ error });
    fetchAllSubfoldersMock.mockResolvedValue({ data: [subfolder] });

    const result = await fetchFolderContent('folder-uuid');

    expect(result.error).toBe(error);
  });

  it('should return the error when fetching subfolders fails', async () => {
    const error = new Error('subfolders failed');
    fetchAllFolderFilesMock.mockResolvedValue({ data: [file] });
    fetchAllSubfoldersMock.mockResolvedValue({ error });

    const result = await fetchFolderContent('folder-uuid');

    expect(result.error).toBe(error);
  });
});
