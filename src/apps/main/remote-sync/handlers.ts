import { ipcMain } from 'electron';
import eventBus from '../event-bus';
import { getRemoteSyncStatus, resetRemoteSync } from '../../../backend/features/remote-sync';
import { resyncRemoteSync, startRemoteSync } from './service';

export function registerRemoteSyncHandlers() {
  ipcMain.handle('START_REMOTE_SYNC', async () => {
    await startRemoteSync();
    eventBus.emit('REMOTE_CHANGES_SYNCHED');
  });

  ipcMain.handle('get-remote-sync-status', () => getRemoteSyncStatus());

  eventBus.on('RECEIVED_REMOTE_CHANGES', async () => {
    // Wait before checking for updates, could be possible
    // that we received the notification, but if we check
    // for new data we don't receive it
    await resyncRemoteSync();
  });

  eventBus.on('APP_DATA_SOURCE_INITIALIZED', async () => {
    await startRemoteSync();
  });

  eventBus.on('USER_LOGGED_OUT', () => {
    resetRemoteSync();
  });
}

registerRemoteSyncHandlers();
