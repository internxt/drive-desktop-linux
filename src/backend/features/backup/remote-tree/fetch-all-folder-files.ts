import { fetchFolderFilesPage } from '../../../../infra/drive-server/services/folder/services/fetch-folder-files-page';
import { fetchAllPages } from './fetch-all-pages';
import { BackupFolderTreeFile } from './types';

function toBackupFolderTreeFile({ uuid, plainName, type, size, bucket, fileId }: BackupFolderTreeFile) {
  return { uuid, plainName, type, size, bucket, fileId };
}

export function fetchAllFolderFiles(uuid: string) {
  return fetchAllPages({
    fetchPage: (cursor) => fetchFolderFilesPage({ uuid, cursor }),
    getItems: (page) => page.files.map(toBackupFolderTreeFile),
  });
}
