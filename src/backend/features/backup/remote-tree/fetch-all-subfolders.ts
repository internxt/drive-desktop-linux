import { fetchFolderSubfoldersPage } from '../../../../infra/drive-server/services/folder/services/fetch-folder-subfolders-page';
import { fetchAllPages } from './fetch-all-pages';
import { BackupSubfolder } from './types';

export function fetchAllSubfolders(uuid: string) {
  return fetchAllPages({
    fetchPage: (cursor) => fetchFolderSubfoldersPage({ uuid, cursor }),
    getItems: (page) => page.folders.map(({ uuid, plainName }): BackupSubfolder => ({ uuid, plainName })),
  });
}
