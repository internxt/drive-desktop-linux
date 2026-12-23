import { Result } from '@internxt/drive-desktop-core/build/common/result';
import type { VpnError, VpnSystemProxy } from '@internxt/drive-desktop-core/build/backend';
import type { SavedProxySetting, SavedProxySettingsStore } from '../../../vpn.types';
import { runCommand } from '../run-command';
import { runCommands } from '../run-commands';
import { buildGnomeProxySettings, GNOME_PROXY_KEYS, toGsettingsSet, toGVariantString } from './gnome-proxy-settings';

/** Points GNOME's proxy settings, also read by Chrome, Firefox and most GTK apps, at the forwarder. */
export function createGnomeSystemProxy({ savedSettings }: { savedSettings: SavedProxySettingsStore }): VpnSystemProxy {
  return {
    async apply({ host, port }) {
      // A previous session's saved values are the user's real ones; reading again would save our own proxy.
      if (!savedSettings.get()) {
        const current = await readCurrentSettings();
        if (Result.isError(current)) return current;
        savedSettings.set(current.data);
      }
      return runCommands(buildGnomeProxySettings({ host, port }).map(toGsettingsSet));
    },

    async clear() {
      const saved = savedSettings.get();
      const restored = await runCommands(
        saved
          ? saved.map(toGsettingsSet)
          : [toGsettingsSet({ group: 'org.gnome.system.proxy', key: 'mode', value: toGVariantString('none') })],
      );
      if (!Result.isError(restored)) savedSettings.set(undefined);
      return restored;
    },
  };
}

async function readCurrentSettings(): Promise<Result<SavedProxySetting[], VpnError>> {
  const settings: SavedProxySetting[] = [];
  for (const { group, key } of GNOME_PROXY_KEYS) {
    const value = await runCommand('gsettings', ['get', group, key]);
    if (Result.isError(value)) return value;
    settings.push({ group, key, value: value.data });
  }
  return Result.ok(settings);
}
