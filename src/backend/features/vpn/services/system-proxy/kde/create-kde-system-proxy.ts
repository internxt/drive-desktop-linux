import { Result } from '@internxt/drive-desktop-core/build/common/result';
import type { VpnError, VpnSystemProxy } from '@internxt/drive-desktop-core/build/backend';
import type { SavedProxySetting, SavedProxySettingsStore } from '../../../vpn.types';
import { runCommand } from '../run-command';
import { runCommands } from '../run-commands';
import {
  buildKdeProxySettings,
  getKdeConfigTools,
  KDE_PROXY_GROUP,
  KDE_PROXY_KEYS,
  KDE_PROXY_OFF,
  toKwriteconfig,
} from './kde-proxy-settings';

/** Points KDE's proxy settings, also read by Chrome and Firefox on Plasma, at the forwarder. */
export function createKdeSystemProxy({
  savedSettings,
  kdeSessionVersion,
}: {
  savedSettings: SavedProxySettingsStore;
  kdeSessionVersion: string | undefined;
}): VpnSystemProxy {
  const tools = getKdeConfigTools(kdeSessionVersion);
  const write = (settings: SavedProxySetting[]) =>
    runCommands(settings.map((setting) => toKwriteconfig({ writeTool: tools.write, setting })));

  return {
    async apply({ host, port }) {
      if (!savedSettings.get()) {
        const current = await readCurrentSettings(tools.read);
        if (Result.isError(current)) return current;
        savedSettings.set(current.data);
      }
      const applied = await write(buildKdeProxySettings({ host, port }));
      if (!Result.isError(applied)) await notifyKio();
      return applied;
    },

    async clear() {
      const restored = await write(savedSettings.get() ?? [KDE_PROXY_OFF]);
      if (Result.isError(restored)) return restored;
      savedSettings.set(undefined);
      await notifyKio();
      return restored;
    },
  };
}

async function readCurrentSettings(readTool: string): Promise<Result<SavedProxySetting[], VpnError>> {
  const settings: SavedProxySetting[] = [];
  for (const key of KDE_PROXY_KEYS) {
    const value = await runCommand(readTool, ['--file', 'kioslaverc', '--group', KDE_PROXY_GROUP, '--key', key]);
    if (Result.isError(value)) return value;
    settings.push({ group: KDE_PROXY_GROUP, key, value: value.data });
  }
  return Result.ok(settings);
}

/** Running apps only reread kioslaverc when told to; if the signal fails, new apps still read the file. */
async function notifyKio() {
  await runCommand('dbus-send', [
    '--type=signal',
    '/KIO/Scheduler',
    'org.kde.KIO.Scheduler.reparseSlaveConfiguration',
    'string:',
  ]);
}
