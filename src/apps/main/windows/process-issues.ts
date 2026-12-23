import { BrowserWindow, ipcMain } from 'electron';

import { preloadPath, resolveHtmlPath } from '../util';
import { setUpCommonWindowHandlers } from '.';
import isDev from '../../../core/isDev/isDev';

let processIssuesWindow: BrowserWindow | null = null;
export const getProcessIssuesWindow = () => (processIssuesWindow?.isDestroyed() ? null : processIssuesWindow);

export async function openProcessIssuesWindow(section?: string) {
  const url = resolveHtmlPath('process-issues', section ? `section=${section}` : undefined);
  if (processIssuesWindow) {
    if (section) void processIssuesWindow.loadURL(url);
    processIssuesWindow.focus();

    return;
  }

  processIssuesWindow = new BrowserWindow({
    width: 500,
    height: 384,
    show: false,
    webPreferences: {
      preload: preloadPath,
      nodeIntegration: true,
      devTools: isDev(),
    },
    frame: false,
    resizable: false,
    maximizable: false,
  });

  processIssuesWindow.loadURL(url);

  processIssuesWindow.on('ready-to-show', () => {
    processIssuesWindow?.show();
  });

  processIssuesWindow.on('closed', () => {
    processIssuesWindow = null;
  });

  setUpCommonWindowHandlers(processIssuesWindow);
}

ipcMain.on('open-process-issues-window', (_, section?: string) => openProcessIssuesWindow(section));
ipcMain.handle('open-process-issues-window', async () => {
  await openProcessIssuesWindow();

  return true;
});
