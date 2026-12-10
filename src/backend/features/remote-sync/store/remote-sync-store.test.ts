import eventBus from '../../../../apps/main/event-bus';
import { calls, partialSpyOn } from 'tests/vitest/utils.helper';
import {
  getRemoteSyncStatus,
  isInitialSyncReady,
  markInitialSyncReady,
  resetRemoteSync,
  setRemoteSyncStatus,
} from './remote-sync-store';

describe('remote-sync-store', () => {
  const emitMock = partialSpyOn(eventBus, 'emit');

  beforeEach(() => {
    resetRemoteSync();
    emitMock.mockClear();
  });

  it('should start idle and not ready', () => {
    expect(getRemoteSyncStatus()).toBe('IDLE');
    expect(isInitialSyncReady()).toBe(false);
  });

  it('should emit the new status when it changes', () => {
    // When
    setRemoteSyncStatus({ status: 'SYNCING' });
    setRemoteSyncStatus({ status: 'SYNCED' });
    // Then
    expect(getRemoteSyncStatus()).toBe('SYNCED');
    calls(emitMock).toStrictEqual([
      ['REMOTE_SYNC_STATUS_CHANGED', 'SYNCING'],
      ['REMOTE_SYNC_STATUS_CHANGED', 'SYNCED'],
    ]);
  });

  it('should not emit when the status is the same', () => {
    // Given
    setRemoteSyncStatus({ status: 'SYNCING' });
    emitMock.mockClear();
    // When
    setRemoteSyncStatus({ status: 'SYNCING' });
    // Then
    calls(emitMock).toHaveLength(0);
  });

  it('should mark the initial sync as ready', () => {
    // When
    markInitialSyncReady();
    // Then
    expect(isInitialSyncReady()).toBe(true);
  });

  it('should reset the status and the initial sync readiness', () => {
    // Given
    setRemoteSyncStatus({ status: 'SYNCED' });
    markInitialSyncReady();
    emitMock.mockClear();
    // When
    resetRemoteSync();
    // Then
    expect(getRemoteSyncStatus()).toBe('IDLE');
    expect(isInitialSyncReady()).toBe(false);
    calls(emitMock).toStrictEqual([['REMOTE_SYNC_STATUS_CHANGED', 'IDLE']]);
  });
});
