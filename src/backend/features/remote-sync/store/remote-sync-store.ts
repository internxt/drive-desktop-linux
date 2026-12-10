import { logger } from '@internxt/drive-desktop-core/build/backend';
import eventBus from '../../../../apps/main/event-bus';
import type { RemoteSyncStatus } from '../types';

let status: RemoteSyncStatus = 'IDLE';
let initialSyncReady = false;

export function getRemoteSyncStatus() {
  return status;
}

export function setRemoteSyncStatus({ status: next }: { status: RemoteSyncStatus }) {
  if (next === status) return;

  logger.debug({ tag: 'SYNC-ENGINE', msg: `Remote sync ${status} -> ${next}` });
  status = next;
  eventBus.emit('REMOTE_SYNC_STATUS_CHANGED', status);
}

export function isInitialSyncReady() {
  return initialSyncReady;
}

export function markInitialSyncReady() {
  initialSyncReady = true;
}

export function resetRemoteSync() {
  initialSyncReady = false;
  setRemoteSyncStatus({ status: 'IDLE' });
}
