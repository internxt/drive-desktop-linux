import { Notification } from 'electron';
import { partialSpyOn } from '../../../../../tests/vitest/utils.helper';
import * as processIssuesModule from '../../../../apps/main/windows/process-issues';
import { showVpnInterruptedNotification } from './show-vpn-interrupted-notification';

vi.mock('electron', async (importOriginal) => {
  const Notification = vi.fn(function (this: { on: unknown; show: unknown }) {
    this.on = vi.fn();
    this.show = vi.fn();
  });
  return { ...(await importOriginal<typeof import('electron')>()), Notification };
});

describe('show-vpn-interrupted-notification', () => {
  const openProcessIssuesWindowMock = partialSpyOn(processIssuesModule, 'openProcessIssuesWindow');

  beforeEach(() => {
    openProcessIssuesWindowMock.mockResolvedValue(undefined);
  });

  type NotificationMock = { on: ReturnType<typeof vi.fn>; show: ReturnType<typeof vi.fn> };

  function getNotification() {
    return vi.mocked(Notification).mock.instances[0] as unknown as NotificationMock;
  }

  it('shows the vpn disconnected notification', () => {
    // When
    showVpnInterruptedNotification();
    // Then
    expect(Notification).toHaveBeenCalledWith(expect.objectContaining({ title: 'VPN disconnected' }));
    expect(getNotification().show).toHaveBeenCalled();
  });

  it('opens the vpn issues when clicked', () => {
    // Given
    showVpnInterruptedNotification();
    const [, onClick] = getNotification().on.mock.calls[0] as [string, () => void];
    // When
    onClick();
    // Then
    expect(openProcessIssuesWindowMock).toHaveBeenCalledWith('vpn');
  });
});
