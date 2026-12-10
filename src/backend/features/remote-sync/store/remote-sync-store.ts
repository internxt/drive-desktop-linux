import { logger } from '@internxt/drive-desktop-core/build/backend';
import eventBus from '../../../../apps/main/event-bus';
import type { RemoteSyncStatus } from '../types';

let status: RemoteSyncStatus = 'IDLE';
let session = 0;

export function getRemoteSyncStatus() {
  return status;
}

export function setRemoteSyncStatus({ status: next }: { status: RemoteSyncStatus }) {
  if (next === status) return;

  logger.debug({ tag: 'SYNC-ENGINE', msg: `Remote sync ${status} -> ${next}` });
  status = next;
  eventBus.emit('REMOTE_SYNC_STATUS_CHANGED', status);
}

export function getRemoteSyncSession() {
  return session;
}

export function resetRemoteSync() {
  session += 1;
  setRemoteSyncStatus({ status: 'IDLE' });
}
