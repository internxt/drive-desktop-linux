import eventBus from '../../../../apps/main/event-bus';
import { calls, partialSpyOn } from 'tests/vitest/utils.helper';
import { getRemoteSyncSession, getRemoteSyncStatus, resetRemoteSync, setRemoteSyncStatus } from './remote-sync-store';

describe('remote-sync-store', () => {
  const emitMock = partialSpyOn(eventBus, 'emit');

  beforeEach(() => {
    resetRemoteSync();
    emitMock.mockClear();
  });

  it('should start idle', () => {
    expect(getRemoteSyncStatus()).toBe('IDLE');
  });

  it('should emit the new status when it changes', () => {
    // When
    setRemoteSyncStatus({ status: 'SYNCING' });
    setRemoteSyncStatus({ status: 'SYNC_FAILED' });
    // Then
    expect(getRemoteSyncStatus()).toBe('SYNC_FAILED');
    calls(emitMock).toStrictEqual([
      ['REMOTE_SYNC_STATUS_CHANGED', 'SYNCING'],
      ['REMOTE_SYNC_STATUS_CHANGED', 'SYNC_FAILED'],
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

  it('should reset the status to idle', () => {
    // Given
    setRemoteSyncStatus({ status: 'SYNCED' });
    emitMock.mockClear();
    // When
    resetRemoteSync();
    // Then
    expect(getRemoteSyncStatus()).toBe('IDLE');
    calls(emitMock).toStrictEqual([['REMOTE_SYNC_STATUS_CHANGED', 'IDLE']]);
  });

  it('should start a new session on every reset', () => {
    // Given
    const session = getRemoteSyncSession();
    // When
    resetRemoteSync();
    // Then
    expect(getRemoteSyncSession()).toBe(session + 1);
  });
});
