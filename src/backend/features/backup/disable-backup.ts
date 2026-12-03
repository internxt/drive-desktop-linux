import { logger } from '@internxt/drive-desktop-core/build/backend';
import configStore from '../../../apps/main/config';
import { BackupInfo } from '../../../apps/backups/BackupInfo';
import { findBackupPathnameFromUuid } from './find-backup-pathname-from-uuid';
import { fetchFolderStats } from '../../../infra/drive-server/services/folder/services/fetch-folder-stats';
import { deleteBackup } from './delete-backup';

type Props = {
  backup: BackupInfo;
};

export async function disableBackup({ backup }: Props): Promise<void> {
  const backupsList = configStore.get('backupList');
  const pathname = findBackupPathnameFromUuid({ folderUuid: backup.folderUuid });

  if (!pathname) {
    throw logger.error({ tag: 'BACKUPS', msg: 'Error finding backup pathname to disable backup' });
  }

  backupsList[pathname].enabled = false;
  configStore.set('backupList', backupsList);

  const { error, data } = await fetchFolderStats(backup.folderUuid);
  if (error) {
    logger.error({ tag: 'BACKUPS', msg: 'Error fetching backup folder stats, keeping the backup', error });
    return;
  }

  if (data.totalSize === 0) {
    const { error } = await deleteBackup({ backup, isCurrent: true });
    if (error) {
      throw logger.error({ tag: 'BACKUPS', msg: 'Error deleting backup after disabling it', error });
    }
  }
}
