describe('remote-sync-store', () => {
  let store: typeof import('./remote-sync-store');

  beforeEach(async () => {
    vi.resetModules();
    store = await import('./remote-sync-store');
  });

  it('should start idle and not ready', () => {
    expect(store.getRemoteSyncStatus()).toBe('IDLE');
    expect(store.isInitialSyncReady()).toBe(false);
  });

  it('should notify listeners when the status changes', () => {
    // Given
    const listener = vi.fn();
    store.onRemoteSyncStatusChange(listener);
    // When
    store.setRemoteSyncStatus('SYNCING');
    store.setRemoteSyncStatus('SYNCED');
    // Then
    expect(store.getRemoteSyncStatus()).toBe('SYNCED');
    expect(listener.mock.calls).toStrictEqual([['SYNCING'], ['SYNCED']]);
  });

  it('should not notify listeners when the status is the same', () => {
    // Given
    const listener = vi.fn();
    store.setRemoteSyncStatus('SYNCING');
    store.onRemoteSyncStatusChange(listener);
    // When
    store.setRemoteSyncStatus('SYNCING');
    // Then
    expect(listener.mock.calls).toHaveLength(0);
  });

  it('should mark the initial sync as ready', () => {
    // When
    store.markInitialSyncReady();
    // Then
    expect(store.isInitialSyncReady()).toBe(true);
  });

  it('should reset the status and the initial sync readiness and notify listeners', () => {
    // Given
    const listener = vi.fn();
    store.setRemoteSyncStatus('SYNCED');
    store.markInitialSyncReady();
    store.onRemoteSyncStatusChange(listener);
    // When
    store.resetRemoteSync();
    // Then
    expect(store.getRemoteSyncStatus()).toBe('IDLE');
    expect(store.isInitialSyncReady()).toBe(false);
    expect(listener.mock.calls).toStrictEqual([['IDLE']]);
  });
});
