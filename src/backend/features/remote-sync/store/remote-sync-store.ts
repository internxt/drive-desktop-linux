import { logger } from '@internxt/drive-desktop-core/build/backend';
import type { RemoteSyncStatus } from '../../../../apps/main/remote-sync/helpers';

type RemoteSyncState = {
  readonly status: RemoteSyncStatus;
  readonly initialSyncReady: boolean;
};

type StatusListener = (status: RemoteSyncStatus) => void;

const initialState: RemoteSyncState = { status: 'IDLE', initialSyncReady: false };

let state = initialState;
const statusListeners: StatusListener[] = [];

export function getRemoteSyncStatus() {
  return state.status;
}

export function setRemoteSyncStatus(status: RemoteSyncStatus) {
  if (status === state.status) return;

  logger.debug({ tag: 'SYNC-ENGINE', msg: `Remote sync ${state.status} -> ${status}` });
  state = { ...state, status };
  statusListeners.forEach((listener) => listener(status));
}

export function onRemoteSyncStatusChange(listener: StatusListener) {
  statusListeners.push(listener);
}

export function isInitialSyncReady() {
  return state.initialSyncReady;
}

export function markInitialSyncReady() {
  state = { ...state, initialSyncReady: true };
}

export function resetRemoteSync() {
  state = { ...state, initialSyncReady: false };
  setRemoteSyncStatus('IDLE');
}
