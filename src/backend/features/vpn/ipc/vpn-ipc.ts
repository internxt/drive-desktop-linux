import { ipcMain } from 'electron';
import { createVpnIpcHandlers } from '@internxt/drive-desktop-core/build/backend';
import { getVpnService } from '../services/vpn.service';
import { getVpnIssues } from '../issues/vpn-issues';

const handlers = { ...createVpnIpcHandlers({ getService: getVpnService }), 'vpn:get-issues': getVpnIssues };

export function setupVpnIpc() {
  clearVpnIpc();
  for (const [channel, handler] of Object.entries(handlers)) {
    ipcMain.handle(channel, handler);
  }
}

export function clearVpnIpc() {
  for (const channel of Object.keys(handlers)) {
    ipcMain.removeHandler(channel);
  }
}
