import { VpnError } from '@internxt/drive-desktop-core/build/backend';
import * as windowsModule from '../../../../apps/main/windows';
import { partialSpyOn } from '../../../../../tests/vitest/utils.helper';
import { addVpnIssue, clearVpnIssues, getVpnIssues, VPN_ISSUES_CHANGED } from './vpn-issues';

describe('vpn-issues', () => {
  const broadcastMock = partialSpyOn(windowsModule, 'broadcastToWindows');

  beforeEach(() => {
    vi.useFakeTimers({ now: 1000 });
    clearVpnIssues();
  });

  afterEach(() => vi.useRealTimers());

  it('records the newest error first and notifies the windows', () => {
    // Given
    addVpnIssue(new VpnError('connection-failed', 'down'));
    // When
    addVpnIssue(new VpnError('unauthorized', 'dropped'));
    // Then
    expect(getVpnIssues()).toStrictEqual([
      { code: 'unauthorized', message: 'dropped', occurredAt: 1000 },
      { code: 'connection-failed', message: 'down', occurredAt: 1000 },
    ]);
    expect(broadcastMock).toHaveBeenLastCalledWith(VPN_ISSUES_CHANGED, getVpnIssues());
  });

  it('keeps only the latest 50 issues', () => {
    // When
    for (let i = 0; i < 60; i++) addVpnIssue(new VpnError('connection-failed', `error ${i}`));
    // Then
    expect(getVpnIssues()).toHaveLength(50);
    expect(getVpnIssues()[0]?.message).toBe('error 59');
  });

  it('clears every issue', () => {
    // Given
    addVpnIssue(new VpnError('connection-failed', 'failed'));
    // When
    clearVpnIssues();
    // Then
    expect(getVpnIssues()).toStrictEqual([]);
    expect(broadcastMock).toHaveBeenLastCalledWith(VPN_ISSUES_CHANGED, []);
  });
});
