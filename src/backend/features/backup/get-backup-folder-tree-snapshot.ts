import { fetchBackupFolderTree } from './fetch-backup-folder-tree';
import { buildBackupFolderTreeSnapshot } from './build-backup-folder-tree-snapshot';
import { BackupFolderTreeSnapshot } from './types/BackupFolderTreeSnapshot';
import { Result } from '../../../context/shared/domain/Result';

type Props = {
  folderUuid: string;
};

export async function getBackupFolderTreeSnapshot({
  folderUuid,
}: Props): Promise<Result<BackupFolderTreeSnapshot, Error>> {
  const { data: tree, error } = await fetchBackupFolderTree({ rootFolderUuid: folderUuid });

  if (error) {
    return { error: new Error('Unsuccesful request to fetch folder tree', { cause: error }) };
  }

  return { data: buildBackupFolderTreeSnapshot({ tree }) };
}
