import { ipcMain } from 'electron';
import { createVpnIpcHandlers } from '@internxt/drive-desktop-core/build/backend';
import { getVpnService } from '../services/vpn.service';

const handlers = createVpnIpcHandlers({ getService: getVpnService });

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
