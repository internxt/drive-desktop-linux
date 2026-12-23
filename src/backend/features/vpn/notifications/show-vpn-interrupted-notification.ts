import { Notification } from 'electron';
import { translateMain } from '../../../../apps/main/localize/i18n.service';
import { openProcessIssuesWindow } from '../../../../apps/main/windows/process-issues';

/** Shown once per drop: the status only becomes `interrupted` when a connected VPN fails its health check. */
export function showVpnInterruptedNotification(): void {
  const notification = new Notification({
    title: translateMain({ key: 'main.vpn.notification.interrupted.title', defaultValue: 'VPN disconnected' }),
    body: translateMain({
      key: 'main.vpn.notification.interrupted.body',
      defaultValue: 'Your traffic is no longer going through the VPN.',
    }),
  });
  notification.on('click', () => void openProcessIssuesWindow('vpn'));
  notification.show();
}
