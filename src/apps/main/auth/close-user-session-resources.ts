import { logger } from '@internxt/drive-desktop-core/build/backend';
import { TokenScheduler } from '../token-scheduler/TokenScheduler';
import { resetTrayStatus } from '../tray/tray-setup';
import { getWidget } from '../windows/widget';
import { createAuthWindow } from '../windows/auth';
import { stopVirtualDriveOnce } from '../../../backend/features/virtual-drive/services/drive-folder/virtual-drive.service';
import { resetAppDataSourceOnLogout } from '../database/data-source';
import { uninstallFileManagerExtension } from '../../../backend/features/file-manager-extension/install';
import { setInitialSyncState } from '../remote-sync/InitialSyncReady';
import { remoteSyncManager, cancelPendingRemoteSync } from '../remote-sync/service';
import { AntivirusScanService } from '../antivirus/AntivirusScanService';
import { getAntivirusManager } from '../antivirus/antivirusManager';
import { tryCatch } from '../../../shared/try-catch';
import { clearMailBridgeIpc, stopMailBridge } from '../../../backend/features/mail-bridge';
import { clearVpnIpc, stopVpnService } from '../../../backend/features/vpn';

let closeUserSessionResourcesInFlight: Promise<void> | undefined;

async function executeCloseUserSessionResources() {
  logger.debug({ tag: 'AUTH', msg: '[LOGOUT] Closing user session resources' });
  const widget = getWidget();

  await tryCatch(
    () => {
      resetTrayStatus('IDLE');

      if (widget && !widget.isDestroyed()) {
        widget.hide();
      }
    },
    (error) =>
      logger.error({ tag: 'AUTH', msg: '[LOGOUT] Failed to run cleanup step', step: 'hide-widget-and-tray', error }),
  );
  await Promise.all([
    tryCatch(
      async () => {
        clearMailBridgeIpc();
        const result = await stopMailBridge();
        if (result.error) throw result.error;
      },
      (error) =>
        logger.error({ tag: 'AUTH', msg: '[LOGOUT] Failed to run cleanup step', step: 'stop-mail-bridge', error }),
    ),
    tryCatch(
      async () => {
        clearVpnIpc();
        await stopVpnService();
      },
      (error) => logger.error({ tag: 'AUTH', msg: '[LOGOUT] Failed to run cleanup step', step: 'stop-vpn', error }),
    ),
    tryCatch(TokenScheduler.cancelAll, (error) =>
      logger.error({
        tag: 'AUTH',
        msg: '[LOGOUT] Failed to run cleanup step',
        step: 'cancel-token-refresh-jobs',
        error,
      }),
    ),
    tryCatch(
      async () => {
        await AntivirusScanService.cancelScan();
        await getAntivirusManager().shutdown();
      },
      (error) =>
        logger.error({ tag: 'AUTH', msg: '[LOGOUT] Failed to run cleanup step', step: 'stop-antivirus', error }),
    ),
    tryCatch(
      () => {
        cancelPendingRemoteSync();
        setInitialSyncState('NOT_READY');
        remoteSyncManager.resetRemoteSync();
      },
      (error) =>
        logger.error({ tag: 'AUTH', msg: '[LOGOUT] Failed to run cleanup step', step: 'stop-remote-sync', error }),
    ),
  ]);

  await tryCatch(stopVirtualDriveOnce, (error) =>
    logger.error({ tag: 'AUTH', msg: '[LOGOUT] Failed to run cleanup step', step: 'stop-virtual-drive', error }),
  );

  await tryCatch(resetAppDataSourceOnLogout, (error) =>
    logger.error({ tag: 'AUTH', msg: '[LOGOUT] Failed to run cleanup step', step: 'reset-data-source', error }),
  );

  await tryCatch(createAuthWindow, (error) =>
    logger.error({ tag: 'AUTH', msg: '[LOGOUT] Failed to run cleanup step', step: 'open-auth-window', error }),
  );

  await Promise.all([
    tryCatch(
      () => {
        if (widget && !widget.isDestroyed()) {
          widget.destroy();
        }
      },
      (error) =>
        logger.error({ tag: 'AUTH', msg: '[LOGOUT] Failed to run cleanup step', step: 'destroy-widget', error }),
    ),
    tryCatch(uninstallFileManagerExtension, (error) =>
      logger.error({
        tag: 'AUTH',
        msg: '[LOGOUT] Failed to run cleanup step',
        step: 'uninstall-nautilus-extension',
        error,
      }),
    ),
  ]);

  logger.debug({ tag: 'AUTH', msg: '[LOGOUT] User session resources closed' });
}

export async function closeUserSessionResources() {
  if (closeUserSessionResourcesInFlight) {
    await closeUserSessionResourcesInFlight;
    return;
  }

  closeUserSessionResourcesInFlight = executeCloseUserSessionResources();

  try {
    await closeUserSessionResourcesInFlight;
  } finally {
    closeUserSessionResourcesInFlight = undefined;
  }
}
