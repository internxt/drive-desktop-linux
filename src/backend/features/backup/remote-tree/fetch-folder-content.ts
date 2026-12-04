import { Result } from '@internxt/drive-desktop-core/build/common/result';
import { fetchAllFolderFiles } from './fetch-all-folder-files';
import { fetchAllSubfolders } from './fetch-all-subfolders';
import { BackupFolderTreeFile, BackupSubfolder } from './types';

type FolderContent = {
  files: BackupFolderTreeFile[];
  subfolders: BackupSubfolder[];
};

export async function fetchFolderContent(uuid: string): Promise<Result<FolderContent, Error>> {
  const [files, subfolders] = await Promise.all([fetchAllFolderFiles(uuid), fetchAllSubfolders(uuid)]);
  if (files.error) return Result.err(files.error);
  if (subfolders.error) return Result.err(subfolders.error);

  return Result.ok({ files: files.data, subfolders: subfolders.data });
}
