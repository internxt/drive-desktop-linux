import { logger } from '@internxt/drive-desktop-core/build/backend';
import configStore from '../../../apps/main/config';
import { BackupInfo } from '../../../apps/backups/BackupInfo';
import { findBackupPathnameFromUuid } from './find-backup-pathname-from-uuid';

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
}
