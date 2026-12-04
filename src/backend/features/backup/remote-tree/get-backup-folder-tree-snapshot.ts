import { Result } from '@internxt/drive-desktop-core/build/common/result';
import { fetchBackupFolderTree } from './fetch-backup-folder-tree';
import { buildBackupFolderTreeSnapshot } from './build-backup-folder-tree-snapshot';
import { BackupFolderTreeSnapshot } from './types';

type Props = {
  folderUuid: string;
};

export async function getBackupFolderTreeSnapshot({
  folderUuid,
}: Props): Promise<Result<BackupFolderTreeSnapshot, Error>> {
  const { data: tree, error } = await fetchBackupFolderTree({ rootFolderUuid: folderUuid });

  if (error) {
    return Result.err(new Error('Unsuccesful request to fetch folder tree', { cause: error }));
  }

  return Result.ok(buildBackupFolderTreeSnapshot({ tree }));
}
